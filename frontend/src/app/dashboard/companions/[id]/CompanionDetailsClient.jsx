
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAdminCompanionProfileById } from "@/hooks/useCompanion";

const formatLabel = (key) => {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const isImageUrl = (value) => {
  return (
    typeof value === "string" &&
    /^https?:\/\//i.test(value) &&
    /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(value)
  );
};

const isUrl = (value) => {
  return typeof value === "string" && /^https?:\/\//i.test(value);
};

const DetailValue = ({ value }) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-gray-400">N/A</span>;
  }

  if (typeof value === "boolean") {
    return <span>{value ? "Yes" : "No"}</span>;
  }

  if (typeof value === "number") {
    return <span>{value}</span>;
  }

  if (typeof value === "string") {
    if (isImageUrl(value)) {
      return (
        <a href={value} target="_blank" rel="noreferrer">
          <img
            src={value}
            alt="Companion"
            className="h-28 w-28 rounded-lg border object-cover"
          />
        </a>
      );
    }

    if (isUrl(value)) {
      return (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="break-all text-blue-600 underline"
        >
          {value}
        </a>
      );
    }

    return <span className="wrap-break-word">{value}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-gray-400">N/A</span>;
    }

    return (
      <div className="space-y-2">
        {value.map((item, index) => (
          <div key={index} className="rounded-lg bg-gray-50 p-2">
            {typeof item === "object" && item !== null ? (
              <DetailObject data={item} />
            ) : (
              <DetailValue value={item} />
            )}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    return <DetailObject data={value} />;
  }

  return <span>{String(value)}</span>;
};

const DetailObject = ({ data }) => {
  if (!data || typeof data !== "object") return null;

  const hiddenFields = [
    "password",
    "passwordHash",
    "otp",
    "otpHash",
    "verificationSelfieKey",
  ];

  const entries = Object.entries(data).filter(
    ([key]) => !hiddenFields.includes(key)
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="min-w-0 rounded-lg border bg-white p-4"
        >
          <p className="mb-2 text-xs font-semibold text-gray-500">
            {formatLabel(key)}
          </p>

          <div className="text-sm font-medium text-gray-800">
            <DetailValue value={value} />
          </div>
        </div>
      ))}
    </div>
  );
};

const getCompanionDetails = (response) => {
  return (
    response?.companion ||
    response?.profile ||
    response?.companionProfile ||
    response
  );
};

export default function AdminCompanionDetailsPage() {
  const params = useParams();
  const id = params.id;

  const { data, isLoading, isError, error } =
    useAdminCompanionProfileById(id);

  const companion = getCompanionDetails(data?.data);

  if (isLoading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading companion details...
      </div>
    );
  }

  if (isError || !companion || !data?.data) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-red-600">
          {error?.response?.data?.message ||
            "Unable to load companion details."}
        </p>

        <Link
          href="/dashboard/companions"
          className="inline-block rounded-lg bg-gray-800 px-4 py-2 text-sm text-white"
        >
          Back to Companions
        </Link>
      </div>
    );
  }

  const name =
    companion.user?.name ||
    companion.name ||
    [
      companion.user?.firstName,
      companion.user?.lastName,
    ].filter(Boolean).join(" ") ||
    "Companion Details";

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Companion Details
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Complete companion profile information.
          </p>
        </div>

        <Link
          href="/dashboard/companions"
          className="w-fit rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
        >
          Back to Companions
        </Link>
      </div>

      {/* Profile Overview */}
      <div className="flex flex-col gap-4 rounded-xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        {(companion.profilePhoto ||
          companion.profileImage ||
          companion.user?.profilePhoto) ? (
          <img
            src={
              companion.profilePhoto ||
              companion.profileImage ||
              companion.user?.profilePhoto
            }
            alt={name}
            className="h-24 w-24 rounded-full border object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 text-3xl font-bold text-gray-500">
            {name.charAt(0)}
          </div>
        )}

        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {name}
          </h2>

          <p className="mt-1 break-all text-sm text-gray-500">
            {companion.user?.email || companion.email || "N/A"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Companion ID: {companion.id || id}
          </p>

          {companion.status && (
            <span className="mt-3 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
              {companion.status}
            </span>
          )}
        </div>
      </div>

      {/* All Profile Details */}
      <section className="space-y-4 rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">
          Complete Profile Information
        </h2>

        <DetailObject data={companion} />
      </section>

      {/* Linked User Details */}
      {companion.user && (
        <section className="space-y-4 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Customer Account Information
          </h2>

          <DetailObject data={companion.user} />
        </section>
      )}
    </div>
  );
}
