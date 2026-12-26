import { Router } from "express";
import { validateBody } from "../middlewares/validate";
import { refundSchema } from "../validators/payment.refund.validator";
import { authenticate } from "../middlewares/auth.middleware";
import { refundPayment } from "../controllers/refund.controller";

const router = Router();
router.post("/create",validateBody(refundSchema),authenticate,refundPayment);
export default router;