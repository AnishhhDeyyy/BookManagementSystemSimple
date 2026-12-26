import z from "zod"
export const refundSchema = z.object({
    paymentId: z.number().int().positive(),
    amount: z.number().int().positive(),
    idempotencyKey: z.string().trim().min(1,"Idempotency Key is Required").max(255,"Idempotency key is too long")
}).strict();

export type createRefund = z.infer< typeof refundSchema> 