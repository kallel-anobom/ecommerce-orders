import { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors";
import { JwtService, JwtPayload } from "./jwt";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new UnauthorizedError("Missing Authorization header");
  }

  const [type, token] = authHeader.split(" ");

  if (type !== "Bearer" || !token) {
    throw new UnauthorizedError("Invalid Authorization header format");
  }

  try {
    const payload = JwtService.verify(token);
    req.user = payload;
    return next();
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
}
