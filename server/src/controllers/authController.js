import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";
import { getPrivateCloudinaryUrl, isCloudinaryConfigured } from "../config/cloudinary.js";
import { AppError } from "../middleware/errorHandler.js";
import { finalizeUploadedFiles, IDS_UPLOAD_DIR } from "../middleware/upload.js";
import { createAndEmitNotification } from "../utils/notifications.js";
import { issueOtp, verifyOtp } from "../utils/otp.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sanitizeUser = (user) => {
    if (!user) return null;
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
};

const signToken = (user, remember = true) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError("JWT_SECRET is not configured on the server.", 500);
    }

    const expiresIn = remember ? process.env.JWT_EXPIRES_IN || "7d" : "1d";
    return jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn });
};

export const register = async (req, res) => {
    const {
        fullName,
        email,
        phone,
        password,
        university,
        department,
        academicYear,
        studentId,
    } = req.body || {};

    const cleanName = String(fullName || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = String(phone || "").replace(/\D/g, "");
    const rawPassword = String(password || "");

    if (cleanName.length < 2 || cleanName.length > 50) {
        throw new AppError("Full Name must be between 2 and 50 characters.", 400);
    }
    if (!cleanEmail || cleanEmail.length > 80 || !EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError("Please enter a valid email address (max 80 characters).", 400);
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
        throw new AppError("Phone Number must be exactly 10 digits.", 400);
    }
    if (rawPassword.length < 6 || rawPassword.length > 64) {
        throw new AppError("Password must be between 6 and 64 characters.", 400);
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    const existingPhone = await prisma.user.findUnique({ where: { phone: cleanPhone } });

    if (existingEmail && existingEmail.emailVerified) {
        throw new AppError("An account with this email already exists.", 409);
    }
    if (existingPhone && (!existingEmail || existingPhone.id !== existingEmail.id)) {
        throw new AppError("An account with this phone number already exists.", 409);
    }

    const passwordHash = await bcrypt.hash(rawPassword, 12);
    const userData = {
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash,
        university: String(university || "SGT University").trim() || "SGT University",
        department: department ? String(department).trim() : null,
        academicYear: academicYear ? String(academicYear).trim() : null,
        studentId: studentId ? String(studentId).trim() : null,
        role: "STUDENT",
        emailVerified: false,
        verificationStatus: "PENDING",
    };

    const user = existingEmail
        ? await prisma.user.update({ where: { id: existingEmail.id }, data: userData })
        : await prisma.user.create({ data: userData });

    const otpMeta = await issueOtp(cleanEmail, "EMAIL_VERIFY");

    res.status(201).json({
        message: "Registration successful. Please verify the 6-digit OTP sent to your email.",
        requiresOtp: true,
        email: user.email,
        resendAfterSeconds: otpMeta.resendAfterSeconds,
    });
};

export const verifyEmailOtp = async (req, res) => {
    const { email, otp } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError("Please enter a valid email address.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("Account not found.", 404);
    }

    await verifyOtp(cleanEmail, "EMAIL_VERIFY", otp);

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
    });

    const token = signToken(updatedUser, true);
    res.status(200).json({
        message: "Email verified successfully.",
        token,
        user: sanitizeUser(updatedUser),
    });
};

export const resendOtp = async (req, res) => {
    const { email, purpose = "EMAIL_VERIFY" } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError("Please enter a valid email address.", 400);
    }

    const validPurpose = purpose === "PASSWORD_RESET" ? "PASSWORD_RESET" : "EMAIL_VERIFY";
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("No account found with this email address.", 404);
    }

    if (validPurpose === "EMAIL_VERIFY" && user.emailVerified) {
        throw new AppError("Email is already verified. Please log in.", 400);
    }

    const otpMeta = await issueOtp(cleanEmail, validPurpose);

    res.status(200).json({
        message: "OTP sent successfully.",
        resendAfterSeconds: otpMeta.resendAfterSeconds,
    });
};

export const login = async (req, res) => {
    const { email, password, remember = true } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!cleanEmail || !rawPassword) {
        throw new AppError("Email and password are required.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("Invalid email or password.", 401);
    }

    const isPasswordValid = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!isPasswordValid) {
        throw new AppError("Invalid email or password.", 401);
    }

    if (user.isSuspended) {
        throw new AppError("Your account has been suspended. Contact support.", 403);
    }

    if (!user.emailVerified) {
        throw new AppError("Please verify your email OTP before logging in.", 403, {
            requiresOtp: true,
            email: user.email,
        });
    }

    const token = signToken(user, Boolean(remember));
    res.status(200).json({
        message: "Login successful.",
        token,
        user: sanitizeUser(user),
    });
};

export const adminLogin = async (req, res) => {
    const { email, password, remember = false } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!cleanEmail || !rawPassword) {
        throw new AppError("Admin email and password are required.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("Invalid admin credentials.", 401);
    }

    const isPasswordValid = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!isPasswordValid) {
        throw new AppError("Invalid admin credentials.", 401);
    }

    if (user.role !== "ADMIN") {
        throw new AppError("Platform Admin access required. Please use Student Login.", 403);
    }

    if (user.isSuspended) {
        throw new AppError("Admin account is suspended.", 403);
    }

    const token = signToken(user, Boolean(remember));
    res.status(200).json({
        message: "Admin login successful.",
        token,
        user: sanitizeUser(user),
    });
};

export const getMe = async (req, res) => {
    res.status(200).json({
        user: sanitizeUser(req.user),
    });
};

export const forgotPassword = async (req, res) => {
    const { email } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError("Please enter a valid email address.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("No account found with this email address.", 404);
    }

    if (user.isSuspended) {
        throw new AppError("This account has been suspended.", 403);
    }

    const otpMeta = await issueOtp(cleanEmail, "PASSWORD_RESET");

    res.status(200).json({
        message: "Password reset OTP sent. Check server console for the 6-digit code.",
        resendAfterSeconds: otpMeta.resendAfterSeconds,
    });
};

export const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(newPassword || "");

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new AppError("Please enter a valid email address.", 400);
    }
    if (rawPassword.length < 6 || rawPassword.length > 64) {
        throw new AppError("New password must be between 6 and 64 characters.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
        throw new AppError("No account found with this email address.", 404);
    }

    await verifyOtp(cleanEmail, "PASSWORD_RESET", otp);

    const passwordHash = await bcrypt.hash(rawPassword, 12);
    await prisma.user.update({
        where: { id: user.id },
        data: {
            passwordHash,
            emailVerified: true,
        },
    });

    res.status(200).json({
        message: "Password reset successful. You can now log in.",
    });
};

export const updateMe = async (req, res) => {
    const {
        fullName,
        phone,
        university,
        department,
        academicYear,
        studentId,
        bio,
        notificationPrefs,
    } = req.body || {};

    const updates = {};

    if (fullName !== undefined) {
        const cleanName = String(fullName).trim();
        if (cleanName.length < 2 || cleanName.length > 50) {
            throw new AppError("Full Name must be between 2 and 50 characters.", 400);
        }
        updates.fullName = cleanName;
    }

    if (phone !== undefined && String(phone).trim() !== "") {
        const cleanPhone = String(phone).replace(/\D/g, "");
        if (!/^\d{10}$/.test(cleanPhone)) {
            throw new AppError("Phone Number must be exactly 10 digits.", 400);
        }
        if (cleanPhone !== req.user.phone) {
            const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
            if (existing && existing.id !== req.user.id) {
                throw new AppError("An account with this phone number already exists.", 409);
            }
        }
        updates.phone = cleanPhone;
    }

    if (university !== undefined) {
        updates.university = String(university).trim() || "SGT University";
    }
    if (department !== undefined) {
        updates.department = String(department).trim() || null;
    }
    if (academicYear !== undefined) {
        updates.academicYear = String(academicYear).trim() || null;
    }
    if (studentId !== undefined) {
        updates.studentId = String(studentId).trim() || null;
    }
    if (bio !== undefined) {
        updates.bio = String(bio).trim().slice(0, 300) || null;
    }
    if (notificationPrefs !== undefined && typeof notificationPrefs === "object") {
        updates.notificationPrefs = notificationPrefs;
    }

    const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: updates,
    });

    res.status(200).json({
        message: "Profile updated successfully.",
        user: sanitizeUser(updatedUser),
    });
};

export const uploadUniversityId = async (req, res) => {
    if (!req.file) {
        throw new AppError("Please select your University ID card image to upload.", 400);
    }

    const [storedUrl] = await finalizeUploadedFiles([req.file], {
        folder: "ids",
        isPrivate: true,
    });

    const nextStatus = req.user.role === "ADMIN" ? "APPROVED" : "PENDING";
    const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: {
            universityIdUrl: storedUrl,
            verificationStatus: nextStatus,
            idRejectionReason: null,
        },
    });

    // Notify Admins for quick verification
    const admins = await prisma.user.findMany({
        where: { role: "ADMIN", isSuspended: false },
        select: { id: true },
    });
    for (const admin of admins) {
        await createAndEmitNotification(req.io, {
            userId: admin.id,
            title: "New Student ID Submitted",
            body: `${req.user.fullName} (${req.user.studentId || req.user.email}) uploaded a University ID for approval.`,
            type: "ADMIN_ID_REVIEW",
            link: "/admin",
        });
    }

    res.status(200).json({
        message: "University ID uploaded successfully and queued for admin verification.",
        user: sanitizeUser(updatedUser),
    });
};

export const getIdDocument = async (req, res) => {
    const rawParam = String(req.params.filename || "");
    const safeName = path.basename(rawParam);

    if (req.user.role !== "ADMIN") {
        const expectedEncoded = `/${encodeURIComponent(rawParam)}`;
        const expectedSafe = `/${encodeURIComponent(safeName)}`;
        const rawSuffix = `/${safeName}`;
        if (
            !req.user.universityIdUrl ||
            (!req.user.universityIdUrl.endsWith(expectedEncoded) &&
                !req.user.universityIdUrl.endsWith(expectedSafe) &&
                !req.user.universityIdUrl.endsWith(rawSuffix))
        ) {
            throw new AppError("Forbidden: you can only view your own University ID document.", 403);
        }
    }

    if (rawParam.startsWith("cloudinary-private:") && isCloudinaryConfigured) {
        const publicId = rawParam.replace("cloudinary-private:", "");
        const signed = getPrivateCloudinaryUrl(publicId);
        if (signed) return res.redirect(signed);
    }

    const filePath = path.join(IDS_UPLOAD_DIR, safeName);
    if (!fs.existsSync(filePath)) {
        throw new AppError("ID document not found.", 404);
    }

    res.sendFile(filePath);
};

export const getPublicProfile = async (req, res) => {
    const targetId = req.params.id === "me" ? req.user.id : req.params.id;
    const user = await prisma.user.findUnique({
        where: { id: targetId },
        select: {
            id: true,
            fullName: true,
            university: true,
            department: true,
            academicYear: true,
            studentId: true,
            bio: true,
            avatarUrl: true,
            verificationStatus: true,
            avgRating: true,
            completedCount: true,
            onTimeReturnRate: true,
            aiTrustSummary: true,
            createdAt: true,
        },
    });
    if (!user) throw new AppError("Student profile not found.", 404);

    const [items, reviews] = await Promise.all([
        prisma.item.findMany({
            where: { ownerId: targetId, isActive: true, isArchived: false },
            orderBy: { createdAt: "desc" },
        }),
        prisma.review.findMany({
            where: { targetUserId: targetId },
            orderBy: { createdAt: "desc" },
            include: {
                reviewer: { select: { id: true, fullName: true, department: true } },
                booking: { select: { id: true, item: { select: { id: true, title: true } } } },
            },
        }),
    ]);

    res.json({ user, items, reviews });
};
