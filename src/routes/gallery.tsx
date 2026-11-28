import { createFileRoute } from '@tanstack/react-router';
import { Gallery } from '@/components/fans/Gallery';
import { communityQuery } from '@/lib/features';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/gallery')({
  head: () => meta('Gallery', 'Explore published ZONÉ photos, videos, and artist galleries.'),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(communityQuery);
  },
  component: Gallery,
});