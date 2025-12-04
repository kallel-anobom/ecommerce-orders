import amqp from "amqplib";
import type { ChannelModel, Channel } from "amqplib";
import { logger } from "../logger";
import { env } from "../../config/env";

class RabbitMQClient {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;

  async connect(): Promise<Channel> {
    if (this.channel) return this.channel;

    try {
      logger.info(`Connecting to RabbitMQ at ${env.rabbitmqUri}`);

      this.connection = await amqp.connect(env.rabbitmqUri);

      this.connection.on("error", (err) => {
        logger.error({ err }, "RabbitMQ connection error");
        this.connection = null;
        this.channel = null;
      });

      this.connection.on("close", () => {
        logger.warn("RabbitMQ connection closed");
        this.connection = null;
        this.channel = null;
      });

      this.channel = await this.connection.createChannel();

      logger.info("RabbitMQ connected successfully");
      return this.channel;
    } catch (err) {
      logger.error({ err }, "Failed to connect to RabbitMQ");
      throw err;
    }
  }
}

export const rabbitmq = new RabbitMQClient();
