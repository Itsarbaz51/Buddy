import { Router } from "express";
import {
  login,
  me,
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

import authMiddleware from "../middleware/auth.middleware.js";
import {
  validateLogin,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validations/auth.validation.js";

const router = Router();

router.post("/login", validateLogin, login);
router.post("/forgot-password", (req, res, next) => {
  const result = forgotPasswordSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ success: false, message: "Enter a valid email address." });
  }
  req.body = result.data;
  return next();
}, forgotPassword);
router.post("/reset-password", (req, res, next) => {
  const result = resetPasswordSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.error.issues[0]?.message || "Please check your reset details.",
    });
  }
  req.body = result.data;
  return next();
}, resetPassword);
router.get("/me", authMiddleware, me);
router.post("/logout", authMiddleware, logout);

export default router;
