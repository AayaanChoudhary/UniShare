import express from "express";
import {
    adminLogin,
    forgotPassword,
    getIdDocument,
    getMe,
    getPublicProfile,
    login,
    register,
    resendOtp,
    resetPassword,
    updateMe,
    uploadUniversityId,
    verifyEmailOtp,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { uploadIdDocument } from "../middleware/upload.js";

const router = express.Router();

router.post("/register", register);
router.post("/verify-otp", verifyEmailOtp);
router.post("/resend-otp", resendOtp);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.post("/upload-id", protect, uploadIdDocument.single("idDocument"), uploadUniversityId);
router.get("/id-document/:filename", protect, getIdDocument);
router.get("/users/:id", protect, getPublicProfile);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
