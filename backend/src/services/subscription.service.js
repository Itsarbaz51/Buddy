
import { prisma } from "../config/db.js";
import Razorpay from "razorpay";
import crypto from "node:crypto";

import {
  reserveCouponUsage,
  redeemCouponUsage,
} from "./coupon.service.js";

// ============================================
// CONSTANTS
// ============================================

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MAX_PAYMENT_AMOUNT = 2147483647;

// ============================================
// ERROR HELPER
// ============================================

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ============================================
// NORMALIZE COUPON CODE
// ============================================

const normalizeCouponCode = (couponCode) => {
  if (couponCode === undefined || couponCode === null) {
    return null;
  }

  if (typeof couponCode !== "string") {
    throw createError("Invalid coupon code", 400);
  }

  const code = couponCode.trim().toUpperCase();

  if (!/^[A-Z0-9_-]{3,50}$/.test(code)) {
    throw createError("Invalid coupon code", 400);
  }

  return code;
};

// ============================================
// RAZORPAY INSTANCE
// ============================================

const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw createError(
      "Razorpay configuration is missing",
      500
    );
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

// ============================================
// SAFE SUBSCRIPTION INCLUDE
// ============================================

const subscriptionInclude = {
  plan: {
    select: {
      id: true,
      name: true,
      isActive: true,
      isPopular: true,
    },
  },

  payments: {
    select: {
      id: true,
      amount: true,
      currency: true,
      razorpayOrderId: true,
      razorpayPaymentId: true,
      status: true,
      paidAt: true,
      createdAt: true,
    },

    orderBy: {
      createdAt: "desc",
    },
  },

  couponUsage: {
    select: {
      id: true,
      couponId: true,
      couponCode: true,
      discountType: true,
      discountValue: true,
      originalAmount: true,
      discountAmount: true,
      finalAmount: true,
      currency: true,
      status: true,
      reservedAt: true,
      redeemedAt: true,
      releasedAt: true,
    },
  },
};

// ============================================
// FORMAT SUBSCRIPTION
// ============================================

const formatSubscription = (subscription) => {
  if (!subscription) {
    return null;
  }

  const isUnlimited =
    subscription.bookingLimit === null;

  const remainingBookings = isUnlimited
    ? null
    : Math.max(
        0,
        subscription.bookingLimit -
          subscription.usedBookings
      );

  const remainingDays = subscription.expiresAt
    ? Math.max(
        0,
        Math.ceil(
          (
            new Date(subscription.expiresAt).getTime() -
            Date.now()
          ) / DAY_IN_MS
        )
      )
    : 0;

  const isActive =
    subscription.status === "ACTIVE" &&
    subscription.expiresAt !== null &&
    new Date(subscription.expiresAt).getTime() >
      Date.now();

  // Original plan price
  const originalAmount = Number(
    subscription.price
  );

  // Coupon discount
  const discountAmount = Number(
    subscription.discountAmount ?? 0
  );

  // Support old subscriptions without finalAmount
  const finalAmount = Number(
    subscription.finalAmount ??
      subscription.price
  );

  const discountPercentage =
    originalAmount > 0
      ? Number(
          (
            (discountAmount / originalAmount) *
            100
          ).toFixed(2)
        )
      : 0;

  const hasCoupon = Boolean(
    subscription.couponCode
  );

  return {
    ...subscription,

    couponCode: subscription.couponCode ?? null,

    originalAmount,
    discountAmount,
    finalAmount,
    discountPercentage,

    hasCoupon,

    pricing: {
      originalAmount,
      discountAmount,
      finalAmount,
      discountPercentage,
      currency: subscription.currency,
    },

    isActive,
    isUnlimited,
    remainingBookings,
    remainingDays,

    canBook:
      isActive &&
      (isUnlimited || remainingBookings > 0),
  };
};

// ============================================
// SERIALIZABLE TRANSACTION
// ============================================

const runTransaction = async (callback) => {
  try {
    return await prisma.$transaction(callback, {
      isolationLevel: "Serializable",
      maxWait: 5000,
      timeout: 15000,
    });
  } catch (error) {
    if (error.code === "P2034") {
      throw createError(
        "Another subscription request is in progress. Please try again.",
        409
      );
    }

    throw error;
  }
};

// ============================================
// EXPIRE OLD SUBSCRIPTIONS
// ============================================

export const expireSubscriptions = async (
  userId = null
) => {
  const where = {
    status: "ACTIVE",

    expiresAt: {
      lte: new Date(),
    },
  };

  if (userId) {
    where.userId = userId;
  }

  const result = await prisma.subscription.updateMany({
    where,

    data: {
      status: "EXPIRED",
    },
  });

  return {
    expiredCount: result.count,
  };
};

// ============================================
// CHECK CUSTOMER
// ============================================

const checkCustomer = async (
  userId,
  db = prisma
) => {
  const user = await db.user.findFirst({
    where: {
      id: userId,
      role: "CUSTOMER",
      status: "ACTIVE",
    },

    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      mobileNumber: true,
    },
  });

  if (!user) {
    throw createError(
      "Customer account is not available",
      403
    );
  }

  return user;
};

// ============================================
// CONVERT RUPEES INTO PAISE
// ============================================

const getPaymentAmount = (price) => {
  const amount = price
    .mul(100)
    .toNumber();

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > MAX_PAYMENT_AMOUNT
  ) {
    throw createError(
      "Invalid subscription amount",
      400
    );
  }

  return amount;
};

// ============================================
// CHECK PAYMENT SNAPSHOT
// ============================================

const checkPaymentSnapshot = (
  subscription,
  payment
) => {
  const expectedAmount = getPaymentAmount(
    subscription.finalAmount ??
      subscription.price
  );

  if (
    payment.amount !== expectedAmount ||
    payment.currency !== subscription.currency ||
    payment.userId !== subscription.userId ||
    payment.subscriptionId !== subscription.id
  ) {
    throw createError(
      "Subscription payment details do not match",
      409
    );
  }
};

// ============================================
// PURCHASE SUBSCRIPTION WITH OPTIONAL COUPON
// ============================================

export const purchaseSubscription = async (
  userId,
  planId,
  couponCode = undefined
) => {
  const user = await checkCustomer(userId);

  const razorpay = getRazorpay();

  const normalizedCouponCode =
    normalizeCouponCode(couponCode);

  await expireSubscriptions(userId);

  // ==========================================
  // CREATE SUBSCRIPTION AND RESERVE COUPON
  // ==========================================

  const result = await runTransaction(async (tx) => {
    await checkCustomer(userId, tx);

    const activeSubscription =
      await tx.subscription.findFirst({
        where: {
          userId,
          status: "ACTIVE",

          expiresAt: {
            gt: new Date(),
          },
        },
      });

    if (activeSubscription) {
      throw createError(
        "You already have an active subscription",
        409
      );
    }

    // ========================================
    // CHECK EXISTING PENDING PURCHASE
    // ========================================

    const pendingSubscription =
      await tx.subscription.findFirst({
        where: {
          userId,
          status: "PENDING",
        },

        include: {
          payments: {
            orderBy: {
              createdAt: "desc",
            },

            take: 1,
          },

          couponUsage: true,
        },
      });

    if (pendingSubscription) {
      const payment =
        pendingSubscription.payments[0];

      const existingCouponCode =
        pendingSubscription.couponCode ?? null;

      if (
        pendingSubscription.planId !== planId
      ) {
        throw createError(
          "A subscription purchase is already pending. Complete or resolve it before purchasing another plan.",
          409
        );
      }

      // An existing payment order must retain
      // its original coupon and payable amount.

      if (
        couponCode !== undefined &&
        existingCouponCode !== normalizedCouponCode
      ) {
        throw createError(
          "A pending purchase already exists with different coupon details. Complete or resolve the existing purchase first.",
          409
        );
      }

      if (
        existingCouponCode &&
        (
          !pendingSubscription.couponUsage ||
          pendingSubscription.couponUsage.status !==
            "RESERVED" ||
          pendingSubscription.couponUsage.couponCode !==
            existingCouponCode ||
          pendingSubscription.couponUsage.userId !==
            userId
        )
      ) {
        throw createError(
          "Pending coupon reservation is invalid. Please contact support.",
          409
        );
      }

      if (
        !existingCouponCode &&
        (
          pendingSubscription.couponUsage ||
          Number(
            pendingSubscription.discountAmount ?? 0
          ) > 0
        )
      ) {
        throw createError(
          "Pending subscription discount details are invalid.",
          409
        );
      }

      if (payment?.status === "PENDING") {
        checkPaymentSnapshot(
          pendingSubscription,
          payment
        );

        return {
          subscription: pendingSubscription,
          payment,
          // A prior order request may have failed after the pending payment
          // row was created. In that case, finish creating an order for this
          // same payment row instead of blocking the customer.
          reused: Boolean(payment.razorpayOrderId),
        };
      }

      if (payment?.status === "PAID") {
        throw createError(
          "A payment has already been recorded for this pending subscription. Please contact support before retrying.",
          409
        );
      }

      if (payment && !["FAILED", "REFUNDED"].includes(payment.status)) {
        throw createError(
          "The pending payment is being processed. Please try again shortly.",
          409
        );
      }

      // Recover a pending subscription whose payment row is missing or whose
      // previous payment attempt ended. Keep its saved plan and coupon pricing.
      const retryAmount = getPaymentAmount(
        pendingSubscription.finalAmount ?? pendingSubscription.price
      );
      const retryPayment = await tx.subscriptionPayment.create({
        data: {
          userId,
          subscriptionId: pendingSubscription.id,
          amount: retryAmount,
          currency: pendingSubscription.currency,
          status: "PENDING",
        },
      });

      return {
        subscription: pendingSubscription,
        payment: retryPayment,
        reused: false,
      };
    }

    // ========================================
    // FETCH ACTIVE PLAN
    // ========================================

    const plan = await tx.plan.findFirst({
      where: {
        id: planId,
        isActive: true,
      },
    });

    if (!plan) {
      throw createError(
        "Plan not found or inactive",
        404
      );
    }

    if (plan.currency !== "INR") {
      throw createError(
        "Unsupported subscription currency",
        400
      );
    }

    // Original amount without coupon

    let amount = getPaymentAmount(plan.price);

    // ========================================
    // CREATE SUBSCRIPTION SNAPSHOT
    // ========================================

    let subscription =
      await tx.subscription.create({
        data: {
          userId,
          planId: plan.id,

          planName: plan.name,
          price: plan.price,
          currency: plan.currency,

          couponCode: null,
          discountAmount: 0,
          finalAmount: plan.price,

          validityDays: plan.validityDays,

          bookingLimit: plan.bookingLimit,
          usedBookings: 0,

          features: plan.features ?? [],

          status: "PENDING",
        },
      });

    // ========================================
    // APPLY AND RESERVE COUPON
    // ========================================

    if (normalizedCouponCode) {
      const couponResult =
        await reserveCouponUsage({
          userId,
          planId: plan.id,
          subscriptionId: subscription.id,
          couponCode: normalizedCouponCode,
          tx,
        });

      // Amount is calculated by coupon service.
      // Never trust the frontend payable amount.

      amount =
        couponResult.pricing.amountInPaise;

      if (
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        amount > MAX_PAYMENT_AMOUNT
      ) {
        throw createError(
          "Invalid discounted subscription amount",
          400
        );
      }

      // Coupon service updates the subscription
      // couponCode, discountAmount and finalAmount.

      subscription =
        await tx.subscription.findUnique({
          where: {
            id: subscription.id,
          },
        });

      if (!subscription) {
        throw createError(
          "Unable to load discounted subscription",
          500
        );
      }

      const expectedAmount =
        getPaymentAmount(
          subscription.finalAmount ??
            subscription.price
        );

      if (expectedAmount !== amount) {
        throw createError(
          "Coupon payment amount mismatch",
          500
        );
      }
    }

    // ========================================
    // CREATE PENDING PAYMENT
    // ========================================

    const payment =
      await tx.subscriptionPayment.create({
        data: {
          userId,

          subscriptionId: subscription.id,

          amount,
          currency: plan.currency,

          status: "PENDING",
        },
      });

    return {
      subscription,
      payment,
      reused: false,
    };
  });

  // ==========================================
  // CREATE RAZORPAY ORDER
  // ==========================================

  let orderId =
    result.payment.razorpayOrderId;

  if (!result.reused) {
    let order;

    try {
      order = await razorpay.orders.create({
        amount: result.payment.amount,

        currency: result.payment.currency,

        receipt: result.payment.id,

        notes: {
          type: "CUSTOMER_SUBSCRIPTION",

          userId,
          planId,

          subscriptionId:
            result.subscription.id,

          couponCode:
            result.subscription.couponCode || "",

          originalAmount: String(
            result.subscription.price
          ),

          discountAmount: String(
            result.subscription.discountAmount ?? 0
          ),

          finalAmount: String(
            result.subscription.finalAmount ??
              result.subscription.price
          ),
        },
      });
    } catch (error) {
      console.error(
        "Subscription Order Error:",
        error.message
      );

      // Keep the payment and coupon reservation.
      // A network failure does not prove that
      // Razorpay failed to create the order.

      throw createError(
        "Unable to create payment order. Please contact support if the purchase remains pending.",
        502
      );
    }

    if (
      !order?.id ||
      Number(order.amount) !== result.payment.amount ||
      order.currency !== result.payment.currency
    ) {
      throw createError(
        "Invalid payment order response. Please contact support.",
        502
      );
    }

    // Store Razorpay order ID only once.

    const orderUpdate =
      await prisma.subscriptionPayment.updateMany({
        where: {
          id: result.payment.id,
          status: "PENDING",
          razorpayOrderId: null,
        },

        data: {
          razorpayOrderId: order.id,
        },
      });

    if (orderUpdate.count !== 1) {
      throw createError(
        "Unable to save payment order. Please contact support.",
        409
      );
    }

    orderId = order.id;
  }

  // ==========================================
  // FETCH FINAL SUBSCRIPTION DETAILS
  // ==========================================

  const subscription =
    await prisma.subscription.findUnique({
      where: {
        id: result.subscription.id,
      },

      include: subscriptionInclude,
    });

  if (!subscription) {
    throw createError(
      "Subscription not found",
      404
    );
  }

  const formattedSubscription =
    formatSubscription(subscription);

  return {
    subscription: formattedSubscription,

    pricing: formattedSubscription.pricing,

    coupon: subscription.couponUsage
      ? {
          code: subscription.couponCode,

          discountType:
            subscription.couponUsage.discountType,

          discountValue: Number(
            subscription.couponUsage.discountValue
          ),

          discountAmount: Number(
            subscription.discountAmount
          ),

          status:
            subscription.couponUsage.status,
        }
      : null,

    payment: {
      subscriptionId: subscription.id,

      razorpayOrderId: orderId,

      // Actual discounted amount in paise
      amount: result.payment.amount,

      currency: result.payment.currency,

      keyId: process.env.RAZORPAY_KEY_ID,

      name: subscription.planName,

      description:
        `${subscription.validityDays} days subscription`,

      prefill: {
        name: user.name || "",
        email: user.email || "",
        contact:
          user.mobileNumber ||
          user.phone ||
          "",
      },
    },
  };
};

// ============================================
// VERIFY RAZORPAY SIGNATURE
// ============================================

const verifySignature = ({
  orderId,
  paymentId,
  signature,
}) => {
  const secret =
    process.env.RAZORPAY_KEY_SECRET;

  if (!secret) {
    throw createError(
      "Razorpay secret is missing",
      500
    );
  }

  if (
    typeof signature !== "string" ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest();

  const receivedSignature = Buffer.from(
    signature,
    "hex"
  );

  return (
    expectedSignature.length ===
      receivedSignature.length &&

    crypto.timingSafeEqual(
      expectedSignature,
      receivedSignature
    )
  );
};

// ============================================
// VERIFY SUBSCRIPTION PAYMENT
// ============================================

export const verifySubscriptionPayment = async (
  userId,
  payload
) => {
  await checkCustomer(userId);

  const {
    subscriptionId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  } = payload;

  // ==========================================
  // VERIFY SUBSCRIPTION OWNERSHIP
  // ==========================================

  const subscription =
    await prisma.subscription.findFirst({
      where: {
        id: subscriptionId,
        userId,
      },
    });

  if (!subscription) {
    throw createError(
      "Subscription not found",
      404
    );
  }

  // ==========================================
  // FETCH STORED PAYMENT
  // ==========================================

  const payment =
    await prisma.subscriptionPayment.findFirst({
      where: {
        userId,
        subscriptionId,
        razorpayOrderId,
      },
    });

  if (!payment) {
    throw createError(
      "Payment order not found",
      404
    );
  }

  checkPaymentSnapshot(
    subscription,
    payment
  );

  // ==========================================
  // VERIFY SIGNATURE
  // ==========================================

  const isValidSignature = verifySignature({
    orderId: payment.razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!isValidSignature) {
    throw createError(
      "Invalid payment signature",
      400
    );
  }

  // ==========================================
  // IDEMPOTENT PAYMENT VERIFICATION
  // ==========================================

  if (payment.status === "PAID") {
    if (
      payment.razorpayPaymentId !==
      razorpayPaymentId
    ) {
      throw createError(
        "Payment already verified with another payment ID",
        409
      );
    }

    await expireSubscriptions(userId);

    const existingSubscription =
      await prisma.subscription.findUnique({
        where: {
          id: subscriptionId,
        },

        include: subscriptionInclude,
      });

    return formatSubscription(
      existingSubscription
    );
  }

  if (
    subscription.status !== "PENDING" ||
    payment.status !== "PENDING"
  ) {
    throw createError(
      "Subscription payment cannot be processed",
      409
    );
  }

  // ==========================================
  // FETCH ACTUAL RAZORPAY PAYMENT
  // ==========================================

  const razorpay = getRazorpay();

  let razorpayPayment;

  try {
    razorpayPayment =
      await razorpay.payments.fetch(
        razorpayPaymentId
      );
  } catch (error) {
    console.error(
      "Razorpay Verification Error:",
      error.message
    );

    throw createError(
      "Unable to verify payment. Please try again.",
      502
    );
  }

  // ==========================================
  // VERIFY PAYMENT ID AND ORDER
  // ==========================================

  if (
    razorpayPayment.id !== razorpayPaymentId ||
    razorpayPayment.order_id !==
      payment.razorpayOrderId
  ) {
    throw createError(
      "Payment order mismatch",
      400
    );
  }

  // ==========================================
  // VERIFY DISCOUNTED PAYMENT AMOUNT
  // ==========================================

  if (
    Number(razorpayPayment.amount) !==
    payment.amount
  ) {
    throw createError(
      "Payment amount mismatch",
      400
    );
  }

  // ==========================================
  // VERIFY CURRENCY
  // ==========================================

  if (
    razorpayPayment.currency !==
    payment.currency
  ) {
    throw createError(
      "Payment currency mismatch",
      400
    );
  }

  // ==========================================
  // VERIFY CAPTURED PAYMENT
  // ==========================================

  if (
    razorpayPayment.status !== "captured" ||
    razorpayPayment.captured !== true
  ) {
    throw createError(
      "Payment has not been captured yet",
      409
    );
  }

  if (
    Number(
      razorpayPayment.amount_refunded || 0
    ) > 0
  ) {
    throw createError(
      "Payment has already been refunded",
      409
    );
  }

  // ==========================================
  // ACTIVATE SUBSCRIPTION AND REDEEM COUPON
  // ==========================================

  try {
    const activatedSubscription =
      await runTransaction(async (tx) => {
        const now = new Date();

        // ====================================
        // EXPIRE OLD SUBSCRIPTIONS
        // ====================================

        await tx.subscription.updateMany({
          where: {
            userId,
            status: "ACTIVE",

            expiresAt: {
              lte: now,
            },
          },

          data: {
            status: "EXPIRED",
          },
        });

        // ====================================
        // RECHECK PAYMENT
        // ====================================

        const currentPayment =
          await tx.subscriptionPayment.findUnique({
            where: {
              id: payment.id,
            },
          });

        if (!currentPayment) {
          throw createError(
            "Payment not found",
            404
          );
        }

        if (
          currentPayment.status === "PAID" &&
          currentPayment.razorpayPaymentId ===
            razorpayPaymentId
        ) {
          return tx.subscription.findUnique({
            where: {
              id: subscriptionId,
            },

            include: subscriptionInclude,
          });
        }

        if (
          currentPayment.status !== "PENDING"
        ) {
          throw createError(
            "Payment cannot be processed",
            409
          );
        }

        if (
          currentPayment.razorpayOrderId !==
            payment.razorpayOrderId ||
          currentPayment.amount !== payment.amount ||
          currentPayment.currency !== payment.currency
        ) {
          throw createError(
            "Payment details have changed",
            409
          );
        }

        // ====================================
        // PREVENT PAYMENT ID REUSE
        // ====================================

        const duplicatePayment =
          await tx.subscriptionPayment.findFirst({
            where: {
              razorpayPaymentId,

              NOT: {
                id: payment.id,
              },
            },
          });

        if (duplicatePayment) {
          throw createError(
            "Payment has already been used",
            409
          );
        }

        // ====================================
        // PREVENT MULTIPLE ACTIVE PLANS
        // ====================================

        const existingActive =
          await tx.subscription.findFirst({
            where: {
              userId,
              status: "ACTIVE",

              expiresAt: {
                gt: now,
              },

              NOT: {
                id: subscriptionId,
              },
            },
          });

        if (existingActive) {
          throw createError(
            "Another subscription is already active. Contact support to resolve this payment.",
            409
          );
        }

        // ====================================
        // FETCH CURRENT SUBSCRIPTION
        // ====================================

        const currentSubscription =
          await tx.subscription.findFirst({
            where: {
              id: subscriptionId,
              userId,
              status: "PENDING",
            },
          });

        if (!currentSubscription) {
          throw createError(
            "Subscription is no longer pending",
            409
          );
        }

        checkPaymentSnapshot(
          currentSubscription,
          currentPayment
        );

        // ====================================
        // CALCULATE VALIDITY
        // ====================================

        const startsAt = now;

        const expiresAt = new Date(
          startsAt.getTime() +
            currentSubscription.validityDays *
              DAY_IN_MS
        );

        // ====================================
        // UPDATE PAYMENT STATUS
        // ====================================

        const paymentUpdate =
          await tx.subscriptionPayment.updateMany({
            where: {
              id: payment.id,
              status: "PENDING",
            },

            data: {
              razorpayPaymentId,
              razorpaySignature,

              status: "PAID",
              paidAt: now,
            },
          });

        if (paymentUpdate.count !== 1) {
          throw createError(
            "Payment was already processed",
            409
          );
        }

        // ====================================
        // REDEEM COUPON
        // ====================================

        // Coupon redemption and subscription
        // activation happen in the same transaction.
        //
        // Without coupon this helper returns null.
        // With coupon it changes RESERVED to REDEEMED.

        await redeemCouponUsage(
          subscriptionId,
          tx
        );

        // ====================================
        // ACTIVATE SUBSCRIPTION
        // ====================================

        const subscriptionUpdate =
          await tx.subscription.updateMany({
            where: {
              id: subscriptionId,
              userId,
              status: "PENDING",
            },

            data: {
              status: "ACTIVE",
              startsAt,
              expiresAt,
              usedBookings: 0,
            },
          });

        if (subscriptionUpdate.count !== 1) {
          throw createError(
            "Subscription activation failed",
            409
          );
        }

        return tx.subscription.findUnique({
          where: {
            id: subscriptionId,
          },

          include: subscriptionInclude,
        });
      });

    return formatSubscription(
      activatedSubscription
    );
  } catch (error) {
    if (error.code === "P2002") {
      throw createError(
        "Payment has already been processed",
        409
      );
    }

    throw error;
  }
};

// ============================================
// GET CUSTOMER ACTIVE SUBSCRIPTION
// ============================================

export const getMySubscription = async (
  userId
) => {
  await expireSubscriptions(userId);

  const subscription =
    await prisma.subscription.findFirst({
      where: {
        userId,
        status: "ACTIVE",

        expiresAt: {
          gt: new Date(),
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      include: subscriptionInclude,
    });

  return formatSubscription(subscription);
};

// ============================================
// GET CUSTOMER SUBSCRIPTION HISTORY
// ============================================

export const getMySubscriptionHistory = async (
  userId,
  query = {}
) => {
  await expireSubscriptions(userId);

  const {
    page = 1,
    limit = 10,
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const where = {
    userId,
  };

  if (status) {
    where.status = status;
  }

  const [subscriptions, total] =
    await prisma.$transaction([
      prisma.subscription.findMany({
        where,

        skip: (page - 1) * limit,
        take: limit,

        orderBy: [
          {
            [sortBy]: sortOrder,
          },
          {
            id: "asc",
          },
        ],

        include: subscriptionInclude,
      }),

      prisma.subscription.count({
        where,
      }),
    ]);

  return {
    subscriptions: subscriptions.map(
      formatSubscription
    ),

    pagination: {
      page,
      limit,
      total,

      totalPages: Math.ceil(total / limit),

      hasNextPage: page * limit < total,

      hasPreviousPage: page > 1,
    },
  };
};

// ============================================
// GET ALL SUBSCRIPTIONS — ADMIN
// ============================================

export const getAllSubscriptions = async (
  query = {}
) => {
  await expireSubscriptions();

  const {
    page = 1,
    limit = 10,
    search = "",
    status,
    userId,
    planId,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const where = {};

  if (status) {
    where.status = status;
  }

  if (userId) {
    where.userId = userId;
  }

  if (planId) {
    where.planId = planId;
  }

  if (search.trim()) {
    const keyword = search.trim();

    where.OR = [
      {
        planName: {
          contains: keyword,
        },
      },

      // Search subscriptions by coupon code
      {
        couponCode: {
          contains: keyword,
        },
      },

      {
        user: {
          is: {
            name: {
              contains: keyword,
            },
          },
        },
      },

      {
        user: {
          is: {
            email: {
              contains: keyword,
            },
          },
        },
      },

      {
        user: {
          is: {
            phone: {
              contains: keyword,
            },
          },
        },
      },

      {
        user: {
          is: {
            mobileNumber: {
              contains: keyword,
            },
          },
        },
      },
    ];
  }

  const [subscriptions, total] =
    await prisma.$transaction([
      prisma.subscription.findMany({
        where,

        skip: (page - 1) * limit,
        take: limit,

        orderBy: [
          {
            [sortBy]: sortOrder,
          },
          {
            id: "asc",
          },
        ],

        include: {
          ...subscriptionInclude,

          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              mobileNumber: true,
              profilePhoto: true,
              status: true,
            },
          },
        },
      }),

      prisma.subscription.count({
        where,
      }),
    ]);

  return {
    subscriptions: subscriptions.map(
      formatSubscription
    ),

    pagination: {
      page,
      limit,
      total,

      totalPages: Math.ceil(total / limit),

      hasNextPage: page * limit < total,

      hasPreviousPage: page > 1,
    },
  };
};

// ============================================
// GET SUBSCRIPTION BY ID — ADMIN
// ============================================

export const getAdminSubscriptionById = async (
  subscriptionId
) => {
  await expireSubscriptions();

  const subscription =
    await prisma.subscription.findUnique({
      where: {
        id: subscriptionId,
      },

      include: {
        ...subscriptionInclude,

        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            mobileNumber: true,
            profilePhoto: true,
            status: true,
          },
        },
      },
    });

  if (!subscription) {
    throw createError(
      "Subscription not found",
      404
    );
  }

  return formatSubscription(subscription);
};

// ============================================
// CANCEL SUBSCRIPTION — ADMIN
// ============================================

export const cancelSubscription = async (
  subscriptionId
) => {
  await expireSubscriptions();

  const subscription =
    await prisma.subscription.findUnique({
      where: {
        id: subscriptionId,
      },
    });

  if (!subscription) {
    throw createError(
      "Subscription not found",
      404
    );
  }

  if (subscription.status === "CANCELLED") {
    throw createError(
      "Subscription is already cancelled",
      409
    );
  }

  // Pending payment requires reconciliation.
  // Do not release reserved coupons while an
  // existing Razorpay order may still be paid.

  if (subscription.status === "PENDING") {
    throw createError(
      "Resolve the pending payment before cancellation",
      409
    );
  }

  if (subscription.status !== "ACTIVE") {
    throw createError(
      "Only active subscriptions can be cancelled",
      400
    );
  }

  const result =
    await prisma.subscription.updateMany({
      where: {
        id: subscriptionId,
        status: "ACTIVE",

        expiresAt: {
          gt: new Date(),
        },
      },

      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
      },
    });

  if (result.count !== 1) {
    throw createError(
      "Subscription status has changed",
      409
    );
  }

  // Redeemed coupon remains redeemed.
  // Cancelling an active subscription does not
  // automatically refund payment or restore coupon usage.

  const updatedSubscription =
    await prisma.subscription.findUnique({
      where: {
        id: subscriptionId,
      },

      include: subscriptionInclude,
    });

  return formatSubscription(
    updatedSubscription
  );
};

// ============================================
// CHECK SUBSCRIPTION BOOKING PERMISSION
// ============================================

export const checkSubscriptionBookingPermission =
  async (userId) => {
    const setting = await prisma.subscriptionSetting.findUnique({
      where: { id: "default" },
    });

    if (!setting?.required) {
      return {
        allowed: true,
        reason: null,
        subscription: null,
      };
    }

    const subscription =
      await getMySubscription(userId);

    if (!subscription) {
      return {
        allowed: false,

        reason: "Active subscription required",

        subscription: null,
      };
    }

    if (
      !subscription.isUnlimited &&
      subscription.remainingBookings <= 0
    ) {
      return {
        allowed: false,

        reason: "Booking limit reached",

        subscription,
      };
    }

    return {
      allowed: true,

      reason: null,

      subscription,
    };
  };

// ============================================
// INCREMENT BOOKING USAGE
// ============================================

// Call this inside the same database transaction
// that creates the booking.

export const consumeBookingUsage = async (
  userId,
  tx
) => {
  if (!tx || tx === prisma) {
    throw createError(
      "Booking transaction is required",
      500
    );
  }

  const setting = await tx.subscriptionSetting.findUnique({
    where: { id: "default" },
  });

  if (!setting?.required) {
    return null;
  }

  const now = new Date();

  const subscription =
    await tx.subscription.findFirst({
      where: {
        userId,
        status: "ACTIVE",

        expiresAt: {
          gt: now,
        },
      },
    });

  if (!subscription) {
    throw createError(
      "Active subscription required",
      403
    );
  }

  if (
    subscription.bookingLimit !== null &&
    subscription.usedBookings >=
      subscription.bookingLimit
  ) {
    throw createError(
      "Your subscription booking limit has been reached",
      403
    );
  }

  const where = {
    id: subscription.id,

    userId,

    status: "ACTIVE",

    expiresAt: {
      gt: new Date(),
    },
  };

  if (subscription.bookingLimit !== null) {
    where.usedBookings = {
      lt: subscription.bookingLimit,
    };
  }

  const result =
    await tx.subscription.updateMany({
      where,

      data: {
        usedBookings: {
          increment: 1,
        },
      },
    });

  if (result.count !== 1) {
    throw createError(
      "Subscription expired or booking limit reached",
      409
    );
  }

  const updatedSubscription =
    await tx.subscription.findUnique({
      where: {
        id: subscription.id,
      },
    });

  return formatSubscription(
    updatedSubscription
  );
};
