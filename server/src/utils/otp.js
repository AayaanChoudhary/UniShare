import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";

const OTP_EXPIRES_MINUTES = Number(process.env.OTP_EXPIRES_MINUTES) || 10;
const OTP_MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS) || 5;
const OTP_RESEND_COOLDOWN_SECONDS = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 30;

export const issueOtp = async (target, purpose) => {
    const normalizedTarget = target.trim().toLowerCase();
    const now = new Date();

    const existing = await prisma.otpCode.findUnique({
        where: { target_purpose: { target: normalizedTarget, purpose } },
    });

    if (existing && existing.expiresAt > now && existing.resendAfter > now) {
        const retryAfter = Math.max(1, Math.ceil((existing.resendAfter.getTime() - now.getTime()) / 1000));
        throw new AppError(`Please wait ${retryAfter}s before requesting another OTP.`, 429, {
            retryAfter,
        });
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRES_MINUTES * 60 * 1000);
    const resendAfter = new Date(now.getTime() + OTP_RESEND_COOLDOWN_SECONDS * 1000);

    await prisma.otpCode.upsert({
        where: { target_purpose: { target: normalizedTarget, purpose } },
        update: {
            codeHash,
            attempts: 0,
            resendAfter,
            expiresAt,
        },
        create: {
            target: normalizedTarget,
            purpose,
            codeHash,
            attempts: 0,
            resendAfter,
            expiresAt,
        },
    });

    // Print OTP in server console until an email provider is configured
    console.log("==================================================");
    console.log(`[UniShare OTP] Purpose : ${purpose}`);
    console.log(`[UniShare OTP] To      : ${normalizedTarget}`);
    console.log(`[UniShare OTP] Code    : ${code} (expires in ${OTP_EXPIRES_MINUTES}m)`);
    console.log("==================================================");

    return {
        expiresAt,
        resendAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    };
};

export const verifyOtp = async (target, purpose, otp) => {
    const normalizedTarget = target.trim().toLowerCase();
    const trimmedOtp = String(otp || "").trim();

    if (!/^\d{6}$/.test(trimmedOtp)) {
        throw new AppError("OTP must be a valid 6-digit code.", 400);
    }

    const record = await prisma.otpCode.findUnique({
        where: { target_purpose: { target: normalizedTarget, purpose } },
    });

    if (!record) {
        throw new AppError("No active OTP found. Please request a new code.", 400);
    }

    const now = new Date();
    if (record.expiresAt <= now) {
        await prisma.otpCode.delete({ where: { id: record.id } });
        throw new AppError("OTP has expired. Please request a new code.", 400);
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
        await prisma.otpCode.delete({ where: { id: record.id } });
        throw new AppError("Maximum OTP attempts exceeded. Please request a new code.", 429);
    }

    const isMatch = await bcrypt.compare(trimmedOtp, record.codeHash);
    if (!isMatch) {
        const nextAttempts = record.attempts + 1;
        if (nextAttempts >= OTP_MAX_ATTEMPTS) {
            await prisma.otpCode.delete({ where: { id: record.id } });
            throw new AppError("Maximum OTP attempts exceeded. Please request a new code.", 429);
        }

        await prisma.otpCode.update({
            where: { id: record.id },
            data: { attempts: nextAttempts },
        });

        const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
        throw new AppError(`Invalid OTP. ${remaining} attempt(s) remaining.`, 400);
    }

    await prisma.otpCode.delete({ where: { id: record.id } });
    return true;
};
