import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Artwork, Badge, Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/seo";
import { dateOnly } from "@/lib/format";
import { livePromotionsQuery, promotionsTableMissing, type Promotion } from "@/lib/promotions";

export const Route = createFileRoute("/promotions")({
  head: () => meta("Promotions", "Promotions — ZONÉ Official"),
  component: PromotionsPage,
});

function PromotionWindow({ promotion }: { promotion: Promotion }) {
  if (!promotion.starts_at && !promotion.ends_at) return null;
  const from = promotion.starts_at ? dateOnly(promotion.starts_at) : null;
  const to = promotion.ends_at ? dateOnly(promotion.ends_at) : null;
  return (
    <p className="mt-2 text-[11px] uppercase tracking-widest text-muted-foreground">
      {from && to ? `${from} — ${to}` : from ? `From ${from}` : `Until ${to}`}
    </p>
  );
}

function PromotionAction({ promotion, className }: { promotion: Promotion; className?: string }) {
  if (!promotion.link_url) return null;
  const label = promotion.cta_label ?? "Learn more";
  if (/^https?:\/\//i.test(promotion.link_url)) {
    return (
      <Button asChild className={className}>
        <a href={promotion.link_url} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      </Button>
    );
  }
  return (
    <Button asChild className={className}>
      <Link to={promotion.link_url}>{label}</Link>
    </Button>
  );
}

function PromotionsPage() {
  const { data = [], isLoading, error } = useQuery(livePromotionsQuery);

  if (isLoading) {
    return (
      <>
        <PageHeader eyebrow="CM ENTERTAINMENT" title="Promotions" />
        <Container>
          <Loading label="Loading promotions" />
        </Container>
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader
          eyebrow="CM ENTERTAINMENT"
          title="Promotions"
          subtitle="Official campaigns, sales and announcements from the agency."
        />
        <Container>
          {promotionsTableMissing(error) ? (
            <Empty
              title="No promotions running right now"
              body="Official campaigns appear here as soon as CM ENTERTAINMENT publishes them. Administrators: apply supabase/migrations/20261129130000_promotions_system.sql to enable this page."
            />
          ) : (
            <Empty
              title="Promotions could not be loaded"
              body={`${(error as Error).message || "The promotions service did not respond."} Please refresh in a moment.`}
            />
          )}
        </Container>
      </>
    );
  }

  if (!data.length) {
    return (
      <>
        <PageHeader eyebrow="CM ENTERTAINMENT" title="Promotions" subtitle="Official campaigns, sales and announcements from the agency." />
        <Container>
          <Empty
            title="No promotions running right now"
            body="New campaigns appear here automatically as soon as CM ENTERTAINMENT publishes them."
          />
        </Container>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="CM ENTERTAINMENT" title="Promotions" subtitle="Official campaigns, sales and announcements from the agency." />
      <Container>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" data-testid="promotion-list">
          {data.map((promotion) => (
            <article key={promotion.id} className="overflow-hidden rounded-lg border border-border bg-card">
              {promotion.image_url && (
                <div className="aspect-[16/9]">
                  <Artwork src={promotion.image_url} alt={promotion.title} />
                </div>
              )}
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2">
                  {promotion.badge && <Badge tone="open">{promotion.badge}</Badge>}
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{promotion.kind}</span>
                </div>
                <h2 className="mt-3 font-display text-xl font-bold uppercase">{promotion.title}</h2>
                {promotion.subtitle && <p className="mt-1 text-sm text-muted-foreground">{promotion.subtitle}</p>}
                {promotion.description && <p className="mt-3 text-sm text-muted-foreground">{promotion.description}</p>}
                <PromotionWindow promotion={promotion} />
                <PromotionAction promotion={promotion} className="mt-5" />
              </div>
            </article>
          ))}
        </div>
      </Container>
    </>
  );
}
