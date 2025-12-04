import { z } from "zod";

/**
 * @swagger
 * components:
 *   schemas:
 *     OrderItem:
 *       type: object
 *       properties:
 *         productId:
 *           type: string
 *         quantity:
 *           type: integer
 *         unitPrice:
 *           type: number
 *     CreateOrder:
 *       type: object
 *       required:
 *         - customerId
 *         - items
 *       properties:
 *         customerId:
 *           type: string
 *         items:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/OrderItem'
 */
export const OrderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().positive(),
});

export const CreateOrderSchema = z.object({
  customerId: z.string().min(1),
  items: z.array(OrderItemSchema).min(1),
});

export type CreateOrderDTO = z.infer<typeof CreateOrderSchema>;

/**
 * @swagger
 * components:
 *   schemas:
 *     UpdateOrderStatus:
 *       type: object
 *       required:
 *         - status
 *       properties:
 *         status:
 *           type: string
 *           enum: [CRIADO, EM_PROCESSAMENTO, ENVIADO, ENTREGUE, CANCELADO, REEMBOLSADO]
 */
export const UpdateOrderStatusSchema = z.object({
  status: z.enum([
    "CRIADO",
    "EM_PROCESSAMENTO",
    "ENVIADO",
    "ENTREGUE",
    "CANCELADO",
    "REEMBOLSADO",
  ]),
});

export type UpdateOrderStatusDTO = z.infer<typeof UpdateOrderStatusSchema>;
