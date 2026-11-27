import { createFileRoute } from "@tanstack/react-router";
import { MerchSection } from "@/components/admin/sections/merch";

export const Route = createFileRoute("/admin/merch")({ component: MerchSection });
