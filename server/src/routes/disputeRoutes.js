import express from "express";
import {
    createDispute,
    listDisputes,
    listUserReviews,
    submitReview,
} from "../controllers/disputeController.js";
import { protect } from "../middleware/auth.js";
import { uploadEvidencePhotos } from "../middleware/upload.js";

const router = express.Router();

router.use(protect);

router.get("/", listDisputes);
router.post("/", uploadEvidencePhotos.array("photos", 4), createDispute);
router.post("/reviews", submitReview);
router.get("/reviews/:userId", listUserReviews);

export default router;
