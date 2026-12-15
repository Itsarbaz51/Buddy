import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import apiClient, { getErrorMessage } from "../lib/apiClient";
import { clearAccessToken, loadAccessToken } from "../lib/cookieStore";
import { loadServerUrl } from "../config/env";
import { unregisterCallPushNotifications } from "../lib/pushNotifications";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/auth/me");
      const currentUser = data?.data?.user || data?.user || data?.data || null;
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      await loadServerUrl();
      await loadAccessToken();
      if (mounted) {
        await fetchMe();
        if (mounted) setIsInitializing(false);
      }
    };
    bootstrap();
    return () => {
      mounted = false;
    };
  }, [fetchMe]);

  const login = useCallback(
    async ({ email, password }) => {
      const response = await apiClient.post("/auth/login", { email, password });

      let currentUser =
        response?.data?.data?.user ||
        response?.data?.user ||
        null;

      // Verify /auth/me works with stored/active cookie session
      const meUser = await fetchMe();
      if (meUser) {
        currentUser = meUser;
      } else if (currentUser) {
        setUser(currentUser);
      }

      if (!currentUser) {
        throw new Error("Unable to retrieve authenticated user.");
      }

      if (currentUser.role !== "CUSTOMER") {
        // Keep customer-focused experience clear if a non-customer logs in
        await apiClient.post("/auth/logout").catch(() => {});
        await clearAccessToken();
        setUser(null);
        throw new Error(
          "This mobile app is for Buddy customers. Please log in with a customer account."
        );
      }

      queryClient.invalidateQueries();
      return currentUser;
    },
    [fetchMe, queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await unregisterCallPushNotifications().catch(() => {});
      await apiClient.post("/auth/logout");
    } catch {
      // Clear local session even if server logout fails
    } finally {
      await clearAccessToken();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    return fetchMe();
  }, [fetchMe]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user?.id),
        isInitializing,
        login,
        logout,
        refreshUser,
        getErrorMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
