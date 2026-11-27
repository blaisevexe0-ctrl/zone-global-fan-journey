import { createFileRoute } from "@tanstack/react-router";
import { CustomersSection } from "@/components/admin/sections/customers";

export const Route = createFileRoute("/admin/customers")({ component: CustomersSection });
