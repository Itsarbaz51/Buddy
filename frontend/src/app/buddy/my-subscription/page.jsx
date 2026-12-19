
"use client";

import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import toast from "react-hot-toast";

import {
  Crown,
  Sparkles,
  Check,
  CheckCircle2,
  CalendarDays,
  CalendarCheck,
  Clock3,
  CreditCard,
  ShieldCheck,
  RefreshCw,
  Loader2,
  AlertCircle,
  History,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Package,
  Wallet,
  Infinity as InfinityIcon,
  LockKeyhole,
  Receipt,
  TicketPercent,
  X,
  Copy,
  Ticket,
} from "lucide-react";

import { useActivePlans } from "@/hooks/usePlan";
import { useAuth } from "@/hooks/useAuth";

import {
  useAvailableCoupons,
  useValidateCoupon,
} from "@/hooks/useCoupon";

import {
  useMySubscription,
  useMySubscriptionHistory,
  useCheckBookingPermission,
  usePurchaseSubscription,
  useVerifySubscriptionPayment,
} from "@/hooks/useSubscription";

// ============================================
// HELPERS
// ============================================

const getErrorMessage = (
  error,
  fallback = "Something went wrong"
) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const formatPrice = (price) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price || 0));
};

const getCouponDiscountLabel = (coupon) => {
  const value = Number(coupon.discountValue);

  if (coupon.discountType === "PERCENTAGE") {
    return `Percentage · ${value}%`;
  }

  return `Fixed · ${formatPrice(value)}`;
};

const getCouponDiscountBadge = (coupon) => {
  const value = Number(coupon.discountValue);

  if (coupon.discountType === "PERCENTAGE") {
    return `${value}% OFF`;
  }

  return `${formatPrice(value)} OFF`;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getFeatures = (features) => {
  return Array.isArray(features) ? features : [];
};

const getSubscriptionAmount = (subscription) => {
  return (
    subscription?.finalAmount ??
    subscription?.price ??
    0
  );
};

const STATUS_STYLES = {
  ACTIVE:
    "bg-emerald-50 text-emerald-700 border-emerald-100",

  PENDING:
    "bg-amber-50 text-amber-700 border-amber-100",

  EXPIRED:
    "bg-slate-100 text-slate-600 border-slate-200",

  CANCELLED:
    "bg-rose-50 text-rose-600 border-rose-100",
};

// ============================================
// RAZORPAY SCRIPT
// ============================================

let razorpayScriptPromise = null;

const loadRazorpayScript = () => {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");

    script.src =
      "https://checkout.razorpay.com/v1/checkout.js";

    script.async = true;

    script.onload = () => {
      const loaded = Boolean(window.Razorpay);

      if (!loaded) {
        razorpayScriptPromise = null;
        script.remove();
      }

      resolve(loaded);
    };

    script.onerror = () => {
      script.remove();
      razorpayScriptPromise = null;
      resolve(false);
    };

    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
};

// ============================================
// QUERY ERROR TOAST
// ============================================

function useQueryErrorToast(error, id) {
  useEffect(() => {
    if (error) {
      toast.error(getErrorMessage(error), { id });
    }
  }, [error, id]);
}

// ============================================
// STATUS BADGE
// ============================================

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
        STATUS_STYLES[status] ||
        STATUS_STYLES.EXPIRED
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {status}
    </span>
  );
}

// ============================================
// LOADING STATE
// ============================================

function LoadingState({
  message = "Loading subscription...",
}) {
  return (
    <div className="flex min-h-50 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-white">
      <Loader2
        size={30}
        className="animate-spin text-indigo-600"
      />

      <p className="text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}

// ============================================
// ERROR STATE
// ============================================

function ErrorState({ error, onRetry }) {
  return (
    <div className="flex min-h-50 flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-5 text-center">
      <AlertCircle
        size={32}
        className="text-rose-500"
      />

      <h3 className="mt-3 font-bold text-slate-900">
        Unable to load data
      </h3>

      <p className="mt-2 wrap-break-word text-sm text-slate-500">
        {getErrorMessage(error)}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-600"
      >
        <RefreshCw size={16} />
        Try Again
      </button>
    </div>
  );
}

// ============================================
// COUPON PRICE SUMMARY
// ============================================

function CouponPriceSummary({
  couponCode,
  originalAmount,
  discountAmount,
  finalAmount,
  pending = false,
}) {
  if (!couponCode) return null;

  return (
    <div className="mt-4 min-w-0 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 sm:p-4">

      <div className="flex items-center gap-2">

        <TicketPercent
          size={19}
          className="shrink-0 text-emerald-600"
        />

        <div className="min-w-0">

          <p className="break-all text-sm font-bold text-emerald-700">
            {couponCode}
          </p>

          <p className="mt-0.5 text-[11px] text-emerald-600">
            {pending
              ? "Coupon reserved for pending payment"
              : "Coupon discount"}
          </p>

        </div>

      </div>

      <div className="space-y-2">

        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-600">
          <span>Original Price</span>

          <span className="line-through">
            {formatPrice(originalAmount)}
          </span>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-emerald-700">
          <span>Coupon Discount</span>

          <span>
            -{formatPrice(discountAmount)}
          </span>
        </div>

        <div className="border-t border-dashed border-emerald-200" />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-800">
            Final Amount
          </span>

          <span className="text-lg font-extrabold text-emerald-700">
            {formatPrice(finalAmount)}
          </span>
        </div>

      </div>

    </div>
  );
}

// ============================================
// COUPON INPUT COMPONENT
// ============================================

function CouponSection({
  plan,
  appliedCoupon,
  onApply,
  onRemove,
  onValidationChange,
  disabled,
}) {
  const [couponCode, setCouponCode] = useState("");

  const [couponError, setCouponError] = useState("");

  const [offersOpen, setOffersOpen] = useState(false);

  const applyingRef = useRef(false);

  const validateMutation = useValidateCoupon();

  const availableCouponsQuery =
    useAvailableCoupons(plan.id, {
      enabled: offersOpen,
    });

  const handleCopyCode = async (code) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const textarea =
          document.createElement("textarea");

        textarea.value = code;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";

        document.body.appendChild(textarea);
        textarea.select();

        const copied =
          document.execCommand("copy");

        textarea.remove();

        if (!copied) {
          throw new Error("Copy command failed");
        }
      }

      toast.success(`${code} copied`);
    } catch {
      toast.error("Unable to copy coupon code");
    }
  };

  const handleApplyCoupon = async (codeOverride) => {
    if (disabled || applyingRef.current) {
      return;
    }

    const code = String(
      codeOverride ?? couponCode
    )
      .trim()
      .toUpperCase();

    setCouponError("");

    if (!code) {
      toast.error("Please enter a coupon code");
      return;
    }

    if (!/^[A-Z0-9_-]{3,50}$/.test(code)) {
      const message = "Please enter a valid coupon code";

      setCouponError(message);
      toast.error(message);

      return;
    }

    applyingRef.current = true;

    onValidationChange(true);

    try {
      const response =
        await validateMutation.mutateAsync({
          planId: plan.id,
          couponCode: code,
        });

      const data = response?.data;

      if (
        data?.valid !== true ||
        !data?.coupon?.code ||
        !data?.pricing ||
        data?.plan?.id !== plan.id
      ) {
        throw new Error(
          response?.message ||
          "Unable to validate coupon"
        );
      }

      const originalAmount = Number(
        data.pricing.originalAmount
      );

      const discountAmount = Number(
        data.pricing.discountAmount
      );

      const finalAmount = Number(
        data.pricing.finalAmount
      );

      if (
        !Number.isFinite(originalAmount) ||
        !Number.isFinite(discountAmount) ||
        !Number.isFinite(finalAmount) ||
        originalAmount <= 0 ||
        discountAmount <= 0 ||
        finalAmount <= 0
      ) {
        throw new Error(
          "Invalid coupon pricing received"
        );
      }

      onApply(data);

      setCouponCode(data.coupon.code);

      setOffersOpen(false);

      toast.success(
        `Coupon applied! You saved ${formatPrice(
          discountAmount
        )}`
      );
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Unable to apply coupon"
      );

      setCouponError(message);

      toast.error(message);
    } finally {
      applyingRef.current = false;

      onValidationChange(false);
    }
  };

  const handleRemoveCoupon = () => {
    if (disabled || applyingRef.current) return;

    onRemove();

    setCouponCode("");

    setCouponError("");

    validateMutation.reset();

    toast.success("Coupon removed successfully");
  };

  const busy =
    disabled || validateMutation.isPending;

  return (
    <div className="mt-5 min-w-0 space-y-3 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-3 sm:p-4">

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div className="flex items-center gap-2">
          <TicketPercent
            size={19}
            className="shrink-0 text-indigo-600"
          />

          <h4 className="text-sm font-bold text-slate-800">
            Have a Coupon Code?
          </h4>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={offersOpen}
            onClick={() =>
              setOffersOpen((previous) => !previous)
            }
            className="rounded-lg px-2 py-1 text-xs font-bold text-indigo-600 transition hover:bg-indigo-100"
          >
            View coupons & offers
          </button>

          {offersOpen && (
            <div
              className="fixed inset-0 z-60 flex items-end justify-center bg-slate-950/40 p-0 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:z-20 sm:mt-2 sm:block sm:bg-transparent sm:p-0"
              onClick={() => setOffersOpen(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Available coupons"
                onClick={(event) =>
                  event.stopPropagation()
                }
                className="w-full max-h-[80vh] overflow-y-auto rounded-t-3xl border border-indigo-100 bg-white p-4 shadow-xl sm:w-70 sm:max-h-96 sm:rounded-2xl sm:p-3"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800">
                    Available coupons
                  </p>

                  <button
                    type="button"
                    aria-label="Close coupons"
                    onClick={() => setOffersOpen(false)}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X size={16} />
                  </button>
                </div>

                {availableCouponsQuery.isLoading ? (
                  <div className="flex items-center justify-center py-5 text-indigo-600">
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                  </div>
                ) : availableCouponsQuery.isError ? (
                  <p className="text-xs text-rose-600">
                    Coupons could not be loaded.
                  </p>
                ) : availableCouponsQuery.data?.data
                    ?.coupons?.length ? (
                  <div className="space-y-2">
                    {availableCouponsQuery.data.data.coupons.map(
                      (coupon) => (
                        <div
                          key={coupon.id}
                          className="overflow-hidden rounded-2xl border border-indigo-100 bg-white"
                        >
                          <div className="flex items-start gap-3 p-3">
                            <div className="flex min-h-16 min-w-16 shrink-0 items-center justify-center rounded-xl bg-indigo-50 px-2 text-center text-sm font-extrabold text-indigo-700">
                              {getCouponDiscountBadge(
                                coupon
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-slate-900">
                                {coupon.title ||
                                  "Subscription offer"}
                              </p>

                              {coupon.description && (
                                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                                  {coupon.description}
                                </p>
                              )}

                              {/* <p className="mt-1 text-[11px] font-bold text-emerald-700">
                                {getCouponDiscountLabel(
                                  coupon
                                )}
                              </p> */}

                              {/* <p className="mt-1 text-[10px] text-slate-400">
                                Subject to eligibility
                              </p> */}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 border-t border-indigo-100 bg-slate-50 p-2.5">
                            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                              <span className="min-w-0 flex-1 break-all text-xs font-extrabold uppercase text-indigo-700">
                                {coupon.code}
                              </span>

                              <button
                                type="button"
                                aria-label={`Copy ${coupon.code}`}
                                onClick={() =>
                                  handleCopyCode(coupon.code)
                                }
                                className="shrink-0 rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
                              >
                                <Copy size={15} />
                              </button>
                            </div>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleApplyCoupon(coupon.code)
                              }
                              className="shrink-0 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {validateMutation.isPending
                                ? "Applying..."
                                : "Apply Coupon"}
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <p className="py-3 text-center text-xs text-slate-500">
                    No coupons available for this plan.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

      </div>

      {!appliedCoupon ? (
        <>
          <div className="flex min-w-0 gap-2">

            <input
              type="text"
              aria-label={`Coupon code for ${plan.name}`}
              value={couponCode}
              maxLength={50}
              disabled={busy}
              autoComplete="off"
              placeholder="Enter coupon code"
              onChange={(event) => {
                setCouponCode(
                  event.target.value
                    .toUpperCase()
                    .replace(/\s/g, "")
                );

                setCouponError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleApplyCoupon();
                }
              }}
              className={`min-w-0 flex-1 rounded-xl border bg-white px-3 py-3 text-xs font-semibold uppercase text-slate-800 outline-none transition disabled:opacity-60 sm:text-sm ${
                couponError
                  ? "border-rose-300 focus:border-rose-500"
                  : "border-slate-200 focus:border-indigo-500"
              }`}
            />

            <button
              type="button"
              disabled={
                busy || !couponCode.trim()
              }
              onClick={() => handleApplyCoupon()}
              className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {validateMutation.isPending ? (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              ) : (
                "Apply"
              )}
            </button>

          </div>

          {couponError ? (
            <div
              role="alert"
              className="flex items-start gap-1.5 text-xs text-rose-600"
            >
              <AlertCircle
                size={14}
                className="mt-0.5 shrink-0"
              />

              <span className="wrap-break-word">
                {couponError}
              </span>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-slate-500">
              Apply a valid coupon to get an additional
              discount on your membership.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">

            <div className="flex min-w-0 items-center gap-2">

              <CheckCircle2
                size={20}
                className="shrink-0 text-emerald-600"
              />

              <div className="min-w-0">

                <p className="break-all text-sm font-bold text-emerald-700">
                  {appliedCoupon.coupon.code}
                </p>

                <p className="mt-0.5 text-[11px] text-emerald-600">
                  Coupon applied successfully
                </p>

              </div>

            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleRemoveCoupon}
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <X size={14} />

              Remove
            </button>

          </div>

          {appliedCoupon.coupon.title && (
            <p className="wrap-break-word text-xs font-medium text-slate-600">
              {appliedCoupon.coupon.title}
            </p>
          )}

          <div className="space-y-3 rounded-xl border border-slate-100 bg-white p-3">

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">

              <span className="text-slate-500">
                Original Price
              </span>

              <span className="font-medium text-slate-700 line-through">
                {formatPrice(
                  appliedCoupon.pricing.originalAmount
                )}
              </span>

            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">

              <span className="text-emerald-600">
                Coupon Discount
              </span>

              <span className="font-bold text-emerald-600">
                -{formatPrice(
                  appliedCoupon.pricing.discountAmount
                )}
              </span>

            </div>

            <div className="border-t border-dashed border-slate-200" />

            <div className="flex flex-wrap items-center justify-between gap-2">

              <span className="text-sm font-bold text-slate-900">
                Total Payable
              </span>

              <span className="text-xl font-extrabold text-indigo-600">
                {formatPrice(
                  appliedCoupon.pricing.finalAmount
                )}
              </span>

            </div>

          </div>

          <div className="rounded-lg bg-emerald-100 px-3 py-2 text-center text-xs font-bold text-emerald-700">

            You save{" "}

            {formatPrice(
              appliedCoupon.pricing.discountAmount
            )}{" "}

            on this subscription!

          </div>

          <p className="text-[11px] text-slate-500">
            Coupon eligibility and final price will be
            confirmed during checkout.
          </p>
        </>
      )}

    </div>
  );
}

// ============================================
// ACTIVE SUBSCRIPTION CARD
// ============================================

function ActiveSubscriptionCard({
  subscription,
  permission,
}) {
  const isUnlimited =
    subscription.isUnlimited === true ||
    subscription.bookingLimit === null;

  const usedBookings =
    subscription.usedBookings ?? 0;

  const bookingLimit =
    subscription.bookingLimit ?? 0;

  const remainingBookings =
    subscription.remainingBookings ??
    Math.max(0, bookingLimit - usedBookings);

  const remainingDays =
    subscription.remainingDays ?? 0;

  const usagePercentage =
    !isUnlimited && bookingLimit > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (usedBookings / bookingLimit) * 100
          )
        )
      : 0;

  const validityPercentage =
    subscription.validityDays > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (remainingDays /
              subscription.validityDays) *
              100
          )
        )
      : 0;

  const canBook =
    permission?.allowed ??
    subscription.canBook ??
    false;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-950 via-indigo-700 to-violet-600 text-white shadow-xl">

      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />

      <div className="relative p-5 sm:p-7 lg:p-8">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2">

            <Crown
              size={23}
              className="text-amber-300"
            />

            <span className="text-xs font-bold uppercase tracking-widest text-indigo-100">
              Your Current Plan
            </span>

          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/15 px-3 py-1.5 text-xs font-bold text-emerald-100">

            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

            Active

          </span>

        </div>

        <div className="mt-6">

          <h2 className="wrap-break-word text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
            {subscription.planName}
          </h2>

          <div className="mt-2 flex flex-wrap items-baseline gap-2">

            {Number(subscription.discountAmount) > 0 && (
              <span className="text-lg text-indigo-200 line-through">
                {formatPrice(subscription.price)}
              </span>
            )}

            <span className="text-2xl font-bold">
              {formatPrice(
                getSubscriptionAmount(subscription)
              )}
            </span>

            <span className="text-sm text-indigo-200">
              / {subscription.validityDays} days
            </span>

          </div>

          {subscription.couponCode && (
            <div className="mt-4 inline-flex max-w-full flex-wrap items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/15 px-3 py-2 text-xs font-bold text-emerald-100">

              <TicketPercent size={17} />

              <span className="break-all">
                {subscription.couponCode}
              </span>

              <span>
                · Saved{" "}
                {formatPrice(
                  subscription.discountAmount
                )}
              </span>

            </div>
          )}

        </div>

        {/* STATISTICS */}

        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">

          {[
            {
              icon: Clock3,
              label: "Remaining Days",
              value: remainingDays,
            },
            {
              icon: CalendarCheck,
              label: "Remaining Bookings",
              value: isUnlimited
                ? "Unlimited"
                : remainingBookings,
            },
            {
              icon: Package,
              label: "Used Bookings",
              value: usedBookings,
            },
            {
              icon: CalendarDays,
              label: "Expires On",
              value: formatDate(
                subscription.expiresAt
              ),
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="min-w-0 rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-sm sm:p-4"
              >
                <Icon
                  size={20}
                  className="text-indigo-200"
                />

                <p className="mt-3 text-xs text-indigo-200">
                  {item.label}
                </p>

                <p className="mt-1 wrap-break-word text-base font-bold sm:text-xl">
                  {item.value}
                </p>

              </div>
            );
          })}

        </div>

        {/* BOOKING USAGE */}

        <div className="mt-7 space-y-5">

          {!isUnlimited ? (
            <div>

              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">

                <span className="font-medium text-indigo-100">
                  Booking Usage
                </span>

                <span className="font-semibold">
                  {usedBookings} of {bookingLimit} used
                </span>

              </div>

              <div
                role="progressbar"
                aria-label="Booking usage"
                aria-valuenow={Math.round(
                  usagePercentage
                )}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2.5 overflow-hidden rounded-full bg-white/15"
              >
                <div
                  style={{
                    width: `${usagePercentage}%`,
                  }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    usagePercentage >= 100
                      ? "bg-rose-400"
                      : "bg-linear-to-r from-indigo-300 to-violet-200"
                  }`}
                />
              </div>

            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">

              <InfinityIcon
                size={24}
                className="shrink-0 text-indigo-200"
              />

              <p className="text-sm font-medium">
                Enjoy unlimited companion bookings
              </p>

            </div>
          )}

          {/* VALIDITY */}

          <div>

            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">

              <span className="font-medium text-indigo-100">
                Subscription Validity
              </span>

              <span className="font-semibold">
                {remainingDays} days remaining
              </span>

            </div>

            {/* <div className="h-2.5 overflow-hidden rounded-full bg-white/15">

              <div
                style={{
                  width: `${validityPercentage}%`,
                }}
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
              />

            </div> */}

          </div>

        </div>

        {/* FEATURES */}

        {getFeatures(subscription.features).length > 0 && (
          <div className="mt-7 border-t border-white/15 pt-5">

            <h3 className="mb-4 text-sm font-bold">
              Your Plan Benefits
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              {getFeatures(subscription.features).map(
                (feature, index) => (
                  <div
                    key={index}
                    className="flex min-w-0 items-start gap-2.5"
                  >

                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-emerald-300"
                    />

                    <span className="wrap-break-word text-sm text-indigo-100">
                      {feature}
                    </span>

                  </div>
                )
              )}

            </div>

          </div>
        )}

        {/* DATES */}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5 text-xs text-indigo-200 sm:text-sm">

          <span>
            Started:{" "}
            {formatDate(subscription.startsAt)}
          </span>

          <span>
            Valid until:{" "}
            {formatDate(subscription.expiresAt)}
          </span>

        </div>

        {/* BOOKING PERMISSION */}

        <div
          className={`mt-5 flex items-start gap-3 rounded-xl border p-3 sm:p-4 ${
            canBook
              ? "border-emerald-300/20 bg-emerald-400/10"
              : "border-amber-300/20 bg-amber-400/10"
          }`}
        >

          {canBook ? (
            <CheckCircle2
              size={20}
              className="shrink-0 text-emerald-300"
            />
          ) : (
            <AlertCircle
              size={20}
              className="shrink-0 text-amber-300"
            />
          )}

          <p className="text-sm font-medium">

            {canBook
              ? "You are eligible to create companion bookings."
              : permission?.reason ||
                "Booking is currently unavailable under your subscription."}

          </p>

        </div>

      </div>

    </div>
  );
}

// ============================================
// NO ACTIVE SUBSCRIPTION
// ============================================

function NoSubscriptionCard({
  onExplorePlans,
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-linear-to-br from-white to-indigo-50 p-6 text-center shadow-sm sm:p-10">

      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-600">
        <Crown size={38} />
      </div>

      <h2 className="mt-5 text-xl font-extrabold text-slate-900 sm:text-2xl">
        No Active Subscription
      </h2>

      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-500 sm:text-base">
        Unlock companion bookings by choosing a
        membership plan that suits your needs.
      </p>

      <button
        type="button"
        onClick={onExplorePlans}
        className="mx-auto mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 sm:w-fit"
      >
        Explore Plans

        <ArrowRight size={18} />
      </button>

    </div>
  );
}

// ============================================
// AVAILABLE PLAN CARD
// ============================================

function AvailablePlanCard({
  plan,
  activeSubscription,
  pendingSubscription,
  onPurchase,
  purchasingPlanId,
  paymentBusy,
  purchaseReady,
  appliedCoupon,
  onApplyCoupon,
  onRemoveCoupon,
  onCouponValidationChange,
  couponValidationBusy,
}) {
  const isCurrentPlan =
    activeSubscription?.planId === plan.id;

  const hasActiveSubscription =
    Boolean(activeSubscription);

  const hasPendingSubscription =
    Boolean(pendingSubscription);

  const isPendingPlan =
    pendingSubscription?.planId === plan.id;

  const isPurchasing =
    purchasingPlanId === plan.id;

  const isUnlimited =
    plan.bookingLimit === null;

  const features = getFeatures(plan.features);

  const originalAmount = isPendingPlan
    ? pendingSubscription.price
    : appliedCoupon?.pricing?.originalAmount ??
      plan.price;

  const discountAmount = isPendingPlan
    ? Number(
        pendingSubscription.discountAmount || 0
      )
    : Number(
        appliedCoupon?.pricing?.discountAmount || 0
      );

  const payableAmount = isPendingPlan
    ? getSubscriptionAmount(pendingSubscription)
    : appliedCoupon?.pricing?.finalAmount ??
      plan.price;

  const disabled =
    hasActiveSubscription ||
    paymentBusy ||
    couponValidationBusy ||
    !purchaseReady ||
    (
      hasPendingSubscription &&
      !isPendingPlan
    );

  const buttonLabel = isPurchasing
    ? "Processing..."
    : isCurrentPlan
      ? "Current Plan"
      : hasActiveSubscription
        ? "Subscription Already Active"
        : isPendingPlan
          ? "Continue Payment"
          : hasPendingSubscription
            ? "Payment Pending"
            : !purchaseReady
              ? "Checking Subscription..."
              : couponValidationBusy
                ? "Checking Coupon..."
                : "Buy Now";

  return (
    <div
      className={`relative flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition duration-300 hover:shadow-xl ${
        plan.isPopular
          ? "border-indigo-400"
          : "border-slate-200"
      }`}
    >

      {/* POPULAR BANNER */}

      {plan.isPopular ? (
        <div className="flex items-center justify-center gap-2 bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white">

          <Sparkles size={15} />

          Most Popular

        </div>
      ) : (
        <div className="h-2 bg-slate-100" />
      )}

      <div className="flex flex-1 flex-col p-5 sm:p-6">

        {/* ICON AND STATUS */}

        <div className="flex flex-wrap items-start justify-between gap-2">

          <div
            className={`rounded-2xl p-3.5 ${
              plan.isPopular
                ? "bg-indigo-50 text-indigo-600"
                : "bg-slate-100 text-slate-600"
            }`}
          >

            {plan.isPopular ? (
              <Crown size={27} />
            ) : (
              <Ticket size={27} />
            )}

          </div>

          {isCurrentPlan && (
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-600">
              Current Plan
            </span>
          )}

          {isPendingPlan && !isCurrentPlan && (
            <StatusBadge status="PENDING" />
          )}

        </div>

        {/* PLAN NAME */}

        <h3 className="mt-5 wrap-break-word text-xl font-extrabold text-slate-900 sm:text-2xl">
          {plan.name}
        </h3>

        <p className="mt-2 min-h-10 wrap-break-word text-sm leading-relaxed text-slate-500">
          {plan.description ||
            "Unlock membership benefits and companion bookings."}
        </p>

        {/* PRICE */}

        <div className="mt-6">

          {discountAmount > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-2">

              <span className="text-base font-medium text-slate-400 line-through">
                {formatPrice(originalAmount)}
              </span>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                Save {formatPrice(discountAmount)}
              </span>

            </div>
          )}

          <div className="flex flex-wrap items-baseline gap-1.5">

            <span
              className={`break-all text-3xl font-extrabold tracking-tight sm:text-4xl ${
                discountAmount > 0
                  ? "text-emerald-600"
                  : "text-slate-900"
              }`}
            >
              {formatPrice(payableAmount)}
            </span>

            <span className="text-sm text-slate-400">
              /{" "}
              {isPendingPlan
                ? pendingSubscription.validityDays
                : plan.validityDays}{" "}
              days
            </span>

          </div>

        </div>

        {/* VALIDITY AND BOOKING LIMIT */}

        <div className="mt-5 grid grid-cols-2 gap-3">

          <div className="rounded-xl bg-slate-50 p-3">

            <CalendarDays
              size={19}
              className="text-indigo-500"
            />

            <p className="mt-2 text-xs text-slate-500">
              Validity
            </p>

            <p className="mt-1 text-sm font-bold text-slate-900">
              {plan.validityDays} Days
            </p>

          </div>

          <div className="rounded-xl bg-slate-50 p-3">

            {isUnlimited ? (
              <InfinityIcon
                size={20}
                className="text-indigo-500"
              />
            ) : (
              <CalendarCheck
                size={19}
                className="text-indigo-500"
              />
            )}

            <p className="mt-2 text-xs text-slate-500">
              Bookings
            </p>

            <p className="mt-1 wrap-break-word text-sm font-bold text-slate-900">
              {isUnlimited
                ? "Unlimited"
                : plan.bookingLimit}
            </p>

          </div>

        </div>

        {/* FEATURES */}

        <div className="mt-6 flex-1 border-t border-slate-100 pt-5">

          <h4 className="mb-4 text-sm font-bold text-slate-900">
            What's Included
          </h4>

          <div className="space-y-3.5">

            <div className="flex items-start gap-3">

              <div className="mt-0.5 shrink-0 rounded-full bg-emerald-50 p-1">

                <Check
                  size={13}
                  className="text-emerald-600"
                />

              </div>

              <span className="text-sm text-slate-600">
                {isUnlimited
                  ? "Unlimited companion bookings"
                  : `${plan.bookingLimit} companion bookings`}
              </span>

            </div>

            {features.map((feature, index) => (
              <div
                key={index}
                className="flex items-start gap-3"
              >

                <div className="mt-0.5 shrink-0 rounded-full bg-emerald-50 p-1">

                  <Check
                    size={13}
                    className="text-emerald-600"
                  />

                </div>

                <span className="min-w-0 wrap-break-word text-sm leading-relaxed text-slate-600">
                  {feature}
                </span>

              </div>
            ))}

          </div>

        </div>

        {/* COUPON INPUT */}

        {!hasActiveSubscription &&
          !hasPendingSubscription &&
          purchaseReady && (
            <CouponSection
              plan={plan}
              appliedCoupon={appliedCoupon}
              onApply={(data) =>
                onApplyCoupon(plan.id, data)
              }
              onRemove={() =>
                onRemoveCoupon(plan.id)
              }
              onValidationChange={(value) =>
                onCouponValidationChange(
                  plan.id,
                  value
                )
              }
              disabled={paymentBusy}
            />
          )}

        {/* PENDING COUPON */}

        {isPendingPlan &&
          pendingSubscription.couponCode && (
            <CouponPriceSummary
              couponCode={
                pendingSubscription.couponCode
              }
              originalAmount={
                pendingSubscription.price
              }
              discountAmount={
                pendingSubscription.discountAmount
              }
              finalAmount={
                getSubscriptionAmount(
                  pendingSubscription
                )
              }
              pending
            />
          )}

        {/* BUY BUTTON */}

        <button
          type="button"
          disabled={disabled}
          onClick={() => onPurchase(plan)}
          className={`mt-7 flex w-full flex-wrap items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold transition disabled:cursor-not-allowed ${
            isCurrentPlan
              ? "bg-emerald-50 text-emerald-700"
              : disabled
                ? "bg-slate-100 text-slate-400"
                : plan.isPopular
                  ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-200 hover:opacity-90"
                  : "bg-slate-900 text-white hover:bg-slate-800"
          }`}
        >

          {isPurchasing ? (
            <Loader2
              size={18}
              className="animate-spin"
            />
          ) : isCurrentPlan ? (
            <CheckCircle2 size={18} />
          ) : hasActiveSubscription ? (
            <LockKeyhole size={16} />
          ) : (
            <CreditCard size={18} />
          )}

          {buttonLabel}

          {!disabled && (
            <span>
              · {formatPrice(payableAmount)}
            </span>
          )}

        </button>

        {!hasActiveSubscription && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">

            <ShieldCheck size={14} />

            Secure payment via Razorpay

          </p>
        )}

      </div>

    </div>
  );
}

// ============================================
// PENDING SUBSCRIPTION CARD
// ============================================

function PendingSubscriptionCard({
  subscription,
  onContinue,
  disabled,
  isProcessing,
}) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex min-w-0 items-start gap-3">

          <div className="shrink-0 rounded-xl bg-amber-100 p-3 text-amber-600">
            <Clock3 size={23} />
          </div>

          <div className="min-w-0">

            <h3 className="font-bold text-amber-950">
              Pending Subscription Payment
            </h3>

            <p className="mt-1 wrap-break-word text-sm text-amber-800">

              {subscription.planName} —{" "}

              {formatPrice(
                getSubscriptionAmount(subscription)
              )}

            </p>

            <p className="mt-2 text-xs leading-relaxed text-amber-700">
              Complete your pending payment to activate
              your subscription. If you have already
              paid, check the payment status before
              trying again.
            </p>

          </div>

        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onContinue}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
        >

          {isProcessing ? (
            <Loader2
              size={17}
              className="animate-spin"
            />
          ) : (
            <Wallet size={17} />
          )}

          {isProcessing
            ? "Processing..."
            : "Continue Payment"}

        </button>

      </div>

      {subscription.couponCode && (
        <CouponPriceSummary
          couponCode={subscription.couponCode}
          originalAmount={subscription.price}
          discountAmount={subscription.discountAmount}
          finalAmount={
            getSubscriptionAmount(subscription)
          }
          pending
        />
      )}

    </div>
  );
}

// ============================================
// SUBSCRIPTION HISTORY CARD
// ============================================

function SubscriptionHistoryCard({
  subscription,
}) {
  const payments = Array.isArray(
    subscription.payments
  )
    ? subscription.payments
    : [];

  const payment =
    payments.find(
      (item) => item.status === "PAID"
    ) ||
    payments[0] ||
    null;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div className="shrink-0 rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Crown size={22} />
          </div>

          <div className="min-w-0">

            <h3 className="wrap-break-word font-bold text-slate-900">
              {subscription.planName}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {subscription.validityDays} Days Membership
            </p>

          </div>

        </div>

        <StatusBadge status={subscription.status} />

      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">

        <div>

          <p className="text-xs text-slate-400">
            Plan Amount
          </p>

          <p className="mt-1 wrap-break-word font-bold text-slate-900">
            {formatPrice(subscription.price)}
          </p>

        </div>

        <div>

          <p className="text-xs text-slate-400">
            Final Amount
          </p>

          <p className="mt-1 wrap-break-word font-bold text-emerald-600">
            {formatPrice(
              getSubscriptionAmount(subscription)
            )}
          </p>

        </div>

        <div>

          <p className="text-xs text-slate-400">
            Booking Usage
          </p>

          <p className="mt-1 text-sm font-bold text-slate-900">

            {subscription.usedBookings ?? 0}

            {" / "}

            {subscription.bookingLimit === null
              ? "Unlimited"
              : subscription.bookingLimit}

          </p>

        </div>

        <div>

          <p className="text-xs text-slate-400">
            Coupon Savings
          </p>

          <p className="mt-1 text-sm font-bold text-emerald-600">
            {formatPrice(
              subscription.discountAmount || 0
            )}
          </p>

        </div>

        <div>

          <p className="text-xs text-slate-400">
            Start Date
          </p>

          <p className="mt-1 text-sm font-medium text-slate-700">
            {formatDate(subscription.startsAt)}
          </p>

        </div>

        <div>

          <p className="text-xs text-slate-400">
            Expiry Date
          </p>

          <p className="mt-1 text-sm font-medium text-slate-700">
            {formatDate(subscription.expiresAt)}
          </p>

        </div>

      </div>

      {/* COUPON INFORMATION */}

      {subscription.couponCode && (
        <CouponPriceSummary
          couponCode={subscription.couponCode}
          originalAmount={subscription.price}
          discountAmount={subscription.discountAmount}
          finalAmount={
            getSubscriptionAmount(subscription)
          }
          pending={
            subscription.status === "PENDING"
          }
        />
      )}

      {/* PAYMENT INFORMATION */}

      <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">

        <div className="flex items-center justify-between gap-2 text-xs">

          <span className="flex items-center gap-1.5 text-slate-500">

            <Receipt size={14} />

            Payment Status

          </span>

          <span
            className={`font-bold ${
              payment?.status === "PAID"
                ? "text-emerald-600"
                : payment?.status === "FAILED"
                  ? "text-rose-600"
                  : "text-amber-600"
            }`}
          >
            {payment?.status || "—"}
          </span>

        </div>

        {payment?.status === "PAID" && (
          <div className="flex flex-wrap justify-between gap-2 text-xs">

            <span className="text-slate-500">
              Amount Paid
            </span>

            <span className="font-bold text-emerald-600">
              {formatPrice(
                Number(payment.amount) / 100
              )}
            </span>

          </div>
        )}

        {payment?.razorpayPaymentId && (
          <div className="flex flex-wrap justify-between gap-2 text-xs">

            <span className="text-slate-500">
              Payment ID
            </span>

            <span className="break-all font-mono text-slate-600">
              {payment.razorpayPaymentId}
            </span>

          </div>
        )}

        {payment?.paidAt && (
          <div className="flex justify-between gap-2 text-xs">

            <span className="text-slate-500">
              Paid On
            </span>

            <span className="font-medium text-slate-700">
              {formatDate(payment.paidAt)}
            </span>

          </div>
        )}

      </div>

    </div>
  );
}

// ============================================
// MAIN SUBSCRIPTION PAGE
// ============================================

export default function MySubscriptionPage() {

  // ==========================================
  // STATES AND REFS
  // ==========================================

  const plansSectionRef = useRef(null);

  const paymentLockRef = useRef(false);

  const couponValidationRef = useRef(new Set());

  const [validatingCouponIds, setValidatingCouponIds] =
    useState([]);

  const [purchasingPlanId, setPurchasingPlanId] =
    useState(null);

  const [isCheckoutOpen, setIsCheckoutOpen] =
    useState(false);

  const [verificationPayload, setVerificationPayload] =
    useState(null);

  const [historyPage, setHistoryPage] =
    useState(1);

  const [historyStatus, setHistoryStatus] =
    useState("ALL");

  const [appliedCoupons, setAppliedCoupons] =
    useState({});

  // ==========================================
  // GET ACTIVE PLANS
  // ==========================================

  const { user } = useAuth();
  const plansQuery = useActivePlans({ gender: user?.gender });

  // ==========================================
  // GET MY ACTIVE SUBSCRIPTION
  // ==========================================

  const mySubscriptionQuery =
    useMySubscription();

  // ==========================================
  // GET BOOKING PERMISSION
  // ==========================================

  const bookingPermissionQuery =
    useCheckBookingPermission();

  // ==========================================
  // GET SUBSCRIPTION HISTORY
  // ==========================================

  const historyQuery =
    useMySubscriptionHistory({
      page: historyPage,
      limit: 6,
      sortBy: "createdAt",
      sortOrder: "desc",

      ...(historyStatus !== "ALL" && {
        status: historyStatus,
      }),
    });

  // ==========================================
  // GET PENDING SUBSCRIPTION
  // ==========================================

  const pendingSubscriptionQuery =
    useMySubscriptionHistory({
      page: 1,
      limit: 1,
      status: "PENDING",
      sortBy: "createdAt",
      sortOrder: "desc",
    });

  // ==========================================
  // MUTATIONS
  // ==========================================

  const purchaseMutation =
    usePurchaseSubscription();

  const verifyPaymentMutation =
    useVerifySubscriptionPayment();

  // ==========================================
  // QUERY ERROR TOASTS
  // ==========================================

  useQueryErrorToast(
    plansQuery.error,
    "subscription-plans-error"
  );

  useQueryErrorToast(
    mySubscriptionQuery.error,
    "my-subscription-error"
  );

  useQueryErrorToast(
    bookingPermissionQuery.error,
    "booking-permission-error"
  );

  useQueryErrorToast(
    historyQuery.error,
    "subscription-history-error"
  );

  useQueryErrorToast(
    pendingSubscriptionQuery.error,
    "pending-subscription-error"
  );

  // ==========================================
  // RESPONSE DATA
  // ==========================================

  const plans =
    plansQuery.data?.data?.plans ?? [];

  const activeSubscription =
    mySubscriptionQuery.data?.data
      ?.subscription ?? null;

  const hasActiveSubscription =
    mySubscriptionQuery.data?.data
      ?.hasActiveSubscription === true;

  const bookingPermission =
    bookingPermissionQuery.data?.data;

  const subscriptions =
    historyQuery.data?.data
      ?.subscriptions ?? [];

  const pagination =
    historyQuery.data?.data?.pagination;

  const pendingSubscription =
    pendingSubscriptionQuery.data?.data
      ?.subscriptions?.[0] ?? null;

  const totalPages =
    pagination?.totalPages ?? 0;

  // ==========================================
  // DERIVED STATES
  // ==========================================

  const couponValidationBusy =
    validatingCouponIds.length > 0;

  const paymentBusy =
    Boolean(purchasingPlanId) ||
    purchaseMutation.isPending ||
    verifyPaymentMutation.isPending ||
    isCheckoutOpen;

  const purchaseReady =
    mySubscriptionQuery.isSuccess &&
    pendingSubscriptionQuery.isSuccess &&
    !mySubscriptionQuery.isError &&
    !pendingSubscriptionQuery.isError &&
    !verificationPayload;

  const isRefreshing =
    plansQuery.isFetching ||
    mySubscriptionQuery.isFetching ||
    bookingPermissionQuery.isFetching ||
    historyQuery.isFetching ||
    pendingSubscriptionQuery.isFetching;

  // ==========================================
  // CORRECT HISTORY PAGE
  // ==========================================

  useEffect(() => {
    if (
      pagination &&
      historyPage > Math.max(1, totalPages)
    ) {
      setHistoryPage(
        Math.max(1, totalPages)
      );
    }
  }, [
    pagination,
    historyPage,
    totalPages,
  ]);

  // ==========================================
  // CLEAR COUPON PREVIEWS AFTER ORDER CREATION
  // ==========================================

  useEffect(() => {
    if (
      hasActiveSubscription ||
      pendingSubscription?.id
    ) {
      setAppliedCoupons({});
    }
  }, [
    hasActiveSubscription,
    pendingSubscription?.id,
  ]);

  // ==========================================
  // APPLY COUPON
  // ==========================================

  const handleApplyCoupon = (
    planId,
    couponData
  ) => {
    if (
      paymentLockRef.current ||
      hasActiveSubscription ||
      pendingSubscription
    ) {
      return;
    }

    setAppliedCoupons((previous) => ({
      ...previous,
      [planId]: couponData,
    }));
  };

  // ==========================================
  // REMOVE COUPON
  // ==========================================

  const handleRemoveCoupon = (planId) => {
    if (paymentLockRef.current) return;

    setAppliedCoupons((previous) => {
      const updated = { ...previous };

      delete updated[planId];

      return updated;
    });
  };

  // ==========================================
  // COUPON VALIDATION LOCK
  // ==========================================

  const handleCouponValidationChange = (
    planId,
    isValidating
  ) => {
    if (isValidating) {
      couponValidationRef.current.add(planId);
    } else {
      couponValidationRef.current.delete(planId);
    }

    setValidatingCouponIds(
      Array.from(couponValidationRef.current)
    );
  };

  // ==========================================
  // SCROLL TO PLANS
  // ==========================================

  const scrollToPlans = () => {
    plansSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // ==========================================
  // RESET PAYMENT STATE
  // ==========================================

  const resetPaymentState = () => {
    paymentLockRef.current = false;

    setPurchasingPlanId(null);

    setIsCheckoutOpen(false);
  };

  // ==========================================
  // REFRESH SUBSCRIPTION DATA
  // ==========================================

  const refreshSubscriptionData = async () => {
    await Promise.all([
      plansQuery.refetch({
        throwOnError: true,
      }),

      mySubscriptionQuery.refetch({
        throwOnError: true,
      }),

      bookingPermissionQuery.refetch({
        throwOnError: true,
      }),

      historyQuery.refetch({
        throwOnError: true,
      }),

      pendingSubscriptionQuery.refetch({
        throwOnError: true,
      }),
    ]);
  };

  // ==========================================
  // MANUAL REFRESH
  // ==========================================

  const handleRefresh = async () => {
    const toastId = toast.loading(
      "Refreshing subscription..."
    );

    try {
      await refreshSubscriptionData();

      toast.success(
        "Subscription data refreshed",
        { id: toastId }
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error),
        { id: toastId }
      );
    }
  };

  // ==========================================
  // VERIFY PAYMENT
  // ==========================================

  const verifyPayment = async (payload) => {
    const toastId = toast.loading(
      "Verifying your payment..."
    );

    try {
      const response =
        await verifyPaymentMutation.mutateAsync(
          payload
        );

      if (response?.success !== true) {
        throw new Error(
          response?.message ||
          "Payment verification failed"
        );
      }

      setVerificationPayload(null);

      setAppliedCoupons({});

      toast.success(
        response.message ||
          "Subscription activated successfully",
        { id: toastId }
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      void refreshSubscriptionData().catch(
        () => {
          toast.error(
            "Payment verified. Please refresh to view updated subscription."
          );
        }
      );

      return true;

    } catch (error) {

      // Keep verification details for retry.
      // Do not create another payment order.

      setVerificationPayload(payload);

      toast.error(
        getErrorMessage(
          error,
          "Payment verification failed"
        ),
        { id: toastId }
      );

      return false;

    } finally {
      resetPaymentState();
    }
  };

  // ==========================================
  // RETRY PAYMENT VERIFICATION
  // ==========================================

  const handleRetryVerification = async () => {
    if (
      !verificationPayload ||
      paymentLockRef.current
    ) {
      return;
    }

    paymentLockRef.current = true;

    await verifyPayment(
      verificationPayload
    );
  };

  // ==========================================
  // PURCHASE SUBSCRIPTION WITH COUPON
  // ==========================================

  const handlePurchasePlan = async (plan) => {
    if (
      paymentLockRef.current ||
      paymentBusy
    ) {
      return;
    }

    if (
      couponValidationRef.current.size > 0
    ) {
      toast.error(
        "Please wait until coupon validation is complete"
      );

      return;
    }

    if (!purchaseReady) {
      toast.error(
        "Please wait until your subscription status is checked."
      );

      return;
    }

    if (!plan?.id) {
      toast.error(
        "Invalid subscription plan"
      );

      return;
    }

    if (hasActiveSubscription) {
      toast.error(
        "You already have an active subscription"
      );

      return;
    }

    if (
      pendingSubscription &&
      pendingSubscription.planId !== plan.id
    ) {
      toast.error(
        "Please complete your pending subscription payment first"
      );

      return;
    }

    paymentLockRef.current = true;

    setPurchasingPlanId(plan.id);

    let checkoutOpened = false;

    const selectedCoupon =
      appliedCoupons[plan.id];

    try {

      // ======================================
      // LOAD RAZORPAY SCRIPT
      // ======================================

      const isRazorpayLoaded =
        await loadRazorpayScript();

      if (!isRazorpayLoaded) {
        throw new Error(
          "Unable to load Razorpay. Please check your internet connection."
        );
      }

      // ======================================
      // PURCHASE PAYLOAD
      // ======================================

      const purchasePayload = {
        planId: plan.id,
      };

      // A new subscription can include a coupon.
      // Existing pending orders use saved pricing.

      if (
        !pendingSubscription &&
        selectedCoupon?.coupon?.code
      ) {
        purchasePayload.couponCode =
          selectedCoupon.coupon.code;
      }

      // ======================================
      // CREATE PAYMENT ORDER
      // ======================================

      const response =
        await purchaseMutation.mutateAsync(
          purchasePayload
        );

      if (response?.success !== true) {
        throw new Error(
          response?.message ||
          "Unable to create payment order"
        );
      }

      const payment =
        response?.data?.payment;

      const subscription =
        response?.data?.subscription;

      const pricing =
        response?.data?.pricing;

      const coupon =
        response?.data?.coupon;

      const subscriptionId =
        payment?.subscriptionId ||
        subscription?.id;

      if (
        !payment?.keyId ||
        !payment?.razorpayOrderId ||
        !Number.isInteger(payment.amount) ||
        payment.amount <= 0 ||
        payment.currency !== "INR" ||
        !subscriptionId
      ) {
        throw new Error(
          "Invalid payment order received from server"
        );
      }

      // ======================================
      // CHECK BACKEND PAYMENT AMOUNT
      // ======================================

      const finalAmount = Number(
        pricing?.finalAmount ??
        subscription?.finalAmount ??
        subscription?.price
      );

      if (
        !Number.isFinite(finalAmount) ||
        Math.round(finalAmount * 100) !==
          payment.amount
      ) {
        throw new Error(
          "Payment amount mismatch. Please contact support."
        );
      }

      // Never silently open checkout if the
      // requested coupon was not applied.

      if (
        purchasePayload.couponCode &&
        subscription?.couponCode !==
          purchasePayload.couponCode
      ) {
        throw new Error(
          "Coupon could not be applied to this order. Please check your pending payment."
        );
      }

      // ======================================
      // CONFIRM CHANGED CHECKOUT PRICE
      // ======================================

      const expectedAmount =
        pendingSubscription
          ? Number(
              getSubscriptionAmount(
                pendingSubscription
              )
            )
          : Number(
              selectedCoupon?.pricing?.finalAmount ??
              plan.price
            );

      if (
        Number.isFinite(expectedAmount) &&
        Math.round(expectedAmount * 100) !==
          payment.amount
      ) {
        const confirmed = window.confirm(
          `Your checkout amount has changed from ${formatPrice(
            expectedAmount
          )} to ${formatPrice(
            finalAmount
          )}. Continue with the updated amount?`
        );

        if (!confirmed) {
          toast(
            "Payment order saved. Review your pending payment."
          );

          await Promise.allSettled([
            pendingSubscriptionQuery.refetch(),
            historyQuery.refetch(),
          ]);

          return;
        }
      }

      setAppliedCoupons({});

      if (coupon?.code) {
        toast.success(
          `${coupon.code} applied. Pay ${formatPrice(
            finalAmount
          )}`,
          {
            id: "coupon-checkout-success",
          }
        );
      }

      // ======================================
      // RAZORPAY CHECKOUT OPTIONS
      // ======================================

      let paymentSucceeded = false;

      const options = {
        key: payment.keyId,

        // Backend amount is already in paise.

        amount: payment.amount,

        currency: payment.currency,

        order_id:
          payment.razorpayOrderId,

        name: "Buddy",

        description: coupon?.code
          ? `${plan.name} Subscription · ${coupon.code}`
          : payment.description ||
            `${plan.name} Subscription`,

        prefill: {
          name:
            payment.prefill?.name || "",

          email:
            payment.prefill?.email || "",

          contact:
            payment.prefill?.contact || "",
        },

        theme: {
          color: "#4f46e5",
        },

        // ====================================
        // PAYMENT SUCCESS HANDLER
        // ====================================

        handler: async (
          razorpayResponse
        ) => {
          if (paymentSucceeded) {
            return;
          }

          paymentSucceeded = true;

          setIsCheckoutOpen(false);

          const payload = {
            subscriptionId,

            razorpayOrderId:
              razorpayResponse
                .razorpay_order_id,

            razorpayPaymentId:
              razorpayResponse
                .razorpay_payment_id,

            razorpaySignature:
              razorpayResponse
                .razorpay_signature,
          };

          setVerificationPayload(payload);

          await verifyPayment(payload);
        },

        // ====================================
        // CHECKOUT CLOSE HANDLER
        // ====================================

        modal: {
          confirm_close: true,

          ondismiss: async () => {
            if (paymentSucceeded) {
              return;
            }

            setIsCheckoutOpen(false);

            toast(
              "Payment window closed. You can continue your pending payment.",
              {
                icon: "ℹ️",
              }
            );

            try {
              await Promise.allSettled([
                pendingSubscriptionQuery.refetch(),
                historyQuery.refetch(),
              ]);
            } finally {
              resetPaymentState();
            }
          },
        },

        retry: {
          enabled: true,
        },
      };

      // ======================================
      // CREATE RAZORPAY INSTANCE
      // ======================================

      const razorpay =
        new window.Razorpay(options);

      // ======================================
      // PAYMENT FAILED EVENT
      // ======================================

      razorpay.on(
        "payment.failed",
        (paymentResponse) => {
          const message =
            paymentResponse?.error
              ?.description ||
            "Payment failed. Please try again.";

          toast.error(message, {
            id: "razorpay-payment-failed",
          });

          // Keep payment lock while checkout
          // is still open.
        }
      );

      // ======================================
      // OPEN CHECKOUT
      // ======================================

      setIsCheckoutOpen(true);

      razorpay.open();

      checkoutOpened = true;

    } catch (error) {

      toast.error(
        getErrorMessage(
          error,
          "Unable to purchase subscription"
        )
      );

      await Promise.allSettled([
        pendingSubscriptionQuery.refetch(),
        historyQuery.refetch(),
      ]);

    } finally {
      if (!checkoutOpened) {
        resetPaymentState();
      }
    }
  };

  // ==========================================
  // CONTINUE PENDING PAYMENT
  // ==========================================

  const handleContinuePayment = async () => {
    if (!pendingSubscription) {
      return;
    }

    await handlePurchasePlan({
      id: pendingSubscription.planId,
      name: pendingSubscription.planName,
      price: pendingSubscription.price,
    });
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f8fafc] px-3 pb-28 pt-4 text-slate-900 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">

      <div className="mx-auto max-w-7xl space-y-7 sm:space-y-9">

        {/* ==================================
            PAGE HEADER
        ================================== */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3 sm:gap-4">

            <div className="shrink-0 rounded-2xl bg-indigo-100 p-3.5 text-indigo-600">

              <Crown
                size={28}
                strokeWidth={2}
              />

            </div>

            <div>

              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                My Subscription
              </h1>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Manage your membership and benefits
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={
              isRefreshing ||
              paymentBusy ||
              couponValidationBusy
            }
            onClick={handleRefresh}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >

            <RefreshCw
              size={17}
              className={
                isRefreshing
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh

          </button>

        </div>

        {/* ==================================
            PAYMENT VERIFICATION RETRY
        ================================== */}

        {verificationPayload && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">

            <div className="flex items-start gap-3">

              <AlertCircle
                size={23}
                className="shrink-0 text-amber-600"
              />

              <div className="min-w-0 flex-1">

                <h3 className="font-bold text-amber-950">
                  Payment Verification Pending
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-amber-800">
                  Your payment response has been
                  received, but verification is not
                  complete. Please retry verification
                  instead of paying again.
                </p>

                <button
                  type="button"
                  disabled={
                    verifyPaymentMutation.isPending
                  }
                  onClick={
                    handleRetryVerification
                  }
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                >

                  {verifyPaymentMutation.isPending ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <RefreshCw size={17} />
                  )}

                  Retry Verification

                </button>

              </div>

            </div>

          </div>
        )}

        {/* ==================================
            CURRENT MEMBERSHIP
        ================================== */}

        <section className="space-y-4">

          <div className="flex items-center gap-2">

            <ShieldCheck
              size={20}
              className="text-indigo-600"
            />

            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Current Membership
            </h2>

          </div>

          {mySubscriptionQuery.isLoading ? (
            <LoadingState />
          ) : mySubscriptionQuery.isError ? (
            <ErrorState
              error={
                mySubscriptionQuery.error
              }
              onRetry={() =>
                mySubscriptionQuery.refetch()
              }
            />
          ) : hasActiveSubscription &&
            activeSubscription ? (
            <ActiveSubscriptionCard
              subscription={activeSubscription}
              permission={bookingPermission}
            />
          ) : (
            <NoSubscriptionCard
              onExplorePlans={scrollToPlans}
            />
          )}

        </section>

        {/* ==================================
            PENDING SUBSCRIPTION
        ================================== */}

        {!hasActiveSubscription &&
          pendingSubscription &&
          !verificationPayload && (
            <PendingSubscriptionCard
              subscription={
                pendingSubscription
              }
              onContinue={
                handleContinuePayment
              }
              disabled={
                paymentBusy ||
                couponValidationBusy ||
                !purchaseReady
              }
              isProcessing={
                purchasingPlanId ===
                pendingSubscription.planId
              }
            />
          )}

        {/* ==================================
            AVAILABLE PLANS
        ================================== */}

        <section
          ref={plansSectionRef}
          className="scroll-mt-24 space-y-5"
        >

          {/* SECTION HEADER */}

          <div className="text-center sm:text-left">

            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600">

              <Sparkles size={14} />

              Membership Plans

            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Choose Your Perfect Plan
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Explore our available membership plans
              and unlock companion bookings.
            </p>

          </div>

          {/* COUPON NOTICE */}

          {!hasActiveSubscription &&
            !pendingSubscription &&
            purchaseReady && (
              <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 to-violet-50 p-4 sm:items-center">

                <div className="shrink-0 rounded-xl bg-white p-3 text-indigo-600 shadow-sm">

                  <TicketPercent size={23} />

                </div>

                <div className="min-w-0">

                  <h3 className="text-sm font-bold text-indigo-950">
                    Save More With Coupons
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-indigo-700 sm:text-sm">
                    Have a promo code? Apply it to your
                    preferred membership plan before
                    making payment.
                  </p>

                </div>

              </div>
            )}

          {/* ACTIVE SUBSCRIPTION NOTICE */}

          {hasActiveSubscription && (
            <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4">

              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-indigo-600"
              />

              <div>

                <p className="text-sm font-bold text-indigo-950">
                  You already have an active membership
                </p>

                <p className="mt-1 text-xs leading-relaxed text-indigo-700 sm:text-sm">
                  You can explore other plans now.
                  A new subscription can be purchased
                  after your current membership expires
                  or is cancelled.
                </p>

              </div>

            </div>
          )}

          {/* PENDING QUERY ERROR */}

          {pendingSubscriptionQuery.isError && (
            <ErrorState
              error={
                pendingSubscriptionQuery.error
              }
              onRetry={() =>
                pendingSubscriptionQuery.refetch()
              }
            />
          )}

          {/* PLANS DATA */}

          {plansQuery.isLoading ? (
            <LoadingState
              message="Loading available plans..."
            />
          ) : plansQuery.isError ? (
            <ErrorState
              error={plansQuery.error}
              onRetry={() =>
                plansQuery.refetch()
              }
            />
          ) : plans.length === 0 ? (
            <div className="flex min-h-57.5 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">

              <Package
                size={38}
                className="text-slate-300"
              />

              <h3 className="mt-4 font-bold text-slate-900">
                No Plans Available
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Please check again later.
              </p>

            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">

              {plans.map((plan) => (
                <AvailablePlanCard
                  key={plan.id}
                  plan={plan}
                  activeSubscription={
                    activeSubscription
                  }
                  pendingSubscription={
                    pendingSubscription
                  }
                  onPurchase={
                    handlePurchasePlan
                  }
                  purchasingPlanId={
                    purchasingPlanId
                  }
                  paymentBusy={
                    paymentBusy
                  }
                  purchaseReady={
                    purchaseReady
                  }
                  appliedCoupon={
                    !hasActiveSubscription &&
                    !pendingSubscription
                      ? appliedCoupons[plan.id] || null
                      : null
                  }
                  onApplyCoupon={
                    handleApplyCoupon
                  }
                  onRemoveCoupon={
                    handleRemoveCoupon
                  }
                  onCouponValidationChange={
                    handleCouponValidationChange
                  }
                  couponValidationBusy={
                    couponValidationBusy
                  }
                />
              ))}

            </div>
          )}

        </section>

        {/* ==================================
            PAYMENT INFORMATION
        ================================== */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

          {[
            {
              icon: ShieldCheck,
              title: "Secure Payments",
              description:
                "Payments processed securely through Razorpay.",
            },
            {
              icon: CheckCircle2,
              title: "Verified Activation",
              description:
                "Membership activates after successful payment verification.",
            },
            {
              icon: CreditCard,
              title: "One-Time Payment",
              description:
                "No automatic recurring subscription charges.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4"
              >

                <div className="shrink-0 rounded-xl bg-indigo-50 p-2.5 text-indigo-600">

                  <Icon size={22} />

                </div>

                <div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {item.description}
                  </p>

                </div>

              </div>
            );
          })}

        </div>

        {/* ==================================
            SUBSCRIPTION HISTORY
        ================================== */}

        <section className="space-y-5">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-3">

              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">

                <History size={23} />

              </div>

              <div>

                <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  Subscription History
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  View your previous memberships
                  and payments
                </p>

              </div>

            </div>

            {/* HISTORY FILTER */}

            <select
              aria-label="Filter subscription history"
              value={historyStatus}
              onChange={(event) => {
                setHistoryStatus(
                  event.target.value
                );

                setHistoryPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 outline-none focus:border-indigo-500 sm:w-auto"
            >

              <option value="ALL">
                All Subscriptions
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="PENDING">
                Pending
              </option>

              <option value="EXPIRED">
                Expired
              </option>

              <option value="CANCELLED">
                Cancelled
              </option>

            </select>

          </div>

          {/* HISTORY DATA */}

          {historyQuery.isLoading ? (
            <LoadingState
              message="Loading subscription history..."
            />
          ) : historyQuery.isError ? (
            <ErrorState
              error={historyQuery.error}
              onRetry={() =>
                historyQuery.refetch()
              }
            />
          ) : subscriptions.length === 0 ? (
            <div className="flex min-h-55 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">

              <History
                size={38}
                className="text-slate-300"
              />

              <h3 className="mt-4 font-bold text-slate-900">
                No Subscription History
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Your subscription records will
                appear here.
              </p>

            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

              {subscriptions.map(
                (subscription) => (
                  <SubscriptionHistoryCard
                    key={subscription.id}
                    subscription={subscription}
                  />
                )
              )}

            </div>
          )}

          {/* PAGINATION */}

          {!historyQuery.isLoading &&
            !historyQuery.isError &&
            totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">

                <p className="text-sm text-slate-500">

                  Page{" "}

                  <span className="font-bold text-slate-900">
                    {historyPage}
                  </span>

                  {" "}of {totalPages}

                </p>

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    disabled={
                      historyPage <= 1 ||
                      historyQuery.isFetching
                    }
                    onClick={() =>
                      setHistoryPage(
                        (previous) =>
                          Math.max(
                            1,
                            previous - 1
                          )
                      )
                    }
                    className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    <ChevronLeft size={17} />

                    Previous

                  </button>

                  <span className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-indigo-600 px-2 text-sm font-bold text-white">
                    {historyPage}
                  </span>

                  <button
                    type="button"
                    disabled={
                      historyPage >= totalPages ||
                      historyQuery.isFetching
                    }
                    onClick={() =>
                      setHistoryPage(
                        (previous) =>
                          Math.min(
                            totalPages,
                            previous + 1
                          )
                      )
                    }
                    className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    Next

                    <ChevronRight size={17} />

                  </button>

                </div>

              </div>
            )}

        </section>

        {/* ==================================
            FOOTER NOTE
        ================================== */}

        <div className="flex items-start justify-center gap-2 px-3 py-4 text-center text-xs leading-relaxed text-slate-400">

          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0"
          />

          <p>
            Your membership is activated only
            after successful payment verification.
            Companion booking charges are separate
            from membership charges.
          </p>

        </div>

      </div>

    </div>
  );
}
