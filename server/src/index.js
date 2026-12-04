import "./config/env.js";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { startLateReturnJobs } from "./jobs/lateReturnCron.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { EVIDENCE_UPLOAD_DIR, ITEMS_UPLOAD_DIR } from "./middleware/upload.js";
import { ensureBootstrapAdmin } from "./utils/bootstrapAdmin.js";

import authRoutes from "./routes/authRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import aiNeedRoutes from "./routes/aiNeedRoutes.js";
import disputeRoutes from "./routes/disputeRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();
const httpServer = createServer(app);
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";

const io = new Server(httpServer, {
    cors: { origin: allowedOrigin, credentials: true },
});

app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

// Publicly serve item and evidence uploads; ID documents stay private behind /api/auth/id-document
app.use("/uploads/items", express.static(ITEMS_UPLOAD_DIR));
app.use("/uploads/evidence", express.static(EVIDENCE_UPLOAD_DIR));

// Attach io to requests for real-time booking & notification triggers
app.use((req, _res, next) => {
    req.io = io;
    next();
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/ai", aiNeedRoutes);
app.use("/api/disputes", disputeRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

io.on("connection", (socket) => {
    socket.on("join_user", (userId) => {
        if (userId) socket.join(userId);
    });
    socket.on("join_booking", (bookingId) => {
        if (bookingId) socket.join(`booking_${bookingId}`);
    });
    socket.on("send_message", (data) => {
        if (data?.bookingId) {
            io.to(`booking_${data.bookingId}`).emit("receive_message", data);
        }
    });
});

startLateReturnJobs(io);

const PORT = process.env.PORT || 5001;
ensureBootstrapAdmin()
    .then((admin) => {
        if (admin) {
            console.log(`Bootstrap admin ready: ${admin.email}`);
        }
    })
    .catch((err) => {
        console.error("Failed to ensure bootstrap admin:", err.message);
    });

httpServer.listen(PORT, () => console.log(`uniShare API running on port ${PORT}`));
