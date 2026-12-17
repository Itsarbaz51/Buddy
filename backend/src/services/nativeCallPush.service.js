import { randomUUID, sign as cryptoSign } from "node:crypto";
import { connect as connectHttp2 } from "node:http2";

const base64url = (value) => Buffer.from(value).toString("base64url");

let fcmAccessToken = null;
let fcmAccessTokenExpiresAt = 0;

const getServiceAccount = () => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON");
  }
};

const getFcmAccessToken = async (serviceAccount) => {
  if (fcmAccessToken && fcmAccessTokenExpiresAt > Date.now() + 60_000) {
    return fcmAccessToken;
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: issuedAt,
    exp: issuedAt + 3600,
  }))}`;
  const signature = cryptoSign("RSA-SHA256", Buffer.from(unsigned), serviceAccount.private_key).toString("base64url");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) {
    throw new Error(body.error_description || body.error || `Google auth failed (${response.status})`);
  }
  fcmAccessToken = body.access_token;
  fcmAccessTokenExpiresAt = Date.now() + (body.expires_in || 3600) * 1000;
  return fcmAccessToken;
};

const sendFcm = async (token, data, ttlSeconds = 45, notification = null) => {
  const serviceAccount = getServiceAccount();
  if (!serviceAccount?.project_id || !serviceAccount?.client_email || !serviceAccount?.private_key) {
    throw new Error("Firebase service account is not configured");
  }
  const accessToken = await getFcmAccessToken(serviceAccount);
  const response = await fetch(`https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        data,
        ...(notification ? { notification: { title: notification.title, body: notification.body } } : {}),
        android: {
          priority: "HIGH",
          ttl: `${ttlSeconds}s`,
          ...(notification ? { notification: {
            channel_id: "calls",
            sound: "default",
            ...(Number.isInteger(notification.count) ? { notification_count: notification.count } : {}),
          } } : {}),
        },
      },
    }),
    signal: AbortSignal.timeout(8000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message || `FCM send failed (${response.status})`);
  return body;
};

const createApnsProviderToken = () => {
  const keyId = process.env.APNS_VOIP_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID;
  const privateKey = process.env.APNS_VOIP_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!keyId || !teamId || !privateKey) return null;
  const issuedAt = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url(JSON.stringify({ alg: "ES256", kid: keyId }))}.${base64url(JSON.stringify({ iss: teamId, iat: issuedAt }))}`;
  const signature = cryptoSign("sha256", Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url");
  return `${unsigned}.${signature}`;
};

const sendApnsVoip = (deviceToken, payload, expiresAt) => new Promise((resolve, reject) => {
  const providerToken = createApnsProviderToken();
  const bundleId = process.env.IOS_BUNDLE_ID;
  if (!providerToken || !bundleId) {
    reject(new Error("APNs VoIP credentials are not configured"));
    return;
  }
  const host = process.env.APNS_VOIP_HOST === "sandbox"
    ? "https://api.sandbox.push.apple.com"
    : "https://api.push.apple.com";
  const client = connectHttp2(host);
  let responseBody = "";
  const request = client.request({
    ":method": "POST",
    ":path": `/3/device/${deviceToken}`,
    authorization: `bearer ${providerToken}`,
    "apns-topic": `${bundleId}.voip`,
    "apns-push-type": "voip",
    "apns-priority": "10",
    "apns-expiration": String(Math.floor(expiresAt / 1000)),
    "content-type": "application/json",
  });
  request.setEncoding("utf8");
  request.on("response", (headers) => {
    request.on("data", (chunk) => { responseBody += chunk; });
    request.on("end", () => {
      client.close();
      const status = Number(headers[":status"] || 0);
      if (status >= 200 && status < 300) resolve(true);
      else reject(new Error(`APNs VoIP send failed (${status}): ${responseBody}`));
    });
  });
  request.on("error", (error) => { client.close(); reject(error); });
  request.end(JSON.stringify(payload));
});

const reportResults = async (tokens, sender, label) => {
  const results = await Promise.allSettled(tokens.map((row) => sender(row.token)));
  let sent = 0;
  results.forEach((result) => {
    if (result.status === "fulfilled") sent += 1;
    else console.error(`${label} Error:`, result.reason?.message || result.reason);
  });
  return { total: tokens.length, sent, failed: tokens.length - sent };
};

export const sendNativeIncomingCall = async (tokens, call) => {
  const expiresAt = new Date(call.ringingAt).getTime() + 45_000;
  const incomingCall = {
    eventId: randomUUID(),
    serverCallId: call.id,
    hasVideo: call.type === "VIDEO",
    startedAt: new Date(call.ringingAt).toISOString(),
    caller: {
      id: call.callerId,
      displayName: call.caller?.name || "Buddy User",
      avatarUrl: call.caller?.profilePhoto || undefined,
    },
  };
  const fcmTokens = tokens.filter((row) => row.tokenType === "FCM");
  const apnsTokens = tokens.filter((row) => row.tokenType === "APNS_VOIP");
  const [fcm, apns] = await Promise.all([
    reportResults(fcmTokens, (token) => sendFcm(token, {
      messageType: "incomingCall",
      incomingCall: JSON.stringify(incomingCall),
    }, Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000))), "FCM Call Push"),
    reportResults(apnsTokens, (token) => sendApnsVoip(token, { incomingCall }, expiresAt), "APNs VoIP Push"),
  ]);
  return {
    total: fcm.total + apns.total,
    sent: fcm.sent + apns.sent,
    failed: fcm.failed + apns.failed,
  };
};

export const sendNativeCallEnded = async (tokens, call, reason = "remoteEnded") => {
  const fcmTokens = tokens.filter((row) => row.tokenType === "FCM");
  if (!fcmTokens.length) return { total: 0, sent: 0, failed: 0 };
  const data = {
    messageType: "callEnded",
    callEnded: JSON.stringify({ eventId: randomUUID(), serverCallId: call.id, reason }),
  };
  return reportResults(fcmTokens, (token) => sendFcm(token, data, 60), "FCM Call End Push");
};

export const sendNativeMissedCallNotification = async (tokens, call, unreadCount = 1) => {
  const fcmTokens = tokens.filter((row) => row.tokenType === "FCM");
  if (!fcmTokens.length) return { total: 0, sent: 0, failed: 0 };
  const callerName = call.caller?.name || "Buddy User";
  const data = {
    messageType: "MISSED_CALL",
    callId: call.id,
    callerId: call.callerId,
    callerName,
    unreadCount: String(unreadCount),
  };
  return reportResults(fcmTokens, (token) => sendFcm(
    token,
    data,
    86_400,
    {
      title: "Missed call",
      body: `${callerName} tried to call you. Open Connect to call back.`,
      count: unreadCount,
    },
  ), "FCM Missed Call Push");
};
