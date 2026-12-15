import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, SHADOWS } from "../theme/colors";
import { formatLabel, formatPrice, getImageUrl } from "../utils/formatters";

export default function CompanionCard({ companion, onPress, horizontal = false }) {
  const user = companion?.user || {};
  const name = companion?.displayName || user?.name || "Buddy";
  const city = user?.city || companion?.city || "";
  const state = user?.state || companion?.state || "";
  const locationText = [city, state].filter(Boolean).join(", ") || "India";

  const gallery = Array.isArray(user?.galleryPhotos) ? user.galleryPhotos : [];
  const photoUrl = getImageUrl(user?.profilePhoto) || getImageUrl(gallery[0]);
  const activities = Array.isArray(companion?.activities) ? companion.activities : [];

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.card,
        SHADOWS.card,
        horizontal ? styles.horizontalCard : styles.fullCard,
      ]}
    >
      <View style={styles.imageContainer}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="person" size={40} color={COLORS.textMuted} />
          </View>
        )}

        <View style={styles.priceBadge}>
          <Text style={styles.priceText}>{formatPrice(companion?.hourlyRate)}/hr</Text>
        </View>

        {user?.verificationStatus === "APPROVED" && (
          <View style={styles.verifiedBadge}>
            <Ionicons name="shield-checkmark" size={13} color={COLORS.white} />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>
            {name}
          </Text>
          {user?.gender ? (
            <Text style={styles.genderPill}>{formatLabel(user.gender)}</Text>
          ) : null}
        </View>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
          <Text numberOfLines={1} style={styles.locationText}>
            {locationText}
          </Text>
        </View>

        {companion?.bio ? (
          <Text numberOfLines={2} style={styles.bio}>
            {companion.bio}
          </Text>
        ) : null}

        {activities.length > 0 && (
          <View style={styles.chipRow}>
            {activities.slice(0, 3).map((act) => (
              <View key={act} style={styles.chip}>
                <Text style={styles.chipText}>{formatLabel(act)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  horizontalCard: {
    width: 255,
    marginRight: 14,
  },
  fullCard: {
    width: "100%",
    marginBottom: 14,
  },
  imageContainer: {
    height: 185,
    backgroundColor: COLORS.surfaceMuted,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  priceBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  priceText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },
  verifiedBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "700",
  },
  body: {
    padding: 14,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.text,
  },
  genderPill: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.indigo,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },
  locationText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  bio: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  chip: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chipText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
});
