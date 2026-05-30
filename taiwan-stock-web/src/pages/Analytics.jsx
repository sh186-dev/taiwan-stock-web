import React, { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from "chart.js";
import { Info, HelpCircle, BarChart2 } from "lucide-react";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Analytics({ watchlist, stockDataMap, selectedStock, setSelectedStock }) {
  const [compareStock, setCompareStock] = useState("");
  const [chartMode, setChartMode] = useState("close"); // 'close' or 'normalized'

  const currentStockData = stockDataMap[selectedStock];
  const compareStockData = stockDataMap[compareStock];

  // Auto-select first stock in watchlist if none is selected
  useEffect(() => {
    if (!selectedStock && watchlist.length > 0) {
      setSelectedStock(watchlist[0]);
    }
  }, [watchlist, selectedStock, setSelectedStock]);

  if (!currentStockData) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 0" }}>
        <p style={{ color: "var(--text-secondary)" }}>載入分析圖表中，請確認您的自選股名單含有股票...</p>
      </div>
    );
  }

  // Extract history
  const history = currentStockData.history || [];
  const dates = history.map(h => h.date);

  // Chart data setup
  let chartData = { labels: [], datasets: [] };
  let chartOptions = {};

  if (history.length > 0) {
    if (chartMode === "close" || !compareStockData || compareStockData.history.length === 0) {
      // Standard Price Chart for Selected Stock
      const closes = history.map(h => h.close);
      const opens = history.map(h => h.open);
      
      chartData = {
        labels: dates,
        datasets: [
          {
            label: `${currentStockData.name} 收盤價 (TWD)`,
            data: closes,
            borderColor: "rgba(99, 102, 241, 1)", // Indigo
            backgroundColor: "rgba(99, 102, 241, 0.08)",
            borderWidth: 3,
            pointBackgroundColor: "rgba(99, 102, 241, 1)",
            pointHoverRadius: 7,
            tension: 0.2,
            fill: true,
          },
          {
            label: `${currentStockData.name} 開盤/首盤價 (TWD)`,
            data: opens,
            borderColor: "rgba(6, 182, 212, 1)", // Cyber Teal
            borderDash: [5, 5],
            borderWidth: 2,
            pointBackgroundColor: "rgba(6, 182, 212, 1)",
            pointRadius: 3,
            tension: 0.2,
            fill: false,
          }
        ]
      };

      chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: { color: "rgba(255,255,255,0.7)", font: { family: "Outfit" } }
          },
          tooltip: {
            mode: "index",
            intersect: false,
            backgroundColor: "rgba(15, 15, 27, 0.9)",
            titleColor: "#fff",
            bodyColor: "#ccc",
            borderColor: "rgba(255,255,255,0.1)",
            borderWidth: 1,
            titleFont: { family: "Outfit" },
            bodyFont: { family: "Outfit" }
          }
        },
        scales: {
          x: {
            grid: { color: "rgba(255,255,255,0.03)" },
            ticks: { color: "rgba(255,255,255,0.5)", font: { family: "Outfit" } }
          },
          y: {
            grid: { color: "rgba(255,255,255,0.03)" },
            ticks: { color: "rgba(255,255,255,0.5)", font: { family: "Outfit" } }
          }
        }
      };
    } else {
      // Normalized Performance Comparison (both start at 0% change relative to day 0)
      const currentHistory = history;
      const compareHistory = compareStockData.history || [];
      
      // We align dates. We use currentHistory dates as baseline.
      const datesIntersection = currentHistory.map(h => h.date).filter(d => compareHistory.some(ch => ch.date === d));

      const currentBaseClose = currentHistory.find(h => h.date === datesIntersection[0])?.close || 1;
      const compareBaseClose = compareHistory.find(h => h.date === datesIntersection[0])?.close || 1;

      const currentPerf = datesIntersection.map(date => {
        const close = currentHistory.find(h => h.date === date)?.close || 0;
        return Number((((close - currentBaseClose) / currentBaseClose) * 100).toFixed(2));
      });

      const comparePerf = datesIntersection.map(date => {
        const close = compareHistory.find(h => h.date === date)?.close || 0;
        return Number((((close - compareBaseClose) / compareBaseClose) * 100).toFixed(2));
      });

      chartData = {
        labels: datesIntersection,
        datasets: [
          {
            label: `${currentStockData.name} 報酬率 (%)`,
            data: currentPerf,
            borderColor: "rgba(99, 102, 241, 1)",
            backgroundColor: "rgba(99, 102, 241, 0.05)",
            borderWidth: 3,
            pointBackgroundColor: "rgba(99, 102, 241, 1)",
            tension: 0.2,
            fill: true,
          },
          {
            label: `${compareStockData.name} 報酬率 (%)`,
            data: comparePerf,
            borderColor: "rgba(236, 72, 153, 1)", // Pink
            backgroundColor: "rgba(236, 72, 153, 0.05)",
            borderWidth: 3,
            pointBackgroundColor: "rgba(236, 72, 153, 1)",
            tension: 0.2,
            fill: true,
          }
        ]
      };

      chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: { color: "rgba(255,255,255,0.7)", font: { family: "Outfit" } }
          },
          tooltip: {
            mode: "index",
            intersect: false,
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += (context.parsed.y >= 0 ? "+" : "") + context.parsed.y + "%";
                }
                return label;
              }
            },
            backgroundColor: "rgba(15, 15, 27, 0.9)",
            titleColor: "#fff",
            bodyColor: "#ccc",
            borderColor: "rgba(255,255,255,0.1)",
            borderWidth: 1,
            titleFont: { family: "Outfit" },
            bodyFont: { family: "Outfit" }
          }
        },
        scales: {
          x: {
            grid: { color: "rgba(255,255,255,0.03)" },
            ticks: { color: "rgba(255,255,255,0.5)", font: { family: "Outfit" } }
          },
          y: {
            grid: { color: "rgba(255,255,255,0.03)" },
            ticks: { 
              color: "rgba(255,255,255,0.5)", 
              font: { family: "Outfit" },
              callback: (value) => (value >= 0 ? "+" : "") + value + "%"
            }
          }
        }
      };
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>個股分析與圖表</h1>
          <p className="page-title-desc">查看歷史價格變動趨勢與多股績效對比</p>
        </div>
      </div>

      <div className="grid-cols-2" style={{ gridTemplateColumns: "1fr 2fr" }}>
        {/* Control Box & Stats */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="glass-panel" style={{ padding: "24px" }}>
            <h3 style={{ marginBottom: "16px" }}>選擇分析個股</h3>
            
            <div className="form-group">
              <label>主要股票</label>
              <select 
                className="form-control" 
                value={selectedStock} 
                onChange={(e) => setSelectedStock(e.target.value)}
              >
                {watchlist.map(symbol => (
                  <option key={symbol} value={symbol}>
                    {stockDataMap[symbol]?.name || symbol} ({symbol.split(".")[0]})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>對比股票 (可選)</label>
              <select 
                className="form-control" 
                value={compareStock} 
                onChange={(e) => setCompareStock(e.target.value)}
              >
                <option value="">-- 無 --</option>
                {watchlist.filter(s => s !== selectedStock).map(symbol => (
                  <option key={symbol} value={symbol}>
                    {stockDataMap[symbol]?.name || symbol} ({symbol.split(".")[0]})
                  </option>
                ))}
              </select>
            </div>

            {compareStock && (
              <div className="form-group">
                <label>圖表模式</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button 
                    type="button"
                    className={`btn ${chartMode === "close" ? "btn-primary" : "btn-secondary"}`}
                    style={{ flex: 1, padding: "8px 12px", fontSize: "0.85rem" }}
                    onClick={() => setChartMode("close")}
                  >
                    原始收盤價
                  </button>
                  <button 
                    type="button"
                    className={`btn ${chartMode === "normalized" ? "btn-primary" : "btn-secondary"}`}
                    style={{ flex: 1, padding: "8px 12px", fontSize: "0.85rem" }}
                    onClick={() => setChartMode("normalized")}
                  >
                    累計報酬率 %
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick stock info */}
          <div className="glass-panel" style={{ padding: "24px" }}>
            <h3 style={{ marginBottom: "16px" }}>{currentStockData.name} 即時數據</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>股票代碼:</span>
                <span style={{ fontWeight: "600", fontFamily: "monospace" }}>{currentStockData.symbol}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>最新價格:</span>
                <span style={{ fontWeight: "700" }}>{currentStockData.latestPrice} TWD</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>漲跌變動:</span>
                <span style={{ fontWeight: "700" }} className={currentStockData.change >= 0 ? "text-up" : "text-down"}>
                  {currentStockData.change >= 0 ? "+" : ""}{currentStockData.change} ({currentStockData.changePercent >= 0 ? "+" : ""}{currentStockData.changePercent}%)
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>今日最高:</span>
                <span style={{ fontWeight: "600" }}>{currentStockData.high}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>今日最低:</span>
                <span style={{ fontWeight: "600" }}>{currentStockData.low}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.95rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>成交量:</span>
                <span style={{ fontWeight: "600" }}>{currentStockData.volume?.toLocaleString()} 股</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart Window */}
        <div className="glass-panel chart-container">
          <div className="chart-header">
            <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <BarChart2 size={20} color="var(--color-accent)" />
              {chartMode === "normalized" && compareStockData 
                ? `${currentStockData.name} vs ${compareStockData.name} 10 日報酬走勢`
                : `${currentStockData.name} 前 10 日股價走勢圖`}
            </h3>
            
            <div className="status-badge" style={{ fontSize: "0.75rem" }}>
              <Info size={12} style={{ marginRight: "4px" }} />
              資料來源: Yahoo Finance
            </div>
          </div>

          <div style={{ position: "relative", flexGrow: 1, height: "320px" }}>
            {history.length > 0 ? (
              <Line data={chartData} options={chartOptions} />
            ) : (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
                <p style={{ color: "var(--text-secondary)" }}>此股票尚無歷史價格資料</p>
              </div>
            )}
          </div>
          
          {chartMode === "normalized" && compareStockData && (
            <div className="alert alert-info" style={{ marginTop: "16px", padding: "10px 14px", fontSize: "0.8rem" }}>
              <HelpCircle size={14} style={{ flexShrink: 0 }} />
              <span>
                <strong>報酬率計算說明：</strong>此模式將兩檔股票在分析區間首日的收盤價視為基準（即 0%），用以比較兩者在接下來的 10 個交易日內的相對漲跌表現。
              </span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
