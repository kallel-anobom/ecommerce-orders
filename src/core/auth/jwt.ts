import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export interface JwtPayload {
  sub: string;
  email?: string;
  role?: string;
}

export class JwtService {
  static sign(payload: JwtPayload): string {
    return jwt.sign(payload, String(env.jwtSecret), {
      expiresIn: String(env.jwtExpiresIn),
    } as jwt.SignOptions);
  }

  static verify(token: string): JwtPayload {
    return jwt.verify(token, String(env.jwtSecret)) as JwtPayload;
  }
}
