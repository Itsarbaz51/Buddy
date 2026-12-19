import express from "express";

import {
  createPlan,
  getActivePlans,
  getPlanById,
  getAllPlans,
  getAdminPlanById,
  updatePlan,
  updatePlanStatus,
  deletePlan,
  getSubscriptionSetting,
  updateSubscriptionSetting,
} from "../controllers/plan.controller.js";

// Correct default import
import authMiddleware from "../middleware/auth.middleware.js";

import {
  validate,
  validateParams,
  validateQuery,
} from "../middleware/validate.middleware.js";

import {
  createPlanSchema,
  updatePlanSchema,
  updatePlanStatusSchema,
  planIdSchema,
  planQuerySchema,
} from "../validations/plan.validation.js";

const router = express.Router();

// ============================================
// SUPER ADMIN AUTHORIZATION
// ============================================

const superAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Only super admin can access this resource",
    });
  }

  next();
};

// ============================================
// ADMIN ROUTES
// ============================================

router.get(
  "/admin/subscription-setting",
  authMiddleware,
  superAdminOnly,
  getSubscriptionSetting
);

router.patch(
  "/admin/subscription-setting",
  authMiddleware,
  superAdminOnly,
  updateSubscriptionSetting
);

// Create plan
router.post(
  "/admin",
  authMiddleware,
  superAdminOnly,
  validate(createPlanSchema),
  createPlan
);

// Get all plans
router.get(
  "/admin/all",
  authMiddleware,
  superAdminOnly,
  validateQuery(planQuerySchema),
  getAllPlans
);

// Get single plan
router.get(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateParams(planIdSchema),
  getAdminPlanById
);

// Update plan
router.patch(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateParams(planIdSchema),
  validate(updatePlanSchema),
  updatePlan
);

// Activate / deactivate plan
router.patch(
  "/admin/:id/status",
  authMiddleware,
  superAdminOnly,
  validateParams(planIdSchema),
  validate(updatePlanStatusSchema),
  updatePlanStatus
);

// Delete plan
router.delete(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  validateParams(planIdSchema),
  deletePlan
);

// ============================================
// PUBLIC ROUTES
// ============================================

router.get(
  "/subscription-setting",
  getSubscriptionSetting
);

// Get all active plans
router.get(
  "/",
  getActivePlans
);

// Get active plan by ID
router.get(
  "/:id",
  validateParams(planIdSchema),
  getPlanById
);

export default router;