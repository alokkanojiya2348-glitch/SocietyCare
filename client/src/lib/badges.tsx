import {
  CATEGORY_META,
  PRIORITY_META,
  STATUS_META,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@societycare/core";

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const styles: Record<TicketPriority, string> = {
    low: "bg-slate-100 text-slate-700 border-slate-200",
    medium: "bg-sky-50 text-sky-700 border-sky-200",
    high: "bg-amber-50 text-amber-800 border-amber-200",
    emergency: "bg-red-600 text-white border-red-700 font-semibold",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs ${styles[priority]}`}
    >
      {priority === "emergency" ? "🚨 " : ""}
      {PRIORITY_META[priority]?.label || priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    open: "bg-amber-50 text-amber-800 border-amber-200",
    in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",
    resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    closed: "bg-slate-100 text-slate-600 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {STATUS_META[status]?.label || status}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {CATEGORY_META[category]?.label || category}
    </span>
  );
}

export function FlatBadge({
  wing,
  flatNumber,
}: {
  wing?: string | null;
  flatNumber?: string | null;
}) {
  const label = [wing, flatNumber].filter(Boolean).join("-");
  if (!label) {
    return <span className="text-xs text-slate-400">Unspecified</span>;
  }
  return (
    <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
      {label}
    </span>
  );
}
