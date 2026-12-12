"use client";

import { useState, useEffect } from "react";

import {
  Phone,
  PhoneMissed,
  Video,
  Search,
  Users,
  History,
  RefreshCw,
  Loader2,
  WifiOff,
  ShieldCheck,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";

import {
  useCallingContacts,
  useCallHistory,
  CALL_QUERY_KEYS,
} from "@/hooks/useCall";

import { useSocket } from "@/providers/SocketProvider";

import { useGlobalCall } from "@/providers/CallProvider";

import CallNotificationSettings from "@/components/CallNotificationSettings";

// ============================================
// HELPERS
// ============================================

const formatDuration = (seconds = 0) => {
  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remaining = seconds % 60;

  const time = `${String(minutes).padStart(
    2,
    "0"
  )}:${String(remaining).padStart(2, "0")}`;

  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${time}`
    : time;
};

const formatDate = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

// ============================================
// AVATAR COMPONENT
// ============================================

function Avatar({
  user,
  size = "h-14 w-14",
  online,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [user?.profilePhoto]);

  return (
    <div className={`relative shrink-0 ${size}`}>

      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-indigo-600">

        {user?.profilePhoto && !failed ? (
          <img
            src={user.profilePhoto}
            alt={user.name || "User"}
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="text-xl font-bold">
            {user?.name
              ?.charAt(0)
              ?.toUpperCase() || "U"}
          </span>
        )}

      </div>

      {typeof online === "boolean" && (
        <span
          className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${
            online
              ? "bg-emerald-500"
              : "bg-slate-400"
          }`}
        />
      )}

    </div>
  );
}

// ============================================
// MAIN CONNECT PAGE
// ============================================

export default function CallPage() {
  const queryClient = useQueryClient();

  // ==========================================
  // GLOBAL SOCKET PROVIDER
  // ==========================================

  const {
    socketConnected,
    user,
  } = useSocket();

  // ==========================================
  // GLOBAL CALL PROVIDER
  // ==========================================

  const {
    activeCall,
    incomingCall,
    isPreparing,
    handleStartCall,
  } = useGlobalCall();

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const enabled =
    Boolean(user?.id) &&
    user?.role === "CUSTOMER" &&
    (!user?.status || user.status === "ACTIVE");

  // ==========================================
  // PAGE STATES
  // ==========================================

  const [activeTab, setActiveTab] =
    useState("contacts");

  const [search, setSearch] = useState("");

  const [historyPage, setHistoryPage] =
    useState(1);

  // ==========================================
  // REST API HOOKS
  // ==========================================

  const contactsQuery = useCallingContacts({
    enabled,
  });

  const historyQuery = useCallHistory(
    {
      page: historyPage,
      limit: 20,
    },
    {
      enabled:
        enabled && activeTab === "history",
    }
  );

  const contacts =
    contactsQuery.data?.data || [];

  const callHistory =
    historyQuery.data?.data || [];

  const pagination =
    historyQuery.data?.pagination;

  // ==========================================
  // REFRESH CALL DATA
  // ==========================================

  const refreshCallData = () => {
    queryClient.invalidateQueries({
      queryKey: CALL_QUERY_KEYS.all,
    });

    queryClient.invalidateQueries({
      queryKey: ["notifications"],
    });
  };

  // ==========================================
  // FILTER CONTACTS
  // ==========================================

  const filteredContacts = contacts.filter(
    (contact) =>
      contact.canCall &&
      contact.bookingStatus === "ACCEPTED" &&
      contact.name
        ?.toLowerCase()
        .includes(
          search.toLowerCase().trim()
        )
  );

  // ==========================================
  // ONLINE USERS COUNT
  // ==========================================

  const onlineCount = contacts.filter(
    (contact) => contact.isOnline
  ).length;

  // ==========================================
  // CALL BUSY STATUS
  // ==========================================

  const busy =
    isPreparing ||
    Boolean(activeCall) ||
    Boolean(incomingCall);

  // ==========================================
  // CONTACT CONNECTION STATUS
  // ==========================================

  const getConnectionStatus = (contact) => {
    if (contact.isOnline) {
      return {
        label: "Online",
        className: "text-emerald-600",
      };
    }

    if (
      contact.pushEnabled ||
      contact.connectionStatus ===
        "PUSH_AVAILABLE"
    ) {
      return {
        label: "Notification available",
        className: "text-amber-600",
      };
    }

    return {
      label: "Offline",
      className: "text-slate-400",
    };
  };

  // ==========================================
  // RENDER PAGE
  // ==========================================

  return (
    <main className="min-h-[60vh] bg-[#F6F8FC]">

      <div className="mx-auto max-w-5xl px-3 py-5 sm:px-6 lg:px-8">

        {/* ==================================
            PAGE HEADER
        ================================== */}

        <div className="mb-5 flex items-start justify-between gap-3">

          <div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Connect
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Stay connected with your bookings
            </p>

          </div>

          <button
            type="button"
            onClick={refreshCallData}
            aria-label="Refresh connections"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          >
            <RefreshCw
              size={18}
              className={
                contactsQuery.isFetching ||
                historyQuery.isFetching
                  ? "animate-spin"
                  : ""
              }
            />
          </button>

        </div>

        {/* ==================================
            CONNECTION STATUS
        ================================== */}

        <div
          className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            socketConnected
              ? "border-emerald-100 bg-emerald-50 text-emerald-700"
              : "border-amber-100 bg-amber-50 text-amber-700"
          }`}
        >

          {socketConnected ? (
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          ) : (
            <WifiOff size={15} />
          )}

          {socketConnected
            ? "Calling service is connected"
            : "Calling service is disconnected"}

        </div>

        {/* ==================================
            NOTIFICATION SETTINGS
        ================================== */}

        {enabled && (
          <CallNotificationSettings />
        )}

        {/* ==================================
            STATISTICS CARDS
        ================================== */}

        <div className="mb-5 grid grid-cols-2 gap-3">

          {/* TOTAL CONNECTIONS */}

          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users size={20} />
            </div>

            <p className="text-2xl font-bold text-slate-900">
              {contacts.length}
            </p>

            <p className="text-xs text-slate-500">
              Your connections
            </p>

          </div>

          {/* ONLINE CONNECTIONS */}

          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Phone size={20} />
            </div>

            <p className="text-2xl font-bold text-slate-900">
              {onlineCount}
            </p>

            <p className="text-xs text-slate-500">
              Available online
            </p>

          </div>

        </div>

        {/* ==================================
            TABS
        ================================== */}

        <div className="mb-4 flex gap-1 rounded-2xl border border-slate-100 bg-white p-1.5">

          {/* CONNECTIONS TAB */}

          <button
            type="button"
            onClick={() =>
              setActiveTab("contacts")
            }
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${
              activeTab === "contacts"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Users size={17} />

            Connections

          </button>

          {/* CALL HISTORY TAB */}

          <button
            type="button"
            onClick={() =>
              setActiveTab("history")
            }
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${
              activeTab === "history"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <History size={17} />

            Call History

          </button>

        </div>

        {/* ==================================
            CONTACTS TAB
        ================================== */}

        {activeTab === "contacts" && (
          <>

            {/* SEARCH */}

            <div className="relative mb-4">

              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search your connections..."
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-indigo-500"
              />

            </div>

            {/* ==================================
                LOADING CONNECTIONS
            ================================== */}

            {contactsQuery.isLoading && (
              <div className="flex flex-col items-center py-16">

                <Loader2
                  size={30}
                  className="animate-spin text-indigo-600"
                />

                <p className="mt-3 text-sm text-slate-500">
                  Loading connections...
                </p>

              </div>
            )}

            {/* ==================================
                CONTACTS ERROR
            ================================== */}

            {contactsQuery.isError && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-center">

                <p className="text-sm text-red-600">
                  Unable to load connections
                </p>

                <button
                  type="button"
                  onClick={() =>
                    contactsQuery.refetch()
                  }
                  className="mt-3 text-sm font-semibold text-red-700"
                >
                  Try again
                </button>

              </div>
            )}

            {/* ==================================
                EMPTY CONTACTS
            ================================== */}

            {!contactsQuery.isLoading &&
              !contactsQuery.isError &&
              filteredContacts.length === 0 && (

                <div className="rounded-2xl border border-slate-100 bg-white px-5 py-12 text-center">

                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-500">

                    <Users size={30} />

                  </div>

                  <h3 className="font-bold text-slate-900">
                    {search
                      ? "No matching connections"
                      : "No connections yet"}
                  </h3>

                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
                    {search
                      ? "Try searching with a different name."
                      : "Users will appear here once your booking has been accepted."}
                  </p>

                </div>

              )}

            {/* ==================================
                CONTACT LIST
            ================================== */}

            {!contactsQuery.isError && (

              <div className="grid gap-3 md:grid-cols-2">

                {filteredContacts.map((contact) => {

                  const connectionStatus =
                    getConnectionStatus(contact);

                  return (

                    <div
                      key={contact.id}
                      className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:border-indigo-100"
                    >

                      <div className="flex items-center gap-3">

                        {/* PROFILE PHOTO */}

                        <Avatar
                          user={contact}
                          online={Boolean(
                            contact.isOnline
                          )}
                        />

                        {/* USER INFORMATION */}

                        <div className="min-w-0 flex-1">

                          <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                            {contact.name}
                          </h3>

                          {/* CONNECTION STATUS */}

                          <p
                            className={`mt-0.5 text-xs ${connectionStatus.className}`}
                          >
                            {connectionStatus.label}
                          </p>

                          {/* ACCEPTED BOOKING */}

                          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-600">

                            <ShieldCheck size={13} />

                            Booking accepted

                          </div>

                        </div>

                        {/* ==================================
                            AUDIO CALL BUTTON
                        ================================== */}

                        <button
                          type="button"
                          disabled={
                            busy ||
                            !socketConnected ||
                            !enabled
                          }
                          onClick={() =>
                            handleStartCall(
                              contact,
                              "AUDIO"
                            )
                          }
                          aria-label={`Audio call ${contact.name}`}
                          title="Audio Call"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >

                          <Phone size={19} />

                        </button>

                        {/* ==================================
                            VIDEO CALL BUTTON
                        ================================== */}

                        <button
                          type="button"
                          disabled={
                            busy ||
                            !socketConnected ||
                            !enabled
                          }
                          onClick={() =>
                            handleStartCall(
                              contact,
                              "VIDEO"
                            )
                          }
                          aria-label={`Video call ${contact.name}`}
                          title="Video Call"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >

                          <Video size={20} />

                        </button>

                      </div>

                    </div>

                  );
                })}

              </div>

            )}

            {/* ==================================
                PRIVACY MESSAGE
            ================================== */}

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">

              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-indigo-600"
              />

              <div>

                <p className="text-xs font-semibold text-indigo-900">
                  Private & booking-based calling
                </p>

                <p className="mt-1 text-xs leading-5 text-indigo-700/70">
                  You can only call users with accepted
                  bookings. Your mobile number is never
                  shared through this calling feature.
                </p>

              </div>

            </div>

          </>
        )}

        {/* ==================================
            CALL HISTORY TAB
        ================================== */}

        {activeTab === "history" && (

          <div className="space-y-3">

            {/* HISTORY LOADING */}

            {historyQuery.isLoading && (

              <div className="flex justify-center py-14">

                <Loader2
                  size={28}
                  className="animate-spin text-indigo-600"
                />

              </div>

            )}

            {/* HISTORY ERROR */}

            {historyQuery.isError && (

              <div className="rounded-xl bg-red-50 p-5 text-center text-sm text-red-600">

                Unable to load call history.

                <button
                  type="button"
                  onClick={() =>
                    historyQuery.refetch()
                  }
                  className="ml-2 font-semibold"
                >
                  Retry
                </button>

              </div>

            )}

            {/* EMPTY CALL HISTORY */}

            {!historyQuery.isLoading &&
              !historyQuery.isError &&
              callHistory.length === 0 && (

                <div className="rounded-2xl bg-white py-14 text-center">

                  <History
                    size={35}
                    className="mx-auto mb-3 text-slate-300"
                  />

                  <p className="font-semibold text-slate-700">
                    No call history
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Your recent calls will appear here
                  </p>

                </div>

              )}

            {/* ==================================
                CALL HISTORY LIST
            ================================== */}

            {!historyQuery.isError &&
              callHistory.map((call) => {

                const unsuccessful = [
                  "MISSED",
                  "REJECTED",
                  "FAILED",
                  "CANCELLED",
                  "BUSY",
                ].includes(call.status);

                return (

                  <div
                    key={call.id}
                    className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
                  >

                    {/* CALLER AVATAR */}

                    <Avatar
                      user={call.caller}
                      size="h-12 w-12"
                    />

                    {/* CALL DETAILS */}

                    <div className="min-w-0 flex-1">

                      <h3 className="truncate text-sm font-bold text-slate-900">

                        {call.caller?.name} →{" "}
                        {call.receiver?.name}

                      </h3>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">

                        {unsuccessful ? (

                          <PhoneMissed
                            size={14}
                            className="text-red-500"
                          />

                        ) : (

                          <Phone
                            size={14}
                            className="text-emerald-500"
                          />

                        )}

                        <span>

                          {call.type === "VIDEO"
                            ? "Video"
                            : "Audio"}{" "}

                          call

                        </span>

                        <span>•</span>

                        <span
                          className={
                            unsuccessful
                              ? "text-red-500"
                              : "text-emerald-600"
                          }
                        >
                          {call.status.toLowerCase()}
                        </span>

                      </div>

                      {/* CALL DATE */}

                      <p className="mt-1 text-[11px] text-slate-400">

                        {formatDate(call.createdAt)}

                      </p>

                    </div>

                    {/* CALL TYPE AND DURATION */}

                    <div className="text-right">

                      {call.type === "VIDEO" ? (

                        <Video
                          size={19}
                          className="ml-auto text-slate-400"
                        />

                      ) : (

                        <Phone
                          size={18}
                          className="ml-auto text-slate-400"
                        />

                      )}

                      <p className="mt-2 text-xs font-medium text-slate-500">

                        {formatDuration(
                          call.durationSeconds
                        )}

                      </p>

                    </div>

                  </div>

                );
              })}

            {/* ==================================
                HISTORY PAGINATION
            ================================== */}

            {pagination?.totalPages > 1 && (

              <div className="flex items-center justify-between py-3">

                {/* PREVIOUS PAGE */}

                <button
                  type="button"
                  disabled={
                    historyPage <= 1 ||
                    historyQuery.isFetching
                  }
                  onClick={() =>
                    setHistoryPage(
                      (page) => page - 1
                    )
                  }
                  className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                {/* PAGE NUMBER */}

                <span className="text-xs text-slate-500">

                  {historyPage} /{" "}
                  {pagination.totalPages}

                </span>

                {/* NEXT PAGE */}

                <button
                  type="button"
                  disabled={
                    historyPage >=
                      pagination.totalPages ||
                    historyQuery.isFetching
                  }
                  onClick={() =>
                    setHistoryPage(
                      (page) => page + 1
                    )
                  }
                  className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>

              </div>

            )}

          </div>

        )}

      </div>

    </main>
  );
}