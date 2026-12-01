export type FieldErrors = Record<string, string>;

export interface SchemaLike<T> {
  safeParse: (
    data: unknown,
  ) =>
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: Array<{ path: (string | number)[]; message: string }>;
        };
      };
}

/**
 * Validates form values against a Zod schema from @societycare/core
 * and maps the first error message per field name.
 */
export function validateWithSchema<T>(
  schema: SchemaLike<T>,
  values: unknown,
): { success: true; data: T; errors: FieldErrors } | { success: false; errors: FieldErrors } {
  const result = schema.safeParse(values);
  if (result.success) {
    return { success: true, data: result.data, errors: {} };
  }

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { success: false, errors };
}

/**
 * Returns input border and focus ring classes matching inline field validation states.
 */
export function fieldClass(hasError: boolean, extra = "bg-white"): string {
  const stateClasses = hasError
    ? "border-red-500 ring-2 ring-red-100 focus:border-red-500 focus:ring-red-100"
    : "border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

  return `w-full rounded-lg border px-3 py-2 text-sm transition-shadow focus:outline-none ${stateClasses} ${extra}`.trim();
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}
