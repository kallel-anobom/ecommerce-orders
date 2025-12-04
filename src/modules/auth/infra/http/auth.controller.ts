import { Request, Response, NextFunction } from "express";
import { JwtService } from "../../../../core/auth/jwt";
import { HttpResponse } from "../../../../core/http/HttpResponse";
import { BadRequestError } from "../../../../core/errors";

export class AuthController {
  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new BadRequestError("Email and password are required");
      }

      const fakeUserId = "customer-123";
      const fakeRole = "customer";

      const token = JwtService.sign({
        sub: fakeUserId,
        email,
        role: fakeRole,
      });

      return HttpResponse.ok(res, {
        accessToken: token,
      });
    } catch (error) {
      next(error);
    }
  };
}
