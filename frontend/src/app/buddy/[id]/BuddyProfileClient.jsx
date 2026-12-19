
"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";

import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Heart,
  Languages,
  Star,
  CalendarDays,
  Loader2,
  Users,
  X,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Camera,
  Clock,
  ShieldCheck,
  Sparkles,
  Expand,
  ExternalLink,
  UserRound,
  Info,
  Crown,
  Image as ImageIcon,
} from "lucide-react";

import { usePublicCompanionById } from "@/hooks/useCompanion";
import { useCreateBooking } from "@/hooks/useBooking";
import apiClient from "@/lib/apiClient";

// ============================================
// DYNAMIC MAP COMPONENT
// ============================================

const LocationPicker = dynamic(
  () => import("@/components/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-75 items-center justify-center rounded-2xl bg-slate-100">
        <Loader2
          size={28}
          className="animate-spin text-blue-600"
        />
      </div>
    ),
  }
);

// ============================================
// HELPERS
// ============================================

const getProfile = (response) => {
  const data = response?.data;

  if (data?.data?.profile) return data.data.profile;

  if (data?.data?.companionProfile) {
    return data.data.companionProfile;
  }

  if (data?.data && !Array.isArray(data.data)) {
    return data.data;
  }

  if (data?.profile) return data.profile;

  if (data?.companionProfile) {
    return data.companionProfile;
  }

  if (data?.id && data?.user) return data;

  if (response?.id && response?.user) return response;

  return null;
};

const getLocalDate = () => {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatPrice = (price) => {
  return Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
};

const formatLabel = (value) => {
  return String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getImageUrl = (image) => {
  if (typeof image === "string") return image.trim();

  return (
    image?.url ||
    image?.secure_url ||
    image?.imageUrl ||
    null
  );
};

const getErrorMessage = (error) => {
  const message = error?.response?.data?.message;

  if (error?.code === "ERR_NETWORK") {
    return "Network error. Please check your internet connection.";
  }

  if (
    error?.code === "ECONNABORTED" ||
    error?.code === "ETIMEDOUT"
  ) {
    return "Request timed out. Please try again.";
  }

  if (error?.response?.status >= 500) {
    return "Unable to create booking. Please try again.";
  }

  if (Array.isArray(message)) {
    return message.join(". ");
  }

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  return error?.message || "Unable to create booking.";
};

// ============================================
// REUSABLE STYLES
// ============================================

const inputClass =
  "min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:text-sm";

const durationOptions = [
  { label: "1 Hour", value: "60" },
  { label: "2 Hours", value: "120" },
  { label: "3 Hours", value: "180" },
  { label: "4 Hours", value: "240" },
  { label: "5 Hours", value: "300" },
  { label: "6 Hours", value: "360" },
];

// ============================================
// MAIN PAGE
// ============================================

export default function CompanionDetailPage() {
  const params = useParams();
  const id = params.id;

  // GALLERY STATES

  const [activePhoto, setActivePhoto] = useState(0);
  const [showGallery, setShowGallery] = useState(false);

  // BOOKING STATES

  const [showBookingForm, setShowBookingForm] =
    useState(false);

  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");

  const [durationMinutes, setDurationMinutes] =
    useState("120");

  const [meetingLocation, setMeetingLocation] =
    useState("");

  const [customerNote, setCustomerNote] = useState("");

  // ============================================
  // SUBSCRIPTION STATES
  // ============================================

  const [
    showSubscriptionModal,
    setShowSubscriptionModal,
  ] = useState(false);

  const [
    isCheckingSubscription,
    setIsCheckingSubscription,
  ] = useState(false);

  const [subscriptionReason, setSubscriptionReason] =
    useState("");

  const subscriptionCheckRef = useRef(false);

  const subscriptionDialogRef = useRef(null);

  // MAP STATES

  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [showMap, setShowMap] = useState(false);

  const [draftLocation, setDraftLocation] =
    useState(null);

  // API HOOKS

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = usePublicCompanionById(id, {
    enabled:
      Boolean(id) &&
      id !== "undefined" &&
      id !== "null",
  });

  const {
    mutate: createBooking,
    isPending: isBookingPending,
  } = useCreateBooking();

  const companion = getProfile(data);

  // ==========================================
  // PROFILE DATA
  // ==========================================

  const companionUser = companion?.user || {};

  const displayName =
    companionUser.name ||
    companion?.displayName ||
    "Companion";

  const profilePhoto = getImageUrl(
    companionUser.profilePhoto ||
      companion?.profilePhoto
  );

  const gender =
    companionUser.gender ||
    companion?.gender ||
    null;

  const city =
    companionUser.city ||
    companion?.city ||
    null;

  const state =
    companionUser.state ||
    companion?.state ||
    null;

  const location =
    [city, state].filter(Boolean).join(", ") ||
    "Location not specified";

  const galleryPhotos = Array.isArray(
    companionUser.galleryPhotos
  )
    ? companionUser.galleryPhotos
    : [];

  const gallery = Array.isArray(companion?.gallery)
    ? companion.gallery
    : [];

  const activities = Array.isArray(companion?.activities)
    ? companion.activities
    : [];

  const languages = Array.isArray(companion?.languages)
    ? companion.languages
    : [];

  const interests = Array.isArray(companion?.interests)
    ? companion.interests
    : [];

  const photos = [
    ...new Set(
      [profilePhoto, ...galleryPhotos, ...gallery]
        .map(getImageUrl)
        .filter(Boolean)
    ),
  ];

  const currentPhotoIndex = Math.min(
    activePhoto,
    Math.max(0, photos.length - 1)
  );

  const hourlyRate = Number(companion?.hourlyRate || 0);

  const estimatedAmount =
    hourlyRate * (Number(durationMinutes) / 60);

  const hasLocation =
    latitude !== null && longitude !== null;

  // ==========================================
  // GALLERY CONTROLS
  // ==========================================

  const nextPhoto = () => {
    if (photos.length < 2) return;

    setActivePhoto(
      (previous) => (previous + 1) % photos.length
    );
  };

  const previousPhoto = () => {
    if (photos.length < 2) return;

    setActivePhoto(
      (previous) =>
        (previous - 1 + photos.length) % photos.length
    );
  };

  // ==========================================
  // CHECK SUBSCRIPTION BEFORE BOOKING
  // ==========================================

  const handleOpenBooking = async () => {
    if (
      subscriptionCheckRef.current ||
      isBookingPending
    ) {
      return;
    }

    subscriptionCheckRef.current = true;

    setIsCheckingSubscription(true);
    setSubscriptionReason("");

    try {
      const settingResponse = await apiClient.get(
        "/plans/subscription-setting"
      );
      const settingRequired =
        settingResponse?.data?.data?.required === true;

      if (!settingRequired) {
        setShowSubscriptionModal(false);
        setShowBookingForm(true);
        return;
      }

      const { data: response } = await apiClient.get(
        "/subscriptions/check-booking"
      );

      const permission = response?.data;

      if (
        response?.success !== true ||
        typeof permission?.allowed !== "boolean"
      ) {
        throw new Error(
          "Unable to verify your subscription."
        );
      }

      // NO SUBSCRIPTION / EXPIRED / LIMIT REACHED

      if (!permission.allowed) {
        setSubscriptionReason(
          permission.reason ||
            "You need an active subscription plan to book a companion."
        );

        setShowBookingForm(false);
        setShowSubscriptionModal(true);

        return;
      }

      // ACTIVE SUBSCRIPTION WITH AVAILABLE BOOKINGS

      setShowSubscriptionModal(false);
      setShowBookingForm(true);
    } catch (error) {
      const message = error?.response?.data?.message;

      toast.error(
        error?.code === "ERR_NETWORK"
          ? "Network error. Please check your internet connection."
          : typeof message === "string" && message.trim()
            ? message
            : error?.response?.status >= 500
              ? "Unable to check subscription. Please try again."
              : error?.message ||
                "Unable to check your subscription.",
        {
          id: "subscription-check-error",
        }
      );
    } finally {
      subscriptionCheckRef.current = false;
      setIsCheckingSubscription(false);
    }
  };

  // CLOSE SUBSCRIPTION POPUP

  const handleCloseSubscriptionModal = () => {
    setShowSubscriptionModal(false);
  };

  // ==========================================
  // BOOKING FORM CONTROLS
  // ==========================================

  const handleCloseBooking = () => {
    if (isBookingPending) return;

    setShowBookingForm(false);
    setShowMap(false);
    setDraftLocation(null);
  };

  // ==========================================
  // MODAL SCROLL LOCK
  // ==========================================

  useEffect(() => {
    if (
      !showBookingForm &&
      !showGallery &&
      !showSubscriptionModal
    ) {
      return;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (showSubscriptionModal) {
          setShowSubscriptionModal(false);
        } else if (showGallery) {
          setShowGallery(false);
        } else if (!isBookingPending) {
          setShowBookingForm(false);
          setShowMap(false);
          setDraftLocation(null);
        }
      }

      if (showGallery && photos.length > 1) {
        if (event.key === "ArrowRight") {
          setActivePhoto(
            (previous) =>
              (previous + 1) % photos.length
          );
        }

        if (event.key === "ArrowLeft") {
          setActivePhoto(
            (previous) =>
              (previous - 1 + photos.length) %
              photos.length
          );
        }
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    showBookingForm,
    showGallery,
    showSubscriptionModal,
    isBookingPending,
    photos.length,
  ]);

  // SUBSCRIPTION POPUP KEYBOARD ACCESSIBILITY

  useEffect(() => {
    if (!showSubscriptionModal) return;

    const previousElement = document.activeElement;

    const dialog = subscriptionDialogRef.current;

    dialog?.focus();

    const handleTab = (event) => {
      if (event.key !== "Tab") return;

      const elements = dialog?.querySelectorAll(
        'button:not([disabled]), a[href]'
      );

      if (!elements?.length) return;

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (
        event.shiftKey &&
        (
          document.activeElement === first ||
          document.activeElement === dialog
        )
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleTab);

    return () => {
      window.removeEventListener("keydown", handleTab);
      previousElement?.focus();
    };
  }, [showSubscriptionModal]);

  useEffect(() => {
    setActivePhoto(0);
    setShowGallery(false);
    setShowSubscriptionModal(false);
  }, [id]);

  // ==========================================
  // MAP HANDLERS
  // ==========================================

  const handleOpenMap = () => {
    setDraftLocation(
      hasLocation ? { latitude, longitude } : null
    );

    setShowMap(true);
  };

  const handleLocationSelect = (location) => {
    setDraftLocation(location);
  };

  const handleConfirmLocation = () => {
    if (
      !draftLocation ||
      draftLocation.latitude == null ||
      draftLocation.longitude == null
    ) {
      toast.error("Please select a location on the map.");
      return;
    }

    const lat = Number(draftLocation.latitude);
    const lng = Number(draftLocation.longitude);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      toast.error("Invalid location. Please select again.");
      return;
    }

    setLatitude(lat);
    setLongitude(lng);

    setShowMap(false);
    setDraftLocation(null);

    toast.success("Meeting location selected.");
  };

  const handleCloseMap = () => {
    setShowMap(false);
    setDraftLocation(null);
  };

  const handleRemoveLocation = () => {
    setLatitude(null);
    setLongitude(null);
    setDraftLocation(null);
    setShowMap(false);

    toast.success("Location removed.");
  };

  // ==========================================
  // FORM VALIDATION
  // ==========================================

  const handleInvalid = (event) => {
    event.preventDefault();

    const field = event.target;

    const firstInvalid =
      field.form?.querySelector(":invalid");

    if (firstInvalid && firstInvalid !== field) {
      return;
    }

    toast.error(field.validationMessage, {
      id: "booking-validation",
    });

    field.focus();
  };

  // ==========================================
  // CREATE BOOKING
  // ==========================================

  const handleBookingSubmit = (event) => {
    event.preventDefault();

    if (isBookingPending) return;

    if (showMap) {
      toast.error("Please confirm or close the map.");
      return;
    }

    if (
      !bookingDate ||
      !bookingTime ||
      !meetingLocation.trim()
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (!companion?.id) {
      toast.error("Companion profile is unavailable.");
      return;
    }

    const startsAt = new Date(
      `${bookingDate}T${bookingTime}`
    );

    if (Number.isNaN(startsAt.getTime())) {
      toast.error("Please select a valid date and time.");
      return;
    }

    if (startsAt <= new Date()) {
      toast.error("Please select a future date and time.");
      return;
    }

    const payload = {
      companionProfileId: companion.id,
      startsAt: startsAt.toISOString(),
      durationMinutes: Number(durationMinutes),
      meetingLocation: meetingLocation.trim(),
      customerNote: customerNote.trim(),
      latitude,
      longitude,
    };

    const toastId = toast.loading(
      "Creating your booking..."
    );

    createBooking(payload, {
      onSuccess: () => {
        toast.success(
          (t) => (
            <div>
              <p className="font-semibold">
                Booking request submitted successfully.
              </p>

              <Link
                href="/buddy/bookings"
                onClick={() => toast.dismiss(t.id)}
                className="mt-2 inline-block text-xs font-semibold underline"
              >
                View My Bookings
              </Link>
            </div>
          ),
          { id: toastId }
        );

        setShowBookingForm(false);
        setBookingDate("");
        setBookingTime("");
        setDurationMinutes("120");
        setMeetingLocation("");
        setCustomerNote("");
        setLatitude(null);
        setLongitude(null);
        setShowMap(false);
        setDraftLocation(null);
      },

      onError: (error) => {
        toast.error(getErrorMessage(error), {
          id: toastId,
        });
      },
    });
  };

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (
    isLoading &&
    id !== "undefined" &&
    id !== "null"
  ) {
    return <ProfileSkeleton />;
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (
    isError ||
    !companion ||
    id === "undefined" ||
    id === "null"
  ) {
    return (
      <main className="bg-[#F6F8FC] px-4 py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-300">
            <Users size={36} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Companion not found
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            This profile is unavailable or could not be
            loaded. Please try again.
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Try Again
          </button>

          <Link
            href="/buddy/companions"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-600"
          >
            <ArrowLeft size={17} />
            Explore Companions
          </Link>

        </div>
      </main>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <main className="overflow-x-clip bg-[#F6F8FC] pb-0">

      <div className="mx-auto max-w-7xl px-3 pt-4 pb-2 sm:px-6 sm:pt-7 sm:pb-2 lg:px-8">

        {/* TOP NAVIGATION */}

        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">

          <Link
            href="/buddy/companions"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 transition hover:text-blue-600 sm:text-sm"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
              <ArrowLeft size={17} />
            </span>

            Back to Companions
          </Link>

          <span className="hidden text-xs text-slate-400 sm:block">
            Companion Profile
          </span>

        </div>

        {/* MAIN GRID */}

        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">

          {/* LEFT CONTENT */}

          <div className="min-w-0 space-y-4 sm:space-y-5">

            {/* PROFILE GALLERY */}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:rounded-3xl">

              <div className="p-2 sm:p-3">

                <div className="relative aspect-[4/4.3] overflow-hidden rounded-xl bg-slate-100 min-[480px]:aspect-4/3 sm:aspect-16/10 sm:rounded-2xl">

                  {photos.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowGallery(true)}
                      aria-label="Open full-screen gallery"
                      className="absolute inset-0 h-full w-full"
                    >
                      <ProfileImage
                        key={photos[currentPhotoIndex]}
                        src={photos[currentPhotoIndex]}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex h-full items-center justify-center bg-linear-to-br from-blue-100 to-indigo-100">
                      <UserRound
                        size={100}
                        strokeWidth={1}
                        className="text-blue-300"
                      />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-black/10" />

                  {/* APPROVED PROFILE */}

                  {companion.status === "APPROVED" && (
                    <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-[10px] font-bold text-emerald-700 shadow-sm sm:left-5 sm:top-5 sm:text-xs">
                      <ShieldCheck size={15} />
                      Approved Profile
                    </div>
                  )}

                  {/* EXPAND IMAGE */}

                  {photos.length > 0 && (
                    <button
                      type="button"
                      aria-label="Expand photo"
                      onClick={() => setShowGallery(true)}
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-black/25 text-white backdrop-blur-md sm:right-5 sm:top-5"
                    >
                      <Expand size={19} />
                    </button>
                  )}

                  {/* GALLERY NAVIGATION */}

                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={previousPhoto}
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md transition hover:bg-black/50"
                      >
                        <ChevronLeft size={23} />
                      </button>

                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={nextPhoto}
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md transition hover:bg-black/50"
                      >
                        <ChevronRight size={23} />
                      </button>
                    </>
                  )}

                  {/* IMAGE BOTTOM INFORMATION */}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">

                    <div className="min-w-0">

                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-blue-200 sm:text-xs">
                        Buddy Companion
                      </p>

                      <h1 className="wrap-break-word text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                        {displayName}
                      </h1>

                      <div className="mt-2 flex items-center gap-1.5 text-xs text-white/85 sm:text-sm">
                        <MapPin
                          size={15}
                          className="shrink-0"
                        />
                        <span>{location}</span>
                      </div>

                    </div>

                    {photos.length > 0 && (
                      <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/30 px-3 py-2 text-[11px] font-medium text-white backdrop-blur-md">
                        <Camera size={14} />
                        {currentPhotoIndex + 1}/
                        {photos.length}
                      </div>
                    )}

                  </div>

                </div>

                {/* GALLERY THUMBNAILS */}

                {photos.length > 1 && (
                  <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden sm:gap-3">

                    {photos.map((photo, index) => (
                      <button
                        key={`${photo}-${index}`}
                        type="button"
                        aria-label={`View photo ${index + 1}`}
                        aria-pressed={
                          currentPhotoIndex === index
                        }
                        onClick={() =>
                          setActivePhoto(index)
                        }
                        className={`relative h-19 w-19 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-24 ${
                          currentPhotoIndex === index
                            ? "border-blue-600 ring-2 ring-blue-100"
                            : "border-transparent opacity-75 hover:opacity-100"
                        }`}
                      >
                        <ProfileImage
                          src={photo}
                          alt={`Gallery photo ${index + 1}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />

                        {currentPhotoIndex === index && (
                          <div className="absolute bottom-1 right-1 rounded-full bg-blue-600 p-1 text-white">
                            <CheckCircle2 size={12} />
                          </div>
                        )}

                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => setShowGallery(true)}
                      className="flex h-19 w-19 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 sm:h-24 sm:w-24"
                    >
                      <ImageIcon size={20} />

                      <span className="text-[10px] font-semibold">
                        View All
                      </span>
                    </button>

                  </div>
                )}

              </div>

              {/* PROFILE QUICK INFORMATION */}

              <div className="border-t border-slate-100 px-4 py-4 sm:px-6 sm:py-5">

                <div className="flex flex-wrap items-center gap-2">

                  {gender && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                      <UserRound size={14} />
                      {formatLabel(gender)}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                    <Heart size={14} />
                    Companion
                  </span>

                  {languages.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                      <Languages size={14} />
                      {languages.length} Languages
                    </span>
                  )}

                  {activities.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                      <Sparkles size={14} />
                      {activities.length} Activities
                    </span>
                  )}

                </div>

              </div>

            </section>

            {/* ================================= */}
            {/* BOOK THIS COMPANION CARD */}
            {/* ================================= */}

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Hourly Rate
                  </p>

                  <div className="mt-1 flex items-baseline gap-1">

                    <span className="text-3xl font-extrabold text-slate-900">
                      ₹{formatPrice(hourlyRate)}
                    </span>

                    <span className="text-sm text-slate-500">
                      / hour
                    </span>

                  </div>
                </div>

                {/* BOOKING BUTTON WITH SUBSCRIPTION CHECK */}

                <button
                  type="button"
                  onClick={handleOpenBooking}
                  disabled={
                    isCheckingSubscription ||
                    isBookingPending
                  }
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isCheckingSubscription ? (
                    <>
                      <Loader2
                        size={19}
                        className="shrink-0 animate-spin"
                      />
                      Checking Subscription...
                    </>
                  ) : (
                    <>
                      <CalendarDays
                        size={19}
                        className="shrink-0"
                      />

                      Book This Companion

                      <ArrowRight
                        size={17}
                        className="shrink-0"
                      />
                    </>
                  )}
                </button>

              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">

                <ShieldCheck
                  size={16}
                  className="shrink-0 text-emerald-600"
                />

                <p className="text-xs leading-5 text-slate-500">
                  Your booking is subject to companion approval.
                </p>

              </div>

            </section>

            {/* ABOUT SECTION */}

            <SectionCard
              icon={UserRound}
              title="About Me"
              subtitle={`Get to know ${displayName}`}
            >
              <p className="whitespace-pre-line wrap-break-word text-sm leading-7 text-slate-600 sm:text-[15px]">
                {companion.bio ||
                  "No description available."}
              </p>
            </SectionCard>

            {/* ACTIVITIES */}

            <SectionCard
              icon={Sparkles}
              title="Activities I Enjoy"
              subtitle="Things we can do together"
            >
              {activities.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">

                  {activities.map((activity, index) => (
                    <div
                      key={`${activity}-${index}`}
                      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                        <Sparkles size={17} />
                      </div>

                      <span className="min-w-0 wrap-break-word text-xs font-semibold text-slate-700 sm:text-sm">
                        {formatLabel(activity)}
                      </span>
                    </div>
                  ))}

                </div>
              ) : (
                <EmptyDetails text="No activities added." />
              )}
            </SectionCard>

            {/* LANGUAGES AND INTERESTS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">

              <SectionCard
                icon={Languages}
                title="Languages"
                subtitle="Communication preferences"
              >
                {languages.length > 0 ? (
                  <div className="flex flex-wrap gap-2">

                    {languages.map((language, index) => (
                      <span
                        key={`${language}-${index}`}
                        className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 sm:text-sm"
                      >
                        {formatLabel(language)}
                      </span>
                    ))}

                  </div>
                ) : (
                  <EmptyDetails text="No languages added." />
                )}
              </SectionCard>

              <SectionCard
                icon={Star}
                title="Interests"
                subtitle="Things I am passionate about"
              >
                {interests.length > 0 ? (
                  <div className="flex flex-wrap gap-2">

                    {interests.map((interest, index) => (
                      <span
                        key={`${interest}-${index}`}
                        className="rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 sm:text-sm"
                      >
                        {formatLabel(interest)}
                      </span>
                    ))}

                  </div>
                ) : (
                  <EmptyDetails text="No interests added." />
                )}
              </SectionCard>

            </div>

            {/* SAFETY INFORMATION */}

            <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
                <ShieldCheck size={22} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Safe & Respectful Experiences
                </h3>

                <p className="mt-1 text-xs leading-6 text-slate-500 sm:text-sm">
                  Buddy is for friendly, consensual,
                  non-sexual companionship. Respect personal
                  boundaries and choose a safe public
                  meeting location.
                </p>
              </div>

            </div>

          </div>

          {/* ================================== */}
          {/* DESKTOP BOOKING SIDEBAR */}
          {/* ================================== */}

          <aside className="sticky top-6 hidden min-w-0 space-y-4 lg:block">

            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

              <div className="bg-linear-to-br from-blue-600 to-indigo-700 p-6 text-white">

                <div className="flex items-center gap-3">

                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white/40 bg-white/10">
                    <ProfileImage
                      src={profilePhoto}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">

                    <p className="text-xs text-blue-100">
                      Book your experience with
                    </p>

                    <h2 className="mt-1 truncate text-lg font-bold">
                      {displayName}
                    </h2>

                  </div>

                </div>

                <div className="mt-6">

                  <p className="text-xs font-medium text-blue-100">
                    Hourly Rate
                  </p>

                  <div className="mt-1 flex items-baseline gap-1">

                    <span className="text-4xl font-extrabold tracking-tight">
                      ₹{formatPrice(hourlyRate)}
                    </span>

                    <span className="text-sm text-blue-100">
                      / hour
                    </span>

                  </div>

                </div>

              </div>

              <div className="space-y-5 p-5">

                <div className="space-y-4">

                  <BookingFeature
                    icon={CalendarDays}
                    title="Choose your date"
                    description="Select your preferred meeting date."
                  />

                  <BookingFeature
                    icon={Clock}
                    title="Flexible duration"
                    description="Choose between 1 and 6 hours."
                  />

                  <BookingFeature
                    icon={MapPin}
                    title="Your meeting location"
                    description="Choose a mutually suitable meeting point."
                  />

                </div>

                <div className="border-t border-slate-100" />

                {/* DESKTOP BOOKING BUTTON */}

                <button
                  type="button"
                  onClick={handleOpenBooking}
                  disabled={
                    isCheckingSubscription ||
                    isBookingPending
                  }
                  className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCheckingSubscription ? (
                    <>
                      <Loader2
                        size={19}
                        className="animate-spin"
                      />

                      Checking Subscription...
                    </>
                  ) : (
                    <>
                      <CalendarDays size={19} />

                      Book This Companion

                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                <p className="text-center text-[11px] leading-5 text-slate-400">
                  Your booking is subject to companion
                  approval.
                </p>

              </div>

            </div>

            {/* BOOKING PROCESS */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5">

              <h3 className="text-sm font-bold text-slate-900">
                How booking works
              </h3>

              <div className="mt-4 space-y-4">

                {[
                  "Choose your date and meeting point",
                  "Send a booking request",
                  "Wait for companion confirmation",
                ].map((step, index) => (
                  <div
                    key={step}
                    className="flex items-center gap-3"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                      {index + 1}
                    </span>

                    <p className="text-xs leading-5 text-slate-600">
                      {step}
                    </p>
                  </div>
                ))}

              </div>

            </div>

          </aside>

        </div>

      </div>

      {/* ====================================== */}
      {/* SUBSCRIPTION REQUIRED POPUP - NEW */}
      {/* ====================================== */}

      {showSubscriptionModal && (
        <div className="fixed inset-0 z-10000 flex items-center justify-center p-4 sm:p-6">

          {/* BACKDROP */}

          <div
            aria-hidden="true"
            onClick={handleCloseSubscriptionModal}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* POPUP CONTENT */}

          <div
            ref={subscriptionDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-title"
            aria-describedby="subscription-description"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl outline-none"
          >

            {/* TOP DESIGN */}

            <div className="relative overflow-hidden bg-linear-to-br from-blue-600 to-indigo-700 px-5 pb-12 pt-8 text-center text-white">

              <div className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rounded-full bg-white/10" />

              <div className="pointer-events-none absolute -bottom-20 -right-10 h-48 w-48 rounded-full bg-white/10" />

              {/* CLOSE BUTTON */}

              <button
                type="button"
                aria-label="Close subscription popup"
                onClick={handleCloseSubscriptionModal}
                className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X size={19} />
              </button>

              {/* CROWN ICON */}

              <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-white/15 shadow-lg backdrop-blur-sm">

                <Crown
                  size={40}
                  strokeWidth={1.8}
                />

                <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-blue-600 bg-white text-blue-600">
                  <ShieldCheck size={17} />
                </div>

              </div>

              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
                Buddy Membership
              </p>

              <h2
                id="subscription-title"
                className="mt-2 text-xl font-extrabold sm:text-2xl"
              >
                Subscription Required
              </h2>

            </div>

            {/* POPUP BODY */}

            <div className="relative -mt-5 rounded-t-3xl bg-white px-5 pb-6 pt-6 sm:px-7">

              <p
                id="subscription-description"
                className="text-center text-sm leading-6 text-slate-500"
              >
                You need an active subscription plan with
                available bookings to book this companion.
                Please select a plan to continue.
              </p>

              {/* BACKEND REASON */}

              {subscriptionReason && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">

                  <Info
                    size={18}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />

                  <p className="text-xs font-semibold leading-5 text-amber-700">
                    {subscriptionReason}
                  </p>

                </div>
              )}

              {/* SUBSCRIPTION BENEFITS */}

              <div className="mt-5 space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">

                <div className="flex items-center gap-3">
                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-blue-600"
                  />

                  <span className="text-xs font-medium text-slate-600 sm:text-sm">
                    Unlock companion bookings
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-blue-600"
                  />

                  <span className="text-xs font-medium text-slate-600 sm:text-sm">
                    Choose a plan that suits you
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-blue-600"
                  />

                  <span className="text-xs font-medium text-slate-600 sm:text-sm">
                    Access your membership benefits
                  </span>
                </div>

              </div>

              {/* SELECT PLANS BUTTON */}

              <Link
                href="/buddy/my-subscription"
                onClick={handleCloseSubscriptionModal}
                className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:opacity-90 active:scale-[0.98]"
              >
                <Crown size={19} />

                Select Plans

                <ArrowRight size={18} />
              </Link>

              {/* MAYBE LATER BUTTON */}

              <button
                type="button"
                onClick={handleCloseSubscriptionModal}
                className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              >
                Maybe Later
              </button>

            </div>

          </div>

        </div>
      )}

      {/* ====================================== */}
      {/* FULL SCREEN GALLERY */}
      {/* ====================================== */}

      {showGallery && photos.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Profile photo gallery"
          className="fixed inset-0 z-9998 flex flex-col bg-slate-950"
        >

          {/* GALLERY HEADER */}

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-4 text-white sm:px-6">

            <div className="min-w-0">

              <h2 className="truncate text-sm font-bold sm:text-lg">
                {displayName}
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Photo {currentPhotoIndex + 1} of{" "}
                {photos.length}
              </p>

            </div>

            <button
              type="button"
              autoFocus
              aria-label="Close gallery"
              onClick={() => setShowGallery(false)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X size={23} />
            </button>

          </div>

          {/* FULL IMAGE */}

          <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-8">

            <ProfileImage
              key={photos[currentPhotoIndex]}
              src={photos[currentPhotoIndex]}
              alt={`${displayName} photo`}
              className="max-h-full max-w-full rounded-lg object-contain"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={previousPhoto}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md hover:bg-black/60 sm:left-8"
                >
                  <ChevronLeft size={25} />
                </button>

                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={nextPhoto}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md hover:bg-black/60 sm:right-8"
                >
                  <ChevronRight size={25} />
                </button>
              </>
            )}

          </div>

          {/* FULL GALLERY THUMBNAILS */}

          <div className="shrink-0 border-t border-white/10 px-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">

            <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden">

              {photos.map((photo, index) => (
                <button
                  key={`${photo}-${index}`}
                  type="button"
                  aria-label={`View photo ${index + 1}`}
                  aria-pressed={
                    currentPhotoIndex === index
                  }
                  onClick={() => setActivePhoto(index)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 sm:h-20 sm:w-20 ${
                    currentPhotoIndex === index
                      ? "border-blue-500 opacity-100"
                      : "border-transparent opacity-50 hover:opacity-100"
                  }`}
                >
                  <ProfileImage
                    src={photo}
                    alt={`Photo ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}

            </div>

          </div>

        </div>
      )}

      {/* ====================================== */}
      {/* BOOKING MODAL / MOBILE BOTTOM SHEET */}
      {/* ====================================== */}

      {showBookingForm && (
        <div className="fixed inset-0 z-9999 flex items-end justify-center sm:items-center sm:p-5">

          {/* MODAL BACKDROP */}

          <button
            type="button"
            aria-label="Close booking form"
            disabled={isBookingPending}
            onClick={handleCloseBooking}
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          {/* BOOKING MODAL */}

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            className="relative flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl"
          >

            {/* MOBILE HANDLE */}

            <div className="flex shrink-0 justify-center pt-3 sm:hidden">
              <div className="h-1.5 w-10 rounded-full bg-slate-200" />
            </div>

            {/* BOOKING HEADER */}

            <div className="shrink-0 border-b border-slate-100 px-4 py-4 sm:px-6">

              <div className="flex items-center justify-between gap-3">

                <div className="flex min-w-0 items-center gap-3">

                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-blue-50 sm:h-14 sm:w-14">
                    <ProfileImage
                      src={profilePhoto}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">

                    <h2
                      id="booking-title"
                      className="truncate text-lg font-extrabold text-slate-900 sm:text-xl"
                    >
                      Book {displayName}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      ₹{formatPrice(hourlyRate)} / hour
                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  autoFocus
                  aria-label="Close booking"
                  disabled={isBookingPending}
                  onClick={handleCloseBooking}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-50"
                >
                  <X size={20} />
                </button>

              </div>

            </div>

            {/* BOOKING FORM */}

            <form
              onSubmit={handleBookingSubmit}
              onInvalid={handleInvalid}
              className="flex min-h-0 flex-1 flex-col"
            >

              {/* SCROLLABLE FORM CONTENT */}

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">

                <fieldset
                  disabled={isBookingPending}
                  className="min-w-0 space-y-6 disabled:opacity-70"
                >

                  {/* STEP 1 - DATE AND TIME */}

                  <div>

                    <FormSectionHeading
                      number="01"
                      title="Choose Date & Time"
                      description="When would you like to meet?"
                    />

                    <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">

                      <div className="min-w-0">

                        <label
                          htmlFor="booking-date"
                          className="mb-2 block text-xs font-semibold text-slate-700"
                        >
                          Booking Date *
                        </label>

                        <input
                          id="booking-date"
                          type="date"
                          required
                          min={getLocalDate()}
                          value={bookingDate}
                          onChange={(event) =>
                            setBookingDate(event.target.value)
                          }
                          className={inputClass}
                        />

                      </div>

                      <div className="min-w-0">

                        <label
                          htmlFor="booking-time"
                          className="mb-2 block text-xs font-semibold text-slate-700"
                        >
                          Booking Time *
                        </label>

                        <input
                          id="booking-time"
                          type="time"
                          required
                          value={bookingTime}
                          onChange={(event) =>
                            setBookingTime(event.target.value)
                          }
                          className={inputClass}
                        />

                      </div>

                    </div>

                  </div>

                  <div className="border-t border-slate-100" />

                  {/* STEP 2 - DURATION */}

                  <div>

                    <FormSectionHeading
                      number="02"
                      title="Select Duration"
                      description="How much time would you like to spend?"
                    />

                    <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">

                      {durationOptions.map((option) => {
                        const selected =
                          durationMinutes === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setDurationMinutes(option.value)
                            }
                            className={`relative flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3.5 transition sm:rounded-2xl sm:py-4 ${
                              selected
                                ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                                : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                            }`}
                          >

                            {selected && (
                              <CheckCircle2
                                size={13}
                                className="absolute right-1.5 top-1.5 text-blue-600"
                              />
                            )}

                            <Clock
                              size={19}
                              className={
                                selected
                                  ? "text-blue-600"
                                  : "text-slate-400"
                              }
                            />

                            <span
                              className={`text-xs font-bold sm:text-sm ${
                                selected
                                  ? "text-blue-700"
                                  : "text-slate-700"
                              }`}
                            >
                              {option.label}
                            </span>

                            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                              ₹
                              {formatPrice(
                                hourlyRate *
                                  (Number(option.value) / 60)
                              )}
                            </span>

                          </button>
                        );
                      })}

                    </div>

                  </div>

                  <div className="border-t border-slate-100" />

                  {/* STEP 3 - MEETING LOCATION */}

                  <div>

                    <FormSectionHeading
                      number="03"
                      title="Meeting Location"
                      description="Choose a suitable public meeting point."
                    />

                    <div className="mt-4">

                      <label
                        htmlFor="meeting-location"
                        className="mb-2 block text-xs font-semibold text-slate-700"
                      >
                        Meeting Address *
                      </label>

                      <div className="relative">

                        <MapPin
                          size={18}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="meeting-location"
                          type="text"
                          required
                          maxLength={255}
                          value={meetingLocation}
                          onChange={(event) =>
                            setMeetingLocation(
                              event.target.value
                            )
                          }
                          placeholder="Cafe, mall or meeting address"
                          className={`${inputClass} pl-10`}
                        />

                      </div>

                    </div>

                    {/* MAP LOCATION PICKER */}

                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">

                      <div className="flex items-start gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                          <MapPin size={21} />
                        </div>

                        <div className="min-w-0">

                          <h3 className="text-sm font-bold text-slate-800">
                            Pin your meeting location
                          </h3>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            Select the exact location on the
                            map to make meeting easier.
                            Optional.
                          </p>

                        </div>

                      </div>

                      {!showMap && (
                        <button
                          type="button"
                          onClick={handleOpenMap}
                          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-3 text-xs font-bold text-blue-600 transition hover:bg-blue-50 sm:text-sm"
                        >
                          <MapPin size={17} />

                          {hasLocation
                            ? "Change Location"
                            : "Select Location on Map"}
                        </button>
                      )}

                      {/* MAP */}

                      {showMap && (
                        <div className="mt-4 space-y-3">

                          <div className="flex items-center justify-between gap-2">

                            <h3 className="text-xs font-bold text-slate-800 sm:text-sm">
                              Choose Meeting Point
                            </h3>

                            <button
                              type="button"
                              aria-label="Close map"
                              onClick={handleCloseMap}
                              className="rounded-lg bg-white p-2 text-slate-500"
                            >
                              <X size={17} />
                            </button>

                          </div>

                          <div className="relative isolate z-0 overflow-hidden rounded-xl">

                            <LocationPicker
                              latitude={
                                draftLocation?.latitude ??
                                null
                              }
                              longitude={
                                draftLocation?.longitude ??
                                null
                              }
                              onSelect={handleLocationSelect}
                              disabled={isBookingPending}
                            />

                          </div>

                          <p className="text-center text-[11px] leading-5 text-slate-500">
                            Tap on the map or drag the marker
                            to choose your meeting point.
                          </p>

                          {draftLocation && (
                            <div className="grid grid-cols-2 gap-2">

                              <CoordinateBox
                                label="Latitude"
                                value={draftLocation.latitude}
                              />

                              <CoordinateBox
                                label="Longitude"
                                value={draftLocation.longitude}
                              />

                            </div>
                          )}

                          <button
                            type="button"
                            onClick={handleConfirmLocation}
                            disabled={!draftLocation}
                            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <CheckCircle2 size={18} />

                            Confirm Location
                          </button>

                        </div>
                      )}

                      {/* CONFIRMED LOCATION */}

                      {!showMap && hasLocation && (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">

                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                            <CheckCircle2 size={17} />
                            Meeting point selected
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2">

                            <CoordinateBox
                              label="Latitude"
                              value={latitude}
                            />

                            <CoordinateBox
                              label="Longitude"
                              value={longitude}
                            />

                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                            >
                              <ExternalLink size={14} />

                              View on Google Maps
                            </a>

                            <button
                              type="button"
                              onClick={handleRemoveLocation}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-red-500"
                            >
                              <X size={14} />

                              Remove
                            </button>

                          </div>

                        </div>
                      )}

                    </div>

                  </div>

                  <div className="border-t border-slate-100" />

                  {/* STEP 4 - ADDITIONAL NOTE */}

                  <div>

                    <FormSectionHeading
                      number="04"
                      title="Additional Note"
                      description="Share any helpful details with your companion."
                    />

                    <div className="mt-4">

                      <textarea
                        aria-label="Additional booking note"
                        rows={3}
                        maxLength={1000}
                        value={customerNote}
                        onChange={(event) =>
                          setCustomerNote(event.target.value)
                        }
                        placeholder="Tell your companion about your plans..."
                        className={`${inputClass} resize-none`}
                      />

                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">

                        <span>Optional</span>

                        <span>
                          {customerNote.length}/1000
                        </span>

                      </div>

                    </div>

                  </div>

                  {/* PRICE SUMMARY */}

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">

                    <h3 className="text-sm font-bold text-slate-900">
                      Booking Summary
                    </h3>

                    <div className="mt-4 space-y-3 text-sm">

                      <div className="flex items-center justify-between gap-2">

                        <span className="text-slate-500">
                          Hourly rate
                        </span>

                        <span className="font-semibold text-slate-800">
                          ₹{formatPrice(hourlyRate)}
                        </span>

                      </div>

                      <div className="flex items-center justify-between gap-2">

                        <span className="text-slate-500">
                          Duration
                        </span>

                        <span className="font-semibold text-slate-800">
                          {Number(durationMinutes) / 60}{" "}
                          hour(s)
                        </span>

                      </div>

                      <div className="border-t border-dashed border-slate-300" />

                      <div className="flex items-center justify-between gap-3">

                        <div>

                          <p className="text-sm font-bold text-slate-900">
                            Estimated Total
                          </p>

                          <p className="mt-1 text-[11px] text-slate-400">
                            Booking amount
                          </p>

                        </div>

                        <span className="text-2xl font-extrabold text-blue-600">
                          ₹{formatPrice(estimatedAmount)}
                        </span>

                      </div>

                    </div>

                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3">

                    <Info
                      size={17}
                      className="mt-0.5 shrink-0 text-blue-600"
                    />

                    <p className="text-[11px] leading-5 text-blue-800">
                      Your request will be sent to the
                      companion for approval. Submitting
                      this form does not confirm the booking.
                    </p>

                  </div>

                </fieldset>

              </div>

              {/* STICKY FORM FOOTER */}

              <div className="shrink-0 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-5px_20px_rgba(15,23,42,0.04)] sm:px-6 sm:py-4">

                <div className="mb-3 flex items-center justify-between gap-3">

                  <div>

                    <p className="text-[11px] text-slate-500">
                      Estimated Total
                    </p>

                    <p className="text-xl font-extrabold text-slate-900">
                      ₹{formatPrice(estimatedAmount)}
                    </p>

                  </div>

                  <div className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    <Clock size={14} />

                    {Number(durationMinutes) / 60} Hours
                  </div>

                </div>

                <div className="grid grid-cols-[1fr_2fr] gap-2.5">

                  <button
                    type="button"
                    disabled={isBookingPending}
                    onClick={handleCloseBooking}
                    className="min-h-12 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isBookingPending || showMap}
                    className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-xs font-bold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                  >
                    {isBookingPending ? (
                      <>
                        <Loader2
                          size={18}
                          className="animate-spin"
                        />

                        Sending Request...
                      </>
                    ) : (
                      <>
                        <CalendarDays size={18} />

                        Send Booking Request
                      </>
                    )}
                  </button>

                </div>

              </div>

            </form>

          </div>

        </div>
      )}

    </main>
  );
}

// ============================================
// PROFILE IMAGE WITH FALLBACK
// ============================================

function ProfileImage({
  src,
  alt,
  className = "",
  loading = "eager",
}) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <div
        className={`flex items-center justify-center bg-linear-to-br from-blue-100 to-indigo-100 ${className}`}
      >
        <UserRound
          size={32}
          strokeWidth={1.3}
          className="text-blue-400"
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}

// ============================================
// REUSABLE SECTION CARD
// ============================================

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">

      <div className="mb-5 flex items-center gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:h-12 sm:w-12">
          <Icon size={21} />
        </div>

        <div className="min-w-0">

          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-0.5 text-[11px] leading-5 text-slate-400 sm:text-xs">
              {subtitle}
            </p>
          )}

        </div>

      </div>

      {children}

    </section>
  );
}

// ============================================
// EMPTY DETAILS
// ============================================

function EmptyDetails({ text }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
      {text}
    </div>
  );
}

// ============================================
// BOOKING FEATURE
// ============================================

function BookingFeature({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex items-start gap-3">

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon size={19} />
      </div>

      <div>

        <h3 className="text-xs font-bold text-slate-800">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>

      </div>

    </div>
  );
}

// ============================================
// FORM SECTION HEADING
// ============================================

function FormSectionHeading({
  number,
  title,
  description,
}) {
  return (
    <div className="flex items-start gap-3">

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs font-extrabold text-blue-600">
        {number}
      </div>

      <div>

        <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>

      </div>

    </div>
  );
}

// ============================================
// COORDINATE BOX
// ============================================

function CoordinateBox({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-100 bg-white p-2.5">

      <p className="text-[10px] text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-all text-xs font-bold text-slate-800 sm:text-sm">
        {Number(value).toFixed(7)}
      </p>

    </div>
  );
}

// ============================================
// PROFILE LOADING SKELETON
// ============================================

function ProfileSkeleton() {
  return (
    <main className="bg-[#F6F8FC] px-3 py-5 sm:px-6">

      <div className="mx-auto max-w-7xl animate-pulse">

        <div className="mb-5 h-9 w-40 rounded-xl bg-slate-200" />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">

          <div className="space-y-4">

            <div className="rounded-3xl border border-slate-200 bg-white p-3">

              <div className="aspect-square rounded-2xl bg-slate-200 sm:aspect-16/10" />

              <div className="mt-3 flex gap-2">

                {Array.from({ length: 4 }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="h-16 w-16 rounded-xl bg-slate-200 sm:h-24 sm:w-24"
                    />
                  )
                )}

              </div>

              <div className="mt-5 h-7 w-1/2 rounded bg-slate-200" />

              <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />

            </div>

            {/* BOOKING CARD SKELETON */}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="space-y-2">
                  <div className="h-3 w-20 rounded bg-slate-200" />
                  <div className="h-8 w-28 rounded bg-slate-200" />
                </div>

                <div className="h-12 w-full rounded-xl bg-slate-200 sm:w-52" />

              </div>

            </div>

            {Array.from({ length: 3 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-5 w-1/3 rounded bg-slate-200" />

                  <div className="h-3 w-full rounded bg-slate-100" />

                  <div className="h-3 w-4/5 rounded bg-slate-100" />

                  <div className="h-3 w-3/5 rounded bg-slate-100" />
                </div>
              )
            )}

          </div>

          <div className="hidden space-y-5 rounded-3xl border border-slate-200 bg-white p-6 lg:block">

            <div className="h-14 w-14 rounded-2xl bg-slate-200" />

            <div className="h-8 w-1/2 rounded bg-slate-200" />

            <div className="h-5 w-full rounded bg-slate-100" />

            <div className="h-5 w-4/5 rounded bg-slate-100" />

            <div className="h-12 w-full rounded-xl bg-slate-200" />

          </div>

        </div>

      </div>

    </main>
  );
}
