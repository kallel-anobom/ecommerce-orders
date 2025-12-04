import { IOrderRepository } from "../domain/order.repository";
import { Order, OrderStatus } from "../domain/order.entity";
import { NotFoundError, BadRequestError } from "../../../core/errors";
import { IOutboxRepository } from "../infra/db/outbox.repository";

interface UpdateOrderStatusInput {
  orderId: string;
  status: OrderStatus;
}

const validStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  CRIADO: ["EM_PROCESSAMENTO", "CANCELADO"],
  EM_PROCESSAMENTO: ["ENVIADO", "CANCELADO"],
  ENVIADO: ["ENTREGUE"],
  ENTREGUE: ["REEMBOLSADO"],
  CANCELADO: [],
  REEMBOLSADO: [],
};

export class UpdateOrderStatusUseCase {
  constructor(
    private readonly orderRepository: IOrderRepository,
    private readonly outboxRepository: IOutboxRepository
  ) {}

  async execute(input: UpdateOrderStatusInput): Promise<Order> {
    if (!input.orderId) {
      throw new BadRequestError("Order ID is required");
    }

    if (!input.status) {
      throw new BadRequestError("Status is required");
    }

    const order = await this.orderRepository.findById(input.orderId);

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    const currentStatus = order.status;
    const allowedStatuses = validStatusTransitions[currentStatus];

    if (!allowedStatuses.includes(input.status)) {
      throw new BadRequestError(
        `Cannot change status from ${currentStatus} to ${
          input.status
        }. Allowed transitions: ${allowedStatuses.join(", ")}`
      );
    }

    const updatedOrder: Order = {
      ...order,
      status: input.status,
      updatedAt: new Date(),
    };

    const result = await this.orderRepository.update(
      input.orderId,
      updatedOrder
    );

    if (!result || !result.id) {
      throw new NotFoundError("Order not found after update");
    }

    // Save event to outbox (update doesn't need transaction as it's already atomic)
    await this.outboxRepository.save({
      eventType: "order.updated",
      eventPayload: {
        orderId: result.id,
        customerId: result.customerId,
        totalAmount: result.totalAmount,
        status: result.status,
        previousStatus: currentStatus,
        items: result.items,
        updatedAt: result.updatedAt,
      },
    });

    return result;
  }
}
