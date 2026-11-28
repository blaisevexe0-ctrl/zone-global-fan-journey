import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { productsQuery, type Row } from "@/lib/queries";
import { ProductCard } from "@/components/site/cards";
import { PageHeader, Container, Empty, Loading, Badge } from "@/components/site/ui";
import { useCart } from "@/lib/cart";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/shop")({
  head: () => meta("Shop", "Official ZONÉ merchandise, digital items and member products."),
  component: ShopPage,
});

function ShopPage() {
  const { data, isLoading, error } = useQuery(productsQuery);
  const { count } = useCart();
  const [category, setCategory] = useState("All");
  const [term, setTerm] = useState("");

  const rows = (data ?? []) as Row[];
  const categoryOf = (r: Row) => String(r["category"] ?? "Merchandise");
  const categories = ["All", ...Array.from(new Set(rows.map(categoryOf)))];
  const needle = term.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (category !== "All" && categoryOf(r) !== category) return false;
    if (!needle) return true;
    return [r["name"], r["description"], r["category"]]
      .map((v) => String(v ?? "").toLowerCase())
      .some((v) => v.includes(needle));
  });
  const hasFilters = category !== "All" || needle.length > 0;

  return (
    <>
      <PageHeader eyebrow="Official store" title="Shop" subtitle="Official ZONÉ merchandise, digital items and member products shipped worldwide.">
        <Link to="/cart" className="rounded-md border border-border px-4 py-2 text-xs font-semibold uppercase tracking-widest hover:bg-accent">
          Cart{count > 0 ? ` (${count})` : ""}
        </Link>
      </PageHeader>
      <Container>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={
                  c === category
                    ? "rounded-full border border-primary bg-primary px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                    : "rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground"
                }
              >
                {c}
              </button>
            ))}
          </div>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:w-64"
          />
        </div>

        {isLoading ? (
          <Loading label="Loading products" />
        ) : error ? (
          <Empty title="The shop could not be loaded" body="Please refresh the page and try again." />
        ) : filtered.length === 0 ? (
          hasFilters ? (
            <Empty
              title="No products match your search"
              body={`Nothing matched${needle ? ` \u201c${term.trim()}\u201d` : ""}${category !== "All" ? ` in ${category}` : ""}. Try a different keyword or clear the filters.`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setTerm("");
                    setCategory("All");
                  }}
                  className="rounded-md border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest hover:bg-accent"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <Empty title="No products published yet" body="Official merchandise will appear here once CM ENTERTAINMENT publishes it." />
          )
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => (
              <ProductCard key={String(p["id"])} p={p} />
            ))}
          </div>
        )}

        {rows.some((r) => String(r["category"] ?? "").toLowerCase().includes("digital")) && (
          <div className="mt-10 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card/50 p-4 text-sm text-muted-foreground">
            <Badge tone="open">Digital</Badge>
            Digital merchandise is delivered to your account after payment is confirmed.
          </div>
        )}
      </Container>
    </>
  );
}
