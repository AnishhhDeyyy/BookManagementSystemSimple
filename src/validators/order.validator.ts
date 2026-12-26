import {z} from "zod"
export const createOrderSchema = z.object({
    items: z.array(
        z.object({
            bookId: z.string().uuidv4(),
            quantity: z.number().int().positive().max(100)
        }).strict()
    ).min(1).max(50)
}).strict()

export type createOrderBody = z.infer<typeof createOrderSchema>