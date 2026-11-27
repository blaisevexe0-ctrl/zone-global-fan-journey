import { createFileRoute } from "@tanstack/react-router";
import { ReleasesSection } from "@/components/admin/sections/releases";

export const Route = createFileRoute("/admin/releases")({ component: ReleasesSection });
