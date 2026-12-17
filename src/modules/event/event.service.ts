import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { CreateEventInput, UpdateEventInput } from "./event.schema.js";

export async function createEvent(
  organizerId: number,
  input: CreateEventInput,
) {
  const result = await pool.query(
    `INSERT INTO events (
       title, description, category, date, location,
       total_seats, available_seats, price, organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      new Date(input.date).toISOString(),
      input.location,
      input.total_seats,
      input.price.toFixed(2),
      organizerId,
    ],
  );

  return result.rows[0];
}

export async function getAllEvents(search?: string) {
  if (search && search.trim().length > 0) {
    const pattern = `%${search.trim()}%`;
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query(
    "SELECT * FROM events ORDER BY created_at DESC",
  );
  return result.rows;
}

export async function getEventById(eventId: number) {
  const result = await pool.query(
    `SELECT
       e.*,
       json_build_object(
         'id', u.id,
         'name', u.name,
         'email', u.email
       ) AS organizer
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId],
  );

  if (result.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
}

export async function updateEvent(
  eventId: number,
  userId: number,
  input: UpdateEventInput,
) {
  const eventRes = await pool.query("SELECT * FROM events WHERE id = $1", [
    eventId,
  ]);
  if (eventRes.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventRes.rows[0];
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Only the event organizer can update this event");
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) {
    setClauses.push(`title = $${idx++}`);
    values.push(input.title);
  }
  if (input.description !== undefined) {
    setClauses.push(`description = $${idx++}`);
    values.push(input.description);
  }
  if (input.category !== undefined) {
    setClauses.push(`category = $${idx++}`);
    values.push(input.category);
  }
  if (input.date !== undefined) {
    setClauses.push(`date = $${idx++}`);
    values.push(new Date(input.date).toISOString());
  }
  if (input.location !== undefined) {
    setClauses.push(`location = $${idx++}`);
    values.push(input.location);
  }
  if (input.price !== undefined) {
    setClauses.push(`price = $${idx++}`);
    values.push(input.price.toFixed(2));
  }
  if (input.total_seats !== undefined) {
    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    const sold = Number(soldRes.rows[0].sold);
    const newAvailable = input.total_seats - sold;
    if (newAvailable < 0) {
      throw new AppError(
        400,
        "Total seats cannot be less than confirmed tickets already sold",
      );
    }

    setClauses.push(`total_seats = $${idx++}`);
    values.push(input.total_seats);
    setClauses.push(`available_seats = $${idx++}`);
    values.push(newAvailable);
  }

  setClauses.push("updated_at = NOW()");
  values.push(eventId);

  const updatedRes = await pool.query(
    `UPDATE events
     SET ${setClauses.join(", ")}
     WHERE id = $${idx}
     RETURNING *`,
    values,
  );

  return updatedRes.rows[0];
}

export async function deleteEvent(eventId: number, userId: number) {
  const eventRes = await pool.query("SELECT * FROM events WHERE id = $1", [
    eventId,
  ]);
  if (eventRes.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventRes.rows[0];
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Only the event organizer can delete this event");
  }

  const confirmedRes = await pool.query(
    "SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [eventId],
  );
  if (confirmedRes.rows.length > 0) {
    throw new AppError(
      400,
      "Cannot delete an event that has confirmed bookings",
    );
  }

  await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
  return null;
}
