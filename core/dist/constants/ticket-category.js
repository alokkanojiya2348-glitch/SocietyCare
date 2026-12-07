export const TICKET_CATEGORIES = [
    "plumbing",
    "electrical",
    "cleaning_waste",
    "security_parking",
    "billing_rules",
    "general",
];
export const CATEGORY_META = {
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
export const TICKET_PRIORITIES = ["low", "medium", "high", "emergency"];
export const PRIORITY_META = {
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
];
export const STATUS_META = {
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
];
export const DEPARTMENT_SHORT_LABELS = {
    plumbing: "Plumbing",
    electrical: "Electrical",
    cleaning_waste: "Cleaning",
    security_parking: "Security",
    general: "General",
};
export function formatDepartmentLabel(department) {
    if (!department)
        return "General";
    return (DEPARTMENT_SHORT_LABELS[department] ||
        department.charAt(0).toUpperCase() + department.slice(1));
}
export const USER_ROLES = ["admin", "agent"];
export const ROLE_LABELS = {
    admin: "Admin",
    agent: "Agent",
};
export function formatRoleLabel(role) {
    if (!role)
        return "";
    return (ROLE_LABELS[role] ||
        role.charAt(0).toUpperCase() + role.slice(1));
}
export const SOCIETY_WINGS = ["A", "B", "C", "D"];
