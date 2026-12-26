"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerUserService = registerUserService;
exports.getUserById = getUserById;
exports.getAllUserService = getAllUserService;
exports.updateUserByIdService = updateUserByIdService;
exports.deleteUserByIdService = deleteUserByIdService;
exports.loginService = loginService;
const prisma_1 = require("../config/prisma");
const http_error_1 = require("../utils/http-error");
const jwt_1 = require("../utils/jwt");
const bcrypt_1 = __importDefault(require("bcrypt"));
async function registerUserService(input) {
    const existingUser = await prisma_1.prisma.user.findUnique({
        where: {
            email: input.email
        }
    });
    if (existingUser) {
        throw new http_error_1.HttpError(409, "Email is already registered");
    }
    const hashedPassword = await bcrypt_1.default.hash(input.password, 12);
    const user = await prisma_1.prisma.user.create({
        data: {
            name: input.name,
            email: input.email,
            password: hashedPassword,
            phone: input.phone,
            role: input.role
        },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true
        }
    });
    return user;
}
async function getUserById(id) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: id
        },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true
        }
    });
    if (!user) {
        throw new http_error_1.HttpError(404, "User not found");
    }
    return user;
}
async function getAllUserService(page, limit) {
    console.log("GETTETETE.............");
    const skip = (page - 1) * limit;
    const [user, totalUsers] = await Promise.all([
        prisma_1.prisma.user.findMany({
            skip,
            take: limit,
            orderBy: {
                createdAt: "desc"
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true
            }
        }),
        prisma_1.prisma.user.count()
    ]);
    return {
        user,
        pagination: {
            currentPage: page,
            pageSize: limit,
            totalUsers,
            totalPages: Math.ceil(totalUsers / limit)
        }
    };
}
async function updateUserByIdService(id, input) {
    const checkIsUserExist = await prisma_1.prisma.user.findUnique({
        where: {
            id: id
        }
    });
    if (!checkIsUserExist) {
        throw new http_error_1.HttpError(404, "User not found");
    }
    const user = await prisma_1.prisma.user.update({
        where: {
            id: id
        },
        data: {
            ...(input.name !== undefined && { name: input.name }),
            ...(input.email !== undefined && { email: input.email })
        },
        select: {
            id: true,
            email: true,
            name: true,
            phone: true,
            createdAt: true
        }
    });
    return user;
}
async function deleteUserByIdService(id) {
    const checkIsUserExist = await prisma_1.prisma.user.findUnique({
        where: {
            id: id
        }
    });
    if (!checkIsUserExist) {
        throw new http_error_1.HttpError(404, "User not found");
    }
    const result = await prisma_1.prisma.user.deleteMany({
        where: {
            id: id
        }
    });
    if (result.count === 0) {
        throw new http_error_1.HttpError(404, "User not found");
    }
}
async function loginService(input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            email: input.email
        }
    });
    const password = user?.password;
    if (!user) {
        throw new http_error_1.HttpError(401, "Invalid email or password");
    }
    const isPasswordValid = await bcrypt_1.default.compare(input.password, user.password);
    if (!isPasswordValid) {
        throw new http_error_1.HttpError(401, "Invalid email or password");
    }
    const userId = user.id;
    const role = user.role;
    const accessToken = (0, jwt_1.generateAccessToken)({ userId, role });
    return {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        accessToken: (0, jwt_1.generateAccessToken)({
            userId: user.id,
            role: user.role
        })
    };
}
