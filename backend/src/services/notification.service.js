import { prisma } from "../config/db.js";
import webPush from "../config/webPush.js";

// ============================================
// GET VAPID PUBLIC KEY
// ============================================

export const getVapidPublicKey = () => {
    return process.env.VAPID_PUBLIC_KEY;
};

// ============================================
// SAVE PUSH SUBSCRIPTION
// ============================================

export const subscribeNotification = async (
    userId,
    data,
    userAgent = null
) => {
    return prisma.pushSubscription.upsert({
        where: {
            endpoint: data.endpoint,
        },

        update: {
            userId,
            p256dh: data.keys.p256dh,
            auth: data.keys.auth,
            userAgent,
            isActive: true,
        },

        create: {
            userId,
            endpoint: data.endpoint,
            p256dh: data.keys.p256dh,
            auth: data.keys.auth,
            userAgent,
            isActive: true,
        },

        select: {
            id: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
        },
    });
};

// ============================================
// UNSUBSCRIBE NOTIFICATION
// ============================================

export const unsubscribeNotification = async (
    userId,
    endpoint
) => {
    return prisma.pushSubscription.updateMany({
        where: {
            userId,
            endpoint,
        },

        data: {
            isActive: false,
        },
    });
};

export const registerExpoPushToken = async (userId, token) => {
    return prisma.expoPushToken.upsert({
        where: { token },
        update: { userId, isActive: true },
        create: { userId, token, isActive: true },
        select: { id: true, isActive: true, createdAt: true },
    });
};

export const unregisterExpoPushToken = async (userId, token) => {
    return prisma.expoPushToken.updateMany({
        where: { userId, token },
        data: { isActive: false },
    });
};

const sendExpoPushToUser = async (userId, message) => {
    const tokens = await prisma.expoPushToken.findMany({
        where: { userId, isActive: true, user: { status: "ACTIVE" } },
        select: { id: true, token: true },
    });
    if (!tokens.length) return { total: 0, sent: 0, failed: 0 };

    const results = await Promise.allSettled(tokens.map(async ({ id, token }) => {
        const response = await fetch("https://exp.host/--/api/v2/push/send", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ to: token, ...message }),
            signal: AbortSignal.timeout(8000),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || body?.data?.status === "error") {
            if (body?.data?.details?.error === "DeviceNotRegistered") {
                await prisma.expoPushToken.updateMany({ where: { id, token }, data: { isActive: false } });
            }
            throw new Error(body?.errors?.[0]?.message || body?.data?.message || `Expo push returned ${response.status}`);
        }
        return true;
    }));

    const sent = results.filter((result) => result.status === "fulfilled").length;
    results.forEach((result) => {
        if (result.status === "rejected") console.error("Expo Push Error:", result.reason?.message || result.reason);
    });
    return { total: tokens.length, sent, failed: tokens.length - sent };
};

// ============================================
// GET USER NOTIFICATION STATUS
// ============================================

export const getNotificationStatus = async (userId) => {
    const [webCount, expoCount] = await Promise.all([
        prisma.pushSubscription.count({ where: { userId, isActive: true } }),
        prisma.expoPushToken.count({ where: { userId, isActive: true } }),
    ]);

    return {
        enabled: webCount + expoCount > 0,
        activeDevices: webCount + expoCount,
    };
};

// ============================================
// SEND NOTIFICATION TO USER
// ============================================

export const sendNotificationToUser = async (
    userId,
    payload,
    options = {}
) => {
    const subscriptions =
        await prisma.pushSubscription.findMany({
            where: {
                userId,
                isActive: true,

                user: {
                    status: "ACTIVE",
                },
            },
        });

    if (!subscriptions.length) {
        return {
            total: 0,
            sent: 0,
            failed: 0,
        };
    }

    const results = await Promise.allSettled(
        subscriptions.map(async (subscription) => {
            try {
                await webPush.sendNotification(
                    {
                        endpoint: subscription.endpoint,

                        keys: {
                            p256dh: subscription.p256dh,
                            auth: subscription.auth,
                        },
                    },

                    JSON.stringify(payload),

                    {
                        TTL: 30,
                        urgency: "high",
                        timeout: 10000,
                        ...options,
                    }
                );

                await prisma.pushSubscription.updateMany({
                    where: {
                        id: subscription.id,
                        userId,
                        p256dh: subscription.p256dh,
                        auth: subscription.auth,
                    },

                    data: {
                        lastUsedAt: new Date(),
                    },
                });

                return true;
            } catch (error) {
                // Expired or deleted push subscription
                if ([404, 410].includes(error.statusCode)) {
                    await prisma.pushSubscription.updateMany({
                        where: {
                            id: subscription.id,
                            userId,
                            p256dh: subscription.p256dh,
                            auth: subscription.auth,
                        },

                        data: {
                            isActive: false,
                        },
                    });
                }

                console.error(
                    "Push Notification Error:",
                    error.statusCode || error.message
                );

                throw error;
            }
        })
    );

    const sent = results.filter(
        (result) => result.status === "fulfilled"
    ).length;

    return {
        total: subscriptions.length,
        sent,
        failed: subscriptions.length - sent,
    };
};

// ============================================
// SEND INCOMING CALL NOTIFICATION
// ============================================

export const sendIncomingCallNotification = async (
    call
) => {
    const callerName =
        call.caller?.name || "Buddy User";

    const callType =
        call.type === "VIDEO" ? "video" : "audio";

    const expiresAt =
        new Date(call.ringingAt).getTime() + 45000;

    const remainingSeconds = Math.floor(
        (expiresAt - Date.now()) / 1000
    );

    if (remainingSeconds <= 0) {
        return {
            total: 0,
            sent: 0,
            failed: 0,
        };
    }

    const payload = {
            type: "INCOMING_CALL",

            title: `Incoming ${callType} call`,

            body: `${callerName} is calling you...`,

            callId: call.id,

            callType: call.type,

            callerId: call.callerId,

            callerName,

            callerPhoto:
                call.caller?.profilePhoto || null,

            tag: `call-${call.id}`,

            expiresAt,

            url: `/buddy/connect?callId=${encodeURIComponent(
                call.id
            )}`,
    };

    const [webPushResult, expoPushResult] = await Promise.allSettled([
        sendNotificationToUser(
            call.receiverId,
            payload,
            { TTL: remainingSeconds, urgency: "high" }
        ),
        sendExpoPushToUser(call.receiverId, {
            title: `Incoming ${callType} call`,
            body: `${callerName} is calling you...`,
            sound: "call-ringtone.wav",
            channelId: "calls",
            priority: "max",
            ttl: remainingSeconds,
            data: {
                type: "INCOMING_CALL",
                callId: call.id,
                callType: call.type,
                callerId: call.callerId,
                callerName,
                callerPhoto: call.caller?.profilePhoto || null,
                expiresAt,
            },
        }),
    ]);

    const webResult = webPushResult.status === "fulfilled" ? webPushResult.value : { total: 0, sent: 0, failed: 0 };
    const expoResult = expoPushResult.status === "fulfilled" ? expoPushResult.value : { total: 0, sent: 0, failed: 0 };
    return {
        total: webResult.total + expoResult.total,
        sent: webResult.sent + expoResult.sent,
        failed: webResult.failed + expoResult.failed,
    };
};

// ============================================
// SEND CALL ENDED NOTIFICATION
// ============================================

export const sendCallEndedNotification = async (
    call
) => {
    if (!call?.id || call.status === "RINGING") {
        return;
    }

    if (call.status === "MISSED") {
        const callerName = call.caller?.name || "Buddy User";
        const payload = {
            type: "MISSED_CALL",
            title: "Missed call",
            body: `${callerName} tried to call you. Tap Connect to call back.`,
            callId: call.id,
            callerId: call.callerId,
            callerName,
            callType: call.type,
            tag: `call-${call.id}`,
            url: `/buddy/connect?callId=${encodeURIComponent(call.id)}`,
        };
        const [webPushResult, expoPushResult] = await Promise.allSettled([
            sendNotificationToUser(call.receiverId, payload, { TTL: 86400, urgency: "high" }),
            sendExpoPushToUser(call.receiverId, {
                title: "Missed call",
                body: `${callerName} tried to call you. Tap Connect to call back.`,
                channelId: "calls",
                priority: "high",
                ttl: 86400,
                data: {
                    type: "MISSED_CALL",
                    callId: call.id,
                    callerId: call.callerId,
                    callerName,
                    callType: call.type,
                    url: payload.url,
                },
            }),
        ]);
        const webResult = webPushResult.status === "fulfilled" ? webPushResult.value : { total: 0, sent: 0, failed: 0 };
        const expoResult = expoPushResult.status === "fulfilled" ? expoPushResult.value : { total: 0, sent: 0, failed: 0 };
        return {
            total: webResult.total + expoResult.total,
            sent: webResult.sent + expoResult.sent,
            failed: webResult.failed + expoResult.failed,
        };
    }

    const payload = {
        type: "CALL_ENDED",

        callId: call.id,

        status: call.status,

        tag: `call-${call.id}`,

        timestamp: Date.now(),
    };

    const options = {
        TTL: 60,
        urgency: "high",
    };

    return Promise.allSettled([
        sendNotificationToUser(
            call.callerId,
            payload,
            options
        ),

        sendNotificationToUser(
            call.receiverId,
            payload,
            options
        ),
    ]);
};
