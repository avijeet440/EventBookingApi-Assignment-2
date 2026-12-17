import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { JwtUserPayload } from "../types/express.d.js";

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.trim()) {
    return next(new AppError(401, "Authorization token is required"));
  }

  const parts = authHeader.trim().split(/\s+/);
  const token =
    parts.length === 2 && parts[0].toLowerCase() === "bearer"
      ? parts[1]
      : parts.length === 1
        ? parts[0]
        : null;

  if (!token) {
    return next(new AppError(401, "Malformed authorization token"));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload &
      JwtUserPayload;
    if (
      !decoded ||
      typeof decoded.id !== "number" ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      return next(new AppError(401, "Invalid token payload"));
    }
    req.user = { id: decoded.id, role: decoded.role };
    return next();
  } catch {
    return next(new AppError(401, "Invalid or expired token"));
  }
}

export function authorizeRoles(
  ...allowedRoles: Array<"attendee" | "organizer">
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, "Unauthorized"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "You do not have permission to perform this action"),
      );
    }
    return next();
  };
}
