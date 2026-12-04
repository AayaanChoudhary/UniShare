import crypto from "crypto";
import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { readImageAsBase64, finalizeUploadedFiles } from "../middleware/upload.js";
import { analyzeBookingCondition } from "../services/aiService.js";
import { createAndEmitNotification } from "../utils/notifications.js";
import { ALLOWED_DURATIONS_HOURS, calculateBookingPricing } from "../utils/pricing.js";

const userCompactSelect = {
    id: true,
    fullName: true,
    email: true,
    department: true,
    academicYear: true,
    avgRating: true,
    completedCount: true,
    onTimeReturnRate: true,
    verificationStatus: true,
};

const bookingInclude = {
    item: {
        select: {
            id: true,
            title: true,
            category: true,
            condition: true,
            images: true,
            pricingType: true,
            price: true,
            securityDeposit: true,
            pickupLocation: true,
        },
    },
    borrower: { select: userCompactSelect },
    lender: { select: userCompactSelect },
    extensions: { orderBy: { createdAt: "desc" } },
    dispute: true,
    reviews: {
        select: { id: true, reviewerId: true, targetUserId: true, rating: true, comment: true, createdAt: true },
    },
};

function generatePin() {
    return crypto.randomInt(1000, 10000).toString();
}

function formatBookingForViewer(booking, viewerId, viewerRole) {
    const isBorrower = booking.borrowerId === viewerId;
    const isAdmin = viewerRole === "ADMIN";
    const canSeePickupPin = isAdmin || (isBorrower && ["APPROVED", "ACTIVE", "RETURNED", "OVERDUE"].includes(booking.status));
    const canSeeReturnPin = isAdmin || (isBorrower && ["ACTIVE", "OVERDUE", "RETURNED"].includes(booking.status));

    let parsedAiReport = null;
    if (booking.aiConditionReport) {
        try {
            parsedAiReport = JSON.parse(booking.aiConditionReport);
        } catch {
            parsedAiReport = { summary: booking.aiConditionReport };
        }
    }

    return {
        ...booking,
        pickupPin: canSeePickupPin ? booking.pickupPin : "••••",
        returnPin: canSeeReturnPin ? booking.returnPin : "••••",
        aiConditionReportParsed: parsedAiReport,
    };
}

export const listBookings = async (req, res) => {
    const { role = "all", status } = req.query;
    const where = {};

    if (role === "borrower") {
        where.borrowerId = req.user.id;
    } else if (role === "lender") {
        where.lenderId = req.user.id;
    } else {
        where.OR = [{ borrowerId: req.user.id }, { lenderId: req.user.id }];
    }

    if (status && status !== "ALL") {
        where.status = String(status).toUpperCase();
    }

    const bookings = await prisma.booking.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: bookingInclude,
    });

    res.json({
        bookings: bookings.map((b) => formatBookingForViewer(b, req.user.id, req.user.role)),
    });
};

export const getBooking = async (req, res) => {
    const { id } = req.params;
    const booking = await prisma.booking.findUnique({
        where: { id },
        include: bookingInclude,
    });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (
        booking.borrowerId !== req.user.id &&
        booking.lenderId !== req.user.id &&
        req.user.role !== "ADMIN"
    ) {
        throw new AppError("Forbidden: you are not a participant of this booking.", 403);
    }

    res.json({ booking: formatBookingForViewer(booking, req.user.id, req.user.role) });
};

async function createSingleBookingInternal({ itemId, startTime, durationHours, borrower, io, needRequestItemId }) {
    const hours = Number(durationHours);
    if (!ALLOWED_DURATIONS_HOURS.includes(hours)) {
        throw new AppError(`Booking duration must be one of ${ALLOWED_DURATIONS_HOURS.join(", ")} hours.`, 400);
    }

    const start = startTime ? new Date(startTime) : new Date(Date.now() + 15 * 60 * 1000);
    if (Number.isNaN(start.getTime())) {
        throw new AppError("Invalid pickup start time.", 400);
    }
    if (start.getTime() < Date.now() - 15 * 60 * 1000) {
        throw new AppError("Pickup start time cannot be in the past.", 400);
    }
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
        const item = await tx.item.findUnique({ where: { id: itemId } });
        if (!item || !item.isActive || item.isArchived) {
            throw new AppError("This item is currently unavailable for booking.", 404);
        }
        if (item.ownerId === borrower.id) {
            throw new AppError("You cannot book your own listing.", 400);
        }

        const overlapping = await tx.booking.findFirst({
            where: {
                itemId: item.id,
                status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] },
                startTime: { lt: end },
                endTime: { gt: start },
            },
        });
        if (overlapping) {
            throw new AppError(
                `Double-booking prevented: "${item.title}" is already booked during that time slot.`,
                409
            );
        }

        const pricing = calculateBookingPricing(item, hours);
        const booking = await tx.booking.create({
            data: {
                itemId: item.id,
                borrowerId: borrower.id,
                lenderId: item.ownerId,
                startTime: start,
                endTime: end,
                durationHours: pricing.durationHours,
                rentalAmount: pricing.rentalAmount,
                commissionAmount: pricing.commissionAmount,
                totalAmount: pricing.totalAmount,
                depositAmount: pricing.depositAmount,
                status: "REQUESTED",
                pickupPin: generatePin(),
                returnPin: generatePin(),
            },
            include: bookingInclude,
        });

        if (needRequestItemId) {
            await tx.needRequestItem.updateMany({
                where: { id: needRequestItemId },
                data: { bookingId: booking.id, matchedItemId: item.id },
            });
        }

        return booking;
    });

    await createAndEmitNotification(io, {
        userId: created.lenderId,
        title: "New Booking Request",
        body: `${borrower.fullName} requested "${created.item.title}" for ${hours} hours (₹${created.totalAmount}).`,
        type: "BOOKING_REQUEST",
        link: "/orders",
    });

    return created;
}

export const createBooking = async (req, res) => {
    const { itemId, startTime, durationHours = 24, needRequestItemId } = req.body || {};
    if (!itemId) throw new AppError("itemId is required.", 400);

    const created = await createSingleBookingInternal({
        itemId,
        startTime,
        durationHours,
        borrower: req.user,
        io: req.io,
        needRequestItemId,
    });

    res.status(201).json({
        message: "Booking request sent to the owner.",
        booking: formatBookingForViewer(created, req.user.id, req.user.role),
    });
};

export const createBatchBookings = async (req, res) => {
    const entries = Array.isArray(req.body?.items) ? req.body.items : [];
    if (entries.length === 0) throw new AppError("Cart is empty.", 400);

    const bookings = [];
    for (const entry of entries.slice(0, 10)) {
        const b = await createSingleBookingInternal({
            itemId: entry.itemId,
            startTime: entry.startTime,
            durationHours: entry.durationHours || 24,
            borrower: req.user,
            io: req.io,
            needRequestItemId: entry.needRequestItemId,
        });
        bookings.push(formatBookingForViewer(b, req.user.id, req.user.role));
    }

    res.status(201).json({
        message: `${bookings.length} booking request(s) submitted.`,
        bookings,
    });
};

export const approveBooking = async (req, res) => {
    const { id } = req.params;

    const updated = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({ where: { id }, include: { item: true } });
        if (!booking) throw new AppError("Booking not found.", 404);
        if (booking.lenderId !== req.user.id && req.user.role !== "ADMIN") {
            throw new AppError("Only the item owner can approve this booking.", 403);
        }
        if (booking.status !== "REQUESTED") {
            throw new AppError(`Cannot approve a booking with status ${booking.status}.`, 400);
        }

        const overlapping = await tx.booking.findFirst({
            where: {
                id: { not: booking.id },
                itemId: booking.itemId,
                status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] },
                startTime: { lt: booking.endTime },
                endTime: { gt: booking.startTime },
            },
        });
        if (overlapping) {
            throw new AppError(
                "Another approved or active booking already occupies this time window.",
                409
            );
        }

        return tx.booking.update({
            where: { id },
            data: { status: "APPROVED", statusReason: null },
            include: bookingInclude,
        });
    });

    await createAndEmitNotification(req.io, {
        userId: updated.borrowerId,
        title: `Booking Approved: ${updated.item.title}`,
        body: `${updated.lender.fullName} approved your request! Your Pickup PIN is ${updated.pickupPin}.`,
        type: "BOOKING_APPROVED",
        link: "/orders",
    });

    res.json({
        message: "Booking approved.",
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};

export const declineBooking = async (req, res) => {
    const { id } = req.params;
    const reason = String(req.body?.reason || "Declined by owner").trim().slice(0, 200);

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.lenderId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("Only the item owner can decline this booking.", 403);
    }
    if (booking.status !== "REQUESTED") {
        throw new AppError(`Cannot decline a booking with status ${booking.status}.`, 400);
    }

    const updated = await prisma.booking.update({
        where: { id },
        data: { status: "CANCELLED", statusReason: reason },
        include: bookingInclude,
    });

    await createAndEmitNotification(req.io, {
        userId: updated.borrowerId,
        title: `Booking Declined: ${updated.item.title}`,
        body: `Your request was declined (${reason}).`,
        type: "BOOKING_DECLINED",
        link: "/orders",
    });

    res.json({
        message: "Booking declined.",
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};

export const cancelBooking = async (req, res) => {
    const { id } = req.params;
    const reason = String(req.body?.reason || "Cancelled by user").trim().slice(0, 200);

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (
        booking.borrowerId !== req.user.id &&
        booking.lenderId !== req.user.id &&
        req.user.role !== "ADMIN"
    ) {
        throw new AppError("Forbidden.", 403);
    }
    if (!["REQUESTED", "APPROVED"].includes(booking.status)) {
        throw new AppError("Only requested or approved bookings before pickup can be cancelled.", 400);
    }

    const updated = await prisma.booking.update({
        where: { id },
        data: { status: "CANCELLED", statusReason: reason },
        include: bookingInclude,
    });

    const notifyUserId = req.user.id === booking.borrowerId ? booking.lenderId : booking.borrowerId;
    await createAndEmitNotification(req.io, {
        userId: notifyUserId,
        title: `Booking Cancelled: ${updated.item.title}`,
        body: `${req.user.fullName} cancelled the booking (${reason}).`,
        type: "BOOKING_CANCELLED",
        link: "/orders",
    });

    res.json({
        message: "Booking cancelled.",
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};

export const confirmPickup = async (req, res) => {
    const { id } = req.params;
    const { pin, conditionNotes = "" } = req.body || {};

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.lenderId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("Only the item owner (lender) can confirm pickup with the borrower's PIN.", 403);
    }
    if (booking.status !== "APPROVED") {
        throw new AppError("Booking must be APPROVED before confirming pickup.", 400);
    }
    if (String(pin || "").trim() !== booking.pickupPin) {
        throw new AppError("Invalid 4-digit Pickup PIN. Ask the borrower for their Pickup PIN.", 400);
    }

    const uploaded = await finalizeUploadedFiles(req.files || [], { folder: "evidence", isPrivate: false });
    const cleanNotes = String(conditionNotes || "").trim().slice(0, 500) || "Item verified in good condition at pickup.";

    const updated = await prisma.booking.update({
        where: { id },
        data: {
            status: "ACTIVE",
            beforePhotos: [...booking.beforePhotos, ...uploaded],
            pickupConditionNotes: cleanNotes,
        },
        include: bookingInclude,
    });

    await createAndEmitNotification(req.io, {
        userId: updated.borrowerId,
        title: `Pickup Verified: ${updated.item.title}`,
        body: `Rental is now ACTIVE! Return by ${new Date(updated.endTime).toLocaleString()}. Return PIN: ${updated.returnPin}.`,
        type: "BOOKING_ACTIVE",
        link: "/orders",
    });

    res.json({
        message: "Pickup confirmed! Rental is now ACTIVE.",
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};

export const confirmReturn = async (req, res) => {
    const { id } = req.params;
    const { pin, conditionNotes = "" } = req.body || {};

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.lenderId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("Only the item owner (lender) can confirm return with the borrower's Return PIN.", 403);
    }
    if (!["ACTIVE", "OVERDUE"].includes(booking.status)) {
        throw new AppError("Only ACTIVE or OVERDUE bookings can be marked as returned.", 400);
    }
    if (String(pin || "").trim() !== booking.returnPin) {
        throw new AppError("Invalid 4-digit Return PIN. Ask the borrower for their Return PIN.", 400);
    }

    const uploaded = await finalizeUploadedFiles(req.files || [], { folder: "evidence", isPrivate: false });
    const allAfterPhotos = [...booking.afterPhotos, ...uploaded];
    const cleanReturnNotes =
        String(conditionNotes || "").trim().slice(0, 500) ||
        "Item returned in expected condition.";

    const beforeImages = booking.beforePhotos.map(readImageAsBase64).filter(Boolean);
    const afterImages = allAfterPhotos.map(readImageAsBase64).filter(Boolean);

    const aiCondition = await analyzeBookingCondition({
        itemTitle: booking.item.title,
        conditionBaseline: booking.item.condition,
        pickupNotes: booking.pickupConditionNotes || "",
        returnNotes: cleanReturnNotes,
        beforeImages,
        afterImages,
    });

    const returnedAt = new Date();

    const updated = await prisma.$transaction(async (tx) => {
        const resBooking = await tx.booking.update({
            where: { id },
            data: {
                status: "RETURNED",
                afterPhotos: allAfterPhotos,
                returnConditionNotes: cleanReturnNotes,
                aiConditionReport: JSON.stringify(aiCondition),
                actualReturnedAt: returnedAt,
            },
            include: bookingInclude,
        });

        // Recalculate borrower's completedCount & onTimeReturnRate
        const borrowerReturned = await tx.booking.findMany({
            where: { borrowerId: booking.borrowerId, status: "RETURNED" },
            select: { endTime: true, actualReturnedAt: true },
        });
        const totalDone = borrowerReturned.length;
        const onTimeDone = borrowerReturned.filter((b) => {
            if (!b.actualReturnedAt) return true;
            const graceLimit = new Date(b.endTime.getTime() + 15 * 60 * 1000);
            return b.actualReturnedAt <= graceLimit;
        }).length;
        const onTimeRate = totalDone > 0 ? Number(((onTimeDone / totalDone) * 100).toFixed(1)) : 100.0;

        await tx.user.update({
            where: { id: booking.borrowerId },
            data: {
                completedCount: { increment: 1 },
                onTimeReturnRate: onTimeRate,
            },
        });

        await tx.user.update({
            where: { id: booking.lenderId },
            data: { completedCount: { increment: 1 } },
        });

        return resBooking;
    });

    await createAndEmitNotification(req.io, {
        userId: updated.borrowerId,
        title: `Return Confirmed: ${updated.item.title}`,
        body: `AI Condition Score: ${aiCondition.integrityScore}/100 (${aiCondition.status}). Please leave a review!`,
        type: "BOOKING_RETURNED",
        link: "/orders",
    });

    res.json({
        message: "Return confirmed and condition report analyzed.",
        aiConditionReport: aiCondition,
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};

export const requestExtension = async (req, res) => {
    const { id } = req.params;
    const extraHours = Number(req.body?.extraHours || 2);
    if (![2, 4, 6, 24].includes(extraHours)) {
        throw new AppError("Extension hours must be 2, 4, 6, or 24.", 400);
    }

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.borrowerId !== req.user.id) {
        throw new AppError("Only the borrower can request an extension.", 403);
    }
    if (!["ACTIVE", "OVERDUE"].includes(booking.status)) {
        throw new AppError("Extensions can only be requested on ACTIVE bookings.", 400);
    }

    const requestedEndTime = new Date(booking.endTime.getTime() + extraHours * 60 * 60 * 1000);
    const conflict = await prisma.booking.findFirst({
        where: {
            id: { not: booking.id },
            itemId: booking.itemId,
            status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] },
            startTime: { lt: requestedEndTime },
            endTime: { gt: booking.endTime },
        },
    });
    if (conflict) {
        throw new AppError("Cannot extend: another student already booked this item right after your slot.", 409);
    }

    const extraPricing = calculateBookingPricing(booking.item, extraHours);
    const ext = await prisma.extensionRequest.create({
        data: {
            bookingId: booking.id,
            requestedEndTime,
            extraCharge: extraPricing.totalAmount,
            status: "PENDING",
        },
    });

    await createAndEmitNotification(req.io, {
        userId: booking.lenderId,
        title: "Extension Requested",
        body: `${req.user.fullName} requested +${extraHours}h extension for "${booking.item.title}" (+₹${extraPricing.totalAmount}).`,
        type: "EXTENSION_REQUEST",
        link: "/orders",
    });

    res.status(201).json({ message: "Extension request sent to owner.", extension: ext });
};

export const respondExtension = async (req, res) => {
    const { id, extId } = req.params;
    const action = String(req.body?.action || "").toUpperCase();
    if (!["APPROVED", "REJECTED"].includes(action)) {
        throw new AppError("action must be APPROVED or REJECTED.", 400);
    }

    const booking = await prisma.booking.findUnique({ where: { id }, include: { item: true } });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.lenderId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("Only the item owner can respond to extensions.", 403);
    }

    const ext = await prisma.extensionRequest.findUnique({ where: { id: extId } });
    if (!ext || ext.bookingId !== id || ext.status !== "PENDING") {
        throw new AppError("Pending extension request not found.", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
        await tx.extensionRequest.update({
            where: { id: extId },
            data: { status: action },
        });

        if (action === "APPROVED") {
            const extraHours = Math.max(
                1,
                Math.round((ext.requestedEndTime.getTime() - booking.endTime.getTime()) / 3600000)
            );
            return tx.booking.update({
                where: { id },
                data: {
                    endTime: ext.requestedEndTime,
                    durationHours: booking.durationHours + extraHours,
                    totalAmount: booking.totalAmount + ext.extraCharge,
                    status: "ACTIVE",
                    reminder2hSent: false,
                    reminder30mSent: false,
                },
                include: bookingInclude,
            });
        }
        return tx.booking.findUnique({ where: { id }, include: bookingInclude });
    });

    await createAndEmitNotification(req.io, {
        userId: booking.borrowerId,
        title: `Extension ${action === "APPROVED" ? "Approved" : "Declined"}`,
        body:
            action === "APPROVED"
                ? `Your return deadline for "${booking.item.title}" was extended to ${new Date(ext.requestedEndTime).toLocaleString()}.`
                : `Your extension request for "${booking.item.title}" was declined.`,
        type: "EXTENSION_RESPONSE",
        link: "/orders",
    });

    res.json({
        message: `Extension ${action.toLowerCase()}.`,
        booking: formatBookingForViewer(updated, req.user.id, req.user.role),
    });
};
