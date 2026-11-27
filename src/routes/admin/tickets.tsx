import { createFileRoute } from "@tanstack/react-router";
import { TicketsSection } from "@/components/admin/sections/tickets";

export const Route = createFileRoute("/admin/tickets")({ component: TicketsSection });
