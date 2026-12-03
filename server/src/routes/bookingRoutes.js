import express from "express";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.use(protect);

router.get("/", notImplemented("List bookings"));
router.post("/", requireVerifiedStudent, notImplemented("Create booking"));
router.patch("/:id/approve", requireVerifiedStudent, notImplemented("Approve booking"));
router.patch("/:id/pickup", requireVerifiedStudent, notImplemented("Confirm pickup"));
router.patch("/:id/return", requireVerifiedStudent, notImplemented("Confirm return"));

export default router;
