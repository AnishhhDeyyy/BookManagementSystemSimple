import z  from "zod";
const refundEntitySchema = z.object({
    id: z.string(),
    entity: z.literal("refund"),
    amount: z.number().int().positive(),
    currency: z.string(),
    payment_id : z.string(),
    status: z.enum(["processed","failed"])
});

export const razorpayRefundWebhookSchema = z.object({
    entity: z.literal("event"),
    event: z.enum(["refund.processed", "refund.failed"]),
    payload: z.object({
        refund: z.object({
            entity: refundEntitySchema
        })
    })
});

export type RazorpayRefundWebhook = z.infer<typeof razorpayRefundWebhookSchema>