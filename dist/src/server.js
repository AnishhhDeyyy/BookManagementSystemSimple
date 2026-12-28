"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const outbox_scheduler_js_1 = require("./workers/outbox/outbox.scheduler.js");
const port = Number(process.env.PORT) || 3000;
app_1.default.listen(port, () => {
    console.log(`Yes It is running hj.....${port}`);
    (0, outbox_scheduler_js_1.outBoxScheduler)();
});
