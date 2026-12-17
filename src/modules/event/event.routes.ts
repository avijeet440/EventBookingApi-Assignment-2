import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../middleware/auth.middleware.js";
import {
  handleCreateEvent,
  handleDeleteEvent,
  handleGetAllEvents,
  handleGetEventById,
  handleUpdateEvent,
} from "./event.controller.js";

const router = Router();

router.get("/", handleGetAllEvents);
router.get("/:id", handleGetEventById);
router.post("/", authenticate, authorizeRoles("organizer"), handleCreateEvent);
router.patch(
  "/:id",
  authenticate,
  authorizeRoles("organizer"),
  handleUpdateEvent,
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("organizer"),
  handleDeleteEvent,
);

export default router;
