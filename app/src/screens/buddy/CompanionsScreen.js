import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import CompanionCard from "../../components/CompanionCard";
import { COLORS } from "../../theme/colors";
import { getCompanionsFromResponse } from "../../utils/formatters";

const GENDERS = ["ALL", "MALE", "FEMALE", "OTHER"];
const ACTIVITIES = ["ALL", "COFFEE", "MOVIE", "SHOPPING", "DINING", "EVENTS", "TRAVEL", "WALKING"];
const SORTS = [
  { label: "Newest", sortBy: "createdAt", sortOrder: "desc" },
  { label: "Price: Low", sortBy: "hourlyRate", sortOrder: "asc" },
  { label: "Price: High", sortBy: "hourlyRate", sortOrder: "desc" },
];

export default function CompanionsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("ALL");
  const [activity, setActivity] = useState("ALL");
  const [sortIndex, setSortIndex] = useState(0);

  const activeSort = SORTS[sortIndex];

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["companions", "explore", { search, gender, activity, sortIndex }],
    queryFn: async () => {
      const params = {
        page: 1,
        limit: 30,
        sortBy: activeSort.sortBy,
        sortOrder: activeSort.sortOrder,
      };
      if (search.trim()) params.search = search.trim();
      if (gender !== "ALL") params.gender = gender;
      if (activity !== "ALL") params.activity = activity;
      const res = await apiClient.get("/companions", { params });
      return res.data;
    },
  });

  const companions = getCompanionsFromResponse(data);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Explore Companions</Text>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, city, language..."
            placeholderTextColor={COLORS.textMuted}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
          {GENDERS.map((g) => (
            <TouchableOpacity
              key={g}
              onPress={() => setGender(g)}
              style={[styles.chip, gender === g && styles.chipActive]}
            >
              <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                {g === "ALL" ? "All Genders" : g}
              </Text>
            </TouchableOpacity>
          ))}
          {SORTS.map((s, idx) => (
            <TouchableOpacity
              key={s.label}
              onPress={() => setSortIndex(idx)}
              style={[styles.chip, sortIndex === idx && styles.chipActiveDark]}
            >
              <Text style={[styles.chipText, sortIndex === idx && styles.chipTextActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {ACTIVITIES.map((act) => (
            <TouchableOpacity
              key={act}
              onPress={() => setActivity(act)}
              style={[styles.chip, activity === act && styles.chipActivePink]}
            >
              <Text style={[styles.chipText, activity === act && styles.chipTextActive]}>
                {act === "ALL" ? "All Activities" : act}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{getErrorMessage(error)}</Text>
          <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={companions}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <CompanionCard
              companion={item}
              onPress={() => navigation.navigate("CompanionDetail", { id: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="search-outline" size={38} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No matching companions</Text>
              <Text style={styles.emptySub}>Try adjusting your search or filter selections.</Text>
            </View>
          }
        />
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
  filtersContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipActivePink: { backgroundColor: COLORS.pink, borderColor: COLORS.pink },
  chipActiveDark: { backgroundColor: COLORS.text, borderColor: COLORS.text },
  chipText: { fontSize: 11, fontWeight: "700", color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  listContent: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
  errorText: { fontSize: 14, color: COLORS.red, textAlign: "center" },
  retryBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  retryText: { color: COLORS.white, fontWeight: "700" },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.text },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
});
