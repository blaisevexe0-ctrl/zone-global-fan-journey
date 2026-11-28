import { createFileRoute } from '@tanstack/react-router';
import { Notifications } from '@/components/fans/Notifications';
import { meta } from '@/lib/seo';

export const Route = createFileRoute('/_authenticated/notifications')({
  head: () => meta('Notifications', 'Your personal ZONÉ account notifications and updates.'),
  component: Notifications,
});