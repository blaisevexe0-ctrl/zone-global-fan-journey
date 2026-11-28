import { useMember, useMemberAction } from '@/lib/features';
import { errMsg } from '@/lib/db';
import { dateOnly } from '@/lib/format';
import { Container, Empty, PageHeader } from '@/components/site/ui';
import { Button } from '@/components/ui/button';

export function Notifications() {
  const member = useMember();
  const action = useMemberAction();
  const notifications = member.data?.notifications ?? [];
  const unread = notifications.filter(item => !item.is_read).length;

  return <>
    <PageHeader eyebrow="YOUR ACCOUNT" title="Notifications" />
    <Container className="max-w-3xl">
      {member.isError ? <div role="alert" className="space-y-3">
        <p>{errMsg(member.error)}</p>
        <Button variant="outline" onClick={() => member.refetch()}>Try again</Button>
      </div> : !member.data ? <p role="status">Loading notifications…</p> : <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{unread} unread</p>
          <Button variant="outline" disabled={!unread || action.isPending} onClick={() => action.mutate({ action: 'read' })}>Mark all as read</Button>
        </div>
        {notifications.length ? <div className="divide-y divide-border">
          {notifications.map(item => <article key={item.id} className="space-y-2 py-5">
            <h2 className="font-semibold">{item.title}</h2>
            <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{item.message}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <time className="text-xs text-muted-foreground">{dateOnly(item.created_at)}</time>
              {!item.is_read && <Button variant="ghost" size="sm" disabled={action.isPending} onClick={() => action.mutate({ action: 'read', id: item.id })}>Mark as read</Button>}
            </div>
          </article>)}
        </div> : <Empty title="No notifications yet" />}
      </>}
    </Container>
  </>;
}