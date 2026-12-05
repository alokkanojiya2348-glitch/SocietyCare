import { useCallback, useEffect, useState } from "react";
import { MailCheck, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CATEGORY_META,
  PRIORITY_META,
  SOCIETY_WINGS,
  STATUS_META,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@societycare/core";
import { apiFetch, type AuthUser, type TicketItem } from "../lib/api";
import {
  CategoryBadge,
  FlatBadge,
  PriorityBadge,
  StatusBadge,
} from "../lib/badges";

export function TicketsPage({ user }: { user: AuthUser }) {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncMsg, setSyncMsg] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [wing, setWing] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (category) params.set("category", category);
      if (priority) params.set("priority", priority);
      if (wing) params.set("wing", wing);

      const data = await apiFetch<{ tickets: TicketItem[] }>(
        `/api/tickets?${params.toString()}`,
      );
      setTickets(data.tickets);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, status, category, priority, wing]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleGmailSync = async () => {
    setSyncMsg("");
    try {
      const res = await apiFetch<{ message: string }>("/api/tickets/sync-email", {
        method: "POST",
      });
      setSyncMsg(res.message);
      loadTickets();
    } catch (err) {
      setSyncMsg((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {user.role === "admin" ? "All Society Complaints" : "My Assigned Complaints"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.role === "admin"
              ? "Filter by wing, priority, or category and monitor resolutions."
              : "Complaints routed to your maintenance department."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user.role === "admin" && (
            <button
              onClick={handleGmailSync}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <MailCheck className="h-4 w-4 text-emerald-600" />
              Sync Gmail
            </button>
          )}
          <button
            onClick={loadTickets}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {syncMsg && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700">
          {syncMsg}
        </div>
      )}

      {/* Filters Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #ID, flat, issue..."
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          >
            <option value="">All Categories</option>
            {TICKET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          >
            <option value="">All Priorities</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label}
              </option>
            ))}
          </select>

          <select
            value={wing}
            onChange={(e) => setWing(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
          >
            <option value="">All Wings</option>
            {SOCIETY_WINGS.map((w) => (
              <option key={w} value={w}>
                Wing {w}
              </option>
            ))}
          </select>
        </div>

        {(search || status || category || priority || wing) && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
            <span className="text-slate-500">
              Showing <strong className="text-slate-800">{tickets.length}</strong> matching complaints
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("");
                setCategory("");
                setPriority("");
                setWing("");
              }}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading complaints...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No complaints match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID & Flat</th>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500">
                          #{t.ticketNumber}
                        </span>
                        <FlatBadge wing={t.wing} flatNumber={t.flatNumber} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/tickets/${t.id}`}
                        className="font-semibold text-slate-900 hover:text-emerald-700"
                      >
                        {t.subject}
                      </Link>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {t.residentName} · {new Date(t.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <CategoryBadge category={t.category} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {t.assignedTo?.name || (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
