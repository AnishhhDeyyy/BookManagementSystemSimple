"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.updateUserSchema = zod_1.default.object({
    name: zod_1.default.string().trim().min(2).max(100).optional(),
    email: zod_1.default.string().trim().min(2).max(100).email().transform((value) => value.toLowerCase()).optional(),
}).refine((data) => data.name !== undefined || data.email !== undefined, {
    message: "At least one field (name or email) must be provided"
});
