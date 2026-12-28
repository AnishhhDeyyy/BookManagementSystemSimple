"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshTokenSchema = exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.loginSchema = exports.resendEmailOtpSchema = exports.verfiyEmailSchema = exports.signupSchema = void 0;
const zod_1 = require("zod");
exports.signupSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2).max(100),
    email: zod_1.z.string().trim().email().transform((value) => value.toLowerCase()),
    password: zod_1.z.string().min(8).max(72),
    phone: zod_1.z.string()
        .trim()
        .regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number")
        .optional(),
}).strict();
exports.verfiyEmailSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email().transform((value) => value.toLowerCase()),
    otp: zod_1.z.string().regex(/^\d{6}$/, "OTP must contain exactly 6 digits")
}).strict();
exports.resendEmailOtpSchema = zod_1.z.object({
    email: zod_1.z.string()
        .trim()
        .email()
        .transform((value) => value.toLowerCase()),
}).strict();
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string()
        .trim()
        .email("Invalid email address")
        .transform((value) => value.toLowerCase()),
    password: zod_1.z.string()
        .min(8, "Password must be at least 8 characters")
        .max(72, "Password is too long"),
}).strict();
exports.forgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Invalid Email Address").transform((value) => value.toLowerCase())
}).strict();
exports.resetPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Invalid Email Address").transform((value) => value.toLowerCase()),
    otp: zod_1.z.string().regex(/^\d{6}$/, "OTP must contain 6 digits")
});
exports.refreshTokenSchema = zod_1.z.object({}).strict();
