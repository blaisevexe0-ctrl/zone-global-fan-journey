import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementsSection } from "@/components/admin/sections/announcements";

export const Route = createFileRoute("/admin/announcements")({ component: AnnouncementsSection });
