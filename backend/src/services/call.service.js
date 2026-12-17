import { prisma } from "../config/db.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const RING_TIMEOUT = 45000;
export const CONNECTION_TIMEOUT = 30000;

export const ACTIVE_CALL_STATUSES = [
  "RINGING",
  "ACCEPTED",
  "ONGOING",
];

const getCallableBookingFilter = () => ({
  OR: [
    {
      status: "ACCEPTED",
    },
    {
      status: "MEETUP_STARTED",
      meetupEndsAt: {
        gt: new Date(),
      },
    },
  ],
});

const userSelect = {
  id: true,
  name: true,
  profilePhoto: true,
  lastSeenAt: true,
};

const callInclude = {
  caller: {
    select: userSelect,
  },
  receiver: {
    select: userSelect,
  },
};

// ============================================
// CHECK BOOKING CALL PERMISSION
// ============================================

export const checkCallPermission = async (
  userId,
  bookingId,
  db = prisma
) => {
  const booking = await db.booking.findFirst({
    where: {
      id: bookingId,

      customer: {
        status: "ACTIVE",
        role: "CUSTOMER",
      },

      companionProfile: {
        status: "APPROVED",
        user: {
          status: "ACTIVE",
          role: "CUSTOMER",
        },
      },

      AND: [
        getCallableBookingFilter(),

        {
          OR: [
            {
              customerId: userId,
            },
            {
              companionProfile: {
                userId,
              },
            },
          ],
        },
      ],
    },

    include: {
      customer: {
        select: userSelect,
      },

      companionProfile: {
        select: {
          userId: true,
          user: {
            select: userSelect,
          },
        },
      },
    },
  });

  if (!booking) {
    throw createError(
      "Calling is allowed only for accepted bookings or active meetups",
      403
    );
  }

  const isCustomer =
    booking.customerId === userId;

  const receiver = isCustomer
    ? booking.companionProfile.user
    : booking.customer;

  if (receiver.id === userId) {
    throw createError(
      "You cannot call yourself",
      400
    );
  }

  return {
    booking,
    receiver,
  };
};

// ============================================
// GET ALLOWED CALLING CONTACTS
// ============================================

export const getCallingContacts = async (userId) => {
  const bookings = await prisma.booking.findMany({
    where: {
      customer: {
        status: "ACTIVE",
        role: "CUSTOMER",
      },

      companionProfile: {
        status: "APPROVED",

        user: {
          status: "ACTIVE",
          role: "CUSTOMER",
        },
      },

      AND: [
        getCallableBookingFilter(),

        {
          OR: [
            {
              customerId: userId,
            },
            {
              companionProfile: {
                userId,
              },
            },
          ],
        },
      ],
    },

    select: {
      id: true,
      customerId: true,
      startsAt: true,
      status: true,

      customer: {
        select: userSelect,
      },

      companionProfile: {
        select: {
          userId: true,

          user: {
            select: userSelect,
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const contacts = new Map();

  for (const booking of bookings) {
    const isCustomer =
      booking.customerId === userId;

    const otherUser = isCustomer
      ? booking.companionProfile.user
      : booking.customer;

    if (otherUser.id === userId) {
      continue;
    }

    if (!contacts.has(otherUser.id)) {
      contacts.set(otherUser.id, {
        id: otherUser.id,
        name: otherUser.name,
        profilePhoto: otherUser.profilePhoto,

        bookingId: booking.id,
        bookingStatus: booking.status,

        startsAt: booking.startsAt,

        canCall: true,
      });
    }
  }

  const contactList = Array.from(
    contacts.values()
  );

  if (!contactList.length) {
    return [];
  }

  // Find contacts with active push subscriptions

  const userIds = contactList.map((contact) => contact.id);
  const [subscriptions, expoTokens] = await Promise.all([
    prisma.pushSubscription.findMany({
      where: { userId: { in: userIds }, isActive: true },
      select: { userId: true },
      distinct: ["userId"],
    }),
    prisma.expoPushToken.findMany({
      where: { userId: { in: userIds }, isActive: true },
      select: { userId: true },
      distinct: ["userId"],
    }),
  ]);

  const pushEnabledUsers = new Set(
    [...subscriptions, ...expoTokens].map((subscription) => subscription.userId)
  );

  return contactList.map((contact) => ({
    ...contact,

    pushEnabled: pushEnabledUsers.has(
      contact.id
    ),
  }));
};

// ============================================
// CREATE CALL
// ============================================

export const initiateCall = async (callerId, data) => {
  return prisma.$transaction(
    async (tx) => {
      const { receiver } = await checkCallPermission(
        callerId,
        data.bookingId,
        tx
      );

      const receiverId = receiver.id;

      const activeCall = await tx.call.findFirst({
        where: {
          status: {
            in: ACTIVE_CALL_STATUSES,
          },

          OR: [
            {
              callerId: {
                in: [callerId, receiverId],
              },
            },
            {
              receiverId: {
                in: [callerId, receiverId],
              },
            },
          ],
        },
      });

      if (activeCall) {
        throw createError(
          "Caller or receiver is already busy",
          409
        );
      }

      return tx.call.create({
        data: {
          callerId,
          receiverId,
          bookingId: data.bookingId,
          type: data.type || "AUDIO",
          status: "RINGING",
        },

        include: callInclude,
      });
    },

    {
      isolationLevel: "Serializable",
    }
  );
};

// ============================================
// GET CALL WITH PARTICIPANT CHECK
// ============================================

export const getCallForUser = async (callId, userId) => {
  const call = await prisma.call.findFirst({
    where: {
      id: callId,

      OR: [
        { callerId: userId },
        { receiverId: userId },
      ],
    },

    include: callInclude,
  });

  if (!call) {
    throw createError(
      "Call not found or access denied",
      404
    );
  }

  return call;
};

// ============================================
// CHECK ACTIVE CALL PERMISSION
// ============================================

export const checkActiveCall = async (callId, userId) => {
  const call = await getCallForUser(callId, userId);

  if (!ACTIVE_CALL_STATUSES.includes(call.status)) {
    throw createError(
      "This call is no longer active",
      409
    );
  }

  const { receiver } = await checkCallPermission(
    userId,
    call.bookingId
  );

  const otherUserId =
    call.callerId === userId
      ? call.receiverId
      : call.callerId;

  if (receiver.id !== otherUserId) {
    throw createError(
      "Invalid call participants",
      403
    );
  }

  return call;
};

// ============================================
// GET PENDING INCOMING CALL
// ============================================

export const getPendingIncomingCall = async (userId) => {
  const call = await prisma.call.findFirst({
    where: {
      receiverId: userId,
      status: "RINGING",

      ringingAt: {
        gt: new Date(Date.now() - RING_TIMEOUT),
      },
    },

    orderBy: {
      ringingAt: "desc",
    },

    include: callInclude,
  });

  if (!call) {
    return null;
  }

  try {
    const activeCall = await checkActiveCall(
      call.id,
      userId
    );

    if (
      activeCall.status !== "RINGING" ||
      Date.now() - activeCall.ringingAt.getTime() >=
      RING_TIMEOUT
    ) {
      return null;
    }

    return activeCall;
  } catch (error) {
    if ([403, 404, 409].includes(error.statusCode)) {
      return null;
    }

    throw error;
  }
};

// ============================================
// GET ACTIVE CALL
// ============================================

export const getCurrentActiveCall = async (userId) => {
  const call = await prisma.call.findFirst({
    where: {
      status: {
        in: ACTIVE_CALL_STATUSES,
      },

      OR: [
        { callerId: userId },
        { receiverId: userId },
      ],
    },

    orderBy: {
      createdAt: "desc",
    },

    include: callInclude,
  });

  if (!call) {
    return null;
  }

  try {
    const activeCall = await checkActiveCall(
      call.id,
      userId
    );

    if (
      activeCall.status === "RINGING" &&
      Date.now() - activeCall.ringingAt.getTime() >=
      RING_TIMEOUT
    ) {
      return null;
    }

    if (
      activeCall.status === "ACCEPTED" &&
      activeCall.acceptedAt &&
      Date.now() - activeCall.acceptedAt.getTime() >=
      CONNECTION_TIMEOUT
    ) {
      return null;
    }

    return activeCall;
  } catch (error) {
    if ([403, 404, 409].includes(error.statusCode)) {
      return null;
    }

    throw error;
  }
};

// ============================================
// UPDATE CALL STATUS SAFELY
// ============================================

const updateCall = async (
  call,
  data,
  extraWhere = {}
) => {
  const result = await prisma.call.updateMany({
    where: {
      id: call.id,
      status: call.status,
      ...extraWhere,
    },

    data,
  });

  if (!result.count) {
    throw createError(
      "Call status has already changed or expired",
      409
    );
  }

  return prisma.call.findUnique({
    where: {
      id: call.id,
    },

    include: callInclude,
  });
};

// ============================================
// ACCEPT CALL
// ============================================

export const acceptCall = async (callId, userId) => {
  const call = await checkActiveCall(callId, userId);

  if (call.receiverId !== userId) {
    throw createError(
      "Only receiver can accept this call",
      403
    );
  }

  if (call.status !== "RINGING") {
    throw createError("Call is not ringing", 409);
  }

  if (
    Date.now() - call.ringingAt.getTime() >=
    RING_TIMEOUT
  ) {
    throw createError("Incoming call has expired", 409);
  }

  return updateCall(
    call,
    {
      status: "ACCEPTED",
      acceptedAt: new Date(),
    },
    {
      ringingAt: {
        gt: new Date(Date.now() - RING_TIMEOUT),
      },
    }
  );
};

// ============================================
// REJECT CALL
// ============================================

export const rejectCall = async (callId, userId) => {
  const call = await getCallForUser(callId, userId);

  if (call.receiverId !== userId) {
    throw createError(
      "Only receiver can reject this call",
      403
    );
  }

  if (call.status !== "RINGING") {
    throw createError("Call is not ringing", 409);
  }

  return updateCall(
    call,
    {
      status: "REJECTED",
      endedAt: new Date(),
      endedById: userId,
    },
    {
      ringingAt: {
        gt: new Date(Date.now() - RING_TIMEOUT),
      },
    }
  );
};

// ============================================
// CALL CONNECTED
// ============================================

export const connectCall = async (callId, userId) => {
  const call = await checkActiveCall(callId, userId);

  if (call.status === "ONGOING") {
    return call;
  }

  if (call.status !== "ACCEPTED") {
    throw createError(
      "Call must be accepted first",
      409
    );
  }

  try {
    return await updateCall(
      call,
      {
        status: "ONGOING",
        connectedAt: new Date(),
      },
      {
        acceptedAt: {
          gt: new Date(
            Date.now() - CONNECTION_TIMEOUT
          ),
        },
      }
    );
  } catch (error) {
    // Both participants may report connected together.

    if (error.statusCode === 409) {
      const latestCall = await getCallForUser(
        callId,
        userId
      );

      if (latestCall.status === "ONGOING") {
        return latestCall;
      }
    }

    throw error;
  }
};

// ============================================
// END CALL
// ============================================

export const endCall = async (callId, userId) => {
  const call = await getCallForUser(callId, userId);

  if (!ACTIVE_CALL_STATUSES.includes(call.status)) {
    return call;
  }

  const now = new Date();

  const durationSeconds = call.connectedAt
    ? Math.max(
      0,
      Math.floor(
        (now.getTime() -
          call.connectedAt.getTime()) / 1000
      )
    )
    : 0;

  let status = "COMPLETED";

  if (call.status === "RINGING") {
    status =
      call.callerId === userId
        ? "CANCELLED"
        : "REJECTED";
  }

  if (call.status === "ACCEPTED") {
    status = "CANCELLED";
  }

  return updateCall(call, {
    status,
    endedAt: now,
    endedById: userId,
    durationSeconds,
  });
};

// ============================================
// MISSED / FAILED CALL
// ============================================

export const terminateCall = async (
  callId,
  status,
  reason = null,
  expectedStatus = null
) => {
  if (!["MISSED", "FAILED"].includes(status)) {
    throw createError("Invalid termination status");
  }

  const call = await prisma.call.findUnique({
    where: {
      id: callId,
    },
  });

  if (
    !call ||
    !ACTIVE_CALL_STATUSES.includes(call.status)
  ) {
    return null;
  }

  if (
    expectedStatus &&
    call.status !== expectedStatus
  ) {
    return null;
  }

  if (
    status === "MISSED" &&
    call.status !== "RINGING"
  ) {
    return null;
  }

  const now = new Date();

  try {
    return await updateCall(call, {
      status,
      endedAt: now,
      failureReason: reason,

      durationSeconds: call.connectedAt
        ? Math.max(
          0,
          Math.floor(
            (now - call.connectedAt) / 1000
          )
        )
        : 0,
    });
  } catch (error) {
    if (error.statusCode === 409) {
      return null;
    }

    throw error;
  }
};

// ============================================
// GET CALL HISTORY
// ============================================

export const getCallHistory = async (userId, filters) => {
  const { page, limit } = filters;

  const where = {
    OR: [
      { callerId: userId },
      { receiverId: userId },
    ],
  };

  const [calls, total] = await prisma.$transaction([
    prisma.call.findMany({
      where,

      skip: (page - 1) * limit,
      take: limit,

      orderBy: {
        createdAt: "desc",
      },

      include: callInclude,
    }),

    prisma.call.count({ where }),
  ]);

  return {
    calls,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export const getMissedCallUnreadCount = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { missedCallsViewedAt: true },
  });
  if (!user) return 0;

  return prisma.call.count({
    where: {
      receiverId: userId,
      status: "MISSED",
      endedAt: { gt: user.missedCallsViewedAt },
    },
  });
};

export const markMissedCallsRead = async (userId) => {
  await prisma.user.update({
    where: { id: userId },
    data: { missedCallsViewedAt: new Date() },
  });
  return 0;
};
