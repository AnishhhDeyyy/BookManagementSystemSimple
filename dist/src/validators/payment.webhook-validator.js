"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.razorpayRefundWebhookSchema = void 0;
const zod_1 = __importDefault(require("zod"));
const refundEntitySchema = zod_1.default.object({
    id: zod_1.default.string(),
    entity: zod_1.default.literal("refund"),
    amount: zod_1.default.number().int().positive(),
    currency: zod_1.default.string(),
    payment_id: zod_1.default.string(),
    status: zod_1.default.enum(["processed", "failed"])
});
exports.razorpayRefundWebhookSchema = zod_1.default.object({
    entity: zod_1.default.literal("event"),
    event: zod_1.default.enum(["refund.processed", "refund.failed"]),
    payload: zod_1.default.object({
        refund: zod_1.default.object({
            entity: refundEntitySchema
        })
    })
});
