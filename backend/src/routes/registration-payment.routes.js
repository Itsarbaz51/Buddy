
import { Router } from "express";

import {
  createRegistrationOrder,
  verifyRegistrationPayment,
  getAllRegistrationPayments,
  getRegistrationPaymentById,
  getRegistrationPaymentSettings,
  updateRegistrationPaymentSettings,
} from "../controllers/registration-payment.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

import {
  validate,
  createRegistrationOrderSchema,
  verifyRegistrationPaymentSchema,
  getAllRegistrationPaymentsSchema,
  getRegistrationPaymentByIdSchema,
} from "../validations/registration-payment.validation.js";

// Import your existing authentication and SUPER_ADMIN middleware here.

const router = Router();

const superAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  if (req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Only super admin can access this resource" });
  }
  next();
};

router.get("/settings", getRegistrationPaymentSettings);

router.get("/admin/settings", authMiddleware, superAdminOnly, getRegistrationPaymentSettings);

router.patch(
  "/admin/settings",
  authMiddleware,
  superAdminOnly,
  updateRegistrationPaymentSettings
);

// Create Razorpay registration order
router.post(
  "/create-order",
  validate(createRegistrationOrderSchema),
  createRegistrationOrder
);

// Verify Razorpay registration payment
router.post(
  "/verify",
  validate(verifyRegistrationPaymentSchema),
  verifyRegistrationPayment
);

// Get all registration payments
router.get(
  "/",
  authMiddleware,
  superAdminOnly,
  validate(getAllRegistrationPaymentsSchema),
  getAllRegistrationPayments
);

// Get registration payment by ID
router.get(
  "/:id",
  authMiddleware,
  superAdminOnly,
  validate(getRegistrationPaymentByIdSchema),
  getRegistrationPaymentById
);

export default router;
