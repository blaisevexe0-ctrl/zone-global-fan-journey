import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/singles")({
  head: () => meta("Singles", "Singles, digital singles and solo releases."),
  component: () => <ReleaseList title="Singles" subtitle="Singles, digital singles and solo releases." types={["Single", "Digital Single", "Solo"]} />,
});
