"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyPaymentSchema = exports.idempotencyKeySchema = exports.createPaymentSchema = void 0;
const zod_1 = require("zod");
exports.createPaymentSchema = zod_1.z.object({
    orderId: zod_1.z.coerce.number().int().positive(),
    provider: zod_1.z.enum(["RAZORPAY", "STRIPE"])
});
exports.idempotencyKeySchema = zod_1.z.string().trim().min(1, "Idempotency Key is required").max(255, "Idempotency key is too long");
exports.verifyPaymentSchema = zod_1.z.object({
    paymentId: zod_1.z.number().int().positive(),
    gatewayPaymentId: zod_1.z.string().trim().min(1),
    signature: zod_1.z.string().regex(/^[a-f0-9]{64}$/i, "Invalid Razorpay signature"),
}).strict();
