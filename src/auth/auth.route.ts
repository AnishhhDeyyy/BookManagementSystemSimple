import Router from "express";
import { validateBody } from "../middlewares/validate";
import { forgotPasswordSchema, loginSchema, refreshTokenSchema, resendEmailOtpSchema, resetPasswordSchema, signupSchema, verfiyEmailSchema } from "./auth.validator";
import { forgotPasswordController, login, refershToken, resendOtpEmail, resetPasswordController, signup, verifyEmail } from "./auth.controller";
import { forgotPasswordRateLimiter, loginAccountRateLimiter, loginIpRateLimiter, resetPasswordRateLimiter } from "../middlewares/rate-limiter.middleware";
const router = Router();

router.post("/signup",validateBody(signupSchema),signup);
router.post("/verify-email",validateBody(verfiyEmailSchema),verifyEmail)
router.post("/resend-otp",validateBody(resendEmailOtpSchema),resendOtpEmail);
router.post("/login",loginIpRateLimiter, validateBody(loginSchema),loginAccountRateLimiter,login)
router.post("/refresh",validateBody(refreshTokenSchema),refershToken)
router.post("/forgot-password",forgotPasswordRateLimiter,validateBody(forgotPasswordSchema),forgotPasswordController);
router.post("/reset-password",resetPasswordRateLimiter,validateBody(resetPasswordSchema),resetPasswordController);
export default router;