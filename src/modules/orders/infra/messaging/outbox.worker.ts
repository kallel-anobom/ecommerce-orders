import { IOutboxRepository } from "../db/outbox.repository";
import { OrderPublisher } from "./order.publisher";
import { logger } from "../../../../core/logger";
import { rabbitmq } from "../../../../core/rabbitmq/rabbitmq";

export class OutboxWorker {
  private intervalId: NodeJS.Timeout | undefined;
  private isProcessing = false;
  private readonly pollIntervalMs: number;
  private readonly batchSize: number;
  private readonly maxRetries: number;

  constructor(
    private readonly outboxRepository: IOutboxRepository,
    private readonly orderPublisher: OrderPublisher,
    pollIntervalMs: number = 5000,
    batchSize: number = 10,
    maxRetries: number = 3
  ) {
    this.pollIntervalMs = pollIntervalMs;
    this.batchSize = batchSize;
    this.maxRetries = maxRetries;
  }

  start(): void {
    logger.info("Starting OutboxWorker");
    this.processEvents();
    this.intervalId = setInterval(() => {
      if (!this.isProcessing) {
        this.processEvents();
      }
    }, this.pollIntervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
      logger.info("OutboxWorker stopped");
    }
  }

  private async processEvents(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      const unpublishedEvents = await this.outboxRepository.findUnpublished(
        this.batchSize
      );

      if (unpublishedEvents.length === 0) {
        this.isProcessing = false;
        return;
      }

      logger.info(
        { count: unpublishedEvents.length },
        "Processing unpublished events"
      );

      for (const event of unpublishedEvents) {
        try {
          // Check if event has exceeded max retries - send to DLQ
          if (event.retryCount >= this.maxRetries) {
            logger.warn(
              {
                eventId: event._id.toString(),
                eventType: event.eventType,
                retryCount: event.retryCount,
              },
              "Event exceeded max retries, sending to DLQ"
            );
            await this.sendToDeadLetterQueue(event);
            await this.outboxRepository.markAsPublished(event._id.toString());
            continue;
          }

          await this.publishEvent(event);
          await this.outboxRepository.markAsPublished(event._id.toString());
          logger.info(
            { eventId: event._id.toString(), eventType: event.eventType },
            "Event published successfully"
          );
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          
          // If max retries exceeded, send to DLQ
          if (event.retryCount + 1 >= this.maxRetries) {
            logger.error(
              {
                eventId: event._id.toString(),
                eventType: event.eventType,
                retryCount: event.retryCount,
                error: errorMessage,
              },
              "Event exceeded max retries after error, sending to DLQ"
            );
            await this.sendToDeadLetterQueue(event);
            await this.outboxRepository.markAsPublished(event._id.toString());
          } else {
            await this.outboxRepository.markAsFailed(
              event._id.toString(),
              errorMessage
            );
            logger.error(
              {
                eventId: event._id.toString(),
                eventType: event.eventType,
                retryCount: event.retryCount,
                error: errorMessage,
              },
              "Failed to publish event, will retry"
            );
          }
        }
      }
    } catch (error) {
      logger.error(
        {
          error: error instanceof Error ? error.message : String(error),
        },
        "Error processing outbox events"
      );
    } finally {
      this.isProcessing = false;
    }
  }

  private async publishEvent(event: any): Promise<void> {
    const { eventType, eventPayload } = event;

    switch (eventType) {
      case "order.created":
        await this.orderPublisher.publishOrderCreated(eventPayload);
        break;
      case "order.updated":
        await this.orderPublisher.publishOrderUpdated(eventPayload);
        break;
      default:
        throw new Error(`Unknown event type: ${eventType}`);
    }
  }

  private async sendToDeadLetterQueue(event: any): Promise<void> {
    try {
      const channel = await rabbitmq.connect();
      if (!channel) {
        throw new Error("Failed to connect to RabbitMQ for DLQ");
      }

      const dlqExchange =
        process.env.RABBITMQ_DLQ_EXCHANGE || "orders.dlq.exchange";
      const dlqRoutingKey = `${event.eventType}.dlq`;

      await channel.assertExchange(dlqExchange, "topic", { durable: true });

      const dlqPayload = {
        originalEvent: {
          eventType: event.eventType,
          eventPayload: event.eventPayload,
        },
        failureReason: event.errorMessage || "Max retries exceeded",
        retryCount: event.retryCount,
        failedAt: new Date().toISOString(),
        originalEventId: event._id.toString(),
      };

      const payload = Buffer.from(JSON.stringify(dlqPayload));
      channel.publish(dlqExchange, dlqRoutingKey, payload, {
        persistent: true,
        contentType: "application/json",
      });

      logger.info(
        {
          eventId: event._id.toString(),
          eventType: event.eventType,
          dlqExchange,
          dlqRoutingKey,
        },
        "Event sent to Dead Letter Queue"
      );
    } catch (error) {
      logger.error(
        {
          eventId: event._id.toString(),
          error: error instanceof Error ? error.message : String(error),
        },
        "Failed to send event to DLQ"
      );
      // Don't throw - we don't want DLQ failures to block processing
    }
  }
}
