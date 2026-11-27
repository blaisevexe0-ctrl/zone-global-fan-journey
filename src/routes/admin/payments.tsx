import { createFileRoute } from "@tanstack/react-router";
import { PaymentsSection } from "@/components/admin/sections/payments";

export const Route = createFileRoute("/admin/payments")({ component: PaymentsSection });
