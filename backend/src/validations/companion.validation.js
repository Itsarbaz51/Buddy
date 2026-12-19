
import { z } from "zod";

const genderSchema = z.enum([
  "MALE",
  "FEMALE",
  "OTHER",
  "PREFER_NOT_TO_SAY",
]);

const activitySchema = z.enum([
  "COFFEE",
  "MOVIE",
  "SHOPPING",
  "DINING",
  "EVENTS",
  "TRAVEL",
  "WALKING",
  "OTHER",
]);

export const createCompanionSchema = z.object({
  bio: z.string().trim().min(30).max(2000),

  languages: z.array(
    z.string().trim().min(2).max(50)
  ).max(10).optional().default([]),

  interests: z.array(
    z.string().trim().min(2).max(100)
  ).max(20).optional().default([]),

  activities: z.array(activitySchema).min(1).max(8),

  hourlyRate: z.number().positive().max(100000),
});

export const updateCompanionSchema = createCompanionSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.body = result.data;
  next();
};

export const adminCompanionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),

  search: z.string().trim().optional(),

  status: z.enum([
    "DRAFT",
    "PENDING",
    "APPROVED",
    "REJECTED",
    "SUSPENDED",
  ]).optional(),

  gender: genderSchema.optional(),

  city: z.string().trim().optional(),
  state: z.string().trim().optional(),

  sortBy: z.enum([
    "createdAt",
    "updatedAt",
    "submittedAt",
    "hourlyRate",
  ]).default("createdAt"),

  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const updateCompanionStatusSchema = z.object({
  status: z.enum([
    "APPROVED",
    "REJECTED",
    "SUSPENDED",
  ]),

  rejectionReason: z.string().trim().max(1000).optional(),
}).superRefine((data, ctx) => {
  if (
    ["REJECTED", "SUSPENDED"].includes(data.status) &&
    !data.rejectionReason
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["rejectionReason"],
      message: "Rejection reason is required for this status",
    });
  }
});

export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Query validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.validatedQuery = result.data;
  next();
};

export const publicCompanionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),

  search: z.string().trim().optional().default(""),

  gender: genderSchema.optional(),

  state: z.string().trim().optional(),
  city: z.string().trim().optional(),

  minHourlyRate: z.coerce.number().min(0).optional(),
  maxHourlyRate: z.coerce.number().min(0).optional(),

  activity: z.string().trim().optional(),
  language: z.string().trim().optional(),

  sortBy: z.enum(["hourlyRate", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const publicCompanionIdSchema = z.object({
  id: z.string().trim().min(1, "Invalid companion ID").max(191),
});

export const validateParams = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid route parameters",
      errors: result.error.issues,
    });
  }

  req.validatedParams = result.data;
  next();
};
