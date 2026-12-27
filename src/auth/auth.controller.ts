import { NextFunction, Response,Request } from "express";
import { sendSuccess } from "../utils/response";
import { prisma } from "../config/prisma";
import { authLoginService, resendOtpEmailService, signupService, verifyEmailService } from "./auth.service";
import { input } from "zod";

export const signup = async(req:Request,res: Response,next:NextFunction):Promise<void> =>{
    try{
        const result = await signupService(req.body);
        sendSuccess(res,201,'Signup Successful.Please Verify Your Email',result);
    }catch(error){
        next(error);
    }
}

export const verifyEmail = async(req: Request, res: Response,next: NextFunction):Promise<void> => {
   
    try{
        const result = await verifyEmailService(req.body);
        sendSuccess(res,200,'Email Verified Successfully',result);
    }catch(error){
        next(error);
    }

}

export const resendOtpEmail = async(req: Request, res: Response , next: NextFunction): Promise<void> => {
    try{
        const result = await resendOtpEmailService(req.body);
        sendSuccess(res,200,"Verification Code Sent Successfully",result);
    }catch(error){
        next(error);
    }
}

export const login = async(req: Request,res: Response,next: NextFunction): Promise<void> => {
    try{
        const result = await authLoginService(req.body);
        const { refreshToken, ...responseData} = result;
         res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
        sendSuccess(res,200,"Logged in Successfully",result);
    }catch(error){
        next(error);
    }
}