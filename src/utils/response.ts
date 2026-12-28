import { Response } from "express";

interface SuccessResponse<T>{
    success: true,
    message: string,
    data: T
}

interface SuccessWithoutDataResponse<T>{
    success: true,
    message: string
}

export function sendSuccessWithOutData<T>(
    res: Response,
    statusCode: number,
    message: string
){
 const response : SuccessWithoutDataResponse<T> = {
        success: true,
        message,
    }
    return res.status(statusCode).json(response);
}

export function sendSuccess<T>(
    res: Response,
    statusCode: number,
    message: string,
    data:T
){
    const response : SuccessResponse<T> = {
        success: true,
        message,
        data
    }
    return res.status(statusCode).json(response);
}