import { IOrderRepository } from "../domain/order.repository";
import { Order } from "../domain/order.entity";
import { NotFoundError } from "../../../core/errors";

export class GetOrderByIdUseCase {
  constructor(private readonly orderRepository: IOrderRepository) {}

  async execute(orderId: string): Promise<Order> {
    if (!orderId) {
      throw new Error("Order ID is required");
    }

    const order = await this.orderRepository.findById(orderId);

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    return order;
  }
}
