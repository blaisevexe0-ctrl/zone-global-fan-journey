import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Clock, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { Artwork, Badge, Container, Empty, Loading, PageHeader, SectionTitle } from "@/components/site/ui";
import { eventQuery, type Row } from "@/lib/queries";
import { sb, supabase } from "@/lib/db";
import { flag, findCountry, primaryTimezone } from "@/lib/countries";
import { eventTimezone, isPublishedEvent, lowestPrice, stopStatus } from "@/lib/tour-status";
import { meta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tour/$eventId")({
  head: () => meta("Concert", "Concert — ZONÉ Official"),
  component: EventPage,
});

const DEFAULT_METHODS = ["GCash", "Maya", "Bank Transfer"];

function money(value: number): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 }).format(value);
}

function dateLabel(value: unknown, timeZone: string): string {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  try {
    return new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(date);
  } catch {
    return date.toDateString();
  }
}

function timeLabel(value: unknown, timeZone: string): string {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" }).format(date);
  } catch {
    return "";
  }
}

function reference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `ZN-${new Date().getFullYear()}-${suffix}`;
}

type Step = "select" | "details" | "review" | "done";

function EventPage() {
  const { eventId } = Route.useParams();
  const { data, isLoading, error } = useQuery(eventQuery(eventId));
  const [step, setStep] = useState<Step>("select");
  const [ticketTypeId, setTicketTypeId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [method, setMethod] = useState(DEFAULT_METHODS[0] as string);
  const [paymentReference, setPaymentReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reservation, setReservation] = useState<{ code: string; status: string; total: number } | null>(null);
  const [lookup, setLookup] = useState("");
  const [lookupResult, setLookupResult] = useState<Row | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const methods = useQuery({
    queryKey: ["public-payment-methods"],
    retry: false,
    queryFn: async () => {
      try {
        const { data: setting } = await sb.from("site_settings").select("payload").eq("key", "admin.payments").maybeSingle();
        const configured = ((setting as Row | null)?.["payload"]?.["methods"] ?? []) as unknown;
        const names = Array.isArray(configured)
          ? configured
              .map((entry) => (typeof entry === "string" ? entry : String((entry as Row)?.["name"] ?? "")))
              .filter((name) => name.length > 0)
          : [];
        return names.length > 0 ? names : DEFAULT_METHODS;
      } catch {
        return DEFAULT_METHODS;
      }
    },
  });

  const event = data?.ev ?? null;
  const types = useMemo(() => (data?.types ?? []) as Row[], [data]);

  if (isLoading) {
    return (
      <Container className="py-16">
        <Loading label="Loading event" />
      </Container>
    );
  }

  if (error || !event) {
    return (
      <>
        <PageHeader eyebrow="ZONÉ" title="Concert" />
        <Container className="py-12">
          <Empty
            title="Event not found"
            body="This concert is no longer listed. Browse the World Tour for current destinations."
            action={<Link to="/world-tour" className="underline">World Tour</Link>}
          />
        </Container>
      </>
    );
  }

  if (!isPublishedEvent(event)) {
    return (
      <>
        <PageHeader eyebrow="ZONÉ" title="Concert" />
        <Container className="py-12">
          <Empty
            title="This date is not published yet"
            body="The ZONÉ team has not confirmed this destination publicly."
            action={<Link to="/world-tour" className="underline">World Tour</Link>}
          />
        </Container>
      </>
    );
  }

  const timezone = eventTimezone(event) || primaryTimezone(event["country"]) || "UTC";
  const status = stopStatus(event, types);
  const country = findCountry(event["country"]);
  const selectedType = types.find((type) => String(type["id"]) === ticketTypeId) ?? null;
  const available = selectedType?.["available_quantity"];
  const maxQuantity = available == null ? 10 : Math.max(0, Math.min(10, Number(available)));
  const unitPrice = selectedType ? Number(selectedType["price"] ?? 0) : 0;
  const total = unitPrice * quantity;
  const from = lowestPrice(types);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const detailsValid = form.name.trim().length >= 2 && emailValid;

  function pickType(type: Row) {
    setTicketTypeId(String(type["id"]));
    setQuantity(1);
  }

  async function reserve() {
    if (!event || !selectedType) return;
    setSubmitting(true);
    setSubmitError(null);
    const code = reference();
    const payload = {
      timezone,
      city: event["city"],
      country: event["country"],
      venue: event["venue"],
      category: selectedType["name"],
      unitPrice,
      customerPhone: form.phone.trim(),
      submittedAt: new Date().toISOString(),
      source: "website",
    };
    const { data: authData } = await supabase.auth.getUser();
    const { error: insertError } = await sb.from("ticket_orders").insert({
      user_id: authData?.user?.id ?? null,
      customer_name: form.name.trim(),
      customer_email: form.email.trim(),
      event_id: event["id"],
      ticket_type_id: selectedType["id"],
      quantity,
      total_amount: total,
      application_status: "Pending",
      payment_status: "Pending",
      payment_method: method,
      payment_reference: paymentReference.trim() || null,
      ticket_code: code,
      payload,
    });
    setSubmitting(false);
    if (insertError) {
      setSubmitError(
        `${(insertError as { message?: string }).message ?? "The reservation could not be saved."} — please try again or contact CM Entertainment.`,
      );
      return;
    }
    setReservation({ code, status: "Pending", total });
    setStep("done");
  }

  async function checkStatus() {
    setLookupError(null);
    setLookupResult(null);
    const code = lookup.trim().toUpperCase();
    if (!code) return;
    const { data: row, error: lookupFailure } = await sb
      .from("ticket_orders")
      .select("ticket_code,application_status,payment_status,quantity,total_amount,event_id,ticket_type_id,created_at")
      .eq("ticket_code", code)
      .maybeSingle();
    if (lookupFailure) {
      setLookupError("Reservation lookup is temporarily unavailable. Please contact CM Entertainment with your reference.");
      return;
    }
    if (!row) {
      setLookupError("No reservation found for that reference number.");
      return;
    }
    setLookupResult(row as Row);
  }

  return (
    <>
      <PageHeader eyebrow={country ? `${flag(country.code)} ${country.name}` : "ZONÉ WORLD TOUR"} title={event["city"]} subtitle={String(event["event_name"] ?? "")}>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" /> {dateLabel(event["event_date"], timezone)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" /> {timeLabel(event["event_date"], timezone)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4" /> {String(event["venue"] ?? "")}
          </span>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
      </PageHeader>

      <Container className="grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-border">
            <div className="aspect-[16/9]">
              <Artwork src={event["payload"]?.["posterUrl"]} alt={`${event["city"]} poster`} label={String(event["city"] ?? "Concert")} />
            </div>
          </div>

          {event["payload"]?.["description"] && (
            <div className="rounded-xl border border-border bg-card p-5">
              <SectionTitle title="About this show" />
              <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{String(event["payload"]["description"])}</p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-5">
            <SectionTitle title="Check a reservation" eyebrow="Reference number lookup" />
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                value={lookup}
                onChange={(changeEvent) => setLookup(changeEvent.target.value)}
                placeholder="ZN-2026-ABC123"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm uppercase outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={checkStatus}
                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold uppercase tracking-wider hover:bg-secondary"
              >
                Check status
              </button>
            </div>
            {lookupError && <p className="mt-3 text-sm text-destructive">{lookupError}</p>}
            {lookupResult && (
              <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-3 text-sm">
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-mono">{String(lookupResult["ticket_code"])}</dd>
                <dt className="text-muted-foreground">Reservation</dt>
                <dd>{String(lookupResult["application_status"] ?? "Pending")}</dd>
                <dt className="text-muted-foreground">Payment</dt>
                <dd>{String(lookupResult["payment_status"] ?? "Pending")}</dd>
                <dt className="text-muted-foreground">Total</dt>
                <dd>{money(Number(lookupResult["total_amount"] ?? 0))}</dd>
              </dl>
            )}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold uppercase">Reserve tickets</h2>
              <span className="text-xs text-muted-foreground">{from != null ? `From ${money(from)}` : ""}</span>
            </div>

            {!status.canReserve && step === "select" && (
              <p className="mt-3 rounded-lg border border-border bg-background p-3 text-xs text-muted-foreground">
                {status.saleLabel}. You can still review the show details and categories below.
              </p>
            )}

            {step === "done" && reservation ? (
              <div className="mt-4 space-y-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-success">
                  <CheckCircle2 className="h-4 w-4" /> Reservation submitted
                </p>
                <p className="text-xs text-muted-foreground">
                  Save your reference number. The ZONÉ team verifies payments before confirming tickets.
                </p>
                <p className="rounded-lg border border-primary/40 bg-background px-3 py-2 text-center font-mono text-lg tracking-widest text-primary">
                  {reservation.code}
                </p>
                <dl className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between"><dt>Status</dt><dd className="text-foreground">Pending verification</dd></div>
                  <div className="flex justify-between"><dt>Total</dt><dd className="text-foreground">{money(reservation.total)}</dd></div>
                  <div className="flex justify-between"><dt>Method</dt><dd className="text-foreground">{method}</dd></div>
                </dl>
                <Link to="/world-tour" className="block rounded-lg border border-border px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider hover:bg-secondary">
                  Back to World Tour
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <ol className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {(["select", "details", "review"] as Step[]).map((value, index) => (
                    <li key={value} className={cn("flex items-center gap-1", step === value && "text-primary")}>
                      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", step === value ? "border-primary" : "border-border")}>
                        {index + 1}
                      </span>
                      {value}
                      {index < 2 && <span className="mx-1 h-px w-4 bg-border" />}
                    </li>
                  ))}
                </ol>

                {step === "select" && (
                  <div className="space-y-3">
                    {types.length === 0 && (
                      <p className="rounded-lg border border-border bg-background p-3 text-xs text-muted-foreground">
                        Ticket categories for this show have not been published yet.
                      </p>
                    )}
                    {types.map((type) => {
                      const remaining = type["available_quantity"];
                      const soldOut = remaining != null && Number(remaining) <= 0;
                      const active = ticketTypeId === String(type["id"]);
                      return (
                        <button
                          key={String(type["id"])}
                          type="button"
                          disabled={soldOut}
                          onClick={() => pickType(type)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                            active ? "border-primary bg-primary/10" : "border-border hover:bg-secondary",
                            soldOut && "cursor-not-allowed opacity-50",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">{String(type["name"])}</span>
                            <span className="block text-xs text-muted-foreground">
                              {soldOut ? "Sold out" : remaining == null ? "Available" : `${Number(remaining)} left`}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-bold">{money(Number(type["price"] ?? 0))}</span>
                        </button>
                      );
                    })}

                    {selectedType && (
                      <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
                        <span className="text-sm">Quantity</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                            className="rounded-md border border-border p-1 hover:bg-secondary"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => setQuantity((value) => Math.max(1, Math.min(maxQuantity || 1, value + 1)))}
                            className="rounded-md border border-border p-1 hover:bg-secondary"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Total</span>
                      <span className="font-display text-lg font-bold">{money(total)}</span>
                    </div>

                    <button
                      type="button"
                      disabled={!selectedType || total <= 0}
                      onClick={() => setStep("details")}
                      className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold uppercase tracking-wider text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Continue
                    </button>
                  </div>
                )}

                {step === "details" && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Full name
                      <input
                        value={form.name}
                        onChange={(changeEvent) => setForm((prev) => ({ ...prev, name: changeEvent.target.value }))}
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm normal-case text-foreground outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Email
                      <input
                        type="email"
                        value={form.email}
                        onChange={(changeEvent) => setForm((prev) => ({ ...prev, email: changeEvent.target.value }))}
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm normal-case text-foreground outline-none focus:border-primary"
                      />
                    </label>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Mobile number (optional)
                      <input
                        value={form.phone}
                        onChange={(changeEvent) => setForm((prev) => ({ ...prev, phone: changeEvent.target.value }))}
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm normal-case text-foreground outline-none focus:border-primary"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStep("select")}
                        className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold uppercase tracking-wider hover:bg-secondary"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={!detailsValid}
                        onClick={() => setStep("review")}
                        className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold uppercase tracking-wider text-primary-foreground disabled:opacity-50"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                )}

                {step === "review" && (
                  <div className="space-y-3">
                    <dl className="space-y-1 rounded-lg border border-border bg-background p-3 text-xs">
                      <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Category</dt><dd className="text-right">{String(selectedType?.["name"] ?? "")}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Quantity</dt><dd>{quantity}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Name</dt><dd className="text-right">{form.name}</dd></div>
                      <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Email</dt><dd className="truncate text-right">{form.email}</dd></div>
                      <div className="flex justify-between gap-2 border-t border-border pt-1 font-semibold"><dt>Total</dt><dd>{money(total)}</dd></div>
                    </dl>

                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Payment method
                      <select
                        value={method}
                        onChange={(changeEvent) => setMethod(changeEvent.target.value)}
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm normal-case text-foreground outline-none focus:border-primary"
                      >
                        {(methods.data ?? DEFAULT_METHODS).map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Payment reference (after you pay)
                      <input
                        value={paymentReference}
                        onChange={(changeEvent) => setPaymentReference(changeEvent.target.value)}
                        placeholder="GCash / bank reference number"
                        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm normal-case text-foreground outline-none focus:border-primary"
                      />
                    </label>

                    {submitError && <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">{submitError}</p>}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStep("details")}
                        className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold uppercase tracking-wider hover:bg-secondary"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={reserve}
                        className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold uppercase tracking-wider text-primary-foreground disabled:opacity-50"
                      >
                        {submitting ? "Reserving…" : "Reserve"}
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      Reservations stay <strong>Pending</strong> until the ZONÉ team confirms your payment. Nothing is marked paid automatically.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-foreground">
              <Ticket className="h-3.5 w-3.5 text-primary" /> {types.length} categories
            </p>
            <p className="mt-2">All times shown in {timezone}.</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
