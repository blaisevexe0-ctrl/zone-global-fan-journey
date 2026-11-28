import { createFileRoute } from "@tanstack/react-router";
import { CommunitySection } from "@/components/admin/sections/community";

export const Route = createFileRoute("/admin/community")({ component: CommunitySection });
