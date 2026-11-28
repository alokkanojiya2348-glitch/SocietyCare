import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@societycare/core";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "agent";
  department?: string | null;
}

export interface ReplyItem {
  id: string;
  authorType: "resident" | "staff" | "ai" | "system";
  authorName: string;
  body: string;
  isInternal?: boolean;
  createdAt: string;
}

export interface TicketItem {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string;
  residentName: string;
  residentEmail: string;
  wing: string | null;
  flatNumber: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  source: string;
  aiSummary: string | null;
  aiAction: string | null;
  assignedToId: string | null;
  assignedTo?: {
    id: string;
    name: string;
    email?: string;
    department: string | null;
  } | null;
  replies?: ReplyItem[];
  _count?: { replies: number };
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: "admin" | "agent";
  department: string | null;
  createdAt: string;
  _count?: { assignedTickets: number };
}

export interface AnalyticsResponse {
  societyName: string;
  summary: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    pending: number;
    aiAutoResolved: number;
    activeEmergencies: number;
  };
  emergencyTickets: Array<{
    id: string;
    ticketNumber: number;
    subject: string;
    wing: string | null;
    flatNumber: string | null;
    category: TicketCategory;
    status: TicketStatus;
    createdAt: string;
  }>;
  byCategory: Array<{ category: TicketCategory; count: number }>;
  byWing: Array<{ wing: string; total: number; pending: number }>;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  try {
    const res = await fetch("/api/auth/get-session", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.user) return null;
    return {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      role: (data.user.role || "agent") as "admin" | "agent",
      department: data.user.department ?? null,
    };
  } catch {
    return null;
  }
}

export async function signInEmail(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function signOut(): Promise<void> {
  await apiFetch("/api/auth/sign-out", {
    method: "POST",
    body: JSON.stringify({}),
  });
}
