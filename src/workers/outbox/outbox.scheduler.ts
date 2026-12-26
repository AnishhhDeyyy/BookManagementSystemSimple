import cron from "node-cron";
import { publishOutboxEvents } from "./outbox.publisher";

export const outBoxScheduler = () => {
    cron.schedule("* * * * *",async() => {
        console.log("Running Outbox Publisher...");

        try {
            await publishOutboxEvents();
        } catch (error) {
            console.error("Outbox Publisher failed:", error);
        }
    })
}
