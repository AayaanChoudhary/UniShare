import cron from "node-cron";
import { prisma } from "../config/db.js";

export const startLateReturnJobs = (io) => {
    // Runs every 5 minutes
    cron.schedule("*/5 * * * *", async () => {
        const now = new Date();
        const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
        const in30Mins = new Date(now.getTime() + 30 * 60 * 1000);
        const graceCutoff = new Date(now.getTime() - 15 * 60 * 1000);
        const escalation24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        // 1. 2-Hour Reminder
        const due2h = await prisma.booking.findMany({
            where: { status: "ACTIVE", reminder2hSent: false, endTime: { lte: in2Hours, gt: in30Mins } },
        });
        for (const b of due2h) {
            await prisma.booking.update({ where: { id: b.id }, data: { reminder2hSent: true } });
            await prisma.notification.create({
                data: { userId: b.borrowerId, title: "Return Reminder (2h)", body: "Your borrowed item is due in 2 hours." },
            });
            io.to(b.borrowerId).emit("notification", { title: "2-Hour Return Reminder" });
        }

        // 2. 30-Minute Reminder
        const due30m = await prisma.booking.findMany({
            where: { status: "ACTIVE", reminder30mSent: false, endTime: { lte: in30Mins, gt: now } },
        });
        for (const b of due30m) {
            await prisma.booking.update({ where: { id: b.id }, data: { reminder30mSent: true } });
            await prisma.notification.create({
                data: { userId: b.borrowerId, title: "Urgent Return Reminder (30m)", body: "Item due in 30 mins (15m grace period applies)." },
            });
            io.to(b.borrowerId).emit("notification", { title: "30-Minute Return Reminder" });
        }

        // 3. Auto-Overdue after 15-minute grace period
        const overdueList = await prisma.booking.findMany({
            where: { status: "ACTIVE", endTime: { lt: graceCutoff } },
        });
        for (const b of overdueList) {
            await prisma.booking.update({ where: { id: b.id }, data: { status: "OVERDUE" } });
            await prisma.notification.createMany({
                data: [
                    { userId: b.borrowerId, title: "Item Overdue!", body: "15-minute grace period expired. Return immediately." },
                    { userId: b.lenderId, title: "Borrower Overdue Alert", body: "Your lent item is past its return deadline." },
                ],
            });
        }

        // 4. 24-Hour Escalation to Admin
        await prisma.booking.updateMany({
            where: { status: "OVERDUE", escalated24h: false, endTime: { lt: escalation24h } },
            data: { escalated24h: true },
        });
    });
};