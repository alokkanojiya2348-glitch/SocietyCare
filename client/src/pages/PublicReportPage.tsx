import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  publicComplaintSchema,
  SOCIETY_WINGS,
  trackComplaintSchema,
} from "@societycare/core";
import {
  TrackedComplaintCard,
  type TrackedTicket,
} from "../components/TrackedComplaintCard";
import { apiFetch } from "../lib/api";
import {
  FieldError,
  fieldClass,
  validateWithSchema,
  type FieldErrors,
} from "../lib/validation";
import { FlatBadge, PriorityBadge, StatusBadge } from "../lib/badges";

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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<"submit" | "track">(
    searchParams.get("tab") === "track" ? "track" : "submit",
  );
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
  const [submitFieldErrors, setSubmitFieldErrors] = useState<FieldErrors>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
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
  const [trackFieldErrors, setTrackFieldErrors] = useState<FieldErrors>({});
  const [trackAttempted, setTrackAttempted] = useState(false);
  const [trackedTickets, setTrackedTickets] = useState<TrackedTicket[]>([]);
  const [trackedTicket, setTrackedTicket] = useState<TrackedTicket | null>(null);
  const [trackedEmail, setTrackedEmail] = useState("");

  useEffect(() => {
    apiFetch<{ societyName: string }>("/api/public/complaints/info")
      .then((d) => setSocietyName(d.societyName))
      .catch(() => {});
  }, []);

  const validateComplaintForm = (
    next = {
      residentName,
      residentEmail,
      wing,
      flatNumber,
      subject,
      description,
    },
  ) => {
    const res = validateWithSchema(publicComplaintSchema, next);
    setSubmitFieldErrors(res.errors);
    return res;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitAttempted(true);
    const res = validateComplaintForm();
    if (!res.success) return;

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        ticket: { ticketNumber: number; wing: string | null; flatNumber: string | null };
      }>("/api/public/complaints", {
        method: "POST",
        body: JSON.stringify(res.data),
      });
      setCreatedTicket(data.ticket);
      setTrackId("");
      setTrackEmail(res.data.residentEmail);
      setSubject("");
      setDescription("");
      setSubmitFieldErrors({});
      setSubmitAttempted(false);
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const validateTrackForm = useCallback((nextTicket = trackId, nextEmail = trackEmail) => {
    const res = validateWithSchema(trackComplaintSchema, {
      ticketNumber: nextTicket,
      email: nextEmail,
    });
    setTrackFieldErrors(res.errors);
    return res;
  }, [trackId, trackEmail]);

  const fetchTracked = useCallback(async (numStr: string, emailStr: string) => {
    setTrackError("");
    const res = validateTrackForm(numStr, emailStr);
    if (!res.success) return;

    setTracking(true);
    setTrackedTickets([]);
    setTrackedTicket(null);
    try {
      const qs = new URLSearchParams({ email: res.data.email });
      if (res.data.ticketNumber !== undefined) {
        qs.set("ticketNumber", String(res.data.ticketNumber));
      }
      const data = await apiFetch<{ ticket: TrackedTicket; tickets?: TrackedTicket[] }>(
        `/api/public/complaints/track?${qs.toString()}`,
      );
      const list = data.tickets && data.tickets.length > 0 ? data.tickets : [data.ticket];
      setTrackedTickets(list);
      setTrackedTicket(list.length === 1 ? list[0] : null);
      setTrackedEmail(res.data.email);
    } catch (err) {
      setTrackError((err as Error).message);
    } finally {
      setTracking(false);
    }
  }, [validateTrackForm]);

  useEffect(() => {
    const initialTab = searchParams.get("tab");
    const initialEmail = searchParams.get("email");
    if (initialTab === "track") {
      setTab("track");
      if (initialEmail) {
        setTrackId("");
        setTrackEmail(initialEmail);
        fetchTracked("", initialEmail);
      }
    }
  }, [searchParams, fetchTracked]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackAttempted(true);
    await fetchTracked(trackId, trackEmail);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F5]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-xs sm:h-10 sm:w-10">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-[#0F1F1C] sm:text-lg">
                SocietyCare
              </h1>
              <p className="truncate text-xs text-slate-500">
                {societyName} — Resident Helpdesk
              </p>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 sm:px-3.5 sm:py-2"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Staff Login</span>
          </Link>
        </div>
      </header>

      {/* Architectural Emerald Banner */}
      <section className="border-b border-emerald-950/10 bg-[#064E3B] bg-arch-grid text-white">
        <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-9">
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Resident Complaint &amp; Maintenance Portal
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-100/90">
            Submit a maintenance issue or society question without logging in. Urgent issues route directly to on-duty technicians and rule queries get instant answers.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-emerald-50">
            <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
              Office: 10 AM – 6 PM
            </span>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
              24×7 Security: +91-98765-00001
            </span>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
              No Login Needed
            </span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Mode Tabs */}
        <div className="mb-6 grid w-full grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => setTab("submit")}
            className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-all sm:gap-2 sm:px-5 sm:text-sm ${
              tab === "submit"
                ? "bg-[#0F1F1C] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            Register Complaint
          </button>
          <button
            type="button"
            onClick={() => setTab("track")}
            className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-all sm:gap-2 sm:px-5 sm:text-sm ${
              tab === "track"
                ? "bg-[#0F1F1C] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Search className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            Track Your Complaint
          </button>
        </div>

        {tab === "submit" ? (
          <div className="rounded-2xl border border-slate-200/90 border-t-4 border-t-emerald-600 bg-white p-5 shadow-sm sm:p-7">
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
                        setTrackId("");
                        fetchTracked("", trackEmail || residentEmail);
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
                    if (submitAttempted || submitFieldErrors.subject || submitFieldErrors.description) {
                      validateComplaintForm({
                        residentName,
                        residentEmail,
                        wing,
                        flatNumber,
                        subject: ex.subject,
                        description: ex.description,
                      });
                    }
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={residentName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResidentName(val);
                      if (submitAttempted || submitFieldErrors.residentName) {
                        validateComplaintForm({
                          residentName: val,
                          residentEmail,
                          wing,
                          flatNumber,
                          subject,
                          description,
                        });
                      }
                    }}
                    placeholder="e.g. Rohit Mehta"
                    aria-invalid={Boolean(submitFieldErrors.residentName)}
                    className={fieldClass(Boolean(submitFieldErrors.residentName))}
                  />
                  <FieldError message={submitFieldErrors.residentName} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email Address (for updates & tracking)
                  </label>
                  <input
                    type="email"
                    value={residentEmail}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResidentEmail(val);
                      if (submitAttempted || submitFieldErrors.residentEmail) {
                        validateComplaintForm({
                          residentName,
                          residentEmail: val,
                          wing,
                          flatNumber,
                          subject,
                          description,
                        });
                      }
                    }}
                    placeholder="rohit@example.com"
                    aria-invalid={Boolean(submitFieldErrors.residentEmail)}
                    className={fieldClass(Boolean(submitFieldErrors.residentEmail))}
                  />
                  <FieldError message={submitFieldErrors.residentEmail} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Wing
                  </label>
                  <select
                    value={wing}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWing(val);
                      if (submitAttempted || submitFieldErrors.wing) {
                        validateComplaintForm({
                          residentName,
                          residentEmail,
                          wing: val,
                          flatNumber,
                          subject,
                          description,
                        });
                      }
                    }}
                    aria-invalid={Boolean(submitFieldErrors.wing)}
                    className={fieldClass(Boolean(submitFieldErrors.wing))}
                  >
                    {SOCIETY_WINGS.map((w) => (
                      <option key={w} value={w}>
                        Wing {w}
                      </option>
                    ))}
                  </select>
                  <FieldError message={submitFieldErrors.wing} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Flat Number
                  </label>
                  <input
                    type="text"
                    value={flatNumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFlatNumber(val);
                      if (submitAttempted || submitFieldErrors.flatNumber) {
                        validateComplaintForm({
                          residentName,
                          residentEmail,
                          wing,
                          flatNumber: val,
                          subject,
                          description,
                        });
                      }
                    }}
                    placeholder="e.g. 402"
                    aria-invalid={Boolean(submitFieldErrors.flatNumber)}
                    className={fieldClass(Boolean(submitFieldErrors.flatNumber))}
                  />
                  <FieldError message={submitFieldErrors.flatNumber} />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Issue Summary
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSubject(val);
                    if (submitAttempted || submitFieldErrors.subject) {
                      validateComplaintForm({
                        residentName,
                        residentEmail,
                        wing,
                        flatNumber,
                        subject: val,
                        description,
                      });
                    }
                  }}
                  placeholder="e.g. Bathroom pipe leaking since morning"
                  aria-invalid={Boolean(submitFieldErrors.subject)}
                  className={fieldClass(Boolean(submitFieldErrors.subject))}
                />
                <FieldError message={submitFieldErrors.subject} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Describe the Problem or Question
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDescription(val);
                    if (submitAttempted || submitFieldErrors.description) {
                      validateComplaintForm({
                        residentName,
                        residentEmail,
                        wing,
                        flatNumber,
                        subject,
                        description: val,
                      });
                    }
                  }}
                  placeholder="Share details so the right technician or society rule answer reaches you quickly..."
                  aria-invalid={Boolean(submitFieldErrors.description)}
                  className={fieldClass(Boolean(submitFieldErrors.description))}
                />
                <FieldError message={submitFieldErrors.description} />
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
              noValidate
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="grid items-start gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Complaint ID <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={trackId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTrackId(val);
                      if (trackAttempted || trackFieldErrors.ticketNumber) {
                        validateTrackForm(val, trackEmail);
                      }
                    }}
                    placeholder="e.g. 2"
                    aria-invalid={Boolean(trackFieldErrors.ticketNumber)}
                    className={fieldClass(Boolean(trackFieldErrors.ticketNumber))}
                  />
                  <FieldError message={trackFieldErrors.ticketNumber} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Registered Email
                  </label>
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <input
                        type="email"
                        value={trackEmail}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTrackEmail(val);
                          if (trackAttempted || trackFieldErrors.email) {
                            validateTrackForm(trackId, val);
                          }
                        }}
                        placeholder="rohit.b402@example.com"
                        aria-invalid={Boolean(trackFieldErrors.email)}
                        className={fieldClass(Boolean(trackFieldErrors.email))}
                      />
                      <FieldError message={trackFieldErrors.email} />
                    </div>
                    <button
                      type="submit"
                      disabled={tracking}
                      className="shrink-0 rounded-lg bg-[#0F1F1C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60"
                    >
                      {tracking ? "Checking..." : "Track"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Leave Complaint ID blank and enter your Registered Email to view all complaints submitted with that email.
                </span>
                {trackId.trim().length > 0 && (trackEmail || trackedEmail) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackId("");
                      fetchTracked("", trackEmail || trackedEmail);
                    }}
                    className="font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Show all complaints for this email
                  </button>
                )}
              </div>

              {trackError && (
                <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {trackError}
                </div>
              )}
            </form>

            {trackedTickets.length > 1 && (
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0F1F1C]">
                    All Complaints for {trackedEmail} ({trackedTickets.length})
                  </h3>
                  <span className="text-xs text-slate-500">Click any complaint to open details</span>
                </div>
                <div className="space-y-2">
                  {trackedTickets.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        navigate(
                          `/report/track/${item.ticketNumber}?email=${encodeURIComponent(trackedEmail)}`,
                        )
                      }
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-emerald-400 hover:bg-emerald-50/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-500">
                            #{item.ticketNumber}
                          </span>
                          <FlatBadge wing={item.wing} flatNumber={item.flatNumber} />
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {item.subject}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {new Date(item.createdAt).toLocaleDateString()} · {item.replies.length}{" "}
                          {item.replies.length === 1 ? "update" : "updates"}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <PriorityBadge priority={item.priority} />
                        <StatusBadge status={item.status} />
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {trackedTickets.length === 1 && trackedTicket && (
              <TrackedComplaintCard
                ticket={trackedTicket}
                residentEmail={trackedEmail || trackEmail}
                onUpdated={(updated) => {
                  setTrackedTicket(updated);
                  setTrackedTickets([updated]);
                }}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
