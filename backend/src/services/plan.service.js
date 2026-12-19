import { prisma } from "../config/db.js";

export const getSubscriptionSetting = async () => {
  return prisma.subscriptionSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", required: false },
  });
};

export const updateSubscriptionSetting = async (required) => {
  if (typeof required !== "boolean") {
    throw createError("required must be a boolean", 400);
  }
  return prisma.subscriptionSetting.upsert({
    where: { id: "default" },
    update: { required },
    create: { id: "default", required },
  });
};

// ============================================
// ERROR HELPER
// ============================================

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ============================================
// CREATE PLAN
// ============================================

export const createPlan = async (payload) => {
  const existingPlan = await prisma.plan.findUnique({
    where: {
      name: payload.name,
    },
  });

  if (existingPlan) {
    throw createError(
      "A plan with this name already exists",
      409
    );
  }

  try {
    const plan = await prisma.plan.create({
      data: {
        name: payload.name,
        description: payload.description ?? null,
        price: payload.price,
        currency: payload.currency || "INR",
        validityDays: payload.validityDays,
        bookingLimit: payload.bookingLimit ?? null,
        features: payload.features || [],
        targetGenders: payload.targetGenders || [],
        isActive: payload.isActive ?? true,
        isPopular: payload.isPopular ?? false,
        sortOrder: payload.sortOrder ?? 0,
      },
    });

    return plan;

  } catch (error) {
    if (error.code === "P2002") {
      throw createError(
        "A plan with this name already exists",
        409
      );
    }

    throw error;
  }
};

// ============================================
// GET ACTIVE PLANS — PUBLIC / CUSTOMER
// ============================================

export const getActivePlans = async (gender) => {
  const plans = await prisma.plan.findMany({
    where: {
      isActive: true,
    },

    orderBy: [
      {
        sortOrder: "asc",
      },
      {
        price: "asc",
      },
    ],
  });

  if (!gender) return plans;

  return plans.filter((plan) => {
    const targetGenders = Array.isArray(plan.targetGenders)
      ? plan.targetGenders
      : [];
    return targetGenders.length === 0 || targetGenders.includes(gender);
  });
};

// ============================================
// GET ACTIVE PLAN BY ID — PUBLIC / CUSTOMER
// ============================================

export const getPlanById = async (planId) => {
  const plan = await prisma.plan.findFirst({
    where: {
      id: planId,
      isActive: true,
    },
  });

  if (!plan) {
    throw createError(
      "Plan not found or inactive",
      404
    );
  }

  return plan;
};

// ============================================
// GET ALL PLANS — ADMIN
// ============================================

export const getAllPlans = async (query = {}) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    isActive,
    sortBy = "sortOrder",
    sortOrder = "asc",
  } = query;

  const skip = (page - 1) * limit;

  const where = {};

  // Search by plan name or description
  if (search.trim()) {
    where.OR = [
      {
        name: {
          contains: search.trim(),
        },
      },
      {
        description: {
          contains: search.trim(),
        },
      },
    ];
  }

  // Filter active / inactive plans
  if (typeof isActive === "boolean") {
    where.isActive = isActive;
  }

  const [plans, total] = await prisma.$transaction([
    prisma.plan.findMany({
      where,

      skip,
      take: limit,

      orderBy: [
        {
          [sortBy]: sortOrder,
        },
        {
          id: "asc",
        },
      ],

      include: {
        _count: {
          select: {
            subscriptions: true,
          },
        },
      },
    }),

    prisma.plan.count({
      where,
    }),
  ]);

  return {
    plans,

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

// ============================================
// GET PLAN BY ID — ADMIN
// ============================================

export const getAdminPlanById = async (planId) => {
  const plan = await prisma.plan.findUnique({
    where: {
      id: planId,
    },

    include: {
      _count: {
        select: {
          subscriptions: true,
        },
      },
    },
  });

  if (!plan) {
    throw createError("Plan not found", 404);
  }

  return plan;
};

// ============================================
// UPDATE PLAN — ADMIN
// ============================================

export const updatePlan = async (planId, payload) => {
  const existingPlan = await prisma.plan.findUnique({
    where: {
      id: planId,
    },
  });

  if (!existingPlan) {
    throw createError("Plan not found", 404);
  }

  // Check duplicate name
  if (
    payload.name !== undefined &&
    payload.name !== existingPlan.name
  ) {
    const duplicatePlan = await prisma.plan.findFirst({
      where: {
        name: payload.name,

        NOT: {
          id: planId,
        },
      },
    });

    if (duplicatePlan) {
      throw createError(
        "A plan with this name already exists",
        409
      );
    }
  }

  // Only update provided fields
  const updateData = {};

  const allowedFields = [
    "name",
    "description",
    "price",
    "currency",
    "validityDays",
    "bookingLimit",
    "features",
    "targetGenders",
    "isActive",
    "isPopular",
    "sortOrder",
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updateData[field] = payload[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw createError(
      "At least one field is required",
      400
    );
  }

  try {
    const updatedPlan = await prisma.plan.update({
      where: {
        id: planId,
      },

      data: updateData,
    });

    return updatedPlan;

  } catch (error) {
    if (error.code === "P2002") {
      throw createError(
        "A plan with this name already exists",
        409
      );
    }

    if (error.code === "P2025") {
      throw createError("Plan not found", 404);
    }

    throw error;
  }
};

// ============================================
// ACTIVATE / DEACTIVATE PLAN — ADMIN
// ============================================

export const updatePlanStatus = async (
  planId,
  isActive
) => {
  if (typeof isActive !== "boolean") {
    throw createError(
      "isActive must be a boolean",
      400
    );
  }

  try {
    const updatedPlan = await prisma.plan.update({
      where: {
        id: planId,
      },

      data: {
        isActive,
      },
    });

    return updatedPlan;

  } catch (error) {
    if (error.code === "P2025") {
      throw createError("Plan not found", 404);
    }

    throw error;
  }
};

// ============================================
// DELETE PLAN — ADMIN
// ============================================

export const deletePlan = async (planId) => {
  const existingPlan = await prisma.plan.findUnique({
    where: {
      id: planId,
    },

    include: {
      _count: {
        select: {
          subscriptions: true,
        },
      },
    },
  });

  if (!existingPlan) {
    throw createError("Plan not found", 404);
  }

  // Prevent deletion if subscriptions exist
  if (existingPlan._count.subscriptions > 0) {
    throw createError(
      "This plan has existing subscriptions. Please deactivate it instead of deleting it.",
      409
    );
  }

  try {
    await prisma.plan.delete({
      where: {
        id: planId,
      },
    });

    return {
      id: planId,
      deleted: true,
    };

  } catch (error) {
    if (error.code === "P2003") {
      throw createError(
        "This plan has existing subscriptions and cannot be deleted",
        409
      );
    }

    if (error.code === "P2025") {
      throw createError("Plan not found", 404);
    }

    throw error;
  }
};