import express, { json } from "express";
import { ordersRouter } from "./modules/orders/infra/http/order.routes.js";
import { authRouter } from "./modules/auth/infra/http/auth.routes.js";
import { errorMiddleware } from "./core/http/error-middleware.js";
import { requestLogger } from "./core/logger/request-logger.js";
import { setupSwagger } from "./core/swagger/swagger.js";

export const app = express();

app.use(json());

app.use(requestLogger);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/auth", authRouter);

app.use("/orders", ordersRouter);

app.use(errorMiddleware);

setupSwagger(app);
