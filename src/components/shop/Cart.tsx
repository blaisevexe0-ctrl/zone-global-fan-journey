import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Trash2, ShoppingBag } from 'lucide-react';
import { Container, PageHeader, Artwork, Empty } from '@/components/site/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '@/lib/cart';
import { shopQuery } from '@/lib/shop';
import { money } from '@/lib/format';

export function Cart() {
  const cart = useCart();
  const products = useSuspenseQuery(shopQuery).data;
  const totals = new Map<string, number>();
  cart.items.forEach(item => { const p = products.find(p => p.id === item.productId); if (p) totals.set(p.currency, (totals.get(p.currency) ?? 0) + p.price * item.quantity); });
  return <><PageHeader eyebrow="ZONÉ SHOP" title="Shopping cart" /><Container>
    {cart.items.length ? <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="divide-y divide-border">{cart.items.map((item, index) => { const p = products.find(p => p.id === item.productId); return <article key={`${item.productId}-${item.variant}`} className="flex gap-4 py-5">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md"><Artwork src={p?.image_url ?? item.image ?? null} alt={item.name} /></div>
        <div className="min-w-0 flex-1"><Link to="/shop/$id" params={{ id: item.productId }} className="break-words font-semibold">{p?.name ?? item.name}</Link><p className="mt-1 text-sm text-muted-foreground">{item.variant}</p><p className="my-2 text-sm">{p ? money(p.price * item.quantity, p.currency) : 'No longer available'}</p>{p && item.quantity > (p.stock ?? 0) && <p className="mb-2 text-xs text-destructive">Only {p.stock ?? 0} available.</p>}<Input type="number" aria-label={`Quantity for ${item.name}`} min={1} max={Math.min(100, Math.max(1, p?.stock ?? 1))} className="w-20" value={item.quantity} onChange={e => cart.setQty(index, Math.min(100, Math.max(1, Math.floor(Number(e.target.value) || 1))))} /></div>
        <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={() => cart.remove(index)}><Trash2 className="h-4 w-4" /></Button>
      </article>; })}</div>
      <aside className="space-y-5 border-t border-border pt-5 lg:border-t-0"><h2 className="font-display text-lg">Order summary</h2>{[...totals].map(([currency, total]) => <p key={currency} className="flex justify-between text-sm"><span>Subtotal</span><strong>{money(total, currency)}</strong></p>)}<p className="text-xs text-muted-foreground">Shipping charges are not yet configured. Payment is currently unavailable.</p><Button asChild className="w-full"><Link to="/checkout">Continue to checkout</Link></Button><Button asChild variant="outline" className="w-full"><Link to="/shop"><ShoppingBag className="h-4 w-4" />Continue shopping</Link></Button></aside>
    </div> : <Empty title="Your cart is empty" action={<Button asChild><Link to="/shop">Browse shop</Link></Button>} />}
  </Container></>;
}