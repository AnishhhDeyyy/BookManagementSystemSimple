"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_validator_1 = require("../validators/user.validator");
const updateuser_validator_1 = require("../validators/updateuser.validator");
const validate_1 = require("../middlewares/validate");
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const authorize_middleware_1 = require("../middlewares/authorize.middleware");
const router = (0, express_1.Router)();
router.post('/register', (0, validate_1.validateBody)(user_validator_1.userSchema), user_controller_1.registerUser);
router.get('/all', user_controller_1.getAllUser);
router.post('/login', user_controller_1.login);
router.get("/protected", auth_middleware_1.authenticate, (req, res) => {
    res.status(200).json({
        success: true,
        message: "You are authenticated",
        user: req.auth,
    });
});
router.get('/:id', user_controller_1.getByUserId);
router.patch('/:id', (0, validate_1.validateBody)(updateuser_validator_1.updateUserSchema), user_controller_1.updateUserById);
router.delete('/:id', auth_middleware_1.authenticate, (0, authorize_middleware_1.authorizeRoles)("ADMIN"), user_controller_1.deleteUserById);
exports.default = router;
