import { createFileRoute } from "@tanstack/react-router";
import { DigitalSection } from "@/components/admin/sections/digital";

export const Route = createFileRoute("/admin/digital")({ component: DigitalSection });
