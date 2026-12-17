
import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import imagekit from "../config/imagekit.js";
import { sendEmail } from "../config/mailer.js";

import { compareOtp } from "../utils/generateOtp.js";

import {
  createRegistrationOtp,
  sendRegistrationOtp,
} from "./otp.service.js";
import { completeRegistrationWithoutPayment } from "./registration-payment.service.js";

const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[character]);

const sendVerificationResultEmail = async ({
  email,
  name,
  status,
  rejectionReason,
}) => {
  const approved = status === "APPROVED";

  await sendEmail({
    to: email,
    subject: approved
      ? "Your Buddy identity verification was approved"
      : "Your Buddy identity verification was rejected",
    html: `
      <!doctype html>
      <html>
        <body style="font-family:Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a">
          <div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:28px">
            <h2>${approved ? "Verification approved" : "Verification rejected"}</h2>
            <p>Hello ${escapeHtml(name || "there")},</p>
            <p>${approved
              ? "Your identity verification has been approved."
              : "We could not approve your identity verification."}</p>
            ${approved ? "" : `<p><strong>Reason:</strong> ${escapeHtml(rejectionReason)}</p>`}
          </div>
        </body>
      </html>
    `,
  });
};

const deleteUserImagesFromImageKit = async ({
  profilePhoto,
  galleryPhotos,
  verificationSelfieKey,
}) => {
  const normalizeUrl = (value) => {
    if (typeof value !== "string") return null;
    return value.split("?")[0].replace(/\/$/, "");
  };

  const getUrl = (value) =>
    typeof value === "string"
      ? value
      : value && typeof value === "object"
        ? value.url || value.secure_url || value.imageUrl || null
        : null;

  const galleryValues = Array.isArray(galleryPhotos)
    ? galleryPhotos
    : galleryPhotos && typeof galleryPhotos === "object"
      ? [galleryPhotos]
      : [];
  const urlsToDelete = new Set(
    [getUrl(profilePhoto), ...galleryValues.map(getUrl)]
      .map(normalizeUrl)
      .filter(Boolean)
  );
  const fileIdsToDelete = new Set(
    verificationSelfieKey ? [verificationSelfieKey] : []
  );

  if (urlsToDelete.size > 0) {
    let skip = 0;
    let files;

    do {
      files = await imagekit.listFiles({ limit: 100, skip });
      for (const file of files || []) {
        if (urlsToDelete.has(normalizeUrl(file.url))) {
          fileIdsToDelete.add(file.fileId);
        }
      }

      skip += (files || []).length;
    } while ((files || []).length === 100);
  }

  const deleteErrors = [];
  for (const fileId of fileIdsToDelete) {
    if (!fileId) continue;
    try {
      await imagekit.deleteFile(fileId);
    } catch (error) {
      const statusCode =
        error?.statusCode || error?.response?.statusCode;
      if (statusCode !== 404) {
        deleteErrors.push(error);
      }
    }
  }

  if (deleteErrors.length > 0) {
    throw deleteErrors[0];
  }
};

const publicUserSelect = {
  id: true,
  name: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  mobileNumber: true,
  role: true,
  status: true,
  emailVerified: true,
  dateOfBirth: true,
  gender: true,
  latitude: true,
  longitude: true,
  state: true,
  city: true,

  // Customer media
  profilePhoto: true,
  galleryPhotos: true,
  verificationStatus: true,

  createdAt: true,
  updatedAt: true,
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizePendingData = (data) => ({
  firstName: data.firstName,
  lastName: data.lastName,
  email: data.email,
  mobileNumber: data.mobileNumber,
  passwordHash: data.passwordHash,
  dateOfBirth: new Date(`${data.dateOfBirth}T00:00:00.000Z`),
  gender: data.gender,
  latitude: data.latitude,
  longitude: data.longitude,
  state: data.state,
  city: data.city,

  // Customer media
  profilePhoto: data.profilePhoto ?? null,
  galleryPhotos: data.galleryPhotos ?? [],
  verificationSelfieKey: data.verificationSelfieKey ?? null,
});

const checkExistingCustomer = async (email, mobileNumber) => {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email },
        { phone: mobileNumber },
        { mobileNumber },
      ],
    },
    select: {
      id: true,
      email: true,
      phone: true,
      mobileNumber: true,
    },
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw createError("Email is already registered", 409);
    }

    throw createError("Mobile number is already registered", 409);
  }
};

const getPendingRegistration = async (email) => {
  const pending = await prisma.pendingCustomerRegistration.findUnique({
    where: { email },
  });

  if (!pending) {
    throw createError(
      "Registration not found. Please register again",
      404
    );
  }

  return pending;
};

// Step 1: Register customer and send OTP
export const registerCustomer = async (data) => {
  const {
    email,
    mobileNumber,
    password,
    firstName,
    lastName,
  } = data;

  await checkExistingCustomer(email, mobileNumber);

  const existingPending = await prisma.pendingCustomerRegistration.findFirst({
    where: {
      OR: [
        { email },
        { mobileNumber },
      ],
    },
  });

  if (
    existingPending &&
    (existingPending.email !== email ||
      existingPending.mobileNumber !== mobileNumber)
  ) {
    throw createError(
      "Email or mobile number is already used in another pending registration",
      409
    );
  }

  if (existingPending && existingPending.expiresAt > new Date()) {
    const elapsedSeconds =
      (Date.now() - existingPending.lastOtpSentAt.getTime()) / 1000;

    if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
      throw createError(
        `Please wait ${Math.ceil(
          OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds
        )} seconds before requesting another OTP`,
        429
      );
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const otpData = createRegistrationOtp();

  const pendingData = {
    ...normalizePendingData({
      ...data,
      passwordHash,
    }),
    otpHash: otpData.otpHash,
    expiresAt: otpData.expiresAt,
    attempts: 0,
    lastOtpSentAt: new Date(),
  };

  if (existingPending) {
    await prisma.pendingCustomerRegistration.update({
      where: { id: existingPending.id },
      data: pendingData,
    });
  } else {
    await prisma.pendingCustomerRegistration.create({
      data: pendingData,
    });
  }

  try {
    await sendRegistrationOtp({
      email,
      otp: otpData.otp,
      firstName,
    });
  } catch (error) {
    console.error("Registration Email Error:", error);

    await prisma.pendingCustomerRegistration.deleteMany({
      where: {
        email,
        otpHash: otpData.otpHash,
      },
    });

    throw createError(
      "Unable to send verification email. Please check SMTP configuration",
      502
    );
  }

  return {
    email,
    expiresInMinutes: 5,
  };
};

// Step 2: Verify OTP and create actual customer

export const verifyRegistrationOtp = async ({ email, otp }) => {
  const pending = await getPendingRegistration(email);
  const registrationPaymentRequired =
    process.env.REGISTRATION_PAYMENT_REQUIRED !== "false";

  // Return the existing verified registration
  if (pending.otpVerifiedAt) {
    if (!registrationPaymentRequired) {
      return {
        ...(await completeRegistrationWithoutPayment({
          pendingRegistrationId: pending.id,
        })),
        pendingRegistrationId: pending.id,
        email: pending.email,
        otpVerified: true,
      };
    }

    return {
      pendingRegistrationId: pending.id,
      email: pending.email,
      otpVerified: true,
      paymentRequired: true,
      amount: 10,
      currency: "INR",
    };
  }

  if (pending.expiresAt <= new Date()) {
    await prisma.pendingCustomerRegistration.delete({
      where: { id: pending.id },
    });

    throw createError(
      "OTP has expired. Please register again",
      400
    );
  }

  if (pending.attempts >= OTP_MAX_ATTEMPTS) {
    throw createError(
      "Maximum OTP verification attempts reached. Please request a new OTP",
      429
    );
  }

  const isValidOtp = compareOtp(otp, pending.otpHash);

  if (!isValidOtp) {
    const updated = await prisma.pendingCustomerRegistration.update({
      where: { id: pending.id },
      data: {
        attempts: { increment: 1 },
      },
      select: {
        attempts: true,
      },
    });

    if (updated.attempts >= OTP_MAX_ATTEMPTS) {
      throw createError(
        "Maximum OTP verification attempts reached. Please request a new OTP",
        429
      );
    }

    throw createError(
      `Invalid OTP. ${
        OTP_MAX_ATTEMPTS - updated.attempts
      } attempts remaining`,
      400
    );
  }

  await checkExistingCustomer(
    pending.email,
    pending.mobileNumber
  );

  const verifiedRegistration =
    await prisma.pendingCustomerRegistration.update({
      where: { id: pending.id },
      data: {
        otpVerifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        otpVerifiedAt: true,
      },
    });

  if (!registrationPaymentRequired) {
    return {
      ...(await completeRegistrationWithoutPayment({
        pendingRegistrationId: verifiedRegistration.id,
      })),
      pendingRegistrationId: verifiedRegistration.id,
      email: verifiedRegistration.email,
      otpVerified: true,
    };
  }

  return {
    pendingRegistrationId: verifiedRegistration.id,
    email: verifiedRegistration.email,
    otpVerified: true,
    paymentRequired: true,
    amount: 10,
    currency: "INR",
  };
};


// Step 3: Resend OTP
export const resendRegistrationOtp = async ({ email }) => {
  const pending = await getPendingRegistration(email);

  if (pending.expiresAt <= new Date()) {
    throw createError(
      "Registration has expired. Please register again",
      400
    );
  }

  const elapsedSeconds =
    (Date.now() - pending.lastOtpSentAt.getTime()) / 1000;

  if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
    throw createError(
      `Please wait ${Math.ceil(
        OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds
      )} seconds before requesting another OTP`,
      429
    );
  }

  const otpData = createRegistrationOtp();

  await prisma.pendingCustomerRegistration.update({
    where: { id: pending.id },
    data: {
      otpHash: otpData.otpHash,
      expiresAt: otpData.expiresAt,
      attempts: 0,
      lastOtpSentAt: new Date(),
      otpVerifiedAt: null,
    },
  });

  try {
    await sendRegistrationOtp({
      email,
      otp: otpData.otp,
      firstName: pending.firstName,
    });
  } catch (error) {
    console.error("Resend OTP Email Error:", error);

    throw createError(
      "Unable to send OTP. Please try again",
      502
    );
  }

  return {
    email,
    expiresInMinutes: 5,
  };
};

// Step 4: Get logged-in customer's profile
export const getMyProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });

  if (!user) {
    throw createError("Customer not found", 404);
  }

  return user;
};

// Step 5: Update logged-in customer's profile
export const updateMyProfile = async (userId, data) => {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!existingUser) {
    throw createError("Customer not found", 404);
  }

  if (data.mobileNumber) {
    const duplicateMobile = await prisma.user.findFirst({
      where: {
        id: { not: userId },
        OR: [
          { phone: data.mobileNumber },
          { mobileNumber: data.mobileNumber },
        ],
      },
      select: {
        id: true,
      },
    });

    if (duplicateMobile) {
      throw createError(
        "Mobile number is already registered",
        409
      );
    }
  }

  const firstName = data.firstName ?? existingUser.firstName;
  const lastName = data.lastName ?? existingUser.lastName;

  const updateData = {
    ...data,
    name: `${firstName} ${lastName}`,
  };

  if (data.dateOfBirth) {
    updateData.dateOfBirth = new Date(
      `${data.dateOfBirth}T00:00:00.000Z`
    );
  }

  if (data.mobileNumber) {
    updateData.phone = data.mobileNumber;
  }

  // Prevent clients from changing verification fields directly
  delete updateData.verificationStatus;
  delete updateData.verificationSelfieKey;

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: publicUserSelect,
  });
};


const verificationUserSelect = {
  id: true,
  name: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  mobileNumber: true,
  dateOfBirth: true,
  gender: true,
  state: true,
  city: true,
  profilePhoto: true,
  galleryPhotos: true,
  verificationStatus: true,
  verificationSelfieKey: true,
  createdAt: true,
  rejectionReason: true,
  registrationPayments: {
    select: {
      id: true,
      amount: true,
      currency: true,
      razorpayOrderId: true,
      razorpayPaymentId: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  },
};

// Get Customer Verifications By Status
export const getPendingVerifications = async (status = "PENDING") => {
  const allowedStatuses = ["PENDING", "APPROVED", "REJECTED", "ALL"];

  if (!allowedStatuses.includes(status)) {
    throw createError("Invalid verification status", 400);
  }

  return prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(status !== "ALL" && {
        verificationStatus: status,
      }),
    },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      mobileNumber: true,
      profilePhoto: true,
      verificationStatus: true,
      createdAt: true,
      verifiedAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Step 7: Get customer verification details
export const getVerificationDetails = async (userId) => {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      role: "CUSTOMER",
    },
    select: verificationUserSelect,
  });

  if (!user) {
    throw createError("Customer not found", 404);
  }

  return user;
};

// Step 8: Approve or reject customer identity verification
export const updateVerificationStatus = async (
  userId,
  status,
  rejectionReason = null
) => {
  if (!["APPROVED", "REJECTED"].includes(status)) {
    throw createError("Invalid verification status", 400);
  }

  if (status === "REJECTED" && !rejectionReason?.trim()) {
    throw createError("Rejection reason is required", 400);
  }

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      role: "CUSTOMER",
    },
    select: {
      id: true,
      name: true,
      email: true,
      verificationStatus: true,
      profilePhoto: true,
      galleryPhotos: true,
      verificationSelfieKey: true,
    },
  });

  if (!user) {
    throw createError("Customer not found", 404);
  }

  if (user.verificationStatus !== "PENDING") {
    throw createError(
      "Customer verification has already been reviewed",
      409
    );
  }

  if (status === "APPROVED") {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        verificationStatus: status,
        verifiedAt: new Date(),
        rejectionReason: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        verificationStatus: true,
        verifiedAt: true,
        rejectionReason: true,
      },
    });

    try {
      await sendVerificationResultEmail({
        email: updatedUser.email,
        name: updatedUser.name,
        status,
      });
    } catch (error) {
      console.error("Verification result email failed:", error?.message || error);
    }

    return { user: updatedUser, deleted: false };
  }

  try {
    await sendVerificationResultEmail({
      email: user.email,
      name: user.name,
      status,
      rejectionReason: rejectionReason.trim(),
    });
  } catch (error) {
    console.error("Verification result email failed:", error?.message || error);
  }

  try {
    await deleteUserImagesFromImageKit({
      profilePhoto: user.profilePhoto,
      galleryPhotos: user.galleryPhotos,
      verificationSelfieKey: user.verificationSelfieKey,
    });
  } catch (error) {
    console.error("ImageKit cleanup failed:", error?.message || error);
  }

  await prisma.user.delete({ where: { id: userId } });

  return { user: null, deleted: true };
};


// Step 9: Get all customers for Super Admin
export const getAdminCustomers = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "ALL",
}) => {
  const currentPage = Math.max(Number(page) || 1, 1);
  const pageLimit = Math.min(
    Math.max(Number(limit) || 10, 1),
    100
  );

  if (!["ALL", "ACTIVE", "INACTIVE"].includes(status)) {
    throw createError("Invalid account status", 400);
  }

  const where = {
    role: "CUSTOMER",
    status:
      status === "ALL"
        ? { in: ["ACTIVE", "INACTIVE"] }
        : status,
    ...(search.trim() && {
      OR: [
        { name: { contains: search.trim() } },
        { email: { contains: search.trim() } },
        { phone: { contains: search.trim() } },
        { mobileNumber: { contains: search.trim() } },
      ],
    }),
  };

  const [customers, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        mobileNumber: true,
        status: true,
        dateOfBirth: true,
        gender: true,
        state: true,
        city: true,
        profilePhoto: true,
        galleryPhotos: true,
        emailVerified: true,
        createdAt: true,
        lastLoginAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip: (currentPage - 1) * pageLimit,
      take: pageLimit,
    }),

    prisma.user.count({ where }),
  ]);

  return {
    customers,
    pagination: {
      page: currentPage,
      limit: pageLimit,
      total,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

// Step 10: Update customer account status
export const updateCustomerAccountStatus = async (
  userId,
  status
) => {
  if (!["ACTIVE", "INACTIVE"].includes(status)) {
    throw createError(
      "Only ACTIVE and INACTIVE statuses are allowed",
      400
    );
  }

  const customer = await prisma.user.findFirst({
    where: {
      id: userId,
      role: "CUSTOMER",
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    throw createError("Customer not found", 404);
  }

  return prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      status,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      mobileNumber: true,
      status: true,
    },
  });
};


// Step 11: Get customer details for Super Admin
export const getAdminCustomerDetails = async (userId) => {
  const customer = await prisma.user.findFirst({
    where: {
      id: userId,
      role: "CUSTOMER",
    },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      mobileNumber: true,
      role: true,
      status: true,
      emailVerified: true,
      dateOfBirth: true,
      gender: true,
      latitude: true,
      longitude: true,
      state: true,
      city: true,
      profilePhoto: true,
      galleryPhotos: true,
      verificationStatus: true,
      verificationSelfieKey: true,
      verifiedAt: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
    },
  });

  if (!customer) {
    throw createError("Customer not found", 404);
  }

  return customer;
};


