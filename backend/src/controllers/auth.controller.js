
import AuthService from "../services/auth.service.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 24 * 60 * 60 * 1000,
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await AuthService.login({
      email,
      password,
    });

    res.cookie("accessToken", result.token, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to login",
    });
  }
};

export const me = async (req, res) => {
  try {
    const user = await AuthService.getMe(req.user.id);

    return res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: { user },
    });
  } catch (error) {
    console.error("Get Me Error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to fetch user",
    });
  }
};

export const logout = async (req, res) => {
  res.clearCookie("accessToken", {
    ...cookieOptions,
    maxAge: undefined,
  });

  return res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};

export const forgotPassword = async (req, res) => {
  try {
    const result = await AuthService.requestPasswordReset(req.body);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Forgot Password Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to process the password reset request. Please try again.",
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const result = await AuthService.resetPassword(req.body);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Reset Password Error:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Unable to reset your password. Please try again.",
    });
  }
};

export default { login, me, logout, forgotPassword, resetPassword };
