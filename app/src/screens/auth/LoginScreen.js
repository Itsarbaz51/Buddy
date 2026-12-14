import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { getServerUrl, resetServerUrl, setServerUrl } from "../../config/env";
import { COLORS, SHADOWS } from "../../theme/colors";

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { login, getErrorMessage } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Server URL modal state
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverInput, setServerInput] = useState(getServerUrl());
  const [currentServerUrl, setCurrentServerUrl] = useState(getServerUrl());

  const handleLogin = async () => {
    if (isSubmitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!password.trim()) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      await login({ email: cleanEmail, password });
    } catch (error) {
      setErrorMsg(getErrorMessage(error, "Invalid email or password."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveServerUrl = async () => {
    const saved = await setServerUrl(serverInput);
    setCurrentServerUrl(saved);
    setServerInput(saved);
    setShowServerModal(false);
    Alert.alert("Server Updated", `Backend URL set to ${saved}`);
  };

  const handleResetServerUrl = async () => {
    const reset = await resetServerUrl();
    setCurrentServerUrl(reset);
    setServerInput(reset);
    setShowServerModal(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: Math.max(insets.top + 16, 36), paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Brand Hero */}
        <View style={styles.heroBox}>
          <View style={styles.brandRow}>
            <View style={styles.heartBadge}>
              <Ionicons name="heart" size={24} color={COLORS.white} />
            </View>
            <Text style={styles.brandTitle}>Buddy</Text>
          </View>
          <Text style={styles.heroHeading}>Welcome back!</Text>
          <Text style={styles.heroSubtext}>
            Sign in to discover verified companions, manage bookings, and connect live.
          </Text>
        </View>

        {/* Login Card */}
        <View style={[styles.card, SHADOWS.card]}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Login to account</Text>
            <TouchableOpacity
              onPress={() => {
                setServerInput(currentServerUrl);
                setShowServerModal(true);
              }}
              style={styles.serverChip}
            >
              <Ionicons name="server-outline" size={14} color={COLORS.primary} />
              <Text style={styles.serverChipText}>Server</Text>
            </TouchableOpacity>
          </View>

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={COLORS.red} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Email */}
          <Text style={styles.label}>Email address</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={19} color={COLORS.textMuted} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              editable={!isSubmitting}
            />
          </View>

          {/* Password */}
          <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={19} color={COLORS.textMuted} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry={!showPassword}
              autoComplete="password"
              editable={!isSubmitting}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("ForgotPassword")}
            style={styles.forgotPasswordButton}
          >
            <Text style={styles.forgotPasswordText}>Forgot password?</Text>
          </TouchableOpacity>

          {/* Submit */}
          <TouchableOpacity
            disabled={isSubmitting}
            onPress={handleLogin}
            activeOpacity={0.85}
            style={[styles.submitBtn, isSubmitting && styles.disabledBtn]}
          >
            {isSubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Text style={styles.submitText}>Login to account</Text>
                <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>NEW HERE?</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("Register")}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Create a new Buddy account</Text>
          </TouchableOpacity>

          <Text style={styles.serverInfo}>
            Connected API: {currentServerUrl}/api
          </Text>
        </View>
      </ScrollView>

      {/* Server Config Modal */}
      <Modal visible={showServerModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Backend Server URL</Text>
            <Text style={styles.modalDesc}>
              Use your PC's LAN IP (e.g. http://192.168.1.5:5000) on a physical phone, or
              http://10.0.2.2:5000 on Android Emulator.
            </Text>

            <TextInput
              style={styles.modalInput}
              value={serverInput}
              onChangeText={setServerInput}
              placeholder="http://10.0.2.2:5000"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity onPress={handleResetServerUrl} style={styles.modalOutlineBtn}>
                <Text style={styles.modalOutlineText}>Auto Detect</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowServerModal(false)}
                style={styles.modalOutlineBtn}
              >
                <Text style={styles.modalOutlineText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSaveServerUrl} style={styles.modalPrimaryBtn}>
                <Text style={styles.modalPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  heroBox: {
    marginBottom: 24,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  heartBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  heroHeading: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.white,
  },
  heroSubtext: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.86)",
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 22,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.text,
  },
  serverChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  serverChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.redLight,
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.red,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  forgotPasswordButton: { alignSelf: "flex-end", marginTop: 10, paddingVertical: 3 },
  forgotPasswordText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  submitBtn: {
    marginTop: 20,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  disabledBtn: {
    opacity: 0.65,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.white,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textMuted,
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },
  serverInfo: {
    marginTop: 14,
    textAlign: "center",
    fontSize: 11,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
  },
  modalDesc: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  modalInput: {
    marginTop: 14,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.text,
  },
  modalActions: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  modalOutlineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalOutlineText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  modalPrimaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },
  modalPrimaryText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.white,
  },
});
