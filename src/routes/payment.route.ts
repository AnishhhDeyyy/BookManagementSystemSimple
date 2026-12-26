import { Router } from "express";
import { createPaymentSchema, verifyPaymentSchema } from "../validators/payment.validator";
import { validateBody } from "../middlewares/validate";
import { authenticate } from "../middlewares/auth.middleware";
import { createPayment, getPaymentDetails, getPaymentRefunds, verifyPayment } from "../controllers/payment.controller";
const router = Router();
router.post('/create',validateBody(createPaymentSchema),authenticate,createPayment)
router.post('/verify',validateBody(verifyPaymentSchema),authenticate,verifyPayment);
router.get('/:id',authenticate,getPaymentDetails)
router.get('/refunds/:paymentId',authenticate,getPaymentRefunds)
export default router;
