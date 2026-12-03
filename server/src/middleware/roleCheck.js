export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Not authorized" });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Forbidden: requires role ${allowedRoles.join(" or ")}`,
            });
        }

        next();
    };
};

export const requireAdmin = requireRole("ADMIN");
export const requireStudent = requireRole("STUDENT", "ADMIN");

export default requireRole;
