import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import StatusBadge from "../../components/StatusBadge";
import { COLORS, SHADOWS } from "../../theme/colors";
import { formatLabel, getCompanionProfileFromResponse } from "../../utils/formatters";

const ACTIVITIES = [
  "COFFEE",
  "MOVIE",
  "SHOPPING",
  "DINING",
  "EVENTS",
  "TRAVEL",
  "WALKING",
  "OTHER",
];

export default function CompanionProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [bio, setBio] = useState("");
  const [hourlyRate, setHourlyRate] = useState("500");
  const [languagesText, setLanguagesText] = useState("English, Hindi");
  const [interestsText, setInterestsText] = useState("Coffee, Travel, Movies");
  const [selectedActivities, setSelectedActivities] = useState(["COFFEE", "DINING"]);
  const [uploading, setUploading] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["companions", "my-profile"],
    queryFn: async () => {
      const res = await apiClient.get("/companions/my-profile");
      return res.data;
    },
    retry: false,
  });

  const existing = getCompanionProfileFromResponse(profileQuery.data);

  useEffect(() => {
    if (!existing) return;
    setBio(existing.bio || "");
    setHourlyRate(String(existing.hourlyRate || "500"));
    if (Array.isArray(existing.languages)) {
      setLanguagesText(existing.languages.join(", "));
    }
    if (Array.isArray(existing.interests)) {
      setInterestsText(existing.interests.join(", "));
    }
    if (Array.isArray(existing.activities) && existing.activities.length > 0) {
      setSelectedActivities(existing.activities);
    }
  }, [existing?.id]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (existing) {
        const res = await apiClient.put("/companions/my-profile", payload);
        return res.data;
      }
      const res = await apiClient.post("/companions/profile", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companions"] });
      Alert.alert("Saved", "Your companion profile has been saved.");
    },
    onError: (err) => Alert.alert("Save Failed", getErrorMessage(err)),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post("/companions/submit");
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companions"] });
      Alert.alert("Submitted", "Profile submitted for admin approval!");
    },
    onError: (err) => Alert.alert("Submit Failed", getErrorMessage(err)),
  });

  const toggleActivity = (act) => {
    setSelectedActivities((prev) =>
      prev.includes(act) ? prev.filter((item) => item !== act) : [...prev, act]
    );
  };

  const handleSave = () => {
    if (bio.trim().length < 30) {
      Alert.alert("Bio Too Short", "Bio must be at least 30 characters.");
      return;
    }
    const rate = Number(hourlyRate);
    if (!Number.isFinite(rate) || rate <= 0) {
      Alert.alert("Invalid Rate", "Please enter a valid hourly rate.");
      return;
    }
    if (selectedActivities.length === 0) {
      Alert.alert("Select Activities", "Pick at least one activity.");
      return;
    }

    const languages = languagesText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    const interests = interestsText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    saveMutation.mutate({
      bio: bio.trim(),
      hourlyRate: rate,
      languages,
      interests,
      activities: selectedActivities,
    });
  };

  const handleUploadPhotos = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission required", "Allow photo library access.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: 6,
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.length) return;

      setUploading(true);
      const formData = new FormData();
      result.assets.forEach((asset, idx) => {
        formData.append("images", {
          uri: asset.uri,
          name: asset.fileName || `companion-${Date.now()}-${idx}.jpg`,
          type: asset.mimeType || "image/jpeg",
        });
      });

      await apiClient.post("/companions/upload-images", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      queryClient.invalidateQueries({ queryKey: ["companions"] });
      Alert.alert("Uploaded", "Companion photos uploaded successfully.");
    } catch (err) {
      Alert.alert("Upload Error", getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Companion Profile</Text>
        {existing?.status ? <StatusBadge status={existing.status} /> : null}
      </View>

      {profileQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}>
          <View style={[styles.card, SHADOWS.soft]}>
            {existing?.rejectionReason ? (
              <View style={styles.rejectBox}>
                <Text style={styles.rejectTitle}>Admin Note</Text>
                <Text style={styles.rejectText}>{existing.rejectionReason}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Bio (min 30 characters)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              multiline
              value={bio}
              onChangeText={setBio}
              placeholder="Tell people about yourself, your vibe, and what you enjoy..."
            />

            <Text style={styles.label}>Hourly Rate (INR)</Text>
            <TextInput
              style={styles.input}
              value={hourlyRate}
              onChangeText={setHourlyRate}
              keyboardType="numeric"
              placeholder="500"
            />

            <Text style={styles.label}>Languages (comma separated)</Text>
            <TextInput
              style={styles.input}
              value={languagesText}
              onChangeText={setLanguagesText}
              placeholder="English, Hindi"
            />

            <Text style={styles.label}>Interests (comma separated)</Text>
            <TextInput
              style={styles.input}
              value={interestsText}
              onChangeText={setInterestsText}
              placeholder="Coffee, Movies, Books"
            />

            <Text style={styles.label}>Activities</Text>
            <View style={styles.chipWrap}>
              {ACTIVITIES.map((act) => {
                const active = selectedActivities.includes(act);
                return (
                  <TouchableOpacity
                    key={act}
                    onPress={() => toggleActivity(act)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {formatLabel(act)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              disabled={saveMutation.isPending}
              onPress={handleSave}
              style={styles.primaryBtn}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {existing ? "Save Changes" : "Create Companion Profile"}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              disabled={uploading}
              onPress={handleUploadPhotos}
              style={styles.outlineBtn}
            >
              {uploading ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : (
                <>
                  <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.outlineBtnText}>Upload Gallery Photos</Text>
                </>
              )}
            </TouchableOpacity>

            {existing && ["DRAFT", "REJECTED"].includes(existing.status) ? (
              <TouchableOpacity
                disabled={submitMutation.isPending}
                onPress={() => submitMutation.mutate()}
                style={styles.emeraldBtn}
              >
                {submitMutation.isPending ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Submit for Admin Approval</Text>
                )}
              </TouchableOpacity>
            ) : null}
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
  headerTitle: { flex: 1, fontSize: 18, fontWeight: "800", color: COLORS.text },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rejectBox: {
    backgroundColor: COLORS.redLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  rejectTitle: { fontSize: 12, fontWeight: "800", color: COLORS.red },
  rejectText: { fontSize: 13, color: COLORS.red, marginTop: 2 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginTop: 12, marginBottom: 6 },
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
  textArea: { height: 100, textAlignVertical: "top", paddingTop: 10 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: { backgroundColor: COLORS.pink, borderColor: COLORS.pink },
  chipText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  primaryBtn: {
    marginTop: 20,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  emeraldBtn: {
    marginTop: 10,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 15, fontWeight: "800", color: COLORS.white },
  outlineBtn: {
    marginTop: 10,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  outlineBtnText: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
});
