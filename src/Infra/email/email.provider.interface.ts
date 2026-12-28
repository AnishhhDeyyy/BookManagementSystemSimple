export interface EmailProvider{
    sendOtpEmail(email: string, otp: string) : Promise<void>;
    sendPasswordResetOtpEmail(email: string,otp: string): Promise<void>;
}