import { prisma } from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { finalizeUploadedFiles } from "../middleware/upload.js";

const ownerPublicSelect = {
    id: true,
    fullName: true,
    university: true,
    department: true,
    academicYear: true,
    verificationStatus: true,
    avgRating: true,
    completedCount: true,
    onTimeReturnRate: true,
};

export const listCategories = async (_req, res) => {
    const [categories, counts] = await Promise.all([
        prisma.category.findMany({
            where: { isActive: true },
            orderBy: { name: "asc" },
        }),
        prisma.item.groupBy({
            by: ["category"],
            where: { isActive: true, isArchived: false },
            _count: { id: true },
        }),
    ]);

    const countMap = new Map(counts.map((c) => [c.category, c._count.id]));
    res.json({
        categories: categories.map((c) => ({
            ...c,
            itemCount: countMap.get(c.name) || 0,
        })),
    });
};

export const listItems = async (req, res) => {
    const {
        search = "",
        category = "",
        condition = "",
        pricingType = "",
        minPrice,
        maxPrice,
        mine,
        includeArchived,
        sort = "newest",
    } = req.query;

    const where = {};

    if (mine === "true" && req.user) {
        where.ownerId = req.user.id;
        if (includeArchived !== "true") {
            where.isArchived = false;
        }
    } else {
        where.isActive = true;
        where.isArchived = false;
    }

    if (category && category !== "All Items" && category !== "All Gear") {
        where.category = String(category);
    }
    if (condition && condition !== "All") {
        where.condition = String(condition);
    }
    if (pricingType && ["HOURLY", "DAILY"].includes(String(pricingType).toUpperCase())) {
        where.pricingType = String(pricingType).toUpperCase();
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        where.price = {};
        if (minPrice !== undefined && minPrice !== "") where.price.gte = Number(minPrice);
        if (maxPrice !== undefined && maxPrice !== "") where.price.lte = Number(maxPrice);
    }

    const q = String(search || "").trim();
    if (q) {
        where.OR = [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { pickupLocation: { contains: q, mode: "insensitive" } },
            { tags: { has: q.toLowerCase() } },
            { owner: { fullName: { contains: q, mode: "insensitive" } } },
        ];
    }

    let orderBy = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "rating") orderBy = { owner: { avgRating: "desc" } };

    const items = await prisma.item.findMany({
        where,
        orderBy,
        include: {
            owner: { select: ownerPublicSelect },
            _count: { select: { bookings: true } },
        },
    });

    res.json({ items });
};

export const getItem = async (req, res) => {
    const { id } = req.params;
    const item = await prisma.item.findUnique({
        where: { id },
        include: {
            owner: { select: ownerPublicSelect },
            bookings: {
                where: {
                    status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] },
                    endTime: { gte: new Date() },
                },
                select: {
                    id: true,
                    startTime: true,
                    endTime: true,
                    status: true,
                },
                orderBy: { startTime: "asc" },
            },
        },
    });

    if (!item) throw new AppError("Listing not found.", 404);

    const reviews = await prisma.review.findMany({
        where: { targetUserId: item.ownerId },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: {
            reviewer: { select: { id: true, fullName: true, department: true } },
            booking: { select: { item: { select: { title: true } } } },
        },
    });

    res.json({ item, ownerReviews: reviews });
};

export const createItem = async (req, res) => {
    const {
        title,
        description,
        category,
        condition,
        pricingType = "DAILY",
        price = 0,
        securityDeposit = 0,
        pickupLocation,
        tags,
        aiSummary,
        existingImages,
    } = req.body || {};

    const cleanTitle = String(title || "").trim();
    const cleanDesc = String(description || "").trim();
    const cleanCat = String(category || "").trim();
    const cleanCond = String(condition || "").trim();
    const cleanLocation = String(pickupLocation || "").trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 80) {
        throw new AppError("Title must be between 3 and 80 characters.", 400);
    }
    if (cleanDesc.length < 5 || cleanDesc.length > 600) {
        throw new AppError("Description must be between 5 and 600 characters.", 400);
    }
    if (!cleanCat) throw new AppError("Category is required.", 400);
    if (!cleanCond) throw new AppError("Condition is required.", 400);
    if (cleanLocation.length < 2 || cleanLocation.length > 80) {
        throw new AppError("Pickup location must be between 2 and 80 characters.", 400);
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 5) {
        throw new AppError("Rental price must be at least ₹5.", 400);
    }
    const numericDeposit = Math.max(0, Number(securityDeposit) || 0);
    const cleanPricingType = String(pricingType).toUpperCase() === "HOURLY" ? "HOURLY" : "DAILY";

    const uploadedUrls = await finalizeUploadedFiles(req.files || [], { folder: "items", isPrivate: false });
    let extraImages = [];
    if (Array.isArray(existingImages)) {
        extraImages = existingImages.filter((u) => typeof u === "string" && u.trim());
    } else if (typeof existingImages === "string" && existingImages.trim()) {
        try {
            const parsed = JSON.parse(existingImages);
            if (Array.isArray(parsed)) extraImages = parsed.filter(Boolean);
        } catch {
            extraImages = [existingImages.trim()];
        }
    }

    let parsedTags = [];
    if (Array.isArray(tags)) {
        parsedTags = tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
    } else if (typeof tags === "string" && tags.trim()) {
        try {
            const maybeArr = JSON.parse(tags);
            if (Array.isArray(maybeArr)) parsedTags = maybeArr.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
            else parsedTags = tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
        } catch {
            parsedTags = tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
        }
    }

    const created = await prisma.item.create({
        data: {
            ownerId: req.user.id,
            title: cleanTitle,
            description: cleanDesc,
            category: cleanCat,
            condition: cleanCond,
            images: [...uploadedUrls, ...extraImages],
            tags: parsedTags.slice(0, 10),
            aiSummary: aiSummary ? String(aiSummary).slice(0, 300) : null,
            pricingType: cleanPricingType,
            price: numericPrice,
            securityDeposit: numericDeposit,
            pickupLocation: cleanLocation,
            isActive: true,
            isArchived: false,
        },
        include: { owner: { select: ownerPublicSelect } },
    });

    res.status(201).json({ message: "Listing published successfully.", item: created });
};

export const updateItem = async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.item.findUnique({ where: { id } });
    if (!existing) throw new AppError("Listing not found.", 404);
    if (existing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("You can only edit your own listings.", 403);
    }

    const {
        title,
        description,
        category,
        condition,
        pricingType,
        price,
        securityDeposit,
        pickupLocation,
        isActive,
        isArchived,
        tags,
        keepImages,
    } = req.body || {};

    const data = {};
    if (title !== undefined) {
        const clean = String(title).trim();
        if (clean.length < 3 || clean.length > 80) throw new AppError("Title must be 3-80 characters.", 400);
        data.title = clean;
    }
    if (description !== undefined) {
        const clean = String(description).trim();
        if (clean.length < 5 || clean.length > 600) throw new AppError("Description must be 5-600 characters.", 400);
        data.description = clean;
    }
    if (category !== undefined) data.category = String(category).trim();
    if (condition !== undefined) data.condition = String(condition).trim();
    if (pickupLocation !== undefined) data.pickupLocation = String(pickupLocation).trim();
    if (pricingType !== undefined) {
        data.pricingType = String(pricingType).toUpperCase() === "HOURLY" ? "HOURLY" : "DAILY";
    }
    if (price !== undefined) {
        const numericPrice = Number(price);
        if (!Number.isFinite(numericPrice) || numericPrice < 5) {
            throw new AppError("Rental price must be at least ₹5.", 400);
        }
        data.price = numericPrice;
    }
    if (securityDeposit !== undefined) data.securityDeposit = Math.max(0, Number(securityDeposit) || 0);
    if (isActive !== undefined) data.isActive = isActive === true || isActive === "true";
    if (isArchived !== undefined) {
        const arch = isArchived === true || isArchived === "true";
        data.isArchived = arch;
        if (arch) data.isActive = false;
    }
    if (tags !== undefined) {
        if (Array.isArray(tags)) {
            data.tags = tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 10);
        } else if (typeof tags === "string") {
            data.tags = tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10);
        }
    }

    const newUploads = await finalizeUploadedFiles(req.files || [], { folder: "items", isPrivate: false });
    if (keepImages !== undefined || newUploads.length > 0) {
        let kept = existing.images;
        if (keepImages !== undefined) {
            if (Array.isArray(keepImages)) kept = keepImages.filter(Boolean);
            else if (typeof keepImages === "string") {
                try {
                    const parsed = JSON.parse(keepImages);
                    kept = Array.isArray(parsed) ? parsed.filter(Boolean) : [];
                } catch {
                    kept = keepImages ? [keepImages] : [];
                }
            }
        }
        data.images = [...kept, ...newUploads];
    }

    const updated = await prisma.item.update({
        where: { id },
        data,
        include: { owner: { select: ownerPublicSelect } },
    });

    res.json({ message: "Listing updated successfully.", item: updated });
};

export const archiveItem = async (req, res) => {
    const { id } = req.params;
    const existing = await prisma.item.findUnique({ where: { id } });
    if (!existing) throw new AppError("Listing not found.", 404);
    if (existing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
        throw new AppError("You can only archive your own listings.", 403);
    }

    const activeBookings = await prisma.booking.count({
        where: {
            itemId: id,
            status: { in: ["APPROVED", "ACTIVE", "OVERDUE"] },
        },
    });
    if (activeBookings > 0) {
        throw new AppError("Cannot archive an item with active or upcoming approved bookings.", 409);
    }

    const archived = await prisma.item.update({
        where: { id },
        data: { isArchived: true, isActive: false },
    });

    res.json({ message: "Listing archived.", item: archived });
};
