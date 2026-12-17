import { Request, Response, NextFunction } from "express";
import { bookingIdParamSchema, createBookingSchema } from "./booking.schema.js";
import {
  bookEventTickets,
  cancelBooking,
  getUserBookings,
} from "./booking.service.js";
import { AppError } from "../../utils/AppError.js";

export async function handleCreateBooking(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const parsed = createBookingSchema.parse(req.body);
    const data = await bookEventTickets(req.user.id, parsed);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetUserBookings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const data = await getUserBookings(req.user.id);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleCancelBooking(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const { id } = bookingIdParamSchema.parse(req.params);
    const data = await cancelBooking(id, req.user.id);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}
