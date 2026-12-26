"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error("JWT TOKEN  is not configured");
}
const authenticate = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        console.log("AuthHrader/.................");
        if (!authHeader?.startsWith("Bearer")) {
            res.status(401).json({
                success: false,
                message: "Access Token is not Valid"
            });
            return;
        }
        const token = authHeader?.split(" ")[1];
        if (!token) {
            res.status(401).json({
                success: false,
                message: "Access token is required",
            });
            return;
        }
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        if (typeof decoded === "string" || typeof decoded.userId !== "string" || typeof decoded.role !== "string") {
            res.status(401).json({
                success: false,
                message: "Invalid access token payload",
            });
            return;
        }
        const payload = {
            ...decoded,
            userId: decoded.userId,
            role: decoded.role
        };
        req.auth = {
            userId: payload.userId,
            role: payload.role,
        };
        next();
    }
    catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid or expired access token",
        });
    }
};
exports.authenticate = authenticate;
