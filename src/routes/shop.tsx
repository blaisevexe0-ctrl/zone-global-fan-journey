import { createFileRoute, Outlet, useMatchRoute } from "@tanstack/react-router";
import { Shop } from '@/components/shop/Shop';
import { shopQuery } from '@/lib/shop';
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/shop")({
  head: () => meta("Shop", "Shop — ZONÉ Official"),
  
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(shopQuery); },
  component: ShopRoute,
});

function ShopRoute() {
  const match = useMatchRoute();
  return <>{match({ to: '/shop', fuzzy: false }) && <Shop />}<Outlet /></>;
}
