import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, SectionTitle, Badge } from "@/components/site/ui";
import { money } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/fanclub")({
  head: () => meta("Official Fanclub", "The official ZONÉ fanclub: member card, presale windows and community access."),
  component: FanclubPage,
});

const PERKS = [
  { title: "Fanclub presale", body: "A dedicated presale window before general sale opens for every published show." },
  { title: "Digital member card", body: "An official card with your member code, issued once the team verifies your application." },
  { title: "Member-only drops", body: "Access to member merchandise and digital items marked for fanclub members." },
  { title: "Community badge", body: "Your fanclub status is shown beside your posts in the ZONÉ community." },
];

function FanclubPage() {
  const plans = useQuery({
    queryKey: ["membership-plans"],
    queryFn: () => q<Row[]>(sb.from("membership_plans").select("*").eq("active", true).order("sort_order")),
  });

  const plan = ((plans.data ?? []) as Row[]).find((p) => String(p["name"] ?? "").toLowerCase().includes("fanclub"));
  const benefits = plan && Array.isArray(plan["benefits"]) ? (plan["benefits"] as string[]) : [];

  return (
    <>
      <PageHeader
        eyebrow="Membership"
        title="Official Fanclub"
        subtitle="The verified home of ZONÉ fandom — presale windows, member drops and an official member code."
      />
      <Container>
        {plans.isLoading ? (
          <Loading label="Loading fanclub details" />
        ) : plans.error ? (
          <Empty title="Fanclub details could not be loaded" body="Please refresh the page and try again." />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="grid gap-4 sm:grid-cols-2">
              {PERKS.map((perk) => (
                <div key={perk.title} className="rounded-lg border border-border bg-card/40 p-5">
                  <h2 className="font-display text-sm font-bold uppercase tracking-widest">{perk.title}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{perk.body}</p>
                </div>
              ))}
            </div>

            <aside className="rounded-lg border border-primary/40 bg-primary/5 p-5">
              <SectionTitle title={plan ? String(plan["name"]) : "Official Fanclub"} eyebrow="Membership" />
              {plan ? (
                <>
                  <p className="text-sm text-muted-foreground">{String(plan["description"] ?? "")}</p>
                  <p className="mt-3 font-display text-2xl">{money(plan["price"], String(plan["currency"] ?? "PHP"))}</p>
                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {String(plan["duration_days"] ?? 365)} days
                  </p>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {benefits.map((b) => (
                      <li key={b} className="flex gap-2 text-muted-foreground">
                        <span aria-hidden className="text-primary">✓</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/membership"
                    className="mt-5 block rounded-md bg-primary px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                  >
                    Join the fanclub
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Fanclub registration is currently closed. Announcements about the next intake are published on the news page.
                  </p>
                  <Link
                    to="/announcements"
                    className="mt-5 block rounded-md border border-border px-4 py-2.5 text-center text-[11px] font-semibold uppercase tracking-widest"
                  >
                    Read announcements
                  </Link>
                </>
              )}
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span>Verification</span>
                <Badge tone="soon">Manual review</Badge>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </>
  );
}
