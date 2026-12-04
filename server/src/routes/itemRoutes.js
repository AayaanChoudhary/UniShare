import express from "express";
import {
    archiveItem,
    createItem,
    getItem,
    listCategories,
    listItems,
    updateItem,
} from "../controllers/itemController.js";
import { protect, requireVerifiedStudent } from "../middleware/auth.js";
import { uploadItemPhotos } from "../middleware/upload.js";

const router = express.Router();

// Optional auth check for mine=true on GET /api/items
const optionalAuth = (req, res, next) => {
    if (req.headers.authorization?.startsWith("Bearer ")) {
        return protect(req, res, next);
    }
    next();
};

router.get("/categories", listCategories);
router.get("/", optionalAuth, listItems);
router.get("/:id", getItem);
router.post("/", protect, requireVerifiedStudent, uploadItemPhotos.array("photos", 5), createItem);
router.patch("/:id", protect, requireVerifiedStudent, uploadItemPhotos.array("photos", 5), updateItem);
router.delete("/:id", protect, requireVerifiedStudent, archiveItem);

export default router;
