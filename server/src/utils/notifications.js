import { prisma } from "../config/db.js";

/**
 * Persist a notification in PostgreSQL and emit a real-time Socket.IO event
 * to the target user's personal room.
 */
export async function createAndEmitNotification(io, { userId, title, body, type = "INFO", link = "/orders" }) {
    if (!userId) return null;

    const notification = await prisma.notification.create({
        data: {
            userId,
            title: String(title).slice(0, 120),
            body: String(body).slice(0, 500),
            type,
            link,
        },
    });

    if (io) {
        io.to(userId).emit("notification", {
            id: notification.id,
            title: notification.title,
            body: notification.body,
            type: notification.type,
            link: notification.link,
            isRead: false,
            createdAt: notification.createdAt,
        });
    }

    return notification;
}
