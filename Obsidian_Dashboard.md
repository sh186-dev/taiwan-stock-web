---
tags:
  - stock/taiwan
  - project/taiwan-stock-tracker
  - dashboard
date: 2026-05-30
---

# 📈 台股即時看板 - Obsidian 專案駕駛艙

歡迎使用您的 **台股即時股價看板與 Firebase 同步系統** Obsidian 專案駕駛艙。本面板提供專案結構速查、資料庫對接說明、看盤筆記範本以及交易紀錄工具。

---

## 🛠️ 專案快速連結

*   **專案目錄**: [taiwan-stock-web](file:///d:/03-AI/11-Antigravity/TEST-0530/taiwan-stock-web)
*   **前端入口**: [App.jsx](file:///d:/03-AI/11-Antigravity/TEST-0530/taiwan-stock-web/src/App.jsx)
*   **資料庫服務**: [stockService.js](file:///d:/03-AI/11-Antigravity/TEST-0530/taiwan-stock-web/src/services/stockService.js)
*   **開發配置**: [vite.config.js](file:///d:/03-AI/11-Antigravity/TEST-0530/taiwan-stock-web/vite.config.js)
*   **成果說明書**: [walkthrough.md](file:///C:/Users/user/.gemini/antigravity/brain/5ca8b394-c442-43da-8d70-acd20d604bff/walkthrough.md)

---

## 🔗 如何在 Obsidian 中連接此專案？

1.  **開啟本專案為 Vault**:
    - 開啟 Obsidian，點擊 **「開啟資料夾為儲存庫 (Open folder as vault)」**。
    - 選擇路徑：`D:\03-AI\11-Antigravity\TEST-0530`。
2.  **連結至您現有的 Vault (推薦)**:
    - 直接將此 `Obsidian_Dashboard.md` 檔案以及您從網站中匯出的個股 Markdown 筆記拖曳或複製到您平常使用的 Obsidian 資料夾中。
3.  **啟用 Dataview 套件 (選用)**:
    - 若您有安裝 Obsidian `Dataview` 外掛，可以使用下方的動態查詢語法自動彙整您的個股筆記。

---

## 📝 自選股追蹤清單與評級

您可以在下方欄位手動紀錄您的投資目標、持股水位與目標價格：

| 證券代號 | 股票名稱 | 投資評級 (買入/持有/觀望) | 目標價 (TWD) | 持股張數 | 備註 |
|:---:|:---|:---:|:---:|:---:|:---|
| `^TWII` | 上市指數 | - | - | - | 觀察大盤多空分界線 |
| `6706` | 惠特 | | | | 光電產業，注意製程設備更新 |
| `6919` | 康霈 | | | | 生技醫療，觀察新藥臨床進度 |
| `00919` | 群益精選高息 | | | | 高股息 ETF，固定配息收益 |
| `0056` | 元大高股息 | | | | 元老級高股息 ETF |
| `00673R` | 元大原油反1 | | | | 避險工具，原油空頭避險 |
| `00715L` | 街口布蘭特正2 | | | | 原油槓桿，原油波段操作 |
| `2812` | 台中銀 | | | | 地方金控，獲利穩健 |
| `2883` | 凱基金 | | | | 原開發金，壽險與證券雙引擎 |
| `2884` | 玉山金 | | | | 消費金融與數位轉型指標 |

---

## 📂 匯出至 Obsidian 的個股日誌範本

本專案的前端系統提供 **「匯出至 Obsidian」** 功能。您在網頁上點擊匯出後，會自動下載為 Markdown 檔案。匯出的檔案會符合以下格式：

```markdown
---
symbol: 2330.TW
name: 台積電
tags:
  - stock/taiwan
  - stock/2330
date: 2026-05-30
---
# 📊 台積電 (2330.TW) 股價日誌

## 10日歷史交易數據
| 日期 | 開盤價 (首盤) | 收盤價 | 最高價 | 最低價 | 成交量 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 2026-05-29 | 1000.00 | 1005.00 | 1010.00 | 995.00 | 28,430 |
| ... | ... | ... | ... | ... | ... |

## 💡 個人分析筆記
- [ ] 觀察今日收盤是否站穩均線。
- [ ] 籌碼面法人動向分析：
- [ ] 消息面與財報公布紀錄：
```

---

## 📊 Dataview 動態語法（若有安裝 Dataview 外掛）

如果您將從本網頁匯出的個股筆記放入同一個 `stocks` 資料夾，您可以在此 Dashboard 中貼上以下程式碼來自動整理所有股票的最新收盤：

```dataview
table symbol as "代號", name as "名稱", date as "交易日期"
from #stock/taiwan
sort symbol asc
```
