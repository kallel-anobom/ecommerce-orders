import type { Order } from "./order.entity";

export interface IOrderRepository {
  create(order: Order): Promise<Order>;
  findById(id: string): Promise<Order | null>;
  listByCustomer(customerId: string): Promise<Order[]>;
  findAll(): Promise<Order[]>;
  update(id: string, order: Order): Promise<Order | null>;
  delete(id: string): Promise<void>;
}
