import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import apiClient, { getErrorMessage } from "../../lib/apiClient";
import StatusBadge from "../../components/StatusBadge";
import { COLORS, SHADOWS } from "../../theme/colors";
import { formatDate, formatPrice } from "../../utils/formatters";

export default function SubscriptionScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [couponCode, setCouponCode] = useState("");
  const [validatedCoupon, setValidatedCoupon] = useState(null);
  const [checkoutHtml, setCheckoutHtml] = useState(null);
  const [paymentVerifying, setPaymentVerifying] = useState(false);

  const myPlanQuery = useQuery({
    queryKey: ["subscriptions", "my-plan"],
    queryFn: async () => {
      const res = await apiClient.get("/subscriptions/my-plan");
      return res.data;
    },
    retry: false,
  });

  const plansQuery = useQuery({
    queryKey: ["plans", "active"],
    queryFn: async () => {
      const res = await apiClient.get("/plans");
      return res.data;
    },
  });

  const historyQuery = useQuery({
    queryKey: ["subscriptions", "history"],
    queryFn: async () => {
      const res = await apiClient.get("/subscriptions/history");
      return res.data;
    },
  });

  const validateCouponMutation = useMutation({
    mutationFn: async ({ code, planId }) => {
      const res = await apiClient.post("/coupons/validate", { code, planId });
      return res.data;
    },
    onSuccess: (data) => {
      setValidatedCoupon(data?.data || data);
      Alert.alert("Coupon Valid", "Discount applied!");
    },
    onError: (err) => {
      setValidatedCoupon(null);
      Alert.alert("Invalid Coupon", getErrorMessage(err));
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async ({ planId, couponCode: code }) => {
      const res = await apiClient.post("/subscriptions/purchase", {
        planId,
        couponCode: code || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (err) => Alert.alert("Purchase Failed", getErrorMessage(err)),
  });

  const createCheckoutHtml = (payment, planName) => {
    const checkoutOptions = {
      key: payment.keyId,
      amount: payment.amount,
      currency: payment.currency,
      order_id: payment.razorpayOrderId,
      name: "Buddy",
      description: payment.description || `${planName} Subscription`,
      prefill: payment.prefill || {},
      theme: { color: "#4f46e5" },
      modal: {},
    };
    const safeOptions = JSON.stringify(checkoutOptions).replace(/</g, "\\u003c");
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/><style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;color:#334155}#status{text-align:center;padding:24px}</style></head><body><div id="status">Opening secure payment…</div><script src="https://checkout.razorpay.com/v1/checkout.js"></script><script>try{if(!window.Razorpay)throw new Error('Unable to load Razorpay checkout');var options=${safeOptions};options.handler=function(result){window.ReactNativeWebView.postMessage(JSON.stringify({type:'success',result:result}))};options.modal=options.modal||{};options.modal.ondismiss=function(){window.ReactNativeWebView.postMessage(JSON.stringify({type:'dismiss'}))};var checkout=new Razorpay(options);checkout.on('payment.failed',function(event){window.ReactNativeWebView.postMessage(JSON.stringify({type:'failed',message:event.error&&event.error.description}))});checkout.open()}catch(error){window.ReactNativeWebView.postMessage(JSON.stringify({type:'error',message:error.message}))}</script></body></html>`;
  };

  const handleCheckoutMessage = async (event) => {
    let message;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message.type === "dismiss") {
      setCheckoutHtml(null);
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      return;
    }
    if (message.type === "failed" || message.type === "error") {
      setCheckoutHtml(null);
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      Alert.alert(message.type === "failed" ? "Payment Failed" : "Checkout Error", message.message || "Please try again.");
      return;
    }
    if (message.type !== "success" || !checkoutHtml?.subscriptionId) return;

    setPaymentVerifying(true);
    try {
      const payment = message.result;
      const response = await apiClient.post("/subscriptions/verify-payment", {
        subscriptionId: checkoutHtml.subscriptionId,
        razorpayOrderId: payment.razorpay_order_id,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpaySignature: payment.razorpay_signature,
      });
      setCheckoutHtml(null);
      await queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      Alert.alert("Payment Successful", response.data?.message || "Your plan is now active.");
    } catch (err) {
      Alert.alert("Payment Verification Pending", `${getErrorMessage(err)} Please refresh your subscription shortly.`);
    } finally {
      setPaymentVerifying(false);
      setCheckoutHtml(null);
      myPlanQuery.refetch();
      historyQuery.refetch();
    }
  };

  const startPurchase = async ({ planId, couponCode: code, planName }) => {
    try {
      const response = await purchaseMutation.mutateAsync({ planId, couponCode: code });
      const result = response?.data || response;
      const payment = result?.payment;
      const subscriptionId = payment?.subscriptionId || result?.subscription?.id;
      if (!payment?.keyId || !payment?.razorpayOrderId || !subscriptionId || !Number.isInteger(payment.amount) || payment.amount <= 0) {
        if (result?.subscription?.status === "ACTIVE") {
          Alert.alert("Subscription Active", "Your plan has been activated!");
          return;
        }
        throw new Error("Invalid payment order received from server.");
      }
      setCheckoutHtml({ html: createCheckoutHtml(payment, planName), subscriptionId });
    } catch (err) {
      Alert.alert("Purchase Failed", getErrorMessage(err));
    }
  };

  const activeSub =
    myPlanQuery.data?.data?.subscription || myPlanQuery.data?.data || null;
  const plans = plansQuery.data?.data?.plans || plansQuery.data?.plans || [];
  const history =
    historyQuery.data?.data?.subscriptions ||
    historyQuery.data?.data ||
    [];

  const onRefresh = () => {
    myPlanQuery.refetch();
    plansQuery.refetch();
    historyQuery.refetch();
  };

  return (
    <View style={styles.screen}>
      <Modal visible={Boolean(checkoutHtml)} animationType="slide" onRequestClose={() => setCheckoutHtml(null)}>
        <View style={styles.checkoutScreen}>
          <View style={styles.checkoutHeader}>
            <TouchableOpacity onPress={() => setCheckoutHtml(null)} style={styles.backBtn} disabled={paymentVerifying}>
              <Ionicons name="close" size={20} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Secure Payment</Text>
          </View>
          {checkoutHtml ? <WebView
            source={{ html: checkoutHtml.html, baseUrl: "https://checkout.razorpay.com" }}
            originWhitelist={["*"]}
            onMessage={handleCheckoutMessage}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            renderLoading={() => <ActivityIndicator color={COLORS.primary} style={{ flex: 1 }} />}
          /> : null}
        </View>
      </Modal>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Subscription</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}
        refreshControl={
          <RefreshControl refreshing={plansQuery.isRefetching} onRefresh={onRefresh} />
        }
      >
        {/* Active Plan */}
        <View style={[styles.activeCard, SHADOWS.card]}>
          <View style={styles.rowBetween}>
            <Text style={styles.activeTag}>CURRENT PLAN</Text>
            {activeSub?.status ? <StatusBadge status={activeSub.status} /> : null}
          </View>

          {myPlanQuery.isLoading ? (
            <ActivityIndicator color={COLORS.white} style={{ marginVertical: 14 }} />
          ) : activeSub?.id ? (
            <>
              <Text style={styles.activeName}>
                {activeSub.plan?.name || "Active Buddy Plan"}
              </Text>
              <Text style={styles.activeMeta}>
                Expires: {formatDate(activeSub.endDate || activeSub.expiresAt)}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.activeName}>No Active Plan</Text>
              <Text style={styles.activeMeta}>
                Choose a plan below to unlock unlimited or tiered bookings.
              </Text>
            </>
          )}
        </View>

        {/* Coupon Input */}
        <View style={[styles.card, SHADOWS.soft]}>
          <Text style={styles.sectionTitle}>Have a Coupon Code?</Text>
          <View style={styles.couponRow}>
            <TextInput
              style={styles.couponInput}
              value={couponCode}
              onChangeText={(t) => {
                setCouponCode(t.toUpperCase());
                setValidatedCoupon(null);
              }}
              autoCapitalize="characters"
              placeholder="ENTER CODE"
            />
            <TouchableOpacity
              disabled={!couponCode.trim() || !plans[0]?.id}
              onPress={() =>
                validateCouponMutation.mutate({
                  code: couponCode.trim(),
                  planId: plans[0]?.id,
                })
              }
              style={styles.applyBtn}
            >
              <Text style={styles.applyText}>Apply</Text>
            </TouchableOpacity>
          </View>
          {validatedCoupon ? (
            <Text style={styles.couponSuccess}>Coupon verified and ready for checkout.</Text>
          ) : null}
        </View>

        {/* Plans List */}
        <Text style={styles.heading}>Available Plans</Text>
        {plansQuery.isLoading ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
        ) : plans.length === 0 ? (
          <View style={[styles.card, SHADOWS.soft]}>
            <Text style={styles.emptyText}>No subscription plans are currently active.</Text>
          </View>
        ) : (
          plans.map((plan) => (
            <View key={plan.id} style={[styles.card, SHADOWS.soft]}>
              <View style={styles.rowBetween}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planPrice}>{formatPrice(plan.price)}</Text>
              </View>
              {plan.description ? (
                <Text style={styles.planDesc}>{plan.description}</Text>
              ) : null}
              <Text style={styles.planMeta}>
                Duration: {plan.durationDays} days · Bookings:{" "}
                {plan.bookingLimit ? plan.bookingLimit : "Unlimited"}
              </Text>
              <TouchableOpacity
                disabled={purchaseMutation.isPending || Boolean(checkoutHtml)}
                onPress={() =>
                  startPurchase({
                    planId: plan.id,
                    couponCode: couponCode.trim() || undefined,
                    planName: plan.name,
                  })
                }
                style={styles.chooseBtn}
              >
                <Text style={styles.chooseBtnText}>Select Plan</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        {/* History */}
        {Array.isArray(history) && history.length > 0 && (
          <>
            <Text style={styles.heading}>Purchase History</Text>
            {history.map((item) => (
              <View key={item.id} style={[styles.historyRow, SHADOWS.soft]}>
                <View>
                  <Text style={styles.histTitle}>{item.plan?.name || "Subscription"}</Text>
                  <Text style={styles.histMeta}>
                    {formatDate(item.createdAt)} · {formatPrice(item.finalAmount ?? item.price)}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  checkoutScreen: { flex: 1, backgroundColor: COLORS.white },
  checkoutHeader: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, paddingTop: 48, borderBottomWidth: 1, borderBottomColor: COLORS.border },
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
  scroll: { padding: 16, gap: 12 },
  activeCard: {
    backgroundColor: COLORS.indigo,
    borderRadius: 22,
    padding: 20,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  activeTag: { fontSize: 11, fontWeight: "800", color: "rgba(255,255,255,0.8)", letterSpacing: 1 },
  activeName: { marginTop: 10, fontSize: 21, fontWeight: "900", color: COLORS.white },
  activeMeta: { marginTop: 4, fontSize: 13, color: "rgba(255,255,255,0.86)" },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  couponRow: { flexDirection: "row", gap: 8 },
  couponInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    fontWeight: "700",
  },
  applyBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: "center",
  },
  applyText: { color: COLORS.white, fontWeight: "800", fontSize: 13 },
  couponSuccess: { marginTop: 6, fontSize: 12, color: COLORS.emerald, fontWeight: "700" },
  heading: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginTop: 4 },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
  planName: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  planPrice: { fontSize: 18, fontWeight: "900", color: COLORS.primary },
  planDesc: { marginTop: 6, fontSize: 13, color: COLORS.textSecondary },
  planMeta: { marginTop: 8, fontSize: 12, fontWeight: "700", color: COLORS.textMuted },
  chooseBtn: {
    marginTop: 12,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  chooseBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 14 },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  histTitle: { fontSize: 14, fontWeight: "800", color: COLORS.text },
  histMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
