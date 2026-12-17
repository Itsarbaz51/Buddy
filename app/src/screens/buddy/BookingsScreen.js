import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";
import BuddyHeader from "../../components/BuddyHeader";
import StatusBadge from "../../components/StatusBadge";
import { COLORS, SHADOWS } from "../../theme/colors";
import {
  formatDate,
  formatPrice,
  formatTime,
  getBookingsFromResponse,
} from "../../utils/formatters";

const STATUS_TABS = [
  "ALL",
  "PENDING",
  "ACCEPTED",
  "MEETUP_STARTED",
  "COMPLETED",
  "CANCELLED",
];

const formatCountdown = (seconds) => {
  const total = Math.max(0, seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
};

function MeetupCountdownCard({ booking }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const update = () => {
      const endMs = new Date(booking?.meetupEndsAt || 0).getTime();
      if (!Number.isFinite(endMs)) {
        setRemaining(0);
        return;
      }
      setRemaining(Math.max(0, Math.ceil((endMs - Date.now()) / 1000)));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [booking?.meetupEndsAt]);

  const startedAtMs = new Date(booking?.meetupStartedAt || 0).getTime();
  const endsAtMs = new Date(booking?.meetupEndsAt || 0).getTime();
  const durationMs = endsAtMs - startedAtMs;
  const remainingPercentage = durationMs > 0
    ? Math.min(100, Math.max(0, (remaining * 1000 / durationMs) * 100))
    : 0;

  return (
    <View style={styles.meetupActiveCard}>
      <View style={styles.meetupHeaderRow}>
        <Ionicons name="time-outline" size={18} color={COLORS.emerald} />
        <Text style={styles.meetupTitle}>Meetup in progress</Text>
      </View>
      <Text style={styles.meetupSub}>Remaining meetup time</Text>
      <Text style={styles.countdownText}>{formatCountdown(remaining)}</Text>
      <View style={styles.meetupProgressTrack}>
        <View style={[styles.meetupProgressFill, { width: `${remainingPercentage}%` }]} />
      </View>
      <View style={styles.meetupTimesRow}>
        <View style={styles.meetupTimeBox}>
          <Text style={styles.meetupTimeLabel}>Started at</Text>
          <Text style={styles.meetupTimeValue}>{formatTime(booking?.meetupStartedAt)}</Text>
        </View>
        <View style={styles.meetupTimeBox}>
          <Text style={styles.meetupTimeLabel}>Ends at</Text>
          <Text style={styles.meetupTimeValue}>{formatTime(booking?.meetupEndsAt)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function BookingsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [meetupCodeInput, setMeetupCodeInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");
  const [actionMode, setActionMode] = useState(null); // "CANCEL" | "REJECT" | null

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["bookings", "my-bookings", statusFilter],
    queryFn: async () => {
      const params = { page: 1, limit: 30 };
      if (statusFilter !== "ALL") params.status = statusFilter;
      const res = await apiClient.get("/bookings/my-bookings", { params });
      return res.data;
    },
    refetchInterval: 5000,
  });

  const bookings = useMemo(() => getBookingsFromResponse(data), [data]);

  const cancelMutation = useMutation({
    mutationFn: async ({ id, cancellationReason }) => {
      const res = await apiClient.patch(`/bookings/${id}/cancel`, { cancellationReason });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setActionMode(null);
      setReasonInput("");
      setSelectedBooking(null);
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }) => {
      const res = await apiClient.patch(`/bookings/${id}/respond`, {
        status,
        rejectionReason,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setActionMode(null);
      setReasonInput("");
      setSelectedBooking(null);
    },
  });

  const startMeetupMutation = useMutation({
    mutationFn: async ({ id, meetupCode }) => {
      const res = await apiClient.patch(`/bookings/${id}/start-meetup`, { meetupCode });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setMeetupCodeInput("");
      setSelectedBooking(null);
      Alert.alert("Meetup Started", "Countdown timer is now active!");
    },
  });

  const isIncomingBooking = (booking) => {
    if (!booking || !user?.id) return false;
    return booking.customerId !== user.id;
  };

  const openMap = (booking) => {
    if (booking?.latitude != null && booking?.longitude != null) {
      const url = `https://www.google.com/maps/search/?api=1&query=${booking.latitude},${booking.longitude}`;
      Linking.openURL(url).catch(() => {});
    }
  };

  const activeBooking = useMemo(() => {
    if (!selectedBooking) return null;
    return bookings.find((b) => b.id === selectedBooking.id) || selectedBooking;
  }, [bookings, selectedBooking]);

  const incomingSelected = isIncomingBooking(activeBooking);

  return (
    <View style={styles.screen}>
      <BuddyHeader
        title="My Bookings"
        onAvatarPress={() => navigation.navigate("ProfileTab")}
        rightElement={
          <TouchableOpacity onPress={refetch} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        }
      />

      {/* Status Filter Tabs */}
      <View style={styles.tabsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUS_TABS.map((status) => {
            const active = statusFilter === status;
            return (
              <TouchableOpacity
                key={status}
                onPress={() => setStatusFilter(status)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>
                  {status === "ALL" ? "All" : status.replace(/_/g, " ")}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{getErrorMessage(error)}</Text>
          <TouchableOpacity onPress={refetch} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const incoming = isIncomingBooking(item);
            const person = incoming
              ? item.customer
              : item.companionProfile?.user || {};
            const personName = person?.name || (incoming ? "Customer" : "Companion");
            const photo = person?.profilePhoto;

            return (
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={() => {
                  setActionMode(null);
                  setReasonInput("");
                  setMeetupCodeInput("");
                  setSelectedBooking(item);
                }}
                style={[styles.card, SHADOWS.soft]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.personRow}>
                    <View style={styles.avatar}>
                      {photo ? (
                        <Image source={{ uri: photo }} style={styles.avatarImg} />
                      ) : (
                        <Ionicons name="person" size={20} color={COLORS.primary} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.personName}>
                        {personName}
                      </Text>
                      <Text style={styles.roleTag}>
                        {incoming ? "Incoming Request" : "Booked Companion"}
                      </Text>
                    </View>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>{formatDate(item.startsAt)}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="time-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.metaText}>
                      {formatTime(item.startsAt)} ({item.durationMinutes}m)
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBottom}>
                  <Text numberOfLines={1} style={styles.locationText}>
                    {item.meetingLocation || "Location specified"}
                  </Text>
                  <Text style={styles.amountText}>{formatPrice(item.totalAmount)}</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-clear-outline" size={44} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No bookings found</Text>
              <Text style={styles.emptySub}>
                Explore verified companions and send your first booking request.
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("CompanionsExplore")}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>Explore Companions</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Booking Detail Modal */}
      <Modal visible={Boolean(activeBooking)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Booking Details</Text>
              <TouchableOpacity onPress={() => setSelectedBooking(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {activeBooking ? (
              <ScrollView>
                <View style={styles.detailTop}>
                  <StatusBadge status={activeBooking.status} />
                  <Text style={styles.detailAmount}>
                    {formatPrice(activeBooking.totalAmount)}
                  </Text>
                </View>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLabel}>Date & Time</Text>
                  <Text style={styles.infoVal}>
                    {formatDate(activeBooking.startsAt)} at {formatTime(activeBooking.startsAt)} (
                    {activeBooking.durationMinutes} mins)
                  </Text>

                  <Text style={[styles.infoLabel, { marginTop: 10 }]}>Meeting Location</Text>
                  <Text style={styles.infoVal}>{activeBooking.meetingLocation}</Text>

                  {activeBooking.customerNote ? (
                    <>
                      <Text style={[styles.infoLabel, { marginTop: 10 }]}>Note</Text>
                      <Text style={styles.infoVal}>{activeBooking.customerNote}</Text>
                    </>
                  ) : null}
                </View>

                {activeBooking.latitude != null && activeBooking.longitude != null && (
                  <TouchableOpacity
                    onPress={() => openMap(activeBooking)}
                    style={styles.mapBtn}
                  >
                    <Ionicons name="map-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.mapBtnText}>Open Location in Google Maps</Text>
                  </TouchableOpacity>
                )}

                {/* Meetup Code & Countdown */}
                {activeBooking.status === "ACCEPTED" && !incomingSelected && activeBooking.meetupCode ? (
                  <View style={styles.codeBox}>
                    <Text style={styles.codeTitle}>Your Meetup Start Code</Text>
                    <Text style={styles.codeValue}>{activeBooking.meetupCode}</Text>
                    <Text style={styles.codeHint}>
                      Share this 6-digit code with your companion when you meet to start the timer.
                    </Text>
                  </View>
                ) : null}

                {activeBooking.status === "ACCEPTED" && incomingSelected ? (
                  <View style={styles.codeBox}>
                    <Text style={styles.codeTitle}>Start Meetup</Text>
                    <Text style={styles.codeHint}>
                      Ask the customer for their 6-digit meetup code:
                    </Text>
                    <TextInput
                      style={styles.codeInput}
                      value={meetupCodeInput}
                      onChangeText={setMeetupCodeInput}
                      keyboardType="number-pad"
                      maxLength={6}
                      placeholder="123456"
                    />
                    <TouchableOpacity
                      disabled={startMeetupMutation.isPending}
                      onPress={() => {
                        if (!/^\d{6}$/.test(meetupCodeInput.trim())) {
                          Alert.alert("Invalid Code", "Enter a 6-digit meetup code.");
                          return;
                        }
                        startMeetupMutation.mutate(
                          { id: activeBooking.id, meetupCode: meetupCodeInput.trim() },
                          {
                            onError: (err) => Alert.alert("Error", getErrorMessage(err)),
                          }
                        );
                      }}
                      style={styles.emeraldBtn}
                    >
                      <Text style={styles.emeraldBtnText}>Verify & Start Meetup</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {activeBooking.status === "MEETUP_STARTED" ? (
                  <MeetupCountdownCard booking={activeBooking} />
                ) : null}

                {/* Reason Prompt for Cancel or Reject */}
                {actionMode ? (
                  <View style={styles.reasonCard}>
                    <Text style={styles.infoLabel}>
                      {actionMode === "CANCEL" ? "Cancellation Reason" : "Rejection Reason"}
                    </Text>
                    <TextInput
                      style={styles.reasonInput}
                      value={reasonInput}
                      onChangeText={setReasonInput}
                      placeholder="Enter reason (min 3 chars)..."
                    />
                    <View style={styles.rowBtns}>
                      <TouchableOpacity
                        onPress={() => setActionMode(null)}
                        style={styles.outlineBtn}
                      >
                        <Text style={styles.outlineBtnText}>Back</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          if (reasonInput.trim().length < 3) {
                            Alert.alert("Reason Required", "Please enter at least 3 characters.");
                            return;
                          }
                          if (actionMode === "CANCEL") {
                            cancelMutation.mutate(
                              { id: activeBooking.id, cancellationReason: reasonInput.trim() },
                              { onError: (err) => Alert.alert("Error", getErrorMessage(err)) }
                            );
                          } else {
                            respondMutation.mutate(
                              {
                                id: activeBooking.id,
                                status: "REJECTED",
                                rejectionReason: reasonInput.trim(),
                              },
                              { onError: (err) => Alert.alert("Error", getErrorMessage(err)) }
                            );
                          }
                        }}
                        style={styles.redBtn}
                      >
                        <Text style={styles.redBtnText}>Confirm</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.actionsWrap}>
                    {incomingSelected && activeBooking.status === "PENDING" && (
                      <View style={styles.rowBtns}>
                        <TouchableOpacity
                          onPress={() => setActionMode("REJECT")}
                          style={styles.redBtn}
                        >
                          <Text style={styles.redBtnText}>Reject</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            respondMutation.mutate(
                              { id: activeBooking.id, status: "ACCEPTED" },
                              { onError: (err) => Alert.alert("Error", getErrorMessage(err)) }
                            )
                          }
                          style={styles.emeraldBtn}
                        >
                          <Text style={styles.emeraldBtnText}>Accept Request</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {!incomingSelected &&
                      ["PENDING", "ACCEPTED"].includes(activeBooking.status) && (
                        <TouchableOpacity
                          onPress={() => setActionMode("CANCEL")}
                          style={styles.redOutlineBtn}
                        >
                          <Text style={styles.redOutlineText}>Cancel Booking</Text>
                        </TouchableOpacity>
                      )}
                  </View>
                )}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsBar: {
    backgroundColor: COLORS.white,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    marginRight: 8,
  },
  tabChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabChipText: { fontSize: 11, fontWeight: "700", color: COLORS.textSecondary },
  tabChipTextActive: { color: COLORS.white },
  listContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  personRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  personName: { fontSize: 15, fontWeight: "800", color: COLORS.text },
  roleTag: { fontSize: 11, fontWeight: "600", color: COLORS.textSecondary, marginTop: 1 },
  metaRow: { flexDirection: "row", gap: 16, marginTop: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: "600" },
  cardBottom: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  locationText: { flex: 1, fontSize: 12, color: COLORS.textSecondary },
  amountText: { fontSize: 15, fontWeight: "900", color: COLORS.text },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  errorText: { fontSize: 14, color: COLORS.red, textAlign: "center" },
  emptyBox: { alignItems: "center", paddingVertical: 50, paddingHorizontal: 24, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end" },
  sheet: {
    maxHeight: "88%",
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
  },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  detailTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  detailAmount: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  infoBox: { backgroundColor: COLORS.background, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  infoLabel: { fontSize: 11, fontWeight: "700", color: COLORS.textMuted, textTransform: "uppercase" },
  infoVal: { fontSize: 14, fontWeight: "600", color: COLORS.text, marginTop: 3 },
  mapBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
  },
  mapBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  codeBox: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  codeTitle: { fontSize: 14, fontWeight: "800", color: COLORS.primaryDark },
  codeValue: { fontSize: 28, fontWeight: "900", letterSpacing: 6, color: COLORS.primary, marginVertical: 8 },
  codeHint: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 17 },
  codeInput: {
    marginTop: 10,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 6,
  },
  meetupActiveCard: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    alignItems: "center",
  },
  meetupHeaderRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meetupTitle: { fontSize: 14, fontWeight: "800", color: COLORS.emerald },
  countdownText: { fontSize: 32, fontWeight: "900", color: COLORS.emerald, marginVertical: 8 },
  meetupSub: { fontSize: 12, color: COLORS.textSecondary },
  meetupProgressTrack: { width: "100%", height: 8, borderRadius: 99, backgroundColor: COLORS.emeraldLight, overflow: "hidden", marginTop: 10 },
  meetupProgressFill: { height: "100%", borderRadius: 99, backgroundColor: COLORS.emerald },
  meetupTimesRow: { width: "100%", flexDirection: "row", gap: 10, marginTop: 12 },
  meetupTimeBox: { flex: 1, backgroundColor: COLORS.white, borderRadius: 10, padding: 10 },
  meetupTimeLabel: { fontSize: 11, color: COLORS.textMuted },
  meetupTimeValue: { marginTop: 4, fontSize: 13, fontWeight: "800", color: COLORS.text },
  actionsWrap: { marginTop: 16, gap: 10 },
  rowBtns: { flexDirection: "row", gap: 10, marginTop: 10 },
  emeraldBtn: {
    flex: 1,
    marginTop: 10,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  emeraldBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 14 },
  redBtn: {
    flex: 1,
    marginTop: 10,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.red,
    alignItems: "center",
    justifyContent: "center",
  },
  redBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 14 },
  redOutlineBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: COLORS.redLight,
    alignItems: "center",
    justifyContent: "center",
  },
  redOutlineText: { color: COLORS.red, fontWeight: "800", fontSize: 14 },
  reasonCard: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  reasonInput: {
    marginTop: 8,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
  },
  outlineBtn: {
    flex: 1,
    marginTop: 10,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: { color: COLORS.textSecondary, fontWeight: "700" },
});
