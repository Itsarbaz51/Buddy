import { z } from "zod";

// ============================================
// PLAN FIELDS
// ============================================

const planFields = {
  name: z
    .string()
    .trim()
    .min(2, "Plan name must be at least 2 characters")
    .max(100, "Plan name cannot exceed 100 characters"),

  description: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional(),

  price: z
    .number()
    .positive("Plan price must be greater than 0")
    .max(99999999.99)
    .multipleOf(0.01, "Price can have maximum 2 decimal places"),

  currency: z.literal("INR").default("INR"),

  validityDays: z
    .number()
    .int()
    .min(1, "Validity must be at least 1 day")
    .max(3650),

  bookingLimit: z
    .number()
    .int()
    .min(1, "Booking limit must be at least 1")
    .nullable()
    .optional(),

  features: z
    .array(
      z.string().trim().min(1).max(250)
    )
    .max(30)
    .default([]),

  targetGenders: z
    .array(z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]))
    .default([]),

  isActive: z.boolean().default(true),

  isPopular: z.boolean().default(false),

  sortOrder: z
    .number()
    .int()
    .min(0)
    .default(0),
};

// ============================================
// CREATE PLAN VALIDATION
// ============================================

export const createPlanSchema = z.object(planFields).strict();

// ============================================
// UPDATE PLAN VALIDATION
// ============================================

export const updatePlanSchema = z
  .object({
    ...planFields,

    currency: z.literal("INR"),

    features: z
      .array(z.string().trim().min(1).max(250))
      .max(30),

    isActive: z.boolean(),

    isPopular: z.boolean(),

    sortOrder: z.number().int().min(0),
  })
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required",
    }
  );

// ============================================
// UPDATE PLAN STATUS
// ============================================

export const updatePlanStatusSchema = z.object({
  isActive: z.boolean(),
}).strict();

// ============================================
// PLAN ID VALIDATION
// ============================================

export const planIdSchema = z.object({
  id: z.string().uuid("Invalid plan ID"),
});

// ============================================
// PLAN QUERY VALIDATION
// ============================================

export const planQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10),

  search: z
    .string()
    .trim()
    .max(100)
    .default(""),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  sortBy: z
    .enum([
      "name",
      "price",
      "validityDays",
      "sortOrder",
      "createdAt",
    ])
    .default("sortOrder"),

  sortOrder: z
    .enum(["asc", "desc"])
    .default("asc"),
});