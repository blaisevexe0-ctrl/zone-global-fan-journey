import { createFileRoute } from "@tanstack/react-router";
import { Product } from '@/components/shop/Shop';
import { shopQuery, reviewsQuery } from '@/lib/shop';
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/shop/$id")({
  head: () => meta("Product", "Product — ZONÉ Official"),
  
  loader: async ({ context, params }) => { await Promise.all([context.queryClient.ensureQueryData(shopQuery), context.queryClient.ensureQueryData(reviewsQuery(params.id))]); },
  component: ProductRoute,
});

function ProductRoute() { const { id } = Route.useParams(); return <Product id={id} />; }
