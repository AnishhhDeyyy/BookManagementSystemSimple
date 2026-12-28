import { createHmac, hash, randomInt, randomUUID } from "node:crypto";
import { ForgotPasswordInput, LoginInput, ResendEmailOtpInput, ResetPasswordInput, SignupInput, VerifyEmailInput } from "./auth.validator";
import { prisma } from "../config/prisma";
import { HttpError } from "../utils/http-error";
import bcrypt, { compare } from "bcryptjs";
import { brevoEmailProvider } from "../Infra/email/brevo-email.provider";
import { compareOtp, generateRefreshToken, hashRefreshToken } from "./auth.helper";
import { input } from "zod";
import { generateAccessToken } from "../utils/jwt";
import jwt from "jsonwebtoken"

const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

const MAX_OTP_RESENDS_PER_HOUR = 5;
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY_DAYS = 7;
const PASSWORD_RESET_EXPIRY_MINUTES = 10;

const PASSWORD_RESET_MESSAGE =
  "If an eligible account exists, a password reset code has been sent.";

const hashOtp = (otp: string): string => {
    const secret = process.env.OTP_HASH_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error("OTP_HASH_SECRET must be configured securely");
    }

    return createHmac("sha256", secret).update(otp).digest("hex");
}

export const signupService = async (input: SignupInput) => {
    const { name, email, password, phone } = input;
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
    try {
        await brevoEmailProvider.sendOtpEmail(user.email, otp);
    } catch (error) {
        console.error("OTP email delivary failed", error);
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

export const verifyEmailService = async (input: VerifyEmailInput) => {
    const { email, otp } = input;
    const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { email },
            select: {
                id: true,
                email: true,
                isEmailVerified: true
            }
        });

        if (!user) {
            throw new HttpError(400, "Invalid or Expired Code");
        }
        if (user.isEmailVerified) {
            throw new HttpError(409, "Email is Already Verified");
        }
        const emailOTP = await tx.emailOTP.findFirst({
            where: {
                userId: user.id,
                usedAt: null,
            },
            orderBy: {
                createdAt: "desc"
            }
        });
        if (!emailOTP) {
            throw new HttpError(400, "Invalid or expired verification code");
        }
        const now = new Date();

        if (emailOTP.expiresAt <= now) {
            throw new HttpError(400, "Verification code has expired");

        }
        if (emailOTP.attempts >= MAX_OTP_ATTEMPTS) {
            throw new HttpError(429, "Maximum verification attempts exceeded");
        }
        const isValidOtp = compareOtp(otp, emailOTP.otpHash);
        if (!isValidOtp) {
            const attemptUpdate = await tx.emailOTP.updateMany({
                where: {
                    id: emailOTP.id,
                    usedAt: null,
                    attempts: {
                        lt: MAX_OTP_ATTEMPTS
                    }
                },
                data: {
                    attempts: {
                        increment: 1
                    }
                }
            });
            if (attemptUpdate.count === 0) {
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
            data: {
                usedAt: now
            },

        });

        if (otpUpdate.count !== 1) {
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

export const resendOtpEmailService = async (input: ResendEmailOtpInput) => {
    const { email } = input;
    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            isEmailVerified: true
        }
    });
    if (!user) {
        throw new HttpError(404, "Account not found");
    }

    if (user.isEmailVerified) {
        throw new HttpError(409, "Email is already verified");
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const recentOtps = await prisma.emailOTP.findMany({
        where: {
            userId: user.id,
            createdAt: {
                gte: oneHourAgo
            }
        },
        orderBy: {
            createdAt: "desc"
        },
        select: {
            createdAt: true
        }
    });
    if (recentOtps.length >= MAX_OTP_ATTEMPTS) {
        throw new HttpError(429, "Too Many OTP Requests.Try again Later")
    }
    if (recentOtps.length > 0) {
        const lastOtp = recentOtps[0];
        const diffSeconds = (now.getTime() - lastOtp.createdAt.getTime()) / 1000;
        if (diffSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
            throw new HttpError(429,
                "Please wait before requesting another OTP.");
        }
    }
    const otp = randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.$transaction(async (tx) => {
        await tx.emailOTP.updateMany({
            where: {
                userId: user.id,
                usedAt: null,
            },
            data: {
                usedAt: now

            }
        })
        await tx.emailOTP.create({
            data: {
                userId: user.id,
                email: user.email,
                otpHash,
                expiresAt
            }
        })
    })

    try {
        await brevoEmailProvider.sendOtpEmail(user.email, otp);
    } catch (err) {
        console.error("Resend OTP email failed:", err);

        throw new HttpError(
            503,
            "Unable to send verification email. Please try again later."
        );
    }
}

export const authLoginService = async (input: LoginInput) => {
    const { email, password } = input;
    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            name: true,
            email: true,
            password: true,
            role: true,
            isEmailVerified: true,
            isActive: true,
        }
    });

    if (!user) {
        throw new HttpError(401, "Invalid Email or Password");
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        throw new HttpError(401, "Invalid email or password");
    }

    if (!user.isEmailVerified) {
        throw new HttpError(403, "Please verify your email before logging in");
    }
    if (!user.isActive) {
        throw new HttpError(403, "Your account is inactive");
    }
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;

    if (!accessTokenSecret || accessTokenSecret.length < 32) {
        throw new Error("ACCESS_TOKEN_SECRET is not configured securely");
    }
    const accessToken = jwt.sign({
        sub: user.id,
        role: user.role,
    },
        accessTokenSecret,
        {
            expiresIn: ACCESS_TOKEN_EXPIRY
        }
    )
    const refreshToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(refreshToken);
    const familyId = randomUUID();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash,
            familyId,
            expiresAt
        }
    });
    const authResponse = {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
        accessToken,
        refreshToken,
    };
    return authResponse;
}

export const refreshAccessToken = async (rawRefreshToken: string) => {
    if (!rawRefreshToken) {
        throw new HttpError(401, "Invalid refresh token");

    }
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
        const storedToken = await tx.refreshToken.findUnique({
            where: {
                tokenHash
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        role: true,
                        isActive: true,
                        isEmailVerified: true,
                    }
                }
            }
        });
        if(!storedToken){
            return { status: "INVALID" as const};
        }
        if(storedToken.revokedAt){
            await tx.refreshToken.updateMany({
                where:{
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data:{
                    revokedAt: now
                }
            })

            return { status: "REUSED" as const}
        }
        if(storedToken.expiresAt <= now){
            return { status: "EXPIRED" as const};
        }  
        if(!storedToken.user.isActive || !storedToken.user.isEmailVerified){
            await tx.refreshToken.updateMany({
                where:{
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data:{
                    revokedAt: now
                }
            })
                  return { status: "INACTIVE" as const };
 
        }
        const claimed = await tx.refreshToken.updateMany({
            where:{
                id: storedToken.id,
                revokedAt: null,
                expiresAt: {
                    gt: now
                }
            },
            data:{
                revokedAt: now
            }
        });
        if(claimed.count !== 1){
            await tx.refreshToken.updateMany({
                where:{
                    familyId: storedToken.familyId,
                    revokedAt: null
                },
                data:{
                    revokedAt: now
                }
            });
            return { status: "REUSED" as const }

        }
        const newRefreshToken = generateRefreshToken();
        const refreshExpiresAt = new Date(
            now.getTime() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000

        );
        await tx.refreshToken.create({
            data: {
                userId: storedToken.userId,
                tokenHash: hashRefreshToken(newRefreshToken),
                familyId: storedToken.familyId,
                expiresAt: refreshExpiresAt
            }
        });
    return {
      status: "SUCCESS" as const,
      refreshToken: newRefreshToken,
      refreshExpiresAt,
      user: storedToken.user,
    };

    })

    if(result.status === "INVALID"){
        throw new HttpError(401,"Invalid refresh token");
    }

    if(result.status === "EXPIRED"){
        throw new HttpError(401, "Refresh token has expired");

    }
    if (result.status === "REUSED") {
    throw new HttpError(
      401,
      "Refresh token reuse detected. Please log in again."
    );
  }

  if (result.status === "INACTIVE") {
    throw new HttpError(401, "Session is no longer valid");
  }
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET;

   const accessToken = jwt.sign({
        sub: result.user.id,
        role: result.user.role,
    },
        accessTokenSecret!,
        {
            expiresIn: ACCESS_TOKEN_EXPIRY
        }
    );

   return {
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      role: result.user.role,
    },
    accessToken,
    refreshToken: result.refreshToken,
    refreshExpiresAt: result.refreshExpiresAt,
  };
}


export const forgotPassword = async(input: ForgotPasswordInput): Promise<void> => {
    const user = await prisma.user.findUnique({
        where: {
            email: input.email
        },
        select:{
            id: true,
            email: true,
            isEmailVerified: true,
            isActive: true
        }
    });
    if(!user || !user.isEmailVerified || !user.isActive){
        return;
    }
    const otp = randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_EXPIRY_MINUTES *60 * 1000);
    await prisma.$transaction(async(tx) => {
        await tx.emailOTP.updateMany({
      where: {
        userId: user.id,
        purpose: "PASSWORD_RESET",
        usedAt: null,
      },
      data: {
        usedAt: now,
      },
    });

    await tx.emailOTP.create({
      data: {
        userId: user.id,
        otpHash,
        email:user.email,
        purpose: "PASSWORD_RESET",
        expiresAt,
      },
    });
    });
     try {
    await brevoEmailProvider.sendPasswordResetOtpEmail(user.email, otp);
  } catch (error) {
    console.error("Password reset email delivery failed:", error);
  }
}


export const resetPassword = async(input: ResetPasswordInput):Promise<void> => {
     const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      isActive: true,
      isEmailVerified: true,
    },
  });

  if (!user || !user.isActive || !user.isEmailVerified) {
    throw new HttpError(400, "Invalid or expired password reset code");
  }
  const otpRecord = await prisma.emailOTP.findFirst({
    where: {
        userId: user.id,
        purpose: "PASSWORD_RESET",
        usedAt: null,
    },
    orderBy:{
        createdAt: "desc"
    }
  });

  const now = new Date();
   if (
    !otpRecord ||
    otpRecord.expiresAt <= now ||
    otpRecord.attempts >= MAX_OTP_ATTEMPTS
  ) {
    throw new HttpError(400, "Invalid or expired password reset code");
  }

  const isOtpValid = compareOtp(input.otp,otpRecord.otpHash);
  if (!isOtpValid) {
    await prisma.emailOTP.updateMany({
      where: {
        id: otpRecord.id,
        usedAt: null,
        attempts: { lt: MAX_OTP_ATTEMPTS },
      },
      data: {
        attempts: { increment: 1 },
      },
    });

    throw new HttpError(400, "Invalid or expired password reset code");
  }
  const hashedPassword = await bcrypt.hash(input.newPassword,12);
  const result = await prisma.$transaction(async (tx) => {
    const consumed = await tx.emailOTP.updateMany({
        where: {
            id: otpRecord.id,
            userId: user.id,
            purpose: "PASSWORD_RESET",
            otpHash: otpRecord.otpHash,
            usedAt: null,
            expiresAt: {gt: new Date()},
            attempts: {lt : MAX_OTP_ATTEMPTS}
        },
        data:{
            usedAt: new Date()
        }
    });
    if(consumed.count !== 1){
        return false;
    }
    await tx.user.update({
        where: {id : user.id},
        data:{
            password: hashedPassword
        }
    });
    await tx.user.update({
          where: { id: user.id },
      data: {
        password: hashedPassword,
      },
    });
     await tx.refreshToken.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    return true;
  })
  if(!result){
        throw new HttpError(400, "Invalid or expired password reset code");

  }


}
