import { Prisma } from "@prisma/client";
import { prisma } from "../config/db.js";

// ==================== CONSTANTS ====================

const MIN_PAYABLE_AMOUNT = new Prisma.Decimal(1);

const MAX_PAYMENT_PAISE = 2147483647;

const COUNTED_USAGE_STATUSES = [
  "RESERVED",
  "REDEEMED",
];

// ==================== ERROR HELPER ====================

const createError = (message, statusCode = 400) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

// ==================== DECIMAL HELPER ====================

const decimal = (value) => {
  return new Prisma.Decimal(value ?? 0);
};

// ==================== NORMALIZE COUPON ====================

const normalizeCouponCode = (code) => {
  return String(code || "")
    .trim()
    .toUpperCase();
};

// ==================== TRANSACTION HELPER ====================

const runTransaction = async (callback) => {
  try {
    return await prisma.$transaction(callback, {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,

      maxWait: 5000,

      timeout: 15000,
    });
  } catch (error) {
    if (error.code === "P2034") {
      throw createError(
        "Another request is being processed. Please try again.",
        409
      );
    }

    throw error;
  }
};

// ==================== COUPON INCLUDE ====================

const couponInclude = {
  couponPlans: {
    include: {
      plan: {
        select: {
          id: true,
          name: true,
          price: true,
          currency: true,
          validityDays: true,
          bookingLimit: true,
          isActive: true,
        },
      },
    },
  },

  _count: {
    select: {
      usages: true,
    },
  },
};

// ==================== USAGE INCLUDE ====================

const usageInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      mobileNumber: true,
    },
  },

  subscription: {
    select: {
      id: true,
      planId: true,
      planName: true,
      price: true,
      discountAmount: true,
      finalAmount: true,
      currency: true,
      status: true,
      startsAt: true,
      expiresAt: true,
      createdAt: true,
    },
  },
};

// ==================== COUPON STATUS ====================

const getCouponStatus = (coupon) => {
  const now = new Date();

  if (!coupon.isActive) {
    return "INACTIVE";
  }

  if (
    coupon.expiresAt &&
    new Date(coupon.expiresAt) <= now
  ) {
    return "EXPIRED";
  }

  if (new Date(coupon.startsAt) > now) {
    return "UPCOMING";
  }

  return "ACTIVE";
};

// ==================== COUPON USAGE COUNTS ====================

const getCouponUsageCounts = async (
  couponId,
  db = prisma
) => {
  const counts = await db.couponUsage.groupBy({
    by: ["status"],

    where: {
      couponId,
    },

    _count: {
      _all: true,
    },
  });

  const result = {
    reservedUses: 0,
    redeemedUses: 0,
    releasedUses: 0,
  };

  counts.forEach((item) => {
    if (item.status === "RESERVED") {
      result.reservedUses = item._count._all;
    }

    if (item.status === "REDEEMED") {
      result.redeemedUses = item._count._all;
    }

    if (item.status === "RELEASED") {
      result.releasedUses = item._count._all;
    }
  });

  return {
    ...result,

    totalUses:
      result.reservedUses +
      result.redeemedUses,
  };
};

// ==================== FORMAT COUPON ====================

const formatCoupon = async (
  coupon,
  db = prisma
) => {
  if (!coupon) return null;

  const usageCounts = await getCouponUsageCounts(
    coupon.id,
    db
  );

  const remainingUses =
    coupon.maxUses === null
      ? null
      : Math.max(
          0,
          coupon.maxUses - usageCounts.totalUses
        );

  return {
    ...coupon,

    status: getCouponStatus(coupon),

    planIds:
      coupon.couponPlans?.map(
        (item) => item.planId
      ) || [],

    plans:
      coupon.couponPlans?.map(
        (item) => item.plan
      ) || [],

    ...usageCounts,

    remainingUses,

    isUnlimited: coupon.maxUses === null,

    isExhausted:
      coupon.maxUses !== null &&
      remainingUses === 0,

    isAvailable:
      getCouponStatus(coupon) === "ACTIVE" &&
      (
        remainingUses === null ||
        remainingUses > 0
      ),
  };
};

// ==================== CHECK CUSTOMER ====================

const checkCustomer = async (
  userId,
  db = prisma
) => {
  const user = await db.user.findUnique({
    where: {
      id: userId,
    },

    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw createError("User not found.", 404);
  }

  if (user.role !== "CUSTOMER") {
    throw createError(
      "Only customers can use subscription coupons.",
      403
    );
  }

  if (user.status !== "ACTIVE") {
    throw createError(
      "Your account is not active.",
      403
    );
  }

  return user;
};

// ==================== CHECK PLAN IDS ====================

const checkPlanIds = async (
  planIds,
  db = prisma
) => {
  if (!Array.isArray(planIds)) {
    throw createError("Invalid plan IDs.");
  }

  if (!planIds.length) return;

  const uniquePlanIds = [...new Set(planIds)];

  if (uniquePlanIds.length !== planIds.length) {
    throw createError(
      "Duplicate plan IDs are not allowed."
    );
  }

  const plans = await db.plan.findMany({
    where: {
      id: {
        in: uniquePlanIds,
      },
    },

    select: {
      id: true,
    },
  });

  if (plans.length !== uniquePlanIds.length) {
    throw createError(
      "One or more selected subscription plans do not exist.",
      404
    );
  }
};

// ==================== VALIDATE COUPON RULES ====================

const validateCouponRules = (data) => {
  const discountValue = decimal(
    data.discountValue
  );

  if (
    !["PERCENTAGE", "FIXED"].includes(
      data.discountType
    )
  ) {
    throw createError("Invalid discount type.");
  }

  if (discountValue.lte(0)) {
    throw createError(
      "Discount value must be greater than zero."
    );
  }

  if (
    data.discountType === "PERCENTAGE" &&
    discountValue.gte(100)
  ) {
    throw createError(
      "Percentage discount must be less than 100%."
    );
  }

  if (
    data.maxDiscountAmount != null &&
    decimal(data.maxDiscountAmount).lte(0)
  ) {
    throw createError(
      "Maximum discount must be greater than zero."
    );
  }

  if (
    decimal(data.minPurchaseAmount).lt(0)
  ) {
    throw createError(
      "Minimum purchase amount cannot be negative."
    );
  }

  if (
    data.maxUses != null &&
    (
      !Number.isInteger(data.maxUses) ||
      data.maxUses < 1
    )
  ) {
    throw createError(
      "Invalid maximum coupon usage."
    );
  }

  if (
    !Number.isInteger(data.maxUsesPerUser) ||
    data.maxUsesPerUser < 1
  ) {
    throw createError(
      "Invalid per-user usage limit."
    );
  }

  if (
    data.maxUses != null &&
    data.maxUsesPerUser > data.maxUses
  ) {
    throw createError(
      "Per-user usage cannot exceed total usage limit."
    );
  }

  if (
    data.firstPurchaseOnly &&
    data.maxUsesPerUser !== 1
  ) {
    throw createError(
      "First purchase coupons must have a per-user usage limit of 1."
    );
  }

  const startsAt = new Date(data.startsAt);

  const expiresAt = data.expiresAt
    ? new Date(data.expiresAt)
    : null;

  if (Number.isNaN(startsAt.getTime())) {
    throw createError("Invalid start date.");
  }

  if (
    expiresAt &&
    Number.isNaN(expiresAt.getTime())
  ) {
    throw createError("Invalid expiry date.");
  }

  if (expiresAt && expiresAt <= startsAt) {
    throw createError(
      "Expiry date must be after start date."
    );
  }

  if (
    !data.applicableToAllPlans &&
    !data.planIds?.length
  ) {
    throw createError(
      "Please select at least one subscription plan."
    );
  }

  if (
    data.applicableToAllPlans &&
    data.planIds?.length
  ) {
    throw createError(
      "Specific plans cannot be selected for an all-plans coupon."
    );
  }
};

// ============================================================
// ADMIN: CREATE COUPON
// ============================================================

export const createCoupon = async (payload) => {
  const code = normalizeCouponCode(payload.code);

  const data = {
    code,

    title: payload.title,

    description:
      payload.description ?? null,

    discountType: payload.discountType,

    discountValue: payload.discountValue,

    maxDiscountAmount:
      payload.maxDiscountAmount ?? null,

    minPurchaseAmount:
      payload.minPurchaseAmount ?? 0,

    maxUses: payload.maxUses ?? null,

    maxUsesPerUser:
      payload.maxUsesPerUser ?? 1,

    firstPurchaseOnly:
      payload.firstPurchaseOnly ?? false,

    applicableToAllPlans:
      payload.applicableToAllPlans ?? true,

    planIds: payload.planIds ?? [],

    startsAt: payload.startsAt
      ? new Date(payload.startsAt)
      : new Date(),

    expiresAt: payload.expiresAt
      ? new Date(payload.expiresAt)
      : null,

    isActive: payload.isActive ?? true,
  };

  validateCouponRules(data);

  if (
    data.expiresAt &&
    data.expiresAt <= new Date()
  ) {
    throw createError(
      "Coupon expiry date must be in the future."
    );
  }

  try {
    return await runTransaction(async (tx) => {
      const existingCoupon =
        await tx.coupon.findUnique({
          where: {
            code,
          },
        });

      if (existingCoupon) {
        throw createError(
          "Coupon code already exists.",
          409
        );
      }

      await checkPlanIds(data.planIds, tx);

      const { planIds, ...couponData } = data;

      const coupon = await tx.coupon.create({
        data: {
          ...couponData,

          ...(planIds.length > 0
            ? {
                couponPlans: {
                  create: planIds.map(
                    (planId) => ({
                      planId,
                    })
                  ),
                },
              }
            : {}),
        },

        include: couponInclude,
      });

      return formatCoupon(coupon, tx);
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw createError(
        "Coupon code already exists.",
        409
      );
    }

    throw error;
  }
};

// ============================================================
// ADMIN: GET ALL COUPONS
// ============================================================

export const getAdminCoupons = async (
  query = {}
) => {
  const {
    page = 1,
    limit = 10,
    search,
    status,
    discountType,
    planId,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const skip = (page - 1) * limit;

  const now = new Date();

  const conditions = [];

  if (search) {
    conditions.push({
      OR: [
        {
          code: {
            contains: search,
          },
        },
        {
          title: {
            contains: search,
          },
        },
        {
          description: {
            contains: search,
          },
        },
      ],
    });
  }

  if (discountType) {
    conditions.push({
      discountType,
    });
  }

  if (planId) {
    conditions.push({
      OR: [
        {
          applicableToAllPlans: true,
        },
        {
          couponPlans: {
            some: {
              planId,
            },
          },
        },
      ],
    });
  }

  // Status filters

  if (status === "ACTIVE") {
    conditions.push({
      isActive: true,

      startsAt: {
        lte: now,
      },

      OR: [
        {
          expiresAt: null,
        },
        {
          expiresAt: {
            gt: now,
          },
        },
      ],
    });
  }

  if (status === "INACTIVE") {
    conditions.push({
      isActive: false,
    });
  }

  if (status === "EXPIRED") {
    conditions.push({
      isActive: true,

      expiresAt: {
        lte: now,
      },
    });
  }

  if (status === "UPCOMING") {
    conditions.push({
      isActive: true,

      startsAt: {
        gt: now,
      },

      OR: [
        {
          expiresAt: null,
        },
        {
          expiresAt: {
            gt: now,
          },
        },
      ],
    });
  }

  const where = conditions.length
    ? {
        AND: conditions,
      }
    : {};

  const allowedSortFields = [
    "code",
    "title",
    "discountValue",
    "startsAt",
    "expiresAt",
    "createdAt",
    "updatedAt",
  ];

  const safeSortBy =
    allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

  const safeSortOrder =
    sortOrder === "asc" ? "asc" : "desc";

  const [coupons, total] =
    await prisma.$transaction([
      prisma.coupon.findMany({
        where,

        skip,

        take: limit,

        orderBy: [
          {
            [safeSortBy]: safeSortOrder,
          },
          {
            id: "asc",
          },
        ],

        include: couponInclude,
      }),

      prisma.coupon.count({
        where,
      }),
    ]);

  // Fetch usage counts for all listed coupons together.

  const couponIds = coupons.map(
    (coupon) => coupon.id
  );

  const groupedCounts = couponIds.length
    ? await prisma.couponUsage.groupBy({
        by: ["couponId", "status"],

        where: {
          couponId: {
            in: couponIds,
          },
        },

        _count: {
          _all: true,
        },
      })
    : [];

  const countMap = new Map();

  groupedCounts.forEach((item) => {
    if (!countMap.has(item.couponId)) {
      countMap.set(item.couponId, {
        reservedUses: 0,
        redeemedUses: 0,
        releasedUses: 0,
      });
    }

    const counts = countMap.get(
      item.couponId
    );

    if (item.status === "RESERVED") {
      counts.reservedUses = item._count._all;
    }

    if (item.status === "REDEEMED") {
      counts.redeemedUses = item._count._all;
    }

    if (item.status === "RELEASED") {
      counts.releasedUses = item._count._all;
    }
  });

  const formattedCoupons = coupons.map(
    (coupon) => {
      const counts = countMap.get(
        coupon.id
      ) || {
        reservedUses: 0,
        redeemedUses: 0,
        releasedUses: 0,
      };

      const totalUses =
        counts.reservedUses +
        counts.redeemedUses;

      const remainingUses =
        coupon.maxUses === null
          ? null
          : Math.max(
              0,
              coupon.maxUses - totalUses
            );

      return {
        ...coupon,

        status: getCouponStatus(coupon),

        planIds: coupon.couponPlans.map(
          (item) => item.planId
        ),

        plans: coupon.couponPlans.map(
          (item) => item.plan
        ),

        ...counts,

        totalUses,

        remainingUses,

        isUnlimited:
          coupon.maxUses === null,

        isExhausted:
          remainingUses === 0,

        isAvailable:
          getCouponStatus(coupon) ===
            "ACTIVE" &&
          (
            remainingUses === null ||
            remainingUses > 0
          ),
      };
    }
  );

  return {
    coupons: formattedCoupons,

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

// ============================================================
// ADMIN: GET COUPON BY ID
// ============================================================

export const getAdminCouponById = async (
  couponId
) => {
  const coupon = await prisma.coupon.findUnique({
    where: {
      id: couponId,
    },

    include: couponInclude,
  });

  if (!coupon) {
    throw createError(
      "Coupon not found.",
      404
    );
  }

  return formatCoupon(coupon);
};

// ============================================================
// ADMIN: UPDATE COUPON
// ============================================================

export const updateCoupon = async (
  couponId,
  payload
) => {
  try {
    return await runTransaction(async (tx) => {
      const existingCoupon =
        await tx.coupon.findUnique({
          where: {
            id: couponId,
          },

          include: {
            couponPlans: true,
          },
        });

      if (!existingCoupon) {
        throw createError(
          "Coupon not found.",
          404
        );
      }

      const existingPlanIds =
        existingCoupon.couponPlans.map(
          (item) => item.planId
        );

      const applicableToAllPlans =
        payload.applicableToAllPlans ??
        existingCoupon.applicableToAllPlans;

      let planIds =
        payload.planIds ??
        existingPlanIds;

      if (
        applicableToAllPlans &&
        payload.planIds === undefined
      ) {
        planIds = [];
      }

      const mergedData = {
        ...existingCoupon,

        ...payload,

        applicableToAllPlans,

        planIds,
      };

      validateCouponRules(mergedData);

      if (
        payload.expiresAt !== undefined &&
        payload.expiresAt !== null &&
        new Date(payload.expiresAt) <=
          new Date()
      ) {
        throw createError(
          "Coupon expiry date must be in the future."
        );
      }

      // Check new coupon code

      if (payload.code !== undefined) {
        const code = normalizeCouponCode(
          payload.code
        );

        const duplicateCoupon =
          await tx.coupon.findFirst({
            where: {
              code,

              id: {
                not: couponId,
              },
            },
          });

        if (duplicateCoupon) {
          throw createError(
            "Coupon code already exists.",
            409
          );
        }
      }

      // Check existing usage before reducing limits

      const usageCounts =
        await getCouponUsageCounts(
          couponId,
          tx
        );

      if (
        mergedData.maxUses !== null &&
        mergedData.maxUses <
          usageCounts.totalUses
      ) {
        throw createError(
          `Maximum usage cannot be less than existing usage (${usageCounts.totalUses}).`,
          409
        );
      }

      // Check per-user usage limits

      const userUsageCounts =
        await tx.couponUsage.groupBy({
          by: ["userId"],

          where: {
            couponId,

            status: {
              in: COUNTED_USAGE_STATUSES,
            },
          },

          _count: {
            _all: true,
          },
        });

      const invalidUserUsage =
        userUsageCounts.some(
          (item) =>
            item._count._all >
            mergedData.maxUsesPerUser
        );

      if (invalidUserUsage) {
        throw createError(
          "New per-user limit is lower than existing coupon usage.",
          409
        );
      }

      await checkPlanIds(planIds, tx);

      const updateData = {};

      const allowedFields = [
        "title",
        "description",
        "discountType",
        "discountValue",
        "maxDiscountAmount",
        "minPurchaseAmount",
        "maxUses",
        "maxUsesPerUser",
        "firstPurchaseOnly",
        "applicableToAllPlans",
        "startsAt",
        "expiresAt",
        "isActive",
      ];

      allowedFields.forEach((field) => {
        if (payload[field] !== undefined) {
          updateData[field] =
            payload[field];
        }
      });

      if (payload.code !== undefined) {
        updateData.code =
          normalizeCouponCode(
            payload.code
          );
      }

      if (payload.startsAt !== undefined) {
        updateData.startsAt = new Date(
          payload.startsAt
        );
      }

      if (payload.expiresAt !== undefined) {
        updateData.expiresAt =
          payload.expiresAt === null
            ? null
            : new Date(payload.expiresAt);
      }

      // Update coupon

      await tx.coupon.update({
        where: {
          id: couponId,
        },

        data: updateData,
      });

      // Update assigned plans

      if (
        payload.planIds !== undefined ||
        payload.applicableToAllPlans !==
          undefined
      ) {
        await tx.couponPlan.deleteMany({
          where: {
            couponId,
          },
        });

        if (planIds.length > 0) {
          await tx.couponPlan.createMany({
            data: planIds.map(
              (planId) => ({
                couponId,
                planId,
              })
            ),
          });
        }
      }

      const updatedCoupon =
        await tx.coupon.findUnique({
          where: {
            id: couponId,
          },

          include: couponInclude,
        });

      return formatCoupon(
        updatedCoupon,
        tx
      );
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw createError(
        "Coupon code already exists.",
        409
      );
    }

    if (error.code === "P2025") {
      throw createError(
        "Coupon not found.",
        404
      );
    }

    throw error;
  }
};

// ============================================================
// ADMIN: UPDATE COUPON STATUS
// ============================================================

export const updateCouponStatus = async (
  couponId,
  isActive
) => {
  if (typeof isActive !== "boolean") {
    throw createError(
      "Invalid coupon status."
    );
  }

  return runTransaction(async (tx) => {
    const coupon =
      await tx.coupon.findUnique({
        where: {
          id: couponId,
        },
      });

    if (!coupon) {
      throw createError(
        "Coupon not found.",
        404
      );
    }

    if (
      isActive &&
      coupon.expiresAt &&
      coupon.expiresAt <= new Date()
    ) {
      throw createError(
        "Update the expiry date before activating this coupon."
      );
    }

    const updatedCoupon =
      await tx.coupon.update({
        where: {
          id: couponId,
        },

        data: {
          isActive,
        },

        include: couponInclude,
      });

    return formatCoupon(
      updatedCoupon,
      tx
    );
  });
};

// ============================================================
// ADMIN: DELETE COUPON
// ============================================================

export const deleteCoupon = async (
  couponId
) => {
  try {
    return await runTransaction(
      async (tx) => {
        const coupon =
          await tx.coupon.findUnique({
            where: {
              id: couponId,
            },

            include: {
              _count: {
                select: {
                  usages: true,
                },
              },
            },
          });

        if (!coupon) {
          throw createError(
            "Coupon not found.",
            404
          );
        }

        // Preserve coupon usage history.

        if (coupon._count.usages > 0) {
          throw createError(
            "This coupon has usage history and cannot be deleted. Please deactivate it instead.",
            409
          );
        }

        await tx.coupon.delete({
          where: {
            id: couponId,
          },
        });

        return {
          id: couponId,

          deleted: true,

          message:
            "Coupon deleted successfully.",
        };
      }
    );
  } catch (error) {
    if (error.code === "P2003") {
      throw createError(
        "Coupon has existing usage records. Please deactivate it instead.",
        409
      );
    }

    throw error;
  }
};

// ============================================================
// ADMIN: GET COUPON USAGE HISTORY
// ============================================================

export const getCouponUsages = async (
  couponId,
  query = {}
) => {
  const coupon = await prisma.coupon.findUnique({
    where: {
      id: couponId,
    },

    select: {
      id: true,
      code: true,
      title: true,
      maxUses: true,
    },
  });

  if (!coupon) {
    throw createError(
      "Coupon not found.",
      404
    );
  }

  const {
    page = 1,
    limit = 10,
    status,
    userId,
    subscriptionId,
    search,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const skip = (page - 1) * limit;

  const where = {
    couponId,

    ...(status ? { status } : {}),

    ...(userId ? { userId } : {}),

    ...(subscriptionId
      ? { subscriptionId }
      : {}),
  };

  if (search) {
    where.OR = [
      {
        couponCode: {
          contains: search,
        },
      },
      {
        user: {
          name: {
            contains: search,
          },
        },
      },
      {
        user: {
          email: {
            contains: search,
          },
        },
      },
      {
        user: {
          mobileNumber: {
            contains: search,
          },
        },
      },
      {
        subscription: {
          planName: {
            contains: search,
          },
        },
      },
    ];
  }

  const allowedSortFields = [
    "reservedAt",
    "redeemedAt",
    "releasedAt",
    "createdAt",
    "discountAmount",
    "finalAmount",
  ];

  const safeSortBy =
    allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

  const safeSortOrder =
    sortOrder === "asc" ? "asc" : "desc";

  const [usages, total] =
    await prisma.$transaction([
      prisma.couponUsage.findMany({
        where,

        skip,

        take: limit,

        orderBy: [
          {
            [safeSortBy]: safeSortOrder,
          },
          {
            id: "asc",
          },
        ],

        include: usageInclude,
      }),

      prisma.couponUsage.count({
        where,
      }),
    ]);

  const usageCounts =
    await getCouponUsageCounts(couponId);

  return {
    coupon,

    usages,

    summary: {
      ...usageCounts,

      remainingUses:
        coupon.maxUses === null
          ? null
          : Math.max(
              0,
              coupon.maxUses -
                usageCounts.totalUses
            ),
    },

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

// ============================================================
// CALCULATE COUPON DISCOUNT
// ============================================================

export const calculateCouponDiscount = (
  planPrice,
  coupon
) => {
  const originalAmount = decimal(planPrice);

  const discountValue = decimal(
    coupon.discountValue
  );

  if (originalAmount.lte(0)) {
    throw createError(
      "Invalid subscription plan price."
    );
  }

  if (
    originalAmount.lt(
      decimal(coupon.minPurchaseAmount)
    )
  ) {
    throw createError(
      `Minimum purchase amount of ₹${decimal(
        coupon.minPurchaseAmount
      ).toFixed(2)} is required for this coupon.`
    );
  }

  let discountAmount;

  // Percentage discount

  if (coupon.discountType === "PERCENTAGE") {
    if (
      discountValue.lte(0) ||
      discountValue.gte(100)
    ) {
      throw createError(
        "Invalid percentage discount."
      );
    }

    discountAmount = originalAmount
      .mul(discountValue)
      .div(100);
  }

  // Fixed amount discount

  else if (coupon.discountType === "FIXED") {
    if (discountValue.lte(0)) {
      throw createError(
        "Invalid fixed discount."
      );
    }

    discountAmount = discountValue;
  }

  else {
    throw createError(
      "Invalid coupon discount type."
    );
  }

  // Apply maximum discount limit

  if (coupon.maxDiscountAmount !== null &&
      coupon.maxDiscountAmount !== undefined) {
    const maximumDiscount = decimal(
      coupon.maxDiscountAmount
    );

    if (discountAmount.gt(maximumDiscount)) {
      discountAmount = maximumDiscount;
    }
  }

  // Round discount to 2 decimal places

  discountAmount =
    discountAmount.toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  if (discountAmount.lte(0)) {
    throw createError(
      "This coupon does not provide a valid discount."
    );
  }

  const finalAmount = originalAmount
    .minus(discountAmount)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  // Paid subscription flow requires a positive amount.

  if (finalAmount.lt(MIN_PAYABLE_AMOUNT)) {
    throw createError(
      "This coupon cannot be applied because the final payable amount must be at least ₹1."
    );
  }

  // Convert final amount to paise.

  const amountInPaise = finalAmount
    .mul(100)
    .toNumber();

  if (
    !Number.isSafeInteger(amountInPaise) ||
    amountInPaise < 100 ||
    amountInPaise > MAX_PAYMENT_PAISE
  ) {
    throw createError(
      "Invalid final payment amount."
    );
  }

  const discountPercentage = discountAmount
    .div(originalAmount)
    .mul(100)
    .toDecimalPlaces(2);

  return {
    originalAmount,

    discountAmount,

    finalAmount,

    amountInPaise,

    discountPercentage,
  };
};

// ============================================================
// INTERNAL: CHECK COUPON ELIGIBILITY
// ============================================================

const checkCouponEligibility = async (
  userId,
  planId,
  couponCode,
  db = prisma
) => {
  await checkCustomer(userId, db);

  const code = normalizeCouponCode(
    couponCode
  );

  if (!code) {
    throw createError(
      "Please enter a coupon code."
    );
  }

  const plan = await db.plan.findUnique({
    where: {
      id: planId,
    },

    select: {
      id: true,
      name: true,
      price: true,
      currency: true,
      validityDays: true,
      bookingLimit: true,
      isActive: true,
    },
  });

  if (!plan || !plan.isActive) {
    throw createError(
      "Subscription plan is not available.",
      404
    );
  }

  if (plan.currency !== "INR") {
    throw createError(
      "Coupon is not supported for this currency."
    );
  }

  const coupon = await db.coupon.findUnique({
    where: {
      code,
    },

    include: {
      couponPlans: {
        select: {
          planId: true,
        },
      },
    },
  });

  if (!coupon) {
    throw createError(
      "Invalid coupon code.",
      404
    );
  }

  // Check coupon status

  if (!coupon.isActive) {
    throw createError(
      "This coupon is no longer active."
    );
  }

  const now = new Date();

  if (coupon.startsAt > now) {
    throw createError(
      "This coupon is not available yet."
    );
  }

  if (
    coupon.expiresAt &&
    coupon.expiresAt <= now
  ) {
    throw createError(
      "This coupon has expired."
    );
  }

  // Check plan eligibility

  if (!coupon.applicableToAllPlans) {
    const isApplicable =
      coupon.couponPlans.some(
        (item) => item.planId === planId
      );

    if (!isApplicable) {
      throw createError(
        "This coupon is not applicable to the selected subscription plan."
      );
    }
  }

  // Check minimum purchase amount

  if (
    decimal(plan.price).lt(
      decimal(coupon.minPurchaseAmount)
    )
  ) {
    throw createError(
      `Minimum plan amount of ₹${decimal(
        coupon.minPurchaseAmount
      ).toFixed(2)} is required.`
    );
  }

  // Check first purchase restriction

  if (coupon.firstPurchaseOnly) {
    const previousPaidSubscription =
      await db.subscriptionPayment.findFirst({
        where: {
          userId,

          status: {
            in: ["PAID", "REFUNDED"],
          },
        },

        select: {
          id: true,
        },
      });

    if (previousPaidSubscription) {
      throw createError(
        "This coupon is only available for your first subscription purchase."
      );
    }
  }

  // Check total coupon usage

  const totalUses =
    await db.couponUsage.count({
      where: {
        couponId: coupon.id,

        status: {
          in: COUNTED_USAGE_STATUSES,
        },
      },
    });

  if (
    coupon.maxUses !== null &&
    totalUses >= coupon.maxUses
  ) {
    throw createError(
      "This coupon has reached its maximum usage limit.",
      409
    );
  }

  // Check customer usage limit

  const userUses =
    await db.couponUsage.count({
      where: {
        couponId: coupon.id,

        userId,

        status: {
          in: COUNTED_USAGE_STATUSES,
        },
      },
    });

  if (
    userUses >= coupon.maxUsesPerUser
  ) {
    throw createError(
      "You have reached the usage limit for this coupon.",
      409
    );
  }

  // Calculate discount

  const pricing = calculateCouponDiscount(
    plan.price,
    coupon
  );

  return {
    coupon,

    plan,

    pricing,

    totalUses,

    userUses,
  };
};

// ============================================================
// CUSTOMER: VALIDATE COUPON
// ============================================================

export const validateCoupon = async (
  userId,
  payload
) => {
  const {
    planId,
    couponCode,
  } = payload;

  const result =
    await checkCouponEligibility(
      userId,
      planId,
      couponCode
    );

  const {
    coupon,
    plan,
    pricing,
    totalUses,
    userUses,
  } = result;

  return {
    valid: true,

    message: "Coupon applied successfully.",

    coupon: {
      id: coupon.id,

      code: coupon.code,

      title: coupon.title,

      description: coupon.description,

      discountType: coupon.discountType,

      discountValue: Number(
        coupon.discountValue
      ),

      maxDiscountAmount:
        coupon.maxDiscountAmount === null
          ? null
          : Number(
              coupon.maxDiscountAmount
            ),

      minPurchaseAmount: Number(
        coupon.minPurchaseAmount
      ),

      expiresAt: coupon.expiresAt,

      firstPurchaseOnly:
        coupon.firstPurchaseOnly,
    },

    plan: {
      id: plan.id,

      name: plan.name,

      validityDays: plan.validityDays,

      bookingLimit: plan.bookingLimit,

      price: Number(plan.price),

      currency: plan.currency,
    },

    pricing: {
      originalAmount: Number(
        pricing.originalAmount
      ),

      discountAmount: Number(
        pricing.discountAmount
      ),

      finalAmount: Number(
        pricing.finalAmount
      ),

      amountInPaise:
        pricing.amountInPaise,

      discountPercentage: Number(
        pricing.discountPercentage
      ),

      currency: plan.currency,
    },

    usage: {
      remainingUses:
        coupon.maxUses === null
          ? null
          : Math.max(
              0,
              coupon.maxUses - totalUses
            ),

      remainingUserUses: Math.max(
        0,
        coupon.maxUsesPerUser -
          userUses
      ),
    },
  };
};

// ============================================================
// CUSTOMER: GET AVAILABLE COUPONS FOR A PLAN
// ============================================================

export const getAvailableCoupons = async (planId) => {
  const now = new Date();

  const coupons = await prisma.coupon.findMany({
    where: {
      isActive: true,
      startsAt: {
        lte: now,
      },
      AND: [
        {
          OR: [
            {
              expiresAt: null,
            },
            {
              expiresAt: {
                gt: now,
              },
            },
          ],
        },
        {
          OR: [
            {
              applicableToAllPlans: true,
            },
            {
              couponPlans: {
                some: {
                  planId,
                },
              },
            },
          ],
        },
      ],
    },
    select: {
      id: true,
      code: true,
      title: true,
      description: true,
      discountType: true,
      discountValue: true,
      maxDiscountAmount: true,
      minPurchaseAmount: true,
      expiresAt: true,
      firstPurchaseOnly: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return coupons.map((coupon) => ({
    ...coupon,
    discountValue: Number(coupon.discountValue),
    maxDiscountAmount:
      coupon.maxDiscountAmount === null
        ? null
        : Number(coupon.maxDiscountAmount),
    minPurchaseAmount: Number(
      coupon.minPurchaseAmount
    ),
  }));
};

// ============================================================
// INTERNAL: RESERVE COUPON FOR SUBSCRIPTION PURCHASE
// ============================================================

export const reserveCouponUsage = async ({
  userId,
  planId,
  subscriptionId,
  couponCode,
  tx,
}) => {
  // Must run inside the subscription purchase transaction.

  if (!tx || tx === prisma) {
    throw createError(
      "Coupon reservation requires a database transaction.",
      500
    );
  }

  const subscription =
    await tx.subscription.findUnique({
      where: {
        id: subscriptionId,
      },

      select: {
        id: true,
        userId: true,
        planId: true,
        price: true,
        currency: true,
        status: true,
        couponCode: true,
        discountAmount: true,
        finalAmount: true,
      },
    });

  if (!subscription) {
    throw createError(
      "Subscription not found.",
      404
    );
  }

  if (
    subscription.userId !== userId ||
    subscription.planId !== planId
  ) {
    throw createError(
      "Invalid subscription details.",
      403
    );
  }

  if (subscription.status !== "PENDING") {
    throw createError(
      "Coupon can only be reserved for a pending subscription.",
      409
    );
  }

  const code = normalizeCouponCode(
    couponCode
  );

  // Prevent duplicate reservation.

  const existingUsage =
    await tx.couponUsage.findUnique({
      where: {
        subscriptionId,
      },
    });

  if (existingUsage) {
    if (
      existingUsage.userId === userId &&
      existingUsage.couponCode === code &&
      existingUsage.status === "RESERVED"
    ) {
      const amountInPaise =
        decimal(existingUsage.finalAmount)
          .mul(100)
          .toNumber();

      if (
        !Number.isSafeInteger(amountInPaise) ||
        amountInPaise < 100 ||
        amountInPaise > MAX_PAYMENT_PAISE
      ) {
        throw createError(
          "Invalid reserved payment amount.",
          409
        );
      }

      return {
        usage: existingUsage,

        pricing: {
          originalAmount:
            existingUsage.originalAmount,

          discountAmount:
            existingUsage.discountAmount,

          finalAmount:
            existingUsage.finalAmount,

          amountInPaise,
        },
      };
    }

    throw createError(
      "A coupon has already been assigned to this subscription.",
      409
    );
  }

  // Revalidate coupon during actual purchase.

  const {
    coupon,
    plan,
    pricing,
  } = await checkCouponEligibility(
    userId,
    planId,
    code,
    tx
  );

  // Ensure subscription snapshot matches the current plan.

  if (
    !decimal(subscription.price).eq(
      plan.price
    ) ||
    subscription.currency !== plan.currency
  ) {
    throw createError(
      "Subscription plan pricing has changed. Please try again.",
      409
    );
  }

  // Do not modify an already-created payment.

  const existingPayment =
    await tx.subscriptionPayment.findFirst({
      where: {
        subscriptionId,
      },

      select: {
        id: true,
      },
    });

  if (existingPayment) {
    throw createError(
      "Coupon must be applied before creating the payment order.",
      409
    );
  }

  // Create coupon reservation.

  const usage = await tx.couponUsage.create({
    data: {
      couponId: coupon.id,

      userId,

      subscriptionId,

      couponCode: coupon.code,

      discountType: coupon.discountType,

      discountValue: coupon.discountValue,

      originalAmount:
        pricing.originalAmount,

      discountAmount:
        pricing.discountAmount,

      finalAmount:
        pricing.finalAmount,

      currency: plan.currency,

      status: "RESERVED",

      reservedAt: new Date(),

      // Do not automatically expire payable orders.
      reservationExpiresAt: null,
    },
  });

  // Save coupon pricing snapshot.

  await tx.subscription.update({
    where: {
      id: subscriptionId,
    },

    data: {
      couponCode: coupon.code,

      discountAmount:
        pricing.discountAmount,

      finalAmount:
        pricing.finalAmount,
    },
  });

  return {
    usage,

    coupon: {
      id: coupon.id,

      code: coupon.code,

      title: coupon.title,

      discountType: coupon.discountType,

      discountValue: coupon.discountValue,
    },

    pricing,
  };
};

// ============================================================
// INTERNAL: REDEEM COUPON AFTER SUCCESSFUL PAYMENT
// ============================================================

export const redeemCouponUsage = async (
  subscriptionId,
  tx
) => {
  if (!tx || tx === prisma) {
    throw createError(
      "Coupon redemption requires a database transaction.",
      500
    );
  }

  const usage =
    await tx.couponUsage.findUnique({
      where: {
        subscriptionId,
      },
    });

  // Subscription purchased without coupon.

  if (!usage) {
    const subscription =
      await tx.subscription.findUnique({
        where: {
          id: subscriptionId,
        },

        select: {
          couponCode: true,
          discountAmount: true,
        },
      });

    if (!subscription) {
      throw createError(
        "Subscription not found.",
        404
      );
    }

    if (
      subscription.couponCode ||
      decimal(
        subscription.discountAmount
      ).gt(0)
    ) {
      throw createError(
        "Coupon reservation record is missing.",
        409
      );
    }

    return null;
  }

  // Verify subscription pricing snapshot.

  const subscription =
    await tx.subscription.findUnique({
      where: {
        id: subscriptionId,
      },

      select: {
        id: true,
        userId: true,
        status: true,
        couponCode: true,
        price: true,
        discountAmount: true,
        finalAmount: true,
        currency: true,
      },
    });

  if (!subscription) {
    throw createError(
      "Subscription not found.",
      404
    );
  }

  if (
    subscription.userId !== usage.userId ||
    subscription.couponCode !==
      usage.couponCode ||
    subscription.currency !==
      usage.currency ||
    !decimal(subscription.price).eq(
      usage.originalAmount
    ) ||
    !decimal(
      subscription.discountAmount
    ).eq(usage.discountAmount) ||
    !decimal(
      subscription.finalAmount
    ).eq(usage.finalAmount)
  ) {
    throw createError(
      "Subscription coupon pricing mismatch.",
      409
    );
  }

  // Confirm that payment is marked PAID.
  // Payment must already be verified with Razorpay.

  const paidPayment =
    await tx.subscriptionPayment.findFirst({
      where: {
        subscriptionId,

        userId: usage.userId,

        status: "PAID",
      },

      select: {
        id: true,
        amount: true,
        currency: true,
        razorpayPaymentId: true,
      },
    });

  if (
    !paidPayment ||
    !paidPayment.razorpayPaymentId
  ) {
    throw createError(
      "Verified subscription payment is required before coupon redemption.",
      409
    );
  }

  const expectedAmount =
    decimal(usage.finalAmount)
      .mul(100)
      .toNumber();

  if (
    paidPayment.amount !== expectedAmount ||
    paidPayment.currency !== usage.currency
  ) {
    throw createError(
      "Coupon payment amount mismatch.",
      409
    );
  }

  // Idempotent payment verification.

  if (usage.status === "REDEEMED") {
    return usage;
  }

  if (usage.status !== "RESERVED") {
    throw createError(
      "Coupon reservation is no longer valid.",
      409
    );
  }

  const result =
    await tx.couponUsage.updateMany({
      where: {
        id: usage.id,

        status: "RESERVED",
      },

      data: {
        status: "REDEEMED",

        redeemedAt: new Date(),

        reservationExpiresAt: null,
      },
    });

  if (result.count !== 1) {
    throw createError(
      "Unable to redeem coupon. Please retry payment verification.",
      409
    );
  }

  return tx.couponUsage.findUnique({
    where: {
      id: usage.id,
    },
  });
};

// ============================================================
// INTERNAL: RELEASE UNUSED COUPON RESERVATION
// ============================================================

export const releaseCouponUsage = async ({
  subscriptionId,
  reason = "Subscription purchase cancelled.",
  tx,
}) => {
  if (!tx || tx === prisma) {
    throw createError(
      "Coupon release requires a database transaction.",
      500
    );
  }

  const usage =
    await tx.couponUsage.findUnique({
      where: {
        subscriptionId,
      },
    });

  if (!usage) {
    return null;
  }

  if (usage.status === "RELEASED") {
    return usage;
  }

  if (usage.status === "REDEEMED") {
    throw createError(
      "A redeemed coupon cannot be released.",
      409
    );
  }

  const subscription =
    await tx.subscription.findUnique({
      where: {
        id: subscriptionId,
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (
    !subscription ||
    subscription.status !== "CANCELLED"
  ) {
    throw createError(
      "Subscription must be cancelled before releasing its coupon.",
      409
    );
  }

  const payment =
    await tx.subscriptionPayment.findFirst({
      where: {
        subscriptionId,
      },

      select: {
        id: true,
      },
    });

  // Conservative release policy:
  // Any payment record may represent an external order,
  // including one created during a network failure.

  if (payment) {
    throw createError(
      "Coupon cannot be released until the payment order has been safely reconciled.",
      409
    );
  }

  const result =
    await tx.couponUsage.updateMany({
      where: {
        id: usage.id,

        status: "RESERVED",
      },

      data: {
        status: "RELEASED",

        releasedAt: new Date(),

        reservationExpiresAt: null,

        releaseReason: String(reason)
          .slice(0, 500),
      },
    });

  if (result.count !== 1) {
    throw createError(
      "Unable to release coupon reservation.",
      409
    );
  }

  return tx.couponUsage.findUnique({
    where: {
      id: usage.id,
    },
  });
};