"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refundSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.refundSchema = zod_1.default.object({
    paymentId: zod_1.default.number().int().positive(),
    amount: zod_1.default.number().int().positive(),
    idempotencyKey: zod_1.default.string().trim().min(1, "Idempotency Key is Required").max(255, "Idempotency key is too long")
}).strict();
