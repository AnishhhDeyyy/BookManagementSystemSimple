import { EmailProvider } from "./email.provider.interface";
import {BrevoClient} from "@getbrevo/brevo";
const brevo = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY
})
export const brevoEmailProvider: EmailProvider = {
    async sendOtpEmail(email:string, otp: string ): Promise<void> {
        await brevo.transactionalEmails.sendTransacEmail({
            sender:{
                name: process.env.BREVO_SENDER_NAME!,
                email: process.env.BREVO_SENDER_EMAIL!,
            },
            to: [{email}],
            subject: "Verify your email address",
            textContent: `Your Verification code is ${otp}. It expires in 10 minutes`,
            htmlContent:`
            
            <div>
          <h2>Verify your email</h2>
          <p>Your verification code is:</p>
          <h1>${otp}</h1>
          <p>This code expires in 10 minutes.</p>
        </div>
            `
        })
    }
}