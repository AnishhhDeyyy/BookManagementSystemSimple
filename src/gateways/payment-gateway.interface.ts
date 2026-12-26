import { PaymentProvider } from "../../generated/prisma/enums";


export interface PaymentGateway{
    readonly provider: PaymentProvider;

    createOrder(
        amount: number,
        currency: string,
        receipt: string
    ): Promise<{
        gatewayOrderId: string;
        amount: number;
        currency: string
    }>

    verifyPaymentSignature(
        gatewayOrderId: string,
        gatewayPaymentId: string,
        signature: string
    ): Promise<boolean>

    createRefund(
        gatewayPaymentId: string,
        amount: number,
        receipt: string
    ): Promise<{
        gatewayRefundId: string,
        amount: number,
        currency: string,
        status: string
    }>
}