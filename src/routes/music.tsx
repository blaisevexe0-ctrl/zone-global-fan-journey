import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/music")({
  head: () => meta("Music", "Every official ZONÉ release: albums, mini albums, singles and special releases."),
  component: () => <ReleaseList title="Music" subtitle="Every official ZONÉ release: albums, mini albums, singles and special releases."  />,
});
