import { NextFunction, Response,Request } from "express";
import { sendSuccess, sendSuccessWithOutData } from "../utils/response";
import { prisma } from "../config/prisma";
import { authLoginService, forgotPassword, refreshAccessToken, resendOtpEmailService, resetPassword, signupService, verifyEmailService } from "./auth.service";
import { input, success } from "zod";
import { ref } from "node:process";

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

export const refershToken = async(req: Request,res:Response,next:NextFunction): Promise<void> => {
    try{
        const refreshToken = req.cookies?.refreshToken;
        console.log("RefreshToken",typeof refreshToken);
        
        if(!refreshToken || typeof refreshToken !== "string"){
            res.status(401).json({
                success: false,
                message: "Refresh Token is required"
            });
            return;
        }
        const result = await refreshAccessToken(refreshToken);
        res.cookie("refreshToken",result.refreshToken,{
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge: result.refreshExpiresAt.getTime() - Date.now(),
       });
       const data = {
        user: result.user,
        accessToken: result.accessToken
       }
       sendSuccess(res,200,"Access Token refreshed Successfully",data);
    }catch(error){
        next(error);
    }
}

export const forgotPasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await forgotPassword(req.body);

    sendSuccessWithOutData(res, 200, 
        "If an eligible account exists, a password reset code has been sent.");
  } catch (error) {
    next(error);
  }
};

export const resetPasswordController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await resetPassword(req.body);

    sendSuccessWithOutData(res, 200,
        "Password reset successful. Please log in with your new password.");
  } catch (error) {
    next(error);
  }
};