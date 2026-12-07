import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { getSessionUser, type AuthUser } from "./lib/api";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { PublicReportPage } from "./pages/PublicReportPage";
import { PublicTicketDetailPage } from "./pages/PublicTicketDetailPage";
import { TicketDetailPage } from "./pages/TicketDetailPage";
import { TicketsPage } from "./pages/TicketsPage";
import { UsersPage } from "./pages/UsersPage";

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    getSessionUser()
      .then(setUser)
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading SocietyCare...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Resident Portal (No login needed) */}
        <Route path="/report" element={<PublicReportPage />} />
        <Route
          path="/report/track/:ticketNumber"
          element={<PublicTicketDetailPage />}
        />

        {/* Staff / Admin Login */}
        <Route
          path="/login"
          element={
            user ? <Navigate to="/" replace /> : <LoginPage onLogin={setUser} />
          }
        />

        {/* Authenticated Staff / Admin Routes */}
        <Route
          path="/"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <HomePage />
              </Layout>
            ) : (
              <Navigate to="/report" replace />
            )
          }
        />

        <Route
          path="/tickets"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <TicketsPage user={user} />
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/tickets/:id"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)}>
                <TicketDetailPage user={user} />
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/users"
          element={
            user ? (
              user.role === "admin" ? (
                <Layout user={user} onLogout={() => setUser(null)}>
                  <UsersPage />
                </Layout>
              ) : (
                <Navigate to="/" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to={user ? "/" : "/report"} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
