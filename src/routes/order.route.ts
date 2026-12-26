import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { authorizeRoles } from "../middlewares/authorize.middleware";
import { cancelOrderById, createOrder, getAllOrder, getOrderById } from "../controllers/order.controller";

const router = Router();
router.post('/create',authenticate,authorizeRoles("USER"),createOrder);
router.get('/all',authenticate,getAllOrder);
router.get('/:id',authenticate,getOrderById);
router.patch('/:id',authenticate,cancelOrderById);
export default router;