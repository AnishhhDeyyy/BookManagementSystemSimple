import express,{ Router } from "express";
import { handlePaymentWebhook } from "../controllers/webhook.controller";

 const router =  Router();
 router.post("/razorpay",  express.raw({ type: "application/json" }), handlePaymentWebhook)
 export default router;