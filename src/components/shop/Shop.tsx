import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Heart, ShoppingBag, Search, ArrowLeft, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Container, PageHeader, Empty, Artwork, Badge } from '@/components/site/ui';
import { ProductCard } from '@/components/site/cards';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { shopQuery, reviewsQuery, useShopAccount } from '@/lib/shop';
import { variantNames } from '@/lib/shop-rules';
import { useCart } from '@/lib/cart';
import { useUser } from '@/lib/auth';
import { useMemberAction } from '@/lib/features';
import { money, dateOnly } from '@/lib/format';

export function Shop() {
  const { data: products } = useSuspenseQuery(shopQuery);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('latest');
  const [savedOnly, setSavedOnly] = useState(false);
  const account = useShopAccount();
  const user = useUser();
  const categories = ['All', ...new Set(products.map(p => p.category).filter((c): c is string => !!c))];
  const filtered = products.filter(p => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()) && (!savedOnly || account.data?.wishlist.includes(p.id))).sort((a, b) => sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : sort === 'name' ? a.name.localeCompare(b.name) : (b.created_at ?? '').localeCompare(a.created_at ?? ''));

  return <>
    <PageHeader eyebrow="OFFICIAL MERCHANDISE" title="ZONÉ Shop" />
    <Container>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search products" placeholder="Search merchandise" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="flex flex-wrap gap-2">
          {user.data && <Button variant={savedOnly ? 'default' : 'outline'} onClick={() => setSavedOnly(!savedOnly)}><Heart className="h-4 w-4" />Wishlist</Button>}
          <Button asChild variant="outline"><Link to="/orders">My orders</Link></Button>
          <Button asChild><Link to="/cart"><ShoppingBag className="h-4 w-4" />Cart</Link></Button>
        </div>
      </div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">{categories.map(c => <Button key={c} variant={category === c ? 'default' : 'outline'} size="sm" onClick={() => setCategory(c)}>{c}</Button>)}</div>
        <Select value={sort} onValueChange={setSort}><SelectTrigger className="w-48" aria-label="Sort products"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="latest">Newest first</SelectItem><SelectItem value="low">Price: low to high</SelectItem><SelectItem value="high">Price: high to low</SelectItem><SelectItem value="name">Name: A–Z</SelectItem></SelectContent></Select>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'product' : 'products'}</p>
      {filtered.length ? <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">{filtered.map(p => <ProductCard key={p.id} p={p} />)}</div> : <Empty title={products.length ? 'No matching products' : 'Official merchandise coming soon'} body={products.length ? 'Try another search or category.' : 'No official products have been published yet.'} action={products.length ? <Button variant="outline" onClick={() => { setSearch(''); setCategory('All'); setSavedOnly(false); }}>Clear filters</Button> : <Button asChild variant="outline"><Link to="/community">Visit community</Link></Button>} />}
    </Container>
  </>;
}

export function Product({ id }: { id: string }) {
  const products = useSuspenseQuery(shopQuery).data;
  const reviews = useSuspenseQuery(reviewsQuery(id)).data;
  const product = products.find(p => p.id === id);
  const cart = useCart();
  const user = useUser();
  const account = useShopAccount();
  const action = useMemberAction();
  const qc = useQueryClient();
  const [variant, setVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [photo, setPhoto] = useState<string | null>(null);
  const [review, setReview] = useState('');
  const [rating, setRating] = useState('5');
  if (!product) return <Container><Empty title="Product not available" action={<Button asChild><Link to="/shop">Back to shop</Link></Button>} /></Container>;
  const variants = variantNames(product.variants);
  const photos = [...new Set([product.image_url, ...(Array.isArray(product.gallery) ? product.gallery.filter((url): url is string => typeof url === 'string') : [])].filter((url): url is string => !!url))];
  const stock = product.stock ?? 0;
  const saved = account.data?.wishlist.includes(id) ?? false;
  const purchased = account.data?.orders.some(order => order.product_id === id && order.payment_status === 'Paid');
  function add() {
    if (!product) return;
    if (variants.length && !variant) return void toast.error('Choose a variant first.');
    const existing = cart.items.filter(item => item.productId === id).reduce((sum, item) => sum + item.quantity, 0);
    if (existing + quantity > stock) return void toast.error(`Only ${stock} available; ${existing} already in your cart.`);
    cart.add({ productId: id, name: product.name, price: product.price, currency: product.currency, quantity, image: product.image_url, ...(variant ? { variant } : {}) });
    toast.success('Added to cart.');
  }
  return <Container>
    <Button asChild variant="ghost" className="mb-6"><Link to="/shop"><ArrowLeft className="h-4 w-4" />Shop</Link></Button>
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="min-w-0"><div className="aspect-square overflow-hidden rounded-lg border border-border"><Artwork src={photo ?? product.image_url} alt={product.name} /></div>{photos.length > 1 && <div className="mt-3 flex flex-wrap gap-2">{photos.map(url => <Button key={url} variant="outline" className="h-16 w-16 overflow-hidden p-0" aria-label={`View product image ${photos.indexOf(url) + 1}`} onClick={() => setPhoto(url)}><Artwork src={url} alt={product.name} /></Button>)}</div>}</div>
      <div className="min-w-0 space-y-5">
        <Badge>{product.category ?? 'Merchandise'}</Badge><h1 className="break-words font-display text-2xl font-bold sm:text-3xl">{product.name}</h1>
        <p className="font-display text-xl">{money(product.price, product.currency)}</p>
        {product.status && <Badge>{product.status}</Badge>}
        <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        <p className="text-sm">{stock > 0 ? `${stock} in stock` : 'Sold out'}</p>
        {variants.length > 0 && <div><label className="mb-2 block text-sm">Variant</label><Select value={variant} onValueChange={setVariant}><SelectTrigger aria-label="Product variant"><SelectValue placeholder="Choose variant" /></SelectTrigger><SelectContent>{variants.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>}
        <div><label htmlFor="product-quantity" className="mb-2 block text-sm">Quantity</label><Input id="product-quantity" type="number" min={1} max={Math.min(100, Math.max(1, stock))} className="w-24" value={quantity} onChange={e => setQuantity(Math.min(100, Math.max(1, Math.floor(Number(e.target.value) || 1))))} /></div>
        <div className="flex flex-wrap gap-3"><Button disabled={stock <= 0} onClick={add}><ShoppingBag className="h-4 w-4" />Add to cart</Button><Button asChild variant="outline"><Link to="/cart">View cart</Link></Button>{user.data ? <Button variant="outline" aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} disabled={action.isPending} onClick={() => action.mutate({ action: 'wishlist', productId: id, saved }, { onSuccess: () => qc.invalidateQueries({ queryKey: ['shop-account'] }) })}><Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} /></Button> : <Button asChild variant="ghost"><Link to="/auth">Sign in to save</Link></Button>}</div>
      </div>
    </div>
    <section className="mt-12 border-t border-border pt-8"><h2 className="mb-6 font-display text-lg font-bold">Reviews ({reviews.length})</h2>{reviews.length ? reviews.map(r => <article key={r.id} className="space-y-2 border-b border-border py-4"><p className="flex items-center gap-2 text-sm"><Star className="h-4 w-4" />{r.rating}/5 <span className="text-muted-foreground">· Verified purchase · {dateOnly(r.created_at)}</span></p><p className="whitespace-pre-line break-words text-sm">{r.content}</p></article>) : <p className="text-sm text-muted-foreground">No reviews yet.</p>}{purchased && <form className="mt-6 max-w-xl space-y-3" onSubmit={e => { e.preventDefault(); action.mutate({ action: 'review', productId: id, rating: Number(rating), content: review }, { onSuccess: () => { setReview(''); qc.invalidateQueries({ queryKey: ['product-reviews', id] }); toast.success('Review posted.'); } }); }}><Select value={rating} onValueChange={setRating}><SelectTrigger aria-label="Review rating"><SelectValue /></SelectTrigger><SelectContent>{[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} stars</SelectItem>)}</SelectContent></Select><Textarea aria-label="Your product review" placeholder="Your review" required maxLength={5000} value={review} onChange={e => setReview(e.target.value)} /><Button disabled={action.isPending} type="submit">Post review</Button></form>}</section>
  </Container>;
}