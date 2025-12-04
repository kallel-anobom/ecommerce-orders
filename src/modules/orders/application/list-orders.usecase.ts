import { IOrderRepository } from "../domain/order.repository";
import { Order } from "../domain/order.entity";

export class ListOrdersByCustomerUseCase {
  constructor(private readonly orderRepository: IOrderRepository) {}

  async execute(customerId: string): Promise<Order[]> {
    if (!customerId) {
      throw new Error("Customer ID is required");
    }

    const orders = await this.orderRepository.listByCustomer(customerId);
    if (!orders || orders.length === 0) {
      return [];
    }

    return orders;
  }
}
