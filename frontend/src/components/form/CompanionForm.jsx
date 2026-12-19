
"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import apiClient from "@/lib/apiClient";

import {
  useCreateCompanionProfile,
  useUpdateCompanionProfile,
  useSubmitCompanionProfile,
  useMyCompanionProfile,
} from "@/hooks/useCompanion";

import {
  UserRound,
  Languages,
  Heart,
  IndianRupee,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  X,
  Loader2,
  Sparkles,
  ShieldCheck,
  Coffee,
  Film,
  ShoppingBag,
  Utensils,
  CalendarDays,
  Pencil,
  Eye,
  Clock,
  AlertCircle,
  Save,
  RefreshCw,
  Crown,
} from "lucide-react";

// ============================================
// CONSTANTS
// ============================================

const ACTIVITY_OPTIONS = [
  { value: "COFFEE", label: "Coffee", icon: Coffee },
  { value: "MOVIE", label: "Movies", icon: Film },
  { value: "SHOPPING", label: "Shopping", icon: ShoppingBag },
  { value: "DINING", label: "Dining", icon: Utensils },
  { value: "EVENTS", label: "Events", icon: CalendarDays },
  { value: "TRAVEL", label: "Travel", icon: UserRound },
  { value: "WALKING", label: "Walking", icon: UserRound },
  { value: "OTHER", label: "Other", icon: Sparkles },
];

const DEFAULT_FORM = {
  bio: "",
  languages: ["Hindi", "English"],
  interests: [],
  activities: [],
  hourlyRate: "500",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

// ============================================
// HELPERS
// ============================================

const getProfileFromResponse = (response) => {
  if (!response) return null;

  const data = response?.data;

  return (
    data?.profile ||
    data?.companionProfile ||
    data?.data?.profile ||
    data?.data?.companionProfile ||
    response?.profile ||
    response?.companionProfile ||
    (data && !data.user ? data : null)
  );
};

const normalizeProfile = (profile) => ({
  bio: profile?.bio || "",

  languages: Array.isArray(profile?.languages)
    ? profile.languages
    : [],

  interests: Array.isArray(profile?.interests)
    ? profile.interests
    : [],

  activities: Array.isArray(profile?.activities)
    ? profile.activities
    : [],

  hourlyRate:
    profile?.hourlyRate !== undefined &&
    profile?.hourlyRate !== null
      ? String(profile.hourlyRate)
      : "500",
});

const getErrorMessage = (error, fallback) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const isSubscriptionError = (error) => {
  const message = getErrorMessage(error, "");

  return (
    error?.response?.status === 403 &&
    /subscription/i.test(message)
  );
};

// ============================================
// REUSABLE COMPONENTS
// ============================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  color = "blue",
}) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    emerald: "bg-emerald-50 text-emerald-600",
    pink: "bg-pink-50 text-pink-600",
    orange: "bg-orange-50 text-orange-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="mb-6 flex items-center gap-3">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colorClasses[color]}`}
      >
        <Icon size={21} />
      </div>

      <div>
        <h2 className="font-bold text-slate-900">
          {title}
        </h2>

        <p className="text-xs text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const statusStyles = {
    DRAFT: "bg-amber-50 text-amber-700",
    PENDING: "bg-blue-50 text-blue-700",
    APPROVED: "bg-emerald-50 text-emerald-700",
    REJECTED: "bg-red-50 text-red-700",
    SUSPENDED: "bg-slate-100 text-slate-700",
  };

  const labels = {
    DRAFT: "Draft",
    PENDING: "Under Review",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    SUSPENDED: "Suspended",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        statusStyles[status] || statusStyles.DRAFT
      }`}
    >
      {status === "PENDING" ? (
        <Clock size={13} />
      ) : (
        <CheckCircle2 size={13} />
      )}

      {labels[status] || status || "Draft"}
    </span>
  );
}

// ============================================
// SUBSCRIPTION REQUIRED POPUP
// SAME FILE COMPONENT
// ============================================

function SubscriptionRequiredPopup({
  isOpen,
  onClose,
  onSelectPlans,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      // Keep keyboard focus inside the popup
      if (event.key === "Tab") {
        const focusableElements =
          dialogRef.current?.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]'
          );

        if (!focusableElements?.length) return;

        const firstElement = focusableElements[0];

        const lastElement =
          focusableElements[
            focusableElements.length - 1
          ];

        if (
          event.shiftKey &&
          document.activeElement === firstElement
        ) {
          event.preventDefault();
          lastElement.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === lastElement
        ) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );

      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-99999 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-popup-title"
        aria-describedby="subscription-popup-description"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-8"
      >
        {/* Close Button */}

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close subscription popup"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <X size={19} />
        </button>

        {/* Crown Icon */}

        <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-linear-to-br from-amber-100 to-orange-100 sm:h-24 sm:w-24">
          <Crown
            size={42}
            className="text-amber-600"
          />

          <div className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white shadow-md">
            <Sparkles size={15} />
          </div>
        </div>

        {/* Popup Heading */}

        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
            <Crown size={13} />

            Subscription Required
          </span>

          <h2
            id="subscription-popup-title"
            className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Unlock Companion Access
          </h2>

          <p
            id="subscription-popup-description"
            className="mt-3 text-sm leading-6 text-slate-500"
          >
            You need an active subscription plan to
            create your companion profile and submit
            it for admin approval.
          </p>
        </div>

        {/* Subscription Benefits */}

        <div className="mt-6 space-y-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={19} />
            </div>

            <span className="text-sm font-medium text-slate-700">
              Create your companion profile
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <ShieldCheck size={19} />
            </div>

            <span className="text-sm font-medium text-slate-700">
              Submit your profile for approval
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Sparkles size={19} />
            </div>

            <span className="text-sm font-medium text-slate-700">
              Unlock your subscription benefits
            </span>
          </div>
        </div>

        {/* Select Plans Button */}

        <button
          type="button"
          onClick={onSelectPlans}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98]"
        >
          <Crown size={19} />

          Select Plans

          <ArrowRight size={18} />
        </button>

        {/* Maybe Later Button */}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-xl px-5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
        >
          Maybe Later
        </button>

        {/* Footer */}

        <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck size={14} />

          Secure subscription access
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function CompanionForm() {
  const router = useRouter();

  // React Query hooks

  const {
    data: profileResponse,
    isLoading: isProfileLoading,
    isError: isProfileError,
    refetch: refetchProfile,
  } = useMyCompanionProfile();

  const createProfile =
    useCreateCompanionProfile();

  const updateProfile =
    useUpdateCompanionProfile();

  const submitProfile =
    useSubmitCompanionProfile();

  // Form state

  const [formData, setFormData] =
    useState(DEFAULT_FORM);

  const [languageInput, setLanguageInput] =
    useState("");

  const [interestInput, setInterestInput] =
    useState("");

  // UI state

  const [showPreview, setShowPreview] =
    useState(false);

  const [isInitialized, setIsInitialized] =
    useState(false);

  // Subscription state

  const [
    showSubscriptionPopup,
    setShowSubscriptionPopup,
  ] = useState(false);

  const [
    isCheckingSubscription,
    setIsCheckingSubscription,
  ] = useState(false);

  // Prevent duplicate requests

  const actionLockRef = useRef(false);

  // Saved profile state

  const [profileStatus, setProfileStatus] =
    useState(null);

  const [
    hasExistingProfile,
    setHasExistingProfile,
  ] = useState(false);

  const isSaving =
    createProfile.isPending ||
    updateProfile.isPending;

  const isSubmitting =
    submitProfile.isPending;

  const isBusy =
    isSaving ||
    isSubmitting ||
    isCheckingSubscription;

  // ============================================
  // LOAD EXISTING PROFILE
  // ============================================

  useEffect(() => {
    if (isProfileLoading || isInitialized) return;

    const profile =
      getProfileFromResponse(profileResponse);

    if (profile) {
      const status = profile.status || "DRAFT";

      setFormData(normalizeProfile(profile));

      setProfileStatus(status);

      setHasExistingProfile(true);

      if (
        ["DRAFT", "REJECTED"].includes(status)
      ) {
        setShowPreview(false);
      } else {
        setShowPreview(true);
      }
    } else {
      setFormData(DEFAULT_FORM);

      setProfileStatus(null);

      setHasExistingProfile(false);
    }

    setIsInitialized(true);
  }, [
    profileResponse,
    isProfileLoading,
    isInitialized,
  ]);

  // ============================================
  // CHECK ACTIVE SUBSCRIPTION
  // ============================================

  const checkActiveSubscription = async () => {
    try {
      const settingResponse = await apiClient.get(
        "/plans/subscription-setting"
      );
      const setting =
        settingResponse?.data?.data;

      if (!setting?.required) {
        return true;
      }
    } catch {
      return false;
    }

    setIsCheckingSubscription(true);

    try {
      const response = await apiClient.get(
        "/subscriptions/my-plan"
      );

      const result = response?.data?.data;

      // No active subscription

      if (
        result?.hasActiveSubscription === false
      ) {
        setShowSubscriptionPopup(true);

        return false;
      }

      // Unexpected API response

      if (
        result?.hasActiveSubscription !== true
      ) {
        toast.error(
          "Unable to verify your subscription."
        );

        return false;
      }

      // Active subscription available

      return true;
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Unable to check subscription. Please try again."
        )
      );

      return false;
    } finally {
      setIsCheckingSubscription(false);
    }
  };

  // ============================================
  // FIELD HANDLERS
  // ============================================

  const updateField = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const addItem = (field, value) => {
    const trimmedValue = value.trim();

    if (!trimmedValue) return;

    const exists = formData[field].some(
      (item) =>
        item.toLowerCase() ===
        trimmedValue.toLowerCase()
    );

    if (exists) return;

    updateField(field, [
      ...formData[field],
      trimmedValue,
    ]);
  };

  const removeItem = (field, index) => {
    updateField(
      field,
      formData[field].filter(
        (_, i) => i !== index
      )
    );
  };

  const toggleActivity = (activity) => {
    const exists =
      formData.activities.includes(activity);

    updateField(
      "activities",
      exists
        ? formData.activities.filter(
            (item) => item !== activity
          )
        : [...formData.activities, activity]
    );
  };

  // ============================================
  // VALIDATION
  // ============================================

  const validateForm = () => {
    if (formData.bio.trim().length < 30) {
      toast.error(
        "Bio must contain at least 30 characters."
      );

      return false;
    }

    if (formData.bio.length > 500) {
      toast.error(
        "Bio cannot exceed 500 characters."
      );

      return false;
    }

    if (formData.activities.length === 0) {
      toast.error(
        "Please select at least one activity."
      );

      return false;
    }

    if (!formData.languages.length) {
      toast.error(
        "Please add at least one language."
      );

      return false;
    }

    if (!formData.interests.length) {
      toast.error(
        "Please add at least one interest."
      );

      return false;
    }

    if (
      !Number.isFinite(
        Number(formData.hourlyRate)
      ) ||
      Number(formData.hourlyRate) <= 0
    ) {
      toast.error(
        "Please enter a valid hourly rate."
      );

      return false;
    }

    if (
      !Number.isInteger(
        Number(formData.hourlyRate)
      )
    ) {
      toast.error(
        "Please enter an hourly rate in whole rupees."
      );

      return false;
    }

    return true;
  };

  // ============================================
  // CREATE / UPDATE DRAFT
  // ============================================

  const handleSaveDraft = async (e) => {
    e.preventDefault();

    if (isBusy || actionLockRef.current) return;

    actionLockRef.current = true;

    let toastId;

    try {
      // Check subscription only for new profiles.
      // Existing draft updates remain allowed.

      if (!hasExistingProfile) {
        const hasSubscription =
          await checkActiveSubscription();

        if (!hasSubscription) return;
      }

      // Validate form after subscription check

      if (!validateForm()) return;

      if (
        profileStatus &&
        !["DRAFT", "REJECTED"].includes(
          profileStatus
        )
      ) {
        toast.error(
          "This profile cannot be edited in its current status."
        );

        return;
      }

      const payload = {
        bio: formData.bio.trim(),

        languages: formData.languages,

        interests: formData.interests,

        activities: formData.activities,

        hourlyRate: Number(formData.hourlyRate),
      };

      toastId = toast.loading(
        "Saving your draft..."
      );

      let response;

      if (hasExistingProfile) {
        response =
          await updateProfile.mutateAsync(payload);
      } else {
        response =
          await createProfile.mutateAsync(payload);
      }

      const saved =
        getProfileFromResponse(response);

      if (saved?.status) {
        setProfileStatus(saved.status);
      } else {
        setProfileStatus("DRAFT");
      }

      setHasExistingProfile(true);

      toast.success(
        "Your profile has been saved as a draft.",
        {
          id: toastId,
        }
      );

      setShowPreview(true);

      await refetchProfile();
    } catch (err) {
      // Backend subscription error handling

      if (isSubscriptionError(err)) {
        if (toastId) {
          toast.dismiss(toastId);
        }

        setShowSubscriptionPopup(true);

        return;
      }

      toast.error(
        getErrorMessage(
          err,
          "Unable to save your draft. Please try again."
        ),
        {
          id: toastId,
        }
      );
    } finally {
      actionLockRef.current = false;
    }
  };

  // ============================================
  // FINAL SUBMIT FOR APPROVAL
  // ============================================

  const handleFinalSubmit = async () => {
    if (isBusy || actionLockRef.current) return;

    if (!hasExistingProfile) {
      toast.error(
        "Please save your profile as a draft first."
      );

      return;
    }

    if (
      !["DRAFT", "REJECTED"].includes(
        profileStatus
      )
    ) {
      toast.error(
        "Your profile cannot be submitted in its current status."
      );

      return;
    }

    actionLockRef.current = true;

    let toastId;

    try {
      // Check subscription before final submission

      const hasSubscription =
        await checkActiveSubscription();

      if (!hasSubscription) return;

      toastId = toast.loading(
        "Submitting your profile..."
      );

      const response =
        await submitProfile.mutateAsync();

      setProfileStatus("PENDING");

      toast.success(
        response?.message ||
          "Your profile has been submitted for admin approval.",
        {
          id: toastId,
        }
      );

      await refetchProfile();
    } catch (err) {
      // Subscription expired or cancelled

      if (isSubscriptionError(err)) {
        if (toastId) {
          toast.dismiss(toastId);
        }

        setShowSubscriptionPopup(true);

        return;
      }

      toast.error(
        getErrorMessage(
          err,
          "Unable to submit your profile. Please try again."
        ),
        {
          id: toastId,
        }
      );
    } finally {
      actionLockRef.current = false;
    }
  };

  // ============================================
  // SUBSCRIPTION POPUP HANDLERS
  // ============================================

  const handleCloseSubscriptionPopup = () => {
    setShowSubscriptionPopup(false);
  };

  const handleSelectPlans = () => {
    setShowSubscriptionPopup(false);

    router.push("/buddy/my-subscription");
  };

  // ============================================
  // PREVIEW DATA
  // ============================================

  const previewData = useMemo(
    () => ({
      ...formData,

      hourlyRate: Number(
        formData.hourlyRate || 0
      ),
    }),
    [formData]
  );

  // ============================================
  // LOADING
  // ============================================

  if (isProfileLoading || !isInitialized) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600" />

          <p className="text-sm font-medium text-slate-500">
            Loading companion profile...
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // RESTRICT NON-EDITABLE STATUS
  // ============================================

  const isLocked = [
    "PENDING",
    "APPROVED",
    "SUSPENDED",
  ].includes(profileStatus);

  // ============================================
  // PROFILE PREVIEW
  // ============================================

  const renderPreview = () => (
    <section className="mt-8 space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Eye
              className="text-blue-600"
              size={22}
            />

            <h2 className="text-xl font-bold text-slate-900">
              Profile Preview
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Review your companion profile details.
          </p>
        </div>

        <StatusBadge
          status={profileStatus || "DRAFT"}
        />
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-32 bg-linear-to-r from-blue-600 via-blue-500 to-indigo-600 sm:h-40">
          <div className="absolute right-4 top-4 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            Buddy Companion
          </div>
        </div>

        <div className="px-5 py-6 sm:px-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Companion Profile
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Your companion introduction and
                preferences.
              </p>
            </div>

            <div>
              <p className="text-2xl font-extrabold text-blue-600">
                ₹{previewData.hourlyRate}

                <span className="text-xs font-medium text-slate-400">
                  /hour
                </span>
              </p>
            </div>
          </div>

          {/* About Me */}

          <div className="mt-7">
            <h4 className="font-bold text-slate-900">
              About Me
            </h4>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {previewData.bio}
            </p>
          </div>

          {/* Languages */}

          <div className="mt-6">
            <h4 className="mb-3 text-sm font-bold text-slate-900">
              Languages
            </h4>

            <div className="flex flex-wrap gap-2">
              {previewData.languages.map(
                (item, index) => (
                  <span
                    key={`${item}-${index}`}
                    className="rounded-full bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                  >
                    {item}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Interests */}

          <div className="mt-6">
            <h4 className="mb-3 text-sm font-bold text-slate-900">
              Interests
            </h4>

            <div className="flex flex-wrap gap-2">
              {previewData.interests.map(
                (item, index) => (
                  <span
                    key={`${item}-${index}`}
                    className="rounded-full bg-pink-50 px-3 py-2 text-xs font-semibold text-pink-700"
                  >
                    {item}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Activities */}

          <div className="mt-6">
            <h4 className="mb-3 text-sm font-bold text-slate-900">
              Activities
            </h4>

            <div className="flex flex-wrap gap-2">
              {previewData.activities.map(
                (item) => {
                  const activity =
                    ACTIVITY_OPTIONS.find(
                      (option) =>
                        option.value === item
                    );

                  return (
                    <span
                      key={item}
                      className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                    >
                      {activity?.label || item}
                    </span>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pending Status */}

      {profileStatus === "PENDING" && (
        <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <Clock
            className="mt-0.5 shrink-0 text-blue-600"
            size={22}
          />

          <div>
            <h4 className="font-bold text-slate-900">
              Profile Under Review
            </h4>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              Your companion profile has been
              submitted and is waiting for admin
              approval.
            </p>
          </div>
        </div>
      )}

      {/* Approved Status */}

      {profileStatus === "APPROVED" && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
          <CheckCircle2
            className="mt-0.5 shrink-0 text-emerald-600"
            size={22}
          />

          <div>
            <h4 className="font-bold text-slate-900">
              Profile Approved
            </h4>

            <p className="mt-1 text-sm text-slate-600">
              Your companion profile has been
              approved.
            </p>
          </div>
        </div>
      )}

      {/* Rejected Status */}

      {profileStatus === "REJECTED" && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-5">
          <AlertCircle
            className="mt-0.5 shrink-0 text-red-600"
            size={22}
          />

          <div>
            <h4 className="font-bold text-slate-900">
              Profile Rejected
            </h4>

            <p className="mt-1 text-sm text-slate-600">
              Please review your information, make
              the necessary changes and save your
              profile again.
            </p>
          </div>
        </div>
      )}

      {/* Suspended Status */}

      {profileStatus === "SUSPENDED" && (
        <div className="rounded-2xl border border-slate-200 bg-slate-100 p-5">
          <h4 className="font-bold text-slate-900">
            Profile Suspended
          </h4>

          <p className="mt-1 text-sm text-slate-600">
            Your companion profile is currently
            suspended. Please contact support for
            assistance.
          </p>
        </div>
      )}

      {/* Submit Profile */}

      {!isLocked && (
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              size={22}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <div>
              <h4 className="font-bold text-slate-900">
                Ready to submit?
              </h4>

              <p className="mt-1 text-sm leading-6 text-slate-600">
                Your profile will be sent to our
                admin team for review. Please
                ensure all information is correct.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setShowPreview(false);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Pencil size={16} />

              Edit Profile
            </button>

            {/* Submit for Approval Button */}

            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isBusy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCheckingSubscription ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Checking Subscription...
                </>
              ) : isSubmitting ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />

                  Submitting...
                </>
              ) : (
                <>
                  Submit for Approval

                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );

  // ============================================
  // MAIN PAGE
  // ============================================

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Subscription Required Popup */}

      <SubscriptionRequiredPopup
        isOpen={showSubscriptionPopup}
        onClose={handleCloseSubscriptionPopup}
        onSelectPlans={handleSelectPlans}
      />

      <div className="mx-auto max-w-4xl px-4 py-6 pb-28 sm:px-6 sm:py-10 md:pb-10">
        {/* Page Heading */}

        <div className="mb-7">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
          >
            <ArrowLeft size={17} />

            Back
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Become a Companion
            </h1>

            {profileStatus && (
              <StatusBadge
                status={profileStatus}
              />
            )}
          </div>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Create your companion profile and let
            people discover you for meaningful,
            friendly and non-sexual experiences.
          </p>
        </div>

        {/* Profile Error */}

        {isProfileError && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-800">
              Unable to load your saved profile.
            </p>

            <button
              type="button"
              onClick={async () => {
                const result =
                  await refetchProfile();

                if (result.isSuccess) {
                  setIsInitialized(false);
                }
              }}
              className="inline-flex items-center gap-2 text-sm font-bold text-amber-800"
            >
              <RefreshCw size={15} />

              Retry
            </button>
          </div>
        )}

        {/* Preview Mode */}

        {showPreview ? (
          renderPreview()
        ) : (
          <>
            {isLocked ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                <ShieldCheck
                  size={35}
                  className="mx-auto text-blue-600"
                />

                <h2 className="mt-3 text-lg font-bold text-slate-900">
                  Your profile is not editable
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Your profile is currently{" "}
                  {profileStatus}.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setShowPreview(true)
                  }
                  className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white"
                >
                  View Profile Preview
                </button>
              </div>
            ) : (
              <form
                noValidate
                onSubmit={handleSaveDraft}
                className="space-y-6"
              >
                {/* Basic Information */}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading
                    icon={UserRound}
                    title="About Yourself"
                    description="Tell people about your personality."
                    color="blue"
                  />

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label className={labelClass}>
                        Your Bio{" "}

                        <span className="text-red-500">
                          *
                        </span>
                      </label>

                      <span className="text-xs text-slate-400">
                        {formData.bio.length}/500
                      </span>
                    </div>

                    <textarea
                      value={formData.bio}
                      onChange={(e) =>
                        updateField(
                          "bio",
                          e.target.value.slice(
                            0,
                            500
                          )
                        )
                      }
                      placeholder="Tell people about your personality, hobbies and activities..."
                      rows={5}
                      maxLength={500}
                      className={`${inputClass} resize-none`}
                      required
                      disabled={isBusy}
                    />

                    <p className="mt-2 text-xs text-slate-400">
                      Minimum 30 characters and
                      maximum 500 characters.
                    </p>
                  </div>
                </section>

                {/* Languages */}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading
                    icon={Languages}
                    title="Languages"
                    description="Which languages can you speak?"
                    color="emerald"
                  />

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={languageInput}
                      onChange={(e) =>
                        setLanguageInput(
                          e.target.value
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();

                          addItem(
                            "languages",
                            languageInput
                          );

                          setLanguageInput("");
                        }
                      }}
                      placeholder="Enter a language"
                      className={inputClass}
                      disabled={isBusy}
                    />

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        addItem(
                          "languages",
                          languageInput
                        );

                        setLanguageInput("");
                      }}
                      className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Add Language
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {formData.languages.map(
                      (item, index) => (
                        <span
                          key={`${item}-${index}`}
                          className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
                        >
                          {item}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              removeItem(
                                "languages",
                                index
                              )
                            }
                            aria-label={`Remove ${item}`}
                          >
                            <X size={14} />
                          </button>
                        </span>
                      )
                    )}
                  </div>
                </section>

                {/* Interests */}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading
                    icon={Heart}
                    title="Your Interests"
                    description="Add things you enjoy doing."
                    color="pink"
                  />

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={interestInput}
                      onChange={(e) =>
                        setInterestInput(
                          e.target.value
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();

                          addItem(
                            "interests",
                            interestInput
                          );

                          setInterestInput("");
                        }
                      }}
                      placeholder="e.g. Travel, Music, Photography"
                      className={inputClass}
                      disabled={isBusy}
                    />

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        addItem(
                          "interests",
                          interestInput
                        );

                        setInterestInput("");
                      }}
                      className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Add Interest
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {formData.interests.map(
                      (item, index) => (
                        <span
                          key={`${item}-${index}`}
                          className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-2 text-sm font-medium text-pink-700"
                        >
                          {item}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              removeItem(
                                "interests",
                                index
                              )
                            }
                            aria-label={`Remove ${item}`}
                          >
                            <X size={14} />
                          </button>
                        </span>
                      )
                    )}
                  </div>
                </section>

                {/* Activities */}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading
                    icon={Sparkles}
                    title="Activities You Offer"
                    description="Select the activities you are comfortable with."
                    color="orange"
                  />

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {ACTIVITY_OPTIONS.map(
                      (activity) => {
                        const Icon =
                          activity.icon;

                        const selected =
                          formData.activities.includes(
                            activity.value
                          );

                        return (
                          <button
                            key={activity.value}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              toggleActivity(
                                activity.value
                              )
                            }
                            className={`relative flex flex-col items-center gap-3 rounded-2xl border p-4 transition ${
                              selected
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-slate-200 text-slate-500 hover:border-blue-300 hover:bg-slate-50"
                            }`}
                          >
                            {selected && (
                              <CheckCircle2
                                size={17}
                                className="absolute right-2 top-2 text-blue-600"
                              />
                            )}

                            <Icon size={24} />

                            <span className="text-xs font-semibold">
                              {activity.label}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Selected activities:{" "}
                    {formData.activities.length}
                  </p>
                </section>

                {/* Pricing */}

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading
                    icon={IndianRupee}
                    title="Pricing"
                    description="Set your hourly companion rate."
                    color="amber"
                  />

                  <div>
                    <label className={labelClass}>
                      Hourly Rate{" "}

                      <span className="text-red-500">
                        *
                      </span>
                    </label>

                    <div className="relative">
                      <IndianRupee
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={formData.hourlyRate}
                        onChange={(e) =>
                          updateField(
                            "hourlyRate",
                            e.target.value
                          )
                        }
                        placeholder="500"
                        className={`${inputClass} pl-11`}
                        required
                        disabled={isBusy}
                      />
                    </div>

                    <p className="mt-2 text-xs text-slate-400">
                      Your hourly rate will be
                      displayed on your public
                      companion profile.
                    </p>
                  </div>
                </section>

                {/* Community Guidelines */}

                <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <ShieldCheck
                    size={22}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Community Guidelines
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Buddy is a strictly non-sexual
                      companionship platform. Keep
                      your profile respectful,
                      authentic and appropriate.
                      All submitted profiles are
                      reviewed by our admin team.
                    </p>
                  </div>
                </div>

                {/* Form Actions */}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                  {/* Cancel Button */}

                  <button
                    type="button"
                    onClick={() =>
                      router.push("/buddy")
                    }
                    disabled={isBusy}
                    className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  {/* Save Draft Button */}

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCheckingSubscription ? (
                      <>
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />

                        Checking Subscription...
                      </>
                    ) : isSaving ? (
                      <>
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />

                        Saving Draft...
                      </>
                    ) : (
                      <>
                        <Save size={18} />

                        {hasExistingProfile
                          ? "Update Draft & Preview"
                          : "Save as Draft & Preview"}

                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </>
        )}

        {/* Draft Notice */}

        {!showPreview &&
          profileStatus === "DRAFT" && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <Clock
                size={19}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <p className="text-xs leading-5 text-amber-800">
                Your profile is saved as a draft.
                Complete your information and save
                it to review your preview.
              </p>
            </div>
          )}
      </div>
    </div>
  );
}
