export interface EmailProvider{
    sendOtpEmail(email: string, otp: string) : Promise<void>;
}