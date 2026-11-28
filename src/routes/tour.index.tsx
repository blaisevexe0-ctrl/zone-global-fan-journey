import { createFileRoute, redirect } from "@tanstack/react-router";

import { meta } from "@/lib/seo";

/**
 * `/tour` is the address fans type for the tour section, but the tour page lives
 * at `/world-tour`. Redirect instead of returning a 404 so bookmarked or
 * hand-typed links always land on the live schedule.
 */
export const Route = createFileRoute("/tour/")({
  head: () => meta("World Tour", "World Tour — ZONÉ Official"),
  beforeLoad: () => {
    throw redirect({ to: "/world-tour", replace: true });
  },
});
