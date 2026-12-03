import express from "express";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.use(protect);

router.get("/:bookingId", notImplemented("Get booking messages"));
router.post("/:bookingId", notImplemented("Send booking message"));

export default router;
