export type OrderStatus =
  | "CRIADO"
  | "EM_PROCESSAMENTO"
  | "ENVIADO"
  | "ENTREGUE"
  | "CANCELADO"
  | "REEMBOLSADO";

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id?: string;
  customerId: string;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
