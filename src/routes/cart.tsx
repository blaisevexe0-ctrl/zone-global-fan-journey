import { createFileRoute } from "@tanstack/react-router";
import { Cart } from '@/components/shop/Cart';
import { shopQuery } from '@/lib/shop';
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/cart")({
  head: () => meta("Cart", "Cart — ZONÉ Official"),
  
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(shopQuery); },
  component: Cart,
});
