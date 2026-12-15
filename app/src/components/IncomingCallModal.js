import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../theme/colors";

export default function IncomingCallModal() {
  const {
    incomingCall,
    activeCall,
    isNativeIncomingCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endActiveCall,
    isMuted,
    toggleMute,
    isSpeakerOn,
    speakerRouteAvailable,
    toggleSpeaker,
  } = useSocket();
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const ringtone = useAudioPlayer(require("../../assets/call-ringtone.wav"));
  const ringtoneActiveRef = React.useRef(false);

  const currentCall = incomingCall || activeCall;
  const isIncoming = Boolean(incomingCall) && currentCall?.status === "RINGING";
  const peer = currentCall?.receiverId === user?.id
    ? currentCall?.caller || {}
    : currentCall?.receiver || {};
  const peerName = peer?.name || currentCall?.callerName || "Buddy User";
  const isRinging = currentCall?.status === "RINGING";

  useEffect(() => {
    let vibrationTimer;
    if (isRinging) {
      ringtoneActiveRef.current = true;
      void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "duckOthers" }).catch(() => {});
      ringtone.loop = true;
      ringtone.volume = 0.8;
      ringtone.play();
      if (isIncoming) {
        if (Platform.OS === "android") {
          Vibration.vibrate([0, 650, 400, 650, 1000], true);
        } else {
          Vibration.vibrate(650);
          vibrationTimer = setInterval(() => Vibration.vibrate(650), 1800);
        }
      }
    } else {
      if (ringtoneActiveRef.current) {
        ringtoneActiveRef.current = false;
        try { ringtone.pause(); } catch {}
        void ringtone.seekTo(0).catch(() => {});
      }
      Vibration.cancel();
    }
    return () => {
      if (vibrationTimer) clearInterval(vibrationTimer);
      Vibration.cancel();
    };
  }, [isRinging, isIncoming, ringtone]);

  if (!currentCall || (isIncoming && isNativeIncomingCall)) return null;

  const handleAccept = async () => {
    try {
      setBusy(true);
      await acceptIncomingCall(currentCall.id);
    } catch (err) {
      Alert.alert("Call Error", err?.message || "Could not accept call");
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    try {
      setBusy(true);
      await rejectIncomingCall(currentCall.id);
    } catch (err) {
      Alert.alert("Call Error", err?.message || "Could not reject call");
    } finally {
      setBusy(false);
    }
  };

  const handleEnd = async () => {
    try {
      setBusy(true);
      await endActiveCall(currentCall.id);
    } catch (err) {
      Alert.alert("Call Error", err?.message || "Could not end call");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.avatarCircle}>
            {peer?.profilePhoto ? (
              <Image source={{ uri: peer.profilePhoto }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person" size={38} color={COLORS.white} />
            )}
          </View>

          <Text style={styles.callBadge}>
            Voice call
          </Text>

          <Text style={styles.peerName}>{peerName}</Text>

          <Text style={styles.statusText}>
            {isIncoming
              ? "Incoming call..."
              : currentCall.status === "RINGING"
              ? "Calling..."
              : currentCall.status === "ONGOING"
              ? "Voice call connected"
              : "Connecting voice call..."}
          </Text>

          <View style={styles.actionsRow}>
            {isIncoming ? (
              <>
                <TouchableOpacity
                  disabled={busy}
                  onPress={handleReject}
                  style={[styles.circleBtn, { backgroundColor: COLORS.red }]}
                >
                  <Ionicons name="close" size={28} color={COLORS.white} />
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={busy}
                  onPress={handleAccept}
                  style={[styles.circleBtn, { backgroundColor: COLORS.emerald }]}
                >
                  <Ionicons name="call" size={26} color={COLORS.white} />
                </TouchableOpacity>
              </>
            ) : (
              <>
                {currentCall.status !== "RINGING" && <View style={styles.callAction}>
                  <TouchableOpacity
                    disabled={busy}
                    onPress={toggleMute}
                    style={[styles.circleBtn, { backgroundColor: isMuted ? COLORS.white : "#334155" }]}
                  >
                    <Ionicons name={isMuted ? "mic-off" : "mic"} size={24} color={isMuted ? COLORS.text : COLORS.white} />
                  </TouchableOpacity>
                  <Text style={styles.callActionText}>{isMuted ? "Unmute" : "Mute"}</Text>
                </View>}
                {!isIncoming && <View style={styles.callAction}>
                  <TouchableOpacity
                    disabled={busy || !speakerRouteAvailable}
                    onPress={toggleSpeaker}
                    accessibilityLabel={isSpeakerOn ? "Switch to earpiece" : "Turn speaker on"}
                    style={[styles.circleBtn, { backgroundColor: isSpeakerOn ? COLORS.white : "#334155" }]}
                  >
                    <Ionicons name={isSpeakerOn ? "volume-high" : "phone-portrait-outline"} size={24} color={isSpeakerOn ? COLORS.text : COLORS.white} />
                  </TouchableOpacity>
                  <Text style={styles.callActionText}>{speakerRouteAvailable ? (isSpeakerOn ? "Speaker" : "Earpiece") : "Update app"}</Text>
                </View>}
                <View style={styles.callAction}>
                  <TouchableOpacity
                    disabled={busy}
                    onPress={handleEnd}
                    style={[styles.circleBtn, { backgroundColor: COLORS.red }]}
                  >
                    <Ionicons name="call" size={26} color={COLORS.white} />
                  </TouchableOpacity>
                  <Text style={styles.callActionText}>End call</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  sheet: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#1E293B",
    borderRadius: 28,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.indigo,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 14,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  callBadge: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#93C5FD",
    marginBottom: 6,
  },
  peerName: {
    fontSize: 22,
    fontWeight: "800",
    color: COLORS.white,
    textAlign: "center",
  },
  statusText: {
    fontSize: 14,
    color: "#CBD5E1",
    marginTop: 6,
    marginBottom: 24,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 28,
  },
  callAction: { alignItems: "center", gap: 8 },
  callActionText: { color: "#CBD5E1", fontSize: 12, fontWeight: "600" },
  circleBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
});
