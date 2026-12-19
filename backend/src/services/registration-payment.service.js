
import crypto from "crypto";

import { prisma } from "../config/db.js";
import razorpay from "../config/razorpay.js";
import {
    getRegistrationSessionById,
    deleteRegistrationSession,
} from "./registration-session.service.js";

const REGISTRATION_CURRENCY = "INR";
const DEFAULT_SETTINGS = {
    enabled: false,
    maleAmount: 1000,
    femaleAmount: 1000,
    otherAmount: 1000,
    preferNotToSayAmount: 1000,
    currency: REGISTRATION_CURRENCY,
};

const genderAmountField = (gender) => {
    if (gender === "MALE") return "maleAmount";
    if (gender === "FEMALE") return "femaleAmount";
    if (gender === "PREFER_NOT_TO_SAY") return "preferNotToSayAmount";
    return "otherAmount";
};

export const getRegistrationPaymentSettings = async () => {
    return prisma.registrationPaymentSetting.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default", ...DEFAULT_SETTINGS },
    });
};

export const getPublicRegistrationPaymentSettings = async () => {
    const settings = await getRegistrationPaymentSettings();
    return {
        enabled: settings.enabled,
        currency: settings.currency,
        amounts: {
            MALE: settings.maleAmount,
            FEMALE: settings.femaleAmount,
            OTHER: settings.otherAmount,
            PREFER_NOT_TO_SAY: settings.preferNotToSayAmount,
        },
    };
};

export const updateRegistrationPaymentSettings = async (input) => {
    const settings = await prisma.registrationPaymentSetting.upsert({
        where: { id: "default" },
        update: input,
        create: { id: "default", ...DEFAULT_SETTINGS, ...input },
    });

    return getPublicRegistrationPaymentSettingsFromRow(settings);
};

const getPublicRegistrationPaymentSettingsFromRow = (settings) => ({
    enabled: settings.enabled,
    currency: settings.currency,
    amounts: {
        MALE: settings.maleAmount,
        FEMALE: settings.femaleAmount,
        OTHER: settings.otherAmount,
        PREFER_NOT_TO_SAY: settings.preferNotToSayAmount,
    },
});

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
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
    profilePhoto: true,
    galleryPhotos: true,
    verificationStatus: true,
    createdAt: true,
    updatedAt: true,
};

const findExistingUser = async (email, mobileNumber) => {
    return prisma.user.findFirst({
        where: {
            OR: [
                { email },
                { phone: mobileNumber },
                { mobileNumber },
            ],
        },
        select: { id: true },
    });
};

const registrationPaymentRequired = async () =>
    (await getRegistrationPaymentSettings()).enabled;

const getRegistrationAmount = async (gender) =>
    (await getRegistrationPaymentSettings())[genderAmountField(gender)];

export const completeRegistrationWithoutPayment = async ({
    pendingRegistrationId,
}) => {
    if (await registrationPaymentRequired()) {
        throw createError(
            "Registration payment is required",
            409
        );
    }

    const pending = getRegistrationSessionById(pendingRegistrationId);

    if (!pending) {
        throw createError(
            "Registration not found. Please register again",
            404
        );
    }

    if (!pending.otpVerifiedAt) {
        throw createError(
            "Please verify your email OTP before registration",
            403
        );
    }

    if (pending.expiresAt <= new Date()) {
        throw createError(
            "Registration session has expired. Please register again",
            400
        );
    }

    const existingUser = await findExistingUser(
        pending.email,
        pending.mobileNumber
    );

    if (existingUser) {
        throw createError(
            "This customer is already registered",
            409
        );
    }

    try {
        const createdUser = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    name: `${pending.firstName} ${pending.lastName}`,
                    firstName: pending.firstName,
                    lastName: pending.lastName,
                    email: pending.email,
                    phone: pending.mobileNumber,
                    mobileNumber: pending.mobileNumber,
                    passwordHash: pending.passwordHash,
                    role: "CUSTOMER",
                    status: "ACTIVE",
                    emailVerified: true,
                    dateOfBirth: pending.dateOfBirth,
                    gender: pending.gender,
                    latitude: pending.latitude,
                    longitude: pending.longitude,
                    state: pending.state,
                    city: pending.city,
                    profilePhoto: pending.profilePhoto,
                    galleryPhotos: pending.galleryPhotos,
                    verificationSelfieKey: pending.verificationSelfieKey,
                    verificationStatus: "PENDING",
                },
                select: publicUserSelect,
            });

            deleteRegistrationSession(pending.id);

            return user;
        });

        return {
            paymentRequired: false,
            registrationCompleted: true,
            user: createdUser,
        };
    } catch (error) {
        if (error.code === "P2002") {
            throw createError(
                "Customer is already registered",
                409
            );
        }

        throw error;
    }
};

// Step 1: Create Razorpay order
export const createRegistrationOrder = async ({
    pendingRegistrationId,
}) => {
    if (!(await registrationPaymentRequired())) {
        throw createError(
            "Registration payments are temporarily disabled",
            503
        );
    }

    const pending = getRegistrationSessionById(pendingRegistrationId);

    if (!pending) {
        throw createError(
            "Registration not found. Please register again",
            404
        );
    }

    if (!pending.otpVerifiedAt) {
        throw createError(
            "Please verify your email OTP before payment",
            403
        );
    }

    if (pending.expiresAt <= new Date()) {
        throw createError(
            "Registration session has expired. Please register again",
            400
        );
    }

    const existingUser = await findExistingUser(
        pending.email,
        pending.mobileNumber
    );

    if (existingUser) {
        throw createError(
            "This customer is already registered",
            409
        );
    }

    // Reuse an existing pending order to avoid creating duplicate orders
    const registrationAmount = await getRegistrationAmount(pending.gender);

    const existingPayment = await prisma.registrationPayment.findFirst({
        where: {
            pendingRegistrationId: pending.id,
            status: "PENDING",
            amount: registrationAmount,
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    if (existingPayment) {
        return {
            paymentId: existingPayment.id,
            orderId: existingPayment.razorpayOrderId,
            amount: existingPayment.amount,
            currency: existingPayment.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
        };
    }

    const receipt = `reg_${pending.id
        .replaceAll("-", "")
        .slice(0, 20)}_${Date.now().toString().slice(-10)}`;

    const order = await razorpay.orders.create({
        amount: registrationAmount,
        currency: (await getRegistrationPaymentSettings()).currency,
        receipt,
        notes: {
            pendingRegistrationId: pending.id,
            email: pending.email,
            purpose: "Customer Registration Verification",
        },
    });

    const payment = await prisma.registrationPayment.create({
        data: {
            pendingRegistrationId: pending.id,
            amount: registrationAmount,
            currency: (await getRegistrationPaymentSettings()).currency,
            razorpayOrderId: order.id,
            status: "PENDING",
        },
    });

    return {
        paymentId: payment.id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
    };
};

// Step 2: Verify Razorpay payment
export const verifyRegistrationPayment = async ({
    pendingRegistrationId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
}) => {
    if (!(await registrationPaymentRequired())) {
        throw createError(
            "Registration payments are temporarily disabled",
            503
        );
    }

    const payment = await prisma.registrationPayment.findUnique({
        where: {
            razorpayOrderId: razorpay_order_id,
        },
    });

    if (!payment) {
        throw createError(
            "Invalid registration payment order",
            404
        );
    }

    if (payment.status === "PAID") {
        return {
            paymentStatus: "PAID",
            message: "Registration payment already verified",
        };
    }

    if (payment.status !== "PENDING") {
        throw createError(
            "Registration payment is not pending",
            400
        );
    }

    if (payment.pendingRegistrationId !== pendingRegistrationId) {
        throw createError(
            "Invalid registration payment order",
            404
        );
    }

    const pending = getRegistrationSessionById(pendingRegistrationId);

    if (!pending || !pending.otpVerifiedAt) {
        throw createError(
            "Verified registration not found",
            404
        );
    }

    // Verify Razorpay signature
    const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
        expectedBuffer.length !== receivedBuffer.length ||
        !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
        throw createError("Invalid payment signature", 400);
    }

    // Fetch payment details from Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
        razorpay_payment_id
    );

    if (razorpayPayment.order_id !== razorpay_order_id) {
        throw createError("Payment order mismatch", 400);
    }

    if (Number(razorpayPayment.amount) !== payment.amount) {
        throw createError("Payment amount mismatch", 400);
    }

    if (razorpayPayment.currency !== payment.currency) {
        throw createError("Payment currency mismatch", 400);
    }

    // Capture authorized payment
    if (
        razorpayPayment.status !== "authorized" &&
        razorpayPayment.status !== "captured"
    ) {
        throw createError("Payment was not successful", 400);
    }

    if (razorpayPayment.status === "authorized") {
        await razorpay.payments.capture(
            razorpay_payment_id,
            payment.amount,
            payment.currency
        );
    }

    // Confirm captured payment with Razorpay
    const verifiedPayment = await razorpay.payments.fetch(
        razorpay_payment_id
    );

    if (
        verifiedPayment.status !== "captured" ||
        verifiedPayment.order_id !== razorpay_order_id ||
        Number(verifiedPayment.amount) !== payment.amount ||
        verifiedPayment.currency !== payment.currency
    ) {
        throw createError(
            "Payment capture could not be confirmed",
            400
        );
    }

    // Check whether customer already exists
    const existingUser = await findExistingUser(
        pending.email,
        pending.mobileNumber
    );

    if (existingUser) {
        throw createError(
            "This customer is already registered",
            409
        );
    }


    // Create customer and update payment in one transaction
    try {
        const result = await prisma.$transaction(async (tx) => {
            // Create customer
            const createdUser = await tx.user.create({
                data: {
                    name: `${pending.firstName} ${pending.lastName}`,
                    firstName: pending.firstName,
                    lastName: pending.lastName,
                    email: pending.email,
                    phone: pending.mobileNumber,
                    mobileNumber: pending.mobileNumber,
                    passwordHash: pending.passwordHash,
                    role: "CUSTOMER",
                    status: "ACTIVE",
                    emailVerified: true,
                    dateOfBirth: pending.dateOfBirth,
                    gender: pending.gender,
                    latitude: pending.latitude,
                    longitude: pending.longitude,
                    state: pending.state,
                    city: pending.city,
                    profilePhoto: pending.profilePhoto,
                    galleryPhotos: pending.galleryPhotos,
                    verificationSelfieKey: pending.verificationSelfieKey,
                    verificationStatus: "PENDING",
                },
                select: publicUserSelect,
            });

            // Save customer userId in registration payment
            const paymentUpdate = await tx.registrationPayment.updateMany({
                where: {
                    id: payment.id,
                    status: "PENDING",
                },
                data: {
                    status: "PAID",
                    razorpayPaymentId: razorpay_payment_id,
                    razorpaySignature: razorpay_signature,
                    userId: createdUser.id,
                },
            });

            if (paymentUpdate.count !== 1) {
                throw createError(
                    "Registration payment has already been processed",
                    409
                );
            }

            // Delete pending registration
            deleteRegistrationSession(pending.id);

            return createdUser;
        });

        return {
            paymentStatus: "PAID",
            message: "Registration payment successful",
            user: result,
        };
    } catch (error) {
        if (error.code === "P2002") {
            throw createError(
                "Customer is already registered or payment has already been processed",
                409
            );
        }

        throw error;
    }

};

// Get all registration payments (Super Admin)
export const getAllRegistrationPayments = async ({
    page = 1,
    limit = 10,
    status,
}) => {
    const currentPage = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(
        Math.max(Number(limit) || 10, 1),
        100
    );

    const where = {};

    if (status) {
        where.status = status;
    }

    const [payments, total] = await prisma.$transaction([
        prisma.registrationPayment.findMany({
            where,
            select: {
                id: true,
                pendingRegistrationId: true,
                userId: true,

                user: {
                    select: {
                        id: true,
                        name: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        mobileNumber: true,
                    },
                },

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
            skip: (currentPage - 1) * pageSize,
            take: pageSize,
        }),
        prisma.registrationPayment.count({ where }),
    ]);

    return {
        payments,
        pagination: {
            total,
            page: currentPage,
            limit: pageSize,
            totalPages: Math.ceil(total / pageSize),
        },
    };
};

// Get registration payment by ID (Super Admin)
export const getRegistrationPaymentById = async (id) => {
    const payment = await prisma.registrationPayment.findUnique({
        where: { id },
        select: {
            id: true,
            pendingRegistrationId: true,
            userId: true,

            user: {
                select: {
                    id: true,
                    name: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                    mobileNumber: true,
                },
            },

            amount: true,
            currency: true,
            razorpayOrderId: true,
            razorpayPaymentId: true,
            status: true,
            createdAt: true,
            updatedAt: true,
        },
    });

    if (!payment) {
        throw createError("Registration payment not found", 404);
    }

    return payment;
};