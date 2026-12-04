import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { createAndEmitNotification } from "../utils/notifications.js";

export const listThreads = async (req, res) => {
    const bookings = await prisma.booking.findMany({
        where: {
            OR: [{ borrowerId: req.user.id }, { lenderId: req.user.id }],
        },
        orderBy: { createdAt: "desc" },
        include: {
            item: {
                select: { id: true, title: true, images: true, pickupLocation: true },
            },
            borrower: {
                select: { id: true, fullName: true, department: true, avgRating: true },
            },
            lender: {
                select: { id: true, fullName: true, department: true, avgRating: true },
            },
            messages: {
                orderBy: { createdAt: "desc" },
                take: 1,
            },
            _count: {
                select: {
                    messages: {
                        where: { senderId: { not: req.user.id }, isRead: false },
                    },
                },
            },
        },
    });

    const threads = bookings.map((b) => {
        const isBorrower = b.borrowerId === req.user.id;
        const peer = isBorrower ? b.lender : b.borrower;
        const initials = (peer?.fullName || "ST")
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

        return {
            bookingId: b.id,
            status: b.status,
            roleInBooking: isBorrower ? "borrower" : "lender",
            peer,
            initials,
            item: b.item,
            startTime: b.startTime,
            endTime: b.endTime,
            pickupPin: isBorrower && ["APPROVED", "ACTIVE"].includes(b.status) ? b.pickupPin : null,
            returnPin: isBorrower && ["ACTIVE", "OVERDUE"].includes(b.status) ? b.returnPin : null,
            unreadCount: b._count?.messages || 0,
            lastMessage: b.messages[0] || null,
        };
    });

    res.json({ threads });
};

export const getBookingMessages = async (req, res) => {
    const { bookingId } = req.params;
    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
            item: { select: { id: true, title: true, pickupLocation: true, images: true } },
            borrower: { select: { id: true, fullName: true } },
            lender: { select: { id: true, fullName: true } },
        },
    });
    if (!booking) throw new AppError("Booking conversation not found.", 404);
    if (
        booking.borrowerId !== req.user.id &&
        booking.lenderId !== req.user.id &&
        req.user.role !== "ADMIN"
    ) {
        throw new AppError("Forbidden.", 403);
    }

    // Mark incoming messages read
    await prisma.message.updateMany({
        where: {
            bookingId,
            senderId: { not: req.user.id },
            isRead: false,
        },
        data: { isRead: true },
    });

    const messages = await prisma.message.findMany({
        where: { bookingId },
        orderBy: { createdAt: "asc" },
    });

    res.json({ booking, messages });
};

export const sendBookingMessage = async (req, res) => {
    const { bookingId } = req.params;
    const content = String(req.body?.content || "").trim();
    if (!content || content.length > 500) {
        throw new AppError("Message content must be between 1 and 500 characters.", 400);
    }

    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { item: { select: { title: true } } },
    });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.borrowerId !== req.user.id && booking.lenderId !== req.user.id) {
        throw new AppError("Forbidden.", 403);
    }

    const message = await prisma.message.create({
        data: {
            bookingId,
            senderId: req.user.id,
            content,
            isRead: false,
        },
    });

    const payload = {
        ...message,
        senderName: req.user.fullName,
    };

    if (req.io) {
        req.io.to(`booking_${bookingId}`).emit("receive_message", payload);
    }

    const recipientId = req.user.id === booking.borrowerId ? booking.lenderId : booking.borrowerId;
    await createAndEmitNotification(req.io, {
        userId: recipientId,
        title: `Message from ${req.user.fullName}`,
        body: `${booking.item.title}: "${content.slice(0, 80)}"`,
        type: "CHAT_MESSAGE",
        link: `/chat?bookingId=${bookingId}`,
    });

    res.status(201).json({ message: payload });
};
