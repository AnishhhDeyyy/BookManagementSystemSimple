"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const error_middleware_1 = require("./middlewares/error.middleware");
const webhook_route_1 = __importDefault(require("./routes/webhook.route"));
const auth_route_1 = __importDefault(require("./auth/auth.route"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
// import orderrouter from "./routes/payment.route";
const app = (0, express_1.default)();
const port = Number(process.env.PORT) || 3000;
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)());
app.use((0, cookie_parser_1.default)());
app.use("/api/webhooks", webhook_route_1.default);
app.use(express_1.default.json());
app.use("/api/auth", auth_route_1.default);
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
app.use(error_middleware_1.errorHandler);
exports.default = app;
