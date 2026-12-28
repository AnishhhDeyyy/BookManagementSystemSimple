"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginAccountRateLimiter = exports.loginIpRateLimiter = void 0;
const express_rate_limit_1 = require("express-rate-limit");
const node_crypto_1 = require("node:crypto");
exports.loginIpRateLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later.",
    },
});
exports.loginAccountRateLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
        const email = req.body.email.trim().toLowerCase();
        const emailHash = (0, node_crypto_1.createHash)("sha256")
            .update(email)
            .digest("hex");
        return `login-account:${emailHash}`;
    },
    message: {
        success: false,
        message: "Too many failed login attempts for this account. Please try again later.",
    },
});
