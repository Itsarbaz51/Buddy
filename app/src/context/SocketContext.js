import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { AppState, Platform } from "react-native";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { getSocketUrl } from "../config/env";
import { getAccessTokenSync, loadAccessToken } from "../lib/cookieStore";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);

  const canConnect =
    isAuthenticated &&
    Boolean(user?.id) &&
    user?.role === "CUSTOMER" &&
    (!user?.status || user.status === "ACTIVE");

  useEffect(() => {
    if (!canConnect) {
      setSocket(null);
      setSocketConnected(false);
      setSocketError(null);
      setIncomingCall(null);
      setActiveCall(null);
      return;
    }

    let client = null;
    let isCancelled = false;

    const initSocket = async () => {
      const socketUrl = getSocketUrl();
      if (!socketUrl) {
        setSocketError("Socket URL is missing");
        return;
      }

      const token = getAccessTokenSync() || (await loadAccessToken());
      if (isCancelled) return;

      const options = {
        withCredentials: true,
        transports: ["polling", "websocket"],
        upgrade: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1500,
        reconnectionDelayMax: 6000,
        timeout: 20000,
        autoConnect: false,
      };

      if (Platform.OS !== "web" && token) {
        options.extraHeaders = {
          Cookie: `accessToken=${token}`,
        };
      }

      client = io(socketUrl, options);

      client.on("connect", () => {
        setSocketConnected(true);
        setSocketError(null);
        queryClient.invalidateQueries({ queryKey: ["calls", "contacts"] });
      });

      client.on("disconnect", () => {
        setSocketConnected(false);
      });

      client.on("connect_error", (err) => {
        setSocketConnected(false);
        setSocketError(err?.message || "Socket connection error");
      });

      client.on("call:incoming", (call) => {
        setIncomingCall(call);
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      });

      client.on("call:updated", (call) => {
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
        if (!call) return;

        if (["REJECTED", "MISSED", "CANCELLED", "COMPLETED", "FAILED", "BUSY"].includes(call.status)) {
          setIncomingCall((prev) => (prev?.id === call.id ? null : prev));
          setActiveCall((prev) => (prev?.id === call.id ? null : prev));
        } else if (["ACCEPTED", "ONGOING", "RINGING"].includes(call.status)) {
          setActiveCall((prev) => (prev?.id === call.id ? call : prev));
        }
      });

      setSocket(client);
      client.connect();
    };

    initSocket();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active" && client && !client.connected && !client.active) {
        client.connect();
      }
    });

    return () => {
      isCancelled = true;
      appStateSub.remove();
      if (client) {
        client.removeAllListeners();
        client.disconnect();
      }
    };
  }, [canConnect, user?.id, queryClient]);

  const emitWithAck = useCallback(
    (event, payload) => {
      return new Promise((resolve, reject) => {
        if (!socket || !socket.connected) {
          return reject(new Error("Realtime server is not connected."));
        }
        socket.timeout(10000).emit(event, payload, (error, response) => {
          if (error) {
            return reject(new Error("Request timed out."));
          }
          if (!response?.success) {
            return reject(new Error(response?.message || "Call action failed."));
          }
          resolve(response.data);
        });
      });
    },
    [socket]
  );

  const initiateCall = useCallback(
    async ({ receiverId, callType = "AUDIO", bookingId }) => {
      const data = await emitWithAck("call:initiate", {
        receiverId,
        callType,
        bookingId,
      });
      setActiveCall(data);
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, queryClient]
  );

  const acceptIncomingCall = useCallback(
    async (callId) => {
      const data = await emitWithAck("call:accept", { callId });
      setIncomingCall(null);
      setActiveCall(data);
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, queryClient]
  );

  const rejectIncomingCall = useCallback(
    async (callId) => {
      const data = await emitWithAck("call:reject", { callId });
      setIncomingCall(null);
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, queryClient]
  );

  const endActiveCall = useCallback(
    async (callId) => {
      const data = await emitWithAck("call:end", { callId });
      setActiveCall(null);
      setIncomingCall(null);
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, queryClient]
  );

  return (
    <SocketContext.Provider
      value={{
        socket,
        socketConnected,
        socketError,
        incomingCall,
        activeCall,
        setActiveCall,
        setIncomingCall,
        initiateCall,
        acceptIncomingCall,
        rejectIncomingCall,
        endActiveCall,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error("useSocket must be used inside SocketProvider");
  }
  return ctx;
};
