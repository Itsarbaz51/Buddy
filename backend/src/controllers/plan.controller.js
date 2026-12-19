import * as PlanService from "../services/plan.service.js";

// ============================================
// ERROR HANDLER
// ============================================

const handleError = (res, error) => {
  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    console.error("Plan Controller Error:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : error.message,
  });
};

export const getSubscriptionSetting = async (req, res) => {
  try {
    const setting = await PlanService.getSubscriptionSetting();
    return res.status(200).json({ success: true, data: setting });
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateSubscriptionSetting = async (req, res) => {
  try {
    const setting = await PlanService.updateSubscriptionSetting(req.body.required);
    return res.status(200).json({
      success: true,
      message: "Subscription requirement updated successfully",
      data: setting,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// CREATE PLAN — ADMIN
// ============================================

export const createPlan = async (req, res) => {
  try {
    const plan = await PlanService.createPlan(req.body);

    return res.status(201).json({
      success: true,
      message: "Plan created successfully",
      data: {
        plan,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET ACTIVE PLANS — PUBLIC / CUSTOMER
// ============================================

export const getActivePlans = async (req, res) => {
  try {
    const plans = await PlanService.getActivePlans(req.query.gender);

    return res.status(200).json({
      success: true,
      message: "Active plans fetched successfully",
      data: {
        plans,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET ACTIVE PLAN BY ID — PUBLIC / CUSTOMER
// ============================================

export const getPlanById = async (req, res) => {
  try {
    const planId = req.validatedParams.id;

    const plan = await PlanService.getPlanById(planId);

    return res.status(200).json({
      success: true,
      message: "Plan fetched successfully",
      data: {
        plan,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET ALL PLANS — ADMIN
// ============================================

export const getAllPlans = async (req, res) => {
  try {
    const query = req.validatedQuery;

    const result = await PlanService.getAllPlans(query);

    return res.status(200).json({
      success: true,
      message: "Plans fetched successfully",
      data: {
        plans: result.plans,
        pagination: result.pagination,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// GET PLAN BY ID — ADMIN
// ============================================

export const getAdminPlanById = async (req, res) => {
  try {
    const planId = req.validatedParams.id;

    const plan = await PlanService.getAdminPlanById(
      planId
    );

    return res.status(200).json({
      success: true,
      message: "Plan details fetched successfully",
      data: {
        plan,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// UPDATE PLAN — ADMIN
// ============================================

export const updatePlan = async (req, res) => {
  try {
    const planId = req.validatedParams.id;

    const plan = await PlanService.updatePlan(
      planId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Plan updated successfully",
      data: {
        plan,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// ACTIVATE / DEACTIVATE PLAN — ADMIN
// ============================================

export const updatePlanStatus = async (req, res) => {
  try {
    const planId = req.validatedParams.id;

    const { isActive } = req.body;

    const plan = await PlanService.updatePlanStatus(
      planId,
      isActive
    );

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Plan activated successfully"
        : "Plan deactivated successfully",
      data: {
        plan,
      },
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ============================================
// DELETE PLAN — ADMIN
// ============================================

export const deletePlan = async (req, res) => {
  try {
    const planId = req.validatedParams.id;

    const result = await PlanService.deletePlan(planId);

    return res.status(200).json({
      success: true,
      message: "Plan deleted successfully",
      data: result,
    });

  } catch (error) {
    return handleError(res, error);
  }
};