"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBookService = createBookService;
exports.getBookByIdService = getBookByIdService;
exports.getAllBookService = getAllBookService;
exports.getUpdateTheBookService = getUpdateTheBookService;
exports.deleteBookService = deleteBookService;
const prisma_1 = require("../config/prisma");
const http_error_1 = require("../utils/http-error");
const notification_service_1 = require("./notification.service");
async function createBookService(input) {
    const priceAtPaise = Math.round(input.price * 100);
    const book = await prisma_1.prisma.book.create({
        data: {
            description: input.description,
            author: input.author,
            title: input.title,
            publishedAt: input.publishedAt,
            price: priceAtPaise
        }
    });
    try {
        await (0, notification_service_1.publishNotification)("New Book Created", `A New Book "${book.title}" by ${book.author} has been added`);
    }
    catch (err) {
        console.log("Failed to publish book", err);
    }
    return book;
}
async function getBookByIdService(id) {
    const book = await prisma_1.prisma.book.findUnique({
        where: {
            id: id
        },
        select: {
            id: true,
            author: true,
            description: true,
            title: true
        }
    });
    return book;
}
async function getAllBookService(page, limit) {
    const skip = (page - 1) * limit;
    const [books, totalBooks] = await Promise.all([
        await prisma_1.prisma.book.findMany({
            skip,
            take: limit,
            orderBy: {
                createdAt: "desc"
            },
            select: {
                author: true,
                description: true,
                title: true,
                publishedAt: true
            }
        }),
        await prisma_1.prisma.book.count()
    ]);
    return {
        books,
        pagination: {
            currentPage: page,
            pageSize: limit,
            totalBooks,
            totalPages: Math.ceil(totalBooks / limit)
        }
    };
}
async function getUpdateTheBookService(id, input) {
    const existingBook = await prisma_1.prisma.book.findUnique({
        where: { id: id }
    });
    if (!existingBook) {
        throw new http_error_1.HttpError(404, "Book is not found");
    }
    const updateBooks = await prisma_1.prisma.book.update({
        where: { id: id },
        data: { ...(input.author !== undefined && { author: input.author }),
            ...(input.description !== undefined && { description: input.description }),
            ...(input.title !== undefined && { title: input.title }),
        },
        select: {
            id: true,
            author: true,
            description: true,
            title: true
        }
    });
    return updateBooks;
}
async function deleteBookService(id) {
    console.log("ID", id);
    const isBookExists = await prisma_1.prisma.book.findUnique({
        where: {
            id: id
        }
    });
    if (!isBookExists) {
        throw new http_error_1.HttpError(400, "Book is not exists");
    }
    await prisma_1.prisma.book.delete({
        where: {
            id: id
        }
    });
}
