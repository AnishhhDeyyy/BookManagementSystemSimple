"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.outBoxScheduler = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const outbox_publisher_1 = require("./outbox.publisher");
const outBoxScheduler = () => {
    node_cron_1.default.schedule("* * * * *", async () => {
        console.log("Running Outbox Publisher...");
        try {
            await (0, outbox_publisher_1.publishOutboxEvents)();
        }
        catch (error) {
            console.error("Outbox Publisher failed:", error);
        }
    });
};
exports.outBoxScheduler = outBoxScheduler;
