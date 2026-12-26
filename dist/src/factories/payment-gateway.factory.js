"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentGatewayFactory = void 0;
const enums_1 = require("../../generated/prisma/enums");
const razorpay_gateway_1 = require("../gateways/razorpay.gateway");
class PaymentGatewayFactory {
    static gateways = new Map([
        [enums_1.PaymentProvider.RAZORPAY, new razorpay_gateway_1.RazorPayGateway()]
    ]);
    static getGateway(provider) {
        const gateway = this.gateways.get(provider);
        if (!gateway) {
            throw new Error(`Payment provider ${provider} is not supported`);
        }
        return gateway;
    }
}
exports.PaymentGatewayFactory = PaymentGatewayFactory;
