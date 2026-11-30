export type AdminField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "date" | "datetime-local" | "boolean" | "select" | "json";
  options?: string[];
  required?: boolean;
};

export function adminFormValues(
  fields: AdminField[],
  row: Record<string, unknown> = {},
  defaults: Record<string, unknown> = {},
): Record<string, string> {
  return Object.fromEntries(fields.map((field) => {
    const value = Object.hasOwn(row, field.key) ? row[field.key] : defaults[field.key];
    if (field.type === "json") {
      const fallback = ["showSections", "socials", "payload", "streaming_links"].includes(field.key) ? {} : [];
      return [field.key, JSON.stringify(value ?? fallback, null, 2)];
    }
    if (field.type === "boolean") return [field.key, value === true ? "true" : "false"];
    if (field.type === "datetime-local") {
      if (typeof value !== "string" || !value) return [field.key, ""];
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return [field.key, ""];
      return [field.key, new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)];
    }
    return [field.key, value === null || value === undefined ? "" : String(value)];
  }));
}

export function serializeAdminFields(
  fields: AdminField[],
  values: Record<string, string>,
  options: { omitEmpty?: boolean } = {},
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.key] ?? "";
    if (field.required && !value.trim()) throw new Error(`${field.label} is required.`);
    if (field.type === "json") {
      try {
        result[field.key] = JSON.parse(value || (["showSections", "socials", "payload", "streaming_links"].includes(field.key) ? "{}" : "[]"));
      } catch {
        throw new Error(`${field.label} must contain valid JSON.`);
      }
      continue;
    }
    if (field.type === "boolean") {
      result[field.key] = value === "true";
      continue;
    }
    if (field.type === "number") {
      if (!value.trim() && options.omitEmpty) continue;
      const number = value.trim() ? Number(value) : null;
      if (number !== null && !Number.isFinite(number)) throw new Error(`${field.label} must be a valid number.`);
      result[field.key] = number;
      continue;
    }
    if (field.type === "datetime-local") {
      if (!value.trim()) {
        if (!options.omitEmpty) result[field.key] = null;
        continue;
      }
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) throw new Error(`${field.label} must be a valid date and time.`);
      result[field.key] = date.toISOString();
      continue;
    }
    if (!value.trim() && options.omitEmpty) continue;
    result[field.key] = value.trim() || null;
  }
  return result;
}

/** Merge known homepage fields without dropping other settings added by the site. */
export function mergeHomepagePayload(
  existing: Record<string, unknown>,
  changes: Record<string, unknown>,
): Record<string, unknown> {
  return { ...existing, ...changes };
}
