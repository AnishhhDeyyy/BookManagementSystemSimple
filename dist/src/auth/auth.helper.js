"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashRefreshToken = exports.generateRefreshToken = exports.compareOtp = void 0;
const node_crypto_1 = require("node:crypto");
const hashOtp = (otp) => {
    const secret = process.env.OTP_HASH_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("OTP_HASH_SECRET is not configured securely");
    }
    return (0, node_crypto_1.createHmac)("sha256", secret)
        .update(otp)
        .digest("hex");
};
const compareOtp = (otp, storedHash) => {
    const submittedHash = Buffer.from(hashOtp(otp), "hex");
    const originalHash = Buffer.from(storedHash, "hex");
    return (submittedHash.length === originalHash.length && (0, node_crypto_1.timingSafeEqual)(submittedHash, originalHash));
};
exports.compareOtp = compareOtp;
const generateRefreshToken = () => {
    return (0, node_crypto_1.randomBytes)(64).toString("base64url");
};
exports.generateRefreshToken = generateRefreshToken;
const hashRefreshToken = (token) => {
    return (0, node_crypto_1.createHash)("sha256").update(token).digest("hex");
};
exports.hashRefreshToken = hashRefreshToken;
