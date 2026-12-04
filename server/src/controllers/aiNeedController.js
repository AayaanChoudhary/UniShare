import fs from "fs";
import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { requireRole } from "../middleware/roleCheck.js";
import {
    analyzeDisputeForAdmin,
    campusAssistantChat,
    draftListingWithAi,
    generateDemandRadarInsights,
    generateTrustProfileSummary,
    parseAndMatchNeedRequest,
    smartSearchItems,
    suggestChatReplies,
} from "../services/aiService.js";
import { createAndEmitNotification } from "../utils/notifications.js";

const itemIncludeForMatch = {
    owner: {
        select: {
            id: true,
            fullName: true,
            department: true,
            academicYear: true,
            avgRating: true,
            onTimeReturnRate: true,
            completedCount: true,
        },
    },
    bookings: {
        where: { status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] } },
        select: { id: true, startTime: true, endTime: true, status: true },
    },
};

async function hydrateNeedRequests(needList) {
    const itemIds = new Set();
    for (const n of needList) {
        for (const ni of n.items || []) {
            if (ni.matchedItemId) itemIds.add(ni.matchedItemId);
        }
    }

    const matchedItems = itemIds.size > 0
        ? await prisma.item.findMany({
              where: { id: { in: Array.from(itemIds) } },
              include: {
                  owner: {
                      select: {
                          id: true,
                          fullName: true,
                          avgRating: true,
                          onTimeReturnRate: true,
                      },
                  },
              },
          })
        : [];
    const byId = new Map(matchedItems.map((i) => [i.id, i]));

    return needList.map((n) => ({
        ...n,
        items: (n.items || []).map((ni) => ({
            ...ni,
            matchedItem: ni.matchedItemId ? byId.get(ni.matchedItemId) || null : null,
        })),
    }));
}

export const listNeeds = async (req, res) => {
    const mineOnly = req.query.mine === "true";
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : null;

    const where = {};
    if (mineOnly) where.requesterId = req.user.id;
    if (statusFilter && ["UNMATCHED", "PARTIAL", "COMPLETE"].includes(statusFilter)) {
        where.matchStatus = statusFilter;
    }

    const needs = await prisma.needRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
            requester: {
                select: {
                    id: true,
                    fullName: true,
                    department: true,
                    academicYear: true,
                    avgRating: true,
                    verificationStatus: true,
                },
            },
            items: true,
        },
    });

    const hydrated = await hydrateNeedRequests(needs);
    res.json({ needs: hydrated });
};

export const createNeedRequest = async (req, res) => {
    const {
        rawPrompt,
        maxBudget,
        neededBy,
        useAi = true,
    } = req.body || {};

    const cleanPrompt = String(rawPrompt || "").trim();
    if (cleanPrompt.length < 6 || cleanPrompt.length > 500) {
        throw new AppError("Please describe what you need (6 to 500 characters).", 400);
    }

    const targetDate = neededBy ? new Date(neededBy) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    if (Number.isNaN(targetDate.getTime())) {
        throw new AppError("Invalid neededBy date.", 400);
    }

    const activeItems = await prisma.item.findMany({
        where: { isActive: true, isArchived: false },
        include: itemIncludeForMatch,
    });

    const parsed = await parseAndMatchNeedRequest({
        rawPrompt: cleanPrompt,
        maxBudget: maxBudget !== undefined && maxBudget !== "" ? Number(maxBudget) : null,
        neededBy: targetDate,
        availableItems: activeItems,
        requesterId: req.user.id,
        useAi: Boolean(useAi),
    });

    const created = await prisma.needRequest.create({
        data: {
            requesterId: req.user.id,
            rawPrompt: cleanPrompt,
            maxBudget: parsed.maxBudget,
            neededBy: targetDate,
            category: parsed.primaryCategory,
            aiParsedSummary: parsed.aiParsedSummary,
            parsedByAi: Boolean(parsed.parsedByAi),
            matchStatus: parsed.matchStatus,
            items: {
                create: parsed.items.map((item) => ({
                    itemName: item.itemName,
                    category: item.category || parsed.primaryCategory,
                    quantity: item.quantity || 1,
                    matchedItemId: item.matchedItemId || null,
                    matchScore: item.matchScore || 0,
                    matchReason: item.matchReason || null,
                })),
            },
        },
        include: {
            requester: {
                select: {
                    id: true,
                    fullName: true,
                    department: true,
                    academicYear: true,
                    avgRating: true,
                    verificationStatus: true,
                },
            },
            items: true,
        },
    });

    // Notify matched item owners (or category peers) gently
    const notifiedOwners = new Set();
    for (const ni of parsed.items) {
        if (ni.matchedItem?.ownerId && ni.matchedItem.ownerId !== req.user.id && !notifiedOwners.has(ni.matchedItem.ownerId)) {
            notifiedOwners.add(ni.matchedItem.ownerId);
            await createAndEmitNotification(req.io, {
                userId: ni.matchedItem.ownerId,
                title: "Campus Need Match Found!",
                body: `${req.user.fullName} is looking for "${ni.itemName}" matching your "${ni.matchedItem.title}".`,
                type: "NEED_MATCH",
                link: "/needs",
            });
        }
    }

    const [hydrated] = await hydrateNeedRequests([created]);
    res.status(201).json({
        message: "Need request posted and matched against live campus gear.",
        need: hydrated,
        aiPowered: Boolean(parsed.aiPowered),
    });
};

export const rematchNeedRequest = async (req, res) => {
    const { id } = req.params;
    const useAi = req.body?.useAi !== false;

    const existing = await prisma.needRequest.findUnique({
        where: { id },
        include: { items: true },
    });
    if (!existing) throw new AppError("Need request not found.", 404);
    if (existing.requesterId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("Only the requester can rematch this request.", 403);
    }

    const activeItems = await prisma.item.findMany({
        where: { isActive: true, isArchived: false },
        include: itemIncludeForMatch,
    });

    const parsed = await parseAndMatchNeedRequest({
        rawPrompt: existing.rawPrompt,
        maxBudget: existing.maxBudget,
        neededBy: existing.neededBy,
        availableItems: activeItems,
        requesterId: existing.requesterId,
        useAi,
    });

    await prisma.$transaction(async (tx) => {
        await tx.needRequestItem.deleteMany({ where: { needRequestId: id } });
        await tx.needRequest.update({
            where: { id },
            data: {
                matchStatus: parsed.matchStatus,
                aiParsedSummary: parsed.aiParsedSummary,
                parsedByAi: Boolean(parsed.parsedByAi),
                items: {
                    create: parsed.items.map((item) => ({
                        itemName: item.itemName,
                        category: item.category || existing.category,
                        quantity: item.quantity || 1,
                        matchedItemId: item.matchedItemId || null,
                        matchScore: item.matchScore || 0,
                        matchReason: item.matchReason || null,
                    })),
                },
            },
        });
    });

    const refreshed = await prisma.needRequest.findUnique({
        where: { id },
        include: {
            requester: {
                select: {
                    id: true,
                    fullName: true,
                    department: true,
                    academicYear: true,
                    avgRating: true,
                    verificationStatus: true,
                },
            },
            items: true,
        },
    });
    const [hydrated] = await hydrateNeedRequests([refreshed]);
    res.json({ need: hydrated, aiPowered: Boolean(parsed.aiPowered) });
};

export const fulfillNeedItem = async (req, res) => {
    const { id } = req.params;
    const { needItemId, itemId } = req.body || {};
    if (!needItemId || !itemId) {
        throw new AppError("needItemId and itemId are required.", 400);
    }

    const need = await prisma.needRequest.findUnique({
        where: { id },
        include: { items: true },
    });
    if (!need) throw new AppError("Need request not found.", 404);

    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item || !item.isActive || item.isArchived) {
        throw new AppError("Selected item is unavailable.", 400);
    }
    if (item.ownerId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("You can only fulfill with your own active listing.", 403);
    }

    await prisma.needRequestItem.update({
        where: { id: needItemId },
        data: {
            matchedItemId: item.id,
            matchScore: 1.0,
            matchReason: `Offered directly by ${req.user.fullName} (₹${item.price}/day)`,
        },
    });

    const allNeedItems = await prisma.needRequestItem.findMany({ where: { needRequestId: id } });
    const matchedCount = allNeedItems.filter((ni) => Boolean(ni.matchedItemId)).length;
    const matchStatus =
        matchedCount === 0 ? "UNMATCHED" : matchedCount === allNeedItems.length ? "COMPLETE" : "PARTIAL";

    await prisma.needRequest.update({ where: { id }, data: { matchStatus } });

    await createAndEmitNotification(req.io, {
        userId: need.requesterId,
        title: "Peer Offered an Item!",
        body: `${req.user.fullName} offered "${item.title}" for your need request.`,
        type: "NEED_OFFER",
        link: `/items/${item.id}`,
    });

    const refreshed = await prisma.needRequest.findUnique({
        where: { id },
        include: {
            requester: { select: { id: true, fullName: true, department: true, academicYear: true } },
            items: true,
        },
    });
    const [hydrated] = await hydrateNeedRequests([refreshed]);
    res.json({ message: "Offer linked to need request.", need: hydrated });
};

export const listingAssist = async (req, res) => {
    const promptText = req.body?.prompt || req.body?.notes || "";
    let imageBase64 = req.body?.imageBase64 || null;
    let mimeType = req.body?.mimeType || "image/jpeg";

    if (req.file) {
        if (req.file.buffer) {
            imageBase64 = req.file.buffer.toString("base64");
        } else if (req.file.path && fs.existsSync(req.file.path)) {
            imageBase64 = fs.readFileSync(req.file.path).toString("base64");
            fs.unlink(req.file.path, () => {});
        }
        mimeType = req.file.mimetype || mimeType;
    } else if (typeof imageBase64 === "string" && imageBase64.startsWith("data:")) {
        const m = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (m) {
            mimeType = m[1];
            imageBase64 = m[2];
        }
    }

    if (!imageBase64 && !String(promptText).trim()) {
        throw new AppError("Please upload an item photo or enter a short description.", 400);
    }

    const dbCategories = await prisma.category.findMany({
        where: { isActive: true },
        select: { name: true },
    });
    const categories = dbCategories.map((c) => c.name);

    const draft = await draftListingWithAi({
        imageBase64,
        mimeType,
        promptText,
        categories,
    });

    res.json({ draft });
};

export const smartSearch = async (req, res) => {
    const query = String(req.body?.query || "").trim();
    const category = req.body?.category ? String(req.body.category) : null;

    const where = { isActive: true, isArchived: false };
    if (category && category !== "All Items") {
        where.category = category;
    }

    const items = await prisma.item.findMany({
        where,
        include: {
            owner: {
                select: {
                    id: true,
                    fullName: true,
                    department: true,
                    academicYear: true,
                    avgRating: true,
                    completedCount: true,
                    onTimeReturnRate: true,
                },
            },
        },
        orderBy: { createdAt: "desc" },
    });

    const data = await smartSearchItems({ query, items });
    res.json(data);
};

export const assistantChat = async (req, res) => {
    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!message) {
        throw new AppError("Please enter a question for the UniShare AI Concierge.", 400);
    }

    const [items, userBookings] = await Promise.all([
        prisma.item.findMany({
            where: { isActive: true, isArchived: false },
            include: {
                owner: { select: { id: true, fullName: true, avgRating: true, onTimeReturnRate: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 40,
        }),
        prisma.booking.findMany({
            where: {
                OR: [{ borrowerId: req.user.id }, { lenderId: req.user.id }],
                status: { in: ["REQUESTED", "APPROVED", "ACTIVE", "OVERDUE"] },
            },
            include: { item: { select: { id: true, title: true } } },
            take: 5,
        }),
    ]);

    const response = await campusAssistantChat({
        message,
        history,
        user: req.user,
        items,
        userBookings,
    });

    res.json(response);
};

export const getDemandRadar = async (_req, res) => {
    const [needs, items, bookings] = await Promise.all([
        prisma.needRequest.findMany({
            orderBy: { createdAt: "desc" },
            take: 60,
            include: { items: true },
        }),
        prisma.item.findMany({
            where: { isActive: true, isArchived: false },
            select: { id: true, category: true, price: true },
        }),
        prisma.booking.findMany({
            orderBy: { createdAt: "desc" },
            take: 60,
            select: { id: true, status: true, totalAmount: true },
        }),
    ]);

    const radar = await generateDemandRadarInsights({ needs, items, bookings });
    res.json(radar);
};

export const getChatSuggestions = async (req, res) => {
    const { bookingId } = req.body || {};
    if (!bookingId) throw new AppError("bookingId is required.", 400);

    const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
            item: true,
            messages: { orderBy: { createdAt: "desc" }, take: 8 },
        },
    });
    if (!booking) throw new AppError("Booking not found.", 404);
    if (booking.borrowerId !== req.user.id && booking.lenderId !== req.user.id) {
        throw new AppError("Forbidden.", 403);
    }

    const suggestions = await suggestChatReplies({
        booking,
        recentMessages: [...booking.messages].reverse(),
        isLender: booking.lenderId === req.user.id,
    });

    res.json(suggestions);
};

export const getTrustSummary = async (req, res) => {
    const targetId = req.params.userId === "me" ? req.user.id : req.params.userId;
    const user = await prisma.user.findUnique({
        where: { id: targetId },
        select: {
            id: true,
            fullName: true,
            university: true,
            department: true,
            academicYear: true,
            verificationStatus: true,
            avgRating: true,
            completedCount: true,
            onTimeReturnRate: true,
        },
    });
    if (!user) throw new AppError("User not found.", 404);

    const reviews = await prisma.review.findMany({
        where: { targetUserId: targetId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { rating: true, comment: true },
    });

    const trust = await generateTrustProfileSummary({ user, reviews });
    res.json(trust);
};

export const analyzeDisputeAdmin = [
    requireRole("ADMIN"),
    async (req, res) => {
        const { disputeId } = req.params;
        const dispute = await prisma.dispute.findUnique({
            where: { id: disputeId },
            include: {
                booking: {
                    include: {
                        item: true,
                        borrower: { select: { id: true, fullName: true, avgRating: true, onTimeReturnRate: true, completedCount: true } },
                        lender: { select: { id: true, fullName: true, avgRating: true, onTimeReturnRate: true, completedCount: true } },
                    },
                },
            },
        });
        if (!dispute) throw new AppError("Dispute not found.", 404);

        const analysis = await analyzeDisputeForAdmin({ dispute, booking: dispute.booking });
        await prisma.dispute.update({
            where: { id: disputeId },
            data: { aiAnalysis: JSON.stringify(analysis) },
        });
        res.json({ analysis });
    },
];
