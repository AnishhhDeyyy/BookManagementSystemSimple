"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTheBook = exports.updateTheBook = exports.getBookAll = exports.getBookById = exports.createBook = void 0;
const book_service_1 = require("../services/book.service");
const createBook = async (req, res, next) => {
    try {
        const book = await (0, book_service_1.createBookService)(req.body);
        res.status(201).json({
            success: true,
            message: "Book Created Successfully",
            data: book
        });
    }
    catch (err) {
        next(err);
    }
};
exports.createBook = createBook;
const getBookById = async (req, res, next) => {
    try {
        const book = await (0, book_service_1.getBookByIdService)(req.params.id);
        return res.status(200).json({
            success: true,
            message: "Book Details Fetched Successfully",
            data: book
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getBookById = getBookById;
const getBookAll = async (req, res, next) => {
    try {
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 10);
        const books = await (0, book_service_1.getAllBookService)(page, limit);
        return res.status(200).json({
            success: true,
            message: "All Book Details Fetched Successfully",
            data: books
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getBookAll = getBookAll;
const updateTheBook = async (req, res, next) => {
    try {
        const updatedBook = await (0, book_service_1.getUpdateTheBookService)(req.params.id, req.body);
        return res.status(200).json({
            success: true,
            message: "Book Updated Successfully",
            data: updatedBook
        });
    }
    catch (error) {
        next(error);
    }
};
exports.updateTheBook = updateTheBook;
const deleteTheBook = async (req, res, next) => {
    try {
        await (0, book_service_1.deleteBookService)(req.params.id);
        return res.status(200).json({
            success: true,
            message: "Book Deleted Successfully",
        });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteTheBook = deleteTheBook;
