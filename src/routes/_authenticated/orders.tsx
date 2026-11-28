import { createFileRoute } from '@tanstack/react-router';
import { Orders } from '@/components/shop/Orders';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/_authenticated/orders')({
  head: () => meta('Shop Orders', 'Your private ZONÉ merchandise order history and tracking.'),
  component: Orders,
});