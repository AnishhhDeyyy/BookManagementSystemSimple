"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const prisma_1 = require("./config/prisma");
const app = (0, express_1.default)();
const port = Number(process.env.PORT) || 3000;
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)());
app.use(express_1.default.json());
app.get("/api/helath", (_req, _res) => {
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
app.listen(port, () => {
    console.log("Yes It is running.....");
});
