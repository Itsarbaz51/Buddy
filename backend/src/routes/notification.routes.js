import { Router } from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  validate,
} from "../middleware/validate.middleware.js";

import {
  getVapidPublicKey,
  subscribeNotification,
  unsubscribeNotification,
  registerExpoPushToken,
  unregisterExpoPushToken,
  registerNativeCallPushToken,
  unregisterNativeCallPushToken,
  getNotificationStatus,
} from "../controllers/notification.controller.js";

import {
  subscribeNotificationSchema,
  unsubscribeNotificationSchema,
  expoPushTokenSchema,
  nativeCallPushTokenSchema,
} from "../validations/notification.validation.js";

const router = Router();

// ============================================
// AUTHORIZATION
// ============================================

const customerOnly = (req, res, next) => {
  if (req.user?.role !== "CUSTOMER") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Customer only.",
    });
  }

  next();
};

// ============================================
// AUTHENTICATION
// ============================================

router.use(authMiddleware);
router.use(customerOnly);

// ============================================
// NOTIFICATION ROUTES
// ============================================

// GET /notifications/vapid-public-key

router.get(
  "/vapid-public-key",
  getVapidPublicKey
);

// POST /notifications/subscribe

router.post(
  "/subscribe",
  validate(subscribeNotificationSchema),
  subscribeNotification
);

// POST /notifications/unsubscribe

router.post(
  "/unsubscribe",
  validate(unsubscribeNotificationSchema),
  unsubscribeNotification
);

router.post(
  "/expo-token",
  validate(expoPushTokenSchema),
  registerExpoPushToken
);

router.post(
  "/expo-token/unsubscribe",
  validate(expoPushTokenSchema),
  unregisterExpoPushToken
);

router.post(
  "/call-token",
  validate(nativeCallPushTokenSchema),
  registerNativeCallPushToken
);

router.post(
  "/call-token/unsubscribe",
  validate(nativeCallPushTokenSchema),
  unregisterNativeCallPushToken
);

// GET /notifications/status

router.get(
  "/status",
  getNotificationStatus
);

export default router;
