import { z } from "zod";

// ==================== COMMON SCHEMAS ====================

export const couponCodeSchema = z
  .string()
  .trim()
  .min(3, "Coupon code must contain at least 3 characters")
  .max(50, "Coupon code cannot exceed 50 characters")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Coupon code can only contain letters, numbers, hyphens and underscores",
  )
  .transform((value) => value.toUpperCase());

const moneySchema = z.number().min(0).max(99999999.99).multipleOf(0.01);

const positiveMoneySchema = moneySchema.refine(
  (value) => value > 0,
  "Amount must be greater than zero",
);

const dateSchema = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

const discountTypeSchema = z.enum(["PERCENTAGE", "FIXED"]);

const usageStatusSchema = z.enum(["RESERVED", "REDEEMED", "RELEASED"]);

const planIdsSchema = z
  .array(z.string().uuid("Invalid plan ID"))
  .max(100, "Maximum 100 plans can be selected")
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Duplicate plan IDs are not allowed",
  );

// ==================== BASE COUPON SCHEMA ====================

const baseCouponSchema = z
  .object({
    code: couponCodeSchema,

    title: z
      .string()
      .trim()
      .min(2, "Title must contain at least 2 characters")
      .max(150, "Title cannot exceed 150 characters"),

    description: z
      .string()
      .trim()
      .max(2000, "Description cannot exceed 2000 characters")
      .nullable()
      .optional(),

    discountType: discountTypeSchema,

    discountValue: positiveMoneySchema,

    maxDiscountAmount: positiveMoneySchema.nullable().optional(),

    minPurchaseAmount: moneySchema.optional(),

    maxUses: z
      .number()
      .int()
      .min(1, "Maximum usage must be at least 1")
      .max(2147483647)
      .nullable()
      .optional(),

    maxUsesPerUser: z
      .number()
      .int()
      .min(1, "Per-user usage must be at least 1")
      .max(2147483647)
      .optional(),

    firstPurchaseOnly: z.boolean().optional(),

    applicableToAllPlans: z.boolean().optional(),

    planIds: planIdsSchema.optional(),

    startsAt: dateSchema.optional(),

    expiresAt: dateSchema.nullable().optional(),

    isActive: z.boolean().optional(),
  })
  .strict();

// ==================== COUPON BUSINESS VALIDATION ====================

const validateCouponRules = (data, ctx) => {
  // Percentage discount validation

  if (
    data.discountType === "PERCENTAGE" &&
    data.discountValue !== undefined &&
    data.discountValue >= 100
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["discountValue"],
      message: "Percentage discount must be less than 100%",
    });
  }

  // Start and expiry date validation

  if (data.startsAt && data.expiresAt && data.expiresAt <= data.startsAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["expiresAt"],
      message: "Expiry date must be after start date",
    });
  }

  // Total usage and per-user usage validation

  if (
    data.maxUses !== null &&
    data.maxUses !== undefined &&
    data.maxUsesPerUser !== undefined &&
    data.maxUsesPerUser > data.maxUses
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["maxUsesPerUser"],
      message: "Per-user usage cannot exceed total coupon usage limit",
    });
  }

  // First purchase validation

  if (
    data.firstPurchaseOnly === true &&
    data.maxUsesPerUser !== undefined &&
    data.maxUsesPerUser !== 1
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["maxUsesPerUser"],
      message: "First purchase coupons must have a per-user usage limit of 1",
    });
  }

  // Specific plan validation

  if (
    data.applicableToAllPlans === false &&
    data.planIds !== undefined &&
    data.planIds.length === 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["planIds"],
      message: "Please select at least one subscription plan",
    });
  }

  // All plans validation

  if (data.applicableToAllPlans === true && data.planIds?.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["planIds"],
      message:
        "Specific plans cannot be selected when coupon applies to all plans",
    });
  }
};

// ==================== CREATE COUPON ====================

export const createCouponSchema = baseCouponSchema
  .extend({
    minPurchaseAmount: moneySchema.default(0),

    maxDiscountAmount: positiveMoneySchema.nullable().default(null),

    maxUses: z.number().int().min(1).max(2147483647).nullable().default(null),

    maxUsesPerUser: z.number().int().min(1).max(2147483647).default(1),

    firstPurchaseOnly: z.boolean().default(false),

    applicableToAllPlans: z.boolean().default(true),

    planIds: planIdsSchema.default([]),

    startsAt: dateSchema.optional().transform((value) => value ?? new Date()),

    expiresAt: dateSchema.nullable().default(null),

    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    validateCouponRules(data, ctx);

    if (data.expiresAt && data.expiresAt <= new Date()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expiresAt"],
        message: "Expiry date must be in the future",
      });
    }
  });

// ==================== UPDATE COUPON ====================

export const updateCouponSchema = baseCouponSchema
  .partial()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one field is required to update coupon",
      });
    }

    validateCouponRules(data, ctx);
  });

// ==================== UPDATE COUPON STATUS ====================

export const updateCouponStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

// ==================== COUPON ID PARAMS ====================

export const couponIdParamSchema = z.object({
  id: z.string().uuid("Invalid coupon ID"),
});

// ==================== ADMIN COUPON LIST QUERY ====================

export const adminCouponQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(150).optional(),

    status: z.enum(["ACTIVE", "INACTIVE", "EXPIRED", "UPCOMING"]).optional(),

    discountType: discountTypeSchema.optional(),

    planId: z.string().uuid("Invalid plan ID").optional(),

    sortBy: z
      .enum([
        "code",
        "title",
        "discountValue",
        "startsAt",
        "expiresAt",
        "createdAt",
        "updatedAt",
      ])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

// ==================== COUPON USAGE HISTORY QUERY ====================

export const couponUsageQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    status: usageStatusSchema.optional(),

    userId: z.string().uuid("Invalid user ID").optional(),

    subscriptionId: z.string().uuid("Invalid subscription ID").optional(),

    search: z.string().trim().max(150).optional(),

    sortBy: z
      .enum([
        "reservedAt",
        "redeemedAt",
        "releasedAt",
        "createdAt",
        "discountAmount",
        "finalAmount",
      ])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

// ==================== CUSTOMER VALIDATE COUPON ====================

export const validateCouponSchema = z
  .object({
    planId: z.string().uuid("Invalid subscription plan ID"),

    couponCode: couponCodeSchema,
  })
  .strict();

// ==================== CUSTOMER AVAILABLE COUPONS ====================

export const availableCouponsQuerySchema = z
  .object({
    planId: z.string().uuid("Invalid subscription plan ID"),
  })
  .strict();
