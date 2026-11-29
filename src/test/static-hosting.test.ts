import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Regression guard for production deep links.
 *
 * The site is a client-side router and `dist/` holds only index.html plus
 * hashed assets. The deployed image previously ran `python3 -m http.server`,
 * which answers 404 for /artists, /announcements and every other shared link.
 * These assertions pin the SPA-fallback server in place.
 */
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const DOCKERFILE = read("Dockerfile");
const SERVER = read("serve.py");

describe("production static hosting", () => {
  it("serves the build through the SPA fallback server", () => {
    expect(DOCKERFILE).toMatch(/serve\.py/);
    expect(DOCKERFILE).not.toMatch(/-m\s+http\.server/);
  });

  it("falls back to index.html for client-side routes only", () => {
    expect(SERVER).toMatch(/index\.html/);
    expect(SERVER).toMatch(/isfile/);
    expect(SERVER).toMatch(/splitext\(target\)\[1\]/);
  });

  it("binds every interface on the platform port", () => {
    expect(SERVER).toMatch(/0\.0\.0\.0/);
    expect(SERVER).toMatch(/PORT/);
  });

  it("keeps the final image on Alpine running as non-root", () => {
    expect(DOCKERFILE).toMatch(/FROM python:3-alpine/);
    expect(DOCKERFILE).toMatch(/USER 10001:10001/);
    expect(DOCKERFILE).toMatch(/apk upgrade --no-cache/);
  });
});
