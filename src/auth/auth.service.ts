import { createHmac, hash, randomInt } from "node:crypto";
import { SignupInput, VerifyEmailInput } from "./auth.validator";
import { prisma } from "../config/prisma";
import { HttpError } from "../utils/http-error";
import bcrypt, { compare } from "bcryptjs";
import { brevoEmailProvider } from "../Infra/email/brevo-email.provider";
import { compareOtp } from "./auth.helper";
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const hashOtp = (otp: string): string => {
    const secret = process.env.OTP_HASH_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error("OTP_HASH_SECRET must be configured securely");
    }

    return createHmac("sha256", secret).update(otp).digest("hex");
}

export const signupService = async (input: SignupInput) => {
    const { name, email, password,phone } = input;
    const existingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true }
    });
    if (existingUser) {
        throw new HttpError(409, "Email is already registered");
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(
        Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
    const user = await prisma.$transaction(async (tx) => {
        return tx.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: "USER",
                isEmailVerified: false,
                phone: phone,
                emailOTPs: {
                    create: {
                        email,
                        otpHash,
                        expiresAt
                    }
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isEmailVerified: true,
            }
        })
    });
    try{
        await brevoEmailProvider.sendOtpEmail(user.email,otp); 
    }catch(error){
        console.error("OTP email delivary failed",error);
          throw new HttpError(
      503,
      "Account created, but verification email could not be sent. Please request a new verification code."
    );
    }
    return {
        userId: user.id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified
    }
}

export const verifyEmailService = async(input: VerifyEmailInput) => {
    const { email, otp }  = input;
    const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: {email},
            select: {
                id: true,
                email: true,
                isEmailVerified: true
            }
        });

        if(!user){
            throw new HttpError(400,"Invalid or Expired Code");
        }
        if(user.isEmailVerified){
            throw new HttpError(409,"Email is Already Verified");
        }
        const emailOTP = await tx.emailOTP.findFirst({
            where: {
                userId: user.id,
                usedAt: null,
            },
            orderBy:{
                createdAt: "desc"
            }
        });
        if(!emailOTP){
            throw new HttpError(400,"Invalid or expired verification code");
        }
        const now = new Date();

        if(emailOTP.expiresAt <= now){
            throw new HttpError(400, "Verification code has expired");

        }
        if(emailOTP.attempts >= MAX_OTP_ATTEMPTS){
            throw new HttpError(429,"Maximum verification attempts exceeded");
        }
        const isValidOtp = compareOtp(otp,emailOTP.otpHash);
        if(!isValidOtp){
            const attemptUpdate = await tx.emailOTP.updateMany({
                where:{
                    id: emailOTP.id,
                    usedAt: null,
                    attempts:{
                        lt: MAX_OTP_ATTEMPTS
                    }
                },
                data:{
                    attempts:{
                        increment: 1
                    }
                }
            });
            if(attemptUpdate.count === 0){
                  throw new HttpError(
          429,
          "Maximum verification attempts exceeded"
        );
        }
         throw new HttpError(400, "Invalid verification code");
        }

        const otpUpdate = await tx.emailOTP.updateMany({
            where: {
                id: emailOTP.id,
                usedAt: null,
                attempts: {
                    lt: MAX_OTP_ATTEMPTS
                },
                expiresAt: {
                    gt: now
                }
            },
            data:{
                usedAt: now
            },

        });

        if(otpUpdate.count !== 1){
             throw new HttpError(
        400,
        "Invalid or expired verification code"
      );
        }
        const updatedUser = await tx.user.update({
      where: {
        id: user.id,
      },
      data: {
        isEmailVerified: true,
      },
      select: {
        email: true,
        isEmailVerified: true,
      },
    });

    return updatedUser;
    });
    return result;   
}