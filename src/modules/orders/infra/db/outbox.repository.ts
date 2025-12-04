import { OutboxModel, OutboxDocument } from "./outbox.model";
import { logger } from "../../../../core/logger";
import type { ClientSession } from "mongoose";

export interface OutboxEvent {
  eventType: string;
  eventPayload: Record<string, any>;
}

export interface IOutboxRepository {
  save(event: OutboxEvent, session?: ClientSession): Promise<string>;
  findUnpublished(limit?: number): Promise<OutboxDocument[]>;
  markAsPublished(id: string): Promise<void>;
  markAsFailed(id: string, errorMessage: string): Promise<void>;
}

export class MongoOutboxRepository implements IOutboxRepository {
  async save(event: OutboxEvent, session?: ClientSession): Promise<string> {
    try {
      const options = session ? { session } : {};
      const outboxEvents = await OutboxModel.create(
        [
          {
            eventType: event.eventType,
            eventPayload: event.eventPayload,
            published: false,
            retryCount: 0,
          },
        ],
        options
      );
      if (!outboxEvents || outboxEvents.length === 0 || !outboxEvents[0]) {
        throw new Error("Failed to create outbox event");
      }
      const outboxEvent = outboxEvents[0];
      return outboxEvent._id.toString();
    } catch (error) {
      logger.error({
        type: "outbox_save_error",
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  async findUnpublished(limit: number = 10): Promise<OutboxDocument[]> {
    try {
      return await OutboxModel.find({ published: false })
        .sort({ createdAt: 1 })
        .limit(limit)
        .exec();
    } catch (error) {
      logger.error({
        type: "outbox_find_unpublished_error",
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  async markAsPublished(id: string): Promise<void> {
    try {
      await OutboxModel.findByIdAndUpdate(id, {
        published: true,
        publishedAt: new Date(),
      });
    } catch (error) {
      logger.error({
        type: "outbox_mark_published_error",
        id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  async markAsFailed(id: string, errorMessage: string): Promise<void> {
    try {
      await OutboxModel.findByIdAndUpdate(id, {
        $inc: { retryCount: 1 },
        errorMessage,
      });
    } catch (error) {
      logger.error({
        type: "outbox_mark_failed_error",
        id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}
