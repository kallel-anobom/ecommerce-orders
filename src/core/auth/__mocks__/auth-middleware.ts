export function authMiddleware(req: any, _res: any, next: any) {
  req.user = { userId: "test-user", email: "test@example.com" };
  next();
}

