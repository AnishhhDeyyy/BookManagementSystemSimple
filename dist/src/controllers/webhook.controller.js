"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePaymentWebhook = void 0;
const webhook_service_1 = require("../services/webhook.service");
const handlePaymentWebhook = async (req, res, next) => {
    try {
        const signature = req.header("x-razorpay-signature");
        const eventId = req.header("x-razorpay-event-id");
        console.log("Webhook diagnostics:", {
            hasSignature: Boolean(signature),
            hasEventId: Boolean(eventId),
            isBuffer: Buffer.isBuffer(req.body),
            bodyType: typeof req.body,
        });
        if (!signature || !eventId || !Buffer.isBuffer(req.body)) {
            res.status(400).json({
                success: false,
                message: "Invalid webhook request",
            });
            return;
        }
        await (0, webhook_service_1.proccessRazorpayWebhook)(req.body, signature, eventId);
        res.status(200).json({
            success: true,
            message: "Webhook processed successfully",
        });
    }
    catch (err) {
        next(err);
    }
};
exports.handlePaymentWebhook = handlePaymentWebhook;
