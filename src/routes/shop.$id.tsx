import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { sb, errMsg } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, Badge, Artwork, SectionTitle } from "@/components/site/ui";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/shop/$id")({
  head: () => meta("Product", "Official ZONÉ merchandise."),
  component: ProductPage,
});

function galleryOf(p: Row): string[] {
  const raw = p["gallery"];
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? (() => { try { return JSON.parse(raw); } catch { return []; } })() : [];
  const urls = (Array.isArray(list) ? list : []).map((g) => (typeof g === "string" ? g : String((g as Row)?.["url"] ?? ""))).filter(Boolean);
  return [p["image_url"], ...urls].filter(Boolean) as string[];
}

function variantsOf(p: Row): string[] {
  const raw = p["variants"];
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? (() => { try { return JSON.parse(raw); } catch { return []; } })() : [];
  return (Array.isArray(list) ? list : []).map((v) => (typeof v === "string" ? v : String((v as Row)?.["name"] ?? (v as Row)?.["label"] ?? ""))).filter(Boolean);
}

function ProductPage() {
  const { id } = Route.useParams();
  const { add } = useCart();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState<string>("");
  const [added, setAdded] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const row = await q<Row | null>(sb.from("products").select("*").eq("id", id).maybeSingle());
      return row;
    },
  });

  const p = data as Row | null | undefined;
  const gallery = p ? galleryOf(p) : [];
  const variants = p ? variantsOf(p) : [];
  const stock = Number(p?.["stock"] ?? 0);
  const soldOut = stock <= 0;

  if (isLoading) return <Container><Loading label="Loading product" /></Container>;
  if (error || !p) {
    return (
      <Container>
        <Empty
          title="Product not found"
          body="This item may have been unpublished or removed."
          action={<Link to="/shop" className="underline">Back to shop</Link>}
        />
      </Container>
    );
  }

  const chosen = variant || variants[0] || undefined;

  function addToCart(thenCheckout: boolean) {
    if (!p) return;
    add({
      productId: String(p["id"]),
      name: String(p["name"]),
      price: Number(p["price"] ?? 0),
      currency: String(p["currency"] ?? "PHP"),
      quantity: qty,
      variant: chosen ?? "",
      image: gallery[0] ?? null,
    });
    setAdded(true);
    if (thenCheckout) navigate({ to: "/cart" });
  }

  return (
    <>
      <PageHeader eyebrow={String(p["category"] ?? "Merchandise")} title={String(p["name"])} subtitle={soldOut ? "Currently sold out" : `${stock} in stock`} />
      <Container>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="aspect-square overflow-hidden rounded-lg border border-border">
              <Artwork src={gallery[0] ?? null} alt={String(p["name"])} label={String(p["name"])} />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {gallery.slice(1, 5).map((g, i) => (
                  <div key={`${g}-${i}`} className="aspect-square overflow-hidden rounded border border-border">
                    <Artwork src={g} alt={`${String(p["name"])} view ${i + 2}`} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl">{money(p["price"], String(p["currency"] ?? "PHP"))}</span>
              {soldOut ? <Badge tone="closed">Sold out</Badge> : <Badge tone="open">{stock} in stock</Badge>}
            </div>
            {p["description"] && <p className="whitespace-pre-line text-sm text-muted-foreground">{String(p["description"])}</p>}

            {variants.length > 0 && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Option</p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVariant(v)}
                      className={
                        (chosen ?? "") === v
                          ? "rounded-md border border-primary bg-primary px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-foreground"
                          : "rounded-md border border-border px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground"
                      }
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Quantity</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty((n) => Math.max(1, n - 1))} className="h-8 w-8 rounded border border-border" aria-label="Decrease quantity">−</button>
                <span className="w-8 text-center text-sm">{qty}</span>
                <button type="button" onClick={() => setQty((n) => Math.min(Math.max(1, stock || 10), n + 1))} className="h-8 w-8 rounded border border-border" aria-label="Increase quantity">+</button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={soldOut}
                onClick={() => addToCart(false)}
                className="rounded-md border border-border px-5 py-2.5 text-xs font-semibold uppercase tracking-widest hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add to cart
              </button>
              <button
                type="button"
                disabled={soldOut}
                onClick={() => addToCart(true)}
                className="rounded-md bg-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                Buy now
              </button>
            </div>
            {added && <p className="text-sm text-emerald-400" role="status">Added to your cart.</p>}
            {soldOut && <p className="text-sm text-muted-foreground">This item is sold out. Contact support for restock information.</p>}

            <SectionTitle title="Delivery" eyebrow="Shipping" />
            <p className="text-sm text-muted-foreground">
              Shipping is calculated at checkout. Digital items are delivered to your account once payment is confirmed by CM ENTERTAINMENT.
            </p>
            <p className="text-sm text-muted-foreground">
              Need help? <Link to="/contact" className="underline">Contact support</Link> · <Link to="/faq" className="underline">Read the FAQ</Link>
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}

void errMsg;
