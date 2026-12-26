"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSuccess = sendSuccess;
function sendSuccess(res, statusCode, message, data) {
    const response = {
        success: true,
        message,
        data
    };
    return res.status(statusCode).json(response);
}
