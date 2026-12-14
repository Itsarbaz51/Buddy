
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { prisma } from "../config/db.js";
import { sendEmail } from "../config/mailer.js";

const RESET_CODE_TTL_MINUTES = 10;
const RESET_CODE_COOLDOWN_SECONDS = 60;
const RESET_CODE_MAX_ATTEMPTS = 5;

const resetCodeHash = (userId, code) => {
  const secret = process.env.PASSWORD_RESET_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error("Password reset secret is not configured");
  return crypto
    .createHmac("sha256", secret)
    .update(`${userId}:${code}`)
    .digest("hex");
};

const safeCompare = (left, right) => {
  const leftBuffer = Buffer.from(left || "", "hex");
  const rightBuffer = Buffer.from(right || "", "hex");
  return leftBuffer.length === rightBuffer.length &&
    leftBuffer.length > 0 &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const requestPasswordReset = async ({ email }) => {
  const genericResponse = {
    message: "If an account exists for that email, a password reset code has been sent.",
  };
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true },
  });

  // Return the same response for unknown email addresses to prevent account enumeration.
  if (!user?.email) return genericResponse;

  const latestToken = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, usedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, attempts: true },
  });

  if (
    latestToken &&
    latestToken.attempts < RESET_CODE_MAX_ATTEMPTS &&
    Date.now() - latestToken.createdAt.getTime() < RESET_CODE_COOLDOWN_SECONDS * 1000
  ) {
    return genericResponse;
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000);
  const tokenHash = resetCodeHash(user.id, code);

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, codeHash: tokenHash, expiresAt },
    }),
  ]);

  const name = escapeHtml(user.name || "there");
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a"><div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px"><h2>Password reset</h2><p>Hello ${name},</p><p>Enter this code in Buddy to reset your password:</p><div style="padding:18px;text-align:center;background:#eff6ff;border-radius:12px;font-size:30px;font-weight:bold;letter-spacing:8px;color:#2563eb">${code}</div><p>This code expires in ${RESET_CODE_TTL_MINUTES} minutes and can only be used once.</p><p>If you did not request this, you can ignore this email.</p></div></body></html>`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Your Buddy password reset code",
      html,
    });
  } catch (error) {
    console.error("Password Reset Email Error:", error.message);
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  }

  return genericResponse;
};

const resetPassword = async ({ email, code, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) throw Object.assign(new Error("Invalid or expired reset code"), { statusCode: 400 });

  const now = new Date();
  const token = await prisma.passwordResetToken.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      expiresAt: { gt: now },
      attempts: { lt: RESET_CODE_MAX_ATTEMPTS },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!token) throw Object.assign(new Error("Invalid or expired reset code"), { statusCode: 400 });

  if (!safeCompare(resetCodeHash(user.id, code), token.codeHash)) {
    await prisma.passwordResetToken.updateMany({
      where: { id: token.id, usedAt: null, attempts: { lt: RESET_CODE_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    throw Object.assign(new Error("Invalid or expired reset code"), { statusCode: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: {
        id: token.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
        attempts: { lt: RESET_CODE_MAX_ATTEMPTS },
      },
      data: { usedAt: new Date() },
    });

    if (claimed.count !== 1) {
      throw Object.assign(new Error("Invalid or expired reset code"), { statusCode: 400 });
    }

    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await tx.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.passwordResetToken.deleteMany({
      where: { userId: user.id, id: { not: token.id } },
    });
  });

  return { message: "Password reset successfully. You can now log in." };
};

const generateAccessToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      issuer: "rental-companion-api",
    }
  );
};



const login = async ({ email, password }) => {
  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: {
      email: email.trim().toLowerCase(),
    },
  });

  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  if (!["SUPER_ADMIN", "CUSTOMER"].includes(user.role)) {
    const error = new Error("You are not authorized to log in");
    error.statusCode = 403;
    throw error;
  }

  // Check account status.
  if (user.status !== "ACTIVE") {
    const error = new Error(
      user.status === "BLOCKED"
        ? "Your account has been blocked."
        : "Your account is inactive."
    );
    error.statusCode = 403;
    throw error;
  }

  // Check identity verification status for CUSTOMER users.
  if (user.role === "CUSTOMER") {
    if (user.verificationStatus !== "APPROVED") {
      let message = "Your identity verification is not approved.";

      if (user.verificationStatus === "PENDING") {
        message = "Your identity verification is pending admin approval.";
      } else if (user.verificationStatus === "REJECTED") {
        message = `Your identity verification has been rejected. Reason: ${
          user.rejectionReason || "No reason provided."
        }`;
      }

      const error = new Error(message);
      error.statusCode = 403;
      throw error;
    }
  }

  // Generate token after all validations pass.
  const token = generateAccessToken(user);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      lastLoginAt: new Date(),
    },
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      verificationStatus: user.verificationStatus,
      gender: user.gender,
      state: user.state,
      city: user.city,
      profilePhoto: user.profilePhoto,
      galleryPhotos: user.galleryPhotos,
    },
  };
};



const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      gender: true,
      state: true,
      city: true,
      profilePhoto: true,
      galleryPhotos: true,
      emailVerified: true,
      phoneVerified: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,

      companionProfile: {
        select: {
          id: true,
          bio: true,
          languages: true,
          interests: true,
          activities: true,
          hourlyRate: true,
          status: true,
          rejectionReason: true,
          submittedAt: true,
          reviewedAt: true,
        },
      },
    },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (user.status !== "ACTIVE") {
    const error = new Error("Your account is not active");
    error.statusCode = 403;
    throw error;
  }

  return user;
};

const AuthService = {
  login,
  getMe,
  requestPasswordReset,
  resetPassword,
};

export default AuthService;
