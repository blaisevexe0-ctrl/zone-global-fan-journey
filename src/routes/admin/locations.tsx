import { createFileRoute } from "@tanstack/react-router";
import { LocationsSection } from "@/components/admin/sections/locations";

export const Route = createFileRoute("/admin/locations")({ component: LocationsSection });
