import React, { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, RefreshCw, Layers, Database, ShieldCheck, AlertCircle } from "lucide-react";
import { fetchStockData, syncStockToFirebase } from "../services/stockService";
import { initFirebase } from "../firebase";

export default function Dashboard({ watchlist, stockDataMap, setStockDataMap, loading, refreshWatchlistData }) {
  const [taiexData, setTaiexData] = useState(null);
  const [taiexLoading, setTaiexLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [firebaseStatus, setFirebaseStatus] = useState({ isMock: true, message: "" });

  useEffect(() => {
    const checkFirebase = () => {
      const status = initFirebase();
      setFirebaseStatus({ isMock: status.isMock, message: status.message });
    };
    checkFirebase();
    
    // Fetch TAIEX data specifically for the header overview
    const loadTaiex = async () => {
      setTaiexLoading(true);
      try {
        const data = await fetchStockData("^TWII");
        setTaiexData(data);
      } catch (e) {
        console.error("Error loading TAIEX for dashboard", e);
      } finally {
        setTaiexLoading(false);
      }
    };
    loadTaiex();
  }, []);

  // Sync all watchlist stocks to Firebase
  const handleSyncAll = async () => {
    setSyncingAll(true);
    setSyncMessage("開始同步所有自選股歷史價格...");
    try {
      let successCount = 0;
      for (const symbol of watchlist) {
        setSyncMessage(`正在抓取並同步 ${symbol}...`);
        try {
          // Fetch the latest stock data (contains 10-day history)
          const data = await fetchStockData(symbol);
          
          // Update the parent component's stock data state
          setStockDataMap(prev => ({ ...prev, [symbol]: data }));

          // Save history to Firebase / LocalStorage Mock DB
          await syncStockToFirebase(data);
          successCount++;
        } catch (err) {
          console.error(`Failed to sync ${symbol}:`, err);
        }
      }
      setSyncMessage(`同步完成！成功同步 ${successCount}/${watchlist.length} 檔股票前10日收盤與首盤股價。`);
      // Update other watchlist cards too
      refreshWatchlistData();
    } catch (e) {
      setSyncMessage(`同步失敗: ${e.message}`);
    } finally {
      setSyncingAll(false);
      setTimeout(() => setSyncMessage(""), 5000);
    }
  };

  // Calculations for stats cards
  const stocks = Object.values(stockDataMap).filter(s => s.symbol !== "^TWII");
  
  let topGainer = null;
  let topLoser = null;
  
  if (stocks.length > 0) {
    const sortedByChange = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
    topGainer = sortedByChange[0];
    topLoser = sortedByChange[sortedByChange.length - 1];
  }

  // Formatting large volumes
  const formatVolume = (vol) => {
    if (!vol) return "0";
    if (vol >= 1000000) {
      return (vol / 1000000).toFixed(2) + "M";
    }
    if (vol >= 1000) {
      return (vol / 1000).toFixed(0) + "K";
    }
    return vol.toString();
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>首頁儀表板</h1>
          <p className="page-title-desc">台股大盤走勢與個人投資自選股總覽</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleSyncAll} 
          disabled={syncingAll || loading}
        >
          <RefreshCw className={syncingAll ? "animate-spin" : ""} size={18} />
          {syncingAll ? "同步中..." : "同步30檔歷史價格至 Firebase"}
        </button>
      </div>

      {syncMessage && (
        <div className={`alert ${syncMessage.includes("完成") ? "alert-success" : "alert-info"}`}>
          <ShieldCheck size={18} />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Main TAIEX Banner */}
      <div className="glass-panel" style={{ padding: "30px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-20%", right: "-5%", opacity: "0.05", pointerEvents: "none" }}>
          <TrendingUp size={280} color="var(--color-accent)" />
        </div>
        
        {taiexLoading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
            <RefreshCw className="animate-spin" size={32} color="var(--color-accent)" />
          </div>
        ) : taiexData ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "20px" }}>
            <div>
              <span className="status-badge" style={{ marginBottom: "12px", background: "rgba(99,102,241,0.1)", color: "var(--color-accent)" }}>
                TAIEX 大盤指數
              </span>
              <h2 style={{ fontSize: "2.5rem", fontWeight: "800", display: "flex", alignItems: "baseline", gap: "10px" }}>
                {taiexData.latestPrice.toLocaleString()}
                <span style={{ fontSize: "1.1rem", fontWeight: "600" }} className={taiexData.change >= 0 ? "text-up" : "text-down"}>
                  {taiexData.change >= 0 ? "+" : ""}{taiexData.change.toFixed(2)} ({taiexData.change >= 0 ? "+" : ""}{taiexData.changePercent.toFixed(2)}%)
                </span>
              </h2>
              <div style={{ display: "flex", gap: "24px", marginTop: "16px", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                <div>開盤: <strong style={{ color: "var(--text-primary)" }}>{taiexData.prevClose + taiexData.change}</strong></div>
                <div>最高: <strong style={{ color: "var(--text-primary)" }}>{taiexData.high}</strong></div>
                <div>最低: <strong style={{ color: "var(--text-primary)" }}>{taiexData.low}</strong></div>
                <div>成交量: <strong style={{ color: "var(--text-primary)" }}>{formatVolume(taiexData.volume)}</strong></div>
              </div>
            </div>
            
            <div style={{ textAlign: "right" }}>
              <div style={{ display: "inline-flex", padding: "16px", borderRadius: "16px" }} className={taiexData.change >= 0 ? "bg-up-dim" : "bg-down-dim"}>
                {taiexData.change >= 0 ? <TrendingUp size={48} /> : <TrendingDown size={48} />}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ color: "var(--text-secondary)", padding: "10px 0" }}>
            <AlertCircle size={20} style={{ verticalAlign: "middle", marginRight: "8px" }} />
            無法載入大盤上市指數，請確認您的網路連線或稍後再試。
          </div>
        )}
      </div>

      {/* Grid Stats */}
      <div className="grid-cols-4">
        {/* Card 1: Stocks count */}
        <div className="glass-panel stat-card">
          <div className="stat-card-label">
            <span>已追蹤自選股</span>
            <Layers size={16} />
          </div>
          <div className="stat-card-value">
            {watchlist.filter(s => s !== "^TWII").length} <span style={{ fontSize: "1rem", color: "var(--text-secondary)" }}>/ 30</span>
          </div>
          <div className="stat-card-footer">
            <span>手動管理上限為 30 檔股票</span>
          </div>
        </div>

        {/* Card 2: Top Gainer */}
        <div className="glass-panel stat-card">
          <div className="stat-card-label">
            <span>今日最強個股</span>
            <TrendingUp size={16} className="text-up" />
          </div>
          <div className="stat-card-value text-up">
            {topGainer ? `${topGainer.changePercent >= 0 ? "+" : ""}${topGainer.changePercent}%` : "--"}
          </div>
          <div className="stat-card-footer">
            <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
              {topGainer ? `${topGainer.name} (${topGainer.symbol.split(".")[0]})` : "無資料"}
            </span>
          </div>
        </div>

        {/* Card 3: Top Loser */}
        <div className="glass-panel stat-card">
          <div className="stat-card-label">
            <span>今日最弱個股</span>
            <TrendingDown size={16} className="text-down" />
          </div>
          <div className="stat-card-value text-down">
            {topLoser ? `${topLoser.changePercent}%` : "--"}
          </div>
          <div className="stat-card-footer">
            <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
              {topLoser ? `${topLoser.name} (${topLoser.symbol.split(".")[0]})` : "無資料"}
            </span>
          </div>
        </div>

        {/* Card 4: Firebase Status */}
        <div className="glass-panel stat-card">
          <div className="stat-card-label">
            <span>Firebase 連線狀態</span>
            <Database size={16} color={firebaseStatus.isMock ? "hsl(45, 100%, 50%)" : "var(--color-up)"} />
          </div>
          <div className="stat-card-value" style={{ fontSize: "1.4rem", marginTop: "16px", marginBottom: "8px" }}>
            {firebaseStatus.isMock ? "LocalStorage (模擬)" : "Firestore (已連線)"}
          </div>
          <div className="stat-card-footer">
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {firebaseStatus.isMock ? "可於系統設定頁面設定 API 憑證" : firebaseStatus.message}
            </span>
          </div>
        </div>
      </div>

      {/* Watchlist Preview (Recent items) */}
      <div className="glass-panel" style={{ padding: "24px" }}>
        <h3 style={{ marginBottom: "20px" }}>自選股快速預覽</h3>
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px" }}>
            <RefreshCw className="animate-spin" size={24} color="var(--color-primary)" />
          </div>
        ) : stocks.length === 0 ? (
          <p style={{ color: "var(--text-secondary)", padding: "20px 0", textAlign: "center" }}>
            目前沒有自選股。請前往「即時看盤」或「系統設定」頁面新增。
          </p>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>代號</th>
                  <th>股票名稱</th>
                  <th style={{ textAlign: "right" }}>最新股價</th>
                  <th style={{ textAlign: "right" }}>漲跌</th>
                  <th style={{ textAlign: "right" }}>漲跌幅</th>
                  <th style={{ textAlign: "right" }}>成交量</th>
                </tr>
              </thead>
              <tbody>
                {stocks.slice(0, 5).map((stock) => (
                  <tr key={stock.symbol}>
                    <td><span className="stock-symbol-badge">{stock.symbol.split(".")[0]}</span></td>
                    <td style={{ fontWeight: "600" }}>{stock.name}</td>
                    <td style={{ textAlign: "right", fontWeight: "700" }}>{stock.latestPrice}</td>
                    <td style={{ textAlign: "right", fontWeight: "600" }} className={stock.change >= 0 ? "text-up" : "text-down"}>
                      {stock.change >= 0 ? "+" : ""}{stock.change}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: "700" }} className={stock.changePercent >= 0 ? "text-up" : "text-down"}>
                      {stock.changePercent >= 0 ? "+" : ""}{stock.changePercent}%
                    </td>
                    <td style={{ textAlign: "right" }}>{formatVolume(stock.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stocks.length > 5 && (
              <p style={{ textAlign: "center", marginTop: "16px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                僅顯示前 5 檔，其餘請至「即時看盤」分頁查看。
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
