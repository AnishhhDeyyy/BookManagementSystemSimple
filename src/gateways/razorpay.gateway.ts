import Razorpay from "razorpay";
import { PaymentProvider } from "../../generated/prisma/enums";
import { PaymentGateway } from "./payment-gateway.interface";
import { createHmac, timingSafeEqual } from "node:crypto";


export class RazorPayGateway implements PaymentGateway {


    readonly provider = PaymentProvider.RAZORPAY;

    private readonly razorpay: Razorpay;
    private readonly secretKey: string;
    constructor() {
        const keyId = process.env.RAZORPAY_KEY_ID;
        const secretKey = process.env.RAZORPAY_KEY_SECRET;
        if (!keyId || !secretKey) {
            throw new Error("Razorpay cred is missing!");
        }
        this.secretKey = secretKey;
        this.razorpay = new Razorpay({
            key_id: keyId,
            key_secret: secretKey
        })
    }
    async verifyPaymentSignature(gatewayOrderId: string, gatewayPaymentId: string, signature: string): Promise<boolean> {
        // throw new Error("Method not implemented.");
        if (!/^[a-f0-9]{64}$/i.test(signature)) {
            return false;
        }
        const payload = `${gatewayOrderId}|${gatewayPaymentId}`;
        const expectedSignature = createHmac("sha256", this.secretKey).update(payload).digest();
        const receivedSignature = Buffer.from(signature, "hex");
        return timingSafeEqual(expectedSignature, receivedSignature);

    }


    async createOrder(amount: number, currency: string, receipt: string): Promise<{ gatewayOrderId: string; amount: number; currency: string; }> {
        //throw new Error("Method not implemented.");
        const totalAmount = amount * 100; // Convert to smallest currency unit (e.g., paise for INR)
        const order = await this.razorpay.orders.create({
            amount: totalAmount,
            currency,
            receipt
        });

        return {
            gatewayOrderId: order.id,
            amount: Number(order.amount),
            currency: order.currency
        }
    }

    async createRefund(gatewayPaymentId: string, amount: number, receipt: string): Promise<{ gatewayRefundId: string; amount: number; currency: string; status: string; }> {
        const refund = await this.razorpay.payments.refund(
            gatewayPaymentId,
            {
                amount,
                receipt,
                speed: "normal",
            }
        )
        return {
            gatewayRefundId: refund.id,
            amount: Number(refund.amount),
            currency: refund.currency,
            status: refund.status,
        };
    }

}
