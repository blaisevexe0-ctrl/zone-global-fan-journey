import { createFileRoute } from "@tanstack/react-router";
import { ContentSection } from "@/components/admin/sections/content";

export const Route = createFileRoute("/admin/content")({ component: ContentSection });
