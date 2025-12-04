import { createServer } from "http";
import { app } from "./app.js";
import { connectToDatabase } from "./config/db.js";
import { OrderConsumer } from "./modules/orders/infra/messaging/order.consumer";
import { OutboxWorker } from "./modules/orders/infra/messaging/outbox.worker";
import { MongoOutboxRepository } from "./modules/orders/infra/db/outbox.repository";
import { OrderPublisher } from "./modules/orders/infra/messaging/order.publisher";

const PORT = process.env.PORT || 3000;
const OUTBOX_POLL_INTERVAL_MS = Number(
  process.env.OUTBOX_POLL_INTERVAL_MS || 5000
);
const OUTBOX_BATCH_SIZE = Number(process.env.OUTBOX_BATCH_SIZE || 10);

async function bootstrap() {
  await connectToDatabase();

  const server = createServer(app);

  const orderConsumer = new OrderConsumer();
  orderConsumer.start();

  const outboxRepository = new MongoOutboxRepository();
  const orderPublisher = new OrderPublisher();
  const OUTBOX_MAX_RETRIES = Number(process.env.OUTBOX_MAX_RETRIES || 3);
  const outboxWorker = new OutboxWorker(
    outboxRepository,
    orderPublisher,
    OUTBOX_POLL_INTERVAL_MS,
    OUTBOX_BATCH_SIZE,
    OUTBOX_MAX_RETRIES
  );
  outboxWorker.start();

  process.on("SIGTERM", () => {
    console.log("SIGTERM signal received: closing HTTP server");
    outboxWorker.stop();
    server.close(() => {
      console.log("HTTP server closed");
    });
  });

  process.on("SIGINT", () => {
    console.log("SIGINT signal received: closing HTTP server");
    outboxWorker.stop();
    server.close(() => {
      console.log("HTTP server closed");
    });
  });

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Error starting server", err);
  process.exit(1);
});
