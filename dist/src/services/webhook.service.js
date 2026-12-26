"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.proccessRazorpayWebhook = proccessRazorpayWebhook;
const node_crypto_1 = require("node:crypto");
const payment_webhook_validator_1 = require("../validators/payment.webhook-validator");
const prisma_1 = require("../config/prisma");
const enums_1 = require("../../generated/prisma/enums");
function verifyWebhookSignature(rawbody, signature, secret) {
    if (!/^[a-f0-9]{64}$/i.test(signature)) {
        return false;
    }
    const expectedSignature = (0, node_crypto_1.createHmac)("sha256", secret).update(rawbody).digest("hex");
    const received = Buffer.from(signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");
    return (received.length === expected.length
        && (0, node_crypto_1.timingSafeEqual)(received, expected));
}
function isUniqueConstraintError(error) {
    return (typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002");
}
async function proccessRazorpayWebhook(rawBody, signature, eventId) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
        throw new Error("Razorpay webhook secret is missing");
    }
    if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
        throw new Error("Invalid Razorpay webhook signature");
    }
    let parsedPayload;
    try {
        parsedPayload = JSON.parse(rawBody.toString("utf-8"));
    }
    catch {
        throw new Error("Invalid webhook JSON payload");
    }
    const result = payment_webhook_validator_1.razorpayRefundWebhookSchema.safeParse(parsedPayload);
    if (!result.success) {
        throw new Error("Invalid Razorpay refund werbhook payload");
    }
    const event = result.data;
    const refundData = event.payload.refund.entity;
    let expectedStatus = event.event === "refund.processed" ? "processed" : "failed";
    if (refundData.status !== expectedStatus) {
        throw new Error("Webhook event and refund status do not match");
    }
    try {
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.webhookEvent.create({
                data: {
                    provider: enums_1.PaymentProvider.RAZORPAY,
                    eventId,
                    event: event.event,
                    processedAt: new Date()
                },
            });
            const refund = await tx.refund.findUnique({
                where: {
                    gatewayRefundId: refundData.id
                },
                include: {
                    payment: true
                }
            });
            if (!refund) {
                throw new Error("Refund Record not Found");
            }
            if (refund.payment.provider != enums_1.PaymentProvider.RAZORPAY) {
                throw new Error("Refund provider mismatch");
            }
            if (refund.amount !== refundData.amount ||
                refund.currency !== refundData.currency) {
                throw new Error("Refund amount or currency mismatch");
            }
            if (refund.status !== enums_1.RefundStatus.PROCESSED) {
                let expectedStatuss = expectedStatus;
                await tx.refund.update({
                    where: {
                        id: refund.id
                    },
                    data: {
                        status: expectedStatus === 'processed' ? enums_1.RefundStatus.PROCESSED : enums_1.RefundStatus.FAILED
                    }
                });
            }
            const proccesedRefunds = await tx.refund.aggregate({
                where: {
                    paymentId: refund.paymentId,
                    status: enums_1.RefundStatus.PROCESSED
                },
                _sum: {
                    amount: true
                }
            });
            const totalRefund = proccesedRefunds._sum.amount ?? 0;
            let paymentStatus = enums_1.PaymentStatus.SUCCESS;
            if (totalRefund > 0) {
                paymentStatus = totalRefund >= refund.payment.amount ? enums_1.PaymentStatus.REFUNDED : enums_1.PaymentStatus.PARTIALLY_REFUNDED;
            }
            await tx.payment.update({
                where: {
                    id: refund.paymentId
                },
                data: {
                    status: paymentStatus
                }
            });
            await tx.webhookEvent.update({
                where: {
                    provider_eventId: {
                        provider: enums_1.PaymentProvider.RAZORPAY,
                        eventId,
                    },
                },
                data: {
                    processedAt: new Date(),
                },
            });
        }, {
            isolationLevel: "Serializable"
        });
    }
    catch (err) {
        if (isUniqueConstraintError(err)) {
            return;
        }
        throw err;
    }
}
