import {email, z} from "zod";
export const signupSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(8).max(72),
    phone: z.string()
  .trim()
  .regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number")
  .optional(),
}).strict();

export const verfiyEmailSchema = z.object({
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    otp: z.string().regex(/^\d{6}$/, "OTP must contain exactly 6 digits")
}).strict();

export const resendEmailOtpSchema = z.object({
    email: z.string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
}).strict();


export const loginSchema = z.object({
     email: z.string()
    .trim()
    .email("Invalid email address")
    .transform((value) => value.toLowerCase()),

  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
}).strict()


export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Invalid Email Address").transform((value) => value.toLowerCase())
}).strict();

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Invalid Email Address").transform((value) => value.toLowerCase()),
  otp: z.string().regex(/^\d{6}$/, "OTP must contain 6 digits"),
  newPassword: z.string().min(8,"Password must be at 8 characters")
  .max(72, "Password must not exceed 72 characters")
}).strict();

export const refreshTokenSchema = z.object({}).strict();

export type SignupInput = z.infer<typeof signupSchema>
export type VerifyEmailInput = z.infer<typeof verfiyEmailSchema>
export type ResendEmailOtpInput = z.infer<typeof resendEmailOtpSchema>
export type LoginInput = z.infer< typeof loginSchema>
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema >