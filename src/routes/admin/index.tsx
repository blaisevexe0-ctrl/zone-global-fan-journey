import { createFileRoute } from "@tanstack/react-router";
import { DashboardSection } from "@/components/admin/sections/dashboard";

export const Route = createFileRoute("/admin/")({ component: DashboardSection });
