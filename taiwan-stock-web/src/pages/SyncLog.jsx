import React, { useState, useEffect } from "react";
import { Database, Calendar, List, Search, RefreshCw, FileText, CheckCircle2, Download } from "lucide-react";
import { getSyncLogs, getStoredPrices, INITIAL_STOCK_NAMES } from "../services/stockService";
import { initFirebase } from "../firebase";

export default function SyncLog() {
  const [logs, setLogs] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("logs"); // 'logs' or 'prices'
  const [searchFilter, setSearchFilter] = useState("");
  const [firebaseStatus, setFirebaseStatus] = useState({ isMock: true, message: "" });

  const loadDatabaseData = async () => {
    setLoading(true);
    try {
      const status = initFirebase();
      setFirebaseStatus({ isMock: status.isMock, message: status.message });
      
      const [logsData, pricesData] = await Promise.all([
        getSyncLogs(),
        getStoredPrices()
      ]);
      
      setLogs(logsData);
      setPrices(pricesData);
    } catch (e) {
      console.error("Error loading sync data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseData();
  }, []);

  const handleClearLocalCache = () => {
    if (window.confirm("確定要清空本地模擬資料庫（LocalStorage）的資料嗎？這不會影響您的真實 Firebase。")) {
      localStorage.removeItem("mock_firebase_daily_prices");
      localStorage.removeItem("mock_firebase_sync_logs");
      loadDatabaseData();
    }
  };

  const handleExportObsidianNotes = () => {
    if (prices.length === 0) {
      alert("目前資料庫中無已儲存的股價資料可供匯出。請先進行同步！");
      return;
    }

    // Group prices by symbol
    const grouped = {};
    prices.forEach(p => {
      if (!grouped[p.symbol]) {
        grouped[p.symbol] = {
          name: p.name,
          symbol: p.symbol,
          records: []
        };
      }
      grouped[p.symbol].records.push(p);
    });

    // Create a markdown file download for each stock
    Object.values(grouped).forEach(stock => {
      // Sort records by date descending
      const sortedRecords = [...stock.records].sort((a, b) => b.date.localeCompare(a.date));
      
      const cleanSymbol = stock.symbol.replace("^", "");
      const fileName = `${cleanSymbol.split('.')[0]}_stock_notes.md`;
      
      // Build markdown content
      let md = `---\nsymbol: ${stock.symbol}\nname: ${stock.name}\ntags:\n  - stock/taiwan\n  - stock/${cleanSymbol.split('.')[0]}\ndate: ${new Date().toISOString().split('T')[0]}\n---\n\n`;
      md += `# 📊 ${stock.name} (${stock.symbol}) 投資日誌\n\n`;
      md += `此筆記由網頁系統匯出於 ${new Date().toLocaleString('zh-TW')}，包含了資料庫中同步的交易歷史數據。\n\n`;
      md += `## 10 日歷史交易數據\n\n`;
      md += `| 交易日期 | 開盤價 (首盤) | 收盤價 | 最高價 | 最低價 | 成交量 |\n`;
      md += `| :---: | :---: | :---: | :---: | :---: | :---: |\n`;
      
      sortedRecords.forEach(r => {
        md += `| ${r.date} | ${r.open !== null ? r.open.toFixed(2) : '--'} | ${r.close !== null ? r.close.toFixed(2) : '--'} | ${r.high !== null ? r.high.toFixed(2) : '--'} | ${r.low !== null ? r.low.toFixed(2) : '--'} | ${r.volume ? r.volume.toLocaleString() : '--'} |\n`;
      });
      
      md += `\n## 💡 投資評估筆記\n\n`;
      md += `- [ ] 今日個股籌碼分析 (法人買賣超)：\n`;
      md += `- [ ] 技術指標觀察 (日KD、MACD)：\n`;
      md += `- [ ] 支撐壓力價位評估：\n`;
      md += `- [ ] 預計交易策略與操作計劃：\n`;

      // Trigger download
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });

    alert(`已成功下載 ${Object.keys(grouped).length} 檔自選股的 Obsidian 筆記！請將下載的 Markdown 檔案直接放入您的 Obsidian Vault 中即可開始使用。`);
  };

  const filteredPrices = prices.filter(p => {
    if (!searchFilter.trim()) return true;
    const f = searchFilter.toUpperCase();
    return p.symbol.toUpperCase().includes(f) || p.name.includes(f);
  });

  const formatDate = (isoStr) => {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    return date.toLocaleString("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Firebase 同步日誌</h1>
          <p className="page-title-desc">檢視寫入 Firebase (或模擬資料庫) 中的收盤與開盤股價紀錄</p>
        </div>
        
        <div style={{ display: "flex", gap: "10px" }}>
          {prices.length > 0 && (
            <button className="btn btn-accent" onClick={handleExportObsidianNotes} title="將股價歷史資料匯出成 Obsidian 筆記">
              <Download size={16} />
              匯出 Obsidian 筆記
            </button>
          )}
          {firebaseStatus.isMock && (
            <button className="btn btn-secondary" style={{ color: "var(--color-down)" }} onClick={handleClearLocalCache}>
              清空模擬庫
            </button>
          )}
          <button className="btn btn-primary" onClick={loadDatabaseData} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} size={16} />
            重新整理
          </button>
        </div>
      </div>


      {/* Connection Indicator banner */}
      <div className="glass-panel" style={{ padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div className="status-badge" style={{ padding: "12px", borderRadius: "12px" }}>
            <Database size={24} color={firebaseStatus.isMock ? "hsl(45, 100%, 50%)" : "var(--color-up)"} />
          </div>
          <div>
            <div style={{ fontWeight: "700", fontSize: "1.1rem" }}>
              目前儲存庫：{firebaseStatus.isMock ? "LocalStorage (模擬資料庫)" : "Firebase Firestore (雲端)"}
            </div>
            <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "2px" }}>
              {firebaseStatus.isMock 
                ? "請在系統設定中輸入您的 Firebase API 憑證，以將股價上傳至雲端 Firestore。"
                : `已連接至 Firestore。雲端集合名稱：daily_prices / sync_logs`}
            </div>
          </div>
        </div>
        
        <div style={{ display: "flex", gap: "24px", fontSize: "0.9rem" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.8rem", textTransform: "uppercase" }}>同步執行次數</div>
            <strong style={{ fontSize: "1.3rem", color: "var(--text-primary)" }}>{logs.length}</strong>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "var(--text-secondary)", fontSize: "0.8rem", textTransform: "uppercase" }}>資料庫資料筆數</div>
            <strong style={{ fontSize: "1.3rem", color: "var(--text-primary)" }}>{prices.length}</strong>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--panel-border)", gap: "20px" }}>
        <button 
          className="btn" 
          style={{ 
            background: "none", 
            border: "none", 
            borderRadius: "0",
            padding: "12px 6px",
            color: activeTab === "logs" ? "var(--color-accent)" : "var(--text-secondary)",
            borderBottom: activeTab === "logs" ? "2px solid var(--color-accent)" : "none",
            fontWeight: activeTab === "logs" ? "700" : "500",
            cursor: "pointer"
          }}
          onClick={() => setActiveTab("logs")}
        >
          <FileText size={16} style={{ marginRight: "6px", verticalAlign: "middle" }} />
          同步紀錄執行日誌 ({logs.length})
        </button>
        <button 
          className="btn" 
          style={{ 
            background: "none", 
            border: "none", 
            borderRadius: "0",
            padding: "12px 6px",
            color: activeTab === "prices" ? "var(--color-accent)" : "var(--text-secondary)",
            borderBottom: activeTab === "prices" ? "2px solid var(--color-accent)" : "none",
            fontWeight: activeTab === "prices" ? "700" : "500",
            cursor: "pointer"
          }}
          onClick={() => setActiveTab("prices")}
        >
          <List size={16} style={{ marginRight: "6px", verticalAlign: "middle" }} />
          資料庫已存股價 ({prices.length})
        </button>
      </div>

      {/* Tab Contents */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
          <RefreshCw className="animate-spin" size={24} color="var(--color-primary)" />
        </div>
      ) : activeTab === "logs" ? (
        /* Logs Tab */
        <div className="glass-panel" style={{ padding: "10px" }}>
          {logs.length === 0 ? (
            <p style={{ color: "var(--text-secondary)", padding: "40px 0", textAlign: "center" }}>
              目前無資料庫同步紀錄。請前往「首頁」或「即時看盤」點擊同步按鈕。
            </p>
          ) : (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>執行時間</th>
                    <th>股票</th>
                    <th>代號</th>
                    <th style={{ textAlign: "right" }}>同步天數</th>
                    <th>存入位置</th>
                    <th>狀態</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, index) => (
                    <tr key={log.id || index}>
                      <td style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Calendar size={14} style={{ color: "var(--text-muted)" }} />
                        {formatDate(log.timestamp)}
                      </td>
                      <td style={{ fontWeight: "600" }}>{log.name}</td>
                      <td><span className="stock-symbol-badge">{log.symbol.split(".")[0]}</span></td>
                      <td style={{ textAlign: "right", fontWeight: "600" }}>{log.dateCount} 天</td>
                      <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                        {log.database || "Firestore"}
                      </td>
                      <td>
                        <span className="status-badge" style={{ background: "rgba(34,197,94,0.1)", color: "var(--color-up)", gap: "4px" }}>
                          <CheckCircle2 size={12} />
                          成功
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Prices Tab */
        <>
          <div className="glass-panel" style={{ padding: "16px 20px" }}>
            <div className="search-input-container" style={{ maxWidth: "350px" }}>
              <Search size={18} />
              <input 
                type="text" 
                className="search-input"
                placeholder="搜尋已存股票代號 / 名稱..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
              />
            </div>
          </div>

          <div className="glass-panel" style={{ padding: "10px" }}>
            {filteredPrices.length === 0 ? (
              <p style={{ color: "var(--text-secondary)", padding: "40px 0", textAlign: "center" }}>
                資料庫中尚無符合此條件的股價資料。
              </p>
            ) : (
              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>交易日期</th>
                      <th>股票</th>
                      <th>代號</th>
                      <th style={{ textAlign: "right" }}>開盤價 (首盤)</th>
                      <th style={{ textAlign: "right" }}>收盤價</th>
                      <th style={{ textAlign: "right" }}>最高</th>
                      <th style={{ textAlign: "right" }}>最低</th>
                      <th style={{ textAlign: "right" }}>成交量</th>
                      <th>同步時間</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPrices.map((price, index) => (
                      <tr key={price.id || index}>
                        <td style={{ fontWeight: "700" }}>{price.date}</td>
                        <td style={{ fontWeight: "600" }}>{price.name}</td>
                        <td><span className="stock-symbol-badge">{price.symbol.split(".")[0]}</span></td>
                        <td style={{ textAlign: "right", fontWeight: "600", color: "var(--color-accent)" }}>{price.open}</td>
                        <td style={{ textAlign: "right", fontWeight: "700", color: "var(--text-primary)" }}>{price.close}</td>
                        <td style={{ textAlign: "right" }}>{price.high}</td>
                        <td style={{ textAlign: "right" }}>{price.low}</td>
                        <td style={{ textAlign: "right" }}>{price.volume?.toLocaleString()}</td>
                        <td style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {formatDate(price.syncedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
