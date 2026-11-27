import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { eventsQuery, ticketTypesQuery, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, Badge, SectionTitle } from "@/components/site/ui";
import { isPublishedEvent, stopStatus } from "@/lib/tour-status";
import { money } from "@/lib/format";
import { findCountry, flag } from "@/lib/countries";
import { PAYMENT_STATUSES } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/ticketing")({
  head: () => meta("Ticketing", "Ticket categories, prices and availability for every ZONÉ show."),
  component: TicketingPage,
});

const METHODS = [
  { name: "GCash", note: "Send to the official GCash number shown at checkout, then submit your reference." },
  { name: "Maya", note: "Pay via Maya and submit the transaction reference for verification." },
  { name: "Bank Transfer", note: "Transfer to the official CM ENTERTAINMENT account and submit the deposit slip reference." },
];

function TicketingPage() {
  const events = useQuery(eventsQuery);
  const types = useQuery(ticketTypesQuery);

  const byEvent = new Map<string, Row[]>();
  for (const t of (types.data ?? []) as Row[]) {
    const key = String(t["event_id"] ?? "");
    byEvent.set(key, [...(byEvent.get(key) ?? []), t]);
  }

  const published = ((events.data ?? []) as Row[]).filter(isPublishedEvent);

  return (
    <>
      <PageHeader
        eyebrow="Tour"
        title="Ticketing"
        subtitle="Official ticket categories, prices and live availability. Always reserve here — never through resellers."
      />
      <Container>
        {events.isLoading || types.isLoading ? (
          <Loading label="Loading ticketing" />
        ) : published.length === 0 ? (
          <Empty title="Ticketing opens with the next announcement" body="Published shows and their ticket categories will be listed here." />
        ) : (
          <div className="space-y-10">
            {published.map((event) => {
              const list = (byEvent.get(String(event["id"])) ?? []).slice().sort((a, b) => Number(b["price"] ?? 0) - Number(a["price"] ?? 0));
              const status = stopStatus(event, list);
              const country = findCountry(event["country"]);
              return (
                <section key={String(event["id"])} className="rounded-lg border border-border bg-card/40">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        {country ? flag(country.code) : "🌐"} {country?.name ?? String(event["country"] ?? "")}
                      </p>
                      <p className="mt-1 truncate font-display text-lg font-bold uppercase">{String(event["city"] ?? "")}</p>
                      <p className="text-sm text-muted-foreground">{String(event["venue"] ?? "")}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={status.tone}>{status.label}</Badge>
                      <Link
                        to="/tour/$eventId"
                        params={{ eventId: String(event["slug"] ?? event["id"]) }}
                        className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                      >
                        Reserve tickets
                      </Link>
                    </div>
                  </div>

                  {list.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">Ticket categories for this show have not been published yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[32rem] text-sm">
                        <thead className="text-left text-[11px] uppercase tracking-widest text-muted-foreground">
                          <tr className="border-b border-border">
                            <th className="px-4 py-2 font-semibold">Category</th>
                            <th className="px-4 py-2 font-semibold">Price</th>
                            <th className="px-4 py-2 font-semibold">Availability</th>
                          </tr>
                        </thead>
                        <tbody>
                          {list.map((t) => {
                            const left = t["available_quantity"] == null ? null : Number(t["available_quantity"]);
                            return (
                              <tr key={String(t["id"])} className="border-b border-border/60 last:border-0">
                                <td className="px-4 py-2.5">{String(t["name"] ?? "Ticket")}</td>
                                <td className="px-4 py-2.5 font-display">{money(t["price"], String(t["currency"] ?? "PHP"))}</td>
                                <td className="px-4 py-2.5">
                                  {left == null ? (
                                    <span className="text-muted-foreground">Available</span>
                                  ) : left > 0 ? (
                                    <span>{left} left</span>
                                  ) : (
                                    <span className="text-muted-foreground">Sold out</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        <div className="mt-12">
          <SectionTitle title="Payment methods" eyebrow="How to pay" />
          <div className="grid gap-4 sm:grid-cols-3">
            {METHODS.map((m) => (
              <div key={m.name} className="rounded-lg border border-border bg-card/40 p-4">
                <p className="font-display text-sm font-bold uppercase tracking-widest">{m.name}</p>
                <p className="mt-2 text-sm text-muted-foreground">{m.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Payments are confirmed by CM ENTERTAINMENT after the reference is verified. Statuses used by the team: {PAYMENT_STATUSES.slice(0, 5).join(" · ")}.
          </p>
        </div>
      </Container>
    </>
  );
}
