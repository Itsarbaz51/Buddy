import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSocket } from "../context/SocketContext";
import { COLORS } from "../theme/colors";

export default function IncomingCallModal() {
  const {
    incomingCall,
    activeCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endActiveCall,
  } = useSocket();
  const [busy, setBusy] = useState(false);

  const currentCall = incomingCall || activeCall;
  if (!currentCall) return null;

  const isIncoming = Boolean(incomingCall) && currentCall?.status === "RINGING";
  const peer = currentCall?.caller || currentCall?.receiver || {};
  const peerName = peer?.name || currentCall?.callerName || "Buddy User";
  const callType = currentCall?.callType || "AUDIO";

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
            {callType === "VIDEO" ? "VIDEO CALL" : "AUDIO CALL"}
          </Text>

          <Text style={styles.peerName}>{peerName}</Text>

          <Text style={styles.statusText}>
            {isIncoming
              ? "Incoming call..."
              : currentCall.status === "RINGING"
              ? "Ringing..."
              : "Call connected (Signaling active)"}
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
              <TouchableOpacity
                disabled={busy}
                onPress={handleEnd}
                style={[styles.circleBtn, { backgroundColor: COLORS.red }]}
              >
                <Ionicons name="call" size={26} color={COLORS.white} />
              </TouchableOpacity>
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
    gap: 28,
  },
  circleBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
});
