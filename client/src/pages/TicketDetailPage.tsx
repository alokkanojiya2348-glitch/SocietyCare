import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Bot, Send, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import {
  CATEGORY_META,
  createReplySchema,
  formatDepartmentLabel,
  PRIORITY_META,
  STATUS_META,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@societycare/core";
import {
  apiFetch,
  type AuthUser,
  type StaffMember,
  type TicketItem,
} from "../lib/api";
import {
  CategoryBadge,
  FlatBadge,
  PriorityBadge,
  StatusBadge,
} from "../lib/badges";
import { FieldError, fieldClass, validateWithSchema } from "../lib/validation";

export function TicketDetailPage({ user }: { user: AuthUser }) {
  const { id } = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<TicketItem | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [replyBody, setReplyBody] = useState("");
  const [replyError, setReplyError] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [summarizing, setSummarizing] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [ticketRes, usersRes] = await Promise.all([
        apiFetch<{ ticket: TicketItem }>(`/api/tickets/${id}`),
        apiFetch<{ users: StaffMember[] }>("/api/users"),
      ]);
      setTicket(ticketRes.ticket);
      setStaff(usersRes.users);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateField = async (patch: Record<string, string | null>) => {
    if (!ticket) return;
    try {
      const res = await apiFetch<{ ticket: TicketItem }>(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setTicket(res.ticket);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleSummarize = async () => {
    if (!ticket) return;
    setSummarizing(true);
    try {
      const res = await apiFetch<{ summary: string }>(
        `/api/tickets/${ticket.id}/summarize`,
        { method: "POST" },
      );
      setTicket({ ...ticket, aiSummary: res.summary });
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSummarizing(false);
    }
  };

  const handlePolish = async () => {
    if (!ticket) return;
    setPolishing(true);
    try {
      const res = await apiFetch<{ polished: string }>(
        `/api/tickets/${ticket.id}/polish-reply`,
        {
          method: "POST",
          body: JSON.stringify({ draft: replyBody }),
        },
      );
      setReplyBody(res.polished);
      setReplyError("");
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setPolishing(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    const res = validateWithSchema(createReplySchema, {
      body: replyBody,
      isInternal,
    });
    if (!res.success) {
      setReplyError(res.errors.body || "Reply cannot be empty");
      return;
    }
    setReplyError("");
    setSending(true);
    try {
      const apiRes = await apiFetch<{ reply: NonNullable<TicketItem["replies"]>[number] }>(
        `/api/tickets/${ticket.id}/replies`,
        {
          method: "POST",
          body: JSON.stringify(res.data),
        },
      );
      setTicket({
        ...ticket,
        replies: [...(ticket.replies || []), apiRes.reply],
      });
      setReplyBody("");
      setIsInternal(false);
    } catch (err) {
      setReplyError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Loading complaint...</div>;
  }

  if (error || !ticket) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Complaint not found"}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/tickets"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Complaints
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Thread */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-slate-500">
                #{ticket.ticketNumber}
              </span>
              <FlatBadge wing={ticket.wing} flatNumber={ticket.flatNumber} />
              <CategoryBadge category={ticket.category} />
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
            </div>

            <h1 className="mt-4 text-xl font-bold text-slate-900">
              {ticket.subject}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Reported by <strong>{ticket.residentName}</strong> ({ticket.residentEmail}) ·{" "}
              {new Date(ticket.createdAt).toLocaleString()} via {ticket.source.toUpperCase()}
            </p>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-line text-slate-800">
              {ticket.description}
            </div>

            {/* AI Summary Box */}
            <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                  <Bot className="h-4 w-4 text-indigo-600" />
                  AI Complaint Summary
                </div>
                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={summarizing}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {summarizing ? "Summarizing..." : "AI Summarize"}
                </button>
              </div>
              <p className="mt-2 text-xs whitespace-pre-line text-indigo-950">
                {ticket.aiSummary || "Click 'AI Summarize' to generate a concise brief."}
              </p>
            </div>
          </div>

          {/* Replies Thread */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              Activity & Resident Thread ({ticket.replies?.length || 0})
            </h2>

            <div className="space-y-3">
              {(ticket.replies || []).map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-4 text-sm ${
                    r.isInternal
                      ? "border-amber-200 bg-amber-50/70"
                      : r.authorType === "ai"
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {r.authorName}
                      </span>
                      {r.isInternal && (
                        <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          INTERNAL NOTE
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500">
                      {new Date(r.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-slate-700">{r.body}</p>
                </div>
              ))}
            </div>

            {/* Reply Composer */}
            <form
              onSubmit={handleSendReply}
              noValidate
              className="mt-6 space-y-3 border-t border-slate-100 pt-5"
            >
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Send Update to Resident
                </label>
                <span className="text-[11px] text-slate-400">
                  Write a rough note or leave blank &amp; click Polish
                </span>
              </div>

              <div>
                <textarea
                  rows={4}
                  value={replyBody}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReplyBody(val);
                    if (replyError && val.trim().length > 0) {
                      setReplyError("");
                    }
                  }}
                  placeholder="Write a quick note (e.g. 'valve replaced, water working now') and click Polish, or write full reply..."
                  aria-invalid={Boolean(replyError)}
                  className={fieldClass(Boolean(replyError), "rounded-xl bg-white px-3.5 py-2.5")}
                />
                <FieldError message={replyError} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Internal staff note only (do not email resident)
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePolish}
                    disabled={polishing}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {polishing ? "Polishing..." : "Polish with AI"}
                  </button>

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {sending
                      ? "Sending..."
                      : isInternal
                        ? "Save Internal Note"
                        : "Send Reply & Email"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Controls Sidebar */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Complaint Controls
            </h3>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Status
              </label>
              <select
                value={ticket.status}
                onChange={(e) => updateField({ status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Priority
              </label>
              <select
                value={ticket.priority}
                onChange={(e) => updateField({ priority: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Category
              </label>
              <select
                value={ticket.category}
                onChange={(e) => updateField({ category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
            </div>

            {user.role === "admin" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Assign Maintenance Staff
                </label>
                <select
                  value={ticket.assignedToId || ""}
                  onChange={(e) =>
                    updateField({ assignedToId: e.target.value || null })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {staff.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.department ? `(${formatDepartmentLabel(m.department)})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
