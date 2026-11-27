import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/music-videos")({
  head: () => meta("Music Videos", "Official music videos."),
  component: () => <ReleaseList title="Music Videos" subtitle="Official music videos." videosOnly />,
});
