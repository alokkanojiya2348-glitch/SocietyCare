import { useState } from "react";
import { Building2, LogIn, QrCode } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { loginSchema } from "@societycare/core";
import { signInEmail, type AuthUser } from "../lib/api";
import { FieldError, fieldClass, validateWithSchema, type FieldErrors } from "../lib/validation";

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
}

const DEMO_ACCOUNTS = [
  { label: "Secretary (Admin)", email: "admin@societycare.local" },
  { label: "Plumber", email: "plumber@societycare.local" },
  { label: "Electrician", email: "electrician@societycare.local" },
  { label: "Handyman (General)", email: "maintenance@societycare.local" },
];

export function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const validateFields = (nextEmail: string, nextPassword: string) => {
    const res = validateWithSchema(loginSchema, {
      email: nextEmail,
      password: nextPassword,
    });
    setFieldErrors(res.errors);
    return res;
  };

  const doLogin = async (loginEmail: string, loginPass: string) => {
    setError("");
    setFieldErrors({});
    setLoading(true);
    try {
      const user = await signInEmail(loginEmail, loginPass);
      onLogin(user);
      navigate("/");
    } catch (err) {
      setError((err as Error).message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    const res = validateFields(email, password);
    if (!res.success) return;
    await doLogin(res.data.email, res.data.password);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            SocietyCare Staff Login
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            For Society Secretary, Chairman & Maintenance Technicians
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Staff Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmail(val);
                  if (submitted || fieldErrors.email) {
                    validateFields(val, password);
                  }
                }}
                onBlur={() => {
                  if (submitted || email.trim().length > 0) {
                    const res = validateWithSchema(loginSchema, { email, password });
                    setFieldErrors((prev) => ({ ...prev, email: res.errors.email || "" }));
                  }
                }}
                placeholder="admin@societycare.local"
                aria-invalid={Boolean(fieldErrors.email)}
                className={fieldClass(Boolean(fieldErrors.email))}
              />
              <FieldError message={fieldErrors.email} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  const val = e.target.value;
                  setPassword(val);
                  if (submitted || fieldErrors.password) {
                    validateFields(email, val);
                  }
                }}
                onBlur={() => {
                  if (submitted) {
                    const res = validateWithSchema(loginSchema, { email, password });
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: res.errors.password || "",
                    }));
                  }
                }}
                placeholder="Enter your password"
                aria-invalid={Boolean(fieldErrors.password)}
                className={fieldClass(Boolean(fieldErrors.password))}
              />
              <FieldError message={fieldErrors.password} />
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Demo One-Click Logins */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2.5 text-xs font-semibold text-slate-500">
              Quick Demo Login (password: password123):
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("password123");
                    doLogin(acc.email, "password123");
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <QrCode className="h-4 w-4" />
            Are you a Resident? Submit or track a complaint here
          </Link>
        </div>
      </div>
    </div>
  );
}
