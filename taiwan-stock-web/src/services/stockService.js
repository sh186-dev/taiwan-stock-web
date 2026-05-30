import { doc, setDoc, getDocs, collection, query, limit, orderBy } from "firebase/firestore";
import { initFirebase } from "../firebase";

// Mapping for clean names of initial stocks
export const INITIAL_STOCK_NAMES = {
  "^TWII": "上市指數",
  "6706.TW": "惠特",
  "6919.TW": "康霈",
  "00919.TW": "群益台灣精選高息",
  "0056.TW": "元大高股息",
  "00673R.TW": "元大S&P原油反1",
  "00715L.TW": "期街口S&P布蘭特正2",
  "2812.TW": "台中銀",
  "2883.TW": "凱基金",
  "2884.TW": "玉山金",
};

// Help format symbol correctly
export const formatSymbol = (symbol) => {
  if (!symbol) return "";
  const s = symbol.trim().toUpperCase();
  if (s === "上市指數" || s === "TAIEX" || s === "加權指數" || s === "^TWII") {
    return "^TWII";
  }
  if (s.endsWith(".TW") || s.endsWith(".TWO")) {
    return s;
  }
  // Default to TSE (.TW) for Taiwan stocks
  return `${s}.TW`;
};

// Fetch real-time price & 10-day history from Yahoo Finance
export const fetchStockData = async (rawSymbol) => {
  const symbol = formatSymbol(rawSymbol);
  
  // Fetch from Vite proxy
  const response = await fetch(`/api/yahoo/v8/finance/chart/${encodeURIComponent(symbol)}?range=1mo&interval=1d`);
  if (!response.ok) {
    throw new Error(`Failed to fetch data for ${symbol}. Please verify the symbol.`);
  }
  
  const data = await response.json();
  if (!data?.chart?.result?.[0]) {
    throw new Error(`Invalid stock data received for ${symbol}`);
  }

  const result = data.chart.result[0];
  const meta = result.meta;
  const timestamps = result.timestamp || [];
  const quote = result.indicators.quote[0] || {};
  const closeList = quote.close || [];
  const openList = quote.open || [];
  const highList = quote.high || [];
  const lowList = quote.low || [];
  const volumeList = quote.volume || [];

  // Match name
  let name = INITIAL_STOCK_NAMES[symbol] || meta.shortName || meta.longName || symbol;
  
  // Clean up index name if it's ^TWII
  if (symbol === "^TWII") {
    name = "上市指數";
  }

  // Map and clean up history
  const history = timestamps.map((timestamp, index) => {
    const dateObj = new Date(timestamp * 1000);
    // Format date in Taiwan time (UTC+8)
    const localDate = dateObj.toLocaleDateString("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).replace(/\//g, "-");

    return {
      date: localDate,
      open: openList[index] !== null && openList[index] !== undefined ? Number(openList[index].toFixed(2)) : null,
      high: highList[index] !== null && highList[index] !== undefined ? Number(highList[index].toFixed(2)) : null,
      low: lowList[index] !== null && lowList[index] !== undefined ? Number(lowList[index].toFixed(2)) : null,
      close: closeList[index] !== null && closeList[index] !== undefined ? Number(closeList[index].toFixed(2)) : null,
      volume: volumeList[index] !== null && volumeList[index] !== undefined ? Math.round(volumeList[index]) : null,
    };
  }).filter(item => item.close !== null && item.open !== null);

  // Take the last 10 days of active trading data
  const last10Days = history.slice(-10);

  const latestPrice = meta.regularMarketPrice || (last10Days.length > 0 ? last10Days[last10Days.length - 1].close : 0);
  const prevClose = meta.chartPreviousClose || (last10Days.length > 1 ? last10Days[last10Days.length - 2].close : latestPrice);
  const change = latestPrice - prevClose;
  const changePercent = prevClose !== 0 ? (change / prevClose) * 100 : 0;

  return {
    symbol,
    name,
    latestPrice: Number(latestPrice.toFixed(2)),
    prevClose: Number(prevClose.toFixed(2)),
    change: Number(change.toFixed(2)),
    changePercent: Number(changePercent.toFixed(2)),
    high: Number((meta.regularMarketDayHigh || (last10Days.length > 0 ? last10Days[last10Days.length - 1].high : latestPrice)).toFixed(2)),
    low: Number((meta.regularMarketDayLow || (last10Days.length > 0 ? last10Days[last10Days.length - 1].low : latestPrice)).toFixed(2)),
    volume: meta.regularMarketVolume || (last10Days.length > 0 ? last10Days[last10Days.length - 1].volume : 0),
    history: last10Days,
  };
};

// Sync historical closing price data of a stock to Firebase / Mock Database
export const syncStockToFirebase = async (stockData) => {
  const { symbol, name, history } = stockData;
  const { db, isMock } = initFirebase();
  const syncResults = [];

  for (const day of history) {
    const docId = `${symbol.replace("^", "_")}_${day.date}`; // Replace special chars like ^ for doc IDs
    const record = {
      symbol,
      name,
      date: day.date,
      open: day.open,
      high: day.high,
      low: day.low,
      close: day.close,
      volume: day.volume,
      syncedAt: new Date().toISOString(),
      database: isMock ? "LocalStorage (Mock)" : "Firebase Firestore"
    };

    if (!isMock && db) {
      // Firebase Firestore write
      const docRef = doc(db, "daily_prices", docId);
      await setDoc(docRef, record);
    } else {
      // Mock Storage write
      const mockDb = JSON.parse(localStorage.getItem("mock_firebase_daily_prices") || "{}");
      mockDb[docId] = record;
      localStorage.setItem("mock_firebase_daily_prices", JSON.stringify(mockDb));
    }
    syncResults.push(record);
  }

  // Store a log entry
  const logId = `log_${Date.now()}_${symbol.replace("^", "_")}`;
  const logRecord = {
    symbol,
    name,
    dateCount: history.length,
    timestamp: new Date().toISOString(),
    database: isMock ? "LocalStorage (Mock)" : "Firebase Firestore"
  };

  if (!isMock && db) {
    const logRef = doc(db, "sync_logs", logId);
    await setDoc(logRef, logRecord);
  } else {
    const mockLogs = JSON.parse(localStorage.getItem("mock_firebase_sync_logs") || "[]");
    mockLogs.unshift(logRecord);
    localStorage.setItem("mock_firebase_sync_logs", JSON.stringify(mockLogs.slice(0, 100))); // Limit to latest 100
  }

  return syncResults;
};

// Fetch sync logs from Firebase / Mock Database
export const getSyncLogs = async () => {
  const { db, isMock } = initFirebase();

  if (!isMock && db) {
    try {
      const q = query(collection(db, "sync_logs"), orderBy("timestamp", "desc"), limit(50));
      const querySnapshot = await getDocs(q);
      const logs = [];
      querySnapshot.forEach((doc) => {
        logs.push({ id: doc.id, ...doc.data() });
      });
      return logs;
    } catch (e) {
      console.error("Firestore read logs error, falling back to mock logs", e);
    }
  }

  // Fallback to local storage mock logs
  return JSON.parse(localStorage.getItem("mock_firebase_sync_logs") || "[]");
};

// Fetch stored daily prices from Firebase / Mock Database
export const getStoredPrices = async () => {
  const { db, isMock } = initFirebase();

  if (!isMock && db) {
    try {
      const q = query(collection(db, "daily_prices"), orderBy("date", "desc"), orderBy("symbol", "asc"), limit(100));
      const querySnapshot = await getDocs(q);
      const prices = [];
      querySnapshot.forEach((doc) => {
        prices.push({ id: doc.id, ...doc.data() });
      });
      return prices;
    } catch (e) {
      console.error("Firestore read prices error, falling back to mock prices", e);
    }
  }

  // Fallback to local storage mock prices
  const mockDb = JSON.parse(localStorage.getItem("mock_firebase_daily_prices") || "{}");
  return Object.values(mockDb)
    .sort((a, b) => b.date.localeCompare(a.date) || a.symbol.localeCompare(b.symbol))
    .slice(0, 100);
};
