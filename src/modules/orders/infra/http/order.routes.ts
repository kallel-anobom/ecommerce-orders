import { Router } from "express";
import { MongoOrderRepository } from "../db/order.repository.mongo";
import { MongoOutboxRepository } from "../db/outbox.repository";
import { CreateOrderUseCase } from "../../application/create-order.usecase";
import { ListOrdersByCustomerUseCase } from "../../application/list-orders.usecase";
import { GetOrderByIdUseCase } from "../../application/get-order-by-id.usecase";
import { UpdateOrderStatusUseCase } from "../../application/update-order-status.usecase";
import { OrderController } from "./order.controller";
import { validate } from "../../../../core/http/validate";
import { CreateOrderSchema, UpdateOrderStatusSchema } from "./order.schema";
import { authMiddleware } from "../../../../core/auth/auth-middleware";

export const ordersRouter = Router();

ordersRouter.use(authMiddleware);

const orderRepository = new MongoOrderRepository();
const outboxRepository = new MongoOutboxRepository();
const createOrderUseCase = new CreateOrderUseCase(
  orderRepository,
  outboxRepository
);
const listOrdersByCustomerUseCase = new ListOrdersByCustomerUseCase(
  orderRepository
);
const getOrderByIdUseCase = new GetOrderByIdUseCase(orderRepository);
const updateOrderStatusUseCase = new UpdateOrderStatusUseCase(
  orderRepository,
  outboxRepository
);
const orderController = new OrderController(
  createOrderUseCase,
  listOrdersByCustomerUseCase,
  getOrderByIdUseCase,
  updateOrderStatusUseCase
);

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */
/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Create new order
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateOrder'
 *     responses:
 *       201:
 *         description: Order created
 */
ordersRouter.post("/", validate(CreateOrderSchema), (req, res, next) =>
  orderController.createOrder(req, res, next)
);

/**
 * @swagger
 * /orders/customer/{customerId}:
 *   get:
 *     summary: List orders by customer
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: customerId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of orders
 */
ordersRouter.get("/customer/:customerId", (req, res, next) =>
  orderController.listOrdersByCustomer(req, res, next)
);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order by ID
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order details
 *       404:
 *         description: Order not found
 */
ordersRouter.get("/:id", (req, res, next) =>
  orderController.getOrderById(req, res, next)
);

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateOrderStatus'
 *     responses:
 *       200:
 *         description: Order status updated
 *       400:
 *         description: Invalid status transition
 *       404:
 *         description: Order not found
 */
ordersRouter.patch(
  "/:id/status",
  validate(UpdateOrderStatusSchema),
  (req, res, next) => orderController.updateOrderStatus(req, res, next)
);
