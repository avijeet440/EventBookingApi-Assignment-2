import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { CreateBookingInput } from "./booking.schema.js";

export async function bookEventTickets(
  userId: number,
  input: CreateBookingInput,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventRes = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [input.event_id],
    );
    if (eventRes.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventRes.rows[0];
    if (event.organizer_id === userId) {
      throw new AppError(
        403,
        "Organizers cannot book tickets for their own events",
      );
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already passed",
      );
    }

    if (Number(event.available_seats) < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = (Number(event.price) * input.tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, event.id],
    );

    const bookingRes = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [event.id, userId, input.tickets_booked, totalPrice],
    );

    await client.query("COMMIT");
    return bookingRes.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserBookings(userId: number) {
  const result = await pool.query(
    `SELECT
       b.id,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows;
}

export async function cancelBooking(bookingId: number, userId: number) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingRes = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId],
    );
    if (bookingRes.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingRes.rows[0];
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const eventRes = await client.query(
      "SELECT id, date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    if (eventRes.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventRes.rows[0];
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event date has passed",
      );
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, event.id],
    );

    const updatedRes = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [bookingId],
    );

    await client.query("COMMIT");
    return updatedRes.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
