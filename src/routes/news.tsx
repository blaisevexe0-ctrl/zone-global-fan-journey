import { createFileRoute } from "@tanstack/react-router";
import { NewsList } from "./announcements";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/news")({
  head: () => meta("News", "The latest ZONÉ news."),
  component: () => <NewsList title="News" subtitle="The latest from ZONÉ and CM ENTERTAINMENT." />,
});
