"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const prisma_1 = require("./config/prisma");
const error_middleware_1 = require("./middlewares/error.middleware");
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const book_routes_1 = __importDefault(require("./routes/book.routes"));
const order_route_1 = __importDefault(require("./routes/order.route"));
const payment_route_1 = __importDefault(require("./routes/payment.route"));
const refund_routes_1 = __importDefault(require("./routes/refund.routes"));
const webhook_route_1 = __importDefault(require("./routes/webhook.route"));
// import orderrouter from "./routes/payment.route";
const app = (0, express_1.default)();
const port = Number(process.env.PORT) || 3000;
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)());
app.use("/api/webhooks", webhook_route_1.default);
app.use(express_1.default.json());
app.use("/api/users", user_routes_1.default);
app.use("/api/book", book_routes_1.default);
// app.use("/api/order",orderrouter)
app.use("/api/order", order_route_1.default);
app.use("/api/payment", payment_route_1.default);
app.use("/api/refund", refund_routes_1.default);
app.get("/api/health", (_req, _res) => {
    _res.status(200).json({
        success: true,
        message: "Yeah it is running"
    });
});
app.get("/api/db-health", async (req, res) => {
    try {
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        res.status(200).json({
            success: true,
            message: "Database connection successful",
        });
    }
    catch (err) {
        console.error("Database health check failed", err);
        res.status(500).json({
            success: false,
            message: "Database helath check failed"
        });
    }
});
app.use(error_middleware_1.errorHandler);
exports.default = app;
