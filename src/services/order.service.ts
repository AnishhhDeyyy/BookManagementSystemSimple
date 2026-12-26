import { UUID } from "node:crypto";
import { prisma } from "../config/prisma";
import { createOrderBody } from "../validators/order.validator";
import items from "razorpay/dist/types/items";
import { getOrderById } from "../controllers/order.controller";

export async function createOrderService(
    data: createOrderBody,
     userId: string
) {
    return await prisma.$transaction(async (tx) =>{
        const bookIds = data.items.map((item) => item.bookId);
        if(new Set(bookIds).size !== bookIds.length ){
            throw new Error("Duplicate books are not allowed");
        }
        const books = await tx.book.findMany({
            where: {
                id: {
                    in: bookIds
                }
            },
            select:{
                id: true,
                title: true,
                description: true,
                price: true
            }
        })
        if(books.length !== bookIds.length){
            throw new Error("One or more books not found!");
        }

        const bookMap  = new Map(
            books.map((book) => [book.id,book])
        );
        const orderItems =  data.items.map((item) => {
            const book = bookMap.get(item.bookId)!;
            return{
                bookId: book.id,
                quantity: item.quantity,
                priceAtPurchase: book.price
            }
        })
         const totalAmount = orderItems.reduce(
            (total, item) =>
                total + item.priceAtPurchase * item.quantity,
            0
        );


        if (!Number.isSafeInteger(totalAmount) || totalAmount > 2147483647) {
            throw new Error("Order amount is too large");
        }

        const order = await tx.order.create({
            data: {
                userId,
                totalAmount,
                currency: "INR",
                status: "PENDING",
                items: {
                    create: orderItems
                }
            },
            include: {
                items: true
            }
        });

        return order; 

    })
}

export async function getAllOrderService(page: number,limit:number,userId: string) {
    // const userId 
    const skip = (page - 1)*limit;
    const [orders,totalOrders] = await prisma.$transaction([
    
    prisma.order.findMany({
        where:{
            userId : userId
        },
        include:{
            items: true
        },
        orderBy:[
            {
                createdAt: "desc"
            },
            {
                id: "desc"
            }
        ],
        skip,
        take: limit
    }),
    prisma.order.count({
        where:{
            userId: userId
        }
    })
    ]);
    const totalPages = Math.ceil(totalOrders/limit);
    return {
        orders,
        pagination: {
            currentPage: page,
            limit,
            totalOrders,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1
        }
    };
}

export async function getOrderByIdService(id: string,userId: string){
    const orders = await prisma.order.findUnique({
        where:{
            id: Number(id),
            userId:userId
        }
    })
    if(orders == null){
        throw new Error("Order is not found!");
    }
    return orders;
}

export async function cancelOrderByIdService(id:string,userId: string){
    const orders = await prisma.order.findFirst({
        where:{
            id: Number(id),
            userId: userId,
            status: "PENDING"
        }
    })
     if(orders == null){
        throw new Error("Order is not found!");
    }

    const cancelledorder = await prisma.$transaction(async(tx) => {
        const result = await tx.order.updateMany({
            where:{
                id: Number(id),
                 userId: userId,
                status: "PENDING"
            },
            data:{
                status: "CANCELLED"
            }
        })
    });

    const cancelledupdatedOrder = await prisma.order.findUnique({
        where:{id : Number(id)}
    })
    return cancelledupdatedOrder;
}