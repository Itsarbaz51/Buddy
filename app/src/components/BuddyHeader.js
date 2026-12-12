import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { COLORS } from "../theme/colors";

export default function BuddyHeader({ title, onAvatarPress, rightElement }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { socketConnected } = useSocket();

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, 10) }]}>
      <View style={styles.row}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Ionicons name="heart" size={20} color={COLORS.white} />
          </View>
          <View style={styles.titleBlock}>
            <Text numberOfLines={1} style={styles.title}>
              {title || user?.name || "Buddy"}
            </Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: socketConnected ? COLORS.emerald : COLORS.textMuted },
                ]}
              />
              <Text style={styles.statusText}>
                {socketConnected ? "Live connected" : user?.city || "Buddy App"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightRow}>
          {rightElement}
          <TouchableOpacity
            onPress={onAvatarPress}
            activeOpacity={0.8}
            style={styles.avatarBtn}
          >
            {user?.profilePhoto ? (
              <Image source={{ uri: user.profilePhoto }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person" size={18} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
});
