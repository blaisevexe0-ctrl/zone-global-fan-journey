import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Container, PageHeader, Empty } from '@/components/site/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/lib/cart';
import { shopQuery } from '@/lib/shop';
import { createShopOrder } from '@/lib/features.functions';
import { errMsg } from '@/lib/db';
import { money } from '@/lib/format';

export function Checkout() {
  const cart = useCart();
  const products = useSuspenseQuery(shopQuery).data;
  const fn = useServerFn(createShopOrder);
  const qc = useQueryClient();
  const [reference, setReference] = useState<string | null>(null);
  const [shipping, setShipping] = useState({ name: '', address: '', country: '', phone: '' });
  const save = useMutation({ mutationFn: () => fn({ data: { items: cart.items.map(item => ({ productId: item.productId, quantity: item.quantity, ...(item.variant ? { variant: item.variant } : {}) })), shipping } }), onSuccess: result => {
    if (!result || typeof result.orderRef !== 'string') throw new Error('Order reference was not returned. Please check your orders before retrying.');
    setReference(result.orderRef);
    cart.clear();
    qc.invalidateQueries({ queryKey: ['shop'] });
    qc.invalidateQueries({ queryKey: ['shop-account'] });
  } });
  return <><PageHeader eyebrow="ZONÉ SHOP" title="Checkout" /><Container>
    {reference ? <div className="max-w-xl space-y-5"><h2 className="font-display text-lg">Order saved — unpaid</h2><p className="break-all text-sm">{reference}</p><p className="text-sm text-muted-foreground">No payment has been taken. Online payment is unavailable until a payment provider is connected.</p><Button asChild><Link to="/orders">View my orders</Link></Button></div> : !cart.items.length ? <Empty title="Your cart is empty" action={<Button asChild><Link to="/shop">Browse shop</Link></Button>} /> : <div className="grid gap-10 lg:grid-cols-2">
      <form className="space-y-5" onSubmit={e => { e.preventDefault(); if (!save.isPending) save.mutate(); }}><h2 className="font-display text-lg">Shipping information</h2>{(['name', 'address', 'country', 'phone'] as const).map(field => <div key={field}><label htmlFor={`shipping-${field}`} className="mb-2 block text-sm capitalize">{field === 'name' ? 'Full name' : field}</label><Input id={`shipping-${field}`} required maxLength={field === 'address' ? 1000 : 200} type={field === 'phone' ? 'tel' : 'text'} autoComplete={field === 'name' ? 'name' : field === 'address' ? 'street-address' : field === 'country' ? 'country-name' : 'tel'} value={shipping[field]} onChange={e => setShipping({ ...shipping, [field]: e.target.value })} /></div>)}<div className="space-y-2 border-y border-border py-4"><h3 className="font-semibold">Payment unavailable</h3><p className="text-sm text-muted-foreground">You can save an unpaid order. This reserves the selected stock; no charge will be made. Shipping charges and payment must be confirmed before fulfilment.</p></div>{save.isError && <p role="alert" className="text-sm text-destructive">{errMsg(save.error)}</p>}<Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving order…' : 'Save unpaid order'}</Button></form>
      <section><h2 className="mb-5 font-display text-lg">Order review</h2><div className="divide-y divide-border">{cart.items.map(item => { const p = products.find(p => p.id === item.productId); return <article key={`${item.productId}-${item.variant}`} className="space-y-2 py-4"><p className="break-words font-semibold">{p?.name ?? item.name}</p><p className="text-sm text-muted-foreground">{item.variant} · Quantity {item.quantity}</p><p className="text-sm">{p ? money(p.price * item.quantity, p.currency) : 'Product unavailable'}</p></article>; })}</div><Button asChild variant="outline" className="mt-5"><Link to="/cart">Edit cart</Link></Button></section>
    </div>}
  </Container></>;
}