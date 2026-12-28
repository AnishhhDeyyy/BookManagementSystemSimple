"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.brevoEmailProvider = void 0;
const brevo_1 = require("@getbrevo/brevo");
const brevo = new brevo_1.BrevoClient({
    apiKey: process.env.BREVO_API_KEY
});
exports.brevoEmailProvider = {
    async sendOtpEmail(email, otp) {
        await brevo.transactionalEmails.sendTransacEmail({
            sender: {
                name: process.env.BREVO_SENDER_NAME,
                email: process.env.BREVO_SENDER_EMAIL,
            },
            to: [{ email }],
            subject: "Verify your email address",
            textContent: `Your Verification code is ${otp}. It expires in 10 minutes`,
            htmlContent: `
            
            <div>
          <h2>Verify your email</h2>
          <p>Your verification code is:</p>
          <h1>${otp}</h1>
          <p>This code expires in 10 minutes.</p>
        </div>
            `
        });
    },
    async sendPasswordResetOtpEmail(email, otp) {
        await brevo.transactionalEmails.sendTransacEmail({
            sender: {
                name: process.env.BREVO_SENDER_NAME,
                email: process.env.BREVO_SENDER_EMAIL,
            },
            to: [{ email }],
            subject: "Password reset verification code",
            textContent: `Your password reset code is ${otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
            htmlContent: `
      <h2>Password reset</h2>
      <p>Your password reset verification code is:</p>
      <h1>${otp}</h1>
      <p>This code expires in 10 minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    `,
        });
    }
};
