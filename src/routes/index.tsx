import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { announcementsQuery, eventsQuery, productsQuery, releasesQuery, artistsQuery } from "@/lib/queries";
import { homeQuery } from "@/components/site/Footer";
import { Container, Empty, SectionTitle, Artwork } from "@/components/site/ui";
import { EventCard, ProductCard, ReleaseCard } from "@/components/site/cards";
import { ArtistUpdatesSection } from "@/components/artist-updates/ArtistUpdatesSection";
import { livePromotionsQuery } from "@/lib/promotions";
import { Button } from "@/components/ui/button";
import { dateOnly } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZONÉ — Official ZONÉ BOY Global Portal | CM ENTERTAINMENT" },
      { name: "description", content: "World Tour 2026, ticketing, music, official merchandise and membership for ZONÉ BOY." },
      { property: "og:title", content: "ZONÉ — Official ZONÉ BOY Global Portal" },
      { property: "og:description", content: "World Tour 2026, ticketing, music, official merchandise and membership." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const more = (to: string) => <Button asChild variant="ghost" size="sm"><Link to={to}>View all →</Link></Button>;

function Home() {
  const home = useQuery(homeQuery).data ?? {};
  const show = (k: string) => (home["showSections"]?.[k] ?? true) as boolean;
  const events = useQuery(eventsQuery).data ?? [];
  const upcoming = events.filter((e) => new Date(e["event_date"]) > new Date() && e["status"] !== "Cancelled");
  const anns = useQuery(announcementsQuery).data ?? [];
  const rels = useQuery(releasesQuery).data ?? [];
  const prods = useQuery(productsQuery).data ?? [];
  const artists = useQuery(artistsQuery).data ?? [];
  const featured = artists[0];
  const promos = useQuery(livePromotionsQuery).data ?? [];

  return (
    <>
      <section className="relative isolate flex min-h-[86vh] items-end overflow-hidden border-b border-border">
        {home["heroImage"] ? (
          <img src={home["heroImage"]} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
        ) : (
          <div className="absolute inset-0 -z-10 bg-hero-glow" aria-hidden>
            <div className="absolute inset-0 grain" />
            <div className="absolute left-1/2 top-1/3 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/20" />
            <div className="absolute left-1/2 top-1/3 h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-chrome opacity-10 blur-3xl" />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/40 to-transparent" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 md:pb-24">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.4em] text-muted-foreground">CM ENTERTAINMENT presents</p>
          <h1 className="animate-rise font-display text-6xl font-black uppercase leading-none text-chrome sm:text-8xl md:text-9xl">{home["heroTitle"] ?? "ZONÉ BOY"}</h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">{home["heroSubtitle"] ?? "WORLD TOUR 2026"}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-chrome font-semibold uppercase tracking-widest text-primary-foreground"><Link to="/world-tour">{home["heroCta"] ?? "Explore the World Tour"}</Link></Button>
            <Button asChild size="lg" variant="outline" className="uppercase tracking-widest"><Link to="/ticketing">Get tickets</Link></Button>
          </div>
        </div>
      </section>

      {featured && (
        <Container>
          <SectionTitle eyebrow="Featured artist" title={featured["stage_name"] || featured["name"]} action={more("/artists")} />
          <Link to="/artists/$id" params={{ id: String(featured["id"]) }} className="grid gap-6 overflow-hidden rounded-lg border border-border bg-card md:grid-cols-2">
            <div className="aspect-[4/3]"><Artwork src={featured["cover_image"] || featured["profile_image"]} alt={featured["name"]} /></div>
            <div className="p-6"><p className="text-muted-foreground">{featured["description"]}</p></div>
          </Link>
        </Container>
      )}

      {show("tour") && (
        <Container>
          <SectionTitle eyebrow="World Tour 2026" title="Upcoming concerts" action={more("/world-tour")} />
          {upcoming.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{upcoming.slice(0, 4).map((e) => <EventCard key={e["id"]} ev={e} />)}</div> : <Empty title="No upcoming concerts" body="New tour stops will appear here once confirmed." />}
        </Container>
      )}

      {show("releases") && (
        <Container>
          <SectionTitle eyebrow="Music" title="Latest releases" action={more("/music")} />
          {rels.length ? <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{rels.slice(0, 4).map((r) => <ReleaseCard key={r["id"]} r={r} />)}</div> : <Empty title="Releases coming soon" body="Official releases will be posted here by CM ENTERTAINMENT." />}
        </Container>
      )}

      {show("announcements") && (
        <Container>
          <SectionTitle eyebrow="Official" title="Announcements" action={more("/announcements")} />
          {anns.length ? (
            <div className="grid gap-4 md:grid-cols-3">
              {anns.slice(0, 3).map((a) => (
                <Link key={a["id"]} to="/announcements/$id" params={{ id: String(a["id"]) }} className="rounded-lg border border-border bg-card p-5 hover:border-primary/50">
                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{a["category"] ?? "Notice"} · {dateOnly(a["published_at"] ?? a["created_at"])}</p>
                  <p className="mt-2 font-display font-bold uppercase">{a["title"]}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{a["content"]}</p>
                </Link>
              ))}
            </div>
          ) : <Empty title="No announcements yet" />}
        </Container>
      )}

      {show("promotions") && promos.length > 0 && (
        <Container>
          <SectionTitle eyebrow="CM ENTERTAINMENT" title="Promotions" action={more("/promotions")} />
          <div className="grid gap-4 md:grid-cols-3">
            {promos.slice(0, 3).map((p) => (
              <Link key={p.id} to="/promotions" className="group overflow-hidden rounded-lg border border-border bg-card hover:border-primary/50">
                {p.image_url && <div className="aspect-[16/9]"><Artwork src={p.image_url} alt={p.title} /></div>}
                <div className="p-5">
                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{p.badge ?? p.kind}</p>
                  <p className="mt-2 font-display font-bold uppercase">{p.title}</p>
                  {p.subtitle && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.subtitle}</p>}
                </div>
              </Link>
            ))}
          </div>
        </Container>
      )}

      {show("artistUpdates") && <ArtistUpdatesSection />}

      {show("merch") && (
        <Container>
          <SectionTitle eyebrow="Official store" title="Merchandise" action={more("/shop")} />
          {prods.length ? <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{prods.slice(0, 4).map((p) => <ProductCard key={p["id"]} p={p} />)}</div> : <Empty title="Store opening soon" body="Official merchandise will be available here." />}
        </Container>
      )}

      {show("membership") && (
        <Container>
          <div className="relative overflow-hidden rounded-xl border border-border bg-hero-glow p-8 md:p-14">
            <div className="absolute inset-0 grain" />
            <div className="relative max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Membership</p>
              <h2 className="mt-2 text-3xl font-black uppercase text-chrome md:text-5xl">Z-ONE Royal VIP</h2>
              <p className="mt-4 text-muted-foreground">{home["membershipPromo"]}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="bg-chrome uppercase tracking-widest text-primary-foreground"><Link to="/membership">Become a member</Link></Button>
                <Button asChild variant="outline" className="uppercase tracking-widest"><Link to="/fanclub">Official fanclub</Link></Button>
              </div>
            </div>
          </div>
        </Container>
      )}

      {show("community") && (
        <Container className="grid gap-8 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Community</p>
            <h3 className="mt-2 text-2xl font-bold uppercase">Join the conversation</h3>
            <p className="mt-3 text-sm text-muted-foreground">Share posts, comment and connect with ZONÉ fans around the world.</p>
            <Button asChild variant="outline" className="mt-5"><Link to="/community">Open community</Link></Button>
          </div>
          <div className="rounded-lg border border-border bg-card p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">The company</p>
            <h3 className="mt-2 text-2xl font-bold uppercase">CM ENTERTAINMENT</h3>
            <p className="mt-3 text-sm text-muted-foreground">{home["companyIntro"]}</p>
            <Button asChild variant="outline" className="mt-5"><Link to="/about">About us</Link></Button>
          </div>
        </Container>
      )}
    </>
  );
}
