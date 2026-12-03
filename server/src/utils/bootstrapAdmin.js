import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";

export const ensureBootstrapAdmin = async () => {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
        console.warn("[Admin Bootstrap] ADMIN_EMAIL or ADMIN_PASSWORD not set in .env; skipping bootstrap admin.");
        return null;
    }

    const adminName = process.env.ADMIN_NAME?.trim() || "UniShare Admin";
    const adminPhone = process.env.ADMIN_PHONE?.trim() || "9000000000";
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existing) {
        return prisma.user.update({
            where: { id: existing.id },
            data: {
                fullName: adminName,
                passwordHash,
                role: "ADMIN",
                emailVerified: true,
                phoneVerified: true,
                verificationStatus: "APPROVED",
                isSuspended: false,
            },
        });
    }

    const phoneInUse = await prisma.user.findUnique({ where: { phone: adminPhone } });
    const safePhone = phoneInUse ? `9000${Date.now().toString().slice(-6)}` : adminPhone;

    return prisma.user.create({
        data: {
            fullName: adminName,
            email: adminEmail,
            phone: safePhone,
            passwordHash,
            role: "ADMIN",
            university: "SGT University",
            department: "Platform Administration",
            emailVerified: true,
            phoneVerified: true,
            verificationStatus: "APPROVED",
        },
    });
};
