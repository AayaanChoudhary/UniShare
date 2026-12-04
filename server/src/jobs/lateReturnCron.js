import cron from "node-cron";
import { prisma } from "../config/db.js";
import { createAndEmitNotification } from "../utils/notifications.js";

export const startLateReturnJobs = (io) => {
    // Runs every 5 minutes
    cron.schedule("*/5 * * * *", async () => {
        try {
            const now = new Date();
            const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
            const in30Mins = new Date(now.getTime() + 30 * 60 * 1000);
            const graceCutoff = new Date(now.getTime() - 15 * 60 * 1000);
            const escalation24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

            // 1. 2-Hour Reminder
            const due2h = await prisma.booking.findMany({
                where: { status: "ACTIVE", reminder2hSent: false, endTime: { lte: in2Hours, gt: in30Mins } },
                include: { item: { select: { title: true } } },
            });
            for (const b of due2h) {
                await prisma.booking.update({ where: { id: b.id }, data: { reminder2hSent: true } });
                await createAndEmitNotification(io, {
                    userId: b.borrowerId,
                    title: "Return Reminder (2h)",
                    body: `Your borrowed "${b.item?.title || "item"}" is due in 2 hours. Return PIN: ${b.returnPin}.`,
                    type: "REMINDER_2H",
                    link: "/orders",
                });
            }

            // 2. 30-Minute Reminder
            const due30m = await prisma.booking.findMany({
                where: { status: "ACTIVE", reminder30mSent: false, endTime: { lte: in30Mins, gt: now } },
                include: { item: { select: { title: true } } },
            });
            for (const b of due30m) {
                await prisma.booking.update({ where: { id: b.id }, data: { reminder30mSent: true } });
                await createAndEmitNotification(io, {
                    userId: b.borrowerId,
                    title: "Urgent Return Reminder (30m)",
                    body: `"${b.item?.title || "Item"}" is due in 30 mins (15m grace period applies).`,
                    type: "REMINDER_30M",
                    link: "/orders",
                });
            }

            // 3. Auto-Overdue after 15-minute grace period
            const overdueList = await prisma.booking.findMany({
                where: { status: "ACTIVE", endTime: { lt: graceCutoff } },
                include: { item: { select: { title: true } } },
            });
            for (const b of overdueList) {
                await prisma.booking.update({ where: { id: b.id }, data: { status: "OVERDUE" } });
                await createAndEmitNotification(io, {
                    userId: b.borrowerId,
                    title: "Item Overdue!",
                    body: `15-minute grace period expired for "${b.item?.title || "item"}". Please return immediately.`,
                    type: "OVERDUE",
                    link: "/orders",
                });
                await createAndEmitNotification(io, {
                    userId: b.lenderId,
                    title: "Borrower Overdue Alert",
                    body: `Your lent "${b.item?.title || "item"}" is past its return deadline.`,
                    type: "OVERDUE",
                    link: "/orders",
                });
            }

            // 4. 24-Hour Escalation to Admin
            const escalations = await prisma.booking.findMany({
                where: { status: "OVERDUE", escalated24h: false, endTime: { lt: escalation24h } },
                include: { item: { select: { title: true } } },
            });
            if (escalations.length > 0) {
                const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
                for (const b of escalations) {
                    await prisma.booking.update({ where: { id: b.id }, data: { escalated24h: true } });
                    for (const admin of admins) {
                        await createAndEmitNotification(io, {
                            userId: admin.id,
                            title: "24h Overdue Escalation",
                            body: `Booking for "${b.item?.title || "item"}" is overdue by 24+ hours.`,
                            type: "ADMIN_ESCALATION",
                            link: "/admin",
                        });
                    }
                }
            }
        } catch (err) {
            console.error("[LateReturnCron Error]:", err.message);
        }
    });
};
