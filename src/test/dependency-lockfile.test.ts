/**
 * Regression test for the install blocker: `npm ci` failed with
 *
 *   EUSAGE  `npm ci` can only install packages when your package.json and
 *           package-lock.json are in sync ...
 *           Invalid: lock file's rolldown@1.1.8 does not satisfy rolldown@1.2.1
 *
 * package.json declared `overrides` that the lockfile (converted from bun.lock)
 * did not honour, so no `node_modules` could be created and dev/build/test were
 * all blocked. These tests fail as soon as the lockfile drifts from
 * package.json again, which is exactly what `npm ci` rejects.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/** Walk up from the working directory until the project manifests are found. */
const findRepoRoot = (): string => {
  let current = resolve(process.cwd());
  while (!existsSync(join(current, "package-lock.json"))) {
    const parent = dirname(current);
    if (parent === current) throw new Error("Could not locate package-lock.json from the test working directory");
    current = parent;
  }
  return current;
};

const repoRoot = findRepoRoot();

type Version = [number, number, number];

const parseVersion = (value: string): Version => {
  const [core] = value.trim().replace(/^[^\d]*/, "").split("-");
  const [major, minor, patch] = core.split(".").map((part) => Number.parseInt(part, 10) || 0);
  return [major ?? 0, minor ?? 0, patch ?? 0];
};

const compare = (a: Version, b: Version): number =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const matchesComparator = (version: Version, token: string): boolean => {
  if (token === "*" || token === "" || token === "latest") return true;

  const operator = token.match(/^(\^|~|>=|<=|>|<|=)?/)?.[1] ?? "";
  const target = parseVersion(token.slice(operator.length));

  switch (operator) {
    case "^":
      // Compatible within the left-most non-zero segment.
      return compare(version, target) >= 0 && version[0] === target[0];
    case "~":
      return compare(version, target) >= 0 && version[0] === target[0] && version[1] === target[1];
    case ">=":
      return compare(version, target) >= 0;
    case ">":
      return compare(version, target) > 0;
    case "<=":
      return compare(version, target) <= 0;
    case "<":
      return compare(version, target) < 0;
    default:
      return compare(version, target) === 0;
  }
};

const satisfies = (version: string, range: string): boolean =>
  range
    .split("||")
    .map((alternative) => alternative.trim())
    .some((alternative) =>
      alternative
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => matchesComparator(parseVersion(version), token)),
    );

const packageJson = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  overrides?: Record<string, string>;
};

const lockfile = JSON.parse(readFileSync(join(repoRoot, "package-lock.json"), "utf8")) as {
  lockfileVersion?: number;
  packages?: Record<string, { version?: string }>;
};

const lockedPackages = lockfile.packages ?? {};

/** Every lockfile entry that installs `name` at any depth (root or nested). */
const lockedEntriesFor = (name: string): { path: string; version: string }[] =>
  Object.entries(lockedPackages)
    // The "" key is the project itself, which carries no version of its own.
    .filter(([path]) => path !== "" && path.endsWith(`node_modules/${name}`))
    .map(([path, entry]) => ({ path, version: entry.version ?? "" }));

describe("package.json and package-lock.json stay installable with npm ci", () => {
  it("uses a supported lockfile format", () => {
    expect(lockfile.lockfileVersion).toBeGreaterThanOrEqual(3);
    expect(Object.keys(lockedPackages).length).toBeGreaterThan(1);
  });

  it("honours every package.json override in the lockfile", () => {
    const overrides = packageJson.overrides ?? {};
    expect(Object.keys(overrides).length).toBeGreaterThan(0);

    const violations: string[] = [];

    for (const [name, range] of Object.entries(overrides)) {
      const entries = lockedEntriesFor(name);
      // npm only validates an override for packages that are actually installed;
      // an override for an unused package is harmless and npm ci accepts it.
      for (const entry of entries) {
        if (!satisfies(entry.version, range)) {
          violations.push(
            `${name}: lockfile pins ${entry.version} at "${entry.path}", which does not satisfy override "${range}"`,
          );
        }
      }
    }

    // This is the exact condition npm ci reports as EUSAGE.
    expect(violations).toEqual([]);
  });

  it("resolves every declared dependency at a satisfying locked version", () => {
    const declared = {
      ...(packageJson.dependencies ?? {}),
      ...(packageJson.devDependencies ?? {}),
    };

    const violations: string[] = [];

    for (const [name, range] of Object.entries(declared)) {
      const entry = lockedPackages[`node_modules/${name}`];
      if (!entry?.version) {
        violations.push(`${name}: missing from package-lock.json (declared "${range}")`);
        continue;
      }
      if (!satisfies(entry.version, range)) {
        violations.push(`${name}: locked ${entry.version} does not satisfy "${range}"`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps every @rolldown/binding-* aligned with the locked rolldown version", () => {
    const rolldown = lockedPackages["node_modules/rolldown"]?.version;
    expect(rolldown).toBeTruthy();

    const bindings = Object.entries(lockedPackages)
      .filter(([path]) => /node_modules\/@rolldown\/binding-[^/]+$/.test(path))
      .map(([path, entry]) => ({ path, version: entry.version ?? "" }));

    expect(bindings.length).toBeGreaterThan(0);

    // A native binding built for a different rolldown release cannot be loaded,
    // so a half-updated lockfile breaks `vite build` even when npm ci passes.
    const mismatched = bindings
      .filter((binding) => binding.version !== rolldown)
      .map((binding) => `${binding.path}@${binding.version} != rolldown@${rolldown}`);

    expect(mismatched).toEqual([]);
  });
});
