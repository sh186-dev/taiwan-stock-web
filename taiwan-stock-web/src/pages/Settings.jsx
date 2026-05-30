import React, { useState, useEffect } from "react";
import { getFirebaseConfig, saveFirebaseConfig, initFirebase } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { Settings, Shield, RefreshCw, AlertTriangle, CheckCircle, Database } from "lucide-react";

export default function SettingsPage({ resetToDefaultStocks, watchlist }) {
  const [config, setConfig] = useState({
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
    measurementId: "",
  });

  const [testResult, setTestResult] = useState({ status: "idle", message: "" });
  const [testing, setTesting] = useState(false);

  // Load existing configuration on page load
  useEffect(() => {
    const savedConfig = getFirebaseConfig();
    if (savedConfig) {
      setConfig({
        apiKey: savedConfig.apiKey || "",
        authDomain: savedConfig.authDomain || "",
        projectId: savedConfig.projectId || "",
        storageBucket: savedConfig.storageBucket || "",
        messagingSenderId: savedConfig.messagingSenderId || "",
        appId: savedConfig.appId || "",
        measurementId: savedConfig.measurementId || "",
      });
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig((prev) => ({ ...prev, [name]: value.trim() }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setTestResult({ status: "idle", message: "" });
    
    // Check if any required field is filled (or if we are clearing it)
    const hasValues = Object.values(config).some(val => val !== "");
    
    if (hasValues) {
      saveFirebaseConfig(config);
      setTestResult({
        status: "success",
        message: "Firebase 設定已儲存！請點擊下方的『測試連線』來驗證您的資料庫設定。"
      });
    } else {
      saveFirebaseConfig(null);
      setTestResult({
        status: "success",
        message: "Firebase 設定已清除，系統將切換回 LocalStorage 模擬資料庫模式。"
      });
    }
    
    // Reinitialize Firebase connections
    initFirebase();
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult({ status: "testing", message: "正在初始化 Firebase SDK 並寫入測試資料..." });

    try {
      // Reinitialize Firebase based on current inputs (save first)
      saveFirebaseConfig(config);
      const { db, isMock, error } = initFirebase();

      if (isMock) {
        throw new Error(error || "無法建立 Firebase 實例。請確認您的 API 金鑰和專案識別碼填寫正確。");
      }

      // Try writing to a test document in firestore
      const testDocRef = doc(db, "connection_test", "test_doc");
      await setDoc(testDocRef, {
        timestamp: new Date().toISOString(),
        client: "Taiwan Stock Web Tracker Test",
        status: "success"
      });

      setTestResult({
        status: "verified",
        message: "連線成功！Firebase Firestore 資料庫連線測試成功。現在資料將會安全寫入雲端。"
      });
    } catch (e) {
      setTestResult({
        status: "error",
        message: `連線失敗：${e.message}`
      });
    } finally {
      setTesting(false);
    }
  };

  const handleResetStocks = () => {
    if (window.confirm("確定要將自選股名單還原成預設的 10 檔股票嗎？這將覆蓋您目前手動新增的所有個股。")) {
      resetToDefaultStocks();
      alert("自選股已成功還原！");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>系統與 Firebase 設定</h1>
          <p className="page-title-desc">設定 Firebase API 金鑰連結雲端 Firestore，或還原自選股清單</p>
        </div>
      </div>

      <div className="grid-cols-2">
        {/* Firebase Config Panel */}
        <div className="glass-panel settings-section">
          <h3 style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
            <Database size={22} color="var(--color-accent)" />
            Firebase 資料庫設定
          </h3>

          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>API 金鑰 (apiKey) *</label>
              <input 
                type="text" 
                name="apiKey" 
                className="form-control"
                placeholder="AIzaSy..." 
                value={config.apiKey} 
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>專案識別碼 (projectId) *</label>
              <input 
                type="text" 
                name="projectId" 
                className="form-control" 
                placeholder="your-project-id" 
                value={config.projectId} 
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>授權網域 (authDomain)</label>
              <input 
                type="text" 
                name="authDomain" 
                className="form-control" 
                placeholder="your-project-id.firebaseapp.com" 
                value={config.authDomain} 
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>存儲桶 (storageBucket)</label>
              <input 
                type="text" 
                name="storageBucket" 
                className="form-control" 
                placeholder="your-project-id.appspot.com" 
                value={config.storageBucket} 
                onChange={handleChange}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div className="form-group">
                <label>訊息發送者識別碼</label>
                <input 
                  type="text" 
                  name="messagingSenderId" 
                  className="form-control" 
                  placeholder="123456789" 
                  value={config.messagingSenderId} 
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>應用程式識別碼 (appId)</label>
                <input 
                  type="text" 
                  name="appId" 
                  className="form-control" 
                  placeholder="1:123456:web:abcd" 
                  value={config.appId} 
                  onChange={handleChange}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                儲存設定
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={handleTestConnection}
                disabled={testing || !config.apiKey || !config.projectId}
              >
                {testing ? <RefreshCw className="animate-spin" size={16} /> : null}
                測試連線
              </button>
            </div>
          </form>

          {testResult.status !== "idle" && (
            <div 
              className={`alert ${
                testResult.status === "verified" || testResult.status === "success" 
                  ? "alert-success" 
                  : testResult.status === "testing" 
                    ? "alert-info" 
                    : "alert-warning"
              }`} 
              style={{ marginTop: "20px" }}
            >
              {testResult.status === "verified" && <CheckCircle size={18} />}
              {testResult.status === "error" && <AlertTriangle size={18} />}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        {/* System Settings & Setup Guides */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Watchlist Manager Panel */}
          <div className="glass-panel settings-section">
            <h3 style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
              <Settings size={22} color="var(--color-primary)" />
              自選股資料管理
            </h3>
            
            <p style={{ fontSize: "0.95rem", color: "var(--text-secondary)", marginBottom: "20px" }}>
              還原初始股票設定。預設名單包含大盤上市指數、6706 惠特、6919 康霈、00919 群益精選高息、0056 元大高股息、00673R 元大原油反1、00715L 期街口布蘭特正2、2812 台中銀、2883 凱基金、2884 玉山金。
            </p>

            <button className="btn btn-secondary" onClick={handleResetStocks} style={{ width: "100%", justifyContent: "center" }}>
              還原為預設 10 檔自選股
            </button>
          </div>

          {/* Guide Card */}
          <div className="glass-panel settings-section" style={{ background: "rgba(99,102,241,0.03)" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <Shield size={20} color="var(--color-accent)" />
              安全與說明
            </h3>
            
            <ul style={{ paddingLeft: "20px", fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <li>
                <strong>本地儲存安全：</strong>您的 Firebase API 憑證僅會儲存於您本地瀏覽器的 `localStorage` 中。不會上傳至任何第三方伺服器，非常安全。
              </li>
              <li>
                <strong>Firebase 設定指引：</strong>
                <ol style={{ paddingLeft: "15px", marginTop: "4px" }}>
                  <li>登入 Firebase 控制台並建立專案。</li>
                  <li>在專案設定中，新增「Web 應用程式」。</li>
                  <li>複製出現的 `firebaseConfig` 常數，將對應的欄位貼入左側表單中。</li>
                  <li>請至 Firestore Database 中啟用資料庫（選取測試模式或設定安全規則允許寫入）。</li>
                </ol>
              </li>
              <li>
                <strong>Firestore 安全規則：</strong>若您的資料庫在測試模式下，可以自由讀寫；若要上線，可設定唯有驗證使用者可讀寫。
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
