
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAdminCustomerDetails } from "@/hooks/useAuth";

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const DetailItem = ({ label, value }) => (
  <div className="rounded-lg bg-gray-50 p-4">
    <p className="text-xs font-medium text-gray-500">{label}</p>
    <p className="mt-1 wrap-break-word text-sm font-semibold text-gray-800">
      {value ?? "N/A"}
    </p>
  </div>
);

const Section = ({ title, children }) => (
  <section className="rounded-xl border bg-white p-5 shadow-sm">
    <h2 className="mb-4 text-lg font-bold text-gray-800">
      {title}
    </h2>
    {children}
  </section>
);

export default function CustomerDetailsPage() {
  const params = useParams();
  const id = params.id;

  const { data, isLoading, isError, error } =
    useAdminCustomerDetails(id);

  const customer = data?.data?.customer;

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        Loading customer details...
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-red-600">
          {error?.response?.data?.message ||
            "Unable to load customer details"}
        </p>

        <Link
          href="/dashboard/customers"
          className="inline-block rounded-lg bg-gray-800 px-4 py-2 text-sm text-white"
        >
          Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Customer Details
          </h1>
          <p className="text-sm text-gray-500">
            Complete information about this customer.
          </p>
        </div>

        <Link
          href="/dashboard/customers"
          className="w-fit rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
        >
          Back to Customers
        </Link>
      </div>

      {/* Customer Overview */}
      <div className="flex flex-col gap-5 rounded-xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        {customer.profilePhoto ? (
          <img
            src={customer.profilePhoto}
            alt={customer.name || "Customer"}
            className="h-24 w-24 rounded-full border object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 text-3xl font-bold text-gray-500">
            {customer.name?.charAt(0) || "C"}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-gray-900">
            {customer.name || "N/A"}
          </h2>
          <p className="mt-1 break-all text-sm text-gray-500">
            {customer.email}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Customer ID: {customer.id}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                customer.status === "ACTIVE"
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              Account: {customer.status}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                customer.verificationStatus === "APPROVED"
                  ? "bg-green-100 text-green-700"
                  : customer.verificationStatus === "REJECTED"
                  ? "bg-red-100 text-red-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}
            >
              Verification: {customer.verificationStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <Section title="Personal Information">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="First Name" value={customer.firstName} />
          <DetailItem label="Last Name" value={customer.lastName} />
          <DetailItem label="Full Name" value={customer.name} />
          <DetailItem label="Date of Birth" value={customer.dateOfBirth ? new Date(customer.dateOfBirth).toLocaleDateString("en-IN") : "N/A"} />
          <DetailItem label="Gender" value={customer.gender} />
          <DetailItem label="Email" value={customer.email} />
          <DetailItem label="Email Verified" value={customer.emailVerified ? "Yes" : "No"} />
          <DetailItem label="Mobile Number" value={customer.mobileNumber || customer.phone} />
        </div>
      </Section>

      {/* Address Information */}
      <Section title="Location Information">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="State" value={customer.state} />
          <DetailItem label="City" value={customer.city} />
          <DetailItem label="Latitude" value={customer.latitude} />
          <DetailItem label="Longitude" value={customer.longitude} />
        </div>
      </Section>

      {/* Account Information */}
      <Section title="Account Information">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="User ID" value={customer.id} />
          <DetailItem label="Role" value={customer.role} />
          <DetailItem label="Account Status" value={customer.status} />
          <DetailItem label="Verification Status" value={customer.verificationStatus} />
          <DetailItem label="Registered At" value={formatDate(customer.createdAt)} />
          <DetailItem label="Last Updated" value={formatDate(customer.updatedAt)} />
          <DetailItem label="Last Login" value={formatDate(customer.lastLoginAt)} />
          <DetailItem label="Verified At" value={formatDate(customer.verifiedAt)} />
        </div>

        {customer.rejectionReason && (
          <div className="mt-4 rounded-lg bg-red-50 p-4">
            <p className="text-xs font-semibold text-red-600">
              Verification Rejection Reason
            </p>
            <p className="mt-1 text-sm text-red-700">
              {customer.rejectionReason}
            </p>
          </div>
        )}
      </Section>

      {/* Verification Selfie */}
      {customer.verificationSelfieUrl && (
        <Section title="Verification Selfie">
          <img
            src={customer.verificationSelfieUrl}
            alt="Customer verification selfie"
            className="h-64 max-w-full rounded-lg border object-contain"
          />
        </Section>
      )}

      {/* Gallery Photos */}
      <Section title="Gallery Photos">
        {customer.galleryPhotos?.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {customer.galleryPhotos.map((photo, index) => (
              <img
                key={`${photo}-${index}`}
                src={photo}
                alt={`Customer gallery ${index + 1}`}
                className="h-40 w-full rounded-lg border object-cover"
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            No gallery photos available.
          </p>
        )}
      </Section>
    </div>
  );
}
