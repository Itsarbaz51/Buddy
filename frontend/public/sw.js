// ============================================
// BUDDY SERVICE WORKER
// ============================================

const APP_NAME = "Buddy";

const CALL_PAGE = "/buddy/connect";

const APP_ICON = "/favicon_io/android-chrome-192x192.png";

const APP_BADGE = "/favicon_io/favicon-32x32.png";

// ============================================
// INSTALL SERVICE WORKER
// ============================================

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

// ============================================
// ACTIVATE SERVICE WORKER
// ============================================

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// ============================================
// GET WEBSITE CLIENTS
// ============================================

const getWindowClients = async () => {
  return self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
};

// ============================================
// SEND MESSAGE TO FRONTEND
// ============================================

const sendMessageToClients = async (message) => {
  const clients = await getWindowClients();

  clients.forEach((client) => {
    client.postMessage(message);
  });
};

// ============================================
// CLOSE CALL NOTIFICATION
// ============================================

const closeCallNotification = async (callId) => {
  if (!callId) return;

  const notifications =
    await self.registration.getNotifications({
      tag: `call-${callId}`,
    });

  notifications.forEach((notification) => {
    notification.close();
  });
};

// ============================================
// INCOMING CALL NOTIFICATION
// ============================================

const showIncomingCall = async (payload) => {
  const callId = payload.callId;

  if (!callId) return;

  const expiresAt = Number(payload.expiresAt);

  // Ignore expired calls

  if (
    Number.isFinite(expiresAt) &&
    expiresAt > 0 &&
    Date.now() >= expiresAt
  ) {
    return;
  }

  const callType =
    payload.callType === "VIDEO"
      ? "Video"
      : "Audio";

  const callerName =
    payload.callerName || "Buddy User";

  // Inform currently open website pages

  await sendMessageToClients({
    type: "INCOMING_CALL",

    callId,

    callType: payload.callType,

    expiresAt,
  });

  // Display system notification

  await self.registration.showNotification(
    `Incoming ${callType} Call`,
    {
      body: `${callerName} is calling you...`,

      icon: APP_ICON,

      badge: APP_BADGE,

      tag: `call-${callId}`,

      renotify: true,

      requireInteraction: true,

      silent: false,

      vibrate: [
        500,
        300,
        500,
        300,
        500,
      ],

      timestamp: Date.now(),

      data: {
        type: "INCOMING_CALL",

        callId,

        callType: payload.callType,

        callerId: payload.callerId,

        expiresAt,

        url: `${CALL_PAGE}?callId=${encodeURIComponent(
          callId
        )}`,
      },

      actions: [
        {
          action: "open-call",

          title: "View Call",
        },
        {
          action: "dismiss",

          title: "Dismiss",
        },
      ],
    }
  );
};

// ============================================
// CALL ENDED NOTIFICATION HANDLER
// ============================================

const handleCallEnded = async (payload) => {
  if (!payload.callId) return;

  await closeCallNotification(
    payload.callId
  );

  await sendMessageToClients({
    type: "CALL_ENDED",

    callId: payload.callId,

    status: payload.status,
  });
};

// ============================================
// RECEIVE PUSH NOTIFICATIONS
// ============================================

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      if (!event.data) return;

      let payload;

      try {
        payload = event.data.json();
      } catch (error) {
        console.error(
          "Invalid push notification:",
          error
        );

        return;
      }

      if (!payload) return;

      // Incoming audio / video call

      if (
        payload.type === "INCOMING_CALL"
      ) {
        await showIncomingCall(payload);

        return;
      }

      // Call ended or cancelled

      if (
        payload.type === "CALL_ENDED"
      ) {
        await handleCallEnded(payload);

        return;
      }

      // General notification

      await self.registration.showNotification(
        payload.title || APP_NAME,
        {
          body:
            payload.body ||
            "You have a new notification",

          icon: APP_ICON,

          badge: APP_BADGE,

          data: {
            type: "GENERAL",

            url: "/buddy",
          },
        }
      );
    })()
  );
});

// ============================================
// OPEN WEBSITE OR EXISTING TAB
// ============================================

const openWebsite = async (
  path,
  message = null
) => {
  const targetUrl = new URL(
    path,
    self.location.origin
  );

  // Prevent external URL navigation

  if (
    targetUrl.origin !==
    self.location.origin
  ) {
    return;
  }

  const clients = await getWindowClients();

  const sameOriginClients = clients.filter(
    (client) => {
      return (
        new URL(client.url).origin ===
        self.location.origin
      );
    }
  );

  // Prefer an existing Buddy tab

  const existingClient =
    sameOriginClients.find((client) =>
      new URL(client.url).pathname.startsWith(
        "/buddy"
      )
    ) || sameOriginClients[0];

  if (existingClient) {
    try {
      // Focus existing tab

      await existingClient.focus();

      // Incoming call recovery is handled
      // by the global CallProvider

      if (message) {
        existingClient.postMessage(message);

        return;
      }

      await existingClient.navigate(
        targetUrl.href
      );

      return;
    } catch (error) {
      console.error(
        "Unable to focus existing tab:",
        error
      );
    }
  }

  // Open website if no tab exists

  if (self.clients.openWindow) {
    await self.clients.openWindow(
      targetUrl.href
    );
  }
};

// ============================================
// NOTIFICATION CLICK
// ============================================

self.addEventListener(
  "notificationclick",
  (event) => {
    const notification =
      event.notification;

    const data =
      notification.data || {};

    const action = event.action;

    notification.close();

    event.waitUntil(
      (async () => {
        // Dismiss notification only

        if (action === "dismiss") {
          return;
        }

        // Incoming call notification

        if (
          data.type === "INCOMING_CALL"
        ) {
          const expiresAt = Number(
            data.expiresAt
          );

          const expired =
            Number.isFinite(expiresAt) &&
            expiresAt > 0 &&
            Date.now() >= expiresAt;

          // Open call history / connections
          // if incoming call has expired

          if (expired) {
            await openWebsite(CALL_PAGE);

            return;
          }

          await openWebsite(
            `${CALL_PAGE}?callId=${encodeURIComponent(
              data.callId
            )}`,
            {
              type: "OPEN_CALL",

              callId: data.callId,

              callType: data.callType,
            }
          );

          return;
        }

        // General notification

        await openWebsite("/buddy");
      })()
    );
  }
);

// ============================================
// NOTIFICATION CLOSED
// ============================================

self.addEventListener(
  "notificationclose",
  (event) => {
    const data =
      event.notification.data || {};

    if (
      data.type === "INCOMING_CALL"
    ) {
      console.log(
        "Call notification dismissed:",
        data.callId
      );
    }
  }
);

// ============================================
// MESSAGES FROM FRONTEND
// ============================================

self.addEventListener(
  "message",
  (event) => {
    const message = event.data;

    if (!message) return;

    // Close specific call notification

    if (
      message.type ===
      "CLOSE_CALL_NOTIFICATION"
    ) {
      event.waitUntil(
        closeCallNotification(
          message.callId
        )
      );
    }

    // Close all call notifications
    // Useful during logout

    if (
      message.type ===
      "CLEAR_CALL_NOTIFICATIONS"
    ) {
      event.waitUntil(
        (async () => {
          const notifications =
            await self.registration.getNotifications();

          notifications.forEach(
            (notification) => {
              if (
                notification.tag?.startsWith(
                  "call-"
                )
              ) {
                notification.close();
              }
            }
          );
        })()
      );
    }

    // Activate updated service worker

    if (
      message.type === "SKIP_WAITING"
    ) {
      event.waitUntil(
        self.skipWaiting()
      );
    }
  }
);