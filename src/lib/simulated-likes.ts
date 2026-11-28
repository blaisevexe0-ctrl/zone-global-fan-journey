/* ------------------------------------------------------------------ *
 * Simulated (NPC) like baseline for official announcements.
 * A new official announcement gets a stable, clearly labelled simulated
 * like count between 100 and 300. It is stored on the feed entry and is
 * never written to the `likes` table, so real fan likes stay a separate,
 * fully functional count.
 * ------------------------------------------------------------------ */

export const SIMULATED_LIKE_MIN = 100;
export const SIMULATED_LIKE_MAX = 300;

function hashSeed(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

/**
 * Deterministic 100–300 baseline for a published item, so the same
 * announcement always shows the same simulated count instead of drifting
 * on every feed reload.
 */
export function simulatedLikeBaseline(seed: string): number {
  const span = SIMULATED_LIKE_MAX - SIMULATED_LIKE_MIN + 1;
  return SIMULATED_LIKE_MIN + (hashSeed(seed) % span);
}

/**
 * Official entries published before this feature stored no baseline.
 * They resolve to 0 and therefore render exactly as before.
 */
export function simulatedLikesForEntry(
  entry: { simulatedLikes?: number | null } | null | undefined,
): number {
  const raw = entry?.simulatedLikes;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(SIMULATED_LIKE_MAX, Math.max(SIMULATED_LIKE_MIN, Math.round(raw)));
}

export function simulatedLikeLabel(count: number): string {
  return `${count} simulated likes`;
}
