import { createFileRoute } from '@tanstack/react-router';
import { FanCalendar } from '@/components/fans/Calendar';
import { communityQuery } from '@/lib/features';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/comebacks')({
  head: () => meta('Comebacks', 'Follow announced ZONÉ comeback dates and release countdowns.'),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(communityQuery);
  },
  component: () => <FanCalendar comebacks />,
});