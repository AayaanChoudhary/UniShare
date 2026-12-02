import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import { startLateReturnJobs } from "./jobs/lateReturnCron.js";

import authRoutes from "./routes/authRoutes.js";
import itemRoutes from "./routes/itemRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import aiNeedRoutes from "./routes/aiNeedRoutes.js";
import disputeRoutes from "./routes/disputeRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true },
});

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());

// Attach io to requests for real-time booking & notification triggers
app.use((req, _res, next) => {
    req.io = io;
    next();
});

// 16 Feature Modules Mounted Across 7 Clean Route Groups
app.use("/api/auth", authRoutes);         // Modules 1 & 2
app.use("/api/items", itemRoutes);       // Modules 3 & 4
app.use("/api/bookings", bookingRoutes); // Modules 5, 6, 10 & 11
app.use("/api/ai", aiNeedRoutes);        // Modules 7, 8 & 9
app.use("/api/disputes", disputeRoutes); // Modules 12 & 14
app.use("/api/chat", chatRoutes);        // Module 13
app.use("/api/admin", adminRoutes);      // Modules 15 & 16

io.on("connection", (socket) => {
    socket.on("join_user", (userId) => socket.join(userId));
    socket.on("join_booking", (bookingId) => socket.join(`booking_${bookingId}`));
    socket.on("send_message", (data) => {
        io.to(`booking_${data.bookingId}`).emit("receive_message", data);
    });
});

startLateReturnJobs(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => console.log(`uniShare API running on port ${PORT}`));