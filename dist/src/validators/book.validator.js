"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBookSchema = void 0;
const zod_1 = require("zod");
exports.createBookSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(10),
    author: zod_1.z.string().min(1).max(10),
    description: zod_1.z.string().min(1).max(10).optional(),
    publishedAt: zod_1.z.coerce.date().optional(),
    price: zod_1.z.number().int()
});
