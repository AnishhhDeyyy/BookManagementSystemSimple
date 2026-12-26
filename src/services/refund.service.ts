import id from "zod/v4/locales/id.js"
import { PaymentStatus, RefundStatus } from "../../generated/prisma/enums"
import { prisma } from "../config/prisma"
import { createRefund } from "../validators/payment.refund.validator"
import { serialize } from "node:v8"
import { PaymentGatewayFactory } from "../factories/payment-gateway.factory"

export async function createRefundService(
    data: createRefund,
    userId: string
): Promise<
    {
        refundId: number,
        gatewayRefundId: string | null,
        paymentId: number,
        amount: number,
        status: RefundStatus
    }
> {
    const existingRefund = await prisma.refund.findUnique({
        where: {
            idempotencyKey: data.idempotencyKey
        }
    })
    if (existingRefund) {
        if (existingRefund.paymentId !== data.paymentId || existingRefund.amount !== data.amount) {
            throw new Error("Idempotency Key is used for another request!");
        }
        return {
            refundId: existingRefund.id,
            gatewayRefundId: existingRefund.gatewayRefundId,
            paymentId: existingRefund.paymentId,
            amount: existingRefund.amount,
            status: existingRefund.status,
        };
    }
    const { paymentId, idempotencyKey, amount } = data;
    const refund = await prisma.$transaction(
        async (tx) => {
            const payment = await prisma.payment.findUnique({
                where: { id: data.paymentId },
                include: { order: true }
            });
            if (!payment) {
                throw new Error("Payment Id is not found!!");
            }
            if (payment.order.userId !== userId) {
                throw new Error("You are not authorized to pay this amount!!");
            }
            if (payment.status !== PaymentStatus.PARTIALLY_REFUNDED && payment.status !== PaymentStatus.SUCCESS) {
                throw new Error("Payment is not eligible for refund");
            }
            const paymentId = data.paymentId;
            const amount = data.amount;
            const idempotencyKey = data.idempotencyKey;
            const refundTotal = await tx.refund.aggregate({
                where: {
                    paymentId,
                    status: {
                        in: [RefundStatus.PENDING, RefundStatus.PROCESSED],
                    },
                },
                _sum: {
                    amount: true
                }
            })
            const alreadyRefunded = refundTotal?._sum.amount ?? 0;
            const remainingAmount = payment.amount - alreadyRefunded;
            if (remainingAmount < amount) {
                throw new Error("Amount is exceedes the remainning amount");
            }
            if (amount <= 0) {
                throw new Error("Amount cant be in negative number");
            }
            return tx.refund.create(
                {
                    data: {
                        paymentId,
                        amount,
                        currency: payment.currency,
                        idempotencyKey,
                        status: RefundStatus.PENDING,

                    }
                }
            )
        },
        {
            isolationLevel: "Serializable"
        }
    )
    const payment = await prisma.payment.findUniqueOrThrow({
        where: {
            id: paymentId
        }
    })

    const gateway = PaymentGatewayFactory.getGateway(payment.provider);
    const gatewayRefund = await gateway.createRefund(
        payment.gatewayPaymentId!,
        amount,
        `refund_${refund.id}`

    )
 if (
    gatewayRefund.amount !== refund.amount ||
    gatewayRefund.currency !== refund.currency
  ) {
    throw new Error("Gateway refund amount or currency mismatch");
  }
  let refundStatus:RefundStatus;
  switch(gatewayRefund.status.toLowerCase()){
    case "processed":
        refundStatus = RefundStatus.PROCESSED;
        break;
    case "failed":
        refundStatus = RefundStatus.FAILED;
        break;
    default:
        refundStatus = RefundStatus.PENDING;
  }
  const updatedRefund = await prisma.$transaction(async(tx) => {
    const updated = await tx.refund.update({
        where: {id: refund.id},
        data: {
            gatewayRefundId: gatewayRefund.gatewayRefundId,
            status: refundStatus
        }
    })
   if(refundStatus == RefundStatus.PROCESSED){
    const processTotal = await tx.refund.aggregate({
        where:{
            paymentId,
            status: RefundStatus.PROCESSED
        },
        _sum:{
            amount: true
        }
    })
    const totalAmount = processTotal._sum.amount ?? 0;
    await tx.payment.update({
        where: { 
            id: paymentId
        },
        data:{
            status: totalAmount >= payment.amount ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED
        }
    })
  }
  return updated; 
});
 

    return {
        refundId: updatedRefund.id,
        gatewayRefundId: updatedRefund.gatewayRefundId,
        paymentId: updatedRefund.paymentId,
        amount: updatedRefund.amount,
        status: updatedRefund.status
    }
}