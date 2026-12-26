"use strict";
// import {
//   PaymentProvider,
//   PaymentStatus,
//   RefundStatus,
// } from "../../generated/prisma/enums";
Object.defineProperty(exports, "__esModule", { value: true });
// import { prisma } from "../config/prisma";
// import { PaymentGatewayFactory } from "../factories/payment-gateway.factory";
// import { CreateRefundInput } from "../validators/refund.validator";
// export async function createRefundService(
//   data: CreateRefundInput,
//   userId: string
// ): Promise<{
//   refundId: number;
//   gatewayRefundId: string | null;
//   paymentId: number;
//   amount: number;
//   status: RefundStatus;
// }> {
//   const { paymentId, amount, idempotencyKey } = data;
//   // 1. Check whether this request was already submitted
//   const existingRefund = await prisma.refund.findUnique({
//     where: { idempotencyKey },
//   });
//   if (existingRefund) {
//     if (
//       existingRefund.paymentId !== paymentId ||
//       existingRefund.amount !== amount
//     ) {
//       throw new Error("Idempotency key was already used for another refund");
//     }
//     return {
//       refundId: existingRefund.id,
//       gatewayRefundId: existingRefund.gatewayRefundId,
//       paymentId: existingRefund.paymentId,
//       amount: existingRefund.amount,
//       status: existingRefund.status,
//     };
//   }
//   // 2. Reserve the refund amount in our database
//   const refund = await prisma.$transaction(
//     async (tx) => {
//       const payment = await tx.payment.findUnique({
//         where: { id: paymentId },
//         include: { order: true },
//       });
//       if (!payment) {
//         throw new Error("Payment not found");
//       }
//       if (payment.order.userId !== userId) {
//         throw new Error("You are not authorized to refund this payment");
//       }
//       if (
//         payment.status !== PaymentStatus.SUCCESS &&
//         payment.status !== PaymentStatus.PARTIALLY_REFUNDED
//       ) {
//         throw new Error("Payment is not eligible for refund");
//       }
//       if (payment.provider !== PaymentProvider.RAZORPAY) {
//         throw new Error("Refund provider is not supported yet");
//       }
//       // Calculate already reserved and completed refund amounts
//       const refundTotal = await tx.refund.aggregate({
//         where: {
//           paymentId,
//           status: {
//             in: [RefundStatus.PENDING, RefundStatus.PROCESSED],
//           },
//         },
//         _sum: {
//           amount: true,
//         },
//       });
//       const alreadyRefunded = refundTotal._sum.amount ?? 0;
//       const remainingAmount = payment.amount - alreadyRefunded;
//       if (amount > remainingAmount) {
//         throw new Error("Refund amount exceeds the remaining refundable amount");
//       }
//       if (amount <= 0) {
//         throw new Error("Refund amount must be greater than zero");
//       }
//       // Create a pending refund to reserve the amount
//       return tx.refund.create({
//         data: {
//           paymentId,
//           amount,
//           currency: payment.currency,
//           idempotencyKey,
//           status: RefundStatus.PENDING,
//         },
//       });
//     },
//     {
//       isolationLevel: "Serializable",
//     }
//   );
//   // 3. Call Razorpay outside the database transaction
//   const payment = await prisma.payment.findUniqueOrThrow({
//     where: { id: paymentId },
//   });
//   const gateway = PaymentGatewayFactory.getGateway(payment.provider);
//   const gatewayRefund = await gateway.createRefund(
//     payment.gatewayPaymentId!,
//     amount,
//     `refund_${refund.id}`
//   );
//   // 4. Validate the gateway response
//   if (
//     gatewayRefund.amount !== refund.amount ||
//     gatewayRefund.currency !== refund.currency
//   ) {
//     throw new Error("Gateway refund amount or currency mismatch");
//   }
//   let refundStatus: RefundStatus;
//   switch (gatewayRefund.status.toLowerCase()) {
//     case "processed":
//       refundStatus = RefundStatus.PROCESSED;
//       break;
//     case "failed":
//       refundStatus = RefundStatus.FAILED;
//       break;
//     default:
//       refundStatus = RefundStatus.PENDING;
//   }
//   // 5. Update refund and payment status
//   const updatedRefund = await prisma.$transaction(async (tx) => {
//     const updated = await tx.refund.update({
//       where: { id: refund.id },
//       data: {
//         gatewayRefundId: gatewayRefund.gatewayRefundId,
//         status: refundStatus,
//       },
//     });
//     if (refundStatus === RefundStatus.PROCESSED) {
//       const processedTotal = await tx.refund.aggregate({
//         where: {
//           paymentId,
//           status: RefundStatus.PROCESSED,
//         },
//         _sum: {
//           amount: true,
//         },
//       });
//       const totalRefunded = processedTotal._sum.amount ?? 0;
//       await tx.payment.update({
//         where: { id: paymentId },
//         data: {
//           status:
//             totalRefunded >= payment.amount
//               ? PaymentStatus.REFUNDED
//               : PaymentStatus.PARTIALLY_REFUNDED,
//         },
//       });
//     }
//     return updated;
//   });
//   return {
//     refundId: updatedRefund.id,
//     gatewayRefundId: updatedRefund.gatewayRefundId,
//     paymentId: updatedRefund.paymentId,
//     amount: updatedRefund.amount,
//     status: updatedRefund.status,
//   };
// }
