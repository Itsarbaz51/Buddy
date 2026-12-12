import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import { COLORS, SHADOWS } from "../../theme/colors";

const GENDERS = [
  { label: "Male", value: "MALE" },
  { label: "Female", value: "FEMALE" },
  { label: "Other", value: "OTHER" },
  { label: "Prefer not to say", value: "PREFER_NOT_TO_SAY" },
];

export default function RegisterScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState("FORM"); // FORM | OTP
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("MALE");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [verificationSelfie, setVerificationSelfie] = useState(null);

  const [statesList, setStatesList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [pickerType, setPickerType] = useState(null); // "STATE" | "CITY" | null
  const [pickerSearch, setPickerSearch] = useState("");

  const [otp, setOtp] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    apiClient
      .get("/locations/states")
      .then((res) => {
        const list = res?.data?.data?.states || res?.data?.states || res?.data?.data || [];
        setStatesList(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedState) {
      setCitiesList([]);
      return;
    }
    apiClient
      .get("/locations/cities", { params: { state: selectedState } })
      .then((res) => {
        const list = res?.data?.data?.cities || res?.data?.cities || res?.data?.data || [];
        setCitiesList(Array.isArray(list) ? list : []);
      })
      .catch(() => setCitiesList([]));
  }, [selectedState]);

  const pickImage = async (setter) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Please allow photo library access.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      setter(result.assets[0]);
    }
  };

  const detectLocation = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Location permission is required.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLatitude(String(pos.coords.latitude.toFixed(6)));
      setLongitude(String(pos.coords.longitude.toFixed(6)));
    } catch (err) {
      Alert.alert("Location Error", err?.message || "Could not get GPS coordinates.");
    } finally {
      setLocating(false);
    }
  };

  const handleRegister = async () => {
    if (isSubmitting) return;

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !mobileNumber.trim() || !password) {
      Alert.alert("Missing Fields", "Please fill in all personal and contact fields.");
      return;
    }
    if (!selectedState || !selectedCity) {
      Alert.alert("Location Required", "Please select your state and city.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("firstName", firstName.trim());
      formData.append("lastName", lastName.trim());
      formData.append("email", email.trim().toLowerCase());
      formData.append("mobileNumber", mobileNumber.trim());
      formData.append("password", password);
      formData.append("dateOfBirth", dateOfBirth.trim());
      formData.append("gender", gender);
      formData.append("state", selectedState);
      formData.append("city", selectedCity);
      formData.append("latitude", String(Number(latitude) || 26.9124));
      formData.append("longitude", String(Number(longitude) || 75.7873));

      if (profilePhoto?.uri) {
        const name = profilePhoto.fileName || `profile-${Date.now()}.jpg`;
        formData.append("profilePhoto", {
          uri: profilePhoto.uri,
          name,
          type: profilePhoto.mimeType || "image/jpeg",
        });
      }

      if (verificationSelfie?.uri) {
        const name = verificationSelfie.fileName || `selfie-${Date.now()}.jpg`;
        formData.append("verificationSelfie", {
          uri: verificationSelfie.uri,
          name,
          type: verificationSelfie.mimeType || "image/jpeg",
        });
      }

      await apiClient.post("/users/register", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      Alert.alert("OTP Sent", "A 6-digit verification OTP has been sent to your email.");
      setStep("OTP");
    } catch (error) {
      Alert.alert("Registration Failed", getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      Alert.alert("Invalid OTP", "Please enter the 6-digit OTP.");
      return;
    }
    setIsSubmitting(true);
    try {
      await apiClient.post("/users/verify-registration-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      Alert.alert("Account Created", "Email verified! You can now log in.", [
        { text: "Go to Login", onPress: () => navigation.navigate("Login") },
      ]);
    } catch (error) {
      Alert.alert("OTP Failed", getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      await apiClient.post("/users/resend-registration-otp", {
        email: email.trim().toLowerCase(),
      });
      Alert.alert("OTP Resent", "Please check your inbox for a fresh code.");
    } catch (error) {
      Alert.alert("Error", getErrorMessage(error));
    }
  };

  const rawItems = pickerType === "STATE" ? statesList : citiesList;
  const filteredItems = rawItems
    .map((item) => (typeof item === "string" ? item : item?.name || ""))
    .filter((name) => name.toLowerCase().includes(pickerSearch.trim().toLowerCase()));

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 18) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>
          {step === "FORM" ? "Create Buddy Account" : "Verify Email OTP"}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        {step === "OTP" ? (
          <View style={[styles.card, SHADOWS.card]}>
            <Text style={styles.sectionTitle}>Enter 6-digit OTP</Text>
            <Text style={styles.helperText}>
              We sent a verification code to {email.trim().toLowerCase()}.
            </Text>

            <TextInput
              style={[styles.input, styles.otpInput]}
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor={COLORS.textMuted}
            />

            <TouchableOpacity
              disabled={isSubmitting}
              onPress={handleVerifyOtp}
              style={styles.primaryBtn}
            >
              {isSubmitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Verify & Complete</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={handleResendOtp} style={styles.linkBtn}>
              <Text style={styles.linkText}>Resend OTP</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.card, SHADOWS.card]}>
            <Text style={styles.sectionTitle}>Personal Details</Text>

            <View style={styles.row2}>
              <View style={styles.half}>
                <Text style={styles.label}>First Name</Text>
                <TextInput
                  style={styles.input}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="your first name"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Last Name</Text>
                <TextInput
                  style={styles.input}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="your last name"
                />
              </View>
            </View>

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              placeholder="your mobile number"
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Password (min 8 chars)</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Create a strong password"
              secureTextEntry
            />

            <Text style={styles.label}>Date of Birth (YYYY-MM-DD, 18+)</Text>
            <TextInput
              style={styles.input}
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipGrid}>
              {GENDERS.map((g) => (
                <TouchableOpacity
                  key={g.value}
                  onPress={() => setGender(g.value)}
                  style={[styles.chip, gender === g.value && styles.chipActive]}
                >
                  <Text style={[styles.chipText, gender === g.value && styles.chipTextActive]}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>Location</Text>
            <View style={styles.row2}>
              <TouchableOpacity
                onPress={() => {
                  setPickerSearch("");
                  setPickerType("STATE");
                }}
                style={[styles.selectBox, styles.half]}
              >
                <Text style={selectedState ? styles.selectVal : styles.selectPlaceholder}>
                  {selectedState || "Select State"}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!selectedState}
                onPress={() => {
                  setPickerSearch("");
                  setPickerType("CITY");
                }}
                style={[styles.selectBox, styles.half, !selectedState && { opacity: 0.5 }]}
              >
                <Text style={selectedCity ? styles.selectVal : styles.selectPlaceholder}>
                  {selectedCity || "Select City"}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={detectLocation} style={styles.gpsBtn}>
              {locating ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons name="locate" size={16} color={COLORS.primary} />
              )}
              <Text style={styles.gpsBtnText}>
                Get Address ({latitude}, {longitude})
              </Text>
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, { marginTop: 18 }]}>Photos (Optional)</Text>
            <View style={styles.row2}>
              <TouchableOpacity
                onPress={() => pickImage(setProfilePhoto)}
                style={[styles.photoBtn, styles.half]}
              >
                {profilePhoto?.uri ? (
                  <Image source={{ uri: profilePhoto.uri }} style={styles.previewThumb} />
                ) : (
                  <Ionicons name="person-circle-outline" size={26} color={COLORS.primary} />
                )}
                <Text style={styles.photoBtnText}>Profile Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => pickImage(setVerificationSelfie)}
                style={[styles.photoBtn, styles.half]}
              >
                {verificationSelfie?.uri ? (
                  <Image source={{ uri: verificationSelfie.uri }} style={styles.previewThumb} />
                ) : (
                  <Ionicons name="camera-outline" size={26} color={COLORS.primary} />
                )}
                <Text style={styles.photoBtnText}>ID Selfie</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              disabled={isSubmitting}
              onPress={handleRegister}
              style={styles.primaryBtn}
            >
              {isSubmitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Register & Send OTP</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* State / City Picker Modal */}
      <Modal visible={Boolean(pickerType)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Select {pickerType === "STATE" ? "State" : "City"}
              </Text>
              <TouchableOpacity onPress={() => setPickerType(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalSearch}
              value={pickerSearch}
              onChangeText={setPickerSearch}
              placeholder="Search..."
            />

            <ScrollView style={{ maxHeight: 360 }}>
              {filteredItems.map((name) => (
                <TouchableOpacity
                  key={name}
                  onPress={() => {
                    if (pickerType === "STATE") {
                      setSelectedState(name);
                      setSelectedCity("");
                    } else {
                      setSelectedCity(name);
                    }
                    setPickerType(null);
                  }}
                  style={styles.pickerRow}
                >
                  <Text style={styles.pickerText}>{name}</Text>
                </TouchableOpacity>
              ))}
              {filteredItems.length === 0 ? (
                <Text style={styles.emptyPicker}>No locations found.</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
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
  topTitle: { fontSize: 18, fontWeight: "800", color: COLORS.text },
  scroll: { padding: 16 },
  card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 18 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginBottom: 10 },
  helperText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary, marginTop: 10, marginBottom: 5 },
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
  otpInput: {
    textAlign: "center",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 8,
    height: 56,
  },
  row2: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.primary },
  selectBox: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectVal: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  selectPlaceholder: { fontSize: 13, color: COLORS.textMuted },
  gpsBtn: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
  },
  gpsBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },
  photoBtn: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.background,
  },
  previewThumb: { width: 42, height: 42, borderRadius: 21 },
  photoBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.textSecondary },
  primaryBtn: {
    marginTop: 20,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 15, fontWeight: "800", color: COLORS.white },
  linkBtn: { marginTop: 14, alignItems: "center" },
  linkText: { fontSize: 14, fontWeight: "700", color: COLORS.primary },
  modalOverlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  modalSearch: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  pickerRow: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  pickerText: { fontSize: 15, color: COLORS.text },
  emptyPicker: { textAlign: "center", padding: 20, color: COLORS.textMuted },
});
