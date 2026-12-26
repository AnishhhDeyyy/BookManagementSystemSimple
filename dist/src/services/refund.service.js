"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRefundService = createRefundService;
const enums_1 = require("../../generated/prisma/enums");
const prisma_1 = require("../config/prisma");
const payment_gateway_factory_1 = require("../factories/payment-gateway.factory");
async function createRefundService(data, userId) {
    const existingRefund = await prisma_1.prisma.refund.findUnique({
        where: {
            idempotencyKey: data.idempotencyKey
        }
    });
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
    const refund = await prisma_1.prisma.$transaction(async (tx) => {
        const payment = await prisma_1.prisma.payment.findUnique({
            where: { id: data.paymentId },
            include: { order: true }
        });
        if (!payment) {
            throw new Error("Payment Id is not found!!");
        }
        if (payment.order.userId !== userId) {
            throw new Error("You are not authorized to pay this amount!!");
        }
        if (payment.status !== enums_1.PaymentStatus.PARTIALLY_REFUNDED && payment.status !== enums_1.PaymentStatus.SUCCESS) {
            throw new Error("Payment is not eligible for refund");
        }
        const paymentId = data.paymentId;
        const amount = data.amount;
        const idempotencyKey = data.idempotencyKey;
        const refundTotal = await tx.refund.aggregate({
            where: {
                paymentId,
                status: {
                    in: [enums_1.RefundStatus.PENDING, enums_1.RefundStatus.PROCESSED],
                },
            },
            _sum: {
                amount: true
            }
        });
        const alreadyRefunded = refundTotal?._sum.amount ?? 0;
        const remainingAmount = payment.amount - alreadyRefunded;
        if (remainingAmount < amount) {
            throw new Error("Amount is exceedes the remainning amount");
        }
        if (amount <= 0) {
            throw new Error("Amount cant be in negative number");
        }
        return tx.refund.create({
            data: {
                paymentId,
                amount,
                currency: payment.currency,
                idempotencyKey,
                status: enums_1.RefundStatus.PENDING,
            }
        });
    }, {
        isolationLevel: "Serializable"
    });
    const payment = await prisma_1.prisma.payment.findUniqueOrThrow({
        where: {
            id: paymentId
        }
    });
    const gateway = payment_gateway_factory_1.PaymentGatewayFactory.getGateway(payment.provider);
    const gatewayRefund = await gateway.createRefund(payment.gatewayPaymentId, amount, `refund_${refund.id}`);
    if (gatewayRefund.amount !== refund.amount ||
        gatewayRefund.currency !== refund.currency) {
        throw new Error("Gateway refund amount or currency mismatch");
    }
    let refundStatus;
    switch (gatewayRefund.status.toLowerCase()) {
        case "processed":
            refundStatus = enums_1.RefundStatus.PROCESSED;
            break;
        case "failed":
            refundStatus = enums_1.RefundStatus.FAILED;
            break;
        default:
            refundStatus = enums_1.RefundStatus.PENDING;
    }
    const updatedRefund = await prisma_1.prisma.$transaction(async (tx) => {
        const updated = await tx.refund.update({
            where: { id: refund.id },
            data: {
                gatewayRefundId: gatewayRefund.gatewayRefundId,
                status: refundStatus
            }
        });
        if (refundStatus == enums_1.RefundStatus.PROCESSED) {
            const processTotal = await tx.refund.aggregate({
                where: {
                    paymentId,
                    status: enums_1.RefundStatus.PROCESSED
                },
                _sum: {
                    amount: true
                }
            });
            const totalAmount = processTotal._sum.amount ?? 0;
            await tx.payment.update({
                where: {
                    id: paymentId
                },
                data: {
                    status: totalAmount >= payment.amount ? enums_1.PaymentStatus.REFUNDED : enums_1.PaymentStatus.PARTIALLY_REFUNDED
                }
            });
        }
        return updated;
    });
    return {
        refundId: updatedRefund.id,
        gatewayRefundId: updatedRefund.gatewayRefundId,
        paymentId: updatedRefund.paymentId,
        amount: updatedRefund.amount,
        status: updatedRefund.status
    };
}
