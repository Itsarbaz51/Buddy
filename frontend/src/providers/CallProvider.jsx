"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";

import toast from "react-hot-toast";

import {
  Phone,
  PhoneOff,
  PhoneIncoming,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";

import { useSocket } from "@/providers/SocketProvider";

import { apiClient } from "@/lib/apiClient";

import {
  useInitiateCall,
  useAcceptCall,
  useRejectCall,
  useEndCall,
  useConnectCall,
  useSendCallOffer,
  useSendCallAnswer,
  useSendIceCandidate,
  CALL_QUERY_KEYS,
} from "@/hooks/useCall";

// ============================================
// CALL CONTEXT
// ============================================

const CallContext = createContext(null);

export const useGlobalCall = () => {
  const context = useContext(CallContext);

  if (!context) {
    throw new Error(
      "useGlobalCall must be used inside CallProvider"
    );
  }

  return context;
};

// ============================================
// CONFIGURATION
// ============================================

const ICE_SERVERS = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
    {
      urls: "stun:stun1.l.google.com:19302",
    },
  ],
};

const ACTIVE_STATUSES = [
  "RINGING",
  "ACCEPTED",
  "ONGOING",
];

const RING_TIMEOUT = 45000;

// ============================================
// HELPERS
// ============================================

const formatDuration = (seconds = 0) => {
  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remaining = seconds % 60;

  const time = `${String(minutes).padStart(
    2,
    "0"
  )}:${String(remaining).padStart(2, "0")}`;

  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${time}`
    : time;
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong";

const isRingingExpired = (call) => {
  if (!call?.ringingAt) return false;

  return (
    Date.now() -
      new Date(call.ringingAt).getTime() >=
    RING_TIMEOUT
  );
};

// ============================================
// AVATAR COMPONENT
// ============================================

function Avatar({
  user,
  size = "h-28 w-28",
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [user?.profilePhoto]);

  return (
    <div className={`relative shrink-0 ${size}`}>
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-indigo-600">
        {user?.profilePhoto && !failed ? (
          <img
            src={user.profilePhoto}
            alt={user.name || "User"}
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="text-3xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() ||
              "U"}
          </span>
        )}
      </div>
    </div>
  );
}

// ============================================
// GLOBAL CALL PROVIDER
// ============================================

export default function CallProvider({
  children,
}) {
  const queryClient = useQueryClient();

  const {
    socket,
    socketConnected,
    user,
  } = useSocket();

  const userId = user?.id;

  // ==========================================
  // STATES
  // ==========================================

  const [activeCall, setActiveCall] =
    useState(null);

  const [incomingCall, setIncomingCall] =
    useState(null);

  const [callDirection, setCallDirection] =
    useState(null);

  const [isMuted, setIsMuted] =
    useState(false);

  const [isCameraOff, setIsCameraOff] =
    useState(false);

  const [duration, setDuration] =
    useState(0);

  const [isPreparing, setIsPreparing] =
    useState(false);

  // ==========================================
  // REFS
  // ==========================================

  const peerRef = useRef(null);

  const localStreamRef = useRef(null);

  const remoteStreamRef = useRef(null);

  const localVideoRef = useRef(null);

  const remoteVideoRef = useRef(null);

  const remoteAudioRef = useRef(null);

  const ringtoneRef = useRef(null);

  const activeCallRef = useRef(null);

  const incomingCallRef = useRef(null);

  const directionRef = useRef(null);

  const pendingCandidatesRef = useRef([]);

  const offerSentRef = useRef(false);

  const preparingRef = useRef(false);

  const generationRef = useRef(0);

  const signalQueueRef = useRef(
    Promise.resolve()
  );

  const closedCallsRef = useRef(new Set());

  const socketRef = useRef(socket);

  socketRef.current = socket;

  // ==========================================
  // SOCKET MUTATION HOOKS
  // ==========================================

  const initiateCallMutation =
    useInitiateCall(socket);

  const acceptCallMutation =
    useAcceptCall(socket);

  const rejectCallMutation =
    useRejectCall(socket);

  const endCallMutation =
    useEndCall(socket);

  const connectCallMutation =
    useConnectCall(socket);

  const sendOfferMutation =
    useSendCallOffer(socket);

  const sendAnswerMutation =
    useSendCallAnswer(socket);

  const sendCandidateMutation =
    useSendIceCandidate(socket);

  const mutationsRef = useRef({});

  mutationsRef.current = {
    initiate: initiateCallMutation.mutateAsync,

    accept: acceptCallMutation.mutateAsync,

    reject: rejectCallMutation.mutateAsync,

    end: endCallMutation.mutateAsync,

    connect: connectCallMutation.mutateAsync,

    offer: sendOfferMutation.mutateAsync,

    answer: sendAnswerMutation.mutateAsync,

    candidate: sendCandidateMutation.mutateAsync,
  };

  // ==========================================
  // STATE HELPERS
  // ==========================================

  const updateActiveCall = (call) => {
    activeCallRef.current = call;

    setActiveCall(call);
  };

  const updateIncomingCall = (call) => {
    incomingCallRef.current = call;

    setIncomingCall(call);
  };

  const updateDirection = (direction) => {
    directionRef.current = direction;

    setCallDirection(direction);
  };

  const refreshCallData = () => {
    queryClient.invalidateQueries({
      queryKey: CALL_QUERY_KEYS.all,
    });
  };

  // ==========================================
  // RINGTONE
  // ==========================================

  const stopRingtone = () => {
    if (!ringtoneRef.current) return;

    ringtoneRef.current.pause();

    ringtoneRef.current.currentTime = 0;
  };

  useEffect(() => {
    const ringtone = new Audio(
      "/ringtone.mp3"
    );

    ringtone.loop = true;

    ringtone.volume = 0.8;

    ringtoneRef.current = ringtone;

    return () => {
      ringtone.pause();

      ringtoneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (
      incomingCall &&
      !activeCall &&
      !isPreparing
    ) {
      ringtoneRef.current
        ?.play()
        .catch(() => {
          // Browser may block autoplay.
        });

      if (navigator.vibrate) {
        navigator.vibrate([
          500,
          300,
          500,
          300,
          500,
        ]);
      }
    } else {
      stopRingtone();

      if (navigator.vibrate) {
        navigator.vibrate(0);
      }
    }

    return () => {
      stopRingtone();

      if (navigator.vibrate) {
        navigator.vibrate(0);
      }
    };
  }, [
    incomingCall?.id,
    activeCall?.id,
    isPreparing,
  ]);

  // ==========================================
  // CLOSE SYSTEM CALL NOTIFICATION
  // ==========================================

  const closeCallNotification = async (
    callId
  ) => {
    if (
      !callId ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    try {
      const registration =
        await navigator.serviceWorker.getRegistration();

      if (!registration) return;

      const notifications =
        await registration.getNotifications({
          tag: `call-${callId}`,
        });

      notifications.forEach(
        (notification) => {
          notification.close();
        }
      );
    } catch (error) {
      console.error(
        "Notification cleanup error:",
        error
      );
    }
  };

  // ==========================================
  // CLEANUP MEDIA
  // ==========================================

  const cleanupMedia = () => {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null;

      peerRef.current.ontrack = null;

      peerRef.current.onconnectionstatechange =
        null;

      peerRef.current.close();

      peerRef.current = null;
    }

    localStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    remoteStreamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    localStreamRef.current = null;

    remoteStreamRef.current = null;

    pendingCandidatesRef.current = [];

    offerSentRef.current = false;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
  };

  // ==========================================
  // RESET CALL
  // ==========================================

  const resetCall = ({
    rememberClosed = true,
  } = {}) => {
    const callId =
      activeCallRef.current?.id ||
      incomingCallRef.current?.id;

    if (callId && rememberClosed) {
      closedCallsRef.current.add(callId);

      if (closedCallsRef.current.size > 200) {
        const oldest =
          closedCallsRef.current
            .values()
            .next().value;

        closedCallsRef.current.delete(oldest);
      }
    }

    generationRef.current += 1;

    cleanupMedia();

    stopRingtone();

    if (callId) {
      void closeCallNotification(callId);
    }

    if (navigator.vibrate) {
      navigator.vibrate(0);
    }

    updateActiveCall(null);

    updateIncomingCall(null);

    updateDirection(null);

    setDuration(0);

    setIsMuted(false);

    setIsCameraOff(false);

    setIsPreparing(false);

    preparingRef.current = false;
  };

  // ==========================================
  // GET MICROPHONE / CAMERA
  // ==========================================

  const getLocalMedia = async (type) => {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }

    if (
      !navigator.mediaDevices?.getUserMedia
    ) {
      throw new Error(
        "Microphone and camera require HTTPS or localhost"
      );
    }

    const generation =
      generationRef.current;

    const stream =
      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,

          noiseSuppression: true,

          autoGainControl: true,
        },

        video:
          type === "VIDEO"
            ? {
                facingMode: "user",

                width: {
                  ideal: 1280,
                },

                height: {
                  ideal: 720,
                },
              }
            : false,
      });

    if (
      generation !== generationRef.current
    ) {
      stream
        .getTracks()
        .forEach((track) => track.stop());

      throw new Error("Call was cancelled");
    }

    localStreamRef.current = stream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject =
        stream;
    }

    return stream;
  };

  // ==========================================
  // ATTACH MEDIA
  // ==========================================

  const attachMedia = () => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject =
        localStreamRef.current;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject =
        remoteStreamRef.current;

      if (remoteStreamRef.current) {
        remoteVideoRef.current
          .play()
          .catch(() => {});
      }
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject =
        remoteStreamRef.current;

      if (remoteStreamRef.current) {
        remoteAudioRef.current
          .play()
          .catch(() => {
            toast.error(
              "Tap the audio player to enable call sound",
              {
                id: "call-audio",
              }
            );
          });
      }
    }
  };

  useEffect(() => {
    attachMedia();
  }, [
    activeCall?.id,
    activeCall?.status,
  ]);

  // ==========================================
  // CREATE WEBRTC PEER CONNECTION
  // ==========================================

  const createPeerConnection = async (
    call
  ) => {
    if (peerRef.current) {
      return peerRef.current;
    }

    const generation =
      generationRef.current;

    const stream =
      await getLocalMedia(call.type);

    if (
      generation !== generationRef.current ||
      activeCallRef.current?.id !== call.id
    ) {
      throw new Error(
        "Call is no longer active"
      );
    }

    if (peerRef.current) {
      return peerRef.current;
    }

    const peer = new RTCPeerConnection(
      ICE_SERVERS
    );

    peerRef.current = peer;

    stream.getTracks().forEach((track) => {
      peer.addTrack(track, stream);
    });

    // ICE CANDIDATES

    peer.onicecandidate = (event) => {
      if (
        !event.candidate ||
        activeCallRef.current?.id !== call.id
      ) {
        return;
      }

      mutationsRef.current
        .candidate({
          callId: call.id,

          candidate:
            event.candidate.toJSON(),
        })
        .catch((error) => {
          console.error(
            "ICE candidate error:",
            error
          );
        });
    };

    // REMOTE MEDIA

    peer.ontrack = (event) => {
      if (
        activeCallRef.current?.id !== call.id
      ) {
        return;
      }

      if (event.streams?.[0]) {
        remoteStreamRef.current =
          event.streams[0];
      } else {
        if (!remoteStreamRef.current) {
          remoteStreamRef.current =
            new MediaStream();
        }

        remoteStreamRef.current.addTrack(
          event.track
        );
      }

      attachMedia();
    };

    // CONNECTION STATUS

    peer.onconnectionstatechange =
      async () => {
        if (
          activeCallRef.current?.id !==
          call.id
        ) {
          return;
        }

        if (
          peer.connectionState ===
          "connected"
        ) {
          try {
            await mutationsRef.current.connect(
              call.id
            );
          } catch (error) {
            console.error(
              "Call connection update:",
              error
            );
          }
        }

        if (
          peer.connectionState === "failed"
        ) {
          toast.error(
            "Call connection failed"
          );

          try {
            await mutationsRef.current.end(
              call.id
            );
          } catch (error) {
            console.error(error);
          } finally {
            if (
              activeCallRef.current?.id ===
              call.id
            ) {
              resetCall();
            }
          }
        }
      };

    return peer;
  };

  // ==========================================
  // FLUSH ICE CANDIDATES
  // ==========================================

  const flushCandidates = async (peer) => {
    if (!peer?.remoteDescription) return;

    const candidates =
      pendingCandidatesRef.current.splice(0);

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error(
          "ICE candidate error:",
          error
        );
      }
    }
  };

  // ==========================================
  // CREATE WEBRTC OFFER
  // ==========================================

  const createOffer = async (call) => {
    if (offerSentRef.current) return;

    offerSentRef.current = true;

    try {
      const peer =
        await createPeerConnection(call);

      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);

      if (
        activeCallRef.current?.id !== call.id
      ) {
        return;
      }

      await mutationsRef.current.offer({
        callId: call.id,

        offer: {
          type: peer.localDescription.type,

          sdp: peer.localDescription.sdp,
        },
      });
    } catch (error) {
      offerSentRef.current = false;

      throw error;
    }
  };

  // ==========================================
  // GLOBAL INCOMING CALL HANDLER
  // ==========================================

  const showIncomingCall = (call) => {
    if (!call?.id) return;

    if (call.receiverId !== userId) return;

    if (call.status !== "RINGING") return;

    if (isRingingExpired(call)) return;

    if (
      closedCallsRef.current.has(call.id)
    ) {
      return;
    }

    if (
      activeCallRef.current ||
      preparingRef.current
    ) {
      return;
    }

    if (
      incomingCallRef.current?.id ===
      call.id
    ) {
      return;
    }

    if (incomingCallRef.current) return;

    updateIncomingCall(call);

    updateDirection("incoming");
  };

  // ==========================================
  // RECOVER PENDING INCOMING CALL
  // ==========================================

  const recoverPendingCall = async () => {
    const currentSocket = socketRef.current;

    if (
      !userId ||
      !currentSocket?.connected
    ) {
      return;
    }

    const generation =
      generationRef.current;

    try {
      const { data } = await apiClient.get(
        "/calls/incoming"
      );

      if (
        socketRef.current !== currentSocket ||
        generationRef.current !== generation
      ) {
        return;
      }

      const call = data?.data;

      if (call) {
        showIncomingCall(call);
      }
    } catch (error) {
      console.error(
        "Pending call recovery error:",
        getErrorMessage(error)
      );
    }
  };

  // ==========================================
  // RECOVER CURRENT CALL STATUS
  // ==========================================

  const recoverActiveCall = async () => {
    const currentCall =
      activeCallRef.current ||
      incomingCallRef.current;

    if (!currentCall?.id) return;

    try {
      const { data } = await apiClient.get(
        `/calls/${currentCall.id}`
      );

      const latestCall = data?.data;

      const currentId =
        activeCallRef.current?.id ||
        incomingCallRef.current?.id;

      if (currentId !== currentCall.id) {
        return;
      }

      if (
        !latestCall ||
        !ACTIVE_STATUSES.includes(
          latestCall.status
        )
      ) {
        resetCall();

        refreshCallData();

        return;
      }

      if (
        latestCall.status === "RINGING" &&
        isRingingExpired(latestCall)
      ) {
        resetCall();

        return;
      }

      if (activeCallRef.current) {
        updateActiveCall(latestCall);

        if (
          latestCall.status === "ACCEPTED" &&
          directionRef.current === "outgoing"
        ) {
          await createOffer(latestCall);
        }

        if (
          latestCall.status === "ACCEPTED" &&
          peerRef.current?.connectionState ===
            "connected"
        ) {
          await mutationsRef.current.connect(
            latestCall.id
          );
        }
      } else if (
        latestCall.status !== "RINGING"
      ) {
        resetCall();
      }
    } catch (error) {
      if (
        [403, 404].includes(
          error?.response?.status
        )
      ) {
        resetCall();
      }

      console.error(
        "Active call recovery:",
        getErrorMessage(error)
      );
    }
  };

  // ==========================================
  // GLOBAL SOCKET EVENTS
  // ==========================================

  useEffect(() => {
    if (!socket || !userId) return;

    const client = socket;

    let disposed = false;

    // SOCKET CONNECT

    const onConnect = () => {
      if (disposed) return;

      refreshCallData();

      void recoverPendingCall();

      void recoverActiveCall();
    };

    // SOCKET DISCONNECT

    const onDisconnect = () => {
      if (disposed) return;

      // Keep current call during temporary
      // signaling network interruptions.
      // Backend handles disconnect timeout.

      if (
        activeCallRef.current ||
        incomingCallRef.current
      ) {
        toast(
          "Connection interrupted. Reconnecting...",
          {
            id: "call-reconnecting",
          }
        );
      }
    };

    // CONNECTION ERROR

    const onConnectError = (error) => {
      console.error(
        "Global calling socket error:",
        error.message
      );
    };

    // INCOMING CALL

    const onIncomingCall = (call) => {
      if (disposed) return;

      showIncomingCall(call);
    };

    // CALL STATUS UPDATE

    const onCallUpdated = async (call) => {
      if (disposed || !call?.id) return;

      if (
        call.callerId !== userId &&
        call.receiverId !== userId
      ) {
        return;
      }

      refreshCallData();

      const currentCall =
        activeCallRef.current;

      const currentIncoming =
        incomingCallRef.current;

      const isCurrentCall =
        currentCall?.id === call.id ||
        currentIncoming?.id === call.id;

      // TERMINAL CALL STATUS

      if (
        !ACTIVE_STATUSES.includes(call.status)
      ) {
        closedCallsRef.current.add(call.id);

        void closeCallNotification(call.id);

        if (!isCurrentCall) return;

        const messages = {
          REJECTED: "Call declined",

          MISSED: "Call not answered",

          CANCELLED: "Call cancelled",

          COMPLETED: "Call ended",

          FAILED:
            call.failureReason ||
            "Call failed",

          BUSY: "User is busy",
        };

        toast(
          messages[call.status] ||
            "Call ended",
          {
            id: `call-${call.id}`,
          }
        );

        resetCall();

        return;
      }

      if (
        closedCallsRef.current.has(call.id)
      ) {
        return;
      }

      // RECOVER RINGING CALL

      if (call.status === "RINGING") {
        if (currentCall?.id === call.id) {
          updateActiveCall(call);
        } else if (
          call.receiverId === userId
        ) {
          showIncomingCall(call);
        }

        return;
      }

      if (!isCurrentCall) return;

      // Another browser tab may have
      // accepted the incoming call.

      if (
        !currentCall &&
        currentIncoming &&
        !preparingRef.current
      ) {
        resetCall();

        return;
      }

      updateActiveCall(call);

      updateIncomingCall(null);

      stopRingtone();

      void closeCallNotification(call.id);

      // CALLER CREATES WEBRTC OFFER

      if (
        call.status === "ACCEPTED" &&
        directionRef.current === "outgoing"
      ) {
        try {
          await createOffer(call);
        } catch (error) {
          toast.error(
            getErrorMessage(error)
          );

          try {
            await mutationsRef.current.end(
              call.id
            );
          } catch {}

          if (
            activeCallRef.current?.id ===
            call.id
          ) {
            resetCall();
          }
        }
      }
    };

    // ========================================
    // SERIALIZE SIGNALING EVENTS
    // ========================================

    const enqueueSignal =
      (handler) => (payload) => {
        const generation =
          generationRef.current;

        signalQueueRef.current =
          signalQueueRef.current
            .then(() => {
              if (
                disposed ||
                generation !==
                  generationRef.current
              ) {
                return;
              }

              return handler(payload);
            })
            .catch((error) => {
              console.error(
                "WebRTC signaling error:",
                error
              );
            });
      };

    // ========================================
    // RECEIVE OFFER
    // ========================================

    const onOffer = enqueueSignal(
      async ({ callId, offer }) => {
        const call = activeCallRef.current;

        if (
          !call ||
          call.id !== callId ||
          directionRef.current !== "incoming"
        ) {
          return;
        }

        const peer =
          await createPeerConnection(call);

        await peer.setRemoteDescription(
          new RTCSessionDescription(offer)
        );

        await flushCandidates(peer);

        const answer =
          await peer.createAnswer();

        await peer.setLocalDescription(
          answer
        );

        if (
          activeCallRef.current?.id !==
          callId
        ) {
          return;
        }

        await mutationsRef.current.answer({
          callId,

          answer: {
            type: peer.localDescription.type,

            sdp: peer.localDescription.sdp,
          },
        });
      }
    );

    // ========================================
    // RECEIVE ANSWER
    // ========================================

    const onAnswer = enqueueSignal(
      async ({ callId, answer }) => {
        if (
          activeCallRef.current?.id !==
            callId ||
          !peerRef.current ||
          directionRef.current !== "outgoing"
        ) {
          return;
        }

        const peer = peerRef.current;

        await peer.setRemoteDescription(
          new RTCSessionDescription(answer)
        );

        await flushCandidates(peer);
      }
    );

    // ========================================
    // RECEIVE ICE CANDIDATE
    // ========================================

    const onCandidate = enqueueSignal(
      async ({ callId, candidate }) => {
        if (
          activeCallRef.current?.id !==
          callId
        ) {
          return;
        }

        const peer = peerRef.current;

        if (
          !peer ||
          !peer.remoteDescription
        ) {
          pendingCandidatesRef.current.push(
            candidate
          );

          return;
        }

        await peer.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      }
    );

    // ========================================
    // REGISTER SOCKET LISTENERS
    // ========================================

    client.on("connect", onConnect);

    client.on("disconnect", onDisconnect);

    client.on(
      "connect_error",
      onConnectError
    );

    client.on(
      "call:incoming",
      onIncomingCall
    );

    client.on(
      "call:updated",
      onCallUpdated
    );

    client.on("call:offer", onOffer);

    client.on("call:answer", onAnswer);

    client.on(
      "call:ice-candidate",
      onCandidate
    );

    // Socket may already be connected.

    if (client.connected) {
      onConnect();
    }

    // ========================================
    // CLEANUP SOCKET LISTENERS
    // ========================================

    return () => {
      disposed = true;

      client.off("connect", onConnect);

      client.off(
        "disconnect",
        onDisconnect
      );

      client.off(
        "connect_error",
        onConnectError
      );

      client.off(
        "call:incoming",
        onIncomingCall
      );

      client.off(
        "call:updated",
        onCallUpdated
      );

      client.off("call:offer", onOffer);

      client.off("call:answer", onAnswer);

      client.off(
        "call:ice-candidate",
        onCandidate
      );

      resetCall({
        rememberClosed: false,
      });

      closedCallsRef.current.clear();
    };
  }, [socket, userId]);

  // ==========================================
  // RECOVER CALL ON PAGE FOCUS
  // ==========================================

  useEffect(() => {
    if (!userId || !socketConnected) {
      return;
    }

    const recover = () => {
      if (
        document.visibilityState !==
        "visible"
      ) {
        return;
      }

      void recoverPendingCall();

      void recoverActiveCall();
    };

    window.addEventListener(
      "focus",
      recover
    );

    document.addEventListener(
      "visibilitychange",
      recover
    );

    window.addEventListener(
      "online",
      recover
    );

    return () => {
      window.removeEventListener(
        "focus",
        recover
      );

      document.removeEventListener(
        "visibilitychange",
        recover
      );

      window.removeEventListener(
        "online",
        recover
      );
    };
  }, [userId, socketConnected]);

  // ==========================================
  // SERVICE WORKER MESSAGE HANDLER
  // ==========================================

  useEffect(() => {
    if (
      !userId ||
      !socketConnected ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const onMessage = (event) => {
      const message = event.data;

      if (
        message?.type === "INCOMING_CALL" ||
        message?.type === "OPEN_CALL"
      ) {
        void recoverPendingCall();
      }

      if (
        message?.type === "CALL_ENDED"
      ) {
        void recoverActiveCall();
      }
    };

    navigator.serviceWorker.addEventListener(
      "message",
      onMessage
    );

    return () => {
      navigator.serviceWorker.removeEventListener(
        "message",
        onMessage
      );
    };
  }, [userId, socketConnected]);

  // ==========================================
  // INCOMING CALL EXPIRATION
  // ==========================================

  useEffect(() => {
    if (!incomingCall?.id) return;

    const callId = incomingCall.id;

    const ringingAt = new Date(
      incomingCall.ringingAt || Date.now()
    ).getTime();

    const remaining = Math.max(
      0,
      ringingAt + RING_TIMEOUT - Date.now()
    );

    const timer = setTimeout(() => {
      if (
        incomingCallRef.current?.id !==
        callId
      ) {
        return;
      }

      resetCall();

      refreshCallData();
    }, remaining);

    return () => clearTimeout(timer);
  }, [
    incomingCall?.id,
    incomingCall?.ringingAt,
  ]);

  // ==========================================
  // CALL TIMER
  // ==========================================

  useEffect(() => {
    if (
      activeCall?.status !== "ONGOING" ||
      !activeCall?.connectedAt
    ) {
      return;
    }

    const startedAt = new Date(
      activeCall.connectedAt
    ).getTime();

    const updateTimer = () => {
      setDuration(
        Math.max(
          0,

          Math.floor(
            (Date.now() - startedAt) / 1000
          )
        )
      );
    };

    updateTimer();

    const interval = setInterval(
      updateTimer,
      1000
    );

    return () => clearInterval(interval);
  }, [
    activeCall?.status,
    activeCall?.connectedAt,
  ]);

  // ==========================================
  // START OUTGOING CALL
  // ==========================================

  const handleStartCall = async (
    contact,
    type = "AUDIO"
  ) => {
    if (!socketRef.current?.connected) {
      toast.error(
        "Calling server is disconnected"
      );

      return;
    }

    if (
      !contact?.canCall ||
      !contact?.bookingId ||
      contact.bookingStatus !== "ACCEPTED"
    ) {
      toast.error(
        "Calling permission is not available"
      );

      return;
    }

    if (
      activeCallRef.current ||
      incomingCallRef.current ||
      preparingRef.current
    ) {
      toast.error(
        "Another call is already active"
      );

      return;
    }

    preparingRef.current = true;

    setIsPreparing(true);

    const generation =
      generationRef.current;

    let createdCall = null;

    try {
      await getLocalMedia(type);

      updateDirection("outgoing");

      createdCall =
        await mutationsRef.current.initiate({
          bookingId: contact.bookingId,

          type,
        });

      if (
        generation !== generationRef.current
      ) {
        if (
          createdCall?.id &&
          ACTIVE_STATUSES.includes(
            createdCall.status
          )
        ) {
          await mutationsRef.current.end(
            createdCall.id
          );
        }

        return;
      }

      if (
        !createdCall ||
        !ACTIVE_STATUSES.includes(
          createdCall.status
        ) ||
        closedCallsRef.current.has(
          createdCall.id
        )
      ) {
        toast.error(
          createdCall?.failureReason ||
            "User is unavailable"
        );

        resetCall();

        return;
      }

      updateActiveCall(createdCall);

      if (
        createdCall.status === "ACCEPTED"
      ) {
        await createOffer(createdCall);
      }
    } catch (error) {
      if (
        generation !== generationRef.current
      ) {
        return;
      }

      toast.error(
        getErrorMessage(error)
      );

      if (createdCall?.id) {
        try {
          await mutationsRef.current.end(
            createdCall.id
          );
        } catch {}
      }

      resetCall();
    } finally {
      if (
        generation === generationRef.current
      ) {
        preparingRef.current = false;

        setIsPreparing(false);
      }
    }
  };

  // ==========================================
  // ACCEPT INCOMING CALL
  // ==========================================

  const handleAcceptCall = async () => {
    const call = incomingCallRef.current;

    if (
      !call ||
      preparingRef.current
    ) {
      return;
    }

    if (!socketRef.current?.connected) {
      toast.error(
        "Reconnecting to calling server"
      );

      return;
    }

    if (isRingingExpired(call)) {
      toast.error("Call has expired");

      resetCall();

      return;
    }

    preparingRef.current = true;

    setIsPreparing(true);

    stopRingtone();

    const generation =
      generationRef.current;

    let accepted = false;

    try {
      await getLocalMedia(call.type);

      updateDirection("incoming");

      updateActiveCall(call);

      await createPeerConnection(call);

      const acceptedCall =
        await mutationsRef.current.accept(
          call.id
        );

      accepted = true;

      if (
        generation !==
          generationRef.current ||
        closedCallsRef.current.has(call.id)
      ) {
        return;
      }

      if (
        activeCallRef.current?.status !==
        "ONGOING"
      ) {
        updateActiveCall(acceptedCall);
      }

      updateIncomingCall(null);

      void closeCallNotification(call.id);
    } catch (error) {
      if (
        generation !== generationRef.current
      ) {
        return;
      }

      toast.error(
        getErrorMessage(error)
      );

      if (accepted) {
        try {
          await mutationsRef.current.end(
            call.id
          );
        } catch {}
      }

      resetCall({
        rememberClosed: accepted,
      });

      if (!accepted) {
        void recoverPendingCall();
      }
    } finally {
      if (
        generation === generationRef.current
      ) {
        preparingRef.current = false;

        setIsPreparing(false);
      }
    }
  };

  // ==========================================
  // REJECT INCOMING CALL
  // ==========================================

  const handleRejectCall = async () => {
    const call = incomingCallRef.current;

    if (!call) return;

    if (!socketRef.current?.connected) {
      toast.error(
        "Calling server is disconnected"
      );

      return;
    }

    try {
      await mutationsRef.current.reject(
        call.id
      );

      if (
        incomingCallRef.current?.id ===
        call.id
      ) {
        resetCall();
      }
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );

      void recoverActiveCall();
    }
  };

  // ==========================================
  // END ACTIVE CALL
  // ==========================================

  const handleEndCall = async () => {
    const call = activeCallRef.current;

    if (!call) return;

    resetCall();

    try {
      await mutationsRef.current.end(
        call.id
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error)
      );
    }
  };

  // ==========================================
  // MICROPHONE TOGGLE
  // ==========================================

  const toggleMicrophone = () => {
    const tracks =
      localStreamRef.current?.getAudioTracks() ||
      [];

    if (!tracks.length) return;

    const nextMuted = !isMuted;

    tracks.forEach((track) => {
      track.enabled = !nextMuted;
    });

    setIsMuted(nextMuted);
  };

  // ==========================================
  // CAMERA TOGGLE
  // ==========================================

  const toggleCamera = () => {
    const tracks =
      localStreamRef.current?.getVideoTracks() ||
      [];

    if (!tracks.length) return;

    const nextCameraOff = !isCameraOff;

    tracks.forEach((track) => {
      track.enabled = !nextCameraOff;
    });

    setIsCameraOff(nextCameraOff);
  };

  // ==========================================
  // CALL INFORMATION
  // ==========================================

  const currentCallUser =
    callDirection === "incoming"
      ? activeCall?.caller
      : activeCall?.receiver;

  const callStatusText = {
    RINGING: callDirection === "incoming" ? "Ringing..." : "Calling...",
    ACCEPTED: "Connecting...",
    ONGOING: formatDuration(duration),
  };

  const busy =
    isPreparing ||
    Boolean(activeCall) ||
    Boolean(incomingCall);

  // ==========================================
  // GLOBAL PROVIDER UI
  // ==========================================

  return (
    <CallContext.Provider
      value={{
        activeCall,

        incomingCall,

        callDirection,

        socketConnected,

        isPreparing,

        isMuted,

        isCameraOff,

        duration,

        busy,

        handleStartCall,

        handleAcceptCall,

        handleRejectCall,

        handleEndCall,

        toggleMicrophone,

        toggleCamera,

        recoverPendingCall,

        refreshCallData,
      }}
    >
      {children}

      {/* =====================================
          GLOBAL INCOMING CALL POPUP
      ===================================== */}

      {incomingCall && !activeCall && (
        <div className="fixed inset-0 z-9998 flex items-center justify-center bg-slate-950/70 p-5 backdrop-blur-sm">

          <div className="w-full max-w-sm overflow-hidden rounded-[32px] bg-[#111C32] px-6 py-9 text-center text-white shadow-2xl">

            {/* CALL TYPE */}

            <div className="mb-7 flex items-center justify-center gap-2 text-xs font-medium text-indigo-300">
              <PhoneIncoming size={16} />

              Incoming{" "}
              {incomingCall.type === "VIDEO"
                ? "video"
                : "audio"}{" "}
              call
            </div>

            {/* CALLER AVATAR */}

            <div className="mx-auto mb-5 flex h-32 w-32 animate-pulse items-center justify-center rounded-full border border-indigo-400/30 bg-indigo-500/10">
              <Avatar
                user={incomingCall.caller}
                size="h-28 w-28"
              />
            </div>

            {/* CALLER NAME */}

            <h2 className="text-2xl font-bold">
              {incomingCall.caller?.name ||
                "Buddy User"}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Buddy Calling
            </p>

            {!socketConnected && (
              <p className="mt-3 text-xs text-amber-400">
                Reconnecting...
              </p>
            )}

            {/* CALL BUTTONS */}

            <div className="mt-10 flex justify-center gap-12">

              {/* DECLINE BUTTON */}

              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={
                    rejectCallMutation.isPending ||
                    isPreparing ||
                    !socketConnected
                  }
                  onClick={handleRejectCall}
                  aria-label="Decline call"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/20 transition hover:bg-red-600 disabled:opacity-50"
                >
                  <PhoneOff size={26} />
                </button>

                <span className="mt-3 text-xs text-slate-300">
                  Decline
                </span>
              </div>

              {/* ACCEPT BUTTON */}

              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={
                    isPreparing ||
                    !socketConnected
                  }
                  onClick={handleAcceptCall}
                  aria-label="Accept call"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:opacity-50"
                >
                  {isPreparing ? (
                    <Loader2
                      size={25}
                      className="animate-spin"
                    />
                  ) : incomingCall.type ===
                    "VIDEO" ? (
                    <Video size={27} />
                  ) : (
                    <Phone size={26} />
                  )}
                </button>

                <span className="mt-3 text-xs text-slate-300">
                  Accept
                </span>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* =====================================
          GLOBAL ACTIVE CALL SCREEN
      ===================================== */}

      {activeCall && (
        <div className="fixed inset-0 z-9999 flex flex-col bg-[#101A2D] text-white">

          {/* ==================================
              CALL HEADER
          ================================== */}

          <div className="relative z-20 flex items-center justify-between px-5 pb-4 pt-[max(20px,env(safe-area-inset-top))]">

            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <ShieldCheck
                size={18}
                className="text-emerald-400"
              />

              Buddy Call
            </div>

            <div className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
              {activeCall.type === "VIDEO"
                ? "Video Call"
                : "Audio Call"}
            </div>

          </div>

          {!socketConnected && (
            <div className="bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-300">
              Connection interrupted.
              Reconnecting...
            </div>
          )}

          {/* ==================================
              VIDEO CALL SCREEN
          ================================== */}

          {activeCall.type === "VIDEO" ? (
            <div className="relative min-h-0 flex-1 overflow-hidden">

              {/* REMOTE VIDEO */}

              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />

              {/* RINGING / CONNECTING */}

              {activeCall.status !==
                "ONGOING" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#101A2D]">

                  <Avatar
                    user={currentCallUser}
                    size="h-28 w-28"
                  />

                  <h2 className="mt-5 text-2xl font-bold">
                    {currentCallUser?.name ||
                      "Buddy User"}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    {
                      callStatusText[
                        activeCall.status
                      ]
                    }
                  </p>

                </div>
              )}

              {/* LOCAL VIDEO PREVIEW */}

              <div className="absolute right-4 top-3 z-10 h-40 w-28 overflow-hidden rounded-2xl border-2 border-white/20 bg-slate-800 shadow-xl sm:h-52 sm:w-36">

                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`h-full w-full object-cover ${
                    isCameraOff
                      ? "invisible"
                      : ""
                  }`}
                />

                {isCameraOff && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <VideoOff
                      size={25}
                      className="text-slate-400"
                    />
                  </div>
                )}

              </div>

              {/* VIDEO CALL TIMER */}

              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-5 py-2 text-sm backdrop-blur-md">
                {
                  callStatusText[
                    activeCall.status
                  ]
                }
              </div>

            </div>
          ) : (

            /* ================================
               AUDIO CALL SCREEN
            ================================ */

            <div className="flex flex-1 flex-col items-center justify-center px-5">

              {/* USER AVATAR */}

              <div className="flex h-44 w-44 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-500/5">

                <div className="flex h-36 w-36 items-center justify-center rounded-full border border-indigo-400/30 bg-indigo-500/10">

                  <Avatar
                    user={currentCallUser}
                    size="h-28 w-28"
                  />

                </div>

              </div>

              {/* USER NAME */}

              <h2 className="mt-7 text-3xl font-bold">
                {currentCallUser?.name ||
                  "Buddy User"}
              </h2>

              {/* CALL STATUS */}

              <p
                className={`mt-3 text-base ${
                  activeCall.status ===
                  "ONGOING"
                    ? "text-emerald-400"
                    : "text-slate-400"
                }`}
              >
                {
                  callStatusText[
                    activeCall.status
                  ]
                }
              </p>

              {/* REMOTE AUDIO */}

              <audio
                ref={remoteAudioRef}
                autoPlay
                controls
                className="mt-6 h-8 max-w-55 opacity-70"
              />

            </div>
          )}

          {/* ==================================
              CALL CONTROLS
          ================================== */}

          <div className="relative z-20 flex justify-center gap-6 bg-[#101A2D] px-4 pt-6 pb-[max(32px,env(safe-area-inset-bottom))]">

            {/* MICROPHONE BUTTON */}

            <div className="flex flex-col items-center gap-2">

              <button
                type="button"
                onClick={toggleMicrophone}
                aria-label={
                  isMuted
                    ? "Unmute microphone"
                    : "Mute microphone"
                }
                className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
                  isMuted
                    ? "bg-white text-slate-900"
                    : "bg-white/10 text-white"
                }`}
              >
                {isMuted ? (
                  <MicOff size={24} />
                ) : (
                  <Mic size={24} />
                )}
              </button>

              <span className="text-xs text-slate-400">
                {isMuted
                  ? "Unmute"
                  : "Mute"}
              </span>

            </div>

            {/* CAMERA BUTTON */}

            {activeCall.type === "VIDEO" && (
              <div className="flex flex-col items-center gap-2">

                <button
                  type="button"
                  onClick={toggleCamera}
                  aria-label={
                    isCameraOff
                      ? "Turn camera on"
                      : "Turn camera off"
                  }
                  className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
                    isCameraOff
                      ? "bg-white text-slate-900"
                      : "bg-white/10 text-white"
                  }`}
                >
                  {isCameraOff ? (
                    <VideoOff size={24} />
                  ) : (
                    <Video size={24} />
                  )}
                </button>

                <span className="text-xs text-slate-400">
                  {isCameraOff
                    ? "Camera on"
                    : "Camera off"}
                </span>

              </div>
            )}

            {/* END CALL BUTTON */}

            <div className="flex flex-col items-center gap-2">

              <button
                type="button"
                onClick={handleEndCall}
                aria-label="End call"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/20 transition hover:bg-red-600"
              >
                <PhoneOff size={25} />
              </button>

              <span className="text-xs text-slate-400">
                End call
              </span>

            </div>

          </div>

        </div>
      )}

      {/* =====================================
          MEDIA PERMISSION LOADING
      ===================================== */}

      {isPreparing &&
        !activeCall &&
        !incomingCall && (
          <div className="fixed inset-0 z-9997 flex items-center justify-center bg-slate-950/50 p-5 backdrop-blur-sm">

            <div className="rounded-2xl bg-white px-8 py-6 text-center shadow-xl">

              <Loader2
                size={30}
                className="mx-auto animate-spin text-indigo-600"
              />

              <p className="mt-4 text-sm font-semibold text-slate-900">
                Preparing your call...
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Allow microphone or camera access
              </p>

            </div>

          </div>
        )}

    </CallContext.Provider>
  );
}
