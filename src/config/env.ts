import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce",
  rabbitmqUri: process.env.RABBITMQ_URI || "amqp://admin:admin@localhost:5672",
  jwtSecret: (process.env.JWT_SECRET || "dev_secret") as string,
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || "1h") as string,
};
