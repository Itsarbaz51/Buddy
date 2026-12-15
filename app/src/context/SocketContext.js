import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { Alert, AppState, NativeModules, Platform } from "react-native";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { mediaDevices, RTCPeerConnection, RTCSessionDescription, RTCIceCandidate } from "react-native-webrtc";
import InCallManager from "react-native-incall-manager";
import { setAudioModeAsync } from "expo-audio";
import * as Notifications from "expo-notifications";
import { getSocketUrl } from "../config/env";
import { getAccessTokenSync, loadAccessToken } from "../lib/cookieStore";
import apiClient from "../lib/apiClient";
import { hasRegisteredCallPushToken, registerCallPushNotifications } from "../lib/pushNotifications";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);
const hasNativeCallAudioManager = () => Boolean(NativeModules.InCallManager);

export function SocketProvider({ children }) {
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const activeCallRef = useRef(null);
  const incomingCallRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const localCallNotificationsRef = useRef(new Map());

  const canConnect =
    isAuthenticated &&
    Boolean(user?.id) &&
    user?.role === "CUSTOMER" &&
    (!user?.status || user.status === "ACTIVE");

  const updateActiveCall = useCallback((call) => {
    activeCallRef.current = call;
    setActiveCall(call);
  }, []);

  const updateIncomingCall = useCallback((call) => {
    incomingCallRef.current = call;
    setIncomingCall(call);
  }, []);

  const cleanupMedia = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    pendingCandidatesRef.current = [];
    setIsMuted(false);
    setIsSpeakerOn(false);
    if (hasNativeCallAudioManager()) {
      InCallManager.stopProximitySensor();
      InCallManager.stop();
    }
    void setAudioModeAsync({ allowsRecording: false, shouldRouteThroughEarpiece: false }).catch(() => {});
  }, []);

  const showIncomingCallNotification = useCallback(async (call) => {
    if (!call?.id || localCallNotificationsRef.current.has(call.id)) return;
    try {
      if (await hasRegisteredCallPushToken()) return;
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `${call.caller?.name || "Buddy User"} is calling`,
          body: "Incoming voice call",
          sound: "call-ringtone.wav",
          data: { type: "INCOMING_CALL", callId: call.id },
        },
        trigger: null,
      });
      localCallNotificationsRef.current.set(call.id, notificationId);
    } catch (error) {
      console.warn("Could not show the incoming call notification:", error?.message || error);
    }
  }, []);

  const clearCallNotification = useCallback(async (callId) => {
    const notificationId = localCallNotificationsRef.current.get(callId);
    if (notificationId) {
      localCallNotificationsRef.current.delete(callId);
      await Notifications.dismissNotificationAsync(notificationId).catch(() => {});
    }
    const presented = await Notifications.getPresentedNotificationsAsync().catch(() => []);
    await Promise.all(presented
      .filter((item) => item.request.content.data?.callId === callId)
      .map((item) => Notifications.dismissNotificationAsync(item.request.identifier).catch(() => {})));
  }, []);

  const getLocalAudioStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      shouldRouteThroughEarpiece: true,
    });
    if (hasNativeCallAudioManager()) {
      InCallManager.start({ media: "audio" });
      InCallManager.setSpeakerphoneOn(false);
      InCallManager.startProximitySensor();
    }
    const stream = await mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    localStreamRef.current = stream;
    return stream;
  }, []);

  const createPeerConnection = useCallback(async (call) => {
    if (peerRef.current) return peerRef.current;
    const stream = await getLocalAudioStream();
    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });
    peerRef.current = peer;
    stream.getAudioTracks().forEach((track) => peer.addTrack(track, stream));
    peer.onicecandidate = (event) => {
      if (!event.candidate || activeCallRef.current?.id !== call.id) return;
      socketRef.current?.timeout(10000).emit("call:ice-candidate", {
        callId: call.id,
        candidate: event.candidate.toJSON(),
      }, () => {});
    };
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "connected" && activeCallRef.current?.id === call.id) {
        socketRef.current?.timeout(10000).emit("call:connected", { callId: call.id }, () => {});
      } else if (["failed", "closed"].includes(peer.connectionState) && activeCallRef.current?.id === call.id) {
        socketRef.current?.timeout(10000).emit("call:end", { callId: call.id }, () => {});
        updateActiveCall(null);
        updateIncomingCall(null);
        cleanupMedia();
      }
    };
    return peer;
  }, [getLocalAudioStream, updateActiveCall, updateIncomingCall, cleanupMedia]);

  const socketRef = useRef(null);

  useEffect(() => {
    if (!canConnect) {
      setSocket(null);
      setSocketConnected(false);
      setSocketError(null);
      setIncomingCall(null);
      setActiveCall(null);
      activeCallRef.current = null;
      incomingCallRef.current = null;
      cleanupMedia();
      return;
    }

    void registerCallPushNotifications().catch((error) => {
      console.warn("Call notification registration failed:", error?.message || error);
    });

    const recoverIncomingCall = async () => {
      try {
        const { data } = await apiClient.get("/calls/incoming");
        const call = data?.data;
        if (call?.id && call.receiverId === user?.id && call.status === "RINGING") {
          updateIncomingCall(call);
        } else {
          const presented = await Notifications.getPresentedNotificationsAsync().catch(() => []);
          await Promise.all(presented
            .filter((item) => item.request.content.data?.type === "INCOMING_CALL")
            .map((item) => Notifications.dismissNotificationAsync(item.request.identifier).catch(() => {})));
          localCallNotificationsRef.current.clear();
        }
      } catch (error) {
        console.warn("Incoming call recovery failed:", error?.message || error);
      }
    };

    const openCallFromNotification = async (response) => {
      const callId = response?.notification?.request?.content?.data?.callId;
      if (!callId) return;
      try {
        const { data } = await apiClient.get(`/calls/${callId}`);
        const call = data?.data;
        if (!call || (call.callerId !== user?.id && call.receiverId !== user?.id)) return;
        if (call.status === "RINGING" && call.receiverId === user?.id) updateIncomingCall(call);
        else if (["ACCEPTED", "ONGOING"].includes(call.status)) updateActiveCall(call);
        else await clearCallNotification(callId);
      } catch (error) {
        console.warn("Call notification could not be opened:", error?.message || error);
      }
    };

    const notificationSub = Notifications.addNotificationResponseReceivedListener(
      openCallFromNotification
    );
    void Notifications.getLastNotificationResponseAsync().then(openCallFromNotification).catch(() => {});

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
        void recoverIncomingCall();
      });

      client.on("disconnect", () => {
        setSocketConnected(false);
      });

      client.on("connect_error", (err) => {
        setSocketConnected(false);
        setSocketError(err?.message || "Socket connection error");
      });

      socketRef.current = client;

      client.on("call:incoming", (call) => {
        updateIncomingCall(call);
        void showIncomingCallNotification(call);
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      });

      client.on("call:offer", async ({ callId, offer }) => {
        try {
          const call = activeCallRef.current;
          if (!call || call.id !== callId) return;
          const peer = await createPeerConnection(call);
          await peer.setRemoteDescription(new RTCSessionDescription(offer));
          for (const candidate of pendingCandidatesRef.current.splice(0)) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          client.timeout(10000).emit("call:answer", {
            callId,
            answer: { type: peer.localDescription.type, sdp: peer.localDescription.sdp },
          }, () => {});
        } catch (error) {
          console.error("Voice call answer failed:", error?.message || error);
        }
      });

      client.on("call:answer", async ({ callId, answer }) => {
        try {
          const peer = peerRef.current;
          if (activeCallRef.current?.id !== callId || !peer) return;
          await peer.setRemoteDescription(new RTCSessionDescription(answer));
          for (const candidate of pendingCandidatesRef.current.splice(0)) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
        } catch (error) {
          console.error("Voice call connection failed:", error?.message || error);
        }
      });

      client.on("call:ice-candidate", async ({ callId, candidate }) => {
        if (activeCallRef.current?.id !== callId) return;
        const peer = peerRef.current;
        if (!peer?.remoteDescription) {
          pendingCandidatesRef.current.push(candidate);
          return;
        }
        try { await peer.addIceCandidate(new RTCIceCandidate(candidate)); }
        catch (error) { console.error("Voice call network candidate failed:", error?.message || error); }
      });

      client.on("call:updated", async (call) => {
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
        if (!call) return;

        if (["REJECTED", "MISSED", "CANCELLED", "COMPLETED", "FAILED", "BUSY"].includes(call.status)) {
          void clearCallNotification(call.id);
          if (incomingCallRef.current?.id === call.id) updateIncomingCall(null);
          if (activeCallRef.current?.id === call.id) {
            updateActiveCall(null);
            cleanupMedia();
          }
        } else if (["ACCEPTED", "ONGOING", "RINGING"].includes(call.status)) {
          if (call.status === "ACCEPTED" || call.status === "ONGOING") {
            void clearCallNotification(call.id);
          }
          if (
            activeCallRef.current?.id === call.id ||
            (call.status === "ACCEPTED" && call.callerId === user?.id)
          ) updateActiveCall(call);
          if (
            call.status === "ACCEPTED" &&
            incomingCallRef.current?.id === call.id &&
            call.receiverId === user?.id
          ) {
            updateIncomingCall(null);
          }
          if (call.status === "ACCEPTED" && call.callerId === user?.id && activeCallRef.current?.id === call.id) {
            try {
              const peer = await createPeerConnection(call);
              const offer = await peer.createOffer();
              await peer.setLocalDescription(offer);
              client.timeout(10000).emit("call:offer", {
                callId: call.id,
                offer: { type: peer.localDescription.type, sdp: peer.localDescription.sdp },
              }, () => {});
            } catch (error) {
              console.error("Voice call offer failed:", error?.message || error);
              client.timeout(10000).emit("call:end", { callId: call.id }, () => {});
              updateActiveCall(null);
              cleanupMedia();
            }
          }
        }
      });

      setSocket(client);
      client.connect();
    };

    initSocket();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void recoverIncomingCall();
        void registerCallPushNotifications().catch((error) => {
          console.warn("Call notification registration failed:", error?.message || error);
        });
      }
      if (state === "active" && client && !client.connected && !client.active) {
        client.connect();
      }
    });

    return () => {
      isCancelled = true;
      appStateSub.remove();
      notificationSub.remove();
      if (client) {
        client.removeAllListeners();
        client.disconnect();
      }
      if (socketRef.current === client) socketRef.current = null;
    };
  }, [canConnect, user?.id, queryClient, cleanupMedia, updateActiveCall, updateIncomingCall, createPeerConnection, showIncomingCallNotification, clearCallNotification]);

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
    async ({ receiverId, bookingId }) => {
      try {
        await getLocalAudioStream();
        const data = await emitWithAck("call:initiate", {
          receiverId,
          type: "AUDIO",
          bookingId,
        });
        const latestCall = activeCallRef.current;
        updateActiveCall(
          latestCall?.id === data.id && latestCall.status !== "RINGING"
            ? latestCall
            : data
        );
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
        return data;
      } catch (error) {
        cleanupMedia();
        throw error;
      }
    },
    [emitWithAck, getLocalAudioStream, updateActiveCall, cleanupMedia, queryClient]
  );

  const acceptIncomingCall = useCallback(
    async (callId) => {
      const call = incomingCallRef.current;
      if (call?.id === callId) {
        await getLocalAudioStream();
        updateIncomingCall(null);
        updateActiveCall({ ...call, status: "ACCEPTED" });
      }
      try {
        const data = await emitWithAck("call:accept", { callId });
        updateIncomingCall(null);
        updateActiveCall(data);
        queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
        return data;
      } catch (error) {
        if (call?.id === callId) {
          updateActiveCall(null);
          updateIncomingCall(call);
          cleanupMedia();
        }
        throw error;
      }
    },
    [emitWithAck, getLocalAudioStream, updateIncomingCall, updateActiveCall, cleanupMedia, queryClient]
  );

  const rejectIncomingCall = useCallback(
    async (callId) => {
      const data = await emitWithAck("call:reject", { callId });
      updateIncomingCall(null);
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, updateIncomingCall, queryClient]
  );

  const endActiveCall = useCallback(
    async (callId) => {
      const data = await emitWithAck("call:end", { callId });
      updateActiveCall(null);
      updateIncomingCall(null);
      cleanupMedia();
      queryClient.invalidateQueries({ queryKey: ["calls", "history"] });
      return data;
    },
    [emitWithAck, updateActiveCall, updateIncomingCall, cleanupMedia, queryClient]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    localStreamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !nextMuted; });
    setIsMuted(nextMuted);
  }, [isMuted]);

  const toggleSpeaker = useCallback(async () => {
    if (Platform.OS === "android" && !hasNativeCallAudioManager()) {
      Alert.alert("App update required", "Install the latest Buddy app build to switch call audio routes.");
      return;
    }
    const nextSpeakerOn = !isSpeakerOn;
    if (hasNativeCallAudioManager()) {
      InCallManager.setSpeakerphoneOn(nextSpeakerOn);
      if (nextSpeakerOn) InCallManager.stopProximitySensor();
      else InCallManager.startProximitySensor();
    }
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      shouldRouteThroughEarpiece: !nextSpeakerOn,
    }).catch(() => {});
    setIsSpeakerOn(nextSpeakerOn);
  }, [isSpeakerOn]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        socketConnected,
        socketError,
        incomingCall,
        activeCall,
        isMuted,
        isSpeakerOn,
        speakerRouteAvailable: Platform.OS === "ios" || (Platform.OS === "android" && hasNativeCallAudioManager()),
        toggleMute,
        toggleSpeaker,
        setActiveCall: updateActiveCall,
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
