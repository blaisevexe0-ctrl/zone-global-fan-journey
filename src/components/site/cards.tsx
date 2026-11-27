import { Link } from "@tanstack/react-router";
import { Artwork, Badge } from "./ui";
import { findCountry, flag } from "@/lib/countries";
import { dateTime, money, tzOf } from "@/lib/format";
import { salesState } from "@/lib/sales";
import type { Row } from "@/lib/queries";

export function EventCard({ ev }: { ev: Row }) {
  const c = findCountry(ev["country"]);
  const st = salesState(ev as never);
  const tz = tzOf(ev["payload"]?.["timezone"]);
  return (
    <Link to="/tour/$eventId" params={{ eventId: ev["slug"] ?? ev["id"] }} className="group block overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50">
      <div className="aspect-[16/9] overflow-hidden">
        <Artwork src={ev["payload"]?.["posterUrl"]} alt={`${ev["city"]} tour poster`} label={ev["city"]} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{c ? flag(c.code) : "🌐"} {c?.name ?? ev["country"]}</span>
          <Badge tone={st.tone}>{st.label}</Badge>
        </div>
        <p className="font-display text-base font-bold uppercase">{ev["city"]}</p>
        <p className="text-sm text-muted-foreground">{ev["venue"]}</p>
        <p className="text-sm">{dateTime(ev["event_date"], tz)}</p>
      </div>
    </Link>
  );
}

export function ReleaseCard({ r }: { r: Row }) {
  return (
    <Link to="/releases/$id" params={{ id: r["id"] }} className="group block">
      <div className="aspect-square overflow-hidden rounded-lg border border-border">
        <Artwork src={r["cover_url"]} alt={`${r["title"]} cover`} label={r["title"]} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <p className="mt-3 truncate font-display text-sm font-bold uppercase">{r["title"]}</p>
      <p className="text-xs text-muted-foreground">{r["release_type"]} · {r["release_date"] ?? "TBA"}</p>
    </Link>
  );
}

export function ProductCard({ p }: { p: Row }) {
  const out = (p["stock"] ?? 0) <= 0;
  return (
    <Link to="/shop/$id" params={{ id: p["id"] }} className="group block overflow-hidden rounded-lg border border-border bg-card">
      <div className="aspect-square overflow-hidden">
        <Artwork src={p["image_url"]} alt={p["name"]} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="p-4">
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{p["category"] ?? "Merchandise"}</p>
        <p className="mt-1 truncate font-semibold">{p["name"]}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-display text-sm">{money(p["price"], p["currency"])}</span>
          {out && <Badge tone="closed">Sold out</Badge>}
        </div>
      </div>
    </Link>
  );
}
