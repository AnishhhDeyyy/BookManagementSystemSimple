"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refershToken = exports.login = exports.resendOtpEmail = exports.verifyEmail = exports.signup = void 0;
const response_1 = require("../utils/response");
const auth_service_1 = require("./auth.service");
const signup = async (req, res, next) => {
    try {
        const result = await (0, auth_service_1.signupService)(req.body);
        (0, response_1.sendSuccess)(res, 201, 'Signup Successful.Please Verify Your Email', result);
    }
    catch (error) {
        next(error);
    }
};
exports.signup = signup;
const verifyEmail = async (req, res, next) => {
    try {
        const result = await (0, auth_service_1.verifyEmailService)(req.body);
        (0, response_1.sendSuccess)(res, 200, 'Email Verified Successfully', result);
    }
    catch (error) {
        next(error);
    }
};
exports.verifyEmail = verifyEmail;
const resendOtpEmail = async (req, res, next) => {
    try {
        const result = await (0, auth_service_1.resendOtpEmailService)(req.body);
        (0, response_1.sendSuccess)(res, 200, "Verification Code Sent Successfully", result);
    }
    catch (error) {
        next(error);
    }
};
exports.resendOtpEmail = resendOtpEmail;
const login = async (req, res, next) => {
    try {
        const result = await (0, auth_service_1.authLoginService)(req.body);
        const { refreshToken, ...responseData } = result;
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        (0, response_1.sendSuccess)(res, 200, "Logged in Successfully", result);
    }
    catch (error) {
        next(error);
    }
};
exports.login = login;
const refershToken = async (req, res, next) => {
    try {
        const refreshToken = req.cookies?.refreshToken;
        console.log("RefreshToken", typeof refreshToken);
        if (!refreshToken || typeof refreshToken !== "string") {
            res.status(401).json({
                success: false,
                message: "Refresh Token is required"
            });
            return;
        }
        const result = await (0, auth_service_1.refreshAccessToken)(refreshToken);
        res.cookie("refreshToken", result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge: result.refreshExpiresAt.getTime() - Date.now(),
        });
        const data = {
            user: result.user,
            accessToken: result.accessToken
        };
        (0, response_1.sendSuccess)(res, 200, "Access Token refreshed Successfully", data);
    }
    catch (error) {
        next(error);
    }
};
exports.refershToken = refershToken;
