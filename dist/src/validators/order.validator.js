"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrderSchema = void 0;
const zod_1 = require("zod");
exports.createOrderSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        bookId: zod_1.z.string().uuidv4(),
        quantity: zod_1.z.number().int().positive().max(100)
    }).strict()).min(1).max(50)
}).strict();
