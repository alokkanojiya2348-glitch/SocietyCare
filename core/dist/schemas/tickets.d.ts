import { z } from "zod";
export declare const publicComplaintSchema: z.ZodObject<{
    residentName: z.ZodString;
    residentEmail: z.ZodString;
    wing: z.ZodEffects<z.ZodString, string, string>;
    flatNumber: z.ZodString;
    subject: z.ZodString;
    description: z.ZodString;
}, "strip", z.ZodTypeAny, {
    residentName: string;
    residentEmail: string;
    wing: string;
    flatNumber: string;
    subject: string;
    description: string;
}, {
    residentName: string;
    residentEmail: string;
    wing: string;
    flatNumber: string;
    subject: string;
    description: string;
}>;
export type PublicComplaintInput = z.infer<typeof publicComplaintSchema>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export type LoginInput = z.infer<typeof loginSchema>;
export declare const trackComplaintSchema: z.ZodObject<{
    ticketNumber: z.ZodEffects<z.ZodOptional<z.ZodNumber>, number | undefined, unknown>;
    email: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    ticketNumber?: number | undefined;
}, {
    email: string;
    ticketNumber?: unknown;
}>;
export type TrackComplaintInput = z.infer<typeof trackComplaintSchema>;
export declare const publicReplySchema: z.ZodObject<{
    ticketNumber: z.ZodNumber;
    email: z.ZodString;
    body: z.ZodString;
    reopen: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    ticketNumber: number;
    body: string;
    reopen: boolean;
}, {
    email: string;
    ticketNumber: number;
    body: string;
    reopen?: boolean | undefined;
}>;
export type PublicReplyInput = z.infer<typeof publicReplySchema>;
export declare const updateTicketSchema: z.ZodObject<{
    status: z.ZodOptional<z.ZodEnum<["open", "in_progress", "resolved", "closed"]>>;
    priority: z.ZodOptional<z.ZodEnum<["low", "medium", "high", "emergency"]>>;
    category: z.ZodOptional<z.ZodEnum<["plumbing", "electrical", "cleaning_waste", "security_parking", "billing_rules", "general"]>>;
    wing: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    flatNumber: z.ZodOptional<z.ZodString>;
    assignedToId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    wing?: string | undefined;
    status?: "open" | "in_progress" | "resolved" | "closed" | undefined;
    flatNumber?: string | undefined;
    priority?: "low" | "medium" | "high" | "emergency" | undefined;
    category?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "billing_rules" | "general" | undefined;
    assignedToId?: string | null | undefined;
}, {
    wing?: string | undefined;
    status?: "open" | "in_progress" | "resolved" | "closed" | undefined;
    flatNumber?: string | undefined;
    priority?: "low" | "medium" | "high" | "emergency" | undefined;
    category?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "billing_rules" | "general" | undefined;
    assignedToId?: string | null | undefined;
}>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export declare const createReplySchema: z.ZodObject<{
    body: z.ZodString;
    isInternal: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    body: string;
    isInternal: boolean;
}, {
    body: string;
    isInternal?: boolean | undefined;
}>;
export type CreateReplyInput = z.infer<typeof createReplySchema>;
export declare const createStaffSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<["admin", "agent"]>>;
    department: z.ZodOptional<z.ZodNullable<z.ZodEnum<["plumbing", "electrical", "cleaning_waste", "security_parking", "general"]>>>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    name: string;
    role: "admin" | "agent";
    department?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "general" | null | undefined;
}, {
    email: string;
    password: string;
    name: string;
    role?: "admin" | "agent" | undefined;
    department?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "general" | null | undefined;
}>;
export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export declare const updateStaffSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<["admin", "agent"]>>;
    department: z.ZodOptional<z.ZodNullable<z.ZodEnum<["plumbing", "electrical", "cleaning_waste", "security_parking", "general"]>>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    role?: "admin" | "agent" | undefined;
    department?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "general" | null | undefined;
}, {
    name?: string | undefined;
    role?: "admin" | "agent" | undefined;
    department?: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "general" | null | undefined;
}>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
