import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sb, errMsg } from "@/lib/db";
import { useCart } from "@/lib/cart";
import { PageHeader, Container, Empty, SectionTitle, Artwork } from "@/components/site/ui";
import { money } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/cart")({
  head: () => meta("Cart", "Review your ZONÉ merchandise selection and complete checkout."),
  component: CartPage,
});

const METHODS = ["GCash", "Maya", "Bank Transfer"];

function CartPage() {
  const cart = useCart();
  const client = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState(METHODS[0]);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ orderRef: string; total: number } | null>(null);

  useEffect(() => {
    let alive = true;
    void sb.auth.getUser().then((res: { data: { user: { id: string } | null } }) => {
      if (alive) setUserId(res.data.user?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const currency = cart.items[0]?.currency ?? "PHP";

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError("Please sign in to check out.");
      return;
    }
    if (cart.items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (name.trim().length < 2 || address.trim().length < 6 || country.trim().length < 2) {
      setError("Please complete your name, address and country.");
      return;
    }
    setBusy(true);
    const { data, error: rpcError } = await sb.rpc("zone_create_product_order", {
      p_items: cart.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        variant: item.variant ?? "",
      })),
      p_shipping: {
        name: name.trim(),
        address: address.trim(),
        country: country.trim(),
        phone: phone.trim(),
        paymentMethod: method,
        paymentReference: reference.trim(),
      },
    });
    setBusy(false);
    if (rpcError) {
      setError(errMsg(rpcError));
      return;
    }
    const result = (data ?? {}) as { orderRef?: string; total?: number };
    setPlaced({ orderRef: String(result.orderRef ?? ""), total: Number(result.total ?? total) });
    cart.clear();
    void client.invalidateQueries({ queryKey: ["my-orders"] });
  }

  if (placed) {
    return (
      <>
        <PageHeader eyebrow="Shop" title="Order placed" subtitle="Your order has been recorded and is awaiting payment confirmation." />
        <Container>
          <div className="mx-auto max-w-xl rounded-lg border border-primary/40 bg-primary/5 p-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Order reference</p>
            <p className="mt-2 font-mono text-2xl tracking-widest">{placed.orderRef}</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Total {money(placed.total, currency)} · Status Awaiting Payment. Send your payment and submit the reference so the team can verify it.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/account" className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                View my orders
              </Link>
              <Link to="/shop" className="rounded-md border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest">
                Continue shopping
              </Link>
            </div>
          </div>
        </Container>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Shop" title="Cart & Checkout" subtitle="Official merchandise, shipped worldwide." />
      <Container>
        {cart.items.length === 0 ? (
          <Empty
            title="Your cart is empty"
            body="Browse the shop to add official ZONÉ merchandise."
            action={
              <Link to="/shop" className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                Go to shop
              </Link>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="space-y-4">
              {cart.items.map((item, index) => (
                <div key={`${item.productId}-${item.variant ?? ""}-${index}`} className="flex gap-4 rounded-lg border border-border p-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded border border-border">
                    <Artwork src={item.image ?? null} alt={item.name} label={item.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to="/shop/$id" params={{ id: item.productId }} className="truncate font-display text-sm font-bold uppercase hover:underline">
                      {item.name}
                    </Link>
                    {item.variant ? <p className="text-xs text-muted-foreground">{item.variant}</p> : null}
                    <p className="mt-1 text-sm">{money(item.price, item.currency)}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => cart.setQty(index, item.quantity - 1)}
                        className="h-7 w-7 rounded border border-border text-sm"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => cart.setQty(index, item.quantity + 1)}
                        className="h-7 w-7 rounded border border-border text-sm"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => cart.remove(index)}
                        className="ml-2 text-[11px] font-semibold uppercase tracking-widest text-destructive"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="font-display text-sm">{money(item.price * item.quantity, item.currency)}</p>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Subtotal</span>
                <span className="font-display text-lg">{money(total, currency)}</span>
              </div>
            </div>

            <form onSubmit={checkout} className="rounded-lg border border-border p-5">
              <SectionTitle title="Shipping & payment" eyebrow="Checkout" />
              {!userId ? (
                <div className="rounded-md border border-border bg-card/40 p-4 text-sm">
                  <p className="text-muted-foreground">Sign in to complete your order — it is linked to your account so you can track it.</p>
                  <Link to="/auth" className="mt-3 inline-block rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                    Sign in
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    aria-label="Full name"
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Complete address"
                    aria-label="Complete address"
                    rows={3}
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    aria-label="Country"
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    aria-label="Phone"
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <label className="block text-sm">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Payment method</span>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      className="w-full rounded-md border border-border bg-background px-3 py-2"
                    >
                      {METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Payment reference (after paying)"
                    aria-label="Payment reference"
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />

                  {error ? <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-md bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
                  >
                    {busy ? "Placing order…" : `Place order · ${money(total, currency)}`}
                  </button>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Stock is checked and reserved when the order is placed. Payment is only marked successful after the team verifies your reference.
                  </p>
                </div>
              )}
            </form>
          </div>
        )}
      </Container>
    </>
  );
}
