import e, { RequestHandler } from "express";
import { createRefund, refundSchema } from "../validators/payment.refund.validator";
import { createRefundService } from "../services/refund.service";

export const refundPayment: RequestHandler<{}, {}, createRefund> = async (req, res, next) => {

    try {
        console.log("hellll");
        
        const parsedData = refundSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({
                success: false,
                message: "Invalid payment Refund request",
                errors: parsedData.error.flatten()
            })
        }
        const userId = req?.auth?.userId;
        if(!userId){
            res.status(401).json({
                success: false,
                message: "Unauthorized"
            })
        }
        const refund = await createRefundService(parsedData.data!,userId!);
        return res.status(200).json({
            success: true,
            message: "Invalid payment Refund request",
            data: refund
        })
    } catch (err) {
        console.log("ERRORRR..................",err);
        
        next(err);
    }
}