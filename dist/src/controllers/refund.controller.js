"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refundPayment = void 0;
const payment_refund_validator_1 = require("../validators/payment.refund.validator");
const refund_service_1 = require("../services/refund.service");
const refundPayment = async (req, res, next) => {
    try {
        console.log("hellll");
        const parsedData = payment_refund_validator_1.refundSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({
                success: false,
                message: "Invalid payment Refund request",
                errors: parsedData.error.flatten()
            });
        }
        const userId = req?.auth?.userId;
        if (!userId) {
            res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }
        const refund = await (0, refund_service_1.createRefundService)(parsedData.data, userId);
        return res.status(200).json({
            success: true,
            message: "Invalid payment Refund request",
            data: refund
        });
    }
    catch (err) {
        console.log("ERRORRR..................", err);
        next(err);
    }
};
exports.refundPayment = refundPayment;
