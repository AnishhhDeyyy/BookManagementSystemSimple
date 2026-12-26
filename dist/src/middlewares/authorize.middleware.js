"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRoles = void 0;
const ROLES = ["USER", "ADMIN"];
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.auth) {
            res.status(401).json({
                success: false,
                message: "Authentication required",
            });
            return;
        }
        const userRole = req.auth.role;
        if (!ROLES.includes(userRole)) {
            res.status(403).json({
                success: false,
                message: "Invalid user role",
            });
            return;
        }
        if (!allowedRoles.includes(userRole)) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to perform this action",
            });
            return;
        }
        next();
    };
};
exports.authorizeRoles = authorizeRoles;
