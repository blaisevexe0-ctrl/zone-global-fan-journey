import { simulatedLikeLabel } from "@/lib/simulated-likes";

/**
 * Simulated like baseline for official announcements.
 * Rendered as its own labelled element so it never mixes with the real fan
 * like count, which stays on the heart button and in the `likes` table.
 */
export function SimulatedLikes({ count, className = "" }: { count: number; className?: string }) {
  if (!Number.isFinite(count) || count <= 0) return null;
  return (
    <span
      aria-label={`${simulatedLikeLabel(count)} — not real fan likes`}
      title="Simulated activity — separate from real fan likes"
      className={`rounded-full border border-dashed border-border px-2 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground ${className}`.trim()}
    >
      {simulatedLikeLabel(count)}
    </span>
  );
}
