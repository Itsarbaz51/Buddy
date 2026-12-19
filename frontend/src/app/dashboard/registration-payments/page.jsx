
"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  UserRound,
  Mail,
  Phone,
  Fingerprint,
  X,
} from "lucide-react";

import {
  useRegistrationPayments,
  useRegistrationPaymentById,
  useRegistrationPaymentSettings,
  useUpdateRegistrationPaymentSettings,
} from "@/hooks/useRegistrationPayment";

export default function RegistrationPaymentsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState("");
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [paymentSettings, setPaymentSettings] = useState({
    enabled: false,
    MALE: "10",
    FEMALE: "10",
    OTHER: "10",
    PREFER_NOT_TO_SAY: "10",
  });

  const {
    data: settingsResponse,
    isLoading: isSettingsLoading,
    refetch: refetchSettings,
  } = useRegistrationPaymentSettings(true);

  const updateSettings = useUpdateRegistrationPaymentSettings();

  useEffect(() => {
    const payload = settingsResponse?.data ?? settingsResponse;
    if (!payload) return;
    const amounts = payload.amounts;
    // Synchronize server query data into the editable settings form.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPaymentSettings({
      enabled: Boolean(payload.enabled),
      MALE: String((amounts?.MALE ?? payload.maleAmount ?? 1000) / 100),
      FEMALE: String((amounts?.FEMALE ?? payload.femaleAmount ?? 1000) / 100),
      OTHER: String((amounts?.OTHER ?? payload.otherAmount ?? 1000) / 100),
      PREFER_NOT_TO_SAY: String(
        (amounts?.PREFER_NOT_TO_SAY ?? payload.preferNotToSayAmount ?? 1000) / 100
      ),
    });
  }, [settingsResponse]);

  // Fetch registration payments
  const {
    data: paymentsResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useRegistrationPayments({
    page,
    limit,
    status: status || undefined,
  });

  // Fetch selected payment details
  const {
    data: paymentDetailResponse,
    isLoading: isDetailLoading,
    isError: isDetailError,
  } = useRegistrationPaymentById(selectedPaymentId);

  // Handle API response structures
  // Normalize registration payments API response
const paymentsPayload = paymentsResponse?.data ?? paymentsResponse;

const payments = Array.isArray(paymentsPayload?.data)
  ? paymentsPayload.data
  : Array.isArray(paymentsPayload?.payments)
  ? paymentsPayload.payments
  : Array.isArray(paymentsPayload)
  ? paymentsPayload
  : [];

const pagination =
  paymentsPayload?.pagination ||
  paymentsResponse?.pagination ||
  {};

// Normalize payment details API response
const paymentDetailPayload =
  paymentDetailResponse?.data ?? paymentDetailResponse;

const selectedPayment =
  paymentDetailPayload?.data ||
  paymentDetailPayload?.payment ||
  paymentDetailPayload;

  // Format amount
  const formatAmount = (amount, currency = "INR") => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0) / 100);
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Status styles
  const getStatusStyle = (paymentStatus) => {
    switch (paymentStatus) {
      case "PAID":
        return "bg-green-100 text-green-700";

      case "PENDING":
        return "bg-yellow-100 text-yellow-700";

      case "FAILED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Summary counts for current page
  const paidCount = payments.filter(
    (payment) => payment.status === "PAID"
  ).length;

  const pendingCount = payments.filter(
    (payment) => payment.status === "PENDING"
  ).length;

  const failedCount = payments.filter(
    (payment) => payment.status === "FAILED"
  ).length;

  // Status filter
  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  // Open payment details
  const handleViewPayment = (paymentId) => {
    setSelectedPaymentId(paymentId);
  };

  // Close payment details
  const handleCloseModal = () => {
    setSelectedPaymentId("");
  };

  return (
    <div className="min-h-screen space-y-6 bg-gray-50 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Registration Payments
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor customer registration payments.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Registration payment control</h2>
            <p className="mt-1 text-sm text-gray-500">
              When disabled, users can create their ID without payment.
            </p>
          </div>
          <label className="inline-flex items-center gap-3 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={paymentSettings.enabled}
              onChange={(event) =>
                setPaymentSettings((current) => ({
                  ...current,
                  enabled: event.target.checked,
                }))
              }
              className="h-5 w-5 accent-blue-600"
            />
            Payment required
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["MALE", "Male"],
            ["FEMALE", "Female"],
            ["OTHER", "Other"],
            ["PREFER_NOT_TO_SAY", "Prefer not to say"],
          ].map(([key, label]) => (
            <label key={key} className="text-sm font-medium text-gray-700">
              {label} amount (₹)
              <input
                type="number"
                min="1"
                step="0.01"
                value={paymentSettings[key]}
                onChange={(event) =>
                  setPaymentSettings((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
          ))}
        </div>

        <button
          type="button"
          disabled={isSettingsLoading || updateSettings.isPending}
          onClick={async () => {
            const rupeesToPaise = (value) =>
              Math.round(Number(value) * 100);
            try {
              await updateSettings.mutateAsync({
                enabled: paymentSettings.enabled,
                maleAmount: rupeesToPaise(paymentSettings.MALE),
                femaleAmount: rupeesToPaise(paymentSettings.FEMALE),
                otherAmount: rupeesToPaise(paymentSettings.OTHER),
                preferNotToSayAmount: rupeesToPaise(paymentSettings.PREFER_NOT_TO_SAY),
              });
              toast.success("Registration payment settings saved.");
              refetchSettings();
            } catch (error) {
              toast.error(error?.response?.data?.message || "Unable to save settings.");
            }
          }}
          className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Save settings
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Payments"
          value={pagination?.total ?? 0}
          icon={<CreditCard size={22} />}
          color="blue"
        />

        <SummaryCard
          title="Paid on This Page"
          value={paidCount}
          icon={<CheckCircle2 size={22} />}
          color="green"
        />

        <SummaryCard
          title="Pending on This Page"
          value={pendingCount}
          icon={<Clock size={22} />}
          color="yellow"
        />

        <SummaryCard
          title="Failed on This Page"
          value={failedCount}
          icon={<XCircle size={22} />}
          color="red"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">
            Payment History
          </h2>

          <p className="text-sm text-gray-500">
            View all customer registration transactions.
          </p>
        </div>

        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 sm:w-48"
        >
          <option value="">All Status</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

        {isLoading ? (
          <div className="flex min-h-60 items-center justify-center">
            <div className="text-sm text-gray-500">
              Loading registration payments...
            </div>
          </div>
        ) : isError ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-3 p-6 text-center">
            <XCircle size={32} className="text-red-500" />

            <p className="font-medium text-gray-800">
              Unable to load registration payments.
            </p>

            <p className="text-sm text-gray-500">
              {error?.response?.data?.message || error?.message}
            </p>

            <button
              onClick={() => refetch()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 p-6 text-center">
            <CreditCard size={36} className="text-gray-300" />

            <p className="font-medium text-gray-700">
              No registration payments found
            </p>

            <p className="text-sm text-gray-500">
              Registration payment records will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-275 text-left text-sm">

                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Payment ID</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Order ID</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="transition hover:bg-gray-50"
                    >

                      {/* Payment ID */}
                      <td className="px-5 py-4">
                        <span className="font-medium text-gray-800">
                          {payment.id}
                        </span>
                      </td>

                      {/* Customer Details */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-800">
                          {payment.user?.name ||
                            `${payment.user?.firstName || ""} ${
                              payment.user?.lastName || ""
                            }`.trim() ||
                            "-"}
                        </div>

                        <div className="mt-1 text-xs text-gray-500">
                          {payment.user?.email || "-"}
                        </div>

                        <div className="mt-1 text-xs text-gray-500">
                          {payment.user?.mobileNumber ||
                            payment.user?.phone ||
                            "-"}
                        </div>

                        <div className="mt-1 text-xs text-gray-400">
                          ID: {payment.userId || "-"}
                        </div>
                      </td>

                      {/* Razorpay Order ID */}
                      <td className="px-5 py-4 text-gray-600">
                        {payment.razorpayOrderId || "-"}
                      </td>

                      {/* Amount */}
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {formatAmount(
                          payment.amount,
                          payment.currency
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            payment.status
                          )}`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(payment.createdAt)}
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() =>
                            handleViewPayment(payment.id)
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">

              <p className="text-sm text-gray-500">
                Showing {payments.length} of{" "}
                {pagination?.total ?? 0} payments
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() =>
                    setPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={page <= 1}
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="px-2 text-sm text-gray-600">
                  Page {pagination?.page ?? page} of{" "}
                  {pagination?.totalPages ?? 1}
                </span>

                <button
                  onClick={() => setPage((prev) => prev + 1)}
                  disabled={
                    page >= (pagination?.totalPages ?? 1)
                  }
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Payment Details Modal */}
      {selectedPaymentId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={handleCloseModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Payment Details
              </h2>

              <button
                onClick={handleCloseModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {isDetailLoading ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Loading payment details...
              </div>
            ) : isDetailError || !selectedPayment?.id ? (
              <div className="py-12 text-center text-sm text-red-500">
                Unable to load payment details.
              </div>
            ) : (
              <div className="space-y-4">

                {/* Payment Amount */}
                <div className="rounded-xl bg-gray-50 p-4 text-center">
                  <p className="text-sm text-gray-500">
                    Registration Amount
                  </p>

                  <h3 className="mt-1 text-3xl font-bold text-gray-900">
                    {formatAmount(
                      selectedPayment.amount,
                      selectedPayment.currency
                    )}
                  </h3>

                  <span
                    className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      selectedPayment.status
                    )}`}
                  >
                    {selectedPayment.status}
                  </span>
                </div>

                {/* Customer Details */}
                <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">

                  <div className="mb-4 flex items-center gap-2">
                    <UserRound
                      size={18}
                      className="text-blue-600"
                    />

                    <h3 className="font-semibold text-gray-900">
                      Customer Details
                    </h3>
                  </div>

                  <div className="space-y-3">

                    <DetailRow
                      label="Customer Name"
                      value={selectedPayment.user?.name}
                    />

                    <DetailRow
                      label="First Name"
                      value={selectedPayment.user?.firstName}
                    />

                    <DetailRow
                      label="Last Name"
                      value={selectedPayment.user?.lastName}
                    />

                    <div className="flex items-start gap-2">
                      <Mail
                        size={15}
                        className="mt-0.5 shrink-0 text-gray-400"
                      />

                      <div className="min-w-0 flex-1">
                        <DetailRow
                          label="Email"
                          value={selectedPayment.user?.email}
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Phone
                        size={15}
                        className="mt-0.5 shrink-0 text-gray-400"
                      />

                      <div className="min-w-0 flex-1">
                        <DetailRow
                          label="Mobile Number"
                          value={
                            selectedPayment.user?.mobileNumber ||
                            selectedPayment.user?.phone
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Fingerprint
                        size={15}
                        className="mt-0.5 shrink-0 text-gray-400"
                      />

                      <div className="min-w-0 flex-1">
                        <DetailRow
                          label="User ID"
                          value={selectedPayment.userId}
                        />
                      </div>
                    </div>

                  </div>
                </div>

                {/* Payment Details */}
                <div className="rounded-xl border border-gray-200 p-4">

                  <h3 className="mb-3 font-semibold text-gray-900">
                    Transaction Details
                  </h3>

                  <div className="space-y-3">

                    <DetailRow
                      label="Payment ID"
                      value={selectedPayment.id}
                    />

                    <DetailRow
                      label="Pending Registration ID"
                      value={selectedPayment.pendingRegistrationId}
                    />

                    <DetailRow
                      label="Razorpay Order ID"
                      value={selectedPayment.razorpayOrderId}
                    />

                    <DetailRow
                      label="Razorpay Payment ID"
                      value={selectedPayment.razorpayPaymentId}
                    />

                    <DetailRow
                      label="Currency"
                      value={selectedPayment.currency}
                    />

                    <DetailRow
                      label="Created At"
                      value={formatDate(selectedPayment.createdAt)}
                    />

                    <DetailRow
                      label="Updated At"
                      value={formatDate(selectedPayment.updatedAt)}
                    />

                  </div>
                </div>

              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Summary Card Component
function SummaryCard({ title, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {title}
        </p>

        <div className={`rounded-lg p-2 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-gray-900">
        {value}
      </h3>
    </div>
  );
}

// Detail Row Component
function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-gray-100 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">

      <span className="text-sm text-gray-500">
        {label}
      </span>

      <span className="break-all text-sm font-medium text-gray-800 sm:max-w-[65%] sm:text-right">
        {value || "-"}
      </span>

    </div>
  );
}
