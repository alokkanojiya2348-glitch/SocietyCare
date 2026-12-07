import { useEffect } from "react";
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  QrCode,
  Users,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { formatDepartmentLabel } from "@societycare/core";
import { apiFetch, signOut, type AnalyticsResponse, type AuthUser } from "../lib/api";

const BASE_TITLE = "SocietyCare — Society Complaint & Maintenance Portal";

interface LayoutProps {
  user: AuthUser;
  onLogout: () => void;
  children: React.ReactNode;
}

export function Layout({ user, onLogout, children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;

    const refreshTabCount = () => {
      apiFetch<AnalyticsResponse>("/api/analytics")
        .then((res) => {
          if (!active) return;
          const pending = res.summary.pending;
          document.title = pending > 0 ? `(${pending}) ${BASE_TITLE}` : BASE_TITLE;
        })
        .catch(() => {});
    };

    refreshTabCount();
    const timer = window.setInterval(refreshTabCount, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.title = BASE_TITLE;
    };
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut().catch(() => {});
    onLogout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? "bg-emerald-600 text-white shadow-xs lg:bg-emerald-500/20 lg:text-emerald-300 lg:ring-1 lg:ring-emerald-400/30"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:text-slate-300 lg:hover:bg-white/5 lg:hover:text-white"
    }`;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="min-h-screen bg-[#F6F7F5] lg:flex">
      {/* Sidebar */}
      <aside className="border-b border-slate-200 bg-white lg:flex lg:w-68 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0 lg:border-slate-800/40 lg:bg-[#0F1F1C] lg:text-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-5 lg:border-b lg:border-white/10">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-slate-900 lg:text-white">
                SocietyCare
              </div>
              <div className="text-xs text-slate-500 lg:text-emerald-300/80">
                {user.role === "admin" ? "Secretary Console" : "Staff Workspace"}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 py-2 lg:flex-1 lg:flex-col lg:gap-1.5 lg:px-4 lg:py-5">
          <NavLink to="/" end className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </NavLink>
          <NavLink to="/tickets" className={navLinkClass}>
            <ClipboardList className="h-4 w-4" />
            Complaints
          </NavLink>
          {user.role === "admin" && (
            <NavLink to="/users" className={navLinkClass}>
              <Users className="h-4 w-4" />
              Maintenance Staff
            </NavLink>
          )}
          <div className="shrink-0 lg:mt-4 lg:border-t lg:border-white/10 lg:pt-4">
            <Link
              to="/report"
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50 lg:text-emerald-300 lg:hover:bg-white/5"
            >
              <QrCode className="h-4 w-4" />
              Resident Portal
            </Link>
          </div>
        </nav>

        <div className="hidden border-t border-white/10 p-4 lg:block">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
              {initials || "SC"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">
                {user.name}
              </div>
              <div className="truncate text-xs text-slate-400">{user.email}</div>
              <div className="mt-1.5 inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                {user.role === "admin"
                  ? "Society Admin"
                  : `Dept: ${formatDepartmentLabel(user.department)}`}
              </div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-4 py-6 sm:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
