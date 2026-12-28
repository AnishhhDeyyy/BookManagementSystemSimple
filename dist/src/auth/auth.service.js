"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshAccessToken = exports.authLoginService = exports.resendOtpEmailService = exports.verifyEmailService = exports.signupService = void 0;
const node_crypto_1 = require("node:crypto");
const prisma_1 = require("../config/prisma");
const http_error_1 = require("../utils/http-error");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const brevo_email_provider_1 = require("../Infra/email/brevo-email.provider");
const auth_helper_1 = require("./auth.helper");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_RESENDS_PER_HOUR = 5;
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY_DAYS = 7;
const hashOtp = (otp) => {
    const secret = process.env.OTP_HASH_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("OTP_HASH_SECRET must be configured securely");
    }
    return (0, node_crypto_1.createHmac)("sha256", secret).update(otp).digest("hex");
};
const signupService = async (input) => {
    const { name, email, password, phone } = input;
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: { email },
        select: { id: true }
    });
    if (existingUser) {
        throw new http_error_1.HttpError(409, "Email is already registered");
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, 12);
    const otp = (0, node_crypto_1.randomInt)(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    const user = await prisma_1.prisma.$transaction(async (tx) => {
        return tx.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: "USER",
                isEmailVerified: false,
                phone: phone,
                emailOTPs: {
                    create: {
                        email,
                        otpHash,
                        expiresAt
                    }
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isEmailVerified: true,
            }
        });
    });
    try {
        await brevo_email_provider_1.brevoEmailProvider.sendOtpEmail(user.email, otp);
    }
    catch (error) {
        console.error("OTP email delivary failed", error);
        throw new http_error_1.HttpError(503, "Account created, but verification email could not be sent. Please request a new verification code.");
    }
    return {
        userId: user.id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified
    };
};
exports.signupService = signupService;
const verifyEmailService = async (input) => {
    const { email, otp } = input;
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                isEmailVerified: true
            }
        });
        if (!user) {
            throw new http_error_1.HttpError(400, "Invalid or Expired Code");
        }
        if (user.isEmailVerified) {
            throw new http_error_1.HttpError(409, "Email is Already Verified");
        }
        const emailOTP = await tx.emailOTP.findFirst({
            where: {
                userId: user.id,
                usedAt: null,
            },
            orderBy: {
                createdAt: "desc"
            }
        });
        if (!emailOTP) {
            throw new http_error_1.HttpError(400, "Invalid or expired verification code");
        }
        const now = new Date();
        if (emailOTP.expiresAt <= now) {
            throw new http_error_1.HttpError(400, "Verification code has expired");
        }
        if (emailOTP.attempts >= MAX_OTP_ATTEMPTS) {
            throw new http_error_1.HttpError(429, "Maximum verification attempts exceeded");
        }
        const isValidOtp = (0, auth_helper_1.compareOtp)(otp, emailOTP.otpHash);
        if (!isValidOtp) {
            const attemptUpdate = await tx.emailOTP.updateMany({
                where: {
                    id: emailOTP.id,
                    usedAt: null,
                    attempts: {
                        lt: MAX_OTP_ATTEMPTS
                    }
                },
                data: {
                    attempts: {
                        increment: 1
                    }
                }
            });
            if (attemptUpdate.count === 0) {
                throw new http_error_1.HttpError(429, "Maximum verification attempts exceeded");
            }
            throw new http_error_1.HttpError(400, "Invalid verification code");
        }
        const otpUpdate = await tx.emailOTP.updateMany({
            where: {
                id: emailOTP.id,
                usedAt: null,
                attempts: {
                    lt: MAX_OTP_ATTEMPTS
                },
                expiresAt: {
                    gt: now
                }
            },
            data: {
                usedAt: now
            },
        });
        if (otpUpdate.count !== 1) {
            throw new http_error_1.HttpError(400, "Invalid or expired verification code");
        }
        const updatedUser = await tx.user.update({
            where: {
                id: user.id,
            },
            data: {
                isEmailVerified: true,
            },
            select: {
                email: true,
                isEmailVerified: true,
            },
        });
        return updatedUser;
    });
    return result;
};
exports.verifyEmailService = verifyEmailService;
const resendOtpEmailService = async (input) => {
    const { email } = input;
    const user = await prisma_1.prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            isEmailVerified: true
        }
    });
    if (!user) {
        throw new http_error_1.HttpError(404, "Account not found");
    }
    if (user.isEmailVerified) {
        throw new http_error_1.HttpError(409, "Email is already verified");
    }
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const recentOtps = await prisma_1.prisma.emailOTP.findMany({
        where: {
            userId: user.id,
            createdAt: {
                gte: oneHourAgo
            }
        },
        orderBy: {
            createdAt: "desc"
        },
        select: {
            createdAt: true
        }
    });
    if (recentOtps.length >= MAX_OTP_ATTEMPTS) {
        throw new http_error_1.HttpError(429, "Too Many OTP Requests.Try again Later");
    }
    if (recentOtps.length > 0) {
        const lastOtp = recentOtps[0];
        const diffSeconds = (now.getTime() - lastOtp.createdAt.getTime()) / 1000;
        if (diffSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
            throw new http_error_1.HttpError(429, "Please wait before requesting another OTP.");
        }
    }
    const otp = (0, node_crypto_1.randomInt)(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);
    await prisma_1.prisma.$transaction(async (tx) => {
        await tx.emailOTP.updateMany({
            where: {
                userId: user.id,
                usedAt: null,
            },
            data: {
                usedAt: now
            }
        });
        await tx.emailOTP.create({
            data: {
                userId: user.id,
                email: user.email,
                otpHash,
                expiresAt
            }
        });
    });
    try {
        await brevo_email_provider_1.brevoEmailProvider.sendOtpEmail(user.email, otp);
    }
    catch (err) {
        console.error("Resend OTP email failed:", err);
        throw new http_error_1.HttpError(503, "Unable to send verification email. Please try again later.");
    }
};
exports.resendOtpEmailService = resendOtpEmailService;
const authLoginService = async (input) => {
    const { email, password } = input;
    const user = await prisma_1.prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            role: true,
            isEmailVerified: true,
            isActive: true,
        }
    });
    if (!user) {
        throw new http_error_1.HttpError(401, "Invalid Email or Password");
    }
    const isPasswordValid = await bcryptjs_1.default.compare(password, user.password);
    if (!isPasswordValid) {
        throw new http_error_1.HttpError(401, "Invalid email or password");
    }
    if (!user.isEmailVerified) {
        throw new http_error_1.HttpError(403, "Please verify your email before logging in");
    }
    if (!user.isActive) {
        throw new http_error_1.HttpError(403, "Your account is inactive");
    }
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
    if (!accessTokenSecret || accessTokenSecret.length < 32) {
        throw new Error("ACCESS_TOKEN_SECRET is not configured securely");
    }
    const accessToken = jsonwebtoken_1.default.sign({
        sub: user.id,
        role: user.role,
    }, accessTokenSecret, {
        expiresIn: ACCESS_TOKEN_EXPIRY
    });
    const refreshToken = (0, auth_helper_1.generateRefreshToken)();
    const tokenHash = (0, auth_helper_1.hashRefreshToken)(refreshToken);
    const familyId = (0, node_crypto_1.randomUUID)();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    await prisma_1.prisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash,
            familyId,
            expiresAt
        }
    });
    const authResponse = {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
        accessToken,
        refreshToken,
    };
    return authResponse;
};
exports.authLoginService = authLoginService;
const refreshAccessToken = async (rawRefreshToken) => {
    if (!rawRefreshToken) {
        throw new http_error_1.HttpError(401, "Invalid refresh token");
    }
    const tokenHash = (0, auth_helper_1.hashRefreshToken)(rawRefreshToken);
    const now = new Date();
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const storedToken = await tx.refreshToken.findUnique({
            where: {
                tokenHash
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                        isActive: true,
                        isEmailVerified: true,
                    }
                }
            }
        });
        if (!storedToken) {
            return { status: "INVALID" };
        }
        if (storedToken.revokedAt) {
            await tx.refreshToken.updateMany({
                where: {
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data: {
                    revokedAt: now
                }
            });
            return { status: "REUSED" };
        }
        if (storedToken.expiresAt <= now) {
            return { status: "EXPIRED" };
        }
        if (!storedToken.user.isActive || !storedToken.user.isEmailVerified) {
            await tx.refreshToken.updateMany({
                where: {
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data: {
                    revokedAt: now
                }
            });
            return { status: "INACTIVE" };
        }
        const claimed = await tx.refreshToken.updateMany({
            where: {
                id: storedToken.id,
                revokedAt: null,
                expiresAt: {
                    gt: now
                }
            },
            data: {
                revokedAt: now
            }
        });
        if (claimed.count !== 1) {
            await tx.refreshToken.updateMany({
                where: {
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data: {
                    revokedAt: now
                }
            });
            return { status: "REUSED" };
        }
        const newRefreshToken = (0, auth_helper_1.generateRefreshToken)();
        const refreshExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
        await tx.refreshToken.create({
            data: {
                userId: storedToken.userId,
                tokenHash: (0, auth_helper_1.hashRefreshToken)(newRefreshToken),
                familyId: storedToken.familyId,
                expiresAt: refreshExpiresAt
            }
        });
        return {
            status: "SUCCESS",
            refreshToken: newRefreshToken,
            refreshExpiresAt,
            user: storedToken.user,
        };
    });
    if (result.status === "INVALID") {
        throw new http_error_1.HttpError(401, "Invalid refresh token");
    }
    if (result.status === "EXPIRED") {
        throw new http_error_1.HttpError(401, "Refresh token has expired");
    }
    if (result.status === "REUSED") {
        throw new http_error_1.HttpError(401, "Refresh token reuse detected. Please log in again.");
    }
    if (result.status === "INACTIVE") {
        throw new http_error_1.HttpError(401, "Session is no longer valid");
    }
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
    const accessToken = jsonwebtoken_1.default.sign({
        sub: result.user.id,
        role: result.user.role,
    }, accessTokenSecret, {
        expiresIn: ACCESS_TOKEN_EXPIRY
    });
    return {
        user: {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
        },
        accessToken,
        refreshToken: result.refreshToken,
        refreshExpiresAt: result.refreshExpiresAt,
    };
};
exports.refreshAccessToken = refreshAccessToken;
