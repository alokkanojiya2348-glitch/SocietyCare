export declare const TICKET_CATEGORIES: readonly ["plumbing", "electrical", "cleaning_waste", "security_parking", "billing_rules", "general"];
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export declare const CATEGORY_META: Record<TicketCategory, {
    label: string;
    description: string;
    department: string | null;
    departmentLabel: string;
}>;
export declare const TICKET_PRIORITIES: readonly ["low", "medium", "high", "emergency"];
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
export declare const PRIORITY_META: Record<TicketPriority, {
    label: string;
    weight: number;
}>;
export declare const TICKET_STATUSES: readonly ["open", "in_progress", "resolved", "closed"];
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export declare const STATUS_META: Record<TicketStatus, {
    label: string;
}>;
export declare const STAFF_DEPARTMENTS: readonly ["plumbing", "electrical", "cleaning_waste", "security_parking", "general"];
export type StaffDepartment = (typeof STAFF_DEPARTMENTS)[number];
export declare const DEPARTMENT_SHORT_LABELS: Record<StaffDepartment, string>;
export declare function formatDepartmentLabel(department: string | null | undefined): string;
export declare const USER_ROLES: readonly ["admin", "agent"];
export type UserRole = (typeof USER_ROLES)[number];
export declare const ROLE_LABELS: Record<UserRole, string>;
export declare function formatRoleLabel(role: string | null | undefined): string;
export declare const SOCIETY_WINGS: readonly ["A", "B", "C", "D"];
