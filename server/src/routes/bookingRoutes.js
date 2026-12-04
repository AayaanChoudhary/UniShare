import express from "express";
import {
    approveBooking,
    cancelBooking,
    confirmPickup,
    confirmReturn,
    createBatchBookings,
    createBooking,
    declineBooking,
    getBooking,
    listBookings,
    requestExtension,
    respondExtension,
} from "../controllers/bookingController.js";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";
import { uploadEvidencePhotos } from "../middleware/upload.js";

const router = express.Router();

router.use(protect);

router.get("/", listBookings);
router.get("/:id", getBooking);
router.post("/", requireVerifiedStudent, createBooking);
router.post("/batch", requireVerifiedStudent, createBatchBookings);
router.patch("/:id/approve", requireVerifiedStudent, approveBooking);
router.patch("/:id/decline", requireVerifiedStudent, declineBooking);
router.patch("/:id/cancel", cancelBooking);
router.patch(
    "/:id/pickup",
    requireVerifiedStudent,
    uploadEvidencePhotos.array("photos", 4),
    confirmPickup
);
router.patch(
    "/:id/return",
    requireVerifiedStudent,
    uploadEvidencePhotos.array("photos", 4),
    confirmReturn
);
router.post("/:id/extensions", requireVerifiedStudent, requestExtension);
router.patch("/:id/extensions/:extId", requireVerifiedStudent, respondExtension);

export default router;
