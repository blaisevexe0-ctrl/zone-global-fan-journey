import { createFileRoute } from "@tanstack/react-router";
import { VenuesSection } from "@/components/admin/sections/venues";

export const Route = createFileRoute("/admin/venues")({ component: VenuesSection });
