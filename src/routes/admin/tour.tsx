import { createFileRoute } from "@tanstack/react-router";
import { TourSection } from "@/components/admin/sections/tour";

export const Route = createFileRoute("/admin/tour")({ component: TourSection });
