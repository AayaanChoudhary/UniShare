import express from "express";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";
import { uploadSingleMemoryOrDisk } from "../middleware/upload.js";
import {
    analyzeDisputeAdmin,
    assistantChat,
    createNeedRequest,
    fulfillNeedItem,
    getChatSuggestions,
    getDemandRadar,
    getTrustSummary,
    listingAssist,
    listNeeds,
    rematchNeedRequest,
    smartSearch,
} from "../controllers/aiNeedController.js";

const router = express.Router();

router.use(protect);

router.get("/needs", listNeeds);
router.post("/needs", requireVerifiedStudent, createNeedRequest);
router.post("/needs/:id/rematch", requireVerifiedStudent, rematchNeedRequest);
router.post("/needs/:id/fulfill-link", requireVerifiedStudent, fulfillNeedItem);

router.post(
    "/listing-assist",
    requireVerifiedStudent,
    uploadSingleMemoryOrDisk.single("photo"),
    listingAssist
);
router.post("/smart-search", smartSearch);
router.post("/assistant", assistantChat);
router.get("/demand-radar", getDemandRadar);
router.post("/chat-suggest", getChatSuggestions);
router.get("/trust-summary/:userId", getTrustSummary);
router.post("/dispute-analyze/:disputeId", ...analyzeDisputeAdmin);

export default router;
