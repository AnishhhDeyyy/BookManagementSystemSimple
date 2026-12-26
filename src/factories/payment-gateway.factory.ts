import { PaymentProvider } from "../../generated/prisma/enums";
import { PaymentGateway } from "../gateways/payment-gateway.interface";
import { RazorPayGateway } from "../gateways/razorpay.gateway";


export class PaymentGatewayFactory{
    private static gateways: Map<PaymentProvider,PaymentGateway> = new Map([
        [PaymentProvider.RAZORPAY,new RazorPayGateway()]
    ]);

    static getGateway(provider: PaymentProvider): PaymentGateway {
        const gateway = this.gateways.get(provider);
        if(!gateway){
            throw new Error(`Payment provider ${provider} is not supported`);
        }
        return gateway;
    }
}