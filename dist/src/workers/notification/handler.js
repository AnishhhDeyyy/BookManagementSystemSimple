"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const email_service_1 = require("./email.service");
const handler = async (event) => {
    for (const record of event.Records) {
        try {
            const notification = JSON.parse(record.body);
            await (0, email_service_1.sendNotificationEmail)(notification);
            console.log("Notification Email Sent", {
                messageId: record.messageId
            });
        }
        catch (error) {
            console.error("Notification processing failed", {
                messageId: record.messageId,
                error,
            });
        }
    }
};
exports.handler = handler;
