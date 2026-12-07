import { useState } from "react";
import { Clock, RotateCcw, Send } from "lucide-react";
import { publicReplySchema } from "@societycare/core";
import { apiFetch, type ReplyItem } from "../lib/api";
import {
  CategoryBadge,
  FlatBadge,
  PriorityBadge,
  StatusBadge,
} from "../lib/badges";
import { FieldError, fieldClass, validateWithSchema } from "../lib/validation";

export interface TrackedTicket {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string;
  residentName: string;
  wing: string | null;
  flatNumber: string | null;
  category:
    | "plumbing"
    | "electrical"
    | "cleaning_waste"
    | "security_parking"
    | "billing_rules"
    | "general";
  priority: "low" | "medium" | "high" | "emergency";
  status: "open" | "in_progress" | "resolved" | "closed";
  aiAction: string | null;
  assignedTo: { name: string; department: string | null } | null;
  createdAt: string;
  resolvedAt: string | null;
  replies: ReplyItem[];
}

interface TrackedComplaintCardProps {
  ticket: TrackedTicket;
  residentEmail: string;
  onUpdated: (updated: TrackedTicket) => void;
}

export function TrackedComplaintCard({
  ticket,
  residentEmail,
  onUpdated,
}: TrackedComplaintCardProps) {
  const [replyBody, setReplyBody] = useState("");
  const [reopenTicket, setReopenTicket] = useState(false);
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState("");

  const stepIndex =
    ticket.status === "resolved" || ticket.status === "closed"
      ? 3
      : ticket.status === "in_progress"
        ? 2
        : 1;

  const steps = [
    { num: 1, label: "Logged" },
    { num: 2, label: "Technician Working" },
    { num: 3, label: "Completed" },
  ];

  const handlePublicReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyError("");

    const res = validateWithSchema(publicReplySchema, {
      ticketNumber: ticket.ticketNumber,
      email: residentEmail,
      body: replyBody,
      reopen: reopenTicket,
    });
    if (!res.success) {
      setReplyError(
        res.errors.body || res.errors.email || "Reply must be at least 2 characters",
      );
      return;
    }

    setReplySending(true);
    try {
      const apiRes = await apiFetch<{
        reply: ReplyItem;
        status: TrackedTicket["status"];
        resolvedAt: string | null;
      }>("/api/public/complaints/reply", {
        method: "POST",
        body: JSON.stringify(res.data),
      });

      onUpdated({
        ...ticket,
        status: apiRes.status,
        resolvedAt: apiRes.resolvedAt,
        replies: [...ticket.replies, apiRes.reply],
      });
      setReplyBody("");
      setReopenTicket(false);
    } catch (err) {
      setReplyError((err as Error).message);
    } finally {
      setReplySending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-emerald-600 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-bold text-slate-500">
            #{ticket.ticketNumber}
          </span>
          <FlatBadge wing={ticket.wing} flatNumber={ticket.flatNumber} />
          <CategoryBadge category={ticket.category} />
        </div>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
        </div>
      </div>

      {/* Live Progress Stepper */}
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3">
        {steps.map((s) => {
          const active = stepIndex >= s.num;
          return (
            <div key={s.num} className="flex flex-col items-center text-center">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {active && stepIndex > s.num ? "✓" : s.num}
              </div>
              <span
                className={`mt-1 text-[11px] font-semibold ${
                  active ? "text-emerald-900" : "text-slate-400"
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
        {ticket.subject}
      </h3>
      <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>

      <div className="mt-4 flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <div>
          <span className="font-semibold text-slate-800">Assigned Technician: </span>
          {ticket.assignedTo ? `${ticket.assignedTo.name}` : "Society Office / AI"}
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          Logged {new Date(ticket.createdAt).toLocaleString()}
        </div>
      </div>

      <div className="mt-6">
        <h4 className="mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
          Updates &amp; Replies ({ticket.replies.length})
        </h4>
        {ticket.replies.length === 0 ? (
          <p className="text-sm text-slate-500">
            AI triage is running — refresh in a couple of seconds to see the automated update.
          </p>
        ) : (
          <div className="space-y-3">
            {ticket.replies.map((r) => (
              <div
                key={r.id}
                className={`rounded-xl border p-3.5 text-sm ${
                  r.authorType === "ai"
                    ? "border-emerald-200 bg-emerald-50/70"
                    : r.authorType === "resident"
                      ? "border-sky-200 bg-sky-50/70"
                      : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{r.authorName}</span>
                  <span className="text-slate-500">
                    {new Date(r.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="whitespace-pre-line text-slate-700">{r.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resident Follow-up & Reopen Form */}
      <form
        onSubmit={handlePublicReply}
        noValidate
        className="mt-6 space-y-3 border-t border-slate-100 pt-5"
      >
        <label className="block text-xs font-bold tracking-wide text-slate-700 uppercase">
          Send Follow-up Update
        </label>
        <div>
          <textarea
            rows={3}
            value={replyBody}
            onChange={(e) => {
              const val = e.target.value;
              setReplyBody(val);
              if (replyError && val.trim().length >= 2) {
                setReplyError("");
              }
            }}
            placeholder="Add a follow-up note or question for the maintenance team..."
            aria-invalid={Boolean(replyError)}
            className={fieldClass(Boolean(replyError))}
          />
          <FieldError message={replyError} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {ticket.status === "resolved" || ticket.status === "closed" ? (
            <label className="flex items-center gap-2 text-xs font-medium text-amber-800">
              <input
                type="checkbox"
                checked={reopenTicket}
                onChange={(e) => setReopenTicket(e.target.checked)}
                className="rounded border-slate-300"
              />
              Issue not fixed? Re-open this complaint
            </label>
          ) : (
            <span className="text-xs text-slate-500">
              Your message will alert the assigned staff.
            </span>
          )}

          <button
            type="submit"
            disabled={replySending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F1F1C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60 sm:text-sm"
          >
            {reopenTicket ? (
              <RotateCcw className="h-4 w-4" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {replySending
              ? "Sending..."
              : reopenTicket
                ? "Re-open & Send Reply"
                : "Send Follow-up"}
          </button>
        </div>
      </form>
    </div>
  );
}
