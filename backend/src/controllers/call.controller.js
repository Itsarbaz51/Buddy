import * as CallService from "../services/call.service.js";

// ============================================
// ERROR HANDLER
// ============================================

const handleError = (res, error) => {
  console.error("Call API Error:", error.message);

  return res.status(error.statusCode || 500).json({
    success: false,

    message: error.statusCode
      ? error.message
      : "Internal server error",
  });
};

// ============================================
// GET CALLING CONTACTS
// GET /calls/contacts
// ============================================

export const getCallingContacts = async (req, res) => {
  try {
    const contacts =
      await CallService.getCallingContacts(
        req.user.id
      );

    const io = req.app.get("io");

    const data = contacts.map((contact) => {
      const isOnline = Boolean(
        io?.sockets.adapter.rooms.get(
          `user:${contact.id}`
        )?.size
      );

      const pushEnabled = Boolean(
        contact.pushEnabled
      );

      return {
        ...contact,

        isOnline,

        pushEnabled,

        isReachable: isOnline || pushEnabled,

        connectionStatus: isOnline
          ? "ONLINE"
          : pushEnabled
            ? "PUSH_AVAILABLE"
            : "OFFLINE",
      };
    });

    return res.status(200).json({
      success: true,
      message: "Calling contacts fetched successfully",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET CALL HISTORY
// GET /calls/history
// ============================================

export const getCallHistory = async (req, res) => {
  try {
    const result = await CallService.getCallHistory(
      req.user.id,
      req.validatedQuery
    );

    return res.status(200).json({
      success: true,
      message: "Call history fetched successfully",
      data: result.calls,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getMissedCallUnreadCount = async (req, res) => {
  try {
    const count = await CallService.getMissedCallUnreadCount(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Unread missed-call count fetched successfully",
      data: { count },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const markMissedCallsRead = async (req, res) => {
  try {
    await CallService.markMissedCallsRead(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Missed calls marked as read",
      data: { count: 0 },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET PENDING INCOMING CALL
// GET /calls/incoming
// ============================================

export const getPendingIncomingCall = async (
  req,
  res
) => {
  try {
    const call =
      await CallService.getPendingIncomingCall(
        req.user.id
      );

    return res.status(200).json({
      success: true,

      message: call
        ? "Incoming call fetched successfully"
        : "No pending incoming call",

      data: call,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET CURRENT ACTIVE CALL
// GET /calls/active
// ============================================

export const getCurrentActiveCall = async (
  req,
  res
) => {
  try {
    const call =
      await CallService.getCurrentActiveCall(
        req.user.id
      );

    return res.status(200).json({
      success: true,

      message: call
        ? "Active call fetched successfully"
        : "No active call",

      data: call,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET CALL BY ID
// GET /calls/:callId
// ============================================

export const getCallById = async (req, res) => {
  try {
    const { callId } = req.params;

    const call = await CallService.getCallForUser(
      callId,
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Call fetched successfully",
      data: call,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
