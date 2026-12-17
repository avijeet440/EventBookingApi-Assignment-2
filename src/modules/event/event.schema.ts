import { z } from "zod";

export const eventIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Event id must be a positive integer"),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required").max(80),
  date: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), "Valid date is required"),
  location: z.string().trim().min(1, "Location is required").max(255),
  total_seats: z.coerce
    .number()
    .int()
    .min(1, "Total seats must be greater than 0"),
  price: z.coerce.number().min(0, "Price must be 0 or greater"),
});

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    date: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), "Valid date is required")
      .optional(),
    location: z.string().trim().min(1).max(255).optional(),
    total_seats: z.coerce
      .number()
      .int()
      .min(1, "Total seats must be greater than 0")
      .optional(),
    price: z.coerce.number().min(0, "Price must be 0 or greater").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one updatable field is required",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
