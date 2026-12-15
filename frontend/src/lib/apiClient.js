import axios from "axios";

export const apiClient = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "https://apibuddy.axentralabs.in/api",

  withCredentials: true,

  timeout: 30000,

  transitional: {
    clarifyTimeoutError: true,
  },
});

export default apiClient;