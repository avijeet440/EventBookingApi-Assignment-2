import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  handleCancelBooking,
  handleCreateBooking,
  handleGetUserBookings,
} from "./booking.controller.js";

const router = Router();

router.use(authenticate);

router.post("/", handleCreateBooking);
router.get("/", handleGetUserBookings);
router.patch("/:id/cancel", handleCancelBooking);

export default router;
