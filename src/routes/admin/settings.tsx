import { createFileRoute } from "@tanstack/react-router";
import { SettingsSection } from "@/components/admin/sections/settings";

export const Route = createFileRoute("/admin/settings")({ component: SettingsSection });
