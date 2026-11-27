import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sb, errMsg } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, Badge, SectionTitle } from "@/components/site/ui";
import { money } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/membership")({
  head: () => meta("Membership", "Join Z-ONE Royal VIP or the Official Fanclub for presale access and member-only benefits."),
  component: MembershipPage,
});

const STATUS_TONE: Record<string, "open" | "soon" | "closed" | "default"> = {
  Approved: "open",
  Pending: "soon",
  Rejected: "closed",
};

function MembershipPage() {
  const client = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [planId, setPlanId] = useState("");
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void sb.auth.getUser().then((res: { data: { user: { id: string } | null } }) => {
      if (alive) setUserId(res.data.user?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const plans = useQuery({
    queryKey: ["membership-plans"],
    queryFn: () => q<Row[]>(sb.from("membership_plans").select("*").eq("active", true).order("sort_order")),
  });

  const mine = useQuery({
    queryKey: ["my-memberships", userId],
    enabled: !!userId,
    queryFn: () => q<Row[]>(sb.from("membership_applications").select("*").eq("user_id", userId).order("created_at", { ascending: false })),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!userId) {
      setError("Please sign in to apply for membership.");
      return;
    }
    if (!planId) {
      setError("Please choose a membership plan.");
      return;
    }
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    setBusy(true);
    const { error: insertError } = await sb.from("membership_applications").insert({
      user_id: userId,
      plan_id: planId,
      full_name: fullName.trim(),
      country: country.trim() || null,
      birth_year: birthYear.trim() || null,
      note: note.trim() || null,
      status: "Pending",
    });
    setBusy(false);
    if (insertError) {
      setError(errMsg(insertError));
      return;
    }
    setMessage("Application submitted. CM ENTERTAINMENT will review it and issue your member code once approved.");
    setFullName("");
    setCountry("");
    setBirthYear("");
    setNote("");
    setPlanId("");
    void client.invalidateQueries({ queryKey: ["my-memberships"] });
  }

  return (
    <>
      <PageHeader
        eyebrow="Membership"
        title="Official Membership"
        subtitle="Verified membership with presale access, member-only drops and an official member code."
      />
      <Container>
        {plans.isLoading ? (
          <Loading label="Loading membership plans" />
        ) : (plans.data ?? []).length === 0 ? (
          <Empty title="No membership plans are open" body="Plans appear here as soon as CM ENTERTAINMENT publishes them." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {(plans.data ?? []).map((plan) => {
              const benefits = Array.isArray(plan["benefits"]) ? (plan["benefits"] as string[]) : [];
              return (
                <div key={String(plan["id"])} className="rounded-lg border border-border bg-card/40 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold uppercase tracking-wide">{String(plan["name"] ?? "Membership")}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{String(plan["description"] ?? "")}</p>
                    </div>
                    <p className="whitespace-nowrap font-display text-lg">{money(plan["price"], String(plan["currency"] ?? "PHP"))}</p>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {benefits.map((b) => (
                      <li key={b} className="flex gap-2 text-muted-foreground">
                        <span aria-hidden className="text-primary">✓</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[11px] uppercase tracking-widest text-muted-foreground">
                    Valid {String(plan["duration_days"] ?? 365)} days
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPlanId(String(plan["id"]));
                      setMessage(null);
                      setError(null);
                      document.getElementById("membership-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className="mt-4 w-full rounded-md bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                  >
                    Apply for this plan
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div id="membership-form" className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <form onSubmit={submit} className="rounded-lg border border-border p-5">
            <SectionTitle title="Membership application" eyebrow="Join" />
            {!userId ? (
              <div className="rounded-md border border-border bg-card/40 p-4 text-sm">
                <p className="text-muted-foreground">Sign in with your account to submit a membership application.</p>
                <Link to="/auth" className="mt-3 inline-block rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                  Sign in
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block text-sm">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Plan</span>
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    required
                    className="w-full rounded-md border border-border bg-background px-3 py-2"
                  >
                    <option value="">Select a plan</option>
                    {(plans.data ?? []).map((plan) => (
                      <option key={String(plan["id"])} value={String(plan["id"])}>
                        {String(plan["name"] ?? "Membership")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Full name</span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    className="w-full rounded-md border border-border bg-background px-3 py-2"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Country</span>
                    <input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Philippines"
                      className="w-full rounded-md border border-border bg-background px-3 py-2"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Birth year</span>
                    <input
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      inputMode="numeric"
                      placeholder="2004"
                      className="w-full rounded-md border border-border bg-background px-3 py-2"
                    />
                  </label>
                </div>
                <label className="block text-sm">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Note (optional)</span>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full rounded-md border border-border bg-background px-3 py-2"
                  />
                </label>

                {error ? <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
                {message ? <p className="rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">{message}</p> : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-md bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
                >
                  {busy ? "Submitting…" : "Submit application"}
                </button>
              </div>
            )}
          </form>

          <aside className="rounded-lg border border-border p-5">
            <SectionTitle title="My membership" eyebrow="Status" />
            {!userId ? (
              <p className="text-sm text-muted-foreground">Sign in to see your applications.</p>
            ) : mine.isLoading ? (
              <Loading label="Loading your membership" />
            ) : (mine.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">You have not applied for membership yet.</p>
            ) : (
              <ul className="space-y-3">
                {(mine.data ?? []).map((app) => {
                  const status = String(app["status"] ?? "Pending");
                  return (
                    <li key={String(app["id"])} className="rounded-md border border-border/70 p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{String(app["full_name"] ?? "")}</span>
                        <Badge tone={STATUS_TONE[status] ?? "default"}>{status}</Badge>
                      </div>
                      {app["member_code"] ? (
                        <p className="mt-2 font-mono text-xs tracking-widest">{String(app["member_code"])}</p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">Member code is issued after approval.</p>
                      )}
                      {app["admin_note"] ? <p className="mt-2 text-xs text-muted-foreground">{String(app["admin_note"])}</p> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      </Container>
    </>
  );
}
