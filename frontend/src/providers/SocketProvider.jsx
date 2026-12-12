"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";

import { useCurrentUser } from "@/hooks/useAuth";

const SocketContext = createContext(null);

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://apibuddy.axentralabs.in";

export default function SocketProvider({ children }) {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useCurrentUser();

  const user =
    data?.data?.user ||
    data?.user ||
    data?.data ||
    null;

  const userId = user?.id;

  const canConnect =
    !isLoading &&
    !isError &&
    Boolean(userId) &&
    user?.role === "CUSTOMER" &&
    (!user?.status || user.status === "ACTIVE");

  const [socket, setSocket] = useState(null);

  const [socketConnected, setSocketConnected] =
    useState(false);

  const [socketError, setSocketError] =
    useState(null);

  useEffect(() => {
    if (!canConnect) {
      setSocket(null);
      setSocketConnected(false);
      setSocketError(null);
      return;
    }

    if (!SOCKET_URL) {
      setSocketError("Socket URL is missing");
      return;
    }

    const client = io(SOCKET_URL, {
      withCredentials: true,

      transports: ["polling", "websocket"],

      upgrade: true,

      reconnection: true,

      reconnectionAttempts: Infinity,

      reconnectionDelay: 1000,

      reconnectionDelayMax: 5000,

      timeout: 20000,

      autoConnect: false,
    });

    const onConnect = () => {
      console.log("Global socket connected:", client.id);

      setSocketConnected(true);
      setSocketError(null);

      queryClient.invalidateQueries({
        queryKey: ["calls", "contacts"],
      });
    };

    const onDisconnect = (reason) => {
      console.log("Global socket disconnected:", reason);

      setSocketConnected(false);
    };

    const onConnectError = (error) => {
      console.error("Global socket error:", error.message);

      setSocketConnected(false);
      setSocketError(error.message);
    };

    const reconnectSocket = () => {
      if (!client.connected && !client.active) {
        client.connect();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        reconnectSocket();
      }
    };

    client.on("connect", onConnect);

    client.on("disconnect", onDisconnect);

    client.on("connect_error", onConnectError);

    window.addEventListener("online", reconnectSocket);

    document.addEventListener(
      "visibilitychange",
      onVisibilityChange
    );

    setSocket(client);

    client.connect();

    return () => {
      window.removeEventListener(
        "online",
        reconnectSocket
      );

      document.removeEventListener(
        "visibilitychange",
        onVisibilityChange
      );

      client.off("connect", onConnect);

      client.off("disconnect", onDisconnect);

      client.off("connect_error", onConnectError);

      client.disconnect();
    };
  }, [canConnect, userId, queryClient]);

  return (
    <SocketContext.Provider
      value={{
        socket: canConnect ? socket : null,

        socketConnected:
          canConnect && socketConnected,

        socketError,

        user,

        isAuthenticated: Boolean(userId),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

// Global Socket Hook

export const useSocket = () => {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error(
      "useSocket must be used inside SocketProvider"
    );
  }

  return context;
};