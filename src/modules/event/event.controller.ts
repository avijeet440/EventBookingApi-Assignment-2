import { Request, Response, NextFunction } from "express";
import {
  createEventSchema,
  eventIdParamSchema,
  updateEventSchema,
} from "./event.schema.js";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.service.js";
import { AppError } from "../../utils/AppError.js";

export async function handleCreateEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const parsed = createEventSchema.parse(req.body);
    const data = await createEvent(req.user.id, parsed);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetAllEvents(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const data = await getAllEvents(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleGetEventById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = eventIdParamSchema.parse(req.params);
    const data = await getEventById(id);
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const { id } = eventIdParamSchema.parse(req.params);
    const parsed = updateEventSchema.parse(req.body);
    const data = await updateEvent(id, req.user.id, parsed);
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const { id } = eventIdParamSchema.parse(req.params);
    const data = await deleteEvent(id, req.user.id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data,
    });
  } catch (err) {
    next(err);
  }
}
