import { Type } from "@google/genai";
import {
    ai,
    GEMINI_FALLBACK_MODEL,
    GEMINI_FAST_MODEL,
    GEMINI_PRIMARY_MODEL,
    hasGeminiKey,
} from "../config/gemini.js";
import {
    inferCategoryFromText,
    inferPriceEstimate,
    ruleBasedMatchItems,
    ruleBasedParseNeedPrompt,
    tokenize,
} from "../utils/ruleMatcher.js";
import { intervalsOverlap } from "../utils/pricing.js";

const DEFAULT_CATEGORIES = [
    "Electronics",
    "Exam Essentials",
    "Lab & Engineering",
    "Campus Utility",
    "Books & Notes",
    "Sports & Fitness",
    "Musical Instruments",
];

async function runGeminiJson({
    contents,
    responseSchema,
    systemInstruction,
    model = GEMINI_PRIMARY_MODEL,
    timeoutMs = 10000,
}) {
    if (!hasGeminiKey || !ai) {
        throw new Error("GEMINI_API_KEY not configured");
    }

    const candidates = Array.from(
        new Set([model, GEMINI_FAST_MODEL, "gemini-3.1-flash-lite", GEMINI_FALLBACK_MODEL].filter(Boolean))
    );

    let lastErr = null;
    for (const candidateModel of candidates) {
        try {
            const callPromise = ai.models.generateContent({
                model: candidateModel,
                contents,
                config: {
                    systemInstruction,
                    responseMimeType: "application/json",
                    responseSchema,
                    temperature: 0.25,
                },
            });

            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(
                    () => reject(new Error(`Gemini request timed out after ${timeoutMs}ms`)),
                    timeoutMs
                )
            );

            const response = await Promise.race([callPromise, timeoutPromise]);
            const text = response?.text?.trim();
            if (!text) throw new Error("Empty response from Gemini");
            return JSON.parse(text);
        } catch (err) {
            lastErr = err;
            const msg = String(err?.message || "");
            const isRetryable =
                err?.status === 503 ||
                err?.status === 429 ||
                err?.status === 404 ||
                msg.includes("503") ||
                msg.includes("429") ||
                msg.includes("UNAVAILABLE") ||
                msg.includes("timed out");
            if (!isRetryable) {
                throw err;
            }
            console.warn(`[Gemini Retry] ${candidateModel} unavailable (${err?.status || "timeout"}), trying next model...`);
        }
    }
    throw lastErr || new Error("All Gemini model attempts failed");
}

/**
 * 1. AI Listing Copilot (Image + Text or Text-only)
 */
export async function draftListingWithAi({
    imageBase64 = null,
    mimeType = "image/jpeg",
    promptText = "",
    categories = DEFAULT_CATEGORIES,
}) {
    const cleanPrompt = String(promptText || "").trim();
    const categoryList = categories.length > 0 ? categories : DEFAULT_CATEGORIES;

    const fallbackDraft = () => {
        const seedText = cleanPrompt || "Campus Essential Gear";
        const category = inferCategoryFromText(seedText);
        const daily = inferPriceEstimate(seedText, category);
        const title = cleanPrompt
            ? cleanPrompt
                  .replace(/^(i want to list|listing|sell|rent|lend)\s+/i, "")
                  .slice(0, 60)
                  .replace(/^\w/, (c) => c.toUpperCase())
            : "Verified Campus Item";
        return {
            title,
            description: `${title} in well-maintained condition for SGT University students. Includes standard accessories; please return clean and on time.`,
            category: categoryList.includes(category) ? category : categoryList[0],
            condition: "Like new",
            suggestedDailyPrice: daily,
            suggestedHourlyPrice: Math.max(5, Math.round(daily / 6)),
            suggestedDeposit: 0,
            tags: tokenize(seedText).slice(0, 6),
            pricingRationale: `Estimated from typical SGT campus ${category} rates (zero deposit friendly).`,
            checklist: ["Verify item powers on / works smoothly", "Check included cable or case at pickup"],
            safetyWarning: null,
            aiPowered: false,
            model: "rule-fallback",
        };
    };

    try {
        const parts = [];
        if (imageBase64) {
            parts.push({ inlineData: { mimeType, data: imageBase64 } });
        }
        parts.push({
            text: `Generate a structured UniShare SGT University student rental listing draft.
${cleanPrompt ? `Owner's notes: "${cleanPrompt}"` : "No text notes provided; inspect the uploaded photo carefully."}
Allowed categories: ${categoryList.join(", ")}.
Allowed conditions: Mint, Like new, Good, Fair.
Pricing guidelines: Affordable student-to-student INR daily rates (from ₹10/day for stationery/calculators up to ₹500/day for high-value cameras/laptops). Always recommend a paid rental rate (minimum ₹10/day and ₹5/hour); never suggest ₹0 or free borrowing. Default deposit should be 0 unless high-value electronics.`,
        });

        const schema = {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                category: { type: Type.STRING },
                condition: { type: Type.STRING },
                suggestedDailyPrice: { type: Type.NUMBER },
                suggestedHourlyPrice: { type: Type.NUMBER },
                suggestedDeposit: { type: Type.NUMBER },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                pricingRationale: { type: Type.STRING },
                checklist: { type: Type.ARRAY, items: { type: Type.STRING } },
                safetyWarning: { type: Type.STRING, nullable: true },
            },
            required: [
                "title",
                "description",
                "category",
                "condition",
                "suggestedDailyPrice",
                "suggestedHourlyPrice",
                "suggestedDeposit",
                "tags",
                "pricingRationale",
                "checklist",
            ],
        };

        const data = await runGeminiJson({
            contents: parts,
            responseSchema: schema,
            systemInstruction:
                "You are UniAi Listing Copilot for UniShare SGT University campus rentals. Write crisp, accurate, student-friendly listings. Never invent specs not visible or stated.",
        });

        const safeCategory = categoryList.includes(data.category)
            ? data.category
            : inferCategoryFromText(`${data.title} ${data.description}`);
        const validConditions = ["Mint", "Like new", "Good", "Fair"];
        const safeCondition = validConditions.includes(data.condition) ? data.condition : "Like new";

        return {
            title: String(data.title || "Campus Item").slice(0, 60),
            description: String(data.description || "").slice(0, 250),
            category: safeCategory,
            condition: safeCondition,
            suggestedDailyPrice: Math.max(10, Math.round(Number(data.suggestedDailyPrice) || 30)),
            suggestedHourlyPrice: Math.max(5, Math.round(Number(data.suggestedHourlyPrice) || 10)),
            suggestedDeposit: Math.max(0, Math.round(Number(data.suggestedDeposit) || 0)),
            tags: Array.isArray(data.tags) ? data.tags.slice(0, 6).map(String) : [],
            pricingRationale: String(data.pricingRationale || "Campus peer benchmark"),
            checklist: Array.isArray(data.checklist) ? data.checklist.slice(0, 4).map(String) : [],
            safetyWarning: data.safetyWarning || null,
            aiPowered: true,
            model: GEMINI_PRIMARY_MODEL,
        };
    } catch (err) {
        console.warn("[AI Listing Copilot Fallback]:", err.message);
        return fallbackDraft();
    }
}

/**
 * 2. AI Natural-Language Need Parser & Hybrid Multi-Item Bundle Matcher
 */
export async function parseAndMatchNeedRequest({
    rawPrompt,
    maxBudget = null,
    neededBy = new Date(),
    availableItems = [],
    requesterId = null,
    useAi = true,
}) {
    const ruleParsed = ruleBasedParseNeedPrompt(rawPrompt, maxBudget);

    if (!useAi || !hasGeminiKey) {
        const matched = ruleBasedMatchItems({
            parsedItems: ruleParsed.items,
            maxBudget: ruleParsed.maxBudget,
            neededBy,
            catalogItems: availableItems,
            requesterId,
        });
        return {
            ...ruleParsed,
            ...matched,
            parsedByAi: false,
            aiPowered: false,
        };
    }

    try {
        const windowStart = new Date(neededBy);
        const validStart = Number.isNaN(windowStart.getTime()) ? new Date() : windowStart;
        const windowEnd = new Date(validStart.getTime() + 24 * 60 * 60 * 1000);

        const eligibleCatalog = availableItems.filter((it) => {
            if (!it.isActive || it.isArchived) return false;
            if (requesterId && it.ownerId === requesterId) return false;
            const hasConflict = (it.bookings || []).some(
                (b) =>
                    ["APPROVED", "ACTIVE", "OVERDUE"].includes(b.status) &&
                    intervalsOverlap(validStart, windowEnd, new Date(b.startTime), new Date(b.endTime))
            );
            return !hasConflict;
        });

        const compactCatalog = eligibleCatalog.slice(0, 35).map((it) => ({
            id: it.id,
            title: it.title,
            category: it.category,
            price: it.price,
            location: it.pickupLocation,
            rating: it.owner?.avgRating ?? 5.0,
        }));

        const schema = {
            type: Type.OBJECT,
            properties: {
                inferredMaxBudget: { type: Type.NUMBER, nullable: true },
                primaryCategory: { type: Type.STRING },
                summary: { type: Type.STRING },
                items: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            itemName: { type: Type.STRING },
                            category: { type: Type.STRING },
                            quantity: { type: Type.INTEGER },
                            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                            recommendedCatalogId: { type: Type.STRING, nullable: true },
                            matchReason: { type: Type.STRING, nullable: true },
                        },
                        required: ["itemName", "category", "quantity", "keywords"],
                    },
                },
            },
            required: ["primaryCategory", "summary", "items"],
        };

        const aiResult = await runGeminiJson({
            contents: `Student request: "${rawPrompt}"
Explicit max budget (INR/day): ${maxBudget ?? "not specified"}
Needed by: ${new Date(neededBy).toISOString()}
Available live SGT peer listings (requester's own items excluded): ${JSON.stringify(compactCatalog)}
Parse every distinct item requested (correct obvious typos like "bah" -> "Bag"). For each item, recommend a DIFFERENT matching listing ID from the live catalog ONLY if that listing is actually that item type and fits the budget; otherwise leave recommendedCatalogId null.`,
            responseSchema: schema,
            systemInstruction:
                "You parse student rental requests for UniShare at SGT University. Never invent catalog IDs, never reuse the same listing ID for two different requested items, and never match a camera/accessory description to a bag request.",
        });

        // Always validate AI matches through rule-based availability & budget checks!
        const parsedItems = (aiResult.items || []).slice(0, 5).map((i) => ({
            itemName: String(i.itemName || "Campus Gear").slice(0, 60),
            category: DEFAULT_CATEGORIES.includes(i.category)
                ? i.category
                : inferCategoryFromText(i.itemName),
            quantity: Math.max(1, Math.min(5, Number(i.quantity) || 1)),
            keywords: Array.isArray(i.keywords) ? i.keywords.map(String) : tokenize(i.itemName),
            aiHintId: i.recommendedCatalogId || null,
            aiHintReason: i.matchReason || null,
        }));

        const effectiveBudget =
            maxBudget != null && maxBudget !== ""
                ? Number(maxBudget)
                : aiResult.inferredMaxBudget ?? ruleParsed.maxBudget;

        const ruleMatched = ruleBasedMatchItems({
            parsedItems: parsedItems.length > 0 ? parsedItems : ruleParsed.items,
            maxBudget: effectiveBudget,
            neededBy,
            catalogItems: availableItems,
            requesterId,
        });

        // Merge validated AI recommendation ONLY if distinct and eligible, and NEVER pair a wrong reason with a different item
        const availableIdMap = new Map(eligibleCatalog.map((it) => [it.id, it]));
        const usedIds = new Set(ruleMatched.items.map((it) => it.matchedItemId).filter(Boolean));
        const finalItems = ruleMatched.items.map((item, idx) => {
            const aiHint = parsedItems[idx];
            if (
                !item.matchedItemId &&
                aiHint?.aiHintId &&
                !usedIds.has(aiHint.aiHintId) &&
                availableIdMap.has(aiHint.aiHintId)
            ) {
                const candidate = availableIdMap.get(aiHint.aiHintId);
                if (effectiveBudget == null || candidate.price <= effectiveBudget) {
                    usedIds.add(candidate.id);
                    return {
                        ...item,
                        matchedItemId: candidate.id,
                        matchedItem: candidate,
                        matchScore: 0.88,
                        matchReason: aiHint.aiHintReason || `AI semantic match • ₹${candidate.price}/day`,
                    };
                }
            }
            if (item.matchedItemId && aiHint?.aiHintId === item.matchedItemId && aiHint?.aiHintReason) {
                return { ...item, matchReason: aiHint.aiHintReason };
            }
            return item;
        });

        const matchedCount = finalItems.filter((i) => Boolean(i.matchedItemId)).length;
        const matchStatus =
            matchedCount === 0
                ? "UNMATCHED"
                : matchedCount === finalItems.length
                ? "COMPLETE"
                : "PARTIAL";

        return {
            items: finalItems,
            maxBudget: effectiveBudget,
            primaryCategory: aiResult.primaryCategory || ruleParsed.primaryCategory,
            aiParsedSummary: aiResult.summary || ruleParsed.aiParsedSummary,
            parsedByAi: true,
            aiPowered: true,
            matchStatus,
        };
    } catch (err) {
        console.warn("[AI Need Parser Fallback]:", err.message);
        const matched = ruleBasedMatchItems({
            parsedItems: ruleParsed.items,
            maxBudget: ruleParsed.maxBudget,
            neededBy,
            catalogItems: availableItems,
            requesterId,
        });
        return {
            ...ruleParsed,
            ...matched,
            parsedByAi: false,
            aiPowered: false,
        };
    }
}

/**
 * 3. AI Semantic Smart Search
 */
export async function smartSearchItems({ query, items = [] }) {
    const cleanQuery = String(query || "").trim();
    if (!cleanQuery) return { results: items.map((i) => ({ item: i, score: 1, reason: "" })), aiPowered: false };

    const tokens = tokenize(cleanQuery);
    const fallbackSearch = () => {
        const ranked = items
            .map((item) => {
                const hay = `${item.title} ${item.description} ${item.category} ${item.pickupLocation} ${(item.tags || []).join(" ")}`.toLowerCase();
                let score = 0;
                const matched = [];
                if (hay.includes(cleanQuery.toLowerCase())) score += 0.6;
                for (const t of tokens) {
                    if (hay.includes(t)) {
                        score += 0.2;
                        matched.push(t);
                    }
                }
                return {
                    item,
                    score: Math.min(0.99, score),
                    reason: matched.length > 0 ? `Matches "${matched.slice(0, 3).join(", ")}"` : "",
                };
            })
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score);
        return { results: ranked, aiPowered: false };
    };

    if (!hasGeminiKey || items.length === 0) return fallbackSearch();

    try {
        const catalog = items.slice(0, 40).map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category,
            price: i.price,
            location: i.pickupLocation,
            tags: i.tags,
        }));

        const schema = {
            type: Type.OBJECT,
            properties: {
                interpretedIntent: { type: Type.STRING },
                matches: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            relevanceScore: { type: Type.NUMBER },
                            reason: { type: Type.STRING },
                        },
                        required: ["id", "relevanceScore", "reason"],
                    },
                },
            },
            required: ["interpretedIntent", "matches"],
        };

        const parsed = await runGeminiJson({
            model: GEMINI_FAST_MODEL,
            contents: `Search query: "${cleanQuery}"\nCatalog: ${JSON.stringify(catalog)}\nReturn matching item IDs sorted by relevance for the student's intent or occasion.`,
            responseSchema: schema,
            systemInstruction:
                "You are a semantic search ranker for UniShare campus gear. Understand student use cases (e.g. hackathon, mid-sem exam, fest shoot, lab practical). Only return IDs present in Catalog.",
            timeoutMs: 8000,
        });

        const byId = new Map(items.map((i) => [i.id, i]));
        const results = (parsed.matches || [])
            .filter((m) => byId.has(m.id))
            .map((m) => ({
                item: byId.get(m.id),
                score: Number(m.relevanceScore || 0.7),
                reason: String(m.reason || "AI intent match"),
            }));

        if (results.length === 0) return fallbackSearch();
        return {
            interpretedIntent: parsed.interpretedIntent,
            results,
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Smart Search Fallback]:", err.message);
        return fallbackSearch();
    }
}

/**
 * 4. AI Campus Gear Concierge ("Ask Gemini")
 */
export async function campusAssistantChat({
    message,
    history = [],
    user = null,
    items = [],
    userBookings = [],
}) {
    const cleanMsg = String(message || "").trim();
    const fallbackReply = () => {
        const tokens = tokenize(cleanMsg);
        const matches = items
            .filter((it) => {
                const hay = `${it.title} ${it.description} ${it.category} ${(it.tags || []).join(" ")}`.toLowerCase();
                return tokens.some((t) => hay.includes(t));
            })
            .slice(0, 3);

        return {
            reply:
                matches.length > 0
                    ? `I found ${matches.length} verified SGT item(s) matching your request. UniShare supports 2h, 4h, 6h, 24h, and 48h rentals with a 10% platform fee and 4-digit Pickup/Return PINs.`
                    : `Here to help with SGT campus gear! You can rent electronics, exam calculators, lab coats, or textbooks for 2, 4, 6, 24, or 48 hours—or post a Need Request if you don't see what you need.`,
            recommendedItems: matches,
            suggestedPrompts: [
                "Show items under ₹50/day",
                "What do I need for a hackathon?",
                "How do Pickup & Return PINs work?",
            ],
            aiPowered: false,
        };
    };

    if (!hasGeminiKey) return fallbackReply();

    try {
        const catalogSummary = items.slice(0, 30).map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category,
            pricePerDay: i.price,
            condition: i.condition,
            location: i.pickupLocation,
            owner: i.owner?.fullName,
        }));

        const bookingSummary = userBookings.slice(0, 5).map((b) => ({
            id: b.id,
            itemTitle: b.item?.title,
            status: b.status,
            endTime: b.endTime,
        }));

        const schema = {
            type: Type.OBJECT,
            properties: {
                reply: { type: Type.STRING },
                recommendedItemIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["reply", "recommendedItemIds", "suggestedPrompts"],
        };

        const data = await runGeminiJson({
            contents: `User: ${user?.fullName || "SGT Student"} (Verification: ${user?.verificationStatus || "UNKNOWN"})
User active bookings: ${JSON.stringify(bookingSummary)}
Live catalog: ${JSON.stringify(catalogSummary)}
Recent conversation: ${JSON.stringify(history.slice(-6))}
Current question: "${cleanMsg}"`,
            responseSchema: schema,
            systemInstruction: `You are UniAi Concierge for UniShare at SGT University.
Platform rules:
- Durations: 2, 4, 6, 24, and 48 hours.
- Fee: 10% platform commission; most items have ₹0 deposit.
- Verification: University ID must be APPROVED by Admin before booking or listing.
- Handover: 4-digit Pickup PIN starts rental; 4-digit Return PIN + condition report completes return. 15-minute grace period after deadline.
Keep answers concise, helpful, and grounded strictly in the live catalog IDs provided.`,
        });

        const byId = new Map(items.map((i) => [i.id, i]));
        const recommendedItems = (data.recommendedItemIds || [])
            .filter((id) => byId.has(id))
            .slice(0, 3)
            .map((id) => byId.get(id));

        return {
            reply: String(data.reply || "How can I help you find campus gear today?"),
            recommendedItems,
            suggestedPrompts: Array.isArray(data.suggestedPrompts)
                ? data.suggestedPrompts.slice(0, 3).map(String)
                : [],
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Assistant Fallback]:", err.message);
        return fallbackReply();
    }
}

/**
 * 5. AI Condition Inspector & Before/After Diff (Pickup + Return)
 */
export async function analyzeBookingCondition({
    itemTitle,
    conditionBaseline = "Good",
    pickupNotes = "",
    returnNotes = "",
    beforeImages = [],
    afterImages = [],
}) {
    const cleanPickup = String(pickupNotes || "").trim();
    const cleanReturn = String(returnNotes || "").trim();

    const fallbackReport = () => {
        const lowerRet = cleanReturn.toLowerCase();
        const damageWords = ["scratch", "dent", "crack", "broken", "missing", "damaged", "stain", "wet", "not working", "lost"];
        const flagged = damageWords.filter((w) => lowerRet.includes(w) && !cleanPickup.toLowerCase().includes(w));
        const needsDisputeReview = flagged.length > 0;
        return {
            integrityScore: needsDisputeReview ? 68 : 98,
            status: needsDisputeReview ? "ATTENTION_REQUIRED" : "VERIFIED_CLEAN",
            summary: needsDisputeReview
                ? `Return notes mention potential new issue (${flagged.join(", ")}). Recommend quick peer review.`
                : `Pickup and return condition notes align with baseline (${conditionBaseline}). No discrepancies detected.`,
            flags: flagged.map((f) => `Detected keyword "${f}" in return report`),
            needsDisputeReview,
            aiPowered: false,
        };
    };

    if (!hasGeminiKey) return fallbackReport();

    try {
        const parts = [];
        for (const img of beforeImages.slice(0, 2)) {
            if (img?.data) parts.push({ inlineData: { mimeType: img.mimeType || "image/jpeg", data: img.data } });
        }
        for (const img of afterImages.slice(0, 2)) {
            if (img?.data) parts.push({ inlineData: { mimeType: img.mimeType || "image/jpeg", data: img.data } });
        }
        parts.push({
            text: `Compare pickup vs return condition for "${itemTitle}" (baseline condition: ${conditionBaseline}).
Pickup condition report: "${cleanPickup || "No issues noted at pickup"}"
Return condition report: "${cleanReturn || "Returned in same condition"}"
Attached pickup photos: ${beforeImages.length}, return photos: ${afterImages.length}.`,
        });

        const schema = {
            type: Type.OBJECT,
            properties: {
                integrityScore: { type: Type.INTEGER },
                status: { type: Type.STRING },
                summary: { type: Type.STRING },
                flags: { type: Type.ARRAY, items: { type: Type.STRING } },
                needsDisputeReview: { type: Type.BOOLEAN },
            },
            required: ["integrityScore", "status", "summary", "flags", "needsDisputeReview"],
        };

        const result = await runGeminiJson({
            contents: parts,
            responseSchema: schema,
            systemInstruction:
                "You are UniShare's impartial AI Condition Inspector. Compare pickup vs return evidence objectively. Return integrityScore (0-100), status (VERIFIED_CLEAN, MINOR_WEAR, or ATTENTION_REQUIRED), a concise summary, specific flags, and needsDisputeReview boolean.",
            timeoutMs: 12000,
        });

        return {
            integrityScore: Math.max(0, Math.min(100, Number(result.integrityScore) || 95)),
            status: result.status || "VERIFIED_CLEAN",
            summary: String(result.summary || "Condition verified."),
            flags: Array.isArray(result.flags) ? result.flags.map(String) : [],
            needsDisputeReview: Boolean(result.needsDisputeReview),
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Condition Diff Fallback]:", err.message);
        return fallbackReport();
    }
}

/**
 * 6. AI Chat Quick-Replies & Meetup Safety Copilot
 */
export async function suggestChatReplies({ booking, recentMessages = [], isLender = false }) {
    const loc = booking?.item?.pickupLocation || "campus gate";
    const status = booking?.status || "REQUESTED";

    const fallbackSuggestions = () => {
        const map = {
            REQUESTED: isLender
                ? [
                      `Hi! The ${booking?.item?.title} is available. Shall we meet at ${loc}?`,
                      "I can approve your booking—please confirm your pickup time.",
                      "All accessories are packed and ready for your slot.",
                  ]
                : [
                      `Hi! Could you confirm if pickup at ${loc} works for you?`,
                      "I'll return it on time and take full care of the gear.",
                      "Let me know once you approve so I have the Pickup PIN ready!",
                  ],
            APPROVED: isLender
                ? [
                      `I'm heading to ${loc} now. Please bring your 4-digit Pickup PIN.`,
                      "Let's inspect the condition together at pickup.",
                      "Message me 10 mins before you reach the meetup spot!",
                  ]
                : [
                      `On my way to ${loc}! My Pickup PIN is ready.`,
                      "Just reached the pickup point—where exactly should we meet?",
                      "Can we inspect the item together before entering the PIN?",
                  ],
            ACTIVE: isLender
                ? [
                      `Friendly reminder: return is scheduled at ${loc}.`,
                      "Please make sure all cables/accessories are packed.",
                      "Let me know when you're at the return point for the Return PIN!",
                  ]
                : [
                      `Returning the item soon at ${loc}. Everything is in mint condition!`,
                      "Running right on schedule—please keep the Return PIN ready.",
                      "Could I request a short extension if the next slot is available?",
                  ],
        };
        return {
            replies: map[status] || map.APPROVED,
            safetyTip: `Meet at well-lit public campus points (${loc}) and always verify the 4-digit PIN inside UniShare before handover.`,
            aiPowered: false,
        };
    };

    if (!hasGeminiKey) return fallbackSuggestions();

    try {
        const schema = {
            type: Type.OBJECT,
            properties: {
                replies: { type: Type.ARRAY, items: { type: Type.STRING } },
                safetyTip: { type: Type.STRING },
            },
            required: ["replies", "safetyTip"],
        };

        const data = await runGeminiJson({
            model: GEMINI_FAST_MODEL,
            contents: `Booking status: ${status}
Role of current user: ${isLender ? "Lender (Owner)" : "Borrower"}
Item: ${booking?.item?.title} at ${loc}
Recent messages: ${JSON.stringify(recentMessages.slice(-5).map((m) => m.content))}
Suggest 3 short, natural campus chat replies (under 90 chars each) and 1 relevant handover tip.`,
            responseSchema: schema,
            systemInstruction: "You help SGT University students coordinate smooth, safe peer-to-peer rentals.",
            timeoutMs: 7000,
        });

        return {
            replies: Array.isArray(data.replies) && data.replies.length > 0
                ? data.replies.slice(0, 3).map(String)
                : fallbackSuggestions().replies,
            safetyTip: String(data.safetyTip || fallbackSuggestions().safetyTip),
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Chat Suggest Fallback]:", err.message);
        return fallbackSuggestions();
    }
}

/**
 * 7. AI Demand Radar & Campus Pricing Insights
 */
export async function generateDemandRadarInsights({ needs = [], items = [], bookings = [] }) {
    const categoryCounts = new Map();
    let totalNeedItems = 0;
    let fulfilledCount = 0;

    for (const n of needs) {
        for (const ni of n.items || []) {
            totalNeedItems++;
            if (ni.matchedItemId) fulfilledCount++;
            const cat = ni.category || inferCategoryFromText(ni.itemName);
            const entry = categoryCounts.get(cat) || { category: cat, requests: 0, unfulfilled: 0, sampleItems: [] };
            entry.requests += 1;
            if (!ni.matchedItemId) entry.unfulfilled += 1;
            if (entry.sampleItems.length < 3) entry.sampleItems.push(ni.itemName);
            categoryCounts.set(cat, entry);
        }
    }

    const hotspots = Array.from(categoryCounts.values())
        .sort((a, b) => b.requests - a.requests)
        .map((c) => ({
            ...c,
            fulfillmentRate: c.requests > 0 ? Math.round(((c.requests - c.unfulfilled) / c.requests) * 100) : 100,
            suggestedDailyRate: inferPriceEstimate(c.sampleItems.join(" "), c.category),
        }));

    const fallbackInsights = {
        headline: "Live SGT Campus Demand Pulse",
        insights:
            hotspots.length > 0
                ? hotspots.slice(0, 3).map(
                      (h) =>
                          `${h.category}: ${h.requests} request(s), ${h.unfulfilled} unfulfilled. Suggested rate ~₹${h.suggestedDailyRate}/day.`
                  )
                : [
                      "Exam essentials & scientific calculators typically surge before mid-sems.",
                      "DSLR cameras and audio gear lead weekend & SGT Fest bookings.",
                  ],
        topOpportunity: hotspots[0]?.category || "Exam Essentials",
        aiPowered: false,
    };

    if (!hasGeminiKey || (needs.length === 0 && bookings.length === 0)) {
        return { hotspots, totalNeedItems, fulfilledCount, ...fallbackInsights };
    }

    try {
        const schema = {
            type: Type.OBJECT,
            properties: {
                headline: { type: Type.STRING },
                insights: { type: Type.ARRAY, items: { type: Type.STRING } },
                topOpportunity: { type: Type.STRING },
            },
            required: ["headline", "insights", "topOpportunity"],
        };

        const aiData = await runGeminiJson({
            model: GEMINI_FAST_MODEL,
            contents: `Demand hotspots: ${JSON.stringify(hotspots)}
Active catalog count: ${items.length}
Recent bookings count: ${bookings.length}
Generate concise campus demand intelligence for student lenders.`,
            responseSchema: schema,
            systemInstruction: "You analyze SGT University peer-to-peer rental supply and demand concisely.",
            timeoutMs: 8000,
        });

        return {
            hotspots,
            totalNeedItems,
            fulfilledCount,
            headline: aiData.headline || fallbackInsights.headline,
            insights: Array.isArray(aiData.insights) ? aiData.insights.slice(0, 4).map(String) : fallbackInsights.insights,
            topOpportunity: aiData.topOpportunity || fallbackInsights.topOpportunity,
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Demand Radar Fallback]:", err.message);
        return { hotspots, totalNeedItems, fulfilledCount, ...fallbackInsights };
    }
}

/**
 * 8. AI Dispute Mediation Brief for Admins
 */
export async function analyzeDisputeForAdmin({ dispute, booking }) {
    const fallbackBrief = () => {
        const rental = Number(booking?.totalAmount || 0);
        const suggestedCompensation =
            dispute.issueType === "LOST"
                ? Math.max(rental * 3, 250)
                : dispute.issueType === "DAMAGED"
                ? Math.max(Math.round(rental * 1.5), 100)
                : rental;
        return {
            severity: dispute.issueType === "LOST" ? "HIGH" : "MEDIUM",
            summary: `Dispute (${dispute.issueType}) on "${booking?.item?.title}". Pickup notes: "${
                booking?.pickupConditionNotes || "N/A"
            }" vs Return notes: "${booking?.returnConditionNotes || "N/A"}".`,
            recommendedAction:
                "Review pickup vs return condition reports and confirm fair partial/full compensation with both students.",
            suggestedCompensationAmt: suggestedCompensation,
            aiPowered: false,
        };
    };

    if (!hasGeminiKey) return fallbackBrief();

    try {
        const schema = {
            type: Type.OBJECT,
            properties: {
                severity: { type: Type.STRING },
                summary: { type: Type.STRING },
                recommendedAction: { type: Type.STRING },
                suggestedCompensationAmt: { type: Type.NUMBER },
            },
            required: ["severity", "summary", "recommendedAction", "suggestedCompensationAmt"],
        };

        const data = await runGeminiJson({
            contents: `Issue type: ${dispute.issueType}
Dispute description: ${dispute.description}
Text evidence: ${dispute.textEvidence || "None"}
Item: ${booking?.item?.title} (₹${booking?.item?.price}/day, booking total ₹${booking?.totalAmount})
Pickup condition: ${booking?.pickupConditionNotes || "Not recorded"}
Return condition: ${booking?.returnConditionNotes || "Not recorded"}
Existing AI condition report: ${booking?.aiConditionReport || "None"}
Borrower stats: Rating ${booking?.borrower?.avgRating}, On-time ${booking?.borrower?.onTimeReturnRate}%
Lender stats: Rating ${booking?.lender?.avgRating}, Completed ${booking?.lender?.completedCount}`,
            responseSchema: schema,
            systemInstruction:
                "You are UniShare's neutral Campus Dispute Mediator advising an Admin. Provide fair, balanced guidance in INR.",
            timeoutMs: 9000,
        });

        return {
            severity: data.severity || "MEDIUM",
            summary: String(data.summary),
            recommendedAction: String(data.recommendedAction),
            suggestedCompensationAmt: Math.max(0, Math.round(Number(data.suggestedCompensationAmt) || 0)),
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Dispute Analyze Fallback]:", err.message);
        return fallbackBrief();
    }
}

/**
 * 9. AI Trust & Reliability Summary for Profile
 */
export async function generateTrustProfileSummary({ user, reviews = [] }) {
    const fallbackSummary = {
        badge: user.onTimeReturnRate >= 95 && user.avgRating >= 4.7 ? "Highly Trusted Peer" : "Verified Campus Member",
        summary: `${user.fullName} maintains a ${Number(user.avgRating).toFixed(1)}★ rating across ${
            user.completedCount
        } completed rentals with ${Math.round(user.onTimeReturnRate)}% on-time returns at ${user.university}.`,
        highlights: [
            `${Math.round(user.onTimeReturnRate)}% on-time return record`,
            `${user.completedCount} verified campus handover(s)`,
            user.verificationStatus === "APPROVED" ? "Admin-verified University ID" : "ID verification in review",
        ],
        aiPowered: false,
    };

    if (!hasGeminiKey || reviews.length === 0) return fallbackSummary;

    try {
        const schema = {
            type: Type.OBJECT,
            properties: {
                badge: { type: Type.STRING },
                summary: { type: Type.STRING },
                highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["badge", "summary", "highlights"],
        };

        const data = await runGeminiJson({
            model: GEMINI_FAST_MODEL,
            contents: `Student: ${user.fullName}, ${user.department || "Student"}, ${user.academicYear || ""}
Rating: ${user.avgRating}/5, Completed: ${user.completedCount}, On-time: ${user.onTimeReturnRate}%
Recent peer reviews: ${JSON.stringify(reviews.slice(0, 6).map((r) => ({ rating: r.rating, comment: r.comment })))}`,
            responseSchema: schema,
            systemInstruction: "Write a concise, objective 2-sentence campus trust profile summary and 3 short bullet highlights.",
            timeoutMs: 7000,
        });

        return {
            badge: String(data.badge || fallbackSummary.badge),
            summary: String(data.summary || fallbackSummary.summary),
            highlights: Array.isArray(data.highlights) ? data.highlights.slice(0, 3).map(String) : fallbackSummary.highlights,
            aiPowered: true,
        };
    } catch (err) {
        console.warn("[AI Trust Summary Fallback]:", err.message);
        return fallbackSummary;
    }
}
