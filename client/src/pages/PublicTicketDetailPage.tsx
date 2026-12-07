import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Building2, RefreshCw, ShieldCheck } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  TrackedComplaintCard,
  type TrackedTicket,
} from "../components/TrackedComplaintCard";
import { apiFetch } from "../lib/api";

export function PublicTicketDetailPage() {
  const { ticketNumber } = useParams<{ ticketNumber: string }>();
  const [searchParams] = useSearchParams();
  const email = (searchParams.get("email") || "").trim();

  const [societyName, setSocietyName] = useState("Greenwood Residency CHS");
  const [ticket, setTicket] = useState<TrackedTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ societyName: string }>("/api/public/complaints/info")
      .then((d) => setSocietyName(d.societyName))
      .catch(() => {});
  }, []);

  const loadTicket = useCallback(async () => {
    if (!ticketNumber || !email) {
      setError("Complaint ID and registered email are required.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({
        ticketNumber,
        email,
      });
      const data = await apiFetch<{ ticket: TrackedTicket }>(
        `/api/public/complaints/track?${qs.toString()}`,
      );
      setTicket(data.ticket);
    } catch (err) {
      setError((err as Error).message || "Could not load complaint details.");
    } finally {
      setLoading(false);
    }
  }, [ticketNumber, email]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const backHref = email
    ? `/report?tab=track&email=${encodeURIComponent(email)}`
    : "/report?tab=track";

  return (
    <div className="min-h-screen bg-[#F6F7F5]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link to="/report" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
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
          </Link>

          <Link
            to="/login"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 sm:px-3.5 sm:py-2"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Staff Login</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={backHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Complaints
          </Link>

          <button
            type="button"
            onClick={loadTicket}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Status
          </button>
        </div>

        {loading && !ticket ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading complaint #{ticketNumber}...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            <p className="font-semibold">{error}</p>
            <Link
              to={backHref}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 underline"
            >
              Return to Resident Portal
            </Link>
          </div>
        ) : ticket ? (
          <TrackedComplaintCard
            ticket={ticket}
            residentEmail={email}
            onUpdated={setTicket}
          />
        ) : null}
      </main>
    </div>
  );
}
