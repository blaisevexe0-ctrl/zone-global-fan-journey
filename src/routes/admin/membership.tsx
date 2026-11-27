import { createFileRoute } from "@tanstack/react-router";
import { MembershipSection } from "@/components/admin/sections/membership";

export const Route = createFileRoute("/admin/membership")({ component: MembershipSection });
