import { createFileRoute } from "@tanstack/react-router";
import { LogsSection } from "@/components/admin/sections/logs";

export const Route = createFileRoute("/admin/logs")({ component: LogsSection });
