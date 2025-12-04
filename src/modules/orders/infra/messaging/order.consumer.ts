import { rabbitmq } from "../../../../core/rabbitmq/rabbitmq";
import { logger } from "../../../../core/logger";

export class OrderConsumer {
  private readonly exchange =
    process.env.RABBITMQ_ORDERS_EXCHANGE || "orders.exchange";
  private readonly queue =
    process.env.RABBITMQ_ORDERS_QUEUE || "orders.created";

  async start() {
    const channel = await rabbitmq.connect();

    await channel.assertExchange(this.exchange, "topic", { durable: true });

    await channel.assertQueue(this.queue, {
      durable: true,
    });

    await channel.bindQueue(this.queue, this.exchange, "order.created");

    logger.info(`Listening for messages on queue: ${this.queue}`);

    await channel.consume(this.queue, (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        logger.info({ content }, "OrderConsumer received event");

        // Aqui você chama um use case real (DIP)
        // orderEventHandler.execute(content)

        channel.ack(msg);
      } catch (error) {
        logger.error({ error }, "Error processing message");
        channel.nack(msg, false, false);
      }
    });
  }
}
