import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin", "CM ENTERTAINMENT administrator dashboard."),
  component: AdminDashboard,
});
