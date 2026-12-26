import {z} from "zod";
export const createPaymentSchema = z.object({
    orderId: z.coerce.number().int().positive(),
    provider: z.enum(["RAZORPAY","STRIPE"])
});

export const idempotencyKeySchema = z.string().trim().min(1,"Idempotency Key is required").max(255,"Idempotency key is too long")
export const verifyPaymentSchema = z.object({
    paymentId: z.number().int().positive(),
    gatewayPaymentId: z.string().trim().min(1),
    signature: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid Razorpay signature"),
}).strict();
export type verifyPaymentInput = z.infer<typeof verifyPaymentSchema>
export type createPaymentSchema = z.infer<typeof createPaymentSchema>
export type idempotencyKeySchema = z.infer<typeof idempotencyKeySchema>