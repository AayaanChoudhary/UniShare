import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { createAndEmitNotification } from "../utils/notifications.js";

async function recordAudit(adminId, action, targetType, targetId, details = null) {
    return prisma.adminAuditLog.create({
        data: {
            adminId,
            action,
            targetType,
            targetId,
            details: details ? String(details).slice(0, 400) : null,
        },
    });
}

export const getDashboardStats = async (_req, res) => {
    const [
        totalUsers,
        approvedStudents,
        pendingVerifications,
        suspendedUsers,
        totalItems,
        activeItems,
        totalBookings,
        activeBookings,
        overdueBookings,
        returnedBookings,
        openDisputes,
        revenueAgg,
        categoryCounts,
        recentBookings,
    ] = await Promise.all([
        prisma.user.count({ where: { role: "STUDENT" } }),
        prisma.user.count({ where: { role: "STUDENT", verificationStatus: "APPROVED" } }),
        prisma.user.count({ where: { role: "STUDENT", verificationStatus: "PENDING" } }),
        prisma.user.count({ where: { isSuspended: true } }),
        prisma.item.count({ where: { isArchived: false } }),
        prisma.item.count({ where: { isActive: true, isArchived: false } }),
        prisma.booking.count(),
        prisma.booking.count({ where: { status: { in: ["REQUESTED", "APPROVED", "ACTIVE"] } } }),
        prisma.booking.count({ where: { status: "OVERDUE" } }),
        prisma.booking.count({ where: { status: "RETURNED" } }),
        prisma.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
        prisma.booking.aggregate({
            where: { status: { in: ["APPROVED", "ACTIVE", "RETURNED", "OVERDUE"] } },
            _sum: { totalAmount: true, commissionAmount: true },
        }),
        prisma.item.groupBy({
            by: ["category"],
            where: { isArchived: false },
            _count: { id: true },
        }),
        prisma.booking.findMany({
            orderBy: { createdAt: "desc" },
            take: 8,
            include: {
                item: { select: { id: true, title: true, pickupLocation: true } },
                borrower: { select: { id: true, fullName: true } },
                lender: { select: { id: true, fullName: true } },
            },
        }),
    ]);

    const disputeFreeRate =
        totalBookings > 0
            ? Number((((totalBookings - openDisputes) / totalBookings) * 100).toFixed(1))
            : 100.0;

    res.json({
        stats: {
            totalUsers,
            approvedStudents,
            pendingVerifications,
            suspendedUsers,
            totalItems,
            activeItems,
            totalBookings,
            activeBookings,
            overdueBookings,
            returnedBookings,
            openDisputes,
            disputeFreeRate,
            totalGmv: Math.round(revenueAgg._sum.totalAmount || 0),
            platformCommission: Math.round(revenueAgg._sum.commissionAmount || 0),
        },
        categoryBreakdown: categoryCounts.map((c) => ({
            category: c.category,
            count: c._count.id,
        })),
        recentBookings,
    });
};

export const listUsers = async (req, res) => {
    const { verificationStatus, search = "", role } = req.query;
    const where = {};

    if (verificationStatus && ["PENDING", "APPROVED", "REJECTED"].includes(String(verificationStatus).toUpperCase())) {
        where.verificationStatus = String(verificationStatus).toUpperCase();
    }
    if (role && ["STUDENT", "ADMIN"].includes(String(role).toUpperCase())) {
        where.role = String(role).toUpperCase();
    }
    const q = String(search || "").trim();
    if (q) {
        where.OR = [
            { fullName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { studentId: { contains: q, mode: "insensitive" } },
            { department: { contains: q, mode: "insensitive" } },
        ];
    }

    const users = await prisma.user.findMany({
        where,
        orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
        select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            university: true,
            department: true,
            academicYear: true,
            studentId: true,
            universityIdUrl: true,
            idRejectionReason: true,
            emailVerified: true,
            verificationStatus: true,
            isSuspended: true,
            avgRating: true,
            completedCount: true,
            onTimeReturnRate: true,
            createdAt: true,
            _count: {
                select: { itemsOwned: true, bookingsAsBorrower: true, bookingsAsLender: true },
            },
        },
    });

    res.json({ users });
};

export const verifyStudent = async (req, res) => {
    const { id } = req.params;
    const status = String(req.body?.status || "").toUpperCase();
    const reason = req.body?.reason ? String(req.body.reason).trim().slice(0, 250) : null;

    if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
        throw new AppError("status must be APPROVED, REJECTED, or PENDING.", 400);
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new AppError("User not found.", 404);

    const updated = await prisma.user.update({
        where: { id },
        data: {
            verificationStatus: status,
            idRejectionReason: status === "REJECTED" ? reason || "ID image unclear or mismatched" : null,
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            verificationStatus: true,
            idRejectionReason: true,
        },
    });

    await recordAudit(
        req.user.id,
        `ID_${status}`,
        "User",
        id,
        reason ? `Reason: ${reason}` : `Updated ${target.email} verification to ${status}`
    );

    await createAndEmitNotification(req.io, {
        userId: id,
        title:
            status === "APPROVED"
                ? "University ID Approved!"
                : status === "REJECTED"
                ? "University ID Verification Rejected"
                : "University ID Under Review",
        body:
            status === "APPROVED"
                ? "You are now verified on UniShare! You can book and list campus gear."
                : status === "REJECTED"
                ? `Reason: ${updated.idRejectionReason}. Please re-upload a clear ID photo from your Profile.`
                : "Your ID verification status was reset to pending review.",
        type: "VERIFICATION",
        link: "/profile",
    });

    res.json({ message: `Student verification updated to ${status}.`, user: updated });
};

export const toggleSuspendUser = async (req, res) => {
    const { id } = req.params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new AppError("User not found.", 404);
    if (target.id === req.user.id) {
        throw new AppError("You cannot suspend your own admin account.", 400);
    }

    const nextState = req.body?.isSuspended !== undefined ? Boolean(req.body.isSuspended) : !target.isSuspended;
    const reason = req.body?.reason ? String(req.body.reason).trim().slice(0, 200) : null;

    const updated = await prisma.user.update({
        where: { id },
        data: { isSuspended: nextState },
        select: { id: true, fullName: true, email: true, isSuspended: true },
    });

    await recordAudit(
        req.user.id,
        nextState ? "USER_SUSPENDED" : "USER_UNSUSPENDED",
        "User",
        id,
        reason || `${nextState ? "Suspended" : "Restored"} ${target.email}`
    );

    res.json({
        message: `User ${nextState ? "suspended" : "reactivated"}.`,
        user: updated,
    });
};

export const listItemsAdmin = async (req, res) => {
    const search = String(req.query.search || "").trim();
    const where = {};
    if (search) {
        where.OR = [
            { title: { contains: search, mode: "insensitive" } },
            { category: { contains: search, mode: "insensitive" } },
            { owner: { fullName: { contains: search, mode: "insensitive" } } },
        ];
    }

    const items = await prisma.item.findMany({
        where,
        orderBy: [{ reportCount: "desc" }, { createdAt: "desc" }],
        include: {
            owner: { select: { id: true, fullName: true, email: true, verificationStatus: true } },
            _count: { select: { bookings: true } },
        },
    });

    res.json({ items });
};

export const moderateItem = async (req, res) => {
    const { id } = req.params;
    const { isActive, isArchived, moderationNote } = req.body || {};

    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) throw new AppError("Listing not found.", 404);

    const data = {};
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (isArchived !== undefined) {
        data.isArchived = Boolean(isArchived);
        if (data.isArchived) data.isActive = false;
    }
    if (moderationNote !== undefined) {
        data.moderationNote = String(moderationNote).trim().slice(0, 300) || null;
    }

    const updated = await prisma.item.update({
        where: { id },
        data,
        include: { owner: { select: { id: true, fullName: true, email: true } } },
    });

    await recordAudit(
        req.user.id,
        data.isArchived ? "ITEM_ARCHIVED" : data.isActive === false ? "ITEM_DISABLED" : "ITEM_APPROVED",
        "Item",
        id,
        data.moderationNote || `Moderated listing "${item.title}"`
    );

    await createAndEmitNotification(req.io, {
        userId: item.ownerId,
        title: "Listing Moderation Update",
        body:
            data.isActive === false
                ? `Your listing "${item.title}" was paused by Campus Admin. ${data.moderationNote || ""}`
                : `Your listing "${item.title}" was reactivated by Campus Admin.`,
        type: "MODERATION",
        link: "/my-listings",
    });

    res.json({ message: "Listing moderation updated.", item: updated });
};

export const listDisputesAdmin = async (_req, res) => {
    const disputes = await prisma.dispute.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
            booking: {
                include: {
                    item: { select: { id: true, title: true, price: true, category: true } },
                    borrower: { select: { id: true, fullName: true, email: true, avgRating: true, onTimeReturnRate: true } },
                    lender: { select: { id: true, fullName: true, email: true, avgRating: true, onTimeReturnRate: true } },
                },
            },
        },
    });
    res.json({ disputes });
};

export const resolveDispute = async (req, res) => {
    const { id } = req.params;
    const {
        status = "RESOLVED",
        resolutionNotes,
        compensationAmt = 0,
    } = req.body || {};

    const cleanStatus = String(status).toUpperCase();
    if (!["OPEN", "UNDER_REVIEW", "RESOLVED"].includes(cleanStatus)) {
        throw new AppError("Invalid dispute status.", 400);
    }

    const existing = await prisma.dispute.findUnique({
        where: { id },
        include: { booking: { include: { item: true } } },
    });
    if (!existing) throw new AppError("Dispute not found.", 404);

    const cleanNotes = String(resolutionNotes || "").trim().slice(0, 500);
    const cleanComp = Math.max(0, Number(compensationAmt) || 0);

    const updated = await prisma.$transaction(async (tx) => {
        const d = await tx.dispute.update({
            where: { id },
            data: {
                status: cleanStatus,
                resolutionNotes: cleanNotes || existing.resolutionNotes,
                compensationAmt: cleanComp,
            },
            include: {
                booking: {
                    include: {
                        item: { select: { id: true, title: true } },
                        borrower: { select: { id: true, fullName: true } },
                        lender: { select: { id: true, fullName: true } },
                    },
                },
            },
        });

        if (cleanStatus === "RESOLVED" && existing.booking.status === "DISPUTED") {
            await tx.booking.update({
                where: { id: existing.bookingId },
                data: { status: "RETURNED", actualReturnedAt: existing.booking.actualReturnedAt || new Date() },
            });
        }
        return d;
    });

    await recordAudit(
        req.user.id,
        `DISPUTE_${cleanStatus}`,
        "Dispute",
        id,
        `Compensation: ₹${cleanComp}. ${cleanNotes}`
    );

    const recipients = [existing.booking.borrowerId, existing.booking.lenderId];
    for (const uid of recipients) {
        await createAndEmitNotification(req.io, {
            userId: uid,
            title: `Dispute ${cleanStatus === "RESOLVED" ? "Resolved" : "Updated"}`,
            body: `${existing.booking.item.title}: ${cleanNotes || "Reviewed by Admin"}${cleanComp > 0 ? ` (Compensation: ₹${cleanComp})` : ""}`,
            type: "DISPUTE_RESOLUTION",
            link: "/orders",
        });
    }

    res.json({ message: `Dispute marked as ${cleanStatus}.`, dispute: updated });
};

export const listCategoriesAdmin = async (_req, res) => {
    const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.json({ categories });
};

export const createCategoryAdmin = async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim() || null;
    if (name.length < 2 || name.length > 40) {
        throw new AppError("Category name must be 2 to 40 characters.", 400);
    }

    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const created = await prisma.category.create({
        data: { name, slug, description, isActive: true },
    });

    await recordAudit(req.user.id, "CATEGORY_CREATED", "Category", created.id, name);
    res.status(201).json({ message: "Category added.", category: created });
};

export const toggleCategoryAdmin = async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new AppError("Category not found.", 404);

    const nextActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !existing.isActive;
    const updated = await prisma.category.update({
        where: { id },
        data: { isActive: nextActive },
    });

    await recordAudit(
        req.user.id,
        nextActive ? "CATEGORY_ENABLED" : "CATEGORY_DISABLED",
        "Category",
        id,
        existing.name
    );

    res.json({ category: updated });
};

export const getAuditLogs = async (_req, res) => {
    const logs = await prisma.adminAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        include: {
            admin: { select: { id: true, fullName: true, email: true } },
        },
    });
    res.json({ logs });
};
