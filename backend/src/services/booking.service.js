import { prisma } from "../config/db.js";
import { randomInt } from "node:crypto";
import { consumeBookingUsage } from "./subscription.service.js";

// ============================================
// CONFIGURATION
// ============================================

const MAX_MEETUP_CODE_ATTEMPTS = 5;

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const bookingInclude = {
  companionProfile: {
    select: {
      id: true,
      userId: true,
      user: {
        select: {
          id: true,
          name: true,
          profilePhoto: true,
          city: true,
          state: true,
        },
      },
    },
  },

  customer: {
    select: {
      id: true,
      name: true,
      profilePhoto: true,
    },
  },
};

// ============================================
// GENERATE RANDOM MEETUP CODE
// ============================================

const generateMeetupCode = () => {
  return randomInt(100000, 1000000).toString();
};

// ============================================
// PROTECT PRIVATE MEETUP CODE
// ============================================

const formatBooking = (booking, userId = null) => {
  if (!booking) return null;

  const {
    meetupCode,
    meetupCodeAttempts,
    ...safeBooking
  } = booking;

  // Only customer can see the meetup code

  if (
    booking.customerId === userId &&
    booking.status === "ACCEPTED"
  ) {
    safeBooking.meetupCode = meetupCode;
  }

  return safeBooking;
};

// ============================================
// GENERATE CODE FOR OLD ACCEPTED BOOKINGS
// ============================================

const ensureMeetupCode = async (booking) => {
  if (
    !booking ||
    booking.status !== "ACCEPTED" ||
    booking.meetupCode
  ) {
    return booking;
  }

  await prisma.booking.updateMany({
    where: {
      id: booking.id,
      status: "ACCEPTED",
      meetupCode: null,
    },
    data: {
      meetupCode: generateMeetupCode(),
      meetupCodeAttempts: 0,
    },
  });

  return prisma.booking.findUnique({
    where: {
      id: booking.id,
    },
    include: bookingInclude,
  });
};

// ============================================
// CALCULATE TOTAL AMOUNT
// ============================================

const calculateTotalAmount = (
  hourlyRate,
  durationMinutes
) => {
  const rate = Number(hourlyRate);

  return Number(
    ((rate * durationMinutes) / 60).toFixed(2)
  );
};

// ============================================
// CHECK BOOKING CONFLICT
// ============================================

const checkBookingConflict = async (
  companionProfileId,
  startsAt,
  durationMinutes,
  excludeBookingId = null,
  db = prisma
) => {
  const requestedStart = new Date(startsAt);

  const requestedEnd = new Date(
    requestedStart.getTime() +
    durationMinutes * 60 * 1000
  );

  const existingBookings =
    await db.booking.findMany({
      where: {
        companionProfileId,

        status: {
          in: [
            "PENDING",
            "ACCEPTED",
            "MEETUP_STARTED",
          ],
        },

        ...(excludeBookingId && {
          id: {
            not: excludeBookingId,
          },
        }),
      },

      select: {
        id: true,
        status: true,
        startsAt: true,
        durationMinutes: true,
        meetupStartedAt: true,
        meetupEndsAt: true,
      },
    });

  const hasConflict = existingBookings.some(
    (booking) => {
      let existingStart;
      let existingEnd;

      // Use actual meetup timing for active meetups

      if (
        booking.status === "MEETUP_STARTED" &&
        booking.meetupStartedAt &&
        booking.meetupEndsAt
      ) {
        existingStart = new Date(
          booking.meetupStartedAt
        );

        existingEnd = new Date(
          booking.meetupEndsAt
        );
      } else {
        existingStart = new Date(
          booking.startsAt
        );

        existingEnd = new Date(
          existingStart.getTime() +
          booking.durationMinutes * 60 * 1000
        );
      }

      return (
        requestedStart < existingEnd &&
        requestedEnd > existingStart
      );
    }
  );

  return hasConflict;
};

// ============================================
// CREATE BOOKING WITH SUBSCRIPTION VALIDATION
// ============================================

export const createBooking = async (
  customerId,
  data
) => {
  const { latitude, longitude } = data;

  // ==========================================
  // VALIDATE GEO LOCATION
  // ==========================================

  const hasLocation =
    latitude != null || longitude != null;

  if (
    hasLocation &&
    (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    )
  ) {
    throw createError(
      "Invalid geo location",
      400
    );
  }

  // ==========================================
  // DATABASE TRANSACTION
  // ==========================================

  try {
    const booking = await prisma.$transaction(
      async (tx) => {

        // ====================================
        // CHECK ACTIVE SUBSCRIPTION
        // ====================================

        const subscriptionSetting =
          await tx.subscriptionSetting.findUnique({
            where: { id: "default" },
          });

        const subscription =
          await tx.subscription.findFirst({
            where: {
              userId: customerId,

              status: "ACTIVE",

              expiresAt: {
                gt: new Date(),
              },
            },

            orderBy: {
              createdAt: "desc",
            },
          });

        const subscriptionIsRequired =
          subscriptionSetting?.required === true;

        if (
          subscriptionIsRequired &&
          !subscription
        ) {
          throw createError(
            "Active subscription required. Please purchase a subscription plan to create a booking.",
            403
          );
        }

        // ====================================
        // CHECK BOOKING LIMIT
        // ====================================

        if (
          subscriptionIsRequired &&
          subscription &&
          subscription.bookingLimit !== null &&
          subscription.usedBookings >=
          subscription.bookingLimit
        ) {
          throw createError(
            "Your subscription booking limit has been reached.",
            403
          );
        }

        // ====================================
        // CHECK APPROVED COMPANION PROFILE
        // ====================================

        const companionProfile =
          await tx.companionProfile.findFirst({
            where: {
              id: data.companionProfileId,

              status: "APPROVED",
            },

            select: {
              id: true,
              userId: true,
              hourlyRate: true,
              status: true,
            },
          });

        if (!companionProfile) {
          throw createError(
            "Approved companion profile not found",
            404
          );
        }

        // ====================================
        // PREVENT SELF BOOKING
        // ====================================

        if (
          companionProfile.userId === customerId
        ) {
          throw createError(
            "You cannot book your own companion profile",
            400
          );
        }

        // ====================================
        // VALIDATE BOOKING DATE AND TIME
        // ====================================

        const startsAt = new Date(
          data.startsAt
        );

        if (
          Number.isNaN(startsAt.getTime()) ||
          startsAt <= new Date()
        ) {
          throw createError(
            "Booking date and time must be in the future",
            400
          );
        }

        // ====================================
        // CHECK BOOKING CONFLICT
        // ====================================

        const hasConflict =
          await checkBookingConflict(
            companionProfile.id,
            startsAt,
            data.durationMinutes,
            null,
            tx
          );

        if (hasConflict) {
          throw createError(
            "This companion already has a booking during the selected time",
            409
          );
        }

        // ====================================
        // CALCULATE BOOKING AMOUNT
        // ====================================

        const hourlyRate = Number(
          companionProfile.hourlyRate
        );

        const totalAmount =
          calculateTotalAmount(
            hourlyRate,
            data.durationMinutes
          );

        // ====================================
        // CONSUME SUBSCRIPTION BOOKING LIMIT
        // ====================================

        await consumeBookingUsage(
          customerId,
          tx
        );

        // ====================================
        // CREATE BOOKING
        // ====================================

        const newBooking =
          await tx.booking.create({
            data: {
              customerId,

              companionProfileId:
                companionProfile.id,

              startsAt,

              durationMinutes:
                data.durationMinutes,

              hourlyRate,

              totalAmount,

              currency: "INR",

              meetingLocation:
                data.meetingLocation,

              customerNote:
                data.customerNote || null,

              latitude:
                data.latitude ?? null,

              longitude:
                data.longitude ?? null,

              status: "PENDING",
            },

            include: bookingInclude,
          });

        return newBooking;
      },

      {
        isolationLevel: "Serializable",
      }
    );

    // ========================================
    // RETURN SAFE BOOKING RESPONSE
    // ========================================

    return formatBooking(
      booking,
      customerId
    );

  } catch (error) {
    // Handle concurrent database transactions

    if (error.code === "P2034") {
      throw createError(
        "Another booking request is being processed. Please try again.",
        409
      );
    }

    throw error;
  }
};

// ============================================
// GET MY BOOKINGS
// ============================================

export const getMyBookings = async (
  userId,
  filters
) => {
  const {
    page,
    limit,
    status,
    sortBy,
    sortOrder,
  } = filters;

  const where = {
    OR: [
      {
        customerId: userId,
      },

      {
        companionProfile: {
          is: {
            userId,
          },
        },
      },
    ],

    ...(status && { status }),
  };

  const skip = (page - 1) * limit;

  const [bookings, total] =
    await prisma.$transaction([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,

        orderBy: {
          [sortBy]: sortOrder,
        },

        include: bookingInclude,
      }),

      prisma.booking.count({
        where,
      }),
    ]);

  // Generate meetup code for old accepted bookings

  const safeBookings = await Promise.all(
    bookings.map(async (booking) => {
      let currentBooking = booking;

      if (
        booking.customerId === userId &&
        booking.status === "ACCEPTED" &&
        !booking.meetupCode
      ) {
        currentBooking =
          await ensureMeetupCode(booking);
      }

      return formatBooking(
        currentBooking,
        userId
      );
    })
  );

  return {
    bookings: safeBookings,

    pagination: {
      page,
      limit,
      total,

      totalPages:
        Math.ceil(total / limit),

      hasNextPage:
        page * limit < total,

      hasPreviousPage:
        page > 1,
    },
  };
};

// ============================================
// GET BOOKING BY ID
// ============================================

export const getBookingById = async (
  bookingId,
  user
) => {
  let booking =
    await prisma.booking.findUnique({
      where: {
        id: bookingId,
      },

      include: bookingInclude,
    });

  if (!booking) {
    throw createError(
      "Booking not found",
      404
    );
  }

  const isAdmin =
    user.role === "SUPER_ADMIN";

  const isCustomer =
    booking.customerId === user.id;

  const isCompanionOwner =
    booking.companionProfile.userId ===
    user.id;

  if (
    !isAdmin &&
    !isCustomer &&
    !isCompanionOwner
  ) {
    throw createError(
      "You are not authorized to view this booking",
      403
    );
  }

  // Generate code for old accepted bookings

  if (
    isCustomer &&
    booking.status === "ACCEPTED" &&
    !booking.meetupCode
  ) {
    booking = await ensureMeetupCode(
      booking
    );
  }

  return formatBooking(
    booking,
    user.id
  );
};

// ============================================
// CUSTOMER CANCEL BOOKING
// ============================================

export const cancelBooking = async (
  bookingId,
  customerId,
  cancellationReason
) => {
  const booking =
    await prisma.booking.findUnique({
      where: {
        id: bookingId,
      },
    });

  if (!booking) {
    throw createError(
      "Booking not found",
      404
    );
  }

  if (
    booking.customerId !== customerId
  ) {
    throw createError(
      "You cannot cancel this booking",
      403
    );
  }

  if (
    !["PENDING", "ACCEPTED"].includes(
      booking.status
    )
  ) {
    throw createError(
      "This booking cannot be cancelled",
      400
    );
  }

  const updatedBooking =
    await prisma.booking.updateMany({
      where: {
        id: bookingId,
        status: booking.status,
      },

      data: {
        status: "CANCELLED",
        cancellationReason,
        cancelledAt: new Date(),

        // Clear meetup code

        meetupCode: null,
        meetupCodeAttempts: 0,
      },
    });

  if (updatedBooking.count === 0) {
    throw createError(
      "Booking status changed. Please try again",
      409
    );
  }

  const result =
    await prisma.booking.findUnique({
      where: {
        id: bookingId,
      },

      include: bookingInclude,
    });

  return formatBooking(
    result,
    customerId
  );
};

// ============================================
// COMPANION ACCEPT / REJECT BOOKING
// ============================================

export const respondToBooking = async (
  bookingId,
  companionOwnerId,
  data
) => {
  const booking =
    await prisma.booking.findUnique({
      where: {
        id: bookingId,
      },

      include: bookingInclude,
    });

  if (!booking) {
    throw createError(
      "Booking not found",
      404
    );
  }

  if (
    booking.companionProfile.userId !==
    companionOwnerId
  ) {
    throw createError(
      "You cannot respond to this booking",
      403
    );
  }

  if (booking.status !== "PENDING") {
    throw createError(
      "Only pending bookings can be accepted or rejected",
      400
    );
  }

  if (data.status === "ACCEPTED") {
    const hasConflict =
      await checkBookingConflict(
        booking.companionProfileId,
        booking.startsAt,
        booking.durationMinutes,
        booking.id
      );

    if (hasConflict) {
      throw createError(
        "This time slot is no longer available",
        409
      );
    }
  }

  // Generate random code on acceptance

  const meetupCode =
    data.status === "ACCEPTED"
      ? generateMeetupCode()
      : null;

  const updatedBooking =
    await prisma.booking.updateMany({
      where: {
        id: bookingId,
        status: "PENDING",
      },

      data: {
        status: data.status,

        rejectionReason:
          data.status === "REJECTED"
            ? data.rejectionReason
            : null,

        respondedAt: new Date(),

        meetupCode,

        meetupCodeAttempts: 0,
      },
    });

  if (updatedBooking.count === 0) {
    throw createError(
      "Booking status changed. Please try again",
      409
    );
  }

  const result =
    await prisma.booking.findUnique({
      where: {
        id: bookingId,
      },

      include: bookingInclude,
    });

  // Companion will not receive meetup code

  return formatBooking(
    result,
    companionOwnerId
  );
};

// ============================================
// START MEETUP (NEW)
// ============================================

export const startMeetup = async (
  bookingId,
  companionOwnerId,
  meetupCode
) => {
  if (
    typeof meetupCode !== "string" ||
    !/^\d{6}$/.test(meetupCode)
  ) {
    throw createError(
      "Enter a valid 6-digit meetup code",
      400
    );
  }

  let result;

  try {
    result = await prisma.$transaction(
      async (tx) => {
        const booking =
          await tx.booking.findUnique({
            where: {
              id: bookingId,
            },

            include: bookingInclude,
          });

        if (!booking) {
          throw createError(
            "Booking not found",
            404
          );
        }

        // Only assigned companion can start meetup

        if (
          booking.companionProfile.userId !==
          companionOwnerId
        ) {
          throw createError(
            "You cannot start this meetup",
            403
          );
        }

        // Only accepted bookings can start

        if (
          booking.status !== "ACCEPTED"
        ) {
          throw createError(
            "Only accepted bookings can start a meetup",
            400
          );
        }

        // Check code availability

        if (!booking.meetupCode) {
          throw createError(
            "Meetup code is not available. Ask customer to refresh their bookings",
            400
          );
        }

        // Maximum wrong attempts

        if (
          booking.meetupCodeAttempts >=
          MAX_MEETUP_CODE_ATTEMPTS
        ) {
          throw createError(
            "Maximum meetup code attempts exceeded",
            429
          );
        }

        // Verify meetup code

        if (
          booking.meetupCode !== meetupCode
        ) {
          const updated =
            await tx.booking.updateMany({
              where: {
                id: bookingId,
                status: "ACCEPTED",

                meetupCodeAttempts: {
                  lt: MAX_MEETUP_CODE_ATTEMPTS,
                },
              },

              data: {
                meetupCodeAttempts: {
                  increment: 1,
                },
              },
            });

          if (updated.count === 0) {
            throw createError(
              "Booking status changed. Please try again",
              409
            );
          }

          // Return error instead of throwing here,
          // so wrong attempt is saved in database.

          return {
            invalidCode: true,

            remainingAttempts:
              MAX_MEETUP_CODE_ATTEMPTS -
              booking.meetupCodeAttempts -
              1,
          };
        }

        // Actual meetup start time

        const meetupStartedAt =
          new Date();

        // Calculate end time from booked duration

        const meetupEndsAt = new Date(
          meetupStartedAt.getTime() +
          booking.durationMinutes *
          60 *
          1000
        );

        // Check conflict with other bookings

        const hasConflict =
          await checkBookingConflict(
            booking.companionProfileId,
            meetupStartedAt,
            booking.durationMinutes,
            booking.id,
            tx
          );

        if (hasConflict) {
          throw createError(
            "Meetup conflicts with another booking",
            409
          );
        }

        // Start meetup and consume code

        const updated =
          await tx.booking.updateMany({
            where: {
              id: bookingId,
              status: "ACCEPTED",
              meetupCode,

              meetupCodeAttempts: {
                lt: MAX_MEETUP_CODE_ATTEMPTS,
              },
            },

            data: {
              status: "MEETUP_STARTED",

              meetupStartedAt,
              meetupEndsAt,

              meetupCompletedAt: null,

              // Code is single-use

              meetupCode: null,
              meetupCodeAttempts: 0,
            },
          });

        if (updated.count === 0) {
          throw createError(
            "Booking status changed. Please try again",
            409
          );
        }

        const updatedBooking =
          await tx.booking.findUnique({
            where: {
              id: bookingId,
            },

            include: bookingInclude,
          });

        return {
          invalidCode: false,
          booking: updatedBooking,
        };
      },

      {
        isolationLevel: "Serializable",
      }
    );
  } catch (error) {
    if (error.code === "P2034") {
      throw createError(
        "Booking is being updated. Please try again",
        409
      );
    }

    throw error;
  }

  // Throw after transaction commits

  if (result.invalidCode) {
    if (result.remainingAttempts <= 0) {
      throw createError(
        "Maximum meetup code attempts exceeded",
        429
      );
    }

    throw createError(
      `Invalid meetup code. ${result.remainingAttempts} attempts remaining`,
      400
    );
  }

  return formatBooking(
    result.booking,
    companionOwnerId
  );
};

// ============================================
// AUTOMATIC MEETUP COMPLETION (NEW)
// ============================================

export const completeExpiredMeetups =
  async () => {
    const now = new Date();

    const expiredBookings =
      await prisma.booking.findMany({
        where: {
          status: "MEETUP_STARTED",

          meetupEndsAt: {
            lte: now,
          },
        },

        select: {
          id: true,
          meetupEndsAt: true,
        },
      });

    let completedCount = 0;

    for (const booking of expiredBookings) {
      const updated =
        await prisma.booking.updateMany({
          where: {
            id: booking.id,

            status: "MEETUP_STARTED",

            meetupEndsAt: {
              lte: now,
            },
          },

          data: {
            status: "MEETUP_COMPLETED",

            meetupCompletedAt:
              booking.meetupEndsAt,

            completedAt:
              booking.meetupEndsAt,

            meetupCode: null,
          },
        });

      completedCount += updated.count;
    }

    return {
      completedCount,
    };
  };

// ============================================
// ADMIN GET ALL BOOKINGS
// ============================================

export const getAllBookings = async (
  filters
) => {
  const {
    page,
    limit,
    status,
    search,
    sortBy,
    sortOrder,
  } = filters;

  const where = {
    ...(status && { status }),

    ...(search && {
      OR: [
        {
          customer: {
            name: {
              contains: search,
            },
          },
        },

        {
          companionProfile: {
            user: {
              name: {
                contains: search,
              },
            },
          },
        },
      ],
    }),
  };

  const skip = (page - 1) * limit;

  const [bookings, total] =
    await prisma.$transaction([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,

        orderBy: {
          [sortBy]: sortOrder,
        },

        include: {
          ...bookingInclude,

          customer: {
            select: {
              id: true,
              name: true,
              profilePhoto: true,
              email: true,
              phone: true,
            },
          },
        },
      }),

      prisma.booking.count({
        where,
      }),
    ]);

  return {
    bookings: bookings.map(
      (booking) => formatBooking(booking)
    ),

    pagination: {
      page,
      limit,
      total,

      totalPages:
        Math.ceil(total / limit),

      hasNextPage:
        page * limit < total,

      hasPreviousPage:
        page > 1,
    },
  };
};

// ============================================
// ADMIN COMPLETE BOOKING
// ============================================

export const updateAdminBookingStatus =
  async (bookingId, data) => {
    const booking =
      await prisma.booking.findUnique({
        where: {
          id: bookingId,
        },
      });

    if (!booking) {
      throw createError(
        "Booking not found",
        404
      );
    }

    if (
      booking.status !== "ACCEPTED"
    ) {
      throw createError(
        "Only accepted bookings can be completed",
        400
      );
    }

    const updatedBooking =
      await prisma.booking.updateMany({
        where: {
          id: bookingId,
          status: "ACCEPTED",
        },

        data: {
          status: data.status,
          completedAt: new Date(),

          // Remove unused meetup code

          meetupCode: null,
          meetupCodeAttempts: 0,
        },
      });

    if (updatedBooking.count === 0) {
      throw createError(
        "Booking status changed. Please try again",
        409
      );
    }

    const result =
      await prisma.booking.findUnique({
        where: {
          id: bookingId,
        },

        include: bookingInclude,
      });

    return formatBooking(result);
  };