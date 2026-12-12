import React from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import apiClient from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";
import { getServerUrl } from "../../config/env";
import BuddyHeader from "../../components/BuddyHeader";
import StatusBadge from "../../components/StatusBadge";
import { COLORS, SHADOWS } from "../../theme/colors";
import {
  formatDate,
  formatPrice,
  getCompanionProfileFromResponse,
} from "../../utils/formatters";

export default function ProfileScreen({ navigation }) {
  const { user, logout, refreshUser } = useAuth();

  const companionQuery = useQuery({
    queryKey: ["companions", "my-profile"],
    queryFn: async () => {
      const res = await apiClient.get("/companions/my-profile");
      return res.data;
    },
    retry: false,
  });

  const companionProfile = getCompanionProfileFromResponse(companionQuery.data);

  const handleRefresh = async () => {
    await Promise.all([refreshUser(), companionQuery.refetch()]);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.screen}>
      <BuddyHeader title="My Profile" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={companionQuery.isRefetching}
            onRefresh={handleRefresh}
          />
        }
      >
        {/* User Summary Card */}
        <View style={[styles.card, SHADOWS.card]}>
          <View style={styles.userRow}>
            <View style={styles.avatar}>
              {user?.profilePhoto ? (
                <Image source={{ uri: user.profilePhoto }} style={styles.avatarImg} />
              ) : (
                <Ionicons name="person" size={34} color={COLORS.primary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{user?.name || "Buddy User"}</Text>
              <Text style={styles.userEmail}>{user?.email}</Text>
              <Text style={styles.userMeta}>
                {[user?.city, user?.state].filter(Boolean).join(", ") || "India"}
              </Text>
            </View>
          </View>

          <View style={styles.badgesRow}>
            <View style={styles.verifyItem}>
              <Ionicons
                name={user?.emailVerified ? "checkmark-circle" : "time"}
                size={16}
                color={user?.emailVerified ? COLORS.emerald : COLORS.amber}
              />
              <Text style={styles.verifyText}>
                Email: {user?.emailVerified ? "Verified" : "Pending"}
              </Text>
            </View>

            <View style={styles.verifyItem}>
              <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
              <Text style={styles.verifyText}>
                Role: {user?.role || "CUSTOMER"}
              </Text>
            </View>
          </View>

          {user?.phone ? (
            <Text style={styles.memberSince}>
              Phone: {user.phone} · Joined {formatDate(user.createdAt)}
            </Text>
          ) : null}
        </View>

        {/* Companion Profile Card */}
        <View style={[styles.card, SHADOWS.soft]}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Companion Profile</Text>
            {companionProfile?.status ? (
              <StatusBadge status={companionProfile.status} />
            ) : null}
          </View>

          {companionQuery.isLoading ? (
            <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 14 }} />
          ) : companionProfile ? (
            <>
              <Text style={styles.compRate}>
                Hourly Rate: {formatPrice(companionProfile.hourlyRate)}/hr
              </Text>
              <Text numberOfLines={3} style={styles.compBio}>
                {companionProfile.bio}
              </Text>
            </>
          ) : (
            <Text style={styles.compBio}>
              You haven't created a companion profile yet. Create one to receive bookings from
              other users.
            </Text>
          )}

          <TouchableOpacity
            onPress={() => navigation.navigate("CompanionProfile")}
            style={styles.primaryActionBtn}
          >
            <Ionicons name="heart-outline" size={18} color={COLORS.white} />
            <Text style={styles.primaryActionText}>
              {companionProfile ? "Manage Companion Profile" : "Become a Companion"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Navigation Menu */}
        <View style={[styles.menuCard, SHADOWS.soft]}>
          <TouchableOpacity
            onPress={() => navigation.navigate("Subscription")}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: COLORS.primaryLight }]}>
              <Ionicons name="ribbon-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>My Subscription & Plans</Text>
              <Text style={styles.menuSub}>View active plan, coupons, and history</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("Availability")}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: COLORS.amberLight }]}>
              <Ionicons name="calendar-outline" size={20} color={COLORS.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Availability Schedule</Text>
              <Text style={styles.menuSub}>Weekly hours and blocked dates</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate("CompanionsExplore")}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: COLORS.pinkLight }]}>
              <Ionicons name="search-outline" size={20} color={COLORS.pink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Explore All Companions</Text>
              <Text style={styles.menuSub}>Filter by city, gender, and activities</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity onPress={handleLogout} style={[styles.menuRow, { borderBottomWidth: 0 }]}>
            <View style={[styles.menuIcon, { backgroundColor: COLORS.redLight }]}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuTitle, { color: COLORS.red }]}>Logout</Text>
              <Text style={styles.menuSub}>API: {getServerUrl()}/api</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  userRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  userName: { fontSize: 19, fontWeight: "900", color: COLORS.text },
  userEmail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  userMeta: { fontSize: 12, color: COLORS.primary, fontWeight: "700", marginTop: 4 },
  badgesRow: { flexDirection: "row", gap: 14, marginTop: 14, flexWrap: "wrap" },
  verifyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  verifyText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  memberSince: { marginTop: 10, fontSize: 12, color: COLORS.textMuted },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: COLORS.text },
  compRate: { fontSize: 14, fontWeight: "800", color: COLORS.primary, marginBottom: 4 },
  compBio: { fontSize: 13, lineHeight: 19, color: COLORS.textSecondary },
  primaryActionBtn: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.pink,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryActionText: { fontSize: 14, fontWeight: "800", color: COLORS.white },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTitle: { fontSize: 14, fontWeight: "800", color: COLORS.text },
  menuSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
});
