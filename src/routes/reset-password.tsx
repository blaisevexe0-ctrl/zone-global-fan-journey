import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { PageHeader, Container } from "@/components/site/ui";
import { supabase, errMsg } from "@/lib/db";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/reset-password")({
  head: () => meta("Set a new password", "Choose a new password for your ZONÉ account."),
  component: ResetPasswordPage,
});

const FIELD = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const LABEL = "mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground";

function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setReady(true);
        setChecking(false);
      }
    });

    void supabase.auth.getSession().then(({ data: current }) => {
      if (!alive) return;
      if (current.session) setReady(true);
      setChecking(false);
    });

    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) return void setError("Use at least 8 characters for your new password.");
    if (password !== confirm) return void setError("The two passwords do not match.");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return void setError(errMsg(updateError));
    setDone(true);
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="Set a new password" subtitle="Choose a new password for your ZONÉ account." />
      <Container className="max-w-md">
        {checking ? (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Verifying your reset link…
          </p>
        ) : done ? (
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-6 text-center">
            <KeyRound className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-3 font-display text-lg font-bold uppercase">Password updated</h2>
            <p className="mt-2 text-sm text-muted-foreground">You can now sign in with your new password.</p>
            <a href="/auth" className="mt-5 inline-block rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
              Go to sign in
            </a>
          </div>
        ) : !ready ? (
          <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
            <h2 className="font-display text-lg font-bold uppercase">This reset link is not active</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Reset links expire after a short time. Request a new one from the sign-in page.
            </p>
            <Link to="/auth" search={{ mode: "forgot" }} className="mt-5 inline-block rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
              Request a new link
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="rounded-xl border border-border bg-card/50 p-6">
            <label className="block">
              <span className={LABEL}>New password</span>
              <input className={FIELD} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" />
            </label>
            <label className="mt-3 block">
              <span className={LABEL}>Confirm new password</span>
              <input className={FIELD} type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} autoComplete="new-password" />
            </label>
            {error ? <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">{error}</p> : null}
            <button type="submit" disabled={busy} className="mt-4 w-full rounded-lg bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60">
              {busy ? "Saving…" : "Save new password"}
            </button>
          </form>
        )}
      </Container>
    </>
  );
}
