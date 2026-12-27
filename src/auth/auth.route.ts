import Router from "express";
import { validateBody } from "../middlewares/validate";
import { resendEmailOtpSchema, signupSchema, verfiyEmailSchema } from "./auth.validator";
import { resendOtpEmail, signup, verifyEmail } from "./auth.controller";
const router = Router();

router.post("/signup",validateBody(signupSchema),signup);
router.post("/verify-email",validateBody(verfiyEmailSchema),verifyEmail)
router.post("/resend-otp",validateBody(resendEmailOtpSchema),resendOtpEmail);
export default router;