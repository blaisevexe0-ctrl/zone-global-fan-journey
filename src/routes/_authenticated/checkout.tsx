import { createFileRoute } from '@tanstack/react-router';
import { Checkout } from '@/components/shop/Checkout';
import { shopQuery } from '@/lib/shop';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/_authenticated/checkout')({
  head: () => meta('Shop Checkout', 'Review your ZONÉ merchandise order and shipping details.'),
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(shopQuery); },
  component: Checkout,
});