import { useEffect, useState } from "react";
import { Plus, Shield, Trash2, UserCog } from "lucide-react";
import {
  createStaffSchema,
  formatDepartmentLabel,
  formatRoleLabel,
  STAFF_DEPARTMENTS,
  USER_ROLES,
} from "@societycare/core";
import { apiFetch, type StaffMember } from "../lib/api";
import { FieldError, fieldClass, validateWithSchema, type FieldErrors } from "../lib/validation";

export function UsersPage() {
  const [users, setUsers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // New staff form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "agent">("agent");
  const [department, setDepartment] = useState<string>("plumbing");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ users: StaffMember[] }>("/api/users");
      setUsers(data.users);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const validateStaff = (next = { name, email, password, role, department }) => {
    const res = validateWithSchema(createStaffSchema, {
      name: next.name,
      email: next.email,
      password: next.password,
      role: next.role,
      department: next.role === "admin" ? null : next.department,
    });
    setFieldErrors(res.errors);
    return res;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitted(true);
    const res = validateStaff();
    if (!res.success) return;

    setSaving(true);
    try {
      await apiFetch("/api/users", {
        method: "POST",
        body: JSON.stringify(res.data),
      });
      setName("");
      setEmail("");
      setPassword("");
      setFieldErrors({});
      setSubmitted(false);
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDepartmentChange = async (userId: string, newDept: string) => {
    try {
      await apiFetch(`/api/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ department: newDept || null }),
      });
      await loadUsers();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const handleDelete = async (userId: string, userName: string, userRole?: string) => {
    if (userRole === "admin") {
      alert("Admin accounts cannot be removed.");
      return;
    }
    if (!confirm(`Remove ${userName} from SocietyCare staff?`)) return;
    try {
      await apiFetch(`/api/users/${userId}`, { method: "DELETE" });
      await loadUsers();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Maintenance Staff & Departments
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage society technicians. AI automatically assigns incoming complaints to matching departments.
        </p>
      </div>

      {/* Add Staff Card */}
      <form
        onSubmit={handleCreate}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
          <UserCog className="h-4 w-4 text-emerald-600" />
          Add New Technician or Secretary
        </div>

        <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                if (submitted || fieldErrors.name) {
                  validateStaff({ name: val, email, password, role, department });
                }
              }}
              placeholder="Full Name (e.g. Raju Plumber)"
              aria-invalid={Boolean(fieldErrors.name)}
              className={fieldClass(Boolean(fieldErrors.name))}
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                const val = e.target.value;
                setEmail(val);
                if (submitted || fieldErrors.email) {
                  validateStaff({ name, email: val, password, role, department });
                }
              }}
              placeholder="Email address"
              aria-invalid={Boolean(fieldErrors.email)}
              className={fieldClass(Boolean(fieldErrors.email))}
            />
            <FieldError message={fieldErrors.email} />
          </div>
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                const val = e.target.value;
                setPassword(val);
                if (submitted || fieldErrors.password) {
                  validateStaff({ name, email, password: val, role, department });
                }
              }}
              placeholder="Password (min 6 chars)"
              aria-invalid={Boolean(fieldErrors.password)}
              className={fieldClass(Boolean(fieldErrors.password))}
            />
            <FieldError message={fieldErrors.password} />
          </div>
          <div>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "admin" | "agent")}
              className={fieldClass(false)}
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === "admin" ? "Secretary (Admin)" : "Staff (Technician)"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={department}
              disabled={role === "admin"}
              onChange={(e) => setDepartment(e.target.value)}
              className={fieldClass(false, "bg-white disabled:opacity-50")}
            >
              {STAFF_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  Dept: {formatDepartmentLabel(d)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {saving ? "Adding..." : "Add Staff Member"}
        </button>
      </form>

      {/* Staff List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading staff...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Open Tickets</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-emerald-50/35">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            u.role === "admin"
                              ? "bg-[#0F1F1C] text-emerald-300"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {u.name
                            .split(" ")
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((p) => p[0]?.toUpperCase() || "")
                            .join("")}
                        </span>
                        <span>{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === "admin"
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {formatRoleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {u.role === "admin" ? (
                        <span className="text-xs text-slate-400">All Departments</span>
                      ) : (
                        <select
                          value={u.department || ""}
                          onChange={(e) =>
                            handleDepartmentChange(u.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        >
                          <option value="">None</option>
                          {STAFF_DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {formatDepartmentLabel(d)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      {u._count?.assignedTickets ?? 0}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {u.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                          <Shield className="h-3.5 w-3.5 text-slate-400" />
                          Protected
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDelete(u.id, u.name, u.role)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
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
