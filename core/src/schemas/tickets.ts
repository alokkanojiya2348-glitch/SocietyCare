import { z } from "zod";
import {
  STAFF_DEPARTMENTS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  USER_ROLES,
} from "../constants/ticket-category.js";

export const publicComplaintSchema = z.object({
  residentName: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  residentEmail: z.string().trim().email("Please enter a valid email address"),
  wing: z
    .string()
    .trim()
    .min(1, "Wing is required")
    .max(10)
    .transform((v) => v.toUpperCase()),
  flatNumber: z.string().trim().min(1, "Flat number is required").max(20),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(200),
  description: z.string().trim().min(10, "Please describe the issue (min 10 characters)").max(5000),
});

export type PublicComplaintInput = z.infer<typeof publicComplaintSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const trackComplaintSchema = z.object({
  ticketNumber: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : val),
    z.coerce
      .number({ invalid_type_error: "Enter a valid complaint ID" })
      .int("Enter a valid complaint ID")
      .positive("Enter a valid complaint ID")
      .optional(),
  ),
  email: z.string().trim().email("Please enter a valid registered email"),
});

export type TrackComplaintInput = z.infer<typeof trackComplaintSchema>;

export const publicReplySchema = z.object({
  ticketNumber: z.coerce
    .number({ invalid_type_error: "Enter a valid complaint ID" })
    .int("Enter a valid complaint ID")
    .positive("Enter a valid complaint ID"),
  email: z.string().trim().email("Please enter a valid registered email"),
  body: z.string().trim().min(2, "Reply must be at least 2 characters").max(5000),
  reopen: z.boolean().optional().default(false),
});

export type PublicReplyInput = z.infer<typeof publicReplySchema>;

export const updateTicketSchema = z.object({
  status: z.enum(TICKET_STATUSES).optional(),
  priority: z.enum(TICKET_PRIORITIES).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
  wing: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .transform((v) => v.toUpperCase())
    .optional(),
  flatNumber: z.string().trim().min(1).max(20).optional(),
  assignedToId: z.string().nullable().optional(),
});

export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

export const createReplySchema = z.object({
  body: z.string().trim().min(1, "Reply cannot be empty").max(10000),
  isInternal: z.boolean().optional().default(false),
});

export type CreateReplyInput = z.infer<typeof createReplySchema>;

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(USER_ROLES).default("agent"),
  department: z.enum(STAFF_DEPARTMENTS).nullable().optional(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateStaffSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(USER_ROLES).optional(),
  department: z.enum(STAFF_DEPARTMENTS).nullable().optional(),
});

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
