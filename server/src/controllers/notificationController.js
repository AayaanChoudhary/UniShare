import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";

export const listNotifications = async (req, res) => {
    const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: "desc" },
            take: 40,
        }),
        prisma.notification.count({
            where: { userId: req.user.id, isRead: false },
        }),
    ]);

    res.json({ notifications, unreadCount });
};

export const markNotificationRead = async (req, res) => {
    const { id } = req.params;
    const notif = await prisma.notification.findUnique({ where: { id } });
    if (!notif || notif.userId !== req.user.id) {
        throw new AppError("Notification not found.", 404);
    }

    const updated = await prisma.notification.update({
        where: { id },
        data: { isRead: true },
    });

    res.json({ notification: updated });
};

export const markAllNotificationsRead = async (req, res) => {
    await prisma.notification.updateMany({
        where: { userId: req.user.id, isRead: false },
        data: { isRead: true },
    });

    res.json({ message: "All notifications marked as read." });
};
