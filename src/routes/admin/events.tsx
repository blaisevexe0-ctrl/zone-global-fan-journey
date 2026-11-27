import { createFileRoute } from "@tanstack/react-router";
import { EventsSection } from "@/components/admin/sections/events";

export const Route = createFileRoute("/admin/events")({ component: EventsSection });
