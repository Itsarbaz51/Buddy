import {
  createCoupon,
  getAdminCoupons,
  getAdminCouponById,
  updateCoupon,
  updateCouponStatus,
  deleteCoupon,
  getCouponUsages,
  getAvailableCoupons,
  validateCoupon,
} from "../services/coupon.service.js";

// ==================== ERROR HANDLER ====================

const handleError = (
  res,
  error,
  fallbackMessage = "Something went wrong."
) => {
  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
      ? error.statusCode
      : 500;

  if (statusCode >= 500) {
    console.error("[Coupon Controller Error]:", error);
  }

  return res.status(statusCode).json({
    success: false,

    message:
      statusCode >= 500
        ? fallbackMessage
        : error.message || fallbackMessage,
  });
};

// ==================== ADMIN: CREATE COUPON ====================

// POST /api/coupons/admin

export const createCouponController = async (req, res) => {
  try {
    const coupon = await createCoupon(req.body);

    return res.status(201).json({
      success: true,

      message: "Coupon created successfully.",

      data: {
        coupon,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to create coupon."
    );
  }
};

// ==================== ADMIN: GET ALL COUPONS ====================

// GET /api/coupons/admin/all

export const getAdminCouponsController = async (req, res) => {
  try {
    const query = req.validatedQuery ?? req.query;

    const result = await getAdminCoupons(query);

    return res.status(200).json({
      success: true,

      message: "Coupons fetched successfully.",

      data: {
        coupons: result.coupons,

        pagination: result.pagination,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch coupons."
    );
  }
};

// ==================== ADMIN: GET COUPON BY ID ====================

// GET /api/coupons/admin/:id

export const getAdminCouponByIdController = async (
  req,
  res
) => {
  try {
    const { id } = req.validatedParams ?? req.params;

    const coupon = await getAdminCouponById(id);

    return res.status(200).json({
      success: true,

      message: "Coupon details fetched successfully.",

      data: {
        coupon,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch coupon details."
    );
  }
};

// ==================== ADMIN: UPDATE COUPON ====================

// PATCH /api/coupons/admin/:id

export const updateCouponController = async (req, res) => {
  try {
    const { id } = req.validatedParams ?? req.params;

    const coupon = await updateCoupon(
      id,
      req.body
    );

    return res.status(200).json({
      success: true,

      message: "Coupon updated successfully.",

      data: {
        coupon,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to update coupon."
    );
  }
};

// ==================== ADMIN: UPDATE COUPON STATUS ====================

// PATCH /api/coupons/admin/:id/status

export const updateCouponStatusController = async (
  req,
  res
) => {
  try {
    const { id } = req.validatedParams ?? req.params;

    const { isActive } = req.body;

    const coupon = await updateCouponStatus(
      id,
      isActive
    );

    return res.status(200).json({
      success: true,

      message: isActive
        ? "Coupon activated successfully."
        : "Coupon deactivated successfully.",

      data: {
        coupon,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to update coupon status."
    );
  }
};

// ==================== ADMIN: DELETE COUPON ====================

// DELETE /api/coupons/admin/:id

export const deleteCouponController = async (req, res) => {
  try {
    const { id } = req.validatedParams ?? req.params;

    const result = await deleteCoupon(id);

    return res.status(200).json({
      success: true,

      message: "Coupon deleted successfully.",

      data: {
        id: result.id,

        deleted: result.deleted,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to delete coupon."
    );
  }
};

// ==================== ADMIN: GET COUPON USAGES ====================

// GET /api/coupons/admin/:id/usages

export const getCouponUsagesController = async (
  req,
  res
) => {
  try {
    const { id } = req.validatedParams ?? req.params;

    const query = req.validatedQuery ?? req.query;

    const result = await getCouponUsages(
      id,
      query
    );

    return res.status(200).json({
      success: true,

      message: "Coupon usage history fetched successfully.",

      data: {
        coupon: result.coupon,

        usages: result.usages,

        summary: result.summary,

        pagination: result.pagination,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch coupon usage history."
    );
  }
};

// ==================== CUSTOMER: VALIDATE COUPON ====================

// POST /api/coupons/validate

export const validateCouponController = async (
  req,
  res
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,

        message: "Authentication required.",
      });
    }

    const result = await validateCoupon(
      userId,
      req.body
    );

    return res.status(200).json({
      success: true,

      message: "Coupon applied successfully.",

      data: result,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to validate coupon."
    );
  }
};

// GET /api/coupons/available

export const getAvailableCouponsController = async (
  req,
  res
) => {
  try {
    const coupons = await getAvailableCoupons(
      req.query.planId
    );

    return res.status(200).json({
      success: true,
      message: "Available coupons fetched successfully.",
      data: {
        coupons,
      },
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to fetch available coupons."
    );
  }
};