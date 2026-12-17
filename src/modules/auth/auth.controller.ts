import { Request, Response, NextFunction } from "express";
import { loginSchema, signupSchema } from "./auth.schema.js";
import { loginUser, signupUser } from "./auth.service.js";

export async function handleSignup(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = signupSchema.parse(req.body);
    const data = await signupUser(parsed);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsed = loginSchema.parse(req.body);
    const data = await loginUser(parsed);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data,
    });
  } catch (err) {
    next(err);
  }
}
