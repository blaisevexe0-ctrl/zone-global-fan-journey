import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/albums")({
  head: () => meta("Albums", "Full-length studio albums."),
  component: () => <ReleaseList title="Albums" subtitle="Full-length studio albums." types={["Album"]} />,
});
