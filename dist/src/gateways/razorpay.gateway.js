"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RazorPayGateway = void 0;
const razorpay_1 = __importDefault(require("razorpay"));
const enums_1 = require("../../generated/prisma/enums");
const node_crypto_1 = require("node:crypto");
class RazorPayGateway {
    provider = enums_1.PaymentProvider.RAZORPAY;
    razorpay;
    secretKey;
    constructor() {
        const keyId = process.env.RAZORPAY_KEY_ID;
        const secretKey = process.env.RAZORPAY_KEY_SECRET;
        if (!keyId || !secretKey) {
            throw new Error("Razorpay cred is missing!");
        }
        this.secretKey = secretKey;
        this.razorpay = new razorpay_1.default({
            key_id: keyId,
            key_secret: secretKey
        });
    }
    async verifyPaymentSignature(gatewayOrderId, gatewayPaymentId, signature) {
        // throw new Error("Method not implemented.");
        if (!/^[a-f0-9]{64}$/i.test(signature)) {
            return false;
        }
        const payload = `${gatewayOrderId}|${gatewayPaymentId}`;
        const expectedSignature = (0, node_crypto_1.createHmac)("sha256", this.secretKey).update(payload).digest();
        const receivedSignature = Buffer.from(signature, "hex");
        return (0, node_crypto_1.timingSafeEqual)(expectedSignature, receivedSignature);
    }
    async createOrder(amount, currency, receipt) {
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
        };
    }
    async createRefund(gatewayPaymentId, amount, receipt) {
        const refund = await this.razorpay.payments.refund(gatewayPaymentId, {
            amount,
            receipt,
            speed: "normal",
        });
        return {
            gatewayRefundId: refund.id,
            amount: Number(refund.amount),
            currency: refund.currency,
            status: refund.status,
        };
    }
}
exports.RazorPayGateway = RazorPayGateway;
