"use client";

import React, { useEffect, useState } from "react";

import toast from "react-hot-toast";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  Check,
  Crown,
  Layers3,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  CalendarDays,
  CalendarCheck,
  Loader2,
  AlertTriangle,
  Infinity as InfinityIcon,
  Sparkles,
  Power,
  Package,
  ListChecks,
  Globe,
  ArrowUpDown,
} from "lucide-react";

import {
  useActivePlans,
  usePlanById,
  useAdminPlans,
  useAdminPlanById,
  useCreatePlan,
  useUpdatePlan,
  useUpdatePlanStatus,
  useDeletePlan,
  useSubscriptionSetting,
  useUpdateSubscriptionSetting,
} from "@/hooks/usePlan";

// ============================================
// CONSTANTS
// ============================================

const INITIAL_FORM = {
  name: "",
  description: "",
  price: "",
  validityDays: "",
  bookingLimit: "",
  unlimitedBookings: false,
  features: [""],
  targetGenders: [],
  isActive: true,
  isPopular: false,
  sortOrder: 0,
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

const LABEL_CLASS =
  "mb-2 block text-sm font-semibold text-slate-700";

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

const getFreshForm = () => ({
  ...INITIAL_FORM,
  features: [""],
});

// ============================================
// QUERY ERROR TOAST
// ============================================

function useQueryErrorToast(error, id) {
  useEffect(() => {
    if (error) {
      toast.error(getErrorMessage(error), {
        id,
      });
    }
  }, [error, id]);
}

// ============================================
// MODAL COMPONENT
// ============================================

function Modal({
  title,
  description,
  children,
  onClose,
  busy = false,
  maxWidth = "max-w-2xl",
}) {
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !busy) {
        onClose();
      }
    };

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose, busy]);

  return (
    <div
      className="fixed inset-0 z-100 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${maxWidth}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-sm text-slate-500">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label="Close modal"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2.5 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

// ============================================
// STATS CARD
// ============================================

function StatsCard({
  title,
  value,
  icon: Icon,
  color,
  subtitle,
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {title}
        </p>

        <div
          className={`rounded-xl p-2.5 ${colors[color]}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <h3 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
        {value}
      </h3>

      <p className="mt-1 text-xs text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

// ============================================
// STATUS BADGE
// ============================================

function StatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        isActive
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive
            ? "bg-emerald-500"
            : "bg-slate-400"
        }`}
      />

      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

// ============================================
// TOGGLE SWITCH
// ============================================

function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">
          {label}
        </p>

        {description && (
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
          checked
            ? "bg-indigo-600"
            : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

// ============================================
// PLAN CARD
// ============================================

function PlanCard({
  plan,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  statusUpdating,
  publicPreview = false,
}) {
  const features = getFeatures(plan.features);

  const subscriptionCount =
    plan?._count?.subscriptions ?? 0;

  return (
    <div
      className={`relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-lg ${
        plan.isPopular
          ? "border-indigo-300"
          : "border-slate-200"
      }`}
    >
      <div
        className={`h-1.5 ${
          plan.isPopular
            ? "bg-linear-to-r from-indigo-500 to-violet-500"
            : plan.isActive
              ? "bg-emerald-400"
              : "bg-slate-300"
        }`}
      />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Header */}

        <div className="flex items-start justify-between gap-3">
          <div
            className={`rounded-2xl p-3 ${
              plan.isPopular
                ? "bg-indigo-50 text-indigo-600"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {plan.isPopular ? (
              <Crown size={25} />
            ) : (
              <Package size={25} />
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {!publicPreview && (
              <StatusBadge
                isActive={plan.isActive}
              />
            )}

            {plan.isPopular && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                <Sparkles size={12} />
                Popular
              </span>
            )}
          </div>
        </div>

        {/* Plan Name */}

        <h3 className="mt-5 wrap-break-word text-xl font-bold text-slate-900">
          {plan.name}
        </h3>

        <p className="mt-2 min-h-10 wrap-break-word text-sm leading-relaxed text-slate-500">
          {plan.description ||
            "No description available"}
        </p>

        {/* Price */}

        <div className="mt-5 flex flex-wrap items-baseline gap-1">
          <span className="break-all text-3xl font-extrabold tracking-tight text-slate-900">
            {formatPrice(plan.price)}
          </span>

          <span className="text-sm text-slate-400">
            / {plan.validityDays} days
          </span>
        </div>

        {/* Validity and Bookings */}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <CalendarDays
              size={17}
              className="text-indigo-500"
            />

            <p className="mt-2 text-xs text-slate-500">
              Validity
            </p>

            <p className="mt-1 text-sm font-bold text-slate-800">
              {plan.validityDays} Days
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            {plan.bookingLimit === null ? (
              <InfinityIcon
                size={18}
                className="text-indigo-500"
              />
            ) : (
              <CalendarCheck
                size={17}
                className="text-indigo-500"
              />
            )}

            <p className="mt-2 text-xs text-slate-500">
              Booking Limit
            </p>

            <p className="mt-1 wrap-break-word text-sm font-bold text-slate-800">
              {plan.bookingLimit === null
                ? "Unlimited"
                : `${plan.bookingLimit} Bookings`}
            </p>
          </div>
        </div>

        {/* Features */}

        <div className="mt-6 flex-1 border-t border-slate-100 pt-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Plan Features
          </p>

          {features.length > 0 ? (
            <div className="space-y-3">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2.5"
                >
                  <div className="mt-0.5 shrink-0 rounded-full bg-emerald-50 p-1">
                    <Check
                      size={12}
                      className="text-emerald-600"
                    />
                  </div>

                  <p className="wrap-break-word text-sm text-slate-600">
                    {feature}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              No features added
            </p>
          )}
        </div>

        {/* Admin Information */}

        {!publicPreview && (
          <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Total Subscriptions
              </span>

              <span className="font-bold text-slate-800">
                {subscriptionCount}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Sort Order
              </span>

              <span className="font-semibold text-slate-700">
                {plan.sortOrder}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Created At
              </span>

              <span className="font-medium text-slate-700">
                {formatDate(plan.createdAt)}
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons */}

        {publicPreview ? (
          <button
            type="button"
            onClick={() => onView(plan.id)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Eye size={17} />
            View Plan Details
          </button>
        ) : (
          <div className="mt-5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onView(plan.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-2 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <Eye size={15} />
                View
              </button>

              <button
                type="button"
                onClick={() => onEdit(plan.id)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-2 py-2.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
              >
                <Pencil size={14} />
                Edit
              </button>

              <button
                type="button"
                disabled={subscriptionCount > 0}
                title={
                  subscriptionCount > 0
                    ? "Plans with subscriptions cannot be deleted"
                    : "Delete plan"
                }
                onClick={() => onDelete(plan)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 px-2 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>

            <button
              type="button"
              disabled={statusUpdating}
              onClick={() => onToggleStatus(plan)}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                plan.isActive
                  ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              {statusUpdating ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Power size={16} />
              )}

              {plan.isActive
                ? "Deactivate Plan"
                : "Activate Plan"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// CREATE / EDIT PLAN FORM
// ============================================

function PlanForm({
  initialPlan,
  onSubmit,
  onClose,
  isPending,
}) {
  const [form, setForm] = useState(() => {
    if (!initialPlan) {
      return getFreshForm();
    }

    const features = getFeatures(
      initialPlan.features
    );

    return {
      name: initialPlan.name || "",

      description:
        initialPlan.description || "",

      price: String(initialPlan.price ?? ""),

      validityDays: String(
        initialPlan.validityDays ?? ""
      ),

      bookingLimit:
        initialPlan.bookingLimit === null
          ? ""
          : String(
              initialPlan.bookingLimit ?? ""
            ),

      unlimitedBookings:
        initialPlan.bookingLimit === null,

      features:
        features.length > 0
          ? [...features]
          : [""],

      targetGenders: Array.isArray(initialPlan.targetGenders)
        ? initialPlan.targetGenders
        : [],

      isActive: initialPlan.isActive,

      isPopular: initialPlan.isPopular,

      sortOrder: initialPlan.sortOrder ?? 0,
    };
  });

  const updateField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // Add feature

  const addFeature = () => {
    if (form.features.length >= 30) {
      toast.error(
        "Maximum 30 features are allowed"
      );

      return;
    }

    setForm((previous) => ({
      ...previous,
      features: [...previous.features, ""],
    }));
  };

  // Update feature

  const updateFeature = (index, value) => {
    setForm((previous) => ({
      ...previous,

      features: previous.features.map(
        (feature, featureIndex) =>
          featureIndex === index
            ? value
            : feature
      ),
    }));
  };

  // Remove feature

  const removeFeature = (index) => {
    setForm((previous) => ({
      ...previous,

      features: previous.features.filter(
        (_, featureIndex) =>
          featureIndex !== index
      ),
    }));
  };

  // Submit form

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isPending) return;

    const name = form.name.trim();

    const price = Number(form.price);

    const validityDays = Number(
      form.validityDays
    );

    const bookingLimit = Number(
      form.bookingLimit
    );

    const sortOrder = Number(form.sortOrder);

    if (name.length < 2 || name.length > 100) {
      return toast.error(
        "Plan name must contain 2 to 100 characters"
      );
    }

    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 21474836.47 ||
      Math.abs(
        price * 100 - Math.round(price * 100)
      ) > 0.00001
    ) {
      return toast.error(
        "Enter a valid plan price with maximum 2 decimal places"
      );
    }

    if (
      !Number.isInteger(validityDays) ||
      validityDays < 1 ||
      validityDays > 3650
    ) {
      return toast.error(
        "Validity must be between 1 and 3650 days"
      );
    }

    if (
      !form.unlimitedBookings &&
      (
        !Number.isInteger(bookingLimit) ||
        bookingLimit < 1 ||
        bookingLimit > 2147483647
      )
    ) {
      return toast.error(
        "Enter a valid booking limit"
      );
    }

    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > 2147483647
    ) {
      return toast.error(
        "Enter a valid sort order"
      );
    }

    const features = form.features
      .map((feature) => feature.trim())
      .filter(Boolean);

    const payload = {
      name,

      description:
        form.description.trim() || null,

      price,

      currency: "INR",

      validityDays,

      bookingLimit: form.unlimitedBookings
        ? null
        : bookingLimit,

      features,

      targetGenders: form.targetGenders,

      isActive: form.isActive,

      isPopular: form.isPopular,

      sortOrder,
    };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit}>
      <fieldset
        disabled={isPending}
        className="space-y-6 p-5 sm:p-7"
      >
        {/* Basic Information */}

        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Package
              size={18}
              className="text-indigo-600"
            />
            Basic Information
          </h3>

          <div>
            <label className={LABEL_CLASS}>
              Plan Name *
            </label>

            <input
              type="text"
              value={form.name}
              maxLength={100}
              required
              onChange={(event) =>
                updateField(
                  "name",
                  event.target.value
                )
              }
              placeholder="e.g. Premium Plan"
              className={INPUT_CLASS}
            />
          </div>

          <div className="mt-4">
            <label className={LABEL_CLASS}>
              Description
            </label>

            <textarea
              value={form.description}
              rows={3}
              maxLength={2000}
              onChange={(event) =>
                updateField(
                  "description",
                  event.target.value
                )
              }
              placeholder="Describe the subscription plan..."
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>
        </div>

        {/* Price and Validity */}

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <IndianRupee
              size={18}
              className="text-indigo-600"
            />
            Pricing & Validity
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>
                Price (INR) *
              </label>

              <input
                type="number"
                min="0.01"
                max="21474836.47"
                step="0.01"
                required
                value={form.price}
                onChange={(event) =>
                  updateField(
                    "price",
                    event.target.value
                  )
                }
                placeholder="499"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Validity (Days) *
              </label>

              <input
                type="number"
                min="1"
                max="3650"
                step="1"
                required
                value={form.validityDays}
                onChange={(event) =>
                  updateField(
                    "validityDays",
                    event.target.value
                  )
                }
                placeholder="30"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Booking Limit */}

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <CalendarCheck
              size={18}
              className="text-indigo-600"
            />
            Booking Limit
          </h3>

          <ToggleSwitch
            checked={form.unlimitedBookings}
            onChange={(value) =>
              updateField(
                "unlimitedBookings",
                value
              )
            }
            label="Unlimited Bookings"
            description="Allow unlimited bookings during plan validity"
          />

          {!form.unlimitedBookings && (
            <div className="mt-4">
              <label className={LABEL_CLASS}>
                Maximum Bookings *
              </label>

              <input
                type="number"
                min="1"
                max="2147483647"
                step="1"
                required
                value={form.bookingLimit}
                onChange={(event) =>
                  updateField(
                    "bookingLimit",
                    event.target.value
                  )
                }
                placeholder="10"
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">Show for genders</h3>
          <p className="mb-3 text-xs text-slate-500">
            Select none to show this plan to all genders.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["MALE", "Male"],
              ["FEMALE", "Female"],
              ["OTHER", "Other"],
              ["PREFER_NOT_TO_SAY", "Prefer not to say"],
            ].map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.targetGenders.includes(value)}
                  onChange={(event) =>
                    updateField(
                      "targetGenders",
                      event.target.checked
                        ? [...form.targetGenders, value]
                        : form.targetGenders.filter((item) => item !== value)
                    )
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Features */}

        <div className="border-t border-slate-100 pt-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ListChecks
                size={18}
                className="text-indigo-600"
              />
              Plan Features
            </h3>

            <button
              type="button"
              onClick={addFeature}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
            >
              <Plus size={15} />
              Add Feature
            </button>
          </div>

          <div className="space-y-3">
            {form.features.map(
              (feature, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2"
                >
                  <div className="shrink-0 rounded-lg bg-emerald-50 p-2.5">
                    <Check
                      size={16}
                      className="text-emerald-600"
                    />
                  </div>

                  <input
                    type="text"
                    maxLength={250}
                    value={feature}
                    onChange={(event) =>
                      updateFeature(
                        index,
                        event.target.value
                      )
                    }
                    placeholder={`Feature ${index + 1}`}
                    className={`${INPUT_CLASS} min-w-0`}
                  />

                  <button
                    type="button"
                    aria-label={`Remove feature ${index + 1}`}
                    onClick={() =>
                      removeFeature(index)
                    }
                    className="shrink-0 rounded-xl bg-rose-50 p-3 text-rose-500 transition hover:bg-rose-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            )}

            {form.features.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400">
                No features added yet
              </p>
            )}
          </div>
        </div>

        {/* Settings */}

        <div className="space-y-4 border-t border-slate-100 pt-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Sparkles
              size={18}
              className="text-indigo-600"
            />
            Plan Settings
          </h3>

          <ToggleSwitch
            checked={form.isActive}
            onChange={(value) =>
              updateField("isActive", value)
            }
            label="Active Plan"
            description="Make this plan visible to customers"
          />

          <ToggleSwitch
            checked={form.isPopular}
            onChange={(value) =>
              updateField("isPopular", value)
            }
            label="Popular Plan"
            description="Highlight this plan as popular"
          />

          <div>
            <label className={LABEL_CLASS}>
              Sort Order
            </label>

            <input
              type="number"
              min="0"
              max="2147483647"
              step="1"
              required
              value={form.sortOrder}
              onChange={(event) =>
                updateField(
                  "sortOrder",
                  event.target.value
                )
              }
              className={INPUT_CLASS}
            />

            <p className="mt-2 text-xs text-slate-400">
              Lower numbers will appear first.
            </p>
          </div>
        </div>
      </fieldset>

      {/* Form Footer */}

      <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-slate-100 bg-white p-5 sm:flex-row sm:justify-end sm:px-7">
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2
              size={17}
              className="animate-spin"
            />
          ) : initialPlan ? (
            <Check size={17} />
          ) : (
            <Plus size={17} />
          )}

          {isPending
            ? "Saving..."
            : initialPlan
              ? "Update Plan"
              : "Create Plan"}
        </button>
      </div>
    </form>
  );
}

// ============================================
// PLAN DETAILS
// ============================================

function PlanDetails({ plan, publicPreview }) {
  return (
    <div className="space-y-6 p-5 sm:p-7">
      <div className="rounded-2xl bg-linear-to-br from-indigo-600 to-violet-700 p-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <Crown size={28} />
          </div>

          {plan.isPopular && (
            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              Popular Plan
            </span>
          )}
        </div>

        <h3 className="mt-5 wrap-break-word text-2xl font-bold">
          {plan.name}
        </h3>

        <p className="mt-2 wrap-break-word text-sm text-indigo-100">
          {plan.description ||
            "No description available"}
        </p>

        <div className="mt-5 flex flex-wrap items-baseline gap-2">
          <span className="break-all text-4xl font-bold">
            {formatPrice(plan.price)}
          </span>

          <span className="text-sm text-indigo-100">
            / {plan.validityDays} days
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Validity
          </p>

          <p className="mt-2 text-lg font-bold text-slate-900">
            {plan.validityDays} Days
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Booking Limit
          </p>

          <p className="mt-2 wrap-break-word text-lg font-bold text-slate-900">
            {plan.bookingLimit === null
              ? "Unlimited"
              : plan.bookingLimit}
          </p>
        </div>

        {!publicPreview && (
          <>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="mb-2 text-xs text-slate-500">
                Status
              </p>

              <StatusBadge
                isActive={plan.isActive}
              />
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Total Subscriptions
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {plan?._count?.subscriptions ?? 0}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Features */}

      <div>
        <h4 className="mb-4 font-bold text-slate-900">
          Included Features
        </h4>

        <div className="space-y-3">
          {getFeatures(plan.features).map(
            (feature, index) => (
              <div
                key={index}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              >
                <CheckCircle2
                  size={18}
                  className="shrink-0 text-emerald-500"
                />

                <span className="wrap-break-word text-sm text-slate-700">
                  {feature}
                </span>
              </div>
            )
          )}

          {getFeatures(plan.features).length ===
            0 && (
            <p className="text-sm text-slate-400">
              No features available
            </p>
          )}
        </div>
      </div>

  

      {!publicPreview && (
        <div className="space-y-3 border-t border-slate-100 pt-5 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-slate-500">
              Plan ID
            </span>

            <span className="break-all font-mono text-xs text-slate-700">
              {plan.id}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-slate-500">
              Currency
            </span>

            <span className="font-semibold text-slate-700">
              {plan.currency}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-slate-500">
              Sort Order
            </span>

            <span className="font-semibold text-slate-700">
              {plan.sortOrder}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-slate-500">
              Created At
            </span>

            <span className="font-semibold text-slate-700">
              {formatDate(plan.createdAt)}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-slate-500">
              Last Updated
            </span>

            <span className="font-semibold text-slate-700">
              {formatDate(plan.updatedAt)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// LOADING COMPONENT
// ============================================

function LoadingState() {
  return (
    <div className="flex min-h-62.5 flex-col items-center justify-center gap-3">
      <Loader2
        size={32}
        className="animate-spin text-indigo-600"
      />

      <p className="text-sm text-slate-500">
        Loading plans...
      </p>
    </div>
  );
}

// ============================================
// EMPTY STATE
// ============================================

function EmptyState({
  onCreate,
  publicPreview,
  hasFilters,
  onReset,
}) {
  return (
    <div className="flex min-h-87.5 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
      <div className="rounded-2xl bg-indigo-50 p-5">
        <Package
          size={38}
          className="text-indigo-500"
        />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">
        No Plans Found
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
        {publicPreview
          ? "There are no active plans available for customers."
          : hasFilters
            ? "No plans match your current search or filters."
            : "Create your first subscription plan to get started."}
      </p>

      {!publicPreview && (
        <button
          type="button"
          onClick={
            hasFilters ? onReset : onCreate
          }
          className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {hasFilters ? (
            <RefreshCw size={17} />
          ) : (
            <Plus size={17} />
          )}

          {hasFilters
            ? "Reset Filters"
            : "Create New Plan"}
        </button>
      )}
    </div>
  );
}

// ============================================
// ERROR STATE
// ============================================

function ErrorState({ error, onRetry }) {
  return (
    <div className="flex min-h-62.5 flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-6 text-center">
      <AlertTriangle
        size={35}
        className="text-rose-500"
      />

      <h3 className="mt-4 font-bold text-slate-900">
        Unable to Load Plans
      </h3>

      <p className="mt-2 max-w-md text-sm text-slate-500">
        {getErrorMessage(error)}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-700"
      >
        <RefreshCw size={16} />
        Try Again
      </button>
    </div>
  );
}

// ============================================
// MAIN SUPER ADMIN PLAN PAGE
// ============================================

export default function PlanManagementPage() {
  // ==========================================
  // STATES
  // ==========================================

  const [activeTab, setActiveTab] =
    useState("admin");

  const [search, setSearch] = useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [sortBy, setSortBy] =
    useState("sortOrder");

  const [sortOrder, setSortOrder] =
    useState("asc");

  const [page, setPage] = useState(1);

  const [limit, setLimit] = useState(9);

  const subscriptionSettingQuery =
    useSubscriptionSetting();
  const updateSubscriptionSettingMutation =
    useUpdateSubscriptionSetting();

  const [showCreateModal, setShowCreateModal] =
    useState(false);

  const [editPlanId, setEditPlanId] =
    useState(null);

  const [viewPlanId, setViewPlanId] =
    useState(null);

  const [publicViewPlanId, setPublicViewPlanId] =
    useState(null);

  const [deleteTarget, setDeleteTarget] =
    useState(null);

  const [statusUpdatingId, setStatusUpdatingId] =
    useState(null);

  // ==========================================
  // SEARCH DEBOUNCE
  // ==========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // ==========================================
  // ADMIN QUERY PARAMETERS
  // ==========================================

  const queryParams = {
    page,
    limit,

    search: debouncedSearch,

    sortBy,
    sortOrder,

    ...(statusFilter !== "all" && {
      isActive: statusFilter === "active",
    }),
  };

  // ==========================================
  // API 1 — GET ADMIN PLANS
  // ==========================================

  const adminPlansQuery = useAdminPlans(
    queryParams,
    {
      enabled: activeTab === "admin",
    }
  );

  // ==========================================
  // API 2 — GET ACTIVE PUBLIC PLANS
  // ==========================================

  const activePlansQuery = useActivePlans();

  // ==========================================
  // DASHBOARD TOTAL COUNT
  // ==========================================

  const totalPlansQuery = useAdminPlans({
    page: 1,
    limit: 1,
  });

  // ==========================================
  // DASHBOARD INACTIVE COUNT
  // ==========================================

  const inactivePlansQuery = useAdminPlans({
    page: 1,
    limit: 1,
    isActive: false,
  });

  // ==========================================
  // API 3 — GET ADMIN PLAN BY ID
  // ==========================================

  const adminDetailId =
    editPlanId || viewPlanId;

  const adminDetailQuery = useAdminPlanById(
    adminDetailId,
    {
      enabled: Boolean(adminDetailId),
    }
  );

  // ==========================================
  // API 4 — GET PUBLIC PLAN BY ID
  // ==========================================

  const publicDetailQuery = usePlanById(
    publicViewPlanId,
    {
      enabled: Boolean(publicViewPlanId),
    }
  );

  // ==========================================
  // API 5 — CREATE PLAN
  // ==========================================

  const createPlanMutation = useCreatePlan();

  // ==========================================
  // API 6 — UPDATE PLAN
  // ==========================================

  const updatePlanMutation = useUpdatePlan();

  // ==========================================
  // API 7 — UPDATE PLAN STATUS
  // ==========================================

  const updateStatusMutation =
    useUpdatePlanStatus();

  // ==========================================
  // API 8 — DELETE PLAN
  // ==========================================

  const deletePlanMutation = useDeletePlan();

  // ==========================================
  // QUERY ERRORS
  // ==========================================

  useQueryErrorToast(
    adminPlansQuery.error,
    "admin-plans-error"
  );

  useQueryErrorToast(
    activePlansQuery.error,
    "active-plans-error"
  );

  useQueryErrorToast(
    totalPlansQuery.error,
    "total-plans-error"
  );

  useQueryErrorToast(
    inactivePlansQuery.error,
    "inactive-plans-error"
  );

  useQueryErrorToast(
    adminDetailQuery.error,
    "admin-plan-detail-error"
  );

  useQueryErrorToast(
    publicDetailQuery.error,
    "public-plan-detail-error"
  );

  // ==========================================
  // RESPONSE DATA
  // ==========================================

  const adminPlans =
    adminPlansQuery.data?.data?.plans ?? [];

  const activePlans =
    activePlansQuery.data?.data?.plans ?? [];

  const pagination =
    adminPlansQuery.data?.data?.pagination;

  const selectedAdminPlan =
    adminDetailQuery.data?.data?.plan;

  const selectedPublicPlan =
    publicDetailQuery.data?.data?.plan;

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const totalPlans =
    totalPlansQuery.data?.data?.pagination
      ?.total;

  const inactivePlans =
    inactivePlansQuery.data?.data?.pagination
      ?.total;

  const activePlanCount =
    activePlansQuery.data
      ? activePlans.length
      : undefined;

  const popularPlanCount =
    activePlansQuery.data
      ? activePlans.filter(
          (plan) => plan.isPopular
        ).length
      : undefined;

  const totalPages =
    pagination?.totalPages ?? 0;

  // Correct page after deletion or filtering

  useEffect(() => {
    if (
      pagination &&
      page > Math.max(1, totalPages)
    ) {
      setPage(Math.max(1, totalPages));
    }
  }, [page, totalPages, pagination]);

  // ==========================================
  // CREATE PLAN HANDLER
  // ==========================================

  const handleCreatePlan = async (payload) => {
    try {
      const response =
        await createPlanMutation.mutateAsync(
          payload
        );

      toast.success(
        response.message ||
          "Plan created successfully"
      );

      setShowCreateModal(false);

      setPage(1);

    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Failed to create plan"
        )
      );
    }
  };

  // ==========================================
  // UPDATE PLAN HANDLER
  // ==========================================

  const handleUpdatePlan = async (payload) => {
    if (!editPlanId) return;

    try {
      const response =
        await updatePlanMutation.mutateAsync({
          id: editPlanId,
          ...payload,
        });

      toast.success(
        response.message ||
          "Plan updated successfully"
      );

      setEditPlanId(null);

    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Failed to update plan"
        )
      );
    }
  };

  // ==========================================
  // UPDATE STATUS HANDLER
  // ==========================================

  const handleToggleStatus = async (plan) => {
    if (statusUpdatingId) return;

    setStatusUpdatingId(plan.id);

    try {
      const response =
        await updateStatusMutation.mutateAsync({
          id: plan.id,
          isActive: !plan.isActive,
        });

      toast.success(
        response.message ||
          (
            plan.isActive
              ? "Plan deactivated successfully"
              : "Plan activated successfully"
          )
      );

    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Failed to update plan status"
        )
      );

    } finally {
      setStatusUpdatingId(null);
    }
  };

  // ==========================================
  // DELETE PLAN HANDLER
  // ==========================================

  const handleDeletePlan = async () => {
    if (!deleteTarget?.id) return;

    try {
      const response =
        await deletePlanMutation.mutateAsync(
          deleteTarget.id
        );

      toast.success(
        response.message ||
          "Plan deleted successfully"
      );

      setDeleteTarget(null);

    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Failed to delete plan"
        )
      );
    }
  };

  // ==========================================
  // REFRESH ALL DATA
  // ==========================================

  const handleRefresh = async () => {
    const toastId = toast.loading(
      "Refreshing plans..."
    );

    try {
      await Promise.all([
        adminPlansQuery.refetch({
          throwOnError: true,
        }),

        activePlansQuery.refetch({
          throwOnError: true,
        }),

        totalPlansQuery.refetch({
          throwOnError: true,
        }),

        inactivePlansQuery.refetch({
          throwOnError: true,
        }),
      ]);

      toast.success("Plans refreshed", {
        id: toastId,
      });

    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Failed to refresh plans"
        ),
        {
          id: toastId,
        }
      );
    }
  };

  // ==========================================
  // RESET FILTERS
  // ==========================================

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setSortBy("sortOrder");
    setSortOrder("asc");
    setPage(1);
  };

  // ==========================================
  // DERIVED STATES
  // ==========================================

  const isPublicPreview =
    activeTab === "public";

  const currentQuery = isPublicPreview
    ? activePlansQuery
    : adminPlansQuery;

  const displayedPlans = isPublicPreview
    ? activePlans
    : adminPlans;

  const isRefreshing =
    adminPlansQuery.isFetching ||
    activePlansQuery.isFetching ||
    totalPlansQuery.isFetching ||
    inactivePlansQuery.isFetching;

  const hasFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== "all";

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f8fafc] p-3 text-slate-900 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* ==================================
            PAGE HEADER
        ================================== */}

        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-slate-950 via-indigo-950 to-indigo-700 p-5 text-white shadow-lg sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100">
                <Crown size={15} />
                Super Admin Dashboard
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                Subscription Plans
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-indigo-200 sm:text-base">
                Create, manage and customize customer
                subscription plans from one place.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white">
              <div>
                <p className="text-sm font-semibold">Subscription required</p>
                <p className="text-xs text-indigo-200">
                  {(subscriptionSettingQuery.data?.data?.required ?? false)
                    ? "Users need an active plan"
                    : "Subscription is optional"}
                </p>
              </div>
              <button
                type="button"
                disabled={subscriptionSettingQuery.isLoading || updateSubscriptionSettingMutation.isPending}
                onClick={async () => {
                  const current =
                    subscriptionSettingQuery.data?.data?.required ?? false;
                  try {
                    await updateSubscriptionSettingMutation.mutateAsync(!current);
                    toast.success("Subscription requirement updated");
                  } catch (error) {
                    toast.error(getErrorMessage(error));
                  }
                }}
                className={`relative h-7 w-12 rounded-full transition ${
                  (subscriptionSettingQuery.data?.data?.required ?? false)
                    ? "bg-emerald-500"
                    : "bg-slate-400"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    (subscriptionSettingQuery.data?.data?.required ?? false)
                      ? "left-6"
                      : "left-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isRefreshing}
                onClick={handleRefresh}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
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

              <button
                type="button"
                onClick={() =>
                  setShowCreateModal(true)
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <Plus size={20} />

                Create New Plan
              </button>
            </div>
          </div>
        </div>

        {/* ==================================
            STATISTICS
        ================================== */}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          <StatsCard
            title="Total Plans"
            value={totalPlans ?? "—"}
            icon={Layers3}
            color="indigo"
            subtitle="All subscription plans"
          />

          <StatsCard
            title="Active Plans"
            value={activePlanCount ?? "—"}
            icon={CheckCircle2}
            color="green"
            subtitle="Available to customers"
          />

          <StatsCard
            title="Inactive Plans"
            value={inactivePlans ?? "—"}
            icon={XCircle}
            color="red"
            subtitle="Currently unavailable"
          />

          <StatsCard
            title="Popular Plans"
            value={popularPlanCount ?? "—"}
            icon={Crown}
            color="amber"
            subtitle="Active popular plans"
          />
        </div>

        {/* ==================================
            TABS
        ================================== */}

        <div className="flex w-full flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 sm:w-fit">
          <button
            type="button"
            onClick={() =>
              setActiveTab("admin")
            }
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition sm:flex-none sm:px-5 sm:text-sm ${
              activeTab === "admin"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Layers3 size={17} />

            Manage Plans
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTab("public")
            }
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition sm:flex-none sm:px-5 sm:text-sm ${
              activeTab === "public"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Globe size={17} />

            Customer Preview
          </button>
        </div>

        {/* ==================================
            SEARCH AND FILTERS
        ================================== */}

        {!isPublicPreview && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">
                  All Subscription Plans
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Search and manage your plans
                </p>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <RefreshCw size={14} />

                Reset
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
              {/* Search */}

              <div className="relative sm:col-span-2 xl:col-span-5">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  maxLength={100}
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search plans by name..."
                  className={`${INPUT_CLASS} pl-11 pr-10`}
                />

                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              {/* Status */}

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.target.value
                  );

                  setPage(1);
                }}
                className={`${INPUT_CLASS} xl:col-span-2`}
              >
                <option value="all">
                  All Status
                </option>

                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>

              {/* Sort By */}

              <select
                aria-label="Sort plans by"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value);
                  setPage(1);
                }}
                className={`${INPUT_CLASS} xl:col-span-3`}
              >
                <option value="sortOrder">
                  Sort Order
                </option>

                <option value="name">
                  Plan Name
                </option>

                <option value="price">
                  Price
                </option>

                <option value="validityDays">
                  Validity
                </option>

                <option value="createdAt">
                  Created Date
                </option>
              </select>

              {/* Sort Direction */}

              <button
                type="button"
                onClick={() => {
                  setSortOrder((previous) =>
                    previous === "asc"
                      ? "desc"
                      : "asc"
                  );

                  setPage(1);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 xl:col-span-2"
              >
                <ArrowUpDown size={16} />

                {sortOrder === "asc"
                  ? "Ascending"
                  : "Descending"}
              </button>
            </div>
          </div>
        )}

        {/* ==================================
            PUBLIC PREVIEW HEADER
        ================================== */}

        {isPublicPreview && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-white p-3 text-indigo-600">
                <Eye size={22} />
              </div>

              <div>
                <h2 className="font-bold text-indigo-950">
                  Customer Plan Preview
                </h2>

                <p className="mt-1 text-sm leading-relaxed text-indigo-600">
                  Preview the active subscription plans
                  available through the public API.
                  Inactive plans are not displayed here.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ==================================
            RESULTS INFORMATION
        ================================== */}

        {!currentQuery.isLoading &&
          !currentQuery.isError && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                Showing{" "}

                <span className="font-bold text-slate-800">
                  {displayedPlans.length}
                </span>

                {" "}of{" "}

                <span className="font-bold text-slate-800">
                  {isPublicPreview
                    ? activePlans.length
                    : pagination?.total ?? 0}
                </span>

                {" "}plans
              </p>

              {!isPublicPreview && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    Per page:
                  </span>

                  <select
                    aria-label="Plans per page"
                    value={limit}
                    onChange={(event) => {
                      setLimit(
                        Number(event.target.value)
                      );

                      setPage(1);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none"
                  >
                    <option value={6}>6</option>
                    <option value={9}>9</option>
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                  </select>
                </div>
              )}
            </div>
          )}

        {/* ==================================
            PLAN CARDS
        ================================== */}

        {currentQuery.isLoading ? (
          <LoadingState />
        ) : currentQuery.isError ? (
          <ErrorState
            error={currentQuery.error}
            onRetry={() =>
              currentQuery.refetch()
            }
          />
        ) : displayedPlans.length === 0 ? (
          <EmptyState
            publicPreview={isPublicPreview}
            hasFilters={hasFilters}
            onReset={resetFilters}
            onCreate={() =>
              setShowCreateModal(true)
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {displayedPlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                publicPreview={isPublicPreview}
                statusUpdating={
                  statusUpdatingId === plan.id
                }
                onView={(id) => {
                  if (isPublicPreview) {
                    setPublicViewPlanId(id);
                  } else {
                    setViewPlanId(id);
                  }
                }}
                onEdit={setEditPlanId}
                onDelete={setDeleteTarget}
                onToggleStatus={
                  handleToggleStatus
                }
              />
            ))}
          </div>
        )}

        {/* ==================================
            PAGINATION
        ================================== */}

        {!isPublicPreview &&
          !adminPlansQuery.isLoading &&
          !adminPlansQuery.isError &&
          totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Page{" "}

                <span className="font-semibold text-slate-900">
                  {page}
                </span>

                {" "}of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    page <= 1 ||
                    adminPlansQuery.isFetching
                  }
                  onClick={() =>
                    setPage((previous) =>
                      Math.max(1, previous - 1)
                    )
                  }
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />

                  Previous
                </button>

                <span className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-indigo-600 px-2 text-sm font-bold text-white">
                  {page}
                </span>

                <button
                  type="button"
                  disabled={
                    page >= totalPages ||
                    adminPlansQuery.isFetching
                  }
                  onClick={() =>
                    setPage((previous) =>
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

        {/* ==================================
            CREATE PLAN MODAL
        ================================== */}

        {showCreateModal && (
          <Modal
            title="Create Subscription Plan"
            description="Configure pricing, validity and plan benefits."
            busy={createPlanMutation.isPending}
            onClose={() =>
              setShowCreateModal(false)
            }
          >
            <PlanForm
              onSubmit={handleCreatePlan}
              onClose={() =>
                setShowCreateModal(false)
              }
              isPending={
                createPlanMutation.isPending
              }
            />
          </Modal>
        )}

        {/* ==================================
            EDIT PLAN MODAL
        ================================== */}

        {editPlanId && (
          <Modal
            title="Edit Subscription Plan"
            description="Update the existing subscription plan."
            busy={updatePlanMutation.isPending}
            onClose={() => setEditPlanId(null)}
          >
            {adminDetailQuery.isLoading ? (
              <LoadingState />
            ) : adminDetailQuery.isError ? (
              <ErrorState
                error={adminDetailQuery.error}
                onRetry={() =>
                  adminDetailQuery.refetch()
                }
              />
            ) : selectedAdminPlan ? (
              <PlanForm
                key={selectedAdminPlan.id}
                initialPlan={selectedAdminPlan}
                onSubmit={handleUpdatePlan}
                onClose={() =>
                  setEditPlanId(null)
                }
                isPending={
                  updatePlanMutation.isPending
                }
              />
            ) : (
              <LoadingState />
            )}
          </Modal>
        )}

        {/* ==================================
            ADMIN VIEW PLAN MODAL
        ================================== */}

        {viewPlanId && (
          <Modal
            title="Subscription Plan Details"
            description="View complete plan information."
            onClose={() => setViewPlanId(null)}
            maxWidth="max-w-xl"
          >
            {adminDetailQuery.isLoading ? (
              <LoadingState />
            ) : adminDetailQuery.isError ? (
              <ErrorState
                error={adminDetailQuery.error}
                onRetry={() =>
                  adminDetailQuery.refetch()
                }
              />
            ) : selectedAdminPlan ? (
              <>
                <PlanDetails
                  plan={selectedAdminPlan}
                />

                <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
                  <button
                    type="button"
                    onClick={() =>
                      setViewPlanId(null)
                    }
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600"
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const id = viewPlanId;

                      setViewPlanId(null);
                      setEditPlanId(id);
                    }}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <Pencil size={16} />

                    Edit Plan
                  </button>
                </div>
              </>
            ) : (
              <LoadingState />
            )}
          </Modal>
        )}

        {/* ==================================
            PUBLIC VIEW PLAN MODAL
        ================================== */}

        {publicViewPlanId && (
          <Modal
            title="Customer Plan Preview"
            description="Plan information from the public API."
            onClose={() =>
              setPublicViewPlanId(null)
            }
            maxWidth="max-w-xl"
          >
            {publicDetailQuery.isLoading ? (
              <LoadingState />
            ) : publicDetailQuery.isError ? (
              <ErrorState
                error={publicDetailQuery.error}
                onRetry={() =>
                  publicDetailQuery.refetch()
                }
              />
            ) : selectedPublicPlan ? (
              <PlanDetails
                plan={selectedPublicPlan}
                publicPreview
              />
            ) : (
              <LoadingState />
            )}
          </Modal>
        )}

        {/* ==================================
            DELETE CONFIRMATION MODAL
        ================================== */}

        {deleteTarget && (
          <Modal
            title="Delete Subscription Plan"
            onClose={() => setDeleteTarget(null)}
            busy={deletePlanMutation.isPending}
            maxWidth="max-w-md"
          >
            <div className="p-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50">
                <AlertTriangle
                  size={30}
                  className="text-rose-500"
                />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                Are you sure?
              </h3>

              <p className="mt-3 wrap-break-word text-sm leading-relaxed text-slate-500">
                You are about to permanently delete{" "}

                <span className="font-bold text-slate-800">
                  {deleteTarget.name}
                </span>

                . This action cannot be undone.
              </p>

              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-700">
                Plans linked to customer subscriptions
                cannot be deleted. You can deactivate
                them instead.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={
                    deletePlanMutation.isPending
                  }
                  onClick={() =>
                    setDeleteTarget(null)
                  }
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={
                    deletePlanMutation.isPending
                  }
                  onClick={handleDeletePlan}
                  className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                >
                  {deletePlanMutation.isPending ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Trash2 size={16} />
                  )}

                  {deletePlanMutation.isPending
                    ? "Deleting..."
                    : "Delete Plan"}
                </button>
              </div>
            </div>
          </Modal>
        )}

      </div>
    </div>
  );
}