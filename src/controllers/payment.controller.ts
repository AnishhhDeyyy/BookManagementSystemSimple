import e, { RequestHandler } from "express";
import { createPaymentSchema, idempotencyKeySchema, verifyPaymentInput, verifyPaymentSchema } from "../validators/payment.validator";
import { createPaymentService, getPaymentByIdService, getPaymentRefundsService, verifyPaymentService } from "../services/payment.service";
import { log } from "console";

export const createPayment: RequestHandler<{}, {}, createPaymentSchema> = async (req, res, next) => {

    try {
        console.log("Inside Create Payment Controller");
        // ("Inside Create Payment Controller");
        const parsedData = createPaymentSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({
                success: false,
                message: "Invalid payment request",
                errors: parsedData.error.flatten()
            });
            return;
        }
        const idempotencyKeyResult = idempotencyKeySchema.safeParse(req.header("Idempotency-Key"));
        if (!idempotencyKeyResult.success) {
            // throw new Error("A valid Idempotency-Key header is required");
            res.status(400).json({
                success: false,
                message: "A valid Idempotency-Key header is required",
            });
            return;
        }
        const { orderId, provider } = parsedData.data;
        const userId = req.auth?.userId;
        if (userId == null || userId === undefined) {
            return res.status(400).json({
                success: false,
                message: "User Id Not Found",
            })
        }
        const payment = await createPaymentService(orderId, userId, provider, idempotencyKeyResult.data);
        return res.status(201).json({
            success: true,
            message: "Payment order created successfully",
            data: payment,
        });

    } catch (err) {
        next(err);

    }
}

export const verifyPayment: RequestHandler<{},{},verifyPaymentInput> = async(req,res,next) => {
    try{
        console.log("Conntherhbdbjdbjhdjd");
        
        const parsedData = verifyPaymentSchema.safeParse(req.body);
        if(!parsedData.success){
            return res.status(400).json({
            success: false,
            message: "Invalid payment verification request",
            errors: parsedData.error.flatten(),
        });
        }
        const userId = req?.auth?.userId;
        if(userId === null){
            throw new Error("UNAUTHORIZED");
        }
        //const { paymentId, gatewayPaymentId, signature} = parsedData.data;
        const payment = await verifyPaymentService(parsedData.data,userId!);
        res.status(200).json({
            success: true,
            message: "Payment verification completed",
            data: payment,
            });
    }catch(err){
        console.log("Controlller Error",err);
        next(err);
    }
}

export const getPaymentDetails: RequestHandler<{ id: string }> = async (req, res, next) => {
    try{
        const userId = req?.auth?.userId;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        const paymentId = Number(req.params.id);
        if (!Number.isInteger(paymentId) || paymentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID",
            });
        }
        const payment = await getPaymentByIdService(paymentId, userId);
        return res.status(200).json({
            success: true,
            message: "Payment Data Fetched Successfully",
            data: payment
        })
    }catch(err){
        console.log("Errr",err);
        
        next(err);
    }
}


export const getPaymentRefunds: RequestHandler<
    { paymentId: string },
    unknown,
    unknown,
    { page?: string; limit?: string }
> = async (req, res, next) => {
    try {
        const userId = req.auth?.userId;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
            return;
        }

        const paymentId = Number(req.params.paymentId);
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);

        if (!Number.isSafeInteger(paymentId) || paymentId <= 0) {
            res.status(400).json({
                success: false,
                message: "Invalid payment ID",
            });
            return;
        }

        if (
            !Number.isSafeInteger(page) ||
            page <= 0 ||
            !Number.isSafeInteger(limit) ||
            limit <= 0 ||
            limit > 100
        ) {
            res.status(400).json({
                success: false,
                message: "Invalid pagination parameters",
            });
            return;
        }

        const refunds = await getPaymentRefundsService(
            paymentId,
            userId,
            page,
            limit
        );

        res.status(200).json({
            success: true,
            message: "Refund history fetched successfully",
            data: refunds,
        });
    } catch (error) {
        next(error);
    }
};
