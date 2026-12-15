import "dotenv/config";

import http from "http";
import { Server } from "socket.io";

import app from "./app.js";
import { prisma } from "./config/db.js";

import { socketAuthMiddleware } from "./middleware/socketAuth.middleware.js";

import { registerCallSocket, startCallMonitor } from "./sockets/call.socket.js";

import { completeExpiredMeetups } from "./services/booking.service.js";

import { expireSubscriptions } from "./services/subscription.service.js";

// ============================================
// SERVER CONFIGURATION
// ============================================

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// ============================================
// ALLOWED ORIGINS
// ============================================

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000" || "https://buddy.axentralabs.in")
  .split(",")
  .map((origin) => origin.trim());

// ============================================
// SOCKET.IO CONFIGURATION
// ============================================

const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
  },

  allowRequest: (req, callback) => {
    callback(null, true);
  },

  maxHttpBufferSize: 256 * 1024,
});

// ============================================
// ATTACH SOCKET.IO TO EXPRESS
// ============================================

app.set("io", io);

// ============================================
// SOCKET AUTHENTICATION
// ============================================

io.use(socketAuthMiddleware);

// ============================================
// SOCKET CONNECTION
// ============================================

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  console.log(`Authenticated user: ${socket.data.user.id}`);

  // Register existing calling events

  registerCallSocket(io, socket);

  socket.on("disconnecting", () => {
    const room = io.sockets.adapter.rooms.get(`user:${socket.data.user.id}`);
    const isLastConnection = room?.size === 1 && room.has(socket.id);
    if (!isLastConnection) return;

    void prisma.user.update({
      where: { id: socket.data.user.id },
      data: { lastSeenAt: new Date() },
      select: { id: true },
    }).catch((error) => {
      console.error("Could not save last-seen time:", error.message);
    });
  });

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// ============================================
// START CALL MONITOR
// ============================================

const stopCallMonitor = startCallMonitor(io);

// ============================================
// AUTOMATIC MEETUP COMPLETION MONITOR
// ============================================

let meetupMonitorRunning = false;

const runMeetupMonitor = async () => {
  // Prevent overlapping database requests

  if (meetupMonitorRunning) {
    return;
  }

  meetupMonitorRunning = true;

  try {
    const result = await completeExpiredMeetups();

    if (result.completedCount > 0) {
      console.log(`Automatically completed ${result.completedCount} meetup(s)`);
    }
  } catch (error) {
    console.error("Meetup Monitor Error:", error.message);
  } finally {
    meetupMonitorRunning = false;
  }
};

// ============================================
// CHECK MEETUPS EVERY 5 SECONDS
// ============================================

const meetupMonitor = setInterval(runMeetupMonitor, 5000);

meetupMonitor.unref?.();

// ============================================
// AUTOMATIC SUBSCRIPTION EXPIRY MONITOR
// ============================================

let subscriptionMonitorRunning = false;

const runSubscriptionMonitor = async () => {
  // Prevent overlapping database requests

  if (subscriptionMonitorRunning) {
    return;
  }

  subscriptionMonitorRunning = true;

  try {
    const result = await expireSubscriptions();

    if (result.expiredCount > 0) {
      console.log(
        `Automatically expired ${result.expiredCount} subscription(s)`,
      );
    }
  } catch (error) {
    console.error("Subscription Monitor Error:", error.message);
  } finally {
    subscriptionMonitorRunning = false;
  }
};

// ============================================
// CHECK SUBSCRIPTIONS EVERY 60 SECONDS
// ============================================

const subscriptionMonitor = setInterval(runSubscriptionMonitor, 60000);

subscriptionMonitor.unref?.();

// ============================================
// SERVER CLEANUP
// ============================================

server.on("close", () => {
  // Stop calling monitor

  stopCallMonitor();

  // Stop meetup monitor

  clearInterval(meetupMonitor);

  // Stop subscription monitor

  clearInterval(subscriptionMonitor);

  console.log("Call monitor stopped");

  console.log("Meetup monitor stopped");

  console.log("Subscription monitor stopped");
});

// ============================================
// START SERVER
// ============================================

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);

  console.log("Call monitor started");

  console.log("Meetup monitor started");

  console.log("Subscription monitor started");

  // Complete overdue meetups immediately
  // after server starts or restarts.

  void runMeetupMonitor();

  // Expire overdue subscriptions immediately
  // after server starts or restarts.

  void runSubscriptionMonitor();
});
