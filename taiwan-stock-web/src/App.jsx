import React, { useState, useEffect } from "react";
import { LayoutDashboard, Table, BarChart3, Database, Settings as SettingsIcon, AlertCircle, RefreshCw } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import Watchlist from "./pages/Watchlist";
import Analytics from "./pages/Analytics";
import SyncLog from "./pages/SyncLog";
import SettingsPage from "./pages/Settings";
import { fetchStockData } from "./services/stockService";
import { initFirebase } from "./firebase";

const DEFAULT_STOCKS = [
  "^TWII",      // 上市指數
  "6706.TW",    // 惠特
  "6919.TW",    // 康霈
  "00919.TW",   // 群益台灣精選高息
  "0056.TW",    // 元大高股息
  "00673R.TW",  // 元大S&P原油反1
  "00715L.TW",  // 期街口S&P布蘭特正2
  "2812.TW",    // 台中銀
  "2883.TW",    // 凱基金
  "2884.TW"     // 玉山金
];

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [watchlist, setWatchlist] = useState([]);
  const [stockDataMap, setStockDataMap] = useState({});
  const [selectedStock, setSelectedStock] = useState("");
  const [loading, setLoading] = useState(false);
  const [firebaseStatus, setFirebaseStatus] = useState({ isMock: true, message: "" });
  const [initialFetchDone, setInitialFetchDone] = useState(false);

  // Initialize watchlist & Firebase on mount
  useEffect(() => {
    // 1. Check Firebase
    const checkFirebase = () => {
      const status = initFirebase();
      setFirebaseStatus({ isMock: status.isMock, message: status.message });
    };
    checkFirebase();

    // 2. Load watchlist from LocalStorage
    const saved = localStorage.getItem("taiwan_watchlist");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWatchlist(parsed);
          return;
        }
      } catch (e) {
        console.error("Failed to parse watchlist, resetting to default", e);
      }
    }
    setWatchlist(DEFAULT_STOCKS);
    localStorage.setItem("taiwan_watchlist", JSON.stringify(DEFAULT_STOCKS));
  }, []);

  // Sync Firebase status periodically or when activeTab changes to Settings/Sync Log
  useEffect(() => {
    const status = initFirebase();
    setFirebaseStatus({ isMock: status.isMock, message: status.message });
  }, [activeTab]);

  // Load stock data whenever watchlist changes (runs once initially when loaded)
  useEffect(() => {
    if (watchlist.length > 0 && !initialFetchDone) {
      refreshWatchlistData();
      setInitialFetchDone(true);
    }
  }, [watchlist, initialFetchDone]);

  const refreshWatchlistData = async () => {
    if (watchlist.length === 0) return;
    setLoading(true);
    try {
      const promises = watchlist.map(async (symbol) => {
        try {
          const data = await fetchStockData(symbol);
          return { symbol, data };
        } catch (e) {
          console.error(`Error loading data for ${symbol}:`, e);
          return { symbol, error: e.message };
        }
      });

      const results = await Promise.all(promises);
      const newMap = { ...stockDataMap };
      results.forEach((res) => {
        if (res.data) {
          newMap[res.symbol] = res.data;
        }
      });
      setStockDataMap(newMap);
      
      // Auto-set selected stock for Chart if not set
      if (!selectedStock && watchlist.length > 0) {
        setSelectedStock(watchlist[0]);
      }
    } catch (e) {
      console.error("Failed to refresh stock quotes", e);
    } finally {
      setLoading(false);
    }
  };

  const addToWatchlist = (symbol) => {
    const newList = [...watchlist, symbol];
    setWatchlist(newList);
    localStorage.setItem("taiwan_watchlist", JSON.stringify(newList));
    
    // Select the new stock for analysis
    setSelectedStock(symbol);
  };

  const removeFromWatchlist = (symbol) => {
    const newList = watchlist.filter((s) => s !== symbol);
    setWatchlist(newList);
    localStorage.setItem("taiwan_watchlist", JSON.stringify(newList));

    // Remove from in-memory cache
    const newMap = { ...stockDataMap };
    delete newMap[symbol];
    setStockDataMap(newMap);

    // Reset selectedStock if deleted
    if (selectedStock === symbol) {
      setSelectedStock(newList[0] || "");
    }
  };

  const resetToDefaultStocks = () => {
    setWatchlist(DEFAULT_STOCKS);
    localStorage.setItem("taiwan_watchlist", JSON.stringify(DEFAULT_STOCKS));
    setStockDataMap({});
    setSelectedStock(DEFAULT_STOCKS[0]);
    // Force a fresh fetch
    setInitialFetchDone(false);
  };

  const onViewDetails = (symbol) => {
    setSelectedStock(symbol);
    setActiveTab("analytics");
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div className="logo-section">
          <div style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))", padding: "8px", borderRadius: "10px", display: "flex" }}>
            <BarChart3 size={22} color="#fff" />
          </div>
          <h3>台股即時看盤網</h3>
        </div>

        <nav className="nav-menu">
          <li 
            className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <LayoutDashboard />
            首頁儀表板
          </li>
          
          <li 
            className={`nav-item ${activeTab === "watchlist" ? "active" : ""}`}
            onClick={() => setActiveTab("watchlist")}
          >
            <Table />
            即時看盤
          </li>
          
          <li 
            className={`nav-item ${activeTab === "analytics" ? "active" : ""}`}
            onClick={() => setActiveTab("analytics")}
          >
            <BarChart3 />
            個股分析圖表
          </li>
          
          <li 
            className={`nav-item ${activeTab === "sync_log" ? "active" : ""}`}
            onClick={() => setActiveTab("sync_log")}
          >
            <Database />
            Firebase 同步日誌
          </li>
          
          <li 
            className={`nav-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <SettingsIcon />
            系統設定
          </li>
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="status-badge">
            <span className={`status-dot ${firebaseStatus.isMock ? "mock" : "online"}`}></span>
            <span>
              {firebaseStatus.isMock ? "Mock 資料庫模式" : "Firestore 雲端連線"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main content display window */}
      <main className="main-content">
        {loading && (
          <div style={{ position: "fixed", top: "20px", right: "20px", zIndex: 1000 }} className="glass-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", fontSize: "0.8rem" }}>
              <RefreshCw className="animate-spin" size={14} color="var(--color-primary)" />
              <span>行情資料更新中...</span>
            </div>
          </div>
        )}

        {activeTab === "dashboard" && (
          <Dashboard 
            watchlist={watchlist}
            stockDataMap={stockDataMap}
            setStockDataMap={setStockDataMap}
            loading={loading}
            refreshWatchlistData={refreshWatchlistData}
          />
        )}

        {activeTab === "watchlist" && (
          <Watchlist 
            watchlist={watchlist}
            addToWatchlist={addToWatchlist}
            removeFromWatchlist={removeFromWatchlist}
            stockDataMap={stockDataMap}
            setStockDataMap={setStockDataMap}
            loading={loading}
            refreshWatchlistData={refreshWatchlistData}
            onViewDetails={onViewDetails}
          />
        )}

        {activeTab === "analytics" && (
          <Analytics 
            watchlist={watchlist}
            stockDataMap={stockDataMap}
            selectedStock={selectedStock}
            setSelectedStock={setSelectedStock}
          />
        )}

        {activeTab === "sync_log" && (
          <SyncLog />
        )}

        {activeTab === "settings" && (
          <SettingsPage 
            resetToDefaultStocks={resetToDefaultStocks}
            watchlist={watchlist}
          />
        )}
      </main>
    </div>
  );
}
