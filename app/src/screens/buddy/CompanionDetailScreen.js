import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import MeetingLocationPicker from "../../components/MeetingLocationPicker";
import { COLORS, SHADOWS } from "../../theme/colors";
import { formatLabel, formatPrice, getImageUrl } from "../../utils/formatters";

const { width } = Dimensions.get("window");

const DURATIONS = [
  { label: "1 hr", value: 60 },
  { label: "2 hrs", value: 120 },
  { label: "3 hrs", value: 180 },
  { label: "4 hrs", value: 240 },
];

const getTodayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

export default function CompanionDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [mapInitialCoordinate, setMapInitialCoordinate] = useState(null);
  const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false);
  const [subscriptionReason, setSubscriptionReason] = useState("");
  const [checkingSub, setCheckingSub] = useState(false);

  const [bookingDate, setBookingDate] = useState(getTodayDate());
  const [bookingTime, setBookingTime] = useState("14:00");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [meetingLocation, setMeetingLocation] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [coords, setCoords] = useState({ latitude: null, longitude: null });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["companions", "detail", id],
    queryFn: async () => {
      const res = await apiClient.get(`/companions/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });

  const profile = useMemo(() => {
    const raw = data?.data?.profile || data?.data?.companionProfile || data?.data || data;
    return raw && typeof raw === "object" ? raw : null;
  }, [data]);

  const slotsQuery = useQuery({
    queryKey: ["availability", "slots", id, bookingDate, durationMinutes],
    queryFn: async () => {
      const res = await apiClient.get(`/availability/companion/${id}`, {
        params: { date: bookingDate, slotDuration: durationMinutes },
      });
      return res.data;
    },
    enabled: Boolean(id && /^\d{4}-\d{2}-\d{2}$/.test(bookingDate)),
  });

  const availableSlots = useMemo(() => {
    const raw =
      slotsQuery.data?.data?.slots ||
      slotsQuery.data?.slots ||
      slotsQuery.data?.data ||
      [];
    return Array.isArray(raw) ? raw : [];
  }, [slotsQuery.data]);

  const createBookingMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post("/bookings", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  const handleOpenBooking = async () => {
    try {
      setCheckingSub(true);
      const res = await apiClient.get("/subscriptions/check-booking");
      const permission = res?.data?.data || res?.data || {};
      const allowed = permission.allowed === true;
      if (!allowed) {
        const reason = permission.reason || res?.data?.message || "An active subscription plan is required to create bookings.";
        if (!permission.subscription || /active subscription required/i.test(reason)) {
          navigation.navigate("Subscription");
        } else {
          setSubscriptionReason(reason);
          setShowSubscriptionPrompt(true);
        }
        return;
      }
      setShowBookingModal(true);
    } catch (err) {
      // Fail closed: never open the booking form if plan eligibility could not
      // be confirmed. The server also enforces this when a booking is created.
      if (/active subscription required/i.test(getErrorMessage(err, ""))) {
        navigation.navigate("Subscription");
      } else {
        Alert.alert("Unable to Check Subscription", getErrorMessage(err, "Please try again."));
      }
    } finally {
      setCheckingSub(false);
    }
  };

  const handleOpenMapPicker = async () => {
    try {
      let initial = coords.latitude != null && coords.longitude != null ? coords : null;
      if (!initial) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission required", "Allow location access to open the map near you.");
          return;
        }
        const position = await Location.getCurrentPositionAsync({});
        initial = {
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        };
      }
      setMapInitialCoordinate(initial);
      setShowMapPicker(true);
    } catch (err) {
      Alert.alert("Map Error", err?.message || "Could not get your current location.");
    }
  };

  const handleConfirmMeetingPoint = async ({ coordinate, label }) => {
    const selected = {
      latitude: Number(coordinate.latitude.toFixed(6)),
      longitude: Number(coordinate.longitude.toFixed(6)),
    };
    setCoords(selected);
    setShowMapPicker(false);

    if (label) {
      setMeetingLocation(label);
      return;
    }

    try {
      const [place] = await Location.reverseGeocodeAsync(selected);
      const address = place
        ? [place.name, place.street, place.district, place.city, place.region]
            .filter((part, index, list) => part && list.indexOf(part) === index)
            .join(", ")
        : "";
      setMeetingLocation(address || `${selected.latitude}, ${selected.longitude}`);
    } catch {
      setMeetingLocation(`${selected.latitude}, ${selected.longitude}`);
    }
  };

  const handleCreateBooking = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate.trim())) {
      Alert.alert("Invalid Date", "Use YYYY-MM-DD format.");
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(bookingTime.trim())) {
      Alert.alert("Invalid Time", "Use HH:MM (24-hour) format.");
      return;
    }
    if (meetingLocation.trim().length < 5) {
      Alert.alert("Meeting Location", "Please enter a meeting address (at least 5 characters).");
      return;
    }

    const localDateTime = new Date(`${bookingDate.trim()}T${bookingTime.trim()}:00`);
    if (Number.isNaN(localDateTime.getTime())) {
      Alert.alert("Invalid Date/Time", "Please check your booking date and time.");
      return;
    }

    try {
      await createBookingMutation.mutateAsync({
        companionProfileId: profile.id,
        startsAt: localDateTime.toISOString(),
        durationMinutes,
        meetingLocation: meetingLocation.trim(),
        customerNote: customerNote.trim() || undefined,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });

      setShowBookingModal(false);
      Alert.alert("Booking Requested!", "Your booking request has been sent.", [
        { text: "View Bookings", onPress: () => navigation.navigate("MainTabs", { screen: "BookingsTab" }) },
      ]);
    } catch (err) {
      Alert.alert("Booking Failed", getErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{getErrorMessage(error, "Companion not found")}</Text>
        <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const user = profile.user || {};
  const photos = [
    getImageUrl(user.profilePhoto),
    ...(Array.isArray(user.galleryPhotos) ? user.galleryPhotos.map(getImageUrl) : []),
  ].filter(Boolean);

  const activities = Array.isArray(profile.activities) ? profile.activities : [];
  const languages = Array.isArray(profile.languages) ? profile.languages : [];
  const interests = Array.isArray(profile.interests) ? profile.interests : [];
  const estimatedCost = (Number(profile.hourlyRate || 0) * durationMinutes) / 60;
  const bookingDateValue = new Date(`${bookingDate}T00:00:00`);
  const bookingTimeValue = new Date();
  const [bookingHour, bookingMinute] = bookingTime.split(":").map(Number);
  bookingTimeValue.setHours(bookingHour || 0, bookingMinute || 0, 0, 0);

  const formatDateValue = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const formatTimeValue = (date) =>
    `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Photo Carousel */}
        <View style={styles.galleryBox}>
          {photos.length > 0 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {photos.map((uri, idx) => (
                <Image key={`${uri}-${idx}`} source={{ uri }} style={styles.heroImage} />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons name="person" size={64} color={COLORS.textMuted} />
            </View>
          )}

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.floatingBack, { top: Math.max(insets.top + 8, 18) }]}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{profile.displayName || user.name || "Buddy"}</Text>
              <View style={styles.locRow}>
                <Ionicons name="location-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.locText}>
                  {[user.city, user.state].filter(Boolean).join(", ") || "India"}
                </Text>
              </View>
            </View>

            <View style={styles.rateBox}>
              <Text style={styles.rateValue}>{formatPrice(profile.hourlyRate)}</Text>
              <Text style={styles.rateUnit}>per hour</Text>
            </View>
          </View>

          <View style={[styles.sectionCard, SHADOWS.soft]}>
            <Text style={styles.cardHeading}>About</Text>
            <Text style={styles.bioText}>{profile.bio || "No bio provided."}</Text>
          </View>

          {activities.length > 0 && (
            <View style={[styles.sectionCard, SHADOWS.soft]}>
              <Text style={styles.cardHeading}>Activities</Text>
              <View style={styles.chipWrap}>
                {activities.map((a) => (
                  <View key={a} style={styles.chipBlue}>
                    <Text style={styles.chipBlueText}>{formatLabel(a)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {languages.length > 0 && (
            <View style={[styles.sectionCard, SHADOWS.soft]}>
              <Text style={styles.cardHeading}>Languages</Text>
              <View style={styles.chipWrap}>
                {languages.map((l) => (
                  <View key={l} style={styles.chipNeutral}>
                    <Text style={styles.chipNeutralText}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {interests.length > 0 && (
            <View style={[styles.sectionCard, SHADOWS.soft]}>
              <Text style={styles.cardHeading}>Interests</Text>
              <View style={styles.chipWrap}>
                {interests.map((i) => (
                  <View key={i} style={styles.chipNeutral}>
                    <Text style={styles.chipNeutralText}>{i}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <View>
          <Text style={styles.bottomRate}>{formatPrice(profile.hourlyRate)} / hr</Text>
          <Text style={styles.bottomSub}>Verified Meetup</Text>
        </View>
        <TouchableOpacity
          disabled={checkingSub}
          onPress={handleOpenBooking}
          style={styles.bookBtn}
        >
          {checkingSub ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="calendar-outline" size={18} color={COLORS.white} />
              <Text style={styles.bookBtnText}>Book Companion</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Subscription Required Modal */}
      <Modal visible={showSubscriptionPrompt} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.promptCard}>
            <Ionicons name="ribbon" size={40} color={COLORS.indigo} />
            <Text style={styles.promptTitle}>Subscription Required</Text>
            <Text style={styles.promptDesc}>{subscriptionReason}</Text>
            <View style={styles.promptActions}>
              <TouchableOpacity
                onPress={() => setShowSubscriptionPrompt(false)}
                style={styles.outlineBtn}
              >
                <Text style={styles.outlineBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowSubscriptionPrompt(false);
                  navigation.navigate("Subscription");
                }}
                style={styles.primaryModalBtn}
              >
                <Text style={styles.primaryModalText}>View Plans</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Booking Modal */}
      <Modal visible={showBookingModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.bookingSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Book {user.name || "Companion"}</Text>
              <TouchableOpacity onPress={() => setShowBookingModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Choose booking date"
                onPress={() => setShowDatePicker(true)}
                style={[styles.input, styles.pickerField]}
              >
                <Text style={styles.pickerValue}>{bookingDate}</Text>
                <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
              </TouchableOpacity>
              {showDatePicker ? (
                <DateTimePicker
                  value={bookingDateValue}
                  mode="date"
                  display={Platform.OS === "ios" ? "compact" : "calendar"}
                  minimumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (event.type === "set" && selectedDate) {
                      setBookingDate(formatDateValue(selectedDate));
                    }
                  }}
                />
              ) : null}

              {availableSlots.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.smallLabel}>Available Start Times:</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {availableSlots.map((slot, idx) => {
                      const timeVal = typeof slot === "string" ? slot : slot.startTime || slot.time;
                      if (!timeVal) return null;
                      const active = bookingTime === timeVal;
                      return (
                        <TouchableOpacity
                          key={`${timeVal}-${idx}`}
                          onPress={() => setBookingTime(timeVal)}
                          style={[styles.slotChip, active && styles.slotChipActive]}
                        >
                          <Text style={[styles.slotText, active && styles.slotTextActive]}>
                            {timeVal}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <Text style={styles.label}>Start Time (HH:MM)</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Choose booking start time"
                onPress={() => setShowTimePicker(true)}
                style={[styles.input, styles.pickerField]}
              >
                <Text style={styles.pickerValue}>{bookingTime}</Text>
                <Ionicons name="time-outline" size={18} color={COLORS.primary} />
              </TouchableOpacity>
              {showTimePicker ? (
                <DateTimePicker
                  value={bookingTimeValue}
                  mode="time"
                  display={Platform.OS === "ios" ? "compact" : "clock"}
                  is24Hour
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(false);
                    if (event.type === "set" && selectedTime) {
                      setBookingTime(formatTimeValue(selectedTime));
                    }
                  }}
                />
              ) : null}

              <Text style={styles.label}>Duration</Text>
              <View style={styles.chipWrap}>
                {DURATIONS.map((d) => (
                  <TouchableOpacity
                    key={d.value}
                    onPress={() => setDurationMinutes(d.value)}
                    style={[styles.slotChip, durationMinutes === d.value && styles.slotChipActive]}
                  >
                    <Text
                      style={[
                        styles.slotText,
                        durationMinutes === d.value && styles.slotTextActive,
                      ]}
                    >
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Meeting Location</Text>
              <TextInput
                style={styles.input}
                value={meetingLocation}
                onChangeText={(value) => {
                  setMeetingLocation(value);
                  setCoords({ latitude: null, longitude: null });
                }}
                placeholder="e.g. Starbucks, MI Road, Jaipur"
              />

              <TouchableOpacity onPress={handleOpenMapPicker} style={styles.gpsBtn}>
                <Ionicons name="map-outline" size={16} color={COLORS.primary} />
                <Text style={styles.gpsBtnText}>
                  {coords.latitude != null ? "Change meeting point on map" : "Choose meeting point on map"}
                </Text>
              </TouchableOpacity>

              <Text style={styles.label}>Note for Companion (Optional)</Text>
              <TextInput
                style={[styles.input, { height: 76, textAlignVertical: "top", paddingTop: 10 }]}
                multiline
                value={customerNote}
                onChangeText={setCustomerNote}
                placeholder="Say hi or share meetup details..."
              />

              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Estimated Total</Text>
                <Text style={styles.summaryValue}>{formatPrice(estimatedCost)}</Text>
              </View>

              <TouchableOpacity
                disabled={createBookingMutation.isPending}
                onPress={handleCreateBooking}
                style={styles.confirmBtn}
              >
                {createBookingMutation.isPending ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.confirmBtnText}>Send Booking Request</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <MeetingLocationPicker
        visible={showMapPicker}
        coordinate={mapInitialCoordinate}
        onClose={() => setShowMapPicker(false)}
        onConfirm={handleConfirmMeetingPoint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 10 },
  errorText: { fontSize: 14, color: COLORS.red, textAlign: "center" },
  retryBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  retryText: { color: COLORS.white, fontWeight: "700" },
  galleryBox: { height: 320, backgroundColor: COLORS.surfaceMuted, position: "relative" },
  heroImage: { width, height: 320 },
  heroPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  floatingBack: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 16, gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  name: { fontSize: 22, fontWeight: "900", color: COLORS.text },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  locText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: "600" },
  rateBox: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: "flex-end",
  },
  rateValue: { fontSize: 17, fontWeight: "900", color: COLORS.primary },
  rateUnit: { fontSize: 11, color: COLORS.primaryDark, fontWeight: "600" },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeading: { fontSize: 15, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  bioText: { fontSize: 14, lineHeight: 21, color: COLORS.textSecondary },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chipBlue: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chipBlueText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  chipNeutral: { backgroundColor: COLORS.surfaceMuted, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chipNeutralText: { fontSize: 12, fontWeight: "600", color: COLORS.text },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bottomRate: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  bottomSub: { fontSize: 11, color: COLORS.emerald, fontWeight: "700" },
  bookBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 14,
  },
  bookBtnText: { fontSize: 14, fontWeight: "800", color: COLORS.white },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.55)",
    justifyContent: "center",
    padding: 24,
  },
  promptCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  promptTitle: { marginTop: 12, fontSize: 19, fontWeight: "800", color: COLORS.text },
  promptDesc: { marginTop: 8, fontSize: 13, color: COLORS.textSecondary, textAlign: "center", lineHeight: 19 },
  promptActions: { flexDirection: "row", gap: 10, marginTop: 20 },
  outlineBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  outlineBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.textSecondary },
  primaryModalBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.indigo,
  },
  primaryModalText: { fontSize: 13, fontWeight: "800", color: COLORS.white },
  modalOverlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end" },
  bookingSheet: {
    maxHeight: "88%",
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
  },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginTop: 12, marginBottom: 5 },
  smallLabel: { fontSize: 11, fontWeight: "700", color: COLORS.textSecondary, marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.text,
  },
  pickerField: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pickerValue: { color: COLORS.text, fontSize: 14, fontWeight: "600" },
  slotChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    marginRight: 8,
  },
  slotChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  slotText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  slotTextActive: { color: COLORS.white },
  gpsBtn: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  gpsBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  summaryBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceMuted,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 13, fontWeight: "700", color: COLORS.textSecondary },
  summaryValue: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  confirmBtn: {
    marginTop: 16,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: { fontSize: 15, fontWeight: "800", color: COLORS.white },
});
