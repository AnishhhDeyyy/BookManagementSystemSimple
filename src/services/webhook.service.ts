import { createHmac, timingSafeEqual } from "node:crypto";
import { razorpayRefundWebhookSchema } from "../validators/payment.webhook-validator";
import e from "express";
import { prisma } from "../config/prisma";
import { PaymentProvider, PaymentStatus, RefundStatus } from "../../generated/prisma/enums";


function verifyWebhookSignature(
    rawbody: Buffer,
    signature: string,
    secret: string
): boolean{
     if (!/^[a-f0-9]{64}$/i.test(signature)) {
        return false;
    }
    const expectedSignature = createHmac("sha256",secret).update(rawbody).digest("hex");
    const received = Buffer.from(signature,"hex");
    const expected = Buffer.from(expectedSignature,"hex");
    return (
        received.length === expected.length 
        && timingSafeEqual(received,expected)
    );
}
function isUniqueConstraintError(error: unknown): boolean{
    return (
        typeof error === "object" &&
          error !== null &&
        "code" in error &&
        error.code === "P2002"
    )
}

export async function proccessRazorpayWebhook(
    rawBody: Buffer,
    signature: string,
    eventId: string
) : Promise<void>{
    
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if(!webhookSecret){
        throw new Error("Razorpay webhook secret is missing");
    }
    if(!verifyWebhookSignature(rawBody,signature,webhookSecret)){
        throw new Error("Invalid Razorpay webhook signature");
    }
    
    let parsedPayload: unknown;

    try{
        parsedPayload = JSON.parse(rawBody.toString("utf-8"));
    }catch{
        throw new Error("Invalid webhook JSON payload");
    }
    const result = razorpayRefundWebhookSchema.safeParse(parsedPayload);
    if(!result.success){
        throw new Error("Invalid Razorpay refund werbhook payload");
    }
    const event = result.data;
    const refundData = event.payload.refund.entity;
    let expectedStatus = event.event === "refund.processed"? "processed" : "failed";
    if(refundData.status !== expectedStatus){
        throw new Error("Webhook event and refund status do not match");
    }    
    try{
        await prisma.$transaction(

            async(tx) => {
                await tx.webhookEvent.create({
                    data:{
                        provider: PaymentProvider.RAZORPAY,
                        eventId,
                        event: event.event,
                        processedAt: new Date()
                    },
                });
                const refund = await tx.refund.findUnique({
                    where:{
                        gatewayRefundId: refundData.id
                    },
                    include:{
                        payment: true
                    }
                })
                if(!refund){
                    throw new Error("Refund Record not Found");
                }
                if(refund.payment.provider != PaymentProvider.RAZORPAY){
                                        throw new Error("Refund provider mismatch");

                }
                if (
                    refund.amount !== refundData.amount ||
                    refund.currency !== refundData.currency
                ) {
                    throw new Error("Refund amount or currency mismatch");
                }
                if(refund.status !== RefundStatus.PROCESSED){
                                 let expectedStatuss = expectedStatus;
                    await tx.refund.update({
                        where:{
                            id: refund.id
                        },
                        data:{
                            status: 
                              expectedStatus === 'processed' ? RefundStatus.PROCESSED : RefundStatus.FAILED
                        }
                    });
                }
                const proccesedRefunds = await tx.refund.aggregate({
                    where: {
                        paymentId: refund.paymentId,
                        status: RefundStatus.PROCESSED
                    },
                    _sum:{
                        amount: true
                    }
                });
                const totalRefund = proccesedRefunds._sum.amount ?? 0;
                let paymentStatus : PaymentStatus = PaymentStatus.SUCCESS;
                if(totalRefund > 0){
                    paymentStatus = totalRefund >= refund.payment.amount ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;
                }
                await tx.payment.update({
                    where:{
                        id: refund.paymentId
                    },
                    data:{
                        status: paymentStatus
                    }
                });
                 await tx.webhookEvent.update({
                    where: {
                        provider_eventId: {
                            provider: PaymentProvider.RAZORPAY,
                            eventId,
                        },
                    },
                    data: {
                        processedAt: new Date(),
                    },
                });
            },
            {
                isolationLevel: "Serializable"
            }
        )
    }catch(err){
        if(isUniqueConstraintError(err)){
            return;
        }
        throw err;
    }

}