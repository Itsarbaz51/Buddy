import { Router } from "express";

import authMiddleware from "../middleware/auth.middleware.js";

import {
  validateQuery,
} from "../middleware/validate.middleware.js";

import {
  getCallingContacts,
  getCallHistory,
  getMissedCallUnreadCount,
  markMissedCallsRead,
  getPendingIncomingCall,
  getCurrentActiveCall,
  getCallById,
} from "../controllers/call.controller.js";

import {
  callHistoryQuerySchema,
  callIdSchema,
} from "../validations/call.validation.js";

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
// VALIDATE CALL ID
// ============================================

const validateCallId = (req, res, next) => {
  const result = callIdSchema.safeParse({
    callId: req.params.callId,
  });

  if (!result.success) {
    return res.status(400).json({
      success: false,

      message:
        result.error.issues[0]?.message ||
        "Invalid call ID",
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
// GET CALLING CONTACTS
// ============================================

router.get(
  "/contacts",
  getCallingContacts
);

// ============================================
// GET CALL HISTORY
// ============================================

router.get(
  "/history",
  validateQuery(callHistoryQuerySchema),
  getCallHistory
);

router.get(
  "/missed/unread-count",
  getMissedCallUnreadCount
);

router.post(
  "/missed/read",
  markMissedCallsRead
);

// ============================================
// GET PENDING INCOMING CALL
// ============================================

router.get(
  "/incoming",
  getPendingIncomingCall
);

// ============================================
// GET CURRENT ACTIVE CALL
// ============================================

router.get(
  "/active",
  getCurrentActiveCall
);

// ============================================
// GET CALL BY ID
// Keep dynamic route at the bottom.
// ============================================

router.get(
  "/:callId",
  validateCallId,
  getCallById
);

export default router;
