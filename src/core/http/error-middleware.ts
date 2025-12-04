import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";
import { ZodError } from "zod";
import { logger } from "../logger";

export function errorMiddleware(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    logger.warn({ type: "validation_error", errors: err.flatten() });

    return res.status(422).json({
      message: "Validation error",
      errors: err.flatten(),
    });
  }

  if (err instanceof AppError) {
    logger.warn({
      type: "app_error",
      message: err.message,
      statusCode: err.statusCode,
      details: err.details,
    });

    return res.status(err.statusCode).json({
      message: err.message,
      details: err.details,
    });
  }

  const errorMessage = err?.message || String(err) || "Unknown error";
  const errorStack = err?.stack;
  const errorName = err?.name || "Error";

  logger.error({
    type: "unknown_error",
    message: errorMessage,
    stack: errorStack,
    name: errorName,
    error:
      err instanceof Error
        ? {
            message: err.message,
            stack: err.stack,
            name: err.name,
          }
        : String(err),
  });

  const isDevelopment =
    process.env.NODE_ENV === "development" || !process.env.NODE_ENV;

  return res.status(500).json({
    message: "Internal server error",
    ...(isDevelopment && {
      error: errorMessage,
      name: errorName,
      ...(errorStack && { stack: errorStack }),
    }),
  });
}
