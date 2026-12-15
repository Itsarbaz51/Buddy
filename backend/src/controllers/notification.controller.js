import * as NotificationService from "../services/notification.service.js";

// ============================================
// ERROR HANDLER
// ============================================

const handleError = (res, error) => {
  console.error(
    "Notification API Error:",
    error.message
  );

  return res.status(error.statusCode || 500).json({
    success: false,

    message: error.statusCode
      ? error.message
      : "Internal server error",
  });
};

// ============================================
// GET VAPID PUBLIC KEY
// ============================================

export const getVapidPublicKey = async (req, res) => {
  try {
    const publicKey =
      NotificationService.getVapidPublicKey();

    return res.status(200).json({
      success: true,

      message: "VAPID public key fetched successfully",

      data: {
        publicKey,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// SUBSCRIBE NOTIFICATION
// ============================================

export const subscribeNotification = async (
  req,
  res
) => {
  try {
    const subscription =
      await NotificationService.subscribeNotification(
        req.user.id,
        req.body,
        req.headers["user-agent"] || null
      );

    return res.status(200).json({
      success: true,

      message: "Notifications enabled successfully",

      data: {
        subscription,
      },
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// UNSUBSCRIBE NOTIFICATION
// ============================================

export const unsubscribeNotification = async (
  req,
  res
) => {
  try {
    await NotificationService.unsubscribeNotification(
      req.user.id,
      req.body.endpoint
    );

    return res.status(200).json({
      success: true,

      message: "Notifications disabled successfully",
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const registerExpoPushToken = async (req, res) => {
  try {
    const token = await NotificationService.registerExpoPushToken(req.user.id, req.body.token);
    return res.status(200).json({ success: true, message: "Call notifications enabled.", data: { token } });
  } catch (error) {
    return handleError(res, error);
  }
};

export const unregisterExpoPushToken = async (req, res) => {
  try {
    await NotificationService.unregisterExpoPushToken(req.user.id, req.body.token);
    return res.status(200).json({ success: true, message: "Call notifications disabled." });
  } catch (error) {
    return handleError(res, error);
  }
};

export const registerNativeCallPushToken = async (req, res) => {
  try {
    const token = await NotificationService.registerNativeCallPushToken(
      req.user.id,
      req.body.token,
      req.body.tokenType
    );
    return res.status(200).json({ success: true, message: "Native call notifications enabled.", data: { token } });
  } catch (error) {
    return handleError(res, error);
  }
};

export const unregisterNativeCallPushToken = async (req, res) => {
  try {
    await NotificationService.unregisterNativeCallPushToken(
      req.user.id,
      req.body.token,
      req.body.tokenType
    );
    return res.status(200).json({ success: true, message: "Native call notifications disabled." });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET NOTIFICATION STATUS
// ============================================

export const getNotificationStatus = async (
  req,
  res
) => {
  try {
    const status =
      await NotificationService.getNotificationStatus(
        req.user.id
      );

    return res.status(200).json({
      success: true,

      message: "Notification status fetched successfully",

      data: status,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
