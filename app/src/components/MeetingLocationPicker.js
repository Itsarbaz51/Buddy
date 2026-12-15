import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { COLORS } from "../theme/colors";

const distanceInMeters = (from, to) => {
  const radians = (degree) => (degree * Math.PI) / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const formatFeature = (properties = {}) => {
  const street = [properties.housenumber, properties.street]
    .filter(Boolean)
    .join(" ");
  const parts = [
    properties.name,
    street,
    properties.district,
    properties.city,
    properties.state,
    properties.country,
  ].filter(Boolean);
  return [...new Set(parts)].join(", ");
};

const formatPlaceAddress = (tags = {}) =>
  [tags["addr:street"], tags["addr:suburb"], tags["addr:city"]]
    .filter(Boolean)
    .join(", ");

const toCoordinate = (feature) => {
  const [longitude, latitude] = feature?.geometry?.coordinates || [];
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
};

export default function MeetingLocationPicker({
  visible,
  coordinate,
  onClose,
  onConfirm,
}) {
  const mapRef = useRef(null);
  const suppressReverseUntil = useRef(0);
  const [selected, setSelected] = useState(coordinate);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [places, setPlaces] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);

  const region = useMemo(
    () =>
      selected
        ? { ...selected, latitudeDelta: 0.014, longitudeDelta: 0.014 }
        : null,
    [selected]
  );

  useEffect(() => {
    if (!visible || !coordinate) return;
    setSelected(coordinate);
    setSelectedLabel("");
    setSearchQuery("");
    setSearchResults([]);
    suppressReverseUntil.current = Date.now() + 700;
    requestAnimationFrame(() => {
      mapRef.current?.animateToRegion(
        { ...coordinate, latitudeDelta: 0.014, longitudeDelta: 0.014 },
        250
      );
    });
  }, [visible, coordinate]);

  // Search-as-you-type with a short debounce and location bias.
  useEffect(() => {
    const query = searchQuery.trim();
    if (!visible || query.length < 3) {
      setSearchResults([]);
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ q: query, limit: "8", lang: "en" });
        if (selected) {
          params.set("lat", String(selected.latitude));
          params.set("lon", String(selected.longitude));
          params.set("zoom", "15");
        }
        const response = await fetch(
          `https://photon.komoot.io/api/?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("Search unavailable");
        const data = await response.json();
        setSearchResults(
          (data.features || [])
            .map((feature, index) => {
              const point = toCoordinate(feature);
              if (!point) return null;
              const props = feature.properties || {};
              return {
                id: `${props.osm_type || "place"}-${props.osm_id || index}`,
                title: props.name || props.street || props.city || "Selected place",
                subtitle: formatFeature(props),
                label: formatFeature(props),
                coordinate: point,
              };
            })
            .filter(Boolean)
        );
      } catch (error) {
        if (error.name !== "AbortError") setSearchResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, searchQuery, selected]);

  // Moving the map updates the selected address after the camera settles.
  useEffect(() => {
    if (!visible || !selected || selectedLabel) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          lat: String(selected.latitude),
          lon: String(selected.longitude),
          lang: "en",
        });
        const response = await fetch(
          `https://photon.komoot.io/reverse?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = await response.json();
        const label = formatFeature(data.features?.[0]?.properties);
        if (label) setSelectedLabel(label);
      } catch {
        // The pin can still be confirmed when address lookup is unavailable.
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, selected, selectedLabel]);

  // Nearby public meeting places refresh after the user stops moving the map.
  useEffect(() => {
    if (!visible || !selected) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingPlaces(true);
      setPlacesError(false);
      const query = `[out:json][timeout:20];(node["amenity"~"^(restaurant|cafe)$"](around:2000,${selected.latitude},${selected.longitude});way["amenity"~"^(restaurant|cafe)$"](around:2000,${selected.latitude},${selected.longitude});relation["amenity"~"^(restaurant|cafe)$"](around:2000,${selected.latitude},${selected.longitude}););out center tags;`;
      try {
        const response = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Nearby places unavailable");
        const data = await response.json();
        setPlaces(
          (data.elements || [])
            .map((item) => {
              const point = item.type === "node" ? item : item.center;
              if (point?.lat == null || point?.lon == null || !item.tags?.name) return null;
              const placeCoordinate = { latitude: point.lat, longitude: point.lon };
              return {
                id: `${item.type}-${item.id}`,
                name: item.tags.name,
                type: item.tags.amenity === "cafe" ? "Cafe" : "Restaurant",
                address: formatPlaceAddress(item.tags),
                coordinate: placeCoordinate,
                distance: distanceInMeters(selected, placeCoordinate),
              };
            })
            .filter(Boolean)
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 12)
        );
      } catch (error) {
        if (error.name !== "AbortError") {
          setPlaces([]);
          setPlacesError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoadingPlaces(false);
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, selected]);

  const moveTo = (point, label) => {
    setSelected(point);
    setSelectedLabel(label || "");
    setSearchQuery("");
    setSearchResults([]);
    Keyboard.dismiss();
    suppressReverseUntil.current = Date.now() + 1000;
    mapRef.current?.animateToRegion(
      { ...point, latitudeDelta: 0.014, longitudeDelta: 0.014 },
      350
    );
  };

  const chooseCurrentLocation = async () => {
    try {
      setLocationBusy(true);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Location permission needed", "Allow location access to move the map to your current location.");
        return;
      }
      const current = await Location.getCurrentPositionAsync({});
      moveTo(
        {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        },
        "Current location"
      );
    } catch {
      // Keep the map usable if GPS is temporarily unavailable.
    } finally {
      setLocationBusy(false);
    }
  };

  const handleRegionChangeComplete = (nextRegion) => {
    const point = {
      latitude: nextRegion.latitude,
      longitude: nextRegion.longitude,
    };
    setSelected(point);
    if (Date.now() > suppressReverseUntil.current) setSelectedLabel("");
  };

  const chooseNearbyPlace = (place) => moveTo(place.coordinate, place.name);
  const chooseSearchResult = (place) => moveTo(place.coordinate, place.label);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.searchHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton} accessibilityLabel="Close map">
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.textSecondary} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search area, street, cafe..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
            {searching ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
            {searchQuery ? (
              <TouchableOpacity onPress={() => { setSearchQuery(""); setSearchResults([]); }} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={19} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.mapFrame}>
          {region ? (
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFill}
              initialRegion={region}
              onRegionChangeComplete={handleRegionChangeComplete}
              showsUserLocation
              showsMyLocationButton={false}
              toolbarEnabled={false}
            >
              {places.map((place) => (
                <Marker
                  key={place.id}
                  coordinate={place.coordinate}
                  title={place.name}
                  description={place.type}
                  pinColor="#f97316"
                  onPress={() => chooseNearbyPlace(place)}
                />
              ))}
            </MapView>
          ) : (
            <View style={styles.mapLoading}><ActivityIndicator color={COLORS.primary} /></View>
          )}

          <View pointerEvents="none" style={styles.centerPin}>
            <Ionicons name="location-sharp" size={42} color={COLORS.primary} />
            <View style={styles.pinShadow} />
          </View>

          <TouchableOpacity
            onPress={chooseCurrentLocation}
            disabled={locationBusy}
            style={styles.currentLocationButton}
            accessibilityLabel="Use current location"
          >
            {locationBusy ? <ActivityIndicator size="small" color={COLORS.primary} /> : <Ionicons name="locate" size={20} color={COLORS.primary} />}
          </TouchableOpacity>

          <View pointerEvents="none" style={styles.moveHint}>
            <Text style={styles.moveHintText}>Move map to adjust pin</Text>
          </View>

          {searchResults.length > 0 ? (
            <View style={styles.searchResults}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {searchResults.map((place) => (
                  <TouchableOpacity key={place.id} style={styles.searchResultRow} onPress={() => chooseSearchResult(place)}>
                    <View style={styles.resultIcon}><Ionicons name="location-outline" size={18} color={COLORS.primary} /></View>
                    <View style={styles.resultCopy}>
                      <Text style={styles.resultTitle} numberOfLines={1}>{place.title}</Text>
                      <Text style={styles.resultSubtitle} numberOfLines={2}>{place.subtitle}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : null}
        </View>

        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.selectedAddressRow}>
            <View style={styles.addressIcon}><Ionicons name="location" size={19} color={COLORS.primary} /></View>
            <View style={styles.addressCopy}>
              <Text style={styles.addressTitle} numberOfLines={1}>
                {selectedLabel || "Meeting point"}
              </Text>
              <Text style={styles.addressSubtitle} numberOfLines={2}>
                {selected ? `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}` : "Move map to choose a location"}
              </Text>
            </View>
          </View>

          {searchQuery.trim().length < 3 ? (
            <>
              <View style={styles.nearbyHeader}>
                <View>
                  <Text style={styles.nearbyTitle}>Nearby cafés & restaurants</Text>
                  <Text style={styles.nearbySubtitle}>Public meeting places within 2 km</Text>
                </View>
                {loadingPlaces ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
              </View>
              <ScrollView style={styles.placeList} keyboardShouldPersistTaps="handled">
                {places.map((place) => (
                  <TouchableOpacity key={place.id} style={styles.placeRow} onPress={() => chooseNearbyPlace(place)}>
                    <View style={styles.resultIcon}>
                      <Ionicons name={place.type === "Cafe" ? "cafe-outline" : "restaurant-outline"} size={18} color={COLORS.primary} />
                    </View>
                    <View style={styles.resultCopy}>
                      <Text style={styles.resultTitle} numberOfLines={1}>{place.name}</Text>
                      <Text style={styles.resultSubtitle} numberOfLines={1}>
                        {place.type}{place.address ? ` · ${place.address}` : ""} · {place.distance >= 1000 ? `${(place.distance / 1000).toFixed(1)} km` : `${place.distance} m`}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
                  </TouchableOpacity>
                ))}
                {!loadingPlaces && places.length === 0 ? (
                  <Text style={styles.emptyText}>
                    {placesError ? "Nearby places could not load. Move the map or search for a place." : "No nearby cafés or restaurants found. Search for a place or move the map."}
                  </Text>
                ) : null}
                <Text style={styles.attribution}>Nearby place data © OpenStreetMap contributors</Text>
              </ScrollView>
            </>
          ) : searchResults.length === 0 && !searching ? (
            <Text style={styles.emptySearch}>No matching places. Try a street, landmark, café, or restaurant.</Text>
          ) : null}

          <TouchableOpacity
            disabled={!selected}
            onPress={() => onConfirm({ coordinate: selected, label: selectedLabel })}
            style={[styles.confirmButton, !selected && styles.disabledButton]}
          >
            <Ionicons name="checkmark-circle" size={19} color={COLORS.white} />
            <Text style={styles.confirmText}>Confirm meeting point</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  searchHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  closeButton: { width: 40, height: 44, borderRadius: 12, backgroundColor: COLORS.surfaceMuted, alignItems: "center", justifyContent: "center" },
  searchBox: { flex: 1, minHeight: 46, borderRadius: 13, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 9 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14, paddingVertical: 8 },
  mapFrame: { flex: 1, minHeight: 260, backgroundColor: COLORS.surfaceMuted, overflow: "hidden" },
  mapLoading: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerPin: { position: "absolute", top: "50%", left: "50%", marginLeft: -21, marginTop: -42, alignItems: "center" },
  pinShadow: { width: 8, height: 4, borderRadius: 4, backgroundColor: "rgba(15,23,42,0.22)", marginTop: -3 },
  currentLocationButton: { position: "absolute", right: 14, bottom: 54, width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center", elevation: 4 },
  moveHint: { position: "absolute", bottom: 12, alignSelf: "center", borderRadius: 18, backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 7, elevation: 3 },
  moveHintText: { color: COLORS.text, fontSize: 11, fontWeight: "700" },
  searchResults: { position: "absolute", top: 10, left: 12, right: 12, maxHeight: "75%", borderRadius: 14, backgroundColor: COLORS.white, elevation: 7, overflow: "hidden" },
  searchResultRow: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  resultIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  resultCopy: { flex: 1 },
  resultTitle: { color: COLORS.text, fontSize: 13, fontWeight: "700" },
  resultSubtitle: { color: COLORS.textSecondary, fontSize: 10, marginTop: 3 },
  bottomSheet: { maxHeight: "44%", minHeight: 245, paddingHorizontal: 16, paddingTop: 9, paddingBottom: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: COLORS.white, elevation: 10 },
  sheetHandle: { alignSelf: "center", width: 36, height: 4, borderRadius: 4, backgroundColor: COLORS.border, marginBottom: 10 },
  selectedAddressRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  addressIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  addressCopy: { flex: 1 },
  addressTitle: { color: COLORS.text, fontSize: 13, fontWeight: "800" },
  addressSubtitle: { color: COLORS.textSecondary, fontSize: 10, marginTop: 3 },
  nearbyHeader: { minHeight: 48, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 8, paddingBottom: 5 },
  nearbyTitle: { color: COLORS.text, fontWeight: "800", fontSize: 13 },
  nearbySubtitle: { color: COLORS.textSecondary, fontSize: 10, marginTop: 2 },
  placeList: { flexGrow: 0, flexShrink: 1 },
  placeRow: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  emptyText: { color: COLORS.textSecondary, fontSize: 11, textAlign: "center", paddingVertical: 12, lineHeight: 16 },
  emptySearch: { color: COLORS.textSecondary, fontSize: 11, textAlign: "center", paddingVertical: 10 },
  attribution: { color: COLORS.textMuted, fontSize: 8, textAlign: "center", paddingVertical: 5 },
  confirmButton: { height: 46, borderRadius: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: COLORS.primary, marginTop: 8 },
  confirmText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  disabledButton: { opacity: 0.5 },
});
