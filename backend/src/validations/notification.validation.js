import { z } from "zod";

const endpointSchema = z
  .string()
  .url()
  .max(768)
  .refine((value) => {
    try {
      const url = new URL(value);

      const allowedHosts = [
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
        "web.push.apple.com",
        "notify.windows.com",
      ];

      return (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        (!url.port || url.port === "443") &&
        allowedHosts.some(
          (host) =>
            url.hostname === host ||
            url.hostname.endsWith(`.${host}`)
        )
      );
    } catch {
      return false;
    }
  }, "Invalid push service endpoint");

export const subscribeNotificationSchema = z.object({
  endpoint: endpointSchema,

  keys: z.object({
    p256dh: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/)
      .min(80)
      .max(100),

    auth: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/)
      .min(20)
      .max(30),
  }),
});

export const unsubscribeNotificationSchema = z.object({
  endpoint: endpointSchema,
});

export const expoPushTokenSchema = z.object({
  token: z.string().trim().regex(/^(Exponent|Expo)PushToken\[[^\]]+\]$/).max(255),
});

export const nativeCallPushTokenSchema = z.object({
  token: z.string().trim().min(32).max(4096),
  tokenType: z.enum(["APNS_VOIP", "FCM"]),
});
