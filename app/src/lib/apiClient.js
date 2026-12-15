import axios from "axios";
import { Platform } from "react-native";
import { getApiBaseUrl } from "../config/env";
import {
  clearAccessToken,
  extractAccessTokenFromHeaders,
  getAccessTokenSync,
  loadAccessToken,
  saveAccessToken,
} from "./cookieStore";

export const apiClient = axios.create({
  withCredentials: true,
  timeout: 20000,
});

apiClient.interceptors.request.use(async (config) => {
  config.baseURL = getApiBaseUrl();

  if (Platform.OS !== "web") {
    const token = getAccessTokenSync() || (await loadAccessToken());
    if (token) {
      config.headers = config.headers || {};
      config.headers.Cookie = `accessToken=${token}`;
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  async (response) => {
    const token = extractAccessTokenFromHeaders(response.headers);
    if (token) {
      await saveAccessToken(token);
    }
    return response;
  },
  async (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = error?.config?.url || "";
      if (!requestUrl.includes("/auth/login")) {
        await clearAccessToken();
      }
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error) return fallback;

console.log(error)
//  if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
//    return "Cannot reach server. Check your backend server URL and Wi-Fi/emulator connection.";
//  }
//
//  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
//    return "Request timed out. Please try again.";
//  }if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
//    return "Cannot reach server. Check your backend server URL and Wi-Fi/emulator connection.";
//  }
//
//  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
//    return "Request timed out. Please try again.";
//  }

  const backendMessage = error?.response?.data?.message;
  const backendErrors = error?.response?.data?.errors;

  if (Array.isArray(backendErrors) && backendErrors.length > 0) {
    const joined = backendErrors
      .map((item) => item?.message)
      .filter(Boolean)
      .join(". ");
    if (joined) return joined;
  }

  if (Array.isArray(backendMessage)) {
    return backendMessage.filter((m) => typeof m === "string").join(", ") || fallback;
  }

  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage;
  }

  return error?.message || fallback;
};

export default apiClient;
