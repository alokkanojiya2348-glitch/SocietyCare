export const TICKET_CATEGORIES = [
  "plumbing",
  "electrical",
  "cleaning_waste",
  "security_parking",
  "billing_rules",
  "general",
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const CATEGORY_META: Record<
  TicketCategory,
  {
    label: string;
    description: string;
    department: string | null;
    departmentLabel: string;
  }
> = {
  plumbing: {
    label: "Plumbing & Water",
    description: "Water supply, pipe leakage, drainage, tank issues",
    department: "plumbing",
    departmentLabel: "Plumber",
  },
  electrical: {
    label: "Electrical & Lift",
    description: "Lights, MCB trip, lift breakdown, generator, intercom",
    department: "electrical",
    departmentLabel: "Electrician",
  },
  cleaning_waste: {
    label: "Cleaning & Waste",
    description: "Garbage collection, corridor sweeping, pest control",
    department: "cleaning_waste",
    departmentLabel: "Housekeeping",
  },
  security_parking: {
    label: "Security & Parking",
    description: "Main gate, CCTV, visitor entry, parking disputes",
    department: "security_parking",
    departmentLabel: "Security",
  },
  billing_rules: {
    label: "Billing & Society Rules",
    description: "Maintenance bills, NOC, society rules, timings",
    department: null,
    departmentLabel: "Secretary / Office",
  },
  general: {
    label: "General Maintenance",
    description: "Doors, windows, carpentry, tiles, wall/civil & other repairs",
    department: "general",
    departmentLabel: "General Maintenance",
  },
};

export const TICKET_PRIORITIES = ["low", "medium", "high", "emergency"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const PRIORITY_META: Record<
  TicketPriority,
  { label: string; weight: number }
> = {
  low: { label: "Low", weight: 1 },
  medium: { label: "Medium", weight: 2 },
  high: { label: "High", weight: 3 },
  emergency: { label: "Emergency", weight: 4 },
};

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const STATUS_META: Record<TicketStatus, { label: string }> = {
  open: { label: "Open" },
  in_progress: { label: "In Progress" },
  resolved: { label: "Resolved" },
  closed: { label: "Closed" },
};

export const STAFF_DEPARTMENTS = [
  "plumbing",
  "electrical",
  "cleaning_waste",
  "security_parking",
  "general",
] as const;
export type StaffDepartment = (typeof STAFF_DEPARTMENTS)[number];

export const USER_ROLES = ["admin", "agent"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SOCIETY_WINGS = ["A", "B", "C", "D"] as const;
