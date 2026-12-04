import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { finalizeUploadedFiles } from "../middleware/upload.js";
import { analyzeDisputeForAdmin } from "../services/aiService.js";
import { createAndEmitNotification } from "../utils/notifications.js";

export const listDisputes = async (req, res) => {
    const where =
        req.user.role === "ADMIN"
            ? {}
            : {
                  booking: {
                      OR: [{ borrowerId: req.user.id }, { lenderId: req.user.id }],
                  },
              };

    const disputes = await prisma.dispute.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
            booking: {
                include: {
                    item: { select: { id: true, title: true, price: true, images: true } },
                    borrower: { select: { id: true, fullName: true, email: true, avgRating: true, onTimeReturnRate: true } },
                    lender: { select: { id: true, fullName: true, email: true, avgRating: true, onTimeReturnRate: true } },
                },
            },
        },
    });

    res.json({ disputes });
};

export const createDispute = async (req, res) => {
    const {
        bookingId,
        issueType = "DAMAGED",
        description,
        textEvidence = "",
    } = req.body || {};

    if (!bookingId) throw new AppError("bookingId is required.", 400);
    const cleanDesc = String(description || "").trim();
    if (cleanDesc.length < 10 || cleanDesc.length > 600) {
        throw new AppError("Please describe the issue in 10 to 600 characters.", 400);
    }

    const validTypes = ["DAMAGED", "LOST", "NOT_RETURNED", "OTHER"];
    const cleanType = validTypes.includes(String(issueType).toUpperCase())
        ? String(issueType).toUpperCase()
        : "OTHER";

    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
            item: true,
            borrower: { select: { id: true, fullName: true, avgRating: true, onTimeReturnRate: true } },
            lender: { select: { id: true, fullName: true, avgRating: true, onTimeReturnRate: true, completedCount: true } },
        },
    });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.borrowerId !== req.user.id && booking.lenderId !== req.user.id) {
        throw new AppError("Only participants of this booking can raise a dispute.", 403);
    }
    if (["REQUESTED", "CANCELLED"].includes(booking.status)) {
        throw new AppError("Cannot raise a dispute before pickup or on a cancelled booking.", 400);
    }

    const existing = await prisma.dispute.findUnique({ where: { bookingId } });
    if (existing) {
        throw new AppError("A dispute already exists for this booking.", 409);
    }

    const uploadedUrls = await finalizeUploadedFiles(req.files || [], { folder: "evidence", isPrivate: false });

    const created = await prisma.$transaction(async (tx) => {
        const dispute = await tx.dispute.create({
            data: {
                bookingId,
                raisedById: req.user.id,
                issueType: cleanType,
                description: cleanDesc,
                textEvidence: String(textEvidence || "").trim().slice(0, 1000) || null,
                evidenceUrls: uploadedUrls,
                status: "OPEN",
            },
        });
        await tx.booking.update({
            where: { id: bookingId },
            data: { status: "DISPUTED" },
        });
        await tx.item.update({
            where: { id: booking.itemId },
            data: { reportCount: { increment: 1 } },
        });
        return dispute;
    });

    // Generate AI dispute triage brief asynchronously or immediately with safe fallback
    const analysis = await analyzeDisputeForAdmin({ dispute: created, booking });
    const withAi = await prisma.dispute.update({
        where: { id: created.id },
        data: { aiAnalysis: JSON.stringify(analysis) },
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

    const peerId = req.user.id === booking.borrowerId ? booking.lenderId : booking.borrowerId;
    await createAndEmitNotification(req.io, {
        userId: peerId,
        title: `Dispute Opened: ${booking.item.title}`,
        body: `${req.user.fullName} logged a ${cleanType} issue. Campus Admin will review shortly.`,
        type: "DISPUTE",
        link: "/orders",
    });

    const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
    for (const admin of admins) {
        await createAndEmitNotification(req.io, {
            userId: admin.id,
            title: `New Campus Dispute (${cleanType})`,
            body: `${booking.item.title} flagged by ${req.user.fullName}.`,
            type: "ADMIN_DISPUTE",
            link: "/admin",
        });
    }

    res.status(201).json({ message: "Dispute submitted for Admin review.", dispute: withAi });
};

export const submitReview = async (req, res) => {
    const { bookingId, rating, comment = "" } = req.body || {};
    if (!bookingId) throw new AppError("bookingId is required.", 400);

    const numRating = Math.round(Number(rating));
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
        throw new AppError("Rating must be an integer between 1 and 5.", 400);
    }

    const cleanComment = String(comment || "").trim();
    if (cleanComment.length < 3 || cleanComment.length > 400) {
        throw new AppError("Review comment must be between 3 and 400 characters.", 400);
    }

    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { item: true },
    });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.status !== "RETURNED") {
        throw new AppError("Reviews can only be submitted after the item is returned.", 400);
    }
    if (booking.borrowerId !== req.user.id && booking.lenderId !== req.user.id) {
        throw new AppError("Only participants of this booking can leave a review.", 403);
    }

    const targetUserId = req.user.id === booking.borrowerId ? booking.lenderId : booking.borrowerId;

    const existing = await prisma.review.findUnique({
        where: { bookingId_reviewerId: { bookingId, reviewerId: req.user.id } },
    });
    if (existing) {
        throw new AppError("You have already reviewed this booking.", 409);
    }

    const review = await prisma.$transaction(async (tx) => {
        const created = await tx.review.create({
            data: {
                bookingId,
                reviewerId: req.user.id,
                targetUserId,
                rating: numRating,
                comment: cleanComment,
            },
            include: {
                reviewer: { select: { id: true, fullName: true, department: true } },
            },
        });

        const agg = await tx.review.aggregate({
            where: { targetUserId },
            _avg: { rating: true },
        });
        const newAvg = Number((agg._avg.rating || numRating).toFixed(2));
        await tx.user.update({
            where: { id: targetUserId },
            data: { avgRating: newAvg },
        });

        return created;
    });

    await createAndEmitNotification(req.io, {
        userId: targetUserId,
        title: `New ${numRating}★ Peer Review`,
        body: `${req.user.fullName} reviewed your "${booking.item.title}" transaction.`,
        type: "REVIEW",
        link: "/profile",
    });

    res.status(201).json({ message: "Thank you for your review!", review });
};

export const listUserReviews = async (req, res) => {
    const userId = req.params.userId === "me" ? req.user.id : req.params.userId;
    const reviews = await prisma.review.findMany({
        where: { targetUserId: userId },
        orderBy: { createdAt: "desc" },
        include: {
            reviewer: { select: { id: true, fullName: true, department: true } },
            booking: { select: { id: true, item: { select: { id: true, title: true } } } },
        },
    });
    res.json({ reviews });
};
