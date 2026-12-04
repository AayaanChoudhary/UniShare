import { intervalsOverlap } from "./pricing.js";

const CATEGORY_KEYWORDS = {
    "Electronics": [
        "camera", "dslr", "canon", "nikon", "sony", "headphone", "headphones",
        "earphone", "earbuds", "mic", "microphone", "tripod", "gimbal", "laptop",
        "macbook", "ipad", "tablet", "charger", "powerbank", "speaker", "mouse", "keyboard"
    ],
    "Exam Essentials": [
        "calculator", "casio", "fx-991", "scientific", "exam", "geometry", "scale",
        "compass", "clipboard", "exam pad", "pen", "stationery"
    ],
    "Lab & Engineering": [
        "lab", "coat", "apron", "drafter", "mini drafter", "arduino", "raspberry",
        "sensor", "breadboard", "multimeter", "soldering", "robotics", "kit", "iot", "stethoscope"
    ],
    "Campus Utility": [
        "backpack", "bag", "wildcraft", "umbrella", "extension", "lock", "cycle",
        "kettle", "iron", "lamp", "desk", "bottle", "flask"
    ],
    "Books & Notes": [
        "book", "textbook", "notes", "mechanics", "physics", "maths", "chemistry",
        "manual", "pyq", "guide", "novel", "handbook"
    ],
    "Sports & Fitness": [
        "badminton", "racket", "cricket", "bat", "football", "basketball",
        "yoga", "mat", "dumbbell", "skipping", "tt", "table tennis"
    ],
    "Musical Instruments": [
        "guitar", "ukulele", "keyboard", "piano", "violin", "flute", "cajon", "capo"
    ],
};

const SYNONYMS = {
    "calc": ["calculator", "casio", "scientific"],
    "calculator": ["casio", "fx-991", "scientific"],
    "camera": ["dslr", "canon", "nikon", "lens", "photography"],
    "dslr": ["camera", "canon", "lens", "shoot"],
    "apron": ["lab coat", "coat", "white coat"],
    "coat": ["lab coat", "apron"],
    "bag": ["backpack", "laptop bag", "wildcraft"],
    "backpack": ["bag", "wildcraft"],
    "headphones": ["sony", "audio", "headset", "earphones"],
    "arduino": ["iot", "sensor", "microcontroller", "breadboard", "kit"],
    "book": ["textbook", "notes", "mechanics", "manual"],
    "hackathon": ["laptop", "backpack", "headphones", "arduino", "extension"],
    "fest": ["dslr", "camera", "mic", "tripod", "speaker"],
    "exam": ["calculator", "casio", "mechanics", "textbook", "notes"],
};

const STOP_WORDS = new Set([
    "need", "want", "looking", "for", "a", "an", "the", "with", "and", "or",
    "under", "below", "budget", "tomorrow", "today", "morning", "evening",
    "please", "anyone", "have", "can", "borrow", "rent", "around", "near",
    "campus", "sgt", "hours", "hour", "day", "days", "rs", "inr", "total", "urgent"
]);

export function tokenize(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function inferCategoryFromText(text) {
    const lower = String(text || "").toLowerCase();
    let bestCat = "Campus Utility";
    let bestHits = 0;

    for (const [category, words] of Object.entries(CATEGORY_KEYWORDS)) {
        const hits = words.reduce((acc, w) => (lower.includes(w) ? acc + 1 : acc), 0);
        if (hits > bestHits) {
            bestHits = hits;
            bestCat = category;
        }
    }
    return bestHits > 0 ? bestCat : "Campus Utility";
}

export function inferPriceEstimate(text, category) {
    const lower = String(text || "").toLowerCase();
    if (lower.includes("dslr") || lower.includes("camera") || lower.includes("macbook")) return 250;
    if (lower.includes("laptop") || lower.includes("ipad") || lower.includes("guitar")) return 180;
    if (lower.includes("arduino") || lower.includes("sensor") || lower.includes("gimbal")) return 90;
    if (lower.includes("headphone") || lower.includes("speaker")) return 50;
    if (lower.includes("lab coat") || lower.includes("drafter")) return 40;
    if (lower.includes("backpack") || lower.includes("bag")) return 30;
    if (lower.includes("calculator") || lower.includes("casio") || lower.includes("book")) return 20;

    const defaults = {
        "Electronics": 100,
        "Exam Essentials": 25,
        "Lab & Engineering": 50,
        "Campus Utility": 30,
        "Books & Notes": 25,
        "Sports & Fitness": 40,
        "Musical Instruments": 100,
    };
    return defaults[category] || 40;
}

/**
 * Deterministic natural-language parser (P2 #11 + P4 fallback).
 * Splits compound requests ("calculator + lab coat under 120") into structured sub-items.
 */
export function ruleBasedParseNeedPrompt(rawPrompt, explicitMaxBudget = null) {
    const text = String(rawPrompt || "").trim();
    const budgetMatch = text.match(/(?:under|below|max|within|budget|₹|rs\.?)\s*₹?\s*(\d{1,5})/i);
    const parsedBudget = explicitMaxBudget != null && explicitMaxBudget !== ""
        ? Number(explicitMaxBudget)
        : budgetMatch
        ? Number(budgetMatch[1])
        : null;

    // Split on "+", " and ", ",", "&"
    const cleanedForSplit = text
        .replace(/(?:under|below|max|within|budget)\s*₹?\s*\d{1,5}(?:\s*\/\s*day)?/gi, "")
        .replace(/(?:for\s+)?(?:tomorrow|today|tonight|this\s+weekend|next\s+week|morning|evening|\d{1,2}\s*(?:am|pm))/gi, "")
        .replace(/^(?:i\s+)?(?:need|want|looking\s+for|require)\s+/i, "");

    const rawSegments = cleanedForSplit
        .split(/\s*(?:\+|,|&|\band\b)\s*/i)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);

    const segments = rawSegments.length > 0 ? rawSegments.slice(0, 5) : [text];
    const items = segments.map((seg) => {
        const qtyMatch = seg.match(/\b(\d+)\s+([a-zA-Z].*)/);
        const quantity = qtyMatch ? Math.min(5, Math.max(1, Number(qtyMatch[1]))) : 1;
        const cleanName = (qtyMatch ? qtyMatch[2] : seg)
            .replace(/^(a|an|the|some)\s+/i, "")
            .trim();
        const itemName = cleanName
            ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1).slice(0, 60)
            : "Requested Campus Item";
        const category = inferCategoryFromText(seg);
        return {
            itemName,
            category,
            quantity,
            keywords: tokenize(seg),
        };
    });

    return {
        items,
        maxBudget: Number.isFinite(parsedBudget) ? parsedBudget : null,
        primaryCategory: items[0]?.category || inferCategoryFromText(text),
        aiParsedSummary: `Rule-based parser identified ${items.length} item(s)${
            parsedBudget ? ` within ₹${parsedBudget} budget` : ""
        }.`,
        parsedByAi: false,
    };
}

/**
 * Deterministic rule-based marketplace matcher (P2 #11).
 * Evaluates category, keyword/synonym overlap, budget limit, and booking availability.
 */
export function ruleBasedMatchItems({
    parsedItems = [],
    maxBudget = null,
    neededBy = new Date(),
    catalogItems = [],
    requesterId = null,
}) {
    const windowStart = new Date(neededBy);
    const validStart = Number.isNaN(windowStart.getTime()) ? new Date() : windowStart;
    const windowEnd = new Date(validStart.getTime() + 24 * 60 * 60 * 1000);

    const isItemAvailableAtWindow = (item) => {
        if (!item.isActive || item.isArchived) return false;
        if (requesterId && item.ownerId === requesterId) return false;
        const activeBookings = (item.bookings || []).filter((b) =>
            ["APPROVED", "ACTIVE", "OVERDUE"].includes(b.status)
        );
        return !activeBookings.some((b) =>
            intervalsOverlap(validStart, windowEnd, new Date(b.startTime), new Date(b.endTime))
        );
    };

    const availablePool = catalogItems.filter(isItemAvailableAtWindow);
    const usedItemIds = new Set();
    let remainingBudget = maxBudget != null && Number.isFinite(Number(maxBudget))
        ? Number(maxBudget)
        : null;

    const matchedResults = parsedItems.map((reqItem) => {
        const reqTokens = new Set([
            ...tokenize(reqItem.itemName),
            ...(reqItem.keywords || []).map((k) => k.toLowerCase()),
        ]);

        // Expand synonyms
        for (const tok of Array.from(reqTokens)) {
            if (SYNONYMS[tok]) {
                for (const syn of SYNONYMS[tok]) reqTokens.add(syn);
            }
        }

        let bestMatch = null;
        let bestScore = 0;
        let bestReason = "";

        for (const candidate of availablePool) {
            if (usedItemIds.has(candidate.id)) continue;

            const candidatePrice = Number(candidate.price || 0);
            if (remainingBudget !== null && candidatePrice > remainingBudget) {
                continue;
            }

            const titleLower = String(candidate.title || "").toLowerCase();
            const tagsText = (candidate.tags || []).join(" ").toLowerCase();
            const descLower = String(candidate.description || "").toLowerCase();
            const catLower = String(candidate.category || "").toLowerCase();

            let titleTagHits = 0;
            let descHits = 0;
            const hitWords = [];

            for (const tok of reqTokens) {
                if (titleLower.includes(tok) || tagsText.includes(tok)) {
                    titleTagHits += titleLower.includes(tok) ? 2 : 1.5;
                    hitWords.push(tok);
                } else if (descLower.includes(tok) || catLower.includes(tok)) {
                    descHits += 1;
                    hitWords.push(tok);
                }
            }

            const sameCategory =
                Boolean(reqItem.category) &&
                catLower === String(reqItem.category).toLowerCase();

            const keywordHits = titleTagHits + descHits;

            // If user specified item keywords, never match solely on category or an incidental description word in a different category
            if (reqTokens.size > 0 && keywordHits === 0) continue;
            if (!sameCategory && titleTagHits === 0) continue;

            let score = 0;
            score += Math.min(0.68, titleTagHits * 0.28 + descHits * 0.12);
            if (sameCategory) score += 0.2;
            if (remainingBudget && candidatePrice <= remainingBudget * 0.6) score += 0.06;
            score += Math.min(0.06, ((candidate.owner?.avgRating || 4.5) - 4) * 0.06);
            score = Number(Math.min(0.99, score).toFixed(2));

            if (score > bestScore) {
                bestScore = score;
                bestMatch = candidate;
                bestReason = hitWords.length > 0
                    ? `Matched (${hitWords.slice(0, 3).join(", ")}) • ₹${candidatePrice}/day at ${candidate.pickupLocation}`
                    : `Category match (${candidate.category}) • ₹${candidatePrice}/day at ${candidate.pickupLocation}`;
            }
        }

        if (bestMatch) {
            usedItemIds.add(bestMatch.id);
            if (remainingBudget !== null) {
                remainingBudget = Math.max(0, remainingBudget - Number(bestMatch.price || 0));
            }
        }

        const ownMatch = !bestMatch && requesterId
            ? catalogItems.find((c) => {
                  if (c.ownerId !== requesterId || !c.isActive || c.isArchived) return false;
                  const hay = `${c.title} ${(c.tags || []).join(" ")}`.toLowerCase();
                  return Array.from(reqTokens).some((t) => hay.includes(t));
              })
            : null;

        return {
            ...reqItem,
            matchedItemId: bestMatch ? bestMatch.id : null,
            matchedItem: bestMatch || null,
            matchScore: bestMatch ? bestScore : 0,
            matchReason: bestMatch
                ? bestReason
                : ownMatch
                ? `You already own "${ownMatch.title}" — waiting for a peer listing`
                : remainingBudget !== null
                ? `No available peer listing matched within ₹${remainingBudget} budget`
                : "No currently available listing matched yet — peers notified on Demand Radar",
        };
    });

    const matchedCount = matchedResults.filter((m) => Boolean(m.matchedItemId)).length;
    const matchStatus =
        matchedCount === 0
            ? "UNMATCHED"
            : matchedCount === matchedResults.length
            ? "COMPLETE"
            : "PARTIAL";

    return { items: matchedResults, matchStatus };
}
