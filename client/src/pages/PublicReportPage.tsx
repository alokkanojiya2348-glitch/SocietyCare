import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SOCIETY_WINGS } from "@societycare/core";
import { apiFetch, type ReplyItem } from "../lib/api";
import {
  CategoryBadge,
  FlatBadge,
  PriorityBadge,
  StatusBadge,
} from "../lib/badges";

interface TrackedTicket {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string;
  residentName: string;
  wing: string | null;
  flatNumber: string | null;
  category: "plumbing" | "electrical" | "cleaning_waste" | "security_parking" | "billing_rules" | "general";
  priority: "low" | "medium" | "high" | "emergency";
  status: "open" | "in_progress" | "resolved" | "closed";
  aiAction: string | null;
  assignedTo: { name: string; department: string | null } | null;
  createdAt: string;
  resolvedAt: string | null;
  replies: ReplyItem[];
}

const DEMO_EXAMPLES = [
  {
    label: "Plumbing leak",
    subject: "Kitchen sink pipe leaking",
    description: "Water is dripping continuously under our kitchen sink in B-402. Please send a plumber.",
  },
  {
    label: "Society rule question",
    subject: "Guest parking rules & water timings?",
    description: "What are the daily water supply timings and overnight guest parking rules?",
  },
  {
    label: "Emergency alert",
    subject: "Sparking in Wing B meter box",
    description: "There is heavy smoke and electrical sparks coming from the Wing B ground floor meter room!",
  },
];

export function PublicReportPage() {
  const [tab, setTab] = useState<"submit" | "track">("submit");
  const [societyName, setSocietyName] = useState("Greenwood Residency CHS");

  // Submit form state
  const [residentName, setResidentName] = useState("");
  const [residentEmail, setResidentEmail] = useState("");
  const [wing, setWing] = useState("B");
  const [flatNumber, setFlatNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdTicket, setCreatedTicket] = useState<{
    ticketNumber: number;
    wing: string | null;
    flatNumber: string | null;
  } | null>(null);

  // Track form state
  const [trackId, setTrackId] = useState("");
  const [trackEmail, setTrackEmail] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackedTicket, setTrackedTicket] = useState<TrackedTicket | null>(null);

  useEffect(() => {
    apiFetch<{ societyName: string }>("/api/public/complaints/info")
      .then((d) => setSocietyName(d.societyName))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);
    try {
      const data = await apiFetch<{
        ticket: { ticketNumber: number; wing: string | null; flatNumber: string | null };
      }>("/api/public/complaints", {
        method: "POST",
        body: JSON.stringify({
          residentName,
          residentEmail,
          wing,
          flatNumber,
          subject,
          description,
        }),
      });
      setCreatedTicket(data.ticket);
      setTrackId(String(data.ticket.ticketNumber));
      setTrackEmail(residentEmail);
      setSubject("");
      setDescription("");
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const fetchTracked = async (numStr: string, emailStr: string) => {
    setTrackError("");
    setTracking(true);
    setTrackedTicket(null);
    try {
      const qs = new URLSearchParams({
        ticketNumber: numStr.trim(),
        email: emailStr.trim(),
      });
      const data = await apiFetch<{ ticket: TrackedTicket }>(
        `/api/public/complaints/track?${qs.toString()}`,
      );
      setTrackedTicket(data.ticket);
    } catch (err) {
      setTrackError((err as Error).message);
    } finally {
      setTracking(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchTracked(trackId, trackEmail);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">SocietyCare</h1>
              <p className="text-xs text-slate-500">{societyName} — Resident Helpdesk</p>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Staff / Secretary Login
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Resident Complaint & Maintenance Portal
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Submit a maintenance issue or society question without logging in. Our AI routes urgent issues and answers rule queries immediately.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("submit")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === "submit"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4" />
            Register Complaint
          </button>
          <button
            type="button"
            onClick={() => setTab("track")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === "track"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Search className="h-4 w-4" />
            Track Your Complaint
          </button>
        </div>

        {tab === "submit" ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            {createdTicket && (
              <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-emerald-900">
                      Complaint #{createdTicket.ticketNumber} Registered!
                    </h3>
                    <p className="mt-1 text-xs text-emerald-800">
                      Flat{" "}
                      <strong>
                        {[createdTicket.wing, createdTicket.flatNumber]
                          .filter(Boolean)
                          .join("-")}
                      </strong>{" "}
                      — SocietyCare AI is categorizing and assigning your request now.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTab("track");
                        fetchTracked(
                          String(createdTicket.ticketNumber),
                          trackEmail || residentEmail,
                        );
                      }}
                      className="mt-3 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Check Live Status for #{createdTicket.ticketNumber}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Quick fill example:</span>
              {DEMO_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setSubject(ex.subject);
                    setDescription(ex.description);
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={residentName}
                    onChange={(e) => setResidentName(e.target.value)}
                    placeholder="e.g. Rohit Mehta"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email Address (for updates & tracking)
                  </label>
                  <input
                    type="email"
                    required
                    value={residentEmail}
                    onChange={(e) => setResidentEmail(e.target.value)}
                    placeholder="rohit@example.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Wing
                  </label>
                  <select
                    value={wing}
                    onChange={(e) => setWing(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {SOCIETY_WINGS.map((w) => (
                      <option key={w} value={w}>
                        Wing {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Flat Number
                  </label>
                  <input
                    type="text"
                    required
                    value={flatNumber}
                    onChange={(e) => setFlatNumber(e.target.value)}
                    placeholder="e.g. 402"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Issue Summary
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Bathroom pipe leaking since morning"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Describe the Problem or Question
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share details so the right technician or society rule answer reaches you quickly..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {submitError && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Registering..." : "Submit Complaint"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleTrack}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Complaint ID
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                    placeholder="e.g. 2"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Registered Email
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={trackEmail}
                      onChange={(e) => setTrackEmail(e.target.value)}
                      placeholder="rohit.b402@example.com"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={tracking}
                      className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {tracking ? "Checking..." : "Track"}
                    </button>
                  </div>
                </div>
              </div>

              {trackError && (
                <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {trackError}
                </div>
              )}
            </form>

            {trackedTicket && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-500">
                      #{trackedTicket.ticketNumber}
                    </span>
                    <FlatBadge
                      wing={trackedTicket.wing}
                      flatNumber={trackedTicket.flatNumber}
                    />
                    <CategoryBadge category={trackedTicket.category} />
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={trackedTicket.priority} />
                    <StatusBadge status={trackedTicket.status} />
                  </div>
                </div>

                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {trackedTicket.subject}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {trackedTicket.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-800">Assigned Technician: </span>
                    {trackedTicket.assignedTo
                      ? `${trackedTicket.assignedTo.name}`
                      : "Society Office / AI"}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Logged {new Date(trackedTicket.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="mt-6">
                  <h4 className="mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Updates & Replies ({trackedTicket.replies.length})
                  </h4>
                  {trackedTicket.replies.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      AI triage is running — refresh in a couple of seconds to see the automated update.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {trackedTicket.replies.map((r) => (
                        <div
                          key={r.id}
                          className={`rounded-xl border p-3.5 text-sm ${
                            r.authorType === "ai"
                              ? "border-emerald-200 bg-emerald-50/70"
                              : "border-slate-200 bg-slate-50"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-900">
                              {r.authorName}
                            </span>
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
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
