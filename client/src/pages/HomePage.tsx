import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock,
  Printer,
  QrCode,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORY_META } from "@societycare/core";
import { apiFetch, type AnalyticsResponse } from "../lib/api";
import { FlatBadge } from "../lib/badges";

export function HomePage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    apiFetch<AnalyticsResponse>("/api/analytics")
      .then(setData)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Loading society dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Could not load analytics"}
      </div>
    );
  }

  const maxCategoryCount = Math.max(1, ...data.byCategory.map((c) => c.count));
  const maxWingCount = Math.max(1, ...data.byWing.map((w) => w.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {data.societyName} Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live maintenance workload, wing-wise distribution, and AI auto-resolutions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <QrCode className="h-4 w-4 text-emerald-600" />
            Society QR Poster
          </button>
          <Link
            to="/tickets"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            View Complaints Queue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Emergency Alerts Banner */}
      {data.emergencyTickets.length > 0 && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1">
              <h2 className="text-sm font-bold text-red-900">
                Active Emergency Alerts ({data.emergencyTickets.length})
              </h2>
              <div className="mt-2 space-y-2">
                {data.emergencyTickets.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-red-200"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-red-700">
                        #{t.ticketNumber}
                      </span>
                      <FlatBadge wing={t.wing} flatNumber={t.flatNumber} />
                      <span className="text-sm font-semibold text-slate-900">
                        {t.subject}
                      </span>
                    </div>
                    <Link
                      to={`/tickets/${t.id}`}
                      className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Open Incident
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 border-t-3 border-t-slate-800 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Total Complaints
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <ClipboardList className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold tabular-nums text-[#0F1F1C]">
            {data.summary.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">All logged issues</div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 border-t-3 border-t-amber-500 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Pending Action
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold tabular-nums text-amber-700">
            {data.summary.pending}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.summary.open} open · {data.summary.inProgress} in progress
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 border-t-3 border-t-emerald-600 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            Resolved
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold tabular-nums text-emerald-700">
            {data.summary.resolved}
          </div>
          <div className="mt-1 text-xs text-slate-500">Completed complaints</div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 border-t-3 border-t-indigo-600 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            AI Auto-Resolved
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Bot className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold tabular-nums text-indigo-700">
            {data.summary.aiAutoResolved}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Answered via Knowledge Base
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">
            Complaints by Category
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Department distribution across society services
          </p>
          <div className="mt-5 space-y-3.5">
            {data.byCategory.map((item) => {
              const pct = Math.round((item.count / maxCategoryCount) * 100);
              return (
                <div key={item.category}>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700">
                      {CATEGORY_META[item.category].label}
                    </span>
                    <span className="font-bold text-slate-900">{item.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wing-wise Load */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">
            Wing-wise Maintenance Load
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Total complaints vs currently pending per building wing
          </p>

          {data.byWing.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No wing data logged yet.</p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {data.byWing.map((w) => {
                const totalPct = Math.round((w.total / maxWingCount) * 100);
                const pendingPct = Math.round((w.pending / maxWingCount) * 100);
                return (
                  <div key={w.wing}>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium">
                      <span className="font-semibold text-slate-800">
                        Wing {w.wing}
                      </span>
                      <span className="text-slate-600">
                        {w.pending} pending / {w.total} total
                      </span>
                    </div>
                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-slate-300"
                        style={{ width: `${totalPct}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-amber-500"
                        style={{ width: `${pendingPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* QR Poster Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Resident Portal QR Code
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Residents can scan this QR code with their mobile phone camera to submit & track complaints.
              </p>

              <div className="my-5 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4">
                <img
                  src="/qr-code.png"
                  alt="SocietyCare Resident Portal QR Code"
                  className="mx-auto h-48 w-48 rounded-lg shadow-xs"
                />
                <p className="mt-3 font-mono text-xs font-semibold text-emerald-800">
                  societycare-0abo.onrender.com/report
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Printer className="h-4 w-4" />
                  Print QR Poster
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
