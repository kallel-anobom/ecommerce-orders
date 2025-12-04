import { Schema, model, Document } from "mongoose";
import { OrderStatus, OrderItem } from "../../domain/order.entity";

export interface OrderDocument extends Document {
  customerId: string;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  createdAt: Date;
}

const OrderItemSchema = new Schema<OrderItem>(
  {
    productId: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<OrderDocument>({
  customerId: { type: String, required: true },
  items: { type: [OrderItemSchema], required: true },
  status: {
    type: String,
    enum: [
      "CRIADO",
      "EM_PROCESSAMENTO",
      "ENVIADO",
      "ENTREGUE",
      "CANCELADO",
      "REEMBOLSADO",
    ],
    default: "CRIADO",
  },
  totalAmount: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const OrderModel = model<OrderDocument>("Order", OrderSchema);
