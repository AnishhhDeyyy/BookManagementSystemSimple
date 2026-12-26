"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelOrderById = exports.getOrderById = exports.getAllOrder = exports.createOrder = void 0;
const order_validator_1 = require("../validators/order.validator");
const order_service_1 = require("../services/order.service");
const createOrder = async (req, res, next) => {
    try {
        console.log("KNjkjkdkc");
        const userId = req?.auth?.userId;
        if (!userId) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }
        const parsedData = order_validator_1.createOrderSchema.safeParse(req.body);
        if (!parsedData.success) {
            res.status(400).json({
                message: "Validation failed",
                errors: parsedData.error.flatten()
            });
            return;
        }
        const order = await (0, order_service_1.createOrderService)(req.body, userId);
        return res.status(200).json({
            message: "Order Created Successfully",
            data: order
        });
    }
    catch (err) {
        next(err);
    }
};
exports.createOrder = createOrder;
const getAllOrder = async (req, res, next) => {
    try {
        console.log("Hi..........");
        const page = Number(req?.query?.page || 1);
        const limit = Number(req?.query?.limit || 10);
        const skip = (page - 1) * limit;
        const userId = req?.auth?.userId;
        if (!userId) {
            throw new Error("Unauthorized");
        }
        const order = await (0, order_service_1.getAllOrderService)(page, limit, userId);
        return res.status(200).json({
            message: "All Orders Fetched Successfully",
            order
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getAllOrder = getAllOrder;
const getOrderById = async (req, res, next) => {
    try {
        const userId = req?.auth?.userId;
        const orders = await (0, order_service_1.getOrderByIdService)(req.params.id, userId);
        return res.status(200).json({
            message: "Order Fetched Successfully",
            orders
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getOrderById = getOrderById;
const cancelOrderById = async (req, res, next) => {
    try {
        const userId = req?.auth?.userId;
        const orders = await (0, order_service_1.cancelOrderByIdService)(req.params.id, userId);
        return res.status(400).json({
            message: "Order Cancelled Successfully",
            orders
        });
    }
    catch (err) {
        next(err);
    }
};
exports.cancelOrderById = cancelOrderById;
