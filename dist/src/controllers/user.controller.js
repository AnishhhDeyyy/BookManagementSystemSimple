"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = exports.deleteUserById = exports.updateUserById = exports.getAllUser = exports.getByUserId = exports.registerUser = void 0;
const user_service_1 = require("../services/user.service");
const registerUser = async (req, res, next) => {
    try {
        const user = await (0, user_service_1.registerUserService)(req.body);
        res.status(201).json({
            success: true,
            message: "User Registered Successfully",
            data: user
        });
    }
    catch (error) {
        next(error);
    }
};
exports.registerUser = registerUser;
const getByUserId = async (req, res, next) => {
    try {
        const user = await (0, user_service_1.getUserById)(req.params.id);
        console.log("USER", user);
        res.status(200).json({
            success: true,
            message: "User Data Fetched Successfully",
            data: user
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getByUserId = getByUserId;
const getAllUser = async (req, res, next) => {
    try {
        // const user = 
        console.log("HELLLLLLLLLLLL>................");
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1 || limit > 100) {
            res.status(400).json({
                success: false,
                message: "Page must be a positive integer and limit must be between 1 and 100",
            });
            return;
        }
        const result = await (0, user_service_1.getAllUserService)(page, limit);
        res.status(200).json({
            success: true,
            message: "Users fetched successfully",
            data: result.user,
            pagination: result.pagination
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getAllUser = getAllUser;
const updateUserById = async (req, res, next) => {
    try {
        const user = await (0, user_service_1.updateUserByIdService)(req.params.id, req.body);
        res.status(200).json({
            success: true,
            message: "User Data Fetched Successfully",
            data: user
        });
    }
    catch (error) {
        next(error);
    }
};
exports.updateUserById = updateUserById;
const deleteUserById = async (req, res, next) => {
    try {
        await (0, user_service_1.deleteUserByIdService)(req.params.id);
        res.status(200).json({
            success: true,
            message: "User Data Deleted Successfully",
            // data: user
        });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteUserById = deleteUserById;
const login = async (req, res, next) => {
    try {
        const user = await (0, user_service_1.loginService)(req.body);
        res.status(200).json({
            success: true,
            message: "Login successful",
            data: user
        });
    }
    catch (error) {
        next(error);
    }
};
exports.login = login;
