import { createFileRoute } from "@tanstack/react-router";
import { ReleaseList } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/mini-albums")({
  head: () => meta("Mini Albums", "Mini albums and EPs."),
  component: () => <ReleaseList title="Mini Albums" subtitle="Mini albums and EPs." types={["Mini Album"]} />,
});
