import express from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  createCouponController,
  getAdminCouponsController,
  getAdminCouponByIdController,
  updateCouponController,
  updateCouponStatusController,
  deleteCouponController,
  getCouponUsagesController,
  getAvailableCouponsController,
  validateCouponController,
} from "../controllers/coupon.controller.js";

import {
  createCouponSchema,
  updateCouponSchema,
  updateCouponStatusSchema,
  couponIdParamSchema,
  adminCouponQuerySchema,
  couponUsageQuerySchema,
  availableCouponsQuerySchema,
  validateCouponSchema,
} from "../validations/coupon.validation.js";

const router = express.Router();

// ==================== VALIDATION MIDDLEWARE ====================

const validateRequest = (schema, source = "body") => {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const issues = result.error.issues;

      return res.status(400).json({
        success: false,

        message:
          issues[0]?.message || "Validation failed.",

        errors: issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    if (source === "body") {
      req.body = result.data;
    }

    if (source === "params") {
      req.validatedParams = result.data;
    }

    if (source === "query") {
      req.validatedQuery = result.data;
    }

    next();
  };
};

// ==================== SUPER ADMIN ONLY ====================

const superAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Only super admin can access this resource.",
    });
  }

  if (req.user.status !== "ACTIVE") {
    return res.status(403).json({
      success: false,
      message: "Your account is not active.",
    });
  }

  next();
};

// ==================== CUSTOMER ONLY ====================

const customerOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role !== "CUSTOMER") {
    return res.status(403).json({
      success: false,
      message: "Only customers can use subscription coupons.",
    });
  }

  if (req.user.status !== "ACTIVE") {
    return res.status(403).json({
      success: false,
      message: "Your account is not active.",
    });
  }

  next();
};

// ==================== ADMIN ROUTES ====================

// Create coupon
// POST /api/coupons/admin

router.post(
  "/admin",
  authMiddleware,
  superAdminOnly,
  validateRequest(createCouponSchema),
  createCouponController
);

// Get all coupons
// GET /api/coupons/admin/all

router.get(
  "/admin/all",
  authMiddleware,
  superAdminOnly,
  validateRequest(adminCouponQuerySchema, "query"),
  getAdminCouponsController
);

// Get coupon usage history
// GET /api/coupons/admin/:id/usages

router.get(
  "/admin/:id/usages",
  authMiddleware,
  superAdminOnly,
  validateRequest(couponIdParamSchema, "params"),
  validateRequest(couponUsageQuerySchema, "query"),
  getCouponUsagesController
);

// Get coupon details
// GET /api/coupons/admin/:id

router.get(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateRequest(couponIdParamSchema, "params"),
  getAdminCouponByIdController
);

// Update coupon
// PATCH /api/coupons/admin/:id

router.patch(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateRequest(couponIdParamSchema, "params"),
  validateRequest(updateCouponSchema),
  updateCouponController
);

// Activate or deactivate coupon
// PATCH /api/coupons/admin/:id/status

router.patch(
  "/admin/:id/status",
  authMiddleware,
  superAdminOnly,
  validateRequest(couponIdParamSchema, "params"),
  validateRequest(updateCouponStatusSchema),
  updateCouponStatusController
);

// Delete coupon
// DELETE /api/coupons/admin/:id

router.delete(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateRequest(couponIdParamSchema, "params"),
  deleteCouponController
);

// ==================== CUSTOMER ROUTES ====================

// Get active coupons available for a subscription plan
// GET /api/coupons/available

router.get(
  "/available",
  authMiddleware,
  customerOnly,
  validateRequest(
    availableCouponsQuerySchema,
    "query"
  ),
  getAvailableCouponsController
);

// Validate coupon and calculate discount
// POST /api/coupons/validate

router.post(
  "/validate",
  authMiddleware,
  customerOnly,
  validateRequest(validateCouponSchema),
  validateCouponController
);

export default router;