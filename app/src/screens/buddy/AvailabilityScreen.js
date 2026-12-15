import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import { COLORS, SHADOWS } from "../../theme/colors";
import { formatDate, formatLabel } from "../../utils/formatters";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const DEFAULT_SCHEDULE = DAYS.map((day) => ({
  dayOfWeek: day,
  startTime: "10:00",
  endTime: "20:00",
  isActive: day !== "SUNDAY",
}));

export default function AvailabilityScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [slots, setSlots] = useState(DEFAULT_SCHEDULE);
  const [hasExisting, setHasExisting] = useState(false);
  const [blockDateInput, setBlockDateInput] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const scheduleQuery = useQuery({
    queryKey: ["availability", "my-schedule"],
    queryFn: async () => {
      const res = await apiClient.get("/availability/my-schedule");
      return res.data;
    },
    retry: false,
  });

  useEffect(() => {
    const rawSlots =
      scheduleQuery.data?.data?.availabilities ||
      scheduleQuery.data?.availabilities ||
      scheduleQuery.data?.data ||
      [];
    if (Array.isArray(rawSlots) && rawSlots.length > 0) {
      setHasExisting(true);
      const merged = DAYS.map((day) => {
        const found = rawSlots.find((s) => s.dayOfWeek === day);
        return found
          ? {
              dayOfWeek: day,
              startTime: found.startTime || "10:00",
              endTime: found.endTime || "20:00",
              isActive: found.isActive !== false,
            }
          : { dayOfWeek: day, startTime: "10:00", endTime: "20:00", isActive: false };
      });
      setSlots(merged);
    }
  }, [scheduleQuery.data]);

  const blockedDates =
    scheduleQuery.data?.data?.blockedDates ||
    scheduleQuery.data?.blockedDates ||
    [];

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = hasExisting
        ? await apiClient.put("/availability", payload)
        : await apiClient.post("/availability", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      Alert.alert("Schedule Saved", "Your weekly availability has been updated.");
    },
    onError: (err) => Alert.alert("Error", getErrorMessage(err)),
  });

  const blockMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post("/availability/block-date", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      setBlockDateInput("");
      setBlockReason("");
      Alert.alert("Date Blocked", "Selected date has been blocked.");
    },
    onError: (err) => Alert.alert("Error", getErrorMessage(err)),
  });

  const unblockMutation = useMutation({
    mutationFn: async (id) => {
      const res = await apiClient.delete(`/availability/block-date/${id}`);
      return res.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["availability"] }),
  });

  const updateDay = (day, patch) => {
    setSlots((prev) =>
      prev.map((item) => (item.dayOfWeek === day ? { ...item, ...patch } : item))
    );
  };

  const handleSave = () => {
    const activeSlots = slots.filter((s) => s.isActive);
    if (activeSlots.length === 0) {
      Alert.alert("Required", "Enable at least one day.");
      return;
    }
    saveMutation.mutate({
      availabilities: slots,
      timezone: "Asia/Kolkata",
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Availability Schedule</Text>
      </View>

      {scheduleQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}>
          <View style={[styles.card, SHADOWS.soft]}>
            <Text style={styles.cardTitle}>Weekly Hours (Asia/Kolkata)</Text>

            {slots.map((slot) => (
              <View key={slot.dayOfWeek} style={styles.dayRow}>
                <View style={styles.dayTop}>
                  <Text style={styles.dayLabel}>{formatLabel(slot.dayOfWeek)}</Text>
                  <Switch
                    value={slot.isActive}
                    onValueChange={(val) => updateDay(slot.dayOfWeek, { isActive: val })}
                    trackColor={{ true: COLORS.primary }}
                  />
                </View>

                {slot.isActive && (
                  <View style={styles.timeRow}>
                    <TextInput
                      style={styles.timeInput}
                      value={slot.startTime}
                      onChangeText={(v) => updateDay(slot.dayOfWeek, { startTime: v })}
                      placeholder="10:00"
                    />
                    <Text style={styles.toText}>to</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={slot.endTime}
                      onChangeText={(v) => updateDay(slot.dayOfWeek, { endTime: v })}
                      placeholder="20:00"
                    />
                  </View>
                )}
              </View>
            ))}

            <TouchableOpacity
              disabled={saveMutation.isPending}
              onPress={handleSave}
              style={styles.primaryBtn}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Save Weekly Schedule</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.card, SHADOWS.soft, { marginTop: 14 }]}>
            <Text style={styles.cardTitle}>Block Specific Date</Text>
            <TextInput
              style={styles.input}
              value={blockDateInput}
              onChangeText={setBlockDateInput}
              placeholder="YYYY-MM-DD (e.g. 2026-12-25)"
            />
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={blockReason}
              onChangeText={setBlockReason}
              placeholder="Optional reason"
            />
            <TouchableOpacity
              disabled={blockMutation.isPending}
              onPress={() => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(blockDateInput.trim())) {
                  Alert.alert("Invalid Date", "Use YYYY-MM-DD format.");
                  return;
                }
                blockMutation.mutate({
                  blockedDate: blockDateInput.trim(),
                  reason: blockReason.trim() || undefined,
                });
              }}
              style={styles.darkBtn}
            >
              <Text style={styles.primaryBtnText}>Block Date</Text>
            </TouchableOpacity>

            {Array.isArray(blockedDates) && blockedDates.length > 0 && (
              <View style={{ marginTop: 14, gap: 8 }}>
                {blockedDates.map((bd) => (
                  <View key={bd.id} style={styles.blockedRow}>
                    <View>
                      <Text style={styles.blockedDate}>{formatDate(bd.blockedDate)}</Text>
                      {bd.reason ? <Text style={styles.blockedReason}>{bd.reason}</Text> : null}
                    </View>
                    <TouchableOpacity onPress={() => unblockMutation.mutate(bd.id)}>
                      <Ionicons name="trash-outline" size={18} color={COLORS.red} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginBottom: 12 },
  dayRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  dayTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayLabel: { fontSize: 14, fontWeight: "700", color: COLORS.text },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  timeInput: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
  },
  toText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: "600" },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  primaryBtn: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  darkBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.text,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 14, fontWeight: "800", color: COLORS.white },
  blockedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.redLight,
  },
  blockedDate: { fontSize: 13, fontWeight: "700", color: COLORS.text },
  blockedReason: { fontSize: 11, color: COLORS.textSecondary },
});
