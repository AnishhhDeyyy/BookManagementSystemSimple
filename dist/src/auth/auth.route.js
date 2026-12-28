"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const validate_1 = require("../middlewares/validate");
const auth_validator_1 = require("./auth.validator");
const auth_controller_1 = require("./auth.controller");
const rate_limiter_middleware_1 = require("../middlewares/rate-limiter.middleware");
const router = (0, express_1.default)();
router.post("/signup", (0, validate_1.validateBody)(auth_validator_1.signupSchema), auth_controller_1.signup);
router.post("/verify-email", (0, validate_1.validateBody)(auth_validator_1.verfiyEmailSchema), auth_controller_1.verifyEmail);
router.post("/resend-otp", (0, validate_1.validateBody)(auth_validator_1.resendEmailOtpSchema), auth_controller_1.resendOtpEmail);
router.post("/login", rate_limiter_middleware_1.loginIpRateLimiter, (0, validate_1.validateBody)(auth_validator_1.loginSchema), rate_limiter_middleware_1.loginAccountRateLimiter, auth_controller_1.login);
router.post("/refresh", (0, validate_1.validateBody)(auth_validator_1.refreshTokenSchema), auth_controller_1.refershToken);
exports.default = router;
