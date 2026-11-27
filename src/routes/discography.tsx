import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/discography")({
  head: () => meta("Discography", "The complete ZONÉ discography."),
  component: () => <ReleaseList title="Discography" subtitle="The complete ZONÉ discography."  />,
});
