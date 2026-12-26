import { RequestHandler } from "express";
import { createOrderSchema } from "../validators/order.validator";
import { cancelOrderByIdService, createOrderService, getAllOrderService, getOrderByIdService } from "../services/order.service";

export const createOrder: RequestHandler = async(req,res,next) => {
    try{
        console.log("KNjkjkdkc");
        
        const userId = req?.auth?.userId;
        if(!userId){
            return res.status(401).json({
                message: "Unauthorized"
            });

        }
        const parsedData = createOrderSchema.safeParse(req.body);

        if (!parsedData.success) {
            res.status(400).json({
                message: "Validation failed",
                errors: parsedData.error.flatten()
            });
            return;
        }

        const order = await createOrderService(req.body,userId);
        return res.status(200).json({
            message:"Order Created Successfully",
            data: order
        })
    }catch(err){
        next(err);
    }
}

export const getAllOrder: RequestHandler = async(req,res,next) => {
    try{
        console.log("Hi..........");
        
        const page = Number(req?.query?.page || 1);
        const limit = Number(req?.query?.limit || 10);
        const skip = (page - 1 ) * limit;
        const userId = req?.auth?.userId;
        if(!userId){
            throw new Error("Unauthorized");
        }
        const order = await getAllOrderService(page,limit,userId);
        return res.status(200).json({
            message: "All Orders Fetched Successfully",
            order
        })
    }catch(err){
        next(err);
    }
}

export const getOrderById:RequestHandler<{id:string}> = async(req,res,next) => {
    try{
        const userId  = req?.auth?.userId;

        const orders = await getOrderByIdService(req.params.id,userId!);
        return res.status(200).json({
            message: "Order Fetched Successfully",
            orders
        })

    }catch(err){
        next(err);
    }
}

export const cancelOrderById: RequestHandler<{id: string}> = async(req,res,next) => {
    try{
        const userId = req?.auth?.userId;
        const orders = await cancelOrderByIdService(req.params.id,userId!);
        return res.status(400).json({
            message: "Order Cancelled Successfully",
            orders
        })
    }catch(err){
        next(err);
    }
}