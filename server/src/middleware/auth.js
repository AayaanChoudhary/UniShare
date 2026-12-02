import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";

export const protect = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Not authorized" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
        if (!user || user.isSuspended) {
            return res.status(403).json({ message: "Account unavailable or suspended" });
        }
        req.user = user;
        next();
    } catch {
        res.status(401).json({ message: "Invalid token" });
    }
};

export const requireVerifiedStudent = (req, res, next) => {
    if (req.user.role === "ADMIN") return next();
    if (req.user.verificationStatus !== "APPROVED") {
        return res.status(403).json({ message: "University ID verification pending admin approval" });
    }
    next();
};

export const requireAdmin = (req, res, next) => {
    if (req.user.role !== "ADMIN") {
        return res.status(403).json({ message: "Platform Admin access required" });
    }
    next();
};