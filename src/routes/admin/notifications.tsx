import { createFileRoute } from "@tanstack/react-router";
import { NotificationsSection } from "@/components/admin/sections/notifications";

export const Route = createFileRoute("/admin/notifications")({ component: NotificationsSection });
