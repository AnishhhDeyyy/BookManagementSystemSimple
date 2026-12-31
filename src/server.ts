import app from "./app";
import { outBoxScheduler } from "./workers/outbox/outbox.scheduler.js";
const port = Number(process.env.PORT) || 3000;

app.listen(port,() => {
    console.log(`Yes It is running hj.....${port}`);
    // outBoxScheduler();
})