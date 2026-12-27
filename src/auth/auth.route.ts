import Router from "express";
import { validateBody } from "../middlewares/validate";
import { signupSchema, verfiyEmailSchema } from "./auth.validator";
import { signup, verifyEmail } from "./auth.controller";
const router = Router();

router.post("/signup",validateBody(signupSchema),signup);
router.post("/verify-email",validateBody(verfiyEmailSchema),verifyEmail)
export default router;