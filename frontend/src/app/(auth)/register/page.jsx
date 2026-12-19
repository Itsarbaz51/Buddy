
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import imageCompression from "browser-image-compression";

import {
  Heart, UserRound, Mail, Phone, LockKeyhole,
  Eye, EyeOff, MapPin, CalendarDays, ShieldCheck,
  ArrowRight, CheckCircle2, RefreshCw, KeyRound,
  Camera, ImagePlus, X, UploadCloud, Images,
  Loader2, Info, Plus, Clock3, AlertCircle,
} from "lucide-react";

import {
  useRegister,
  useVerifyEmailOtp,
  useResendEmailOtp,
} from "@/hooks/useAuth";
import {
  useCreateRegistrationOrder,
  useVerifyRegistrationPayment,
} from "@/hooks/useRegistrationPayment";

import {
  useIndianCities,
  useIndianStates,
} from "@/hooks/useLocation";

import { AuroraText } from "@/components/ui/aurora-text";

// ==================== CONSTANTS ====================

const MIN_GALLERY_PHOTOS = 1;
const MAX_GALLERY_PHOTOS = 5;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay."));
    document.body.appendChild(script);
  });

const INITIAL_FORM_DATA = {
  firstName: "",
  lastName: "",
  email: "",
  mobileNumber: "",
  dateOfBirth: "",
  gender: "",
  state: "",
  city: "",
  latitude: "",
  longitude: "",
  password: "",
  confirmPassword: "",
  acceptTerms: false,
};

// ==================== UI CLASSES ====================

const inputClass =
  "block min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700";

const buttonClass =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-violet-600 px-4 py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-blue-200/50 transition hover:shadow-xl active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-3 text-center text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60";

// ==================== ERROR HANDLER ====================

const getErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again."
) => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error;

  if (Array.isArray(message)) {
    return message.join(", ") || fallback;
  }

  if (typeof message === "string") {
    return message;
  }

  if (
    error?.code === "ECONNABORTED" ||
    error?.code === "ETIMEDOUT"
  ) {
    return "Request timed out. Please check your email for an OTP before trying again.";
  }

  if (error?.response?.status === 413) {
    return "Upload size is too large. Please select smaller photos.";
  }

  if (error?.response?.status === 429) {
    return "Too many requests. Please wait and try again.";
  }

  if (error?.response?.status === 504) {
    return "The server took too long to respond.";
  }

  if (error?.code === "ERR_NETWORK") {
    if (
      typeof navigator !== "undefined" &&
      !navigator.onLine
    ) {
      return "You are offline. Please check your internet connection.";
    }

    return "Unable to connect to the server. Please check your email for an OTP before retrying.";
  }

  return error?.message || fallback;
};

// ==================== AGE VALIDATION ====================

const getMaximumBirthDate = () => {
  const date = new Date();

  date.setFullYear(date.getFullYear() - 18);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// ==================== IMAGE HELPERS ====================

const compressRegistrationImage = async (file) => {
  if (!file || !isValidImage(file)) {
    throw new Error("Invalid image file.");
  }

  const options = {
    maxSizeMB: 0.3,
    maxWidthOrHeight: 1280,
    useWebWorker: true,
    initialQuality: 0.85,
    maxIteration: 10,
    fileType: file.type,
  };

  const compressedFile = await imageCompression(
    file,
    options
  );

  const optimizedFile =
    compressedFile.size < file.size
      ? compressedFile
      : file;

  return new File(
    [optimizedFile],
    file.name,
    {
      type: optimizedFile.type,
      lastModified: file.lastModified,
    }
  );
};

const getFileKey = (file) =>
  `${file.name}-${file.size}-${file.lastModified}`;

const isValidImage = (file) =>
  Boolean(file && ALLOWED_IMAGE_TYPES.includes(file.type));

const formatFileSize = (size) => {
  if (size < 1024) return `${size} B`;

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

// ==================== STATUS HELPERS ====================

const formatStatus = (status) => {
  if (!status) return "Not available";

  return String(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatusClass = (status) => {
  if (["ACTIVE", "APPROVED", "VERIFIED"].includes(status)) {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (status === "PENDING") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (["BLOCKED", "REJECTED", "INACTIVE"].includes(status)) {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-600";
};

// ==================== LOADING SPINNER ====================

function LoadingSpinner() {
  return <Loader2 size={19} className="shrink-0 animate-spin" />;
}

// ==================== IMAGE PREVIEW ====================

function ImagePreview({ file, alt, className = "" }) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!previewUrl) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 ${className}`}>
        <Images size={22} className="text-slate-300" />
      </div>
    );
  }

  return (
    <img
      src={previewUrl}
      alt={alt}
      draggable={false}
      className={className}
    />
  );
}

// ==================== SECTION HEADER ====================

function SectionHeader({ icon: Icon, title, description }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
          {title}
        </h3>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// ==================== FIELD LABEL ====================

function FieldLabel({ htmlFor, children, required = true }) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
      {required && <span className="ml-1 text-red-500">*</span>}
    </label>
  );
}

// ==================== INPUT FIELD ====================

function InputField({
  label,
  name,
  icon: Icon,
  required = true,
  ...props
}) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={name} required={required}>
        {label}
      </FieldLabel>

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}

        <input
          {...props}
          id={name}
          name={name}
          required={required}
          className={`${inputClass} ${Icon ? "pl-10" : ""}`}
        />
      </div>
    </div>
  );
}

// ==================== SELECT FIELD ====================

function SelectField({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select option",
  disabled = false,
}) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>

      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required
        className={inputClass}
      >
        <option value="">{placeholder}</option>

        {options.map((option) => {
          const optionValue =
            typeof option === "string" ? option : option.value;

          const optionLabel =
            typeof option === "string" ? option : option.label;

          return (
            <option key={optionValue} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    </div>
  );
}

// ==================== PASSWORD FIELD ====================

function PasswordField({
  label,
  name,
  value,
  onChange,
  placeholder,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>

      <div className="relative">
        <LockKeyhole
          size={18}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="new-password"
          minLength={8}
          required
          className={`${inputClass} pl-10 pr-12`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

// ==================== GALLERY IMAGE CARD ====================

function GalleryImageCard({ file, index, onRemove, disabled }) {
  return (
    <div className="group relative min-w-0">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <ImagePreview
          file={file}
          alt={`Gallery photo ${index + 1}`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />

        <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/50 px-2 py-1 text-[10px] font-bold text-white">
          {index + 1}
        </span>

        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove gallery photo ${index + 1}`}
          className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-red-500 shadow-md hover:bg-red-500 hover:text-white"
        >
          <X size={16} />
        </button>
      </div>

      <p className="mt-1.5 truncate text-[10px] font-medium text-slate-500">
        {file.name}
      </p>

      <p className="text-[10px] text-slate-400">
        {formatFileSize(file.size)}
      </p>
    </div>
  );
}

// ==================== REGISTRATION PROGRESS ====================

function RegistrationProgress({ currentStep }) {
  const steps = [
    { id: 1, title: "Details", icon: UserRound },
    { id: 2, title: "Verify", icon: Mail },
    { id: 3, title: "Done", icon: CheckCircle2 },
  ];

  return (
    <div className="mb-7 rounded-2xl border border-slate-100 bg-slate-50/80 px-2 py-4 sm:px-4">
      <div className="flex items-start">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isCompleted = currentStep > step.id || currentStep === 3;
          const isCurrent = currentStep === step.id;

          return (
            <div
              key={step.id}
              className="relative flex min-w-0 flex-1 flex-col items-center"
            >
              {index < steps.length - 1 && (
                <div
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${isCompleted ? "bg-green-500" : "bg-slate-200"
                    }`}
                />
              )}

              <div
                className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 sm:h-10 sm:w-10 ${isCompleted
                  ? "border-green-500 bg-green-500 text-white"
                  : isCurrent
                    ? "border-blue-600 bg-blue-600 text-white shadow-md"
                    : "border-slate-200 bg-white text-slate-400"
                  }`}
              >
                {isCompleted ? <CheckCircle2 size={17} /> : <Icon size={17} />}
              </div>

              <span
                className={`mt-2 text-center text-xs font-semibold ${isCompleted
                  ? "text-green-600"
                  : isCurrent
                    ? "text-blue-600"
                    : "text-slate-400"
                  }`}
              >
                {step.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== OTP BOTTOM SHEET ====================

function OtpBottomSheet({
  open,
  email,
  otp,
  setOtp,
  onVerify,
  onResend,
  isVerifying,
  isResending,
  resendSeconds,
}) {
  const inputRef = useRef(null);
  const dialogRef = useRef(null);

  const busy = isVerifying || isResending;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";

    inputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key !== "Tab") return;

      const elements = Array.from(
        dialogRef.current?.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), a[href]"
        ) || []
      );

      if (!elements.length) return;

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-99999 flex items-end justify-center">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="otp-title"
        className="otp-bottom-sheet relative max-h-[95dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-white px-5 pt-3 shadow-2xl sm:px-8"
        style={{
          paddingBottom: "max(24px, env(safe-area-inset-bottom))",
        }}
      >
        <div className="mx-auto mb-6 h-1.5 w-12 rounded-full bg-slate-200" />

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-blue-100 bg-linear-to-br from-blue-50 to-violet-100 text-blue-600">
          <Mail size={34} />
        </div>

        <div className="mt-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-600">
            <ShieldCheck size={13} />
            SECURE VERIFICATION
          </span>

          <h2
            id="otp-title"
            className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Verify your email
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Enter the 6-digit verification code sent to
          </p>

          <p className="mt-1 break-all text-sm font-bold text-slate-800">
            {email}
          </p>
        </div>

        <form onSubmit={onVerify} className="mt-7 space-y-5">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Six digit email OTP"
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={6}
              disabled={busy}
              className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
            />

            <div aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className={`flex h-14 min-w-0 items-center justify-center rounded-xl border-2 text-xl font-extrabold transition sm:h-16 sm:text-2xl ${otp[index]
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : index === otp.length
                      ? "border-blue-500 bg-white ring-4 ring-blue-500/10"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                    }`}
                >
                  {otp[index] || (index === otp.length ? "|" : "")}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={otp.length !== 6 || busy}
            className={buttonClass}
          >
            {isVerifying ? (
              <>
                <LoadingSpinner />
                Verifying OTP...
              </>
            ) : (
              <>
                <ShieldCheck size={18} />
                Verify & Create Account
                <ArrowRight size={17} />
              </>
            )}
          </button>

          <div className="text-center">
            <p className="text-sm text-slate-500">
              Didn't receive the code?
            </p>

            {resendSeconds > 0 ? (
              <div className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400">
                <Clock3 size={15} />
                Resend in 00:{String(resendSeconds).padStart(2, "0")}
              </div>
            ) : (
              <button
                type="button"
                onClick={onResend}
                disabled={busy}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 disabled:opacity-50"
              >
                {isResending ? <LoadingSpinner /> : <RefreshCw size={15} />}
                {isResending ? "Sending..." : "Resend OTP"}
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs leading-5 text-slate-500">
          <LockKeyhole size={15} className="shrink-0" />
          Your verification code is private and secure.
        </div>
      </div>

      <style jsx global>{`
        @keyframes otpSlideUp {
          from {
            transform: translateY(100%);
            opacity: 0.6;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .otp-bottom-sheet {
          animation: otpSlideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .otp-bottom-sheet {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

// ==================== STATUS ROW ====================

function StatusRow({ icon: Icon, label, status }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-3.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
          <Icon size={17} />
        </div>

        <span className="text-sm font-medium text-slate-600">
          {label}
        </span>
      </div>

      <span
        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getStatusClass(status)}`}
      >
        {formatStatus(status)}
      </span>
    </div>
  );
}

// ==================== REGISTRATION SUCCESS ====================

function RegistrationSuccess({
  formData,
  accountData,
  profilePhotoFile,
}) {
  const accountStatus = accountData?.status || null;
  const verificationStatus = accountData?.verificationStatus || null;

  const accountName =
    accountData?.name ||
    `${formData.firstName} ${formData.lastName}`;

  return (
    <div className="space-y-6 text-center" role="status">
      <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
        <div className="absolute inset-0 animate-pulse rounded-full bg-green-100" />

        <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-8 border-green-50 bg-green-100 text-green-600">
          <CheckCircle2 size={45} />
        </div>
      </div>

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
          <ShieldCheck size={14} />
          Registration complete
        </span>

        <h3 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Welcome to Buddy!
        </h3>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          Your registration has been completed successfully.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-linear-to-r from-blue-600 to-violet-600 p-5 text-white sm:p-6">
          <div className="mx-auto h-20 w-20 overflow-hidden rounded-full border-4 border-white/40 bg-white/20">
            <ImagePreview
              file={profilePhotoFile}
              alt="Your profile"
              className="h-full w-full object-cover"
            />
          </div>

          <h4 className="mt-3 wrap-break-word text-xl font-extrabold">
            {accountName}
          </h4>

          <p className="mt-1 break-all text-sm text-blue-100">
            {accountData?.email || formData.email}
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
            <MapPin size={13} />
            {formData.city}, {formData.state}
          </div>
        </div>

        <div className="space-y-3 bg-slate-50/70 p-4 text-left sm:p-5">
          <h5 className="mb-4 text-sm font-bold text-slate-900">
            Your account status
          </h5>

          <StatusRow
            icon={UserRound}
            label="Account status"
            status={accountStatus}
          />

          <StatusRow
            icon={Mail}
            label="Email verification"
            status="VERIFIED"
          />

          <StatusRow
            icon={ShieldCheck}
            label="Identity verification"
            status={verificationStatus}
          />

          {/* {accountData?.id && (
            <div className="rounded-xl border border-slate-100 bg-white p-3">
              <p className="text-xs text-slate-400">Account ID</p>

              <p className="mt-1 break-all text-xs font-semibold text-slate-700">
                {accountData.id}
              </p>
            </div>
          )} */}
        </div>
      </div>

      {verificationStatus === "PENDING" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left">
          <Clock3 size={21} className="mt-0.5 shrink-0 text-amber-600" />

          <div>
            <h4 className="text-sm font-bold text-amber-800">
              Verification under review
            </h4>

            <p className="mt-1 text-xs leading-6 text-amber-700">
              Your verification selfie is pending review.
              Your account features will depend on your verification status.
            </p>
          </div>
        </div>
      )}

      {verificationStatus === "APPROVED" && (
        <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-left">
          <ShieldCheck size={21} className="shrink-0 text-green-600" />

          <div>
            <h4 className="text-sm font-bold text-green-800">
              Identity verified
            </h4>

            <p className="mt-1 text-xs leading-6 text-green-700">
              Your identity verification has been approved.
            </p>
          </div>
        </div>
      )}

      {verificationStatus === "REJECTED" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-left">
          <p className="text-sm font-bold text-red-700">
            Identity verification rejected
          </p>

          <p className="mt-1 text-xs leading-6 text-red-600">
            {accountData?.rejectionReason ||
              "Please contact support for further assistance."}
          </p>
        </div>
      )}

      {(!accountStatus || !verificationStatus) && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left">
          <Info size={17} className="shrink-0 text-slate-500" />

          <p className="text-xs leading-5 text-slate-500">
            Some account status details were not returned by the server.
            Check your account after login.
          </p>
        </div>
      )}

      <Link href="/login" className={buttonClass}>
        Continue to Login
        <ArrowRight size={18} />
      </Link>

      <p className="text-xs leading-5 text-slate-400">
        You can now continue to the login page.
      </p>
    </div>
  );
}

// ============================================================
// MAIN REGISTER PAGE
// ============================================================

export default function RegisterPage() {
  // ==================== STATES ====================

  const [formData, setFormData] = useState({
    ...INITIAL_FORM_DATA,
  });

  const [maximumBirthDate, setMaximumBirthDate] = useState("");

  const [locationLoading, setLocationLoading] = useState(true);
  const [locationMessage, setLocationMessage] = useState("");

  const [showOtpForm, setShowOtpForm] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [accountData, setAccountData] = useState(null);

  const [otp, setOtp] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);

  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [galleryPhotoFiles, setGalleryPhotoFiles] = useState([]);
  const [selfieFile, setSelfieFile] = useState(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  // ==================== REFS ====================

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const profileInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const galleryFilesRef = useRef([]);

  const submitLockRef = useRef(false);
  const otpLockRef = useRef(false);
  const cameraRequestRef = useRef(0);
  const pageTopRef = useRef(null);

  const [isCompressing, setIsCompressing] =
    useState(false);

  const [uploadProgress, setUploadProgress] =
    useState(0);

  const compressionLockRef = useRef(false);

  const originalImageKeysRef = useRef(
    new WeakMap()
  );

  // ==================== API HOOKS ====================

  const {
    data: statesResponse,
    isLoading: statesLoading,
    isError: statesError,
    refetch: refetchStates,
  } = useIndianStates();

  const states = statesResponse?.data?.states || [];

  const {
    data: citiesResponse,
    isLoading: citiesLoading,
    isFetching: citiesFetching,
    isError: citiesError,
    refetch: refetchCities,
  } = useIndianCities(formData.state);

  const cities = citiesResponse?.data?.cities || [];

  const {
    mutateAsync: register,
    isPending: isRegistering,
  } = useRegister({
    onUploadProgress: setUploadProgress,
  });

  const {
    mutateAsync: verifyEmailOtp,
    isPending: isVerifyingOtp,
  } = useVerifyEmailOtp();

  const {
    mutateAsync: resendEmailOtp,
    isPending: isResendingOtp,
  } = useResendEmailOtp();

  const { mutateAsync: createRegistrationOrder } =
    useCreateRegistrationOrder();
  const { mutateAsync: verifyRegistrationPayment } =
    useVerifyRegistrationPayment();

  // ==================== DERIVED VALUES ====================

  const galleryCount = galleryPhotoFiles.length;

  const remainingGallerySlots =
    MAX_GALLERY_PHOTOS - galleryCount;

  const galleryProgress =
    (galleryCount / MAX_GALLERY_PHOTOS) * 100;

  const currentStep = isEmailVerified
    ? 3
    : showOtpForm
      ? 2
      : 1;

  const formBusy =
    isRegistering ||
    isCompressing ||
    showOtpForm;

  const hasLocation =
    formData.latitude !== "" &&
    formData.longitude !== "";

  // ==================== MAXIMUM BIRTH DATE ====================

  useEffect(() => {
    setMaximumBirthDate(getMaximumBirthDate());
  }, []);

  // ============================================================
  // AUTOMATIC GPS LOCATION ON PAGE OPEN
  // NO BUTTON CLICK REQUIRED
  // STATE AND CITY WILL REMAIN MANUAL
  // ============================================================

  useEffect(() => {
    let isMounted = true;

    const fetchLocation = () => {
      if (!navigator.geolocation) {
        setLocationLoading(false);

        setLocationMessage(
          "Location is not supported by your browser."
        );

        toast.error("Location is not supported.", {
          id: "location-error",
        });

        return;
      }

      setLocationLoading(true);

      setLocationMessage(
        "Fetching your current location..."
      );

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!isMounted) return;

          const { latitude, longitude } = position.coords;

          // Only GPS coordinates are updated.
          // State and city are not modified.

          setFormData((prev) => ({
            ...prev,
            latitude: String(latitude),
            longitude: String(longitude),
          }));

          setLocationLoading(false);

          setLocationMessage(
            "Location captured successfully. Please select your state and city."
          );

          toast.success(
            "Location fetched successfully.",
            { id: "location-success" }
          );
        },

        (error) => {
          if (!isMounted) return;

          setLocationLoading(false);

          let message =
            "Unable to fetch your location.";

          if (error.code === 1) {
            message =
              "Please allow location permission and reload the page.";
          } else if (error.code === 2) {
            message =
              "Location unavailable. Please enable GPS and reload the page.";
          } else if (error.code === 3) {
            message =
              "Location request timed out. Please reload the page.";
          }

          setLocationMessage(message);

          toast.error(message, {
            id: "location-error",
          });
        },

        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    };

    // Automatically execute on page mount.

    fetchLocation();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==================== LOCATION API ERRORS ====================

  useEffect(() => {
    if (statesError) {
      toast.error("Unable to load states.", {
        id: "states-error",
      });
    }
  }, [statesError]);

  useEffect(() => {
    if (citiesError) {
      toast.error("Unable to load cities.", {
        id: "cities-error",
      });
    }
  }, [citiesError]);

  // ==================== OTP RESEND TIMER ====================

  useEffect(() => {
    if (!showOtpForm || resendSeconds <= 0) return;

    const timer = window.setTimeout(() => {
      setResendSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [showOtpForm, resendSeconds]);

  // ==================== SUCCESS SCROLL ====================

  useEffect(() => {
    if (isEmailVerified) {
      pageTopRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [isEmailVerified]);

  // ==================== CAMERA PREVIEW ====================

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;

      videoRef.current.play().catch(() => {
        toast.error("Unable to start camera preview.");
      });
    }
  }, [cameraOpen]);

  // ==================== CAMERA CLEANUP ====================

  useEffect(() => {
    return () => {
      cameraRequestRef.current += 1;

      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) => track.stop());

        streamRef.current = null;
      }
    };
  }, []);

  // ==================== INPUT CHANGE ====================

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    let updatedValue =
      type === "checkbox" ? checked : value;

    if (name === "mobileNumber") {
      updatedValue = value
        .replace(/\D/g, "")
        .slice(0, 10);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: updatedValue,

      // Clear city when user manually changes state.

      ...(name === "state" ? { city: "" } : {}),
    }));
  };

  // ==================== PROFILE PHOTO ====================

  const handleProfilePhotoChange = async (event) => {
    const file = event.target.files?.[0] || null;

    event.target.value = "";

    if (
      !file ||
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    if (!isValidImage(file)) {
      toast.error(
        "Please select a JPG, PNG or WEBP profile image."
      );

      return;
    }

    compressionLockRef.current = true;
    setIsCompressing(true);

    const toastId = toast.loading(
      "Optimizing profile photo..."
    );

    try {
      const compressedFile =
        await compressRegistrationImage(file);

      setProfilePhotoFile(compressedFile);

      toast.success(
        `Profile photo ready (${formatFileSize(
          compressedFile.size
        )})`,
        {
          id: toastId,
        }
      );
    } catch {
      toast.error(
        "Unable to optimize photo. Please select another image.",
        {
          id: toastId,
        }
      );
    } finally {
      compressionLockRef.current = false;
      setIsCompressing(false);
    }
  };

  const handleRemoveProfilePhoto = () => {
    if (
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    setProfilePhotoFile(null);

    if (profileInputRef.current) {
      profileInputRef.current.value = "";
    }
  };

  // ==================== GALLERY PHOTOS ====================

  const updateGalleryFiles = (files) => {
    galleryFilesRef.current = files;
    setGalleryPhotoFiles(files);
  };

  const handleGalleryPhotosChange = async (event) => {
    const selectedFiles = Array.from(
      event.target.files || []
    );

    event.target.value = "";

    if (
      !selectedFiles.length ||
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    if (
      selectedFiles.some(
        (file) => !isValidImage(file)
      )
    ) {
      toast.error(
        "Please select JPG, PNG or WEBP gallery images."
      );

      return;
    }

    const previousFiles = galleryFilesRef.current;

    const existingKeys = new Set(
      previousFiles.map(
        (file) =>
          originalImageKeysRef.current.get(file) ||
          getFileKey(file)
      )
    );

    const uniqueFiles = [];

    for (const file of selectedFiles) {
      const key = getFileKey(file);

      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        uniqueFiles.push(file);
      }
    }

    if (!uniqueFiles.length) {
      toast.error("These photos are already selected.");
      return;
    }

    if (
      previousFiles.length + uniqueFiles.length >
      MAX_GALLERY_PHOTOS
    ) {
      toast.error(
        `You can upload a maximum of ${MAX_GALLERY_PHOTOS} gallery photos.`
      );

      return;
    }

    compressionLockRef.current = true;
    setIsCompressing(true);

    const toastId = toast.loading(
      "Optimizing gallery photos..."
    );

    try {
      const compressedFiles = [];

      // Sequential compression prevents excessive
      // memory usage on low-end mobile devices.

      for (let index = 0; index < uniqueFiles.length; index++) {
        toast.loading(
          `Optimizing photo ${index + 1} of ${uniqueFiles.length}...`,
          {
            id: toastId,
          }
        );

        const originalFile = uniqueFiles[index];

        const compressedFile =
          await compressRegistrationImage(originalFile);

        originalImageKeysRef.current.set(
          compressedFile,
          getFileKey(originalFile)
        );

        compressedFiles.push(compressedFile);
      }

      updateGalleryFiles([
        ...previousFiles,
        ...compressedFiles,
      ]);

      toast.success(
        `${compressedFiles.length} photo(s) optimized successfully.`,
        {
          id: toastId,
        }
      );
    } catch {
      toast.error(
        "Unable to optimize gallery photos. Please try again.",
        {
          id: toastId,
        }
      );
    } finally {
      compressionLockRef.current = false;
      setIsCompressing(false);
    }
  };

  const handleRemoveGalleryPhoto = (index) => {
    if (
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    updateGalleryFiles(
      galleryFilesRef.current.filter(
        (_, fileIndex) => fileIndex !== index
      )
    );
  };

  const handleClearGallery = () => {
    if (
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    updateGalleryFiles([]);

    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  };

  const openGalleryPicker = () => {
    if (
      compressionLockRef.current ||
      submitLockRef.current ||
      formBusy
    ) {
      return;
    }

    if (
      galleryFilesRef.current.length >=
      MAX_GALLERY_PHOTOS
    ) {
      toast.error("Maximum 5 gallery photos allowed.");
      return;
    }

    galleryInputRef.current?.click();
  };

  // ==================== START CAMERA ====================

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error(
        "Camera access is not supported by your browser."
      );

      return;
    }

    if (cameraLoading) return;

    const requestId = ++cameraRequestRef.current;

    setCameraLoading(true);
    setCameraReady(false);

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "user" },
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) => track.stop());
      }

      streamRef.current = stream;

      setCameraOpen(true);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;

      toast.error(
        "Unable to access your camera. Please allow camera permission."
      );
    } finally {
      if (requestId === cameraRequestRef.current) {
        setCameraLoading(false);
      }
    }
  };

  // ==================== STOP CAMERA ====================

  const stopCamera = () => {
    cameraRequestRef.current += 1;

    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    setCameraOpen(false);
    setCameraLoading(false);
    setCameraReady(false);
  };

  // ==================== CAPTURE SELFIE ====================

  const captureSelfie = () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("Camera is not ready. Please try again.");
      return;
    }

    const requestId = cameraRequestRef.current;

    try {
      const canvas = document.createElement("canvas");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to capture selfie.");
      }

      context.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
      );

      canvas.toBlob(
        (blob) => {
          if (requestId !== cameraRequestRef.current) return;

          if (!blob) {
            toast.error("Unable to capture selfie.");
            return;
          }

          const file = new File(
            [blob],
            `verification-selfie-${Date.now()}.jpg`,
            { type: "image/jpeg" }
          );

          setSelfieFile(file);

          stopCamera();

          toast.success(
            "Verification selfie captured successfully."
          );
        },
        "image/jpeg",
        0.9
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to capture selfie.")
      );
    }
  };

  // ==================== FORM VALIDATION ====================

  const validateForm = () => {
    if (
      !formData.firstName.trim() ||
      !formData.lastName.trim()
    ) {
      return "Please enter your full name.";
    }

    if (!formData.dateOfBirth) {
      return "Please select your date of birth.";
    }

    if (formData.dateOfBirth > getMaximumBirthDate()) {
      return "You must be at least 18 years old.";
    }

    if (!formData.gender) {
      return "Please select your gender.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        formData.email.trim()
      )
    ) {
      return "Please enter a valid email address.";
    }

    if (!/^\d{10}$/.test(formData.mobileNumber)) {
      return "Mobile number must contain exactly 10 digits.";
    }

    if (locationLoading) {
      return "Please wait while your location is being detected.";
    }

    if (!formData.state || !formData.city) {
      return "Please select your state and city.";
    }

    if (
      !states.includes(formData.state) ||
      !cities.includes(formData.city)
    ) {
      return "Please select a valid state and city.";
    }

    if (!hasLocation) {
      return "Please allow GPS location access and reload the page.";
    }

    const latitude = Number(formData.latitude);
    const longitude = Number(formData.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return "Invalid location coordinates.";
    }

    if (!profilePhotoFile) {
      return "Please upload your profile picture.";
    }

    if (
      galleryFilesRef.current.length < MIN_GALLERY_PHOTOS
    ) {
      return "Please upload at least 1 gallery photo.";
    }

    if (
      galleryFilesRef.current.length > MAX_GALLERY_PHOTOS
    ) {
      return "Maximum 5 gallery photos are allowed.";
    }

    if (!selfieFile) {
      return "Please capture your verification selfie.";
    }

    if (formData.password.length < 8) {
      return "Password must contain at least 8 characters.";
    }

    if (formData.password !== formData.confirmPassword) {
      return "Passwords do not match.";
    }

    if (!formData.acceptTerms) {
      return "Please accept the Terms and Privacy Policy.";
    }

    return null;
  };

  // ==================== REGISTER CUSTOMER ====================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      compressionLockRef.current ||
      isCompressing
    ) {
      toast.error(
        "Please wait while your photos are being optimized."
      );

      return;
    }

    if (
      submitLockRef.current ||
      isRegistering ||
      showOtpForm ||
      isEmailVerified
    ) {
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      toast.error(validationError);
      return;
    }

    const {
      confirmPassword,
      acceptTerms,
      ...registrationData
    } = formData;

    const payload = new FormData();

    Object.entries(registrationData).forEach(
      ([key, value]) => {
        payload.append(key, String(value));
      }
    );

    payload.set("firstName", formData.firstName.trim());
    payload.set("lastName", formData.lastName.trim());

    payload.set(
      "email",
      formData.email.trim().toLowerCase()
    );

    payload.set(
      "mobileNumber",
      formData.mobileNumber.trim()
    );

    payload.set(
      "latitude",
      String(Number(formData.latitude))
    );

    payload.set(
      "longitude",
      String(Number(formData.longitude))
    );

    payload.append("profilePhoto", profilePhotoFile);

    galleryFilesRef.current.forEach((file) => {
      payload.append("galleryPhotos", file);
    });

    payload.append("verificationSelfie", selfieFile);

    submitLockRef.current = true;

    try {
      setUploadProgress(0);

      const response = await register(payload);

      if (response?.success === false) {
        throw new Error(
          response.message || "Registration request failed."
        );
      }

      stopCamera();

      setFormData((prev) => ({
        ...prev,
        email: prev.email.trim().toLowerCase(),
        password: "",
        confirmPassword: "",
      }));

      setOtp("");
      setResendSeconds(30);

      // Open OTP bottom sheet.

      setShowOtpForm(true);

      toast.success(
        response?.message ||
        "OTP sent successfully. Please check your email."
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Unable to create your account."
        )
      );
    } finally {
      submitLockRef.current = false;
    }
  };

  // ==================== VERIFY EMAIL OTP ====================

  const handleVerifyOtp = async (event) => {
    event.preventDefault();

    if (
      otpLockRef.current ||
      isVerifyingOtp ||
      isResendingOtp ||
      isEmailVerified
    ) {
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Please enter a valid 6-digit OTP.");
      return;
    }

    otpLockRef.current = true;

    try {
      const response = await verifyEmailOtp({
        email: formData.email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "OTP verification failed."
        );
      }

      let data = response?.data || {};

      if (
        data.paymentRequired === true ||
        data.registrationPaymentRequired === true ||
        data.paymentStatus === "PENDING"
      ) {
        const orderResponse = await createRegistrationOrder({
          pendingRegistrationId: data.pendingRegistrationId,
        });
        const order =
          orderResponse?.data?.data ||
          orderResponse?.data ||
          orderResponse;

        await loadRazorpayScript();
        const paymentResponse = await new Promise((resolve, reject) => {
          const checkout = new window.Razorpay({
            key: order.keyId,
            amount: order.amount,
            currency: order.currency,
            order_id: order.orderId,
            name: "Buddy Registration",
            description: "Customer registration payment",
            handler: async (razorpayResponse) => {
              try {
                const verified = await verifyRegistrationPayment({
                  pendingRegistrationId: data.pendingRegistrationId,
                  razorpay_order_id: razorpayResponse.razorpay_order_id,
                  razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                  razorpay_signature: razorpayResponse.razorpay_signature,
                });
                resolve(verified);
              } catch (error) {
                reject(error);
              }
            },
            modal: {
              ondismiss: () =>
                reject(new Error("Registration payment was cancelled.")),
            },
          });
          checkout.open();
        });

        data =
          paymentResponse?.data?.data ||
          paymentResponse?.data ||
          paymentResponse ||
          {};
      }

      const user =
        data.user ||
        data.customer ||
        data.account ||
        response?.user ||
        null;

      if (
        !user?.id &&
        !data.userId &&
        data.registrationCompleted !== true &&
        data.accountCreated !== true
      ) {
        throw new Error(
          "Email verification response did not confirm account creation. Please contact support."
        );
      }

      const registeredAccount = {
        id: user?.id || data.userId || null,

        name:
          user?.name ||
          `${formData.firstName} ${formData.lastName}`,

        email: user?.email || formData.email,

        status:
          user?.status ||
          data.accountStatus ||
          null,

        verificationStatus:
          user?.verificationStatus ||
          data.verificationStatus ||
          null,

        rejectionReason:
          user?.rejectionReason || null,
      };

      setAccountData(registeredAccount);

      setShowOtpForm(false);
      setOtp("");
      setResendSeconds(0);

      // Show success on same registration page.

      setIsEmailVerified(true);

      toast.success(
        "Registration completed successfully."
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Unable to verify OTP. Please try again."
        )
      );
    } finally {
      otpLockRef.current = false;
    }
  };

  // ==================== RESEND OTP ====================

  const handleResendOtp = async () => {
    if (
      otpLockRef.current ||
      isResendingOtp ||
      isVerifyingOtp ||
      resendSeconds > 0
    ) {
      return;
    }

    otpLockRef.current = true;

    try {
      const response = await resendEmailOtp({
        email: formData.email.trim().toLowerCase(),
      });

      if (response?.success === false) {
        throw new Error(
          response.message || "Unable to resend OTP."
        );
      }

      setOtp("");
      setResendSeconds(30);

      toast.success(
        response?.message ||
        "A new OTP has been sent to your email."
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to resend OTP.")
      );
    } finally {
      otpLockRef.current = false;
    }
  };

  // ============================================================
  // MAIN JSX
  // ============================================================

  return (
    <main className="min-h-dvh w-full min-w-0 overflow-x-hidden bg-slate-50 sm:bg-linear-to-br sm:from-blue-600 sm:via-indigo-600 sm:to-violet-600 sm:px-5 sm:py-6 lg:px-8 lg:py-10">

      <div
        ref={pageTopRef}
        className="mx-auto grid min-h-dvh w-full min-w-0 max-w-6xl grid-cols-1 items-stretch overflow-hidden bg-white sm:min-h-0 sm:rounded-3xl sm:shadow-2xl lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"
      >

        {/* ================= DESKTOP SIDEBAR ================= */}

        <aside className="relative hidden overflow-hidden bg-linear-to-br from-blue-700 via-indigo-700 to-violet-800 text-white lg:block">

          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-40 border-white/10" />

          <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full border-50 border-white/10" />

          <div className="sticky top-0 flex min-h-170 flex-col justify-between p-8 xl:p-12">

            {/* Logo */}

            <div className="relative z-10 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Heart size={25} fill="white" />
              </div>

              <span className="text-2xl font-extrabold">
                Buddy
              </span>
            </div>

            <div className="relative z-10 my-12">
              <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider">
                JOIN OUR COMMUNITY
              </span>

              <h1 className="mt-7 text-4xl font-extrabold leading-tight xl:text-5xl">
                {isEmailVerified ? (
                  <>
                    Welcome to
                    <span className="block text-blue-200">
                      Buddy!
                    </span>
                  </>
                ) : (
                  <>
                    Create your account and
                    <span className="block text-blue-200">
                      connect better.
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-6 max-w-sm text-sm leading-7 text-blue-100">
                Join a community built around respectful companionship,
                meaningful experiences and personal safety.
              </p>

              <div className="mt-10 space-y-4">
                {[
                  {
                    title: "Discover companionship",
                    icon: Heart,
                  },
                  {
                    title: "Manage your bookings",
                    icon: CalendarDays,
                  },
                  {
                    title: "Create your companion profile",
                    icon: UserRound,
                  },
                  {
                    title: "Verified customer accounts",
                    icon: ShieldCheck,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <Icon size={17} />
                      </span>

                      <span className="text-sm font-medium text-blue-50">
                        {item.title}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!isEmailVerified && (
                <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-4">
                  <p className="text-sm text-blue-100">
                    Already have an account?
                  </p>

                  <Link
                    href="/login"
                    className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-white hover:underline"
                  >
                    Login to your account
                    <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </div>

            <div className="relative z-10 flex items-start gap-2 text-xs leading-5 text-blue-200">
              <ShieldCheck size={17} className="shrink-0" />

              <p>
                For adults aged 18+ only. Non-sexual companionship.
              </p>
            </div>
          </div>
        </aside>

        {/* ================= RIGHT SIDE ================= */}

        <div className="min-w-0 px-4 py-6 min-[380px]:px-5 sm:px-9 sm:py-9 lg:px-8 lg:py-10 xl:px-12 xl:py-12">

          {/* Mobile Header */}

          <div className="mb-7 flex min-w-0 items-center justify-between gap-3 lg:hidden">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-pink-600 sm:h-14 sm:w-14">
                <Heart size={25} />
              </div>

              <div className="min-w-0">
                <span className="block text-lg font-extrabold text-slate-900 sm:text-2xl">
                  <AuroraText>Welcome Buddy</AuroraText>
                </span>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  Connect. Discover. Experience.
                </p>
              </div>
            </div>

            {!isEmailVerified && (
              <Link
                href="/login"
                className="shrink-0 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-600"
              >
                Login
              </Link>
            )}
          </div>

          {/* Page Header */}

          <header className="mb-6">
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-600 sm:text-xs">
              {isEmailVerified
                ? "Registration complete"
                : "Get started"}
            </p>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 min-[380px]:text-3xl sm:text-4xl">
              {isEmailVerified
                ? "Account created"
                : "Create your account"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isEmailVerified
                ? "Your registration details and account status."
                : "Fill in your details and start your journey with Buddy."}
            </p>
          </header>

          <RegistrationProgress currentStep={currentStep} />

          {/* ================= REGISTRATION FORM ================= */}

          {!isEmailVerified && (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-6"
              inert={showOtpForm ? true : undefined}
            >
              <fieldset
                disabled={formBusy}
                className="min-w-0 space-y-6 disabled:opacity-80"
              >

                {/* PERSONAL INFORMATION */}

                <section>
                  <SectionHeader
                    icon={UserRound}
                    title="Personal information"
                    description="Tell us a little about yourself."
                  />

                  <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

                    <InputField
                      label="First name"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="Enter first name"
                      autoComplete="given-name"
                    />

                    <InputField
                      label="Last name"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Enter last name"
                      autoComplete="family-name"
                    />

                    <InputField
                      label="Date of birth"
                      name="dateOfBirth"
                      type="date"
                      icon={CalendarDays}
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      max={maximumBirthDate || undefined}
                    />

                    <SelectField
                      label="Gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      placeholder="Select gender"
                      options={[
                        { value: "MALE", label: "Male" },
                        { value: "FEMALE", label: "Female" },
                        { value: "OTHER", label: "Other" },
                        {
                          value: "PREFER_NOT_TO_SAY",
                          label: "Prefer not to say",
                        },
                      ]}
                    />

                  </div>
                </section>

                <div className="h-px bg-slate-100" />

                {/* CONTACT INFORMATION */}

                <section>
                  <SectionHeader
                    icon={Mail}
                    title="Contact information"
                    description="Use an active email and mobile number."
                  />

                  <div className="space-y-4">

                    <InputField
                      label="Email address"
                      name="email"
                      type="email"
                      icon={Mail}
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      autoComplete="email"
                    />

                    <div>
                      <FieldLabel htmlFor="mobileNumber">
                        Mobile number
                      </FieldLabel>

                      <div className="flex min-w-0 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">

                        <div className="flex shrink-0 items-center gap-2 border-r border-slate-200 px-3 text-sm font-semibold text-slate-600">
                          <Phone size={16} />
                          +91
                        </div>

                        <input
                          id="mobileNumber"
                          name="mobileNumber"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          value={formData.mobileNumber}
                          onChange={handleChange}
                          placeholder="10-digit mobile number"
                          minLength={10}
                          maxLength={10}
                          pattern="[0-9]{10}"
                          required
                          className="min-h-12 min-w-0 flex-1 bg-transparent px-3 py-3 text-base text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
                        />
                      </div>

                      <div className="mt-1.5 flex justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          Enter a valid Indian mobile number.
                        </span>

                        <span>
                          {formData.mobileNumber.length}/10
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="h-px bg-slate-100" />

                {/* ================================================= */}
                {/* AUTOMATIC GPS + MANUAL STATE AND CITY */}
                {/* ================================================= */}

                <section>
                  <SectionHeader
                    icon={MapPin}
                    title="Location information"
                    description="Please select your state and city."
                  />

                  {/* Automatic GPS Status */}

                  <div
                    role="status"
                    className={`mb-4 rounded-2xl border p-4 ${locationLoading
                      ? "border-blue-100 bg-blue-50"
                      : hasLocation
                        ? "border-green-100 bg-green-50"
                        : "border-red-100 bg-red-50"
                      }`}
                  >
                    <div className="flex items-start gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">

                        {locationLoading ? (
                          <Loader2
                            size={22}
                            className="animate-spin text-blue-600"
                          />
                        ) : hasLocation ? (
                          <CheckCircle2
                            size={22}
                            className="text-green-600"
                          />
                        ) : (
                          <AlertCircle
                            size={22}
                            className="text-red-500"
                          />
                        )}

                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-slate-800">
                          {locationLoading
                            ? "Fetching your location..."
                            : hasLocation
                              ? "Location captured successfully"
                              : "Location access required"}
                        </h4>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {locationMessage ||
                            "Your GPS location will be fetched automatically."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Manual State and City */}

                  <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">

                    {/* State */}

                    <div>
                      <SelectField
                        label="State"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        options={states}
                        disabled={statesLoading}
                        placeholder={
                          statesLoading
                            ? "Loading states..."
                            : "Select state"
                        }
                      />

                      {statesError && (
                        <button
                          type="button"
                          onClick={() => refetchStates()}
                          className="mt-2 text-xs font-semibold text-blue-600"
                        >
                          Retry loading states
                        </button>
                      )}
                    </div>

                    {/* City */}

                    <div>
                      <SelectField
                        label="City"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        options={cities}
                        disabled={
                          !formData.state ||
                          citiesLoading ||
                          citiesFetching
                        }
                        placeholder={
                          citiesLoading || citiesFetching
                            ? "Loading cities..."
                            : !formData.state
                              ? "Select state first"
                              : "Select city"
                        }
                      />

                      {citiesError && (
                        <button
                          type="button"
                          onClick={() => refetchCities()}
                          className="mt-2 text-xs font-semibold text-blue-600"
                        >
                          Retry loading cities
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-400">
                    <Info size={15} className="mt-0.5 shrink-0" />

                    <p>
                      Your GPS coordinates are captured automatically
                      for local discovery. Please select your state
                      and city manually.
                    </p>
                  </div>
                </section>

                <div className="h-px bg-slate-100" />

                {/* PHOTOS AND VERIFICATION */}

                <section>
                  <SectionHeader
                    icon={Images}
                    title="Photos and verification"
                    description="Add your profile picture, gallery photos and verification selfie."
                  />

                  <div className="space-y-5">

                    {/* Profile Photo */}

                    <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">

                      <FieldLabel>Profile picture</FieldLabel>

                      <input
                        ref={profileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleProfilePhotoChange}
                        className="hidden"
                      />

                      <div className="flex flex-col items-center gap-4 sm:flex-row">

                        <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50">

                          {profilePhotoFile ? (
                            <>
                              <ImagePreview
                                file={profilePhotoFile}
                                alt="Profile picture"
                                className="h-full w-full object-cover"
                              />

                              <button
                                type="button"
                                onClick={handleRemoveProfilePhoto}
                                aria-label="Remove profile picture"
                                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-red-500 shadow"
                              >
                                <X size={16} />
                              </button>
                            </>
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center gap-2 text-blue-400">
                              <UserRound size={32} />

                              <span className="text-[10px] font-semibold">
                                Profile photo
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="w-full min-w-0 flex-1">

                          <p className="text-center text-xs leading-6 text-slate-500 sm:text-left">
                            Upload a clear and recent picture of yourself.
                          </p>

                          <button
                            type="button"
                            onClick={() => profileInputRef.current?.click()}
                            className={`${secondaryButtonClass} mt-3`}
                          >
                            <UploadCloud size={18} />

                            {profilePhotoFile
                              ? "Change profile photo"
                              : "Upload profile photo"}
                          </button>

                          {profilePhotoFile && (
                            <p className="mt-2 truncate text-xs text-green-600">
                              {profilePhotoFile.name}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Gallery Photos */}

                    <div
                      id="gallery-section"
                      className="rounded-2xl border border-slate-200 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <FieldLabel>Gallery photos</FieldLabel>

                        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600">
                          {galleryCount}/{MAX_GALLERY_PHOTOS}
                        </span>
                      </div>

                      <p className="text-xs leading-5 text-slate-500">
                        Upload minimum 1 and maximum 5 gallery photos.
                      </p>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-blue-500 to-violet-500 transition-all duration-300"
                          style={{ width: `${galleryProgress}%` }}
                        />
                      </div>

                      <input
                        ref={galleryInputRef}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleGalleryPhotosChange}
                        className="hidden"
                      />

                      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">

                        {galleryPhotoFiles.map((file, index) => (
                          <GalleryImageCard
                            key={getFileKey(file)}
                            file={file}
                            index={index}
                            disabled={formBusy}
                            onRemove={() =>
                              handleRemoveGalleryPhoto(index)
                            }
                          />
                        ))}

                        {remainingGallerySlots > 0 && (
                          <button
                            type="button"
                            onClick={openGalleryPicker}
                            className="flex aspect-square min-w-0 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50 text-blue-600 hover:border-blue-400 hover:bg-blue-100"
                          >
                            <Plus size={23} />

                            <span className="text-[10px] font-bold">
                              Add photo
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                        <p className="text-xs text-slate-400">
                          {remainingGallerySlots} photo slots remaining
                        </p>

                        {galleryCount > 0 && (
                          <button
                            type="button"
                            onClick={handleClearGallery}
                            className="text-xs font-semibold text-red-500 hover:text-red-700"
                          >
                            Clear all
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={openGalleryPicker}
                        disabled={galleryCount >= MAX_GALLERY_PHOTOS}
                        className={`${secondaryButtonClass} mt-4`}
                      >
                        <ImagePlus size={18} />
                        Add gallery photos
                      </button>
                    </div>

                    {/* Live Verification Selfie */}

                    <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">

                      <FieldLabel>Verification selfie</FieldLabel>

                      <p className="text-xs leading-5 text-slate-500">
                        Capture a live selfie using your camera
                        for identity verification.
                      </p>

                      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">

                        {cameraOpen ? (
                          <div className="relative aspect-square max-h-80 overflow-hidden bg-slate-950">

                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              muted
                              onLoadedMetadata={() => setCameraReady(true)}
                              className="h-full w-full -scale-x-100 object-cover"
                            />

                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                              <div className="h-[75%] w-[58%] rounded-[50%] border-2 border-dashed border-white/80" />
                            </div>

                            <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-[10px] font-bold text-white">
                              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                              LIVE CAMERA
                            </span>
                          </div>
                        ) : selfieFile ? (
                          <div className="relative aspect-square max-h-80">

                            <ImagePreview
                              file={selfieFile}
                              alt="Verification selfie"
                              className="h-full w-full object-contain"
                            />

                            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white">
                              <CheckCircle2 size={14} />
                              Captured
                            </span>
                          </div>
                        ) : (
                          <div className="flex min-h-44 flex-col items-center justify-center gap-3 p-5 text-center">

                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-500">
                              <Camera size={29} />
                            </div>

                            <p className="text-sm font-semibold text-slate-600">
                              Live selfie required
                            </p>

                            <p className="text-xs text-slate-400">
                              Position your face clearly in the camera.
                            </p>
                          </div>
                        )}
                      </div>

                      {cameraOpen ? (
                        <div className="mt-4 grid grid-cols-2 gap-3">

                          <button
                            type="button"
                            onClick={stopCamera}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-600"
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            onClick={captureSelfie}
                            disabled={!cameraReady}
                            className={buttonClass}
                          >
                            <Camera size={17} />
                            Capture
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={startCamera}
                          disabled={cameraLoading}
                          className={`${secondaryButtonClass} mt-4`}
                        >
                          {cameraLoading ? (
                            <LoadingSpinner />
                          ) : selfieFile ? (
                            <RefreshCw size={18} />
                          ) : (
                            <Camera size={18} />
                          )}

                          {cameraLoading
                            ? "Opening camera..."
                            : selfieFile
                              ? "Retake selfie"
                              : "Open camera"}
                        </button>
                      )}

                      <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-400">
                        <ShieldCheck size={15} className="mt-0.5 shrink-0" />

                        <p>
                          Your selfie is used for account verification.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="h-px bg-slate-100" />

                {/* ACCOUNT SECURITY */}

                <section>
                  <SectionHeader
                    icon={LockKeyhole}
                    title="Account security"
                    description="Create a strong password for your account."
                  />

                  <div className="space-y-4">

                    <PasswordField
                      label="Password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter password"
                    />

                    <PasswordField
                      label="Confirm password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Confirm password"
                    />

                    <p className="flex items-center gap-2 text-xs text-slate-400">
                      <KeyRound size={14} className="shrink-0" />
                      Minimum 8 characters required.
                    </p>

                    {formData.confirmPassword &&
                      formData.password !== formData.confirmPassword && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-red-500">
                          <AlertCircle size={14} />
                          Passwords do not match.
                        </p>
                      )}

                    {formData.confirmPassword &&
                      formData.password === formData.confirmPassword && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-green-600">
                          <CheckCircle2 size={14} />
                          Passwords match.
                        </p>
                      )}
                  </div>
                </section>

                {/* TERMS AND CONDITIONS */}

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="flex cursor-pointer items-start gap-3">

                    <input
                      type="checkbox"
                      name="acceptTerms"
                      checked={formData.acceptTerms}
                      onChange={handleChange}
                      required
                      className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
                    />

                    <span className="text-xs leading-6 text-slate-600">
                      I confirm that I am at least 18 years old
                      and agree to the{" "}

                      <Link
                        href="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-blue-600 hover:underline"
                      >
                        Terms of Service
                      </Link>{" "}

                      and{" "}

                      <Link
                        href="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-blue-600 hover:underline"
                      >
                        Privacy Policy
                      </Link>.
                    </span>
                  </label>
                </div>

                {/* SUBMIT BUTTON */}

                {(isRegistering || isCompressing) && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mb-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                        <Loader2
                          size={22}
                          className="animate-spin"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-slate-900">
                          {isCompressing
                            ? "Optimizing your photos"
                            : uploadProgress === 100
                              ? "Processing registration"
                              : "Uploading your details"}
                        </h4>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {isCompressing
                            ? "Preparing your images for faster upload."
                            : uploadProgress === 100
                              ? "Waiting for OTP confirmation."
                              : "Please keep this page open."}
                        </p>
                      </div>

                      {isRegistering && (
                        <span className="text-sm font-bold text-blue-600">
                          {uploadProgress}%
                        </span>
                      )}
                    </div>

                    {isRegistering && (
                      <div
                        role="progressbar"
                        aria-label="Registration upload"
                        aria-valuenow={uploadProgress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="mt-4 h-2.5 overflow-hidden rounded-full bg-blue-100"
                      >
                        <div
                          className="h-full rounded-full bg-linear-to-r from-blue-600 to-violet-600 transition-all duration-300"
                          style={{
                            width: `${uploadProgress}%`,
                          }}
                        />
                      </div>
                    )}

                    <p className="mt-3 text-xs text-slate-500">
                      Please do not refresh or close this page.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    formBusy ||
                    locationLoading ||
                    cameraLoading
                  }
                  className={buttonClass}
                >
                  {isRegistering ? (
                    <>
                      <LoadingSpinner />
                      Creating your account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <ShieldCheck size={15} className="text-green-600" />
                  Secure email verification
                </div>

              </fieldset>

              <p className="text-center text-sm text-slate-500">
                Already have an account?{" "}

                <Link
                  href="/login"
                  className="font-bold text-blue-600 hover:underline"
                >
                  Login
                </Link>
              </p>
            </form>
          )}

          {/* ================= SUCCESS SCREEN ================= */}

          {isEmailVerified && (
            <RegistrationSuccess
              formData={formData}
              accountData={accountData}
              profilePhotoFile={profilePhotoFile}
            />
          )}

          {/* ================= MOBILE FOOTER ================= */}

          <div className="mt-8 border-t border-slate-100 pb-[env(safe-area-inset-bottom)] pt-5 text-center lg:hidden">

            <p className="text-[11px] leading-5 text-slate-400">
              For adults aged 18+ only. Non-sexual companionship.
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500">

              <Link href="/terms" className="hover:text-blue-600">
                Terms of Service
              </Link>

              <Link href="/privacy" className="hover:text-blue-600">
                Privacy Policy
              </Link>

            </div>
          </div>
        </div>
      </div>

      {/* ================= OTP BOTTOM POPUP ================= */}

      <OtpBottomSheet
        open={showOtpForm && !isEmailVerified}
        email={formData.email}
        otp={otp}
        setOtp={setOtp}
        onVerify={handleVerifyOtp}
        onResend={handleResendOtp}
        isVerifying={isVerifyingOtp}
        isResending={isResendingOtp}
        resendSeconds={resendSeconds}
      />

    </main>
  );
}
