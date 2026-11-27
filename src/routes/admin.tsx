import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/shell";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin Control Room", "ZONÉ — CM Entertainment admin control room"),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}
