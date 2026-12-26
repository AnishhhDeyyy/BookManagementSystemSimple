import { from } from "node:stream/iter";
import {
    SESv2Client,
    SendEmailCommand
} from "@aws-sdk/client-sesv2";

const sesClient = new SESv2Client({
    region: process.env.AWS_REGION ?? "ap-south-1",
});

interface EmailNotification{
    eventId: string,
    eventType: "PAYMENT_SUCCESS" | "REFUND_PROCESSED";
    payload: {
        email: string;
        orderId: number;
        amount: number;
        currency: string;
    };
}

export const sendNotificationEmail = async( notification: EmailNotification) : Promise<void> => {
    const { eventType, payload } = notification;
    const amount = new Intl.NumberFormat("en-IN",{
        style: "currency",
        currency: payload.currency,
    }).format(payload.amount / 100);

    let subject:string;
    let body: string;

    switch(eventType){
        case "PAYMENT_SUCCESS":
          subject = `Payment Successful - Order #${payload.orderId}`;
          body = `
          Hello ,
          Your payment has been successfully received.
          Order ID: ${payload.orderId}
Amount: ${amount}

Thank you for shopping with us.
      `;
      break;

    case "REFUND_PROCESSED":
      subject = `Refund processed - Order #${payload.orderId}`;
      body = `
Hello,

Your refund has been successfully processed.

Order ID: ${payload.orderId}
Refund Amount: ${amount}

Thank you for your patience.
          `;
          break;

          default:
            throw new Error(`Unsupported notification event: ${eventType}`);
    }
    const senderEmail = process.env.FROM_EMAIL;
    if(!senderEmail){
        throw new Error("FROM_EMAIL environment variable is missing");
    }
     const command = new SendEmailCommand({
    FromEmailAddress: senderEmail,
    Destination: {
      ToAddresses: [payload.email],
    },
    Content: {
      Simple: {
        Subject: {
          Data: subject,
          Charset: "UTF-8",
        },
        Body: {
          Text: {
            Data: body.trim(),
            Charset: "UTF-8",
          },
        },
      },
    },
  });
  await sesClient.send(command);
}
