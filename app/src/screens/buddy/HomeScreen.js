import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";
import BuddyHeader from "../../components/BuddyHeader";
import CompanionCard from "../../components/CompanionCard";
import { COLORS, SHADOWS } from "../../theme/colors";
import { getCompanionsFromResponse } from "../../utils/formatters";

const GENDER_OPTIONS = [
  { label: "Everyone", value: "ALL" },
  { label: "Male", value: "MALE" },
  { label: "Female", value: "FEMALE" },
  { label: "Other", value: "OTHER" },
];

const ACTIVITY_OPTIONS = [
  { label: "All", value: "ALL", icon: "sparkles-outline" },
  { label: "Coffee", value: "COFFEE", icon: "cafe-outline" },
  { label: "Movie", value: "MOVIE", icon: "film-outline" },
  { label: "Shopping", value: "SHOPPING", icon: "bag-outline" },
  { label: "Dining", value: "DINING", icon: "restaurant-outline" },
  { label: "Events", value: "EVENTS", icon: "calendar-outline" },
  { label: "Travel", value: "TRAVEL", icon: "airplane-outline" },
  { label: "Walking", value: "WALKING", icon: "walk-outline" },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [selectedGender, setSelectedGender] = useState("ALL");
  const [selectedActivity, setSelectedActivity] = useState("ALL");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["companions", "home"],
    queryFn: async () => {
      const res = await apiClient.get("/companions", {
        params: { page: 1, limit: 10, sortBy: "createdAt", sortOrder: "desc" },
      });
      return res.data;
    },
  });

  const companions = useMemo(() => {
    return [...getCompanionsFromResponse(data)].sort((a, b) => {
      return (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0);
    });
  }, [data]);

  const filteredCompanions = useMemo(() => {
    return companions.filter((c) => {
      const gender = c.user?.gender || c.gender;
      const activities = Array.isArray(c.activities) ? c.activities : [];
      const matchesGender = selectedGender === "ALL" || gender === selectedGender;
      const matchesActivity = selectedActivity === "ALL" || activities.includes(selectedActivity);
      return matchesGender && matchesActivity;
    });
  }, [companions, selectedGender, selectedActivity]);

  const hasFilters = selectedGender !== "ALL" || selectedActivity !== "ALL";

  return (
    <View style={styles.screen}>
      <BuddyHeader
        title={`Hi, ${user?.firstName || user?.name?.split(" ")[0] || "Buddy"}`}
        onAvatarPress={() => navigation.navigate("ProfileTab")}
        rightElement={
          <TouchableOpacity
            onPress={() => navigation.navigate("CompanionsExplore")}
            style={styles.searchIconBtn}
          >
            <Ionicons name="search" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {/* Hero Card */}
        <View style={[styles.heroCard, SHADOWS.card]}>
          <View style={styles.heroPill}>
            <Ionicons name="sparkles" size={13} color={COLORS.white} />
            <Text style={styles.heroPillText}>VERIFIED COMPANIONS</Text>
          </View>
          <Text style={styles.heroTitle}>Find Your Ideal Companion</Text>
          <Text style={styles.heroSubtitle}>
            Book coffee meetups, events, dining, city walks, and live calls with verified Buddies.
          </Text>

          <View style={styles.heroActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate("CompanionsExplore")}
              style={styles.heroPrimaryBtn}
            >
              <Text style={styles.heroPrimaryText}>Explore Buddies</Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("Subscription")}
              style={styles.heroSecondaryBtn}
            >
              <Ionicons name="ribbon-outline" size={16} color={COLORS.white} />
              <Text style={styles.heroSecondaryText}>Plans</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Menu */}
        <View style={styles.quickGrid}>
          <TouchableOpacity
            onPress={() => navigation.navigate("BookingsTab")}
            style={[styles.quickCard, SHADOWS.soft]}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.primaryLight }]}>
              <Ionicons name="calendar" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.quickLabel}>Bookings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("ConnectTab")}
            style={[styles.quickCard, SHADOWS.soft]}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.emeraldLight }]}>
              <Ionicons name="call" size={20} color={COLORS.emerald} />
            </View>
            <Text style={styles.quickLabel}>Connect</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("CompanionProfile")}
            style={[styles.quickCard, SHADOWS.soft]}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.pinkLight }]}>
              <Ionicons name="heart" size={20} color={COLORS.pink} />
            </View>
            <Text style={styles.quickLabel}>Be a Buddy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("Availability")}
            style={[styles.quickCard, SHADOWS.soft]}
          >
            <View style={[styles.quickIcon, { backgroundColor: COLORS.amberLight }]}>
              <Ionicons name="time" size={20} color={COLORS.amber} />
            </View>
            <Text style={styles.quickLabel}>Schedule</Text>
          </TouchableOpacity>
        </View>

        {/* Gender Filter */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Filter Buddies</Text>
          {hasFilters ? (
            <TouchableOpacity
              onPress={() => {
                setSelectedGender("ALL");
                setSelectedActivity("ALL");
              }}
            >
              <Text style={styles.clearText}>Clear filters</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {GENDER_OPTIONS.map((item) => {
            const active = selectedGender === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => setSelectedGender(item.value)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Activity Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.chipScroll, { marginTop: 8 }]}
        >
          {ACTIVITY_OPTIONS.map((item) => {
            const active = selectedActivity === item.value;
            return (
              <TouchableOpacity
                key={item.value}
                onPress={() => setSelectedActivity(item.value)}
                style={[styles.filterChip, active && styles.filterChipActivePink]}
              >
                <Ionicons
                  name={item.icon}
                  size={14}
                  color={active ? COLORS.white : COLORS.textSecondary}
                />
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Latest Companions */}
        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={styles.sectionTitle}>Latest Companions</Text>
          <TouchableOpacity onPress={() => navigation.navigate("CompanionsExplore")}>
            <Text style={styles.seeAllText}>See all</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateText}>Loading companions...</Text>
          </View>
        ) : isError ? (
          <View style={styles.stateCard}>
            <Ionicons name="cloud-offline-outline" size={32} color={COLORS.red} />
            <Text style={styles.stateText}>{getErrorMessage(error)}</Text>
            <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredCompanions.length === 0 ? (
          <View style={styles.stateCard}>
            <Ionicons name="people-outline" size={36} color={COLORS.textMuted} />
            <Text style={styles.stateTitle}>No companions available</Text>
            <Text style={styles.stateText}>
              {hasFilters
                ? "Try clearing your active filters."
                : "Approved companion profiles will appear here once published."}
            </Text>
          </View>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={filteredCompanions}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <CompanionCard
                horizontal
                companion={item}
                onPress={() => navigation.navigate("CompanionDetail", { id: item.id })}
              />
            )}
            contentContainerStyle={{ paddingVertical: 4 }}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 28 },
  searchIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    backgroundColor: COLORS.indigo,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroPillText: { fontSize: 10, fontWeight: "800", color: COLORS.white, letterSpacing: 0.7 },
  heroTitle: { marginTop: 12, fontSize: 22, fontWeight: "900", color: COLORS.white },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: "rgba(255,255,255,0.88)",
  },
  heroActions: { flexDirection: "row", gap: 10, marginTop: 16 },
  heroPrimaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    paddingVertical: 11,
    borderRadius: 12,
  },
  heroPrimaryText: { fontSize: 13, fontWeight: "800", color: COLORS.primary },
  heroSecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  heroSecondaryText: { fontSize: 13, fontWeight: "700", color: COLORS.white },
  quickGrid: { flexDirection: "row", gap: 10, marginBottom: 18 },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  quickLabel: { fontSize: 11, fontWeight: "700", color: COLORS.text },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  clearText: { fontSize: 12, fontWeight: "700", color: COLORS.pink },
  seeAllText: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  chipScroll: { flexGrow: 0 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipActivePink: { backgroundColor: COLORS.pink, borderColor: COLORS.pink },
  filterChipText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  filterChipTextActive: { color: COLORS.white },
  stateCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  stateTitle: { fontSize: 16, fontWeight: "800", color: COLORS.text },
  stateText: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },
  retryText: { fontSize: 13, fontWeight: "700", color: COLORS.white },
});
