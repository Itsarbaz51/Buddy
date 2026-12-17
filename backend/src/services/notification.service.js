import { prisma } from "../config/db.js";
import webPush from "../config/webPush.js";
import {
    sendNativeCallEnded,
    sendNativeIncomingCall,
    sendNativeMissedCallNotification,
} from "./nativeCallPush.service.js";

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

export const registerExpoPushToken = async (userId, token, tokenType = "EXPO") => {
    return prisma.expoPushToken.upsert({
        where: { token },
        update: { userId, tokenType, isActive: true },
        create: { userId, token, tokenType, isActive: true },
        select: { id: true, isActive: true, createdAt: true },
    });
};

export const unregisterExpoPushToken = async (userId, token, tokenType) => {
    return prisma.expoPushToken.updateMany({
        where: { userId, token, ...(tokenType ? { tokenType } : {}) },
        data: { isActive: false },
    });
};

export const registerNativeCallPushToken = async (userId, token, tokenType) =>
    registerExpoPushToken(userId, token, tokenType);

export const unregisterNativeCallPushToken = async (userId, token, tokenType) =>
    unregisterExpoPushToken(userId, token, tokenType);

const sendExpoPushToUser = async (userId, message) => {
    const tokens = await prisma.expoPushToken.findMany({
        where: { userId, isActive: true, tokenType: "EXPO", user: { status: "ACTIVE" } },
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

    const nativeCallTokens = await prisma.expoPushToken.findMany({
        where: {
            userId: call.receiverId,
            isActive: true,
            tokenType: { in: ["APNS_VOIP", "FCM"] },
            user: { status: "ACTIVE" },
        },
        select: { token: true, tokenType: true },
    });
    const nativePushResult = await sendNativeIncomingCall(nativeCallTokens, call);
    const expoPushPromise = nativePushResult.sent > 0
        ? Promise.resolve({ total: 0, sent: 0, failed: 0 })
        : sendExpoPushToUser(call.receiverId, {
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
        });
    const [webPushResult, expoPushResult] = await Promise.allSettled([
        sendNotificationToUser(
            call.receiverId,
            payload,
            { TTL: remainingSeconds, urgency: "high" }
        ),
        expoPushPromise,
    ]);

    const webResult = webPushResult.status === "fulfilled" ? webPushResult.value : { total: 0, sent: 0, failed: 0 };
    const expoResult = expoPushResult.status === "fulfilled" ? expoPushResult.value : { total: 0, sent: 0, failed: 0 };
    return {
        total: nativePushResult.total + webResult.total + expoResult.total,
        sent: nativePushResult.sent + webResult.sent + expoResult.sent,
        failed: nativePushResult.failed + webResult.failed + expoResult.failed,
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
        const receiver = await prisma.user.findUnique({
            where: { id: call.receiverId },
            select: { missedCallsViewedAt: true },
        });
        const unreadCount = receiver
            ? await prisma.call.count({
                where: {
                    receiverId: call.receiverId,
                    status: "MISSED",
                    endedAt: { gt: receiver.missedCallsViewedAt },
                },
            })
            : 1;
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
        const nativeCallTokens = await prisma.expoPushToken.findMany({
            where: {
                userId: call.receiverId,
                isActive: true,
                tokenType: "FCM",
                user: { status: "ACTIVE" },
            },
            select: { token: true, tokenType: true },
        });
        const [webPushResult, expoPushResult, nativeCallEndResult, nativeMissedResult] = await Promise.allSettled([
            sendNotificationToUser(call.receiverId, payload, { TTL: 86400, urgency: "high" }),
            sendExpoPushToUser(call.receiverId, {
                title: "Missed call",
                body: `${callerName} tried to call you. Tap Connect to call back.`,
                channelId: "calls",
                priority: "high",
                ttl: 86400,
                badge: unreadCount,
                data: {
                    type: "MISSED_CALL",
                    callId: call.id,
                    callerId: call.callerId,
                    callerName,
                    callType: call.type,
                    url: payload.url,
                },
            }),
            sendNativeCallEnded(nativeCallTokens, call, "unanswered"),
            sendNativeMissedCallNotification(nativeCallTokens, call, unreadCount),
        ]);
        const webResult = webPushResult.status === "fulfilled" ? webPushResult.value : { total: 0, sent: 0, failed: 0 };
        const expoResult = expoPushResult.status === "fulfilled" ? expoPushResult.value : { total: 0, sent: 0, failed: 0 };
        const nativeEndResult = nativeCallEndResult.status === "fulfilled" ? nativeCallEndResult.value : { total: 0, sent: 0, failed: 0 };
        const nativeMissed = nativeMissedResult.status === "fulfilled" ? nativeMissedResult.value : { total: 0, sent: 0, failed: 0 };
        return {
            total: webResult.total + expoResult.total + nativeEndResult.total + nativeMissed.total,
            sent: webResult.sent + expoResult.sent + nativeEndResult.sent + nativeMissed.sent,
            failed: webResult.failed + expoResult.failed + nativeEndResult.failed + nativeMissed.failed,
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

    const nativeTerminalStatuses = ["REJECTED", "CANCELLED", "COMPLETED", "FAILED", "BUSY"];
    const nativeCallEndPromise = nativeTerminalStatuses.includes(call.status)
        ? prisma.expoPushToken.findMany({
            where: {
                userId: call.receiverId,
                isActive: true,
                tokenType: "FCM",
                user: { status: "ACTIVE" },
            },
            select: { token: true, tokenType: true },
        }).then((tokens) => sendNativeCallEnded(tokens, call,
            call.status === "REJECTED" ? "declinedElsewhere" : "remoteEnded"))
        : Promise.resolve({ total: 0, sent: 0, failed: 0 });

    return Promise.allSettled([
        nativeCallEndPromise,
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
