import React, { useState } from "react";
import { Search, Plus, Trash2, TrendingUp, TrendingDown, RefreshCw, BarChart2 } from "lucide-react";
import { formatSymbol, fetchStockData } from "../services/stockService";

export default function Watchlist({ 
  watchlist, 
  addToWatchlist, 
  removeFromWatchlist, 
  stockDataMap, 
  setStockDataMap, 
  loading, 
  refreshWatchlistData,
  onViewDetails
}) {
  const [newSymbol, setNewSymbol] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const [viewMode, setViewMode] = useState("table"); // 'table' or 'grid'

  const handleAddStock = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    
    if (!newSymbol.trim()) return;

    const symbolToAdd = formatSymbol(newSymbol);

    // Limit check
    if (watchlist.length >= 30) {
      setErrorMsg("已達自選股上限 (30 檔)，請先刪除部分個股再新增。");
      return;
    }

    // Duplicate check
    if (watchlist.includes(symbolToAdd)) {
      setErrorMsg("此股票已存在於自選股名單中。");
      return;
    }

    setAdding(true);
    try {
      // Validate and fetch data first
      const data = await fetchStockData(symbolToAdd);
      
      // Store in memory cache
      setStockDataMap(prev => ({ ...prev, [symbolToAdd]: data }));
      
      // Add to list
      addToWatchlist(symbolToAdd);
      
      setNewSymbol("");
    } catch (err) {
      setErrorMsg(`找不到代號 "${newSymbol}"。請確認是否為正確的台股上市櫃代號。`);
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveStock = (symbol) => {
    if (window.confirm(`確定要將 ${stockDataMap[symbol]?.name || symbol} 移出自選股嗎？`)) {
      removeFromWatchlist(symbol);
    }
  };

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

  const activeStocks = watchlist.filter(s => s !== "^TWII"); // Do not display ^TWII in editable watchlist if they want manual stock list
  const getStockData = (symbol) => stockDataMap[symbol];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>即時看盤</h1>
          <p className="page-title-desc">即時行情監控，支援手動編輯（上限 30 檔股票）</p>
        </div>
        
        <div style={{ display: "flex", gap: "10px" }}>
          <button 
            className="btn btn-secondary"
            onClick={() => setViewMode(prev => prev === "table" ? "grid" : "table")}
          >
            切換為{viewMode === "table" ? "卡片模式" : "表格模式"}
          </button>
          
          <button 
            className="btn btn-accent" 
            onClick={refreshWatchlistData} 
            disabled={loading}
          >
            <RefreshCw className={loading ? "animate-spin" : ""} size={16} />
            重新整理
          </button>
        </div>
      </div>

      {/* Add Stock Form */}
      <div className="glass-panel" style={{ padding: "20px" }}>
        <form onSubmit={handleAddStock} className="watchlist-toolbar">
          <div className="search-input-container">
            <Search size={18} />
            <input 
              type="text" 
              className="search-input"
              placeholder="新增自選股代號 (如: 2330, 2454, 2303)"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              disabled={adding}
            />
          </div>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={adding || !newSymbol.trim()}
          >
            {adding ? <RefreshCw className="animate-spin" size={16} /> : <Plus size={16} />}
            新增股票 ({watchlist.length}/30)
          </button>
        </form>
        
        {errorMsg && (
          <div style={{ color: "var(--color-down)", fontSize: "0.85rem", marginTop: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
            <span>⚠️ {errorMsg}</span>
          </div>
        )}
      </div>

      {/* Watchlist Body */}
      {loading && watchlist.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 0", gap: "12px" }}>
          <RefreshCw className="animate-spin" size={32} color="var(--color-primary)" />
          <p style={{ color: "var(--text-secondary)" }}>正在載入自選股即時股價資料...</p>
        </div>
      ) : watchlist.length === 0 ? (
        <div className="glass-panel" style={{ padding: "60px 20px", textAlignment: "center", textAlign: "center" }}>
          <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>
            您的自選股名單是空的！請在上方輸入框輸入股票代號（例如：2330）來建立您的看盤清單。
          </p>
        </div>
      ) : viewMode === "table" ? (
        /* Table View */
        <div className="glass-panel" style={{ padding: "10px" }}>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>代號</th>
                  <th>名稱</th>
                  <th style={{ textAlign: "right" }}>最新價</th>
                  <th style={{ textAlign: "right" }}>漲跌</th>
                  <th style={{ textAlign: "right" }}>漲跌幅</th>
                  <th style={{ textAlign: "right" }}>最高</th>
                  <th style={{ textAlign: "right" }}>最低</th>
                  <th style={{ textAlign: "right" }}>成交量</th>
                  <th style={{ textAlign: "center" }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {watchlist.map((symbol) => {
                  const stock = getStockData(symbol);
                  const isIndex = symbol === "^TWII";
                  
                  if (!stock) {
                    return (
                      <tr key={symbol}>
                        <td><span className="stock-symbol-badge">{symbol.split(".")[0]}</span></td>
                        <td colSpan={7} style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>正在載入資料...</td>
                        <td style={{ textAlign: "center" }}>
                          {!isIndex && (
                            <button className="btn btn-secondary" style={{ padding: "6px" }} onClick={() => removeFromWatchlist(symbol)}>
                              <Trash2 size={14} color="var(--color-down)" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  const isUp = stock.change >= 0;

                  return (
                    <tr key={symbol}>
                      <td><span className="stock-symbol-badge">{symbol.split(".")[0]}</span></td>
                      <td style={{ fontWeight: "600" }}>{stock.name}</td>
                      <td style={{ textAlign: "right", fontWeight: "700" }}>{stock.latestPrice}</td>
                      <td style={{ textAlign: "right", fontWeight: "600" }} className={isUp ? "text-up" : "text-down"}>
                        {isUp ? "+" : ""}{stock.change}
                      </td>
                      <td style={{ textAlign: "right", fontWeight: "700" }} className={isUp ? "text-up" : "text-down"}>
                        {isUp ? "+" : ""}{stock.changePercent}%
                      </td>
                      <td style={{ textAlign: "right" }}>{stock.high}</td>
                      <td style={{ textAlign: "right" }}>{stock.low}</td>
                      <td style={{ textAlign: "right" }}>{formatVolume(stock.volume)}</td>
                      <td style={{ textAlign: "center" }}>
                        <div style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: "6px 10px", fontSize: "0.75rem", gap: "4px" }}
                            onClick={() => onViewDetails(symbol)}
                            title="查看圖表"
                          >
                            <BarChart2 size={14} />
                            圖表
                          </button>
                          {!isIndex && (
                            <button 
                              className="btn btn-secondary" 
                              style={{ padding: "6px" }}
                              onClick={() => handleRemoveStock(symbol)}
                              title="刪除"
                            >
                              <Trash2 size={14} color="var(--color-down)" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid View */
        <div className="stock-grid">
          {watchlist.map((symbol) => {
            const stock = getStockData(symbol);
            const isIndex = symbol === "^TWII";
            
            if (!stock) {
              return (
                <div key={symbol} className="glass-panel stock-card" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "160px" }}>
                  <RefreshCw className="animate-spin" size={20} color="var(--text-muted)" />
                </div>
              );
            }

            const isUp = stock.change >= 0;

            return (
              <div key={symbol} className={`glass-panel stock-card ${isUp ? "up" : "down"}`}>
                <div className="stock-card-header">
                  <div>
                    <h3 className="stock-card-title">{stock.name}</h3>
                    <div className="stock-card-subtitle">{stock.symbol.split(".")[0]}</div>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: "6px" }}
                      onClick={() => onViewDetails(symbol)}
                      title="分析圖表"
                    >
                      <BarChart2 size={14} />
                    </button>
                    {!isIndex && (
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: "6px" }}
                        onClick={() => handleRemoveStock(symbol)}
                        title="移出清單"
                      >
                        <Trash2 size={14} color="var(--color-down)" />
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="stock-card-price">
                  {stock.latestPrice}
                </div>
                
                <div className={`stock-card-change ${isUp ? "text-up" : "text-down"}`}>
                  {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  <span>{isUp ? "+" : ""}{stock.change} ({isUp ? "+" : ""}{stock.changePercent}%)</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px", fontSize: "0.8rem", color: "var(--text-secondary)", paddingTop: "12px", borderTop: "1px solid rgba(255,255,255,0.03)" }}>
                  <div>最高: <strong style={{ color: "var(--text-primary)" }}>{stock.high}</strong></div>
                  <div>最低: <strong style={{ color: "var(--text-primary)" }}>{stock.low}</strong></div>
                  <div>量: <strong style={{ color: "var(--text-primary)" }}>{formatVolume(stock.volume)}</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
