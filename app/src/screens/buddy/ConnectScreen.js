import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import { useSocket } from "../../context/SocketContext";
import BuddyHeader from "../../components/BuddyHeader";
import StatusBadge from "../../components/StatusBadge";
import { COLORS, SHADOWS } from "../../theme/colors";
import { formatDateTime, formatLastSeen } from "../../utils/formatters";

const formatDuration = (seconds = 0) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export default function ConnectScreen({ navigation }) {
  const { socketConnected, initiateCall, activeCall, incomingCall, markMissedCallsRead } = useSocket();
  const [tab, setTab] = useState("CONTACTS"); // CONTACTS | HISTORY
  const [search, setSearch] = useState("");
  const [callingId, setCallingId] = useState(null);

  const contactsQuery = useQuery({
    queryKey: ["calls", "contacts"],
    queryFn: async () => {
      const res = await apiClient.get("/calls/contacts");
      return res.data;
    },
    refetchInterval: 10000,
  });

  const historyQuery = useQuery({
    queryKey: ["calls", "history"],
    queryFn: async () => {
      const res = await apiClient.get("/calls/history", { params: { page: 1, limit: 25 } });
      return res.data;
    },
    enabled: tab === "HISTORY",
  });

  const contacts = useMemo(() => {
    const raw = contactsQuery.data?.data || [];
    return Array.isArray(raw)
      ? raw.filter((c) => {
          const matchesSearch =
            !search.trim() ||
            (c.name || "").toLowerCase().includes(search.trim().toLowerCase());
          return c.canCall && c.bookingStatus === "ACCEPTED" && matchesSearch;
        })
      : [];
  }, [contactsQuery.data, search]);

  const history = useMemo(() => {
    const raw = historyQuery.data?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [historyQuery.data]);

  const handleStartCall = async (contact) => {
    if (!socketConnected) {
      Alert.alert("Offline", "Realtime connection is not active yet.");
      return;
    }
    if (activeCall || incomingCall) {
      Alert.alert("Busy", "Another call is currently active.");
      return;
    }
    try {
      setCallingId(contact.userId || contact.id);
      await initiateCall({
        receiverId: contact.userId || contact.id,
        bookingId: contact.bookingId,
      });
    } catch (err) {
      Alert.alert("Call Failed", err?.message || "Unable to initiate call.");
    } finally {
      setCallingId(null);
    }
  };

  return (
    <View style={styles.screen}>
      <BuddyHeader
        title="Connect"
        onAvatarPress={() => navigation.navigate("ProfileTab")}
        rightElement={
          <View
            style={[
              styles.connBadge,
              { backgroundColor: socketConnected ? COLORS.emeraldLight : COLORS.redLight },
            ]}
          >
            <View
              style={[
                styles.connDot,
                { backgroundColor: socketConnected ? COLORS.emerald : COLORS.red },
              ]}
            />
            <Text
              style={[
                styles.connText,
                { color: socketConnected ? COLORS.emerald : COLORS.red },
              ]}
            >
              {socketConnected ? "Online" : "Offline"}
            </Text>
          </View>
        }
      />

      {/* Segmented Switch */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          onPress={() => setTab("CONTACTS")}
          style={[styles.segmentBtn, tab === "CONTACTS" && styles.segmentBtnActive]}
        >
          <Ionicons
            name="people-outline"
            size={16}
            color={tab === "CONTACTS" ? COLORS.white : COLORS.textSecondary}
          />
          <Text style={[styles.segmentText, tab === "CONTACTS" && styles.segmentTextActive]}>
            Contacts
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setTab("HISTORY");
            void markMissedCallsRead();
          }}
          style={[styles.segmentBtn, tab === "HISTORY" && styles.segmentBtnActive]}
        >
          <Ionicons
            name="time-outline"
            size={16}
            color={tab === "HISTORY" ? COLORS.white : COLORS.textSecondary}
          />
          <Text style={[styles.segmentText, tab === "HISTORY" && styles.segmentTextActive]}>
            Call History
          </Text>
        </TouchableOpacity>
      </View>

      {tab === "CONTACTS" ? (
        <>
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={17} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search accepted contacts..."
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          {contactsQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
          ) : contactsQuery.isError ? (
            <View style={styles.center}>
              <Text style={styles.errText}>{getErrorMessage(contactsQuery.error)}</Text>
            </View>
          ) : (
            <FlatList
              data={contacts}
              keyExtractor={(item, idx) => item.bookingId || item.userId || String(idx)}
              refreshControl={
                <RefreshControl
                  refreshing={contactsQuery.isRefetching}
                  onRefresh={contactsQuery.refetch}
                />
              }
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const isBusy = callingId === (item.userId || item.id);
                return (
                  <View style={[styles.contactCard, SHADOWS.soft]}>
                    <View style={styles.avatarBox}>
                      {item.profilePhoto ? (
                        <Image source={{ uri: item.profilePhoto }} style={styles.avatarImg} />
                      ) : (
                        <Text style={styles.avatarInitial}>
                          {(item.name || "U").charAt(0).toUpperCase()}
                        </Text>
                      )}
                      <View
                        style={[
                          styles.onlineDot,
                          { backgroundColor: item.isOnline ? COLORS.emerald : COLORS.textMuted },
                        ]}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.contactName}>{item.name || "Buddy User"}</Text>
                      <Text
                        style={[
                          styles.contactStatus,
                          { color: item.isOnline ? COLORS.emerald : COLORS.textMuted },
                        ]}
                      >
                        {item.isOnline ? "Online now" : formatLastSeen(item.lastSeenAt)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      disabled={isBusy}
                      onPress={() => handleStartCall(item)}
                      style={styles.callIconBtn}
                    >
                      <Ionicons name="call" size={18} color={COLORS.white} />
                    </TouchableOpacity>

                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Ionicons name="call-outline" size={44} color={COLORS.textMuted} />
                  <Text style={styles.emptyTitle}>No calling contacts yet</Text>
                  <Text style={styles.emptySub}>
                    Accepted bookings unlock voice calling with your Buddy.
                  </Text>
                </View>
              }
            />
          )}
        </>
      ) : historyQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={historyQuery.isRefetching}
              onRefresh={historyQuery.refetch}
            />
          }
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const peer = item.peer || item.receiver || item.caller || {};
            return (
              <View style={[styles.historyCard, SHADOWS.soft]}>
                <View style={[
                  styles.historyCallIcon,
                  { backgroundColor: item.status === "MISSED" ? COLORS.redLight : COLORS.emeraldLight },
                ]}>
                  <Ionicons
                    name={item.status === "MISSED" ? "call" : "call-outline"}
                    size={17}
                    color={item.status === "MISSED" ? COLORS.red : COLORS.emerald}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{peer.name || "Call Session"}</Text>
                  <Text style={styles.historyMeta}>
                    {item.callType} · {formatDateTime(item.createdAt)} ·{" "}
                    {formatDuration(item.durationSeconds || 0)}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="time-outline" size={44} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No call history</Text>
              <Text style={styles.emptySub}>Your voice calls will appear here.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  connBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  connDot: { width: 7, height: 7, borderRadius: 4 },
  connText: { fontSize: 11, fontWeight: "700" },
  segmentWrap: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
  },
  segmentBtnActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13, fontWeight: "700", color: COLORS.textSecondary },
  segmentTextActive: { color: COLORS.white },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  listContent: { padding: 16, paddingBottom: 32 },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarImg: { width: 48, height: 48, borderRadius: 24 },
  avatarInitial: { fontSize: 18, fontWeight: "800", color: COLORS.primary },
  onlineDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  contactName: { fontSize: 15, fontWeight: "800", color: COLORS.text },
  contactStatus: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  callIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  historyCallIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  historyMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  errText: { color: COLORS.red, fontSize: 14, textAlign: "center" },
  emptyBox: { alignItems: "center", paddingVertical: 56, paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
});
