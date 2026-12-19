
import * as RegistrationPaymentService from "../services/registration-payment.service.js";

export const getRegistrationPaymentSettings = async (req, res) => {
  try {
    const data = req.user?.role === "SUPER_ADMIN"
      ? await RegistrationPaymentService.getRegistrationPaymentSettings()
      : await RegistrationPaymentService.getPublicRegistrationPaymentSettings();

    return res.status(200).json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateRegistrationPaymentSettings = async (req, res) => {
  try {
    const allowed = [
      "enabled",
      "maleAmount",
      "femaleAmount",
      "otherAmount",
      "preferNotToSayAmount",
    ];
    const input = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        input[key] = req.body[key];
      }
    }
    if (
      typeof input.enabled !== "undefined" &&
      typeof input.enabled !== "boolean"
    ) {
      return res.status(400).json({ success: false, message: "enabled must be a boolean" });
    }
    for (const [key, value] of Object.entries(input)) {
      if (key !== "enabled" && (!Number.isInteger(value) || value < 100)) {
        return res.status(400).json({
          success: false,
          message: `${key} must be an integer of at least 100 paise`,
        });
      }
    }
    const data = await RegistrationPaymentService.updateRegistrationPaymentSettings(input);
    return res.status(200).json({
      success: true,
      message: "Registration payment settings updated successfully",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const handleError = (res, error) => {
  console.error("Registration Payment API Error:", error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal server error",
  });
};

// POST /registration-payments/create-order
export const createRegistrationOrder = async (req, res) => {
  try {
    const result =
      await RegistrationPaymentService.createRegistrationOrder(
        req.body
      );

    return res.status(201).json({
      success: true,
      message: "Registration payment order created successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// POST /registration-payments/verify
export const verifyRegistrationPayment = async (req, res) => {
  try {
    const result =
      await RegistrationPaymentService.verifyRegistrationPayment(
        req.body
      );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /registration-payments
export const getAllRegistrationPayments = async (req, res) => {
  try {
    const result =
      await RegistrationPaymentService.getAllRegistrationPayments(
        req.query
      );

    return res.status(200).json({
      success: true,
      message: "Registration payments fetched successfully",
      data: result.payments,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /registration-payments/:id
export const getRegistrationPaymentById = async (req, res) => {
  try {
    const result =
      await RegistrationPaymentService.getRegistrationPaymentById(
        req.params.id
      );

    return res.status(200).json({
      success: true,
      message: "Registration payment fetched successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};