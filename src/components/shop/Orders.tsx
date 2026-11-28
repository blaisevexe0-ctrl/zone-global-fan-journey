import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Container, PageHeader, Empty, Badge } from '@/components/site/ui';
import { Button } from '@/components/ui/button';
import { useShopAccount } from '@/lib/shop';
import { useMemberAction } from '@/lib/features';
import { errMsg } from '@/lib/db';
import { money, dateOnly } from '@/lib/format';

export function Orders() {
  const account = useShopAccount();
  const action = useMemberAction();
  const qc = useQueryClient();
  const orders = account.data?.orders ?? [];
  const refs = [...new Set(orders.map(o => o.order_ref ?? o.id))];
  return <><PageHeader eyebrow="YOUR ACCOUNT" title="Shop orders" /><Container className="max-w-4xl">
    {account.isError ? <div role="alert" className="space-y-3"><p>{errMsg(account.error)}</p><Button onClick={() => account.refetch()} variant="outline">Try again</Button></div> : !account.data ? <p role="status">Loading orders…</p> : refs.length ? <div className="space-y-8">{refs.map(ref => {
      const rows = orders.filter(o => (o.order_ref ?? o.id) === ref);
      const first = rows[0];
      if (!first) return null;
      const cancellable = !!first.order_ref && rows.every(o => ['Awaiting Payment', 'Processing'].includes(o.status ?? '') && ['Unpaid', 'Failed', 'Expired'].includes(o.payment_status));
      return <section key={ref} className="border-b border-border pb-8"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="break-all font-semibold">{ref}</h2><Badge>{first.payment_status}</Badge></div><p className="mt-2 text-xs text-muted-foreground">{dateOnly(first.created_at)} · {first.status}</p><div className="mt-4 divide-y divide-border">{rows.map(row => <article key={row.id} className="space-y-1 py-3"><p className="font-semibold">{row.products?.name ?? 'Merchandise'}</p><p className="text-sm text-muted-foreground">{row.variant} · Quantity {row.quantity}</p><p className="text-sm">{money(row.total_amount, row.products?.currency ?? 'PHP')}</p>{row.tracking_number && <p className="break-words text-sm">Tracking: {row.tracking_number}</p>}</article>)}</div>{cancellable && <Button variant="outline" disabled={action.isPending} onClick={() => { if (window.confirm('Cancel this unpaid order and release the stock?')) action.mutate({ action: 'cancelOrder', ref }, { onSuccess: () => qc.invalidateQueries({ queryKey: ['shop-account'] }) }); }}>Cancel unpaid order</Button>}</section>;
    })}</div> : <Empty title="No shop orders yet" action={<Button asChild><Link to="/shop">Browse shop</Link></Button>} />}
  </Container></>;
}