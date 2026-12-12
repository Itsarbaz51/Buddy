import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../theme/colors";
import { formatLabel } from "../utils/formatters";

const STATUS_MAP = {
  PENDING: { bg: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  ACCEPTED: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  APPROVED: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  ACTIVE: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  REJECTED: { bg: "#FEF2F2", text: "#B91C1C", border: "#FECACA" },
  CANCELLED: { bg: "#F1F5F9", text: "#475569", border: "#E2E8F0" },
  SUSPENDED: { bg: "#F1F5F9", text: "#475569", border: "#E2E8F0" },
  COMPLETED: { bg: "#EFF6FF", text: "#1D4ED8", border: "#BFDBFE" },
  MEETUP_STARTED: { bg: "#D1FAE5", text: "#065F46", border: "#6EE7B7" },
  MEETUP_COMPLETED: { bg: "#DBEAFE", text: "#1E40AF", border: "#93C5FD" },
  DRAFT: { bg: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  EXPIRED: { bg: "#F1F5F9", text: "#475569", border: "#E2E8F0" },
};

export default function StatusBadge({ status, label }) {
  const palette = STATUS_MAP[status] || {
    bg: COLORS.surfaceMuted,
    text: COLORS.textSecondary,
    border: COLORS.border,
  };

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: palette.text }]} />
      <Text style={[styles.label, { color: palette.text }]}>
        {label || formatLabel(status || "Unknown")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
  },
});
