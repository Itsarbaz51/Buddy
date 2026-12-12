import Constants from "expo-constants";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SERVER_URL_STORAGE_KEY = "@buddy_server_url";



let activeServerUrl = "https://apibuddy.axentralabs.in";

export const normalizeServerUrl = (url) => {
  const trimmed = String(url || "").trim().replace(/\/+$/, "");
  if (!trimmed) return activeServerUrl;
  if (trimmed.endsWith("/api")) {
    return trimmed.slice(0, -4);
  }
  return trimmed;
};

export const loadServerUrl = async () => {
  try {
    const saved = await AsyncStorage.getItem(SERVER_URL_STORAGE_KEY);
    if (saved) {
      activeServerUrl = normalizeServerUrl(saved);
    } else {
      activeServerUrl = activeServerUrl;
    }
  } catch {
    activeServerUrl = activeServerUrl;
  }
  return activeServerUrl;
};

export const setServerUrl = async (url) => {
  const normalized = normalizeServerUrl(url);
  activeServerUrl = normalized;
  try {
    await AsyncStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);

  } catch {
    // Ignore storage error, keep in-memory URL
    console.log()
  }
  return activeServerUrl;
};

export const resetServerUrl = async () => {
  activeServerUrl = activeServerUrl;
  try {
    await AsyncStorage.removeItem(SERVER_URL_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return activeServerUrl;
};

export const getServerUrl = () => activeServerUrl;

export const getApiBaseUrl = () => `${activeServerUrl}/api`;

export const getSocketUrl = () => activeServerUrl;
