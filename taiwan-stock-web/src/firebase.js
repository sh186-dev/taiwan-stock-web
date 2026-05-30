import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Helper to check and get Firebase Config from localStorage
export const getFirebaseConfig = () => {
  const saved = localStorage.getItem("firebase_config");
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse firebase config", e);
    }
  }
  return null;
};

// Save Firebase Config to localStorage
export const saveFirebaseConfig = (config) => {
  if (!config) {
    localStorage.removeItem("firebase_config");
  } else {
    localStorage.setItem("firebase_config", JSON.stringify(config));
  }
};

// Initialize Firebase dynamically
export const initFirebase = () => {
  const config = getFirebaseConfig();
  if (!config || !config.apiKey || !config.projectId) {
    return { db: null, isMock: true, message: "No Firebase configuration found. Running in local mock mode." };
  }
  try {
    const apps = getApps();
    const app = apps.length === 0 ? initializeApp(config) : getApp();
    const db = getFirestore(app);
    return { db, isMock: false, message: `Connected to Firestore project: ${config.projectId}` };
  } catch (e) {
    console.error("Firebase initialization failed:", e);
    return { db: null, isMock: true, error: e.message, message: `Failed to connect: ${e.message}. Running in local mock mode.` };
  }
};
