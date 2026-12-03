import express from "express";
import { protect } from "../middleware/auth.js";
import { requireRole } from "../middleware/roleCheck.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.use(protect, requireRole("ADMIN"));

router.get("/users", notImplemented("Admin list users"));
router.patch("/users/:id/verify", notImplemented("Admin verify student"));
router.get("/disputes", notImplemented("Admin list disputes"));
router.patch("/disputes/:id/resolve", notImplemented("Admin resolve dispute"));

export default router;
