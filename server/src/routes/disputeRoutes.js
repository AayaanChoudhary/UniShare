import express from "express";
import { protect } from "../middleware/auth.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.use(protect);

router.get("/", notImplemented("List disputes"));
router.post("/", notImplemented("Create dispute"));
router.post("/reviews", notImplemented("Submit review"));

export default router;
