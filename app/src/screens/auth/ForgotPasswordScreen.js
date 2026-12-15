import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiClient, getErrorMessage } from "../../lib/apiClient";
import { COLORS, SHADOWS } from "../../theme/colors";

export default function ForgotPasswordScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const sendCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return setError("Enter a valid email address.");
    setLoading(true); setError(""); setMessage("");
    try {
      const { data } = await apiClient.post("/auth/forgot-password", { email: cleanEmail });
      setEmail(cleanEmail); setCodeSent(true);
      setMessage(data?.message || "If an account exists for this email, a reset code has been sent.");
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };

  const resetPassword = async () => {
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code from your email.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setLoading(true); setError(""); setMessage("");
    try {
      const { data } = await apiClient.post("/auth/reset-password", { email: email.trim().toLowerCase(), code, password });
      setMessage(data?.message || "Password updated. You can now log in.");
      setTimeout(() => navigation.navigate("Login"), 900);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };

  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={[styles.container, { paddingTop: Math.max(insets.top + 24, 44), paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={() => navigation.navigate("Login")} style={styles.back}><Ionicons name="arrow-back" size={20} color={COLORS.primary}/><Text style={styles.backText}>Back to login</Text></TouchableOpacity>
      <View style={[styles.card, SHADOWS.card]}>
        <View style={styles.icon}><Ionicons name="key-outline" size={26} color={COLORS.primary}/></View>
        <Text style={styles.title}>Forgot password?</Text>
        <Text style={styles.subtitle}>{codeSent ? "Enter the code we emailed you and choose a new password." : "Enter your account email and we’ll send you a reset code."}</Text>
        {!!error && <Text style={styles.error}>{error}</Text>}
        {!!message && <Text style={styles.message}>{message}</Text>}
        <Text style={styles.label}>Email address</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" editable={!loading}/>
        {codeSent && <>
          <Text style={styles.label}>6-digit code</Text><TextInput style={styles.input} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} placeholder="123456" keyboardType="number-pad" maxLength={6} editable={!loading}/>
          <Text style={styles.label}>New password</Text><TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry editable={!loading}/>
          <Text style={styles.label}>Confirm new password</Text><TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter password" secureTextEntry editable={!loading}/>
        </>}
        <TouchableOpacity disabled={loading} onPress={codeSent ? resetPassword : sendCode} style={styles.button}>{loading ? <ActivityIndicator color="white"/> : <Text style={styles.buttonText}>{codeSent ? "Reset password" : "Send reset code"}</Text>}</TouchableOpacity>
        {codeSent && <TouchableOpacity disabled={loading} onPress={sendCode} style={styles.resend}><Text style={styles.resendText}>Send code again</Text></TouchableOpacity>}
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({ flex: { flex: 1, backgroundColor: COLORS.background || "#F8FAFC" }, container: { flexGrow: 1, paddingHorizontal: 22, justifyContent: "center" }, back: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 18 }, backText: { color: COLORS.primary, fontWeight: "700" }, card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 24 }, icon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "#EEF2FF", alignItems: "center", justifyContent: "center", marginBottom: 18 }, title: { color: COLORS.text, fontSize: 25, fontWeight: "800" }, subtitle: { color: COLORS.textSecondary, lineHeight: 21, marginTop: 8, marginBottom: 18 }, label: { color: COLORS.text, fontWeight: "700", marginTop: 14, marginBottom: 7 }, input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: COLORS.text, backgroundColor: COLORS.white }, button: { minHeight: 50, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 22 }, buttonText: { color: COLORS.white, fontWeight: "800", fontSize: 16 }, error: { color: COLORS.red, marginBottom: 8 }, message: { color: "#15803D", marginBottom: 8 }, resend: { alignItems: "center", marginTop: 14 }, resendText: { color: COLORS.primary, fontWeight: "700" } });
