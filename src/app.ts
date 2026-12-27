import express from "express";
import cors from "cors";
import helmet from "helmet";
import { prisma } from "./config/prisma";
import { errorHandler } from "./middlewares/error.middleware";
import userrouter from "./routes/user.routes";
import bookrouter from "./routes/book.routes";
import orderrouter from "./routes/order.route";
import paymentrouter from "./routes/payment.route";
import refundrouter from "./routes/refund.routes";
import webhookrouter from "./routes/webhook.route";
import authrouter from "./auth/auth.route";
import cookieParser from "cookie-parser";

// import orderrouter from "./routes/payment.route";
const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(helmet());
app.use(cookieParser());
app.use("/api/webhooks",webhookrouter)

app.use(express.json())

app.use("/api/auth",authrouter);

// app.use("/api/users",userrouter)
// app.use("/api/book",bookrouter)
// // app.use("/api/order",orderrouter)
// app.use("/api/order",orderrouter)
// app.use("/api/payment",paymentrouter)
// app.use("/api/refund",refundrouter)
// app.get("/api/health",(_req,_res)=>{
//     _res.status(200).json({
//         success: true,
//         message: "Yeah it is running"
//     })
// })

// app.get("/api/db-health",async(req,res)=>{
//     try{
//         await prisma.$queryRaw `SELECT 1`;
//         res.status(200).json({
//               success: true,
//               message: "Database connection successful",
//         })
//     }catch(err){
//         console.error("Database health check failed",err);
//         res.status(500).json({
//             success: false,
//             message: "Database helath check failed"
//         })
        
//     }
// })

app.use(errorHandler);
export default app;