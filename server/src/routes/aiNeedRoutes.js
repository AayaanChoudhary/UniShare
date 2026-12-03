import express from "express";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.use(protect);

router.get("/needs", notImplemented("List need requests"));
router.post("/needs", requireVerifiedStudent, notImplemented("Create AI need request"));
router.post("/listing-assist", requireVerifiedStudent, notImplemented("AI listing assist"));

export default router;
