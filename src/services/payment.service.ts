import { OrderStatus, OutboxEventType, PaymentProvider, PaymentStatus } from "../../generated/prisma/enums";
import { prisma } from "../config/prisma";
import { PaymentGatewayFactory } from "../factories/payment-gateway.factory";
import { idempotencyKeySchema, verifyPaymentInput } from "../validators/payment.validator";
import { HttpError } from "../utils/http-error";
import { id } from "zod/locales";

export async function createPaymentService(
  orderId: number,
  userId: string,
  provider: PaymentProvider,
  idempotencyKey: idempotencyKeySchema
): Promise<
{
    paymentId: number;
    gatewayOrderId: string | null;
    amount: number;
    currency:string;
    provider: PaymentProvider;

}
> {
    const order = await prisma.order.findUnique({
        where: {
            id: orderId
        }
    });
    if(!order){
        throw new Error("Order not Found");
    }
    const existingPayment = await prisma.payment.findUnique({
        where:{
            idempotencyKey: idempotencyKey
        }
    })
    if(existingPayment){
        if(existingPayment.orderId !== orderId || existingPayment.provider !== provider){
            throw new Error("Idempotency Key is already used with an order");
        }

  return {
    paymentId: existingPayment.id,
    gatewayOrderId: existingPayment.gatewayOrderId,
    amount: existingPayment.amount,
    currency: existingPayment.currency,
    provider: existingPayment.provider
  };
    }
    if(order.status !== OrderStatus.PENDING){
        throw new Error("Order is not ready for payment...");
    }
    if(order.userId != userId){
        throw new Error("You are not authorized to pay for this order");
    }
    if(order.status !== OrderStatus.PENDING){
        throw new Error("Order is not available for payment");
    }
    const gateway = PaymentGatewayFactory.getGateway(provider);

    const gatewayOrder = await gateway.createOrder(
        order.totalAmount,
        order.currency,
        `order_${order.id}`
    )

    const payment = await prisma.payment.create({
        data:{
            orderId: order.id,
            provider,
            amount: gatewayOrder.amount,
            currency: String(gatewayOrder.currency),
            status: PaymentStatus.CREATED,
            gatewayOrderId: gatewayOrder.gatewayOrderId,
            idempotencyKey: idempotencyKey
        }
    })

    const updatedPayment = await prisma.payment.update({
        where:{id: payment.id},
        data:{
            gatewayOrderId: gatewayOrder.gatewayOrderId,
            amount: gatewayOrder.amount,
            currency: gatewayOrder.currency
        }
    })
     return {
        paymentId: payment.id,
        gatewayOrderId: payment.gatewayOrderId,
        amount: payment.amount,
        currency: payment.currency,
        provider: payment.provider
    };
}

export async function verifyPaymentService(
    data: verifyPaymentInput,
    userId: string
) : Promise<{
     paymentId: number,
    verified: boolean,
    status: PaymentStatus
}
>{
    // throw new Error("djkdjk");
     const { paymentId, gatewayPaymentId, signature } = data;
     const payment = await prisma.payment.findUnique({
        where: {id: paymentId},
        include: {order: true}
     });
     if(!payment){
        throw new Error("Payment is not found");
     }
     if(payment.order.userId !== userId){
        throw new Error("You are not authorized to pay this order");
     }
     if(!payment.gatewayOrderId){
        throw new Error("Gateway order id is not found");
     }
     if (payment.provider !== PaymentProvider.RAZORPAY) {
        throw new Error("Payment provider is not supported for verification");
     }
     const gateway = PaymentGatewayFactory.getGateway(payment.provider);
     const isValid = await gateway.verifyPaymentSignature(payment.gatewayOrderId,gatewayPaymentId,signature);
     if(!isValid){
        throw new Error("Invalid payment signature");
     }

     const findPaymentStatus = await prisma.payment.findUnique({
        where:{id : payment.id},
        select:{status: true}
     })

     console.log("FindPaymentStatus",findPaymentStatus);
     if(findPaymentStatus?.status === PaymentStatus.SUCCESS){
        throw new Error("payment already processed")
     }

     const updatedPayment = await prisma.$transaction(async (tx) => {
        const result = await tx.payment.updateMany({
            where: { id: payment.id ,
                status: PaymentStatus.CREATED
            },
            data: {
                gatewayPaymentId,
                status: PaymentStatus.SUCCESS,
            },
        });
        if(result.count === 0){
            throw new Error("Payment already processed")
        }
        await tx.order.update({
            where: { id: payment.orderId },
            data: { status: OrderStatus.PAID },
        });
            // Find User Email
            const user = await prisma.order.findUnique({
                where: {
                    id: payment.orderId
                },
                select:{
                    userId: true
                }
            })
        //    console.log("Userid.........",userId?.userId);
           const userId = user?.userId;
            const userEmail = await prisma.user.findUnique({
                where: {
                    id: String(userId)
                },
                select:{
                    email: true
                }
            })
            console.log("EMail",userEmail?.email);
            const userEmailFinal = userEmail?.email;
        
             //create notification event

        await tx.outboxEvent.create({
            data:{
                eventType: OutboxEventType.PAYMENT_SUCCESS,
                aggregateType:"Payment",
                aggregateId: payment?.id!,
                payload:{
                    paymentId: payment?.id,
                    orderId: payment?.orderId,
                    amount: payment?.amount,
                    currency: payment?.currency,
                    email: userEmailFinal
                }
            }
        })
           return tx.payment.findUniqueOrThrow({
            where:{id: payment.id}
           });
    });

      
     return{
        paymentId: updatedPayment.id,
        verified: true,
        status: updatedPayment.status
     }

}

export async function getPaymentByIdService(
    id: number,
    userId: string
): Promise<{
    gatewayorderId: string,
    gatewayPaymentId: string,
    status: PaymentStatus
}> {
    const useridd ="451651212";
    const payment = await prisma.payment.findUnique({
        where: {
            id,
            order:{
                userId
            }
        },
        include:{
            order: true
        },
    });
    if(payment === null){
        throw new HttpError(404, "Payment is not found with this id!");
    }
    if (payment.order.userId !== userId) {
        throw new HttpError(403, "You are not authorized to view this payment");
    }
    return{
        gatewayorderId: payment.gatewayOrderId!,
        gatewayPaymentId: payment.gatewayPaymentId!,
        status: payment.status
    }
}


export async function getPaymentRefundsService(
    paymentId: number,
    userId: string,
    page: number,
    limit: number
) {
    return prisma.$transaction(async (tx) => {
        // 1. Check that the payment belongs to this user
        const payment = await tx.payment.findFirst({
            where: {
                id: paymentId,
                order: {
                    userId,
                },
            },
            select: {
                id: true,
            },
        });

        if (!payment) {
            throw new Error("Payment not found");
        }

        // 2. Calculate how many records to skip
        const skip = (page - 1) * limit;

        // 3. Fetch refunds and total count
        const [refunds, total] = await Promise.all([
            tx.refund.findMany({
                where: {
                    paymentId,
                },
                select: {
                    id: true,
                    gatewayRefundId: true,
                    amount: true,
                    currency: true,
                    status: true,
                    createdAt: true,
                },
                orderBy: {
                    createdAt: "desc",
                },
                skip,
                take: limit,
            }),

            tx.refund.count({
                where: {
                    paymentId,
                },
            }),
        ]);

        // 4. Return refunds with pagination details
        return {
            refunds: refunds.map((refund) => ({
                refundId: refund.id,
                gatewayRefundId: refund.gatewayRefundId,
                amount: refund.amount,
                currency: refund.currency,
                status: refund.status,
                createdAt: refund.createdAt,
            })),

            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    });
}
