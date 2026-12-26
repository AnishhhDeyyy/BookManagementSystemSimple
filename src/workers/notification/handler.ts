import { sendNotificationEmail } from "./email.service";
import type { SQSHandler } from "aws-lambda";

export const handler: SQSHandler = async(event) => {
    for(const record of event.Records){
        try{
            const notification = JSON.parse(record.body);
            await sendNotificationEmail(notification);
            console.log("Notification Email Sent",{
                messageId: record.messageId
            });
            
        }catch(error){
            console.error("Notification processing failed",{
                messageId: record.messageId,
                error,
            })
        }
    }
}