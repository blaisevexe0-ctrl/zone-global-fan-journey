import { describe, expect, it } from "vitest";
import { adminFormValues, mergeHomepagePayload, serializeAdminFields } from "@/lib/admin-form";

const fields = [
  { key: "title", label: "Title", required: true },
  { key: "status", label: "Status", type: "select" as const },
  { key: "published_at", label: "Publish time", type: "datetime-local" as const },
  { key: "active", label: "Active", type: "boolean" as const },
  { key: "metadata", label: "Metadata", type: "json" as const },
  { key: "sort_order", label: "Order", type: "number" as const },
  { key: "release_date", label: "Release date", type: "date" as const },
];

describe("Admin form serialization", () => {
  it("initializes new records from schema defaults", () => {
    expect(adminFormValues(fields, {}, { status: "Draft", active: false, metadata: { safe: true }, sort_order: 2 })).toMatchObject({
      status: "Draft", active: "false", metadata: '{\n  "safe": true\n}', sort_order: "2",
    });
  });

  it("omits blank optional values on inserts so database defaults remain effective", () => {
    expect(serializeAdminFields(fields, { title: " Update ", status: "", published_at: "", active: "false", metadata: "{}", sort_order: "", release_date: "" }, { omitEmpty: true })).toEqual({
      title: "Update", active: false, metadata: {},
    });
  });

  it("rejects malformed JSON, invalid numbers, and missing required values", () => {
    expect(() => serializeAdminFields(fields, { title: "", metadata: "{}" })).toThrow("Title is required");
    expect(() => serializeAdminFields(fields, { title: "ok", metadata: "{" })).toThrow("Metadata must contain valid JSON");
    expect(() => serializeAdminFields(fields, { title: "ok", metadata: "{}", sort_order: "Infinity" })).toThrow("valid number");
  });

  it("converts date-only input without shifting the calendar date", () => {
    expect(serializeAdminFields(fields, { title: "ok", release_date: "2026-07-14" }).release_date).toBe("2026-07-14");
  });

  it("preserves existing homepage settings outside the edited fields", () => {
    expect(mergeHomepagePayload({ heroTitle: "Old", legacyFlag: true }, { heroTitle: "New" })).toEqual({ heroTitle: "New", legacyFlag: true });
  });
});
