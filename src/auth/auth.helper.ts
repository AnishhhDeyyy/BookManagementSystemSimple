import { StringMap } from "aws-lambda/trigger/cognito-user-pool-trigger/_common";
import { createHmac, timingSafeEqual } from "node:crypto";
const hashOtp = (otp: string): string => {
  const secret = process.env.OTP_HASH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("OTP_HASH_SECRET is not configured securely");
  }

  return createHmac("sha256", secret)
    .update(otp)
    .digest("hex");
};

export const compareOtp = (otp: string, storedHash: string): boolean => {
    const submittedHash = Buffer.from(hashOtp(otp),"hex");
    const originalHash = Buffer.from(storedHash,"hex");

    return(
        submittedHash.length === originalHash.length && timingSafeEqual(submittedHash,originalHash)
    )
}