import Router from "express";
import { validateBody } from "../middlewares/validate";
import { loginSchema, resendEmailOtpSchema, signupSchema, verfiyEmailSchema } from "./auth.validator";
import { login, resendOtpEmail, signup, verifyEmail } from "./auth.controller";
import { loginAccountRateLimiter, loginIpRateLimiter } from "../middlewares/rate-limiter.middleware";
const router = Router();

router.post("/signup",validateBody(signupSchema),signup);
router.post("/verify-email",validateBody(verfiyEmailSchema),verifyEmail)
router.post("/resend-otp",validateBody(resendEmailOtpSchema),resendOtpEmail);
router.post("/login",loginIpRateLimiter, validateBody(loginSchema),loginAccountRateLimiter,login)
export default router;