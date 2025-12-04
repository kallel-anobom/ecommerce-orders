import { IOrderRepository } from "../domain/order.repository";
import { Order, OrderItem } from "../domain/order.entity";
import { MongoOrderRepository } from "../infra/db/order.repository.mongo";
import { IOutboxRepository } from "../infra/db/outbox.repository";
import { withTransaction } from "../../../core/database/transaction";
import type { ClientSession } from "mongoose";

interface CreateOrderInput {
  customerId: string;
  items: OrderItem[];
}

export class CreateOrderUseCase {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly outboxRepository: IOutboxRepository
  ) {}

  async execute(input: CreateOrderInput): Promise<Order> {
    if (!input.items || input.items.length === 0) {
      throw new Error("Order must have at least one item");
    }

    const totalAmount = input.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    const orderToCreate: Omit<
      Order,
      "id" | "createdAt" | "updatedAt" | "deletedAt"
    > = {
      customerId: input.customerId,
      items: input.items,
      status: "CRIADO",
      totalAmount,
    };

    const order = await withTransaction(async (session: ClientSession) => {
      const mongoRepo = this.orderRepository as MongoOrderRepository;
      const order = await mongoRepo.createWithSession(orderToCreate, session);

      await this.outboxRepository.save(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: order.id,
            customerId: order.customerId,
            totalAmount: order.totalAmount,
            status: order.status,
            items: order.items,
            createdAt: order.createdAt,
          },
        },
        session
      );

      return order;
    });

    return order;
  }
}
