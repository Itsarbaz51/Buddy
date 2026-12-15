"use client";

import { useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Fingerprint,
  RefreshCw,
  Search,
  TicketPercent,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import {
  useAdminSubscriptions,
  useAdminSubscriptionById,
} from "@/hooks/useSubscription";

const formatAmount = (amount, currency = "INR") => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

const formatDate = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusStyle = (status) => {
  const styles = {
    ACTIVE:
      "bg-emerald-100 text-emerald-700",
    PENDING:
      "bg-amber-100 text-amber-700",
    EXPIRED:
      "bg-slate-100 text-slate-600",
    CANCELLED:
      "bg-rose-100 text-rose-700",
    PAID:
      "bg-emerald-100 text-emerald-700",
    FAILED:
      "bg-rose-100 text-rose-700",
  };

  return styles[status] || "bg-slate-100 text-slate-600";
};

export default function SubscriptionPaymentsPage() {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const {
    data: subscriptionsResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useAdminSubscriptions({
    page,
    limit,
    status: status || undefined,
    search: search.trim() || undefined,
  });

  const {
    data: detailResponse,
    isLoading: isDetailLoading,
    isError: isDetailError,
  } = useAdminSubscriptionById(selectedId);

  const responseData =
    subscriptionsResponse?.data ??
    subscriptionsResponse;

  const subscriptions =
    responseData?.subscriptions ??
    responseData?.data ??
    [];

  const pagination =
    responseData?.pagination ??
    subscriptionsResponse?.pagination ??
    {};

  const detailData =
    detailResponse?.data ??
    detailResponse;

  const selectedSubscription =
    detailData?.subscription ??
    detailData?.data ??
    detailData;

  const activeCount = subscriptions.filter(
    (subscription) =>
      subscription.status === "ACTIVE"
  ).length;

  const pendingCount = subscriptions.filter(
    (subscription) =>
      subscription.status === "PENDING"
  ).length;

  const cancelledCount = subscriptions.filter(
    (subscription) =>
      subscription.status === "CANCELLED"
  ).length;

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Subscription Payments
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View customer subscriptions, plans, payments and coupon details.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Subscriptions"
          value={pagination?.total ?? 0}
          icon={<CreditCard size={22} />}
          color="blue"
        />

        <SummaryCard
          title="Active on This Page"
          value={activeCount}
          icon={<CalendarDays size={22} />}
          color="green"
        />

        <SummaryCard
          title="Pending on This Page"
          value={pendingCount}
          icon={<CreditCard size={22} />}
          color="yellow"
        />

        <SummaryCard
          title="Cancelled on This Page"
          value={cancelledCount}
          icon={<XCircle size={22} />}
          color="red"
        />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by customer, email, plan or coupon..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 lg:w-48"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending</option>
          <option value="EXPIRED">Expired</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex min-h-60 items-center justify-center text-sm text-slate-500">
            Loading subscriptions...
          </div>
        ) : isError ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-3 p-6 text-center">
            <XCircle size={32} className="text-rose-500" />

            <p className="font-medium text-slate-800">
              Unable to load subscriptions.
            </p>

            <p className="text-sm text-slate-500">
              {error?.response?.data?.message ||
                error?.message}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700"
            >
              Try Again
            </button>
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="flex min-h-60 flex-col items-center justify-center gap-2 p-6 text-center">
            <CreditCard
              size={36}
              className="text-slate-300"
            />

            <p className="font-medium text-slate-700">
              No subscriptions found
            </p>

            <p className="text-sm text-slate-500">
              Customer subscription records will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-230 text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Plan</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Coupon</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Validity</th>
                    <th className="px-5 py-4 text-right">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((subscription) => (
                    <tr
                      key={subscription.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {subscription.user?.name || "-"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {subscription.user?.email || "-"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {subscription.user?.mobileNumber ||
                            subscription.user?.phone ||
                            "-"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {subscription.plan?.name ||
                            subscription.planName ||
                            "-"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {subscription.validityDays} days
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {formatAmount(
                            subscription.finalAmount ??
                              subscription.price,
                            subscription.currency
                          )}
                        </p>

                        {subscription.discountAmount > 0 && (
                          <p className="mt-1 text-xs text-emerald-600">
                            Saved{" "}
                            {formatAmount(
                              subscription.discountAmount,
                              subscription.currency
                            )}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {subscription.couponCode ? (
                          <span className="inline-flex rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                            {subscription.couponCode}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            -
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            subscription.status
                          )}`}
                        >
                          {subscription.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        <p>
                          {formatDate(subscription.startsAt)}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          to{" "}
                          {formatDate(subscription.expiresAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedId(subscription.id)
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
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

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing {subscriptions.length} of{" "}
                {pagination?.total ?? 0} subscriptions
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPage((previous) =>
                      Math.max(previous - 1, 1)
                    )
                  }
                  disabled={page <= 1}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="px-2 text-sm text-slate-600">
                  Page {pagination?.page ?? page} of{" "}
                  {pagination?.totalPages ?? 1}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((previous) => previous + 1)
                  }
                  disabled={
                    page >=
                    (pagination?.totalPages ?? 1)
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedId("")}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Subscription Details
              </h2>

              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelectedId("")}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {isDetailLoading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading subscription details...
              </div>
            ) : isDetailError ||
              !selectedSubscription?.id ? (
              <div className="py-12 text-center text-sm text-rose-500">
                Unable to load subscription details.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-indigo-50 p-4 text-center">
                  <p className="text-sm text-slate-500">
                    Final Subscription Amount
                  </p>

                  <h3 className="mt-1 text-3xl font-bold text-slate-900">
                    {formatAmount(
                      selectedSubscription.finalAmount ??
                        selectedSubscription.price,
                      selectedSubscription.currency
                    )}
                  </h3>

                  <span
                    className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      selectedSubscription.status
                    )}`}
                  >
                    {selectedSubscription.status}
                  </span>
                </div>

                <DetailSection
                  title="Customer Details"
                  icon={
                    <UserRound
                      size={18}
                      className="text-indigo-600"
                    />
                  }
                >
                  <DetailRow
                    label="Customer Name"
                    value={
                      selectedSubscription.user?.name
                    }
                  />

                  <DetailRow
                    label="Email"
                    value={
                      selectedSubscription.user?.email
                    }
                  />

                  <DetailRow
                    label="Mobile Number"
                    value={
                      selectedSubscription.user
                        ?.mobileNumber ||
                      selectedSubscription.user?.phone
                    }
                  />

                  <DetailRow
                    label="User ID"
                    value={selectedSubscription.userId}
                  />
                </DetailSection>

                <DetailSection
                  title="Plan & Subscription"
                  icon={
                    <CalendarDays
                      size={18}
                      className="text-indigo-600"
                    />
                  }
                >
                  <DetailRow
                    label="Plan"
                    value={
                      selectedSubscription.plan?.name ||
                      selectedSubscription.planName
                    }
                  />

                  <DetailRow
                    label="Plan ID"
                    value={selectedSubscription.planId}
                  />

                  <DetailRow
                    label="Validity"
                    value={`${selectedSubscription.validityDays} days`}
                  />

                  <DetailRow
                    label="Booking Limit"
                    value={
                      selectedSubscription.bookingLimit ===
                      null
                        ? "Unlimited"
                        : selectedSubscription.bookingLimit
                    }
                  />

                  <DetailRow
                    label="Used Bookings"
                    value={
                      selectedSubscription.usedBookings
                    }
                  />

                  <DetailRow
                    label="Starts At"
                    value={formatDate(
                      selectedSubscription.startsAt
                    )}
                  />

                  <DetailRow
                    label="Expires At"
                    value={formatDate(
                      selectedSubscription.expiresAt
                    )}
                  />
                </DetailSection>

                <DetailSection
                  title="Pricing & Coupon"
                  icon={
                    <TicketPercent
                      size={18}
                      className="text-indigo-600"
                    />
                  }
                >
                  <DetailRow
                    label="Original Amount"
                    value={formatAmount(
                      selectedSubscription.originalAmount ??
                        selectedSubscription.price,
                      selectedSubscription.currency
                    )}
                  />

                  <DetailRow
                    label="Discount"
                    value={formatAmount(
                      selectedSubscription.discountAmount,
                      selectedSubscription.currency
                    )}
                  />

                  <DetailRow
                    label="Final Amount"
                    value={formatAmount(
                      selectedSubscription.finalAmount ??
                        selectedSubscription.price,
                      selectedSubscription.currency
                    )}
                  />

                  <DetailRow
                    label="Coupon Code"
                    value={
                      selectedSubscription.couponCode
                    }
                  />

                  <DetailRow
                    label="Coupon Usage"
                    value={
                      selectedSubscription.couponUsage
                        ?.status
                    }
                  />
                </DetailSection>

                <DetailSection
                  title="Payment Records"
                  icon={
                    <CreditCard
                      size={18}
                      className="text-indigo-600"
                    />
                  }
                >
                  {selectedSubscription.payments?.length ? (
                    selectedSubscription.payments.map(
                      (payment) => (
                        <div
                          key={payment.id}
                          className="rounded-lg border border-slate-200 p-3"
                        >
                          <DetailRow
                            label="Payment ID"
                            value={payment.id}
                          />

                          <DetailRow
                            label="Razorpay Order"
                            value={
                              payment.razorpayOrderId
                            }
                          />

                          <DetailRow
                            label="Razorpay Payment"
                            value={
                              payment.razorpayPaymentId
                            }
                          />

                          <DetailRow
                            label="Amount"
                            value={formatAmount(
                              payment.amount,
                              payment.currency
                            )}
                          />

                          <DetailRow
                            label="Status"
                            value={payment.status}
                          />

                          <DetailRow
                            label="Paid At"
                            value={formatDate(payment.paidAt)}
                          />
                        </div>
                      )
                    )
                  ) : (
                    <p className="text-sm text-slate-500">
                      No payment records found.
                    </p>
                  )}
                </DetailSection>

                <DetailSection
                  title="Record Information"
                  icon={
                    <Fingerprint
                      size={18}
                      className="text-indigo-600"
                    />
                  }
                >
                  <DetailRow
                    label="Subscription ID"
                    value={selectedSubscription.id}
                  />

                  <DetailRow
                    label="Created At"
                    value={formatDate(
                      selectedSubscription.createdAt
                    )}
                  />

                  <DetailRow
                    label="Updated At"
                    value={formatDate(
                      selectedSubscription.updatedAt
                    )}
                  />
                </DetailSection>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    yellow: "bg-amber-50 text-amber-600",
    red: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <div className={`rounded-lg p-2 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </h3>
    </div>
  );
}

function DetailSection({ title, icon, children }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-4 flex items-center gap-2">
        {icon}

        <h3 className="font-semibold text-slate-900">
          {title}
        </h3>
      </div>

      <div className="space-y-3">{children}</div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-sm text-slate-500">{label}</span>

      <span className="break-all text-sm font-medium text-slate-800 sm:max-w-[65%] sm:text-right">
        {value === null ||
        value === undefined ||
        value === ""
          ? "-"
          : value}
      </span>
    </div>
  );
}
