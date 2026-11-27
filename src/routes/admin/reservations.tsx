import { createFileRoute } from "@tanstack/react-router";
import { ReservationsSection } from "@/components/admin/sections/reservations";

export const Route = createFileRoute("/admin/reservations")({ component: ReservationsSection });
