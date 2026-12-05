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
    low: "bg-slate-100/80 text-slate-600 border-slate-200/80",
    medium: "bg-sky-50 text-sky-700 border-sky-200/90",
    high: "bg-amber-50 text-amber-800 border-amber-300/80 font-medium",
    emergency: "bg-red-600 text-white border-red-700 font-semibold shadow-xs",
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
  const styles: Record<TicketStatus, { pill: string; dot: string }> = {
    open: {
      pill: "bg-amber-50 text-amber-800 border-amber-200/90",
      dot: "bg-amber-500",
    },
    in_progress: {
      pill: "bg-indigo-50 text-indigo-700 border-indigo-200/90",
      dot: "bg-indigo-500",
    },
    resolved: {
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200/90",
      dot: "bg-emerald-500",
    },
    closed: {
      pill: "bg-slate-100 text-slate-600 border-slate-200",
      dot: "bg-slate-400",
    },
  };
  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {STATUS_META[status]?.label || status}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200/70 bg-slate-100/80 px-2 py-0.5 text-xs font-medium text-slate-700">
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
    <span className="inline-flex items-center rounded-md bg-[#0F1F1C] px-2 py-0.5 text-xs font-semibold tracking-tight text-white">
      {label}
    </span>
  );
}
