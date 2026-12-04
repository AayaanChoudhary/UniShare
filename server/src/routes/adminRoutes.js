import express from "express";
import {
    createCategoryAdmin,
    getAuditLogs,
    getDashboardStats,
    listCategoriesAdmin,
    listDisputesAdmin,
    listItemsAdmin,
    listUsers,
    moderateItem,
    resolveDispute,
    toggleCategoryAdmin,
    toggleSuspendUser,
    verifyStudent,
} from "../controllers/adminController.js";
import { protect } from "../middleware/auth.js";
import { requireRole } from "../middleware/roleCheck.js";

const router = express.Router();

router.use(protect, requireRole("ADMIN"));

router.get("/stats", getDashboardStats);
router.get("/users", listUsers);
router.patch("/users/:id/verify", verifyStudent);
router.patch("/users/:id/suspend", toggleSuspendUser);
router.get("/items", listItemsAdmin);
router.patch("/items/:id/moderate", moderateItem);
router.get("/disputes", listDisputesAdmin);
router.patch("/disputes/:id/resolve", resolveDispute);
router.get("/categories", listCategoriesAdmin);
router.post("/categories", createCategoryAdmin);
router.patch("/categories/:id", toggleCategoryAdmin);
router.get("/audit-logs", getAuditLogs);

export default router;
