import { rabbitmq } from "../../../../core/rabbitmq/rabbitmq";
import { logger } from "../../../../core/logger";

export class OrderPublisher {
  private readonly exchange =
    process.env.RABBITMQ_ORDERS_EXCHANGE || "orders.exchange";

  async publishOrderCreated(event: any): Promise<void> {
    const channel = await rabbitmq.connect();

    await channel.assertExchange(this.exchange, "topic", { durable: true });

    const routingKey = "order.created";

    const payload = Buffer.from(JSON.stringify(event));

    channel.publish(this.exchange, routingKey, payload, {
      persistent: true,
      contentType: "application/json",
    });

    logger.info({ routingKey, event }, "Order event published");
  }

  async publishOrderUpdated(event: any): Promise<void> {
    const channel = await rabbitmq.connect();

    await channel.assertExchange(this.exchange, "topic", { durable: true });

    const routingKey = "order.updated";

    const payload = Buffer.from(JSON.stringify(event));

    channel.publish(this.exchange, routingKey, payload, {
      persistent: true,
      contentType: "application/json",
    });

    logger.info({ routingKey, event }, "Order updated event published");
  }
}
