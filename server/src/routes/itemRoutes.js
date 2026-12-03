import express from "express";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";

const router = express.Router();

const notImplemented = (name) => (_req, res) => {
    res.status(501).json({ message: `${name} endpoint is not implemented yet.` });
};

router.get("/", notImplemented("List items"));
router.get("/:id", notImplemented("Get item details"));
router.post("/", protect, requireVerifiedStudent, notImplemented("Create item"));
router.patch("/:id", protect, requireVerifiedStudent, notImplemented("Update item"));
router.delete("/:id", protect, requireVerifiedStudent, notImplemented("Delete item"));

export default router;
