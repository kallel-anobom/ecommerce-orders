import { Schema, model, Document } from "mongoose";

export interface OutboxDocument extends Document {
  eventType: string;
  eventPayload: Record<string, any>;
  published: boolean;
  publishedAt?: Date;
  createdAt: Date;
  retryCount: number;
  errorMessage?: string;
}

const OutboxSchema = new Schema<OutboxDocument>(
  {
    eventType: { type: String, required: true, index: true },
    eventPayload: { type: Schema.Types.Mixed, required: true },
    published: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date },
    createdAt: { type: Date, default: Date.now, index: true },
    retryCount: { type: Number, default: 0 },
    errorMessage: { type: String },
  },
  {
    timestamps: false, // We handle createdAt manually
  }
);

// Compound index for efficient querying of unpublished events
OutboxSchema.index({ published: 1, createdAt: 1 });

export const OutboxModel = model<OutboxDocument>("Outbox", OutboxSchema);
