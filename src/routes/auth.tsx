import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Loader2, Lock, Mail, ShieldCheck, UserRound } from "lucide-react";
import { PageHeader, Container } from "@/components/site/ui";
import { supabase, sb, errMsg } from "@/lib/db";
import { useAuthListener, useIsAdmin, useUser, homeFor } from "@/lib/auth";
import { meta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => meta("Account", "Sign in, create your ZONÉ account or recover your password."),
  validateSearch: (search: Record<string, unknown>): { mode?: string; next?: string } => ({
    ...(typeof search["mode"] === "string" ? { mode: search["mode"] } : {}),
    ...(typeof search["next"] === "string" ? { next: search["next"] } : {}),
  }),
  component: AuthPage,
});

type Mode = "in" | "up" | "forgot" | "verify";

const FIELD =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const LABEL = "mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground";
const PRIMARY =
  "w-full rounded-lg bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground transition hover:opacity-90 disabled:opacity-60";

function AuthPage() {
  const search = Route.useSearch();
  useAuthListener();
  const user = useUser();
  const admin = useIsAdmin();

  const [mode, setMode] = useState<Mode>(search.mode === "up" ? "up" : "in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState("");

  const next = search.next && search.next.startsWith("/") ? search.next : null;

  async function finishSignIn(target?: string) {
    let destination = target ?? next;
    if (!destination) {
      const { data: isAdmin } = await sb.rpc("is_admin");
      destination = homeFor(Boolean(isAdmin));
    }
    window.location.assign(destination);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      if (!email.trim()) return void setError("Enter the email address on your account.");
      setBusy(true);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (resetError) return void setError(errMsg(resetError));
      setNotice(
        `If an account exists for ${email.trim()}, a password reset link is on its way. Open it on this device to set a new password.`,
      );
      return;
    }

    if (mode === "up") {
      if (fullName.trim().length < 2) return void setError("Please enter your full name.");
      if (password.length < 8) return void setError("Use at least 8 characters for your password.");
      if (password !== confirm) return void setError("The two passwords do not match.");
      setBusy(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/account`,
          data: { full_name: fullName.trim() },
        },
      });
      setBusy(false);
      if (signUpError) return void setError(errMsg(signUpError));
      if (data.user && (data.user.identities ?? []).length === 0) {
        return void setError("An account already exists for this email. Sign in instead, or reset your password.");
      }
      if (!data.session) {
        setPendingEmail(email.trim().toLowerCase());
        setMode("verify");
        return;
      }
      await finishSignIn("/account");
      return;
    }

    if (!email.trim() || !password) return void setError("Enter your email and password.");
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setBusy(false);
    if (signInError) {
      const message = errMsg(signInError);
      setError(
        /confirm/i.test(message)
          ? "Please confirm your email address first. Check your inbox for the verification link."
          : message,
      );
      return;
    }
    await finishSignIn();
  }

  async function resendVerification() {
    if (!pendingEmail) return;
    setBusy(true);
    setError(null);
    const { error: resendError } = await supabase.auth.resend({ type: "signup", email: pendingEmail });
    setBusy(false);
    if (resendError) return void setError(errMsg(resendError));
    setNotice("Verification email sent again. Please check your inbox and spam folder.");
  }

  async function google() {
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${next ?? "/account"}` },
    });
    if (oauthError) setError(`Google sign-in is not available right now: ${errMsg(oauthError)}`);
  }

  async function signOut() {
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    window.location.assign("/auth");
  }

  if (user.isLoading) {
    return (
      <Container className="py-20">
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking your session…
        </p>
      </Container>
    );
  }

  if (user.data) {
    const name =
      (user.data.user_metadata?.["full_name"] as string | undefined) ?? user.data.email?.split("@")[0] ?? "ZONÉ fan";
    return (
      <>
        <PageHeader eyebrow="Account" title="You are signed in" subtitle="Your session is active on this device." />
        <Container className="max-w-xl">
          <div className="rounded-xl border border-border bg-card/50 p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 text-primary">
                <UserRound className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold uppercase">{name}</p>
                <p className="truncate text-sm text-muted-foreground">{user.data.email}</p>
              </div>
            </div>
            <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">
              {admin.data ? "Administrator account" : "Customer account"}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/account" className="rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                My account
              </Link>
              {admin.data && (
                <Link to="/admin" className="rounded-lg border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest">
                  Admin dashboard
                </Link>
              )}
              <button type="button" onClick={signOut} disabled={busy} className="rounded-lg border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-destructive">
                Log out
              </button>
            </div>
          </div>
        </Container>
      </>
    );
  }

  const title = mode === "up" ? "Create your account" : mode === "forgot" ? "Reset your password" : mode === "verify" ? "Verify your email" : "Sign in";

  return (
    <>
      <PageHeader
        eyebrow="My account"
        title={title}
        subtitle="One account for tickets, orders, membership and fanclub access."
      />
      <Container className="max-w-md">
        {mode === "verify" ? (
          <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
            <Mail className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-3 font-display text-lg font-bold uppercase">Check your inbox</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We sent a verification link to <span className="text-foreground">{pendingEmail}</span>. Open it to activate
              your ZONÉ account, then sign in.
            </p>
            {notice ? <p className="mt-3 rounded-md border border-primary/40 bg-primary/10 p-2.5 text-xs">{notice}</p> : null}
            {error ? <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">{error}</p> : null}
            <div className="mt-5 space-y-2">
              <button type="button" onClick={resendVerification} disabled={busy} className={PRIMARY}>
                {busy ? "Sending…" : "Resend verification email"}
              </button>
              <button type="button" onClick={() => { setMode("in"); setError(null); setNotice(null); }} className="w-full rounded-lg border border-border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest">
                Back to sign in
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="rounded-xl border border-border bg-card/50 p-6">
            {mode !== "forgot" && (
              <>
                <button type="button" onClick={google} className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest hover:bg-secondary">
                  <GoogleMark /> Continue with Google
                </button>
                <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}

            <div className="space-y-3">
              {mode === "up" && (
                <label className="block">
                  <span className={LABEL}>Full name</span>
                  <input className={FIELD} value={fullName} onChange={(event) => setFullName(event.target.value)} required autoComplete="name" placeholder="Your name" />
                </label>
              )}
              <label className="block">
                <span className={LABEL}>Email</span>
                <input className={FIELD} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" placeholder="you@email.com" />
              </label>
              {mode !== "forgot" && (
                <label className="block">
                  <span className={LABEL}>Password</span>
                  <input className={FIELD} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={mode === "up" ? "new-password" : "current-password"} placeholder="At least 8 characters" />
                </label>
              )}
              {mode === "up" && (
                <label className="block">
                  <span className={LABEL}>Confirm password</span>
                  <input className={FIELD} type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} autoComplete="new-password" placeholder="Repeat your password" />
                </label>
              )}
            </div>

            {error ? <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">{error}</p> : null}
            {notice ? <p className="mt-4 rounded-md border border-primary/40 bg-primary/10 p-2.5 text-xs">{notice}</p> : null}

            <button type="submit" disabled={busy} className={cn(PRIMARY, "mt-4")}>
              {busy ? "Please wait…" : mode === "up" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
            </button>

            <div className="mt-4 flex flex-col gap-2 text-center text-xs text-muted-foreground">
              {mode === "in" ? (
                <>
                  <button type="button" onClick={() => { setMode("up"); setError(null); setNotice(null); }} className="hover:text-foreground">
                    New here? Create an account
                  </button>
                  <button type="button" onClick={() => { setMode("forgot"); setError(null); setNotice(null); }} className="hover:text-foreground">
                    Forgot your password?
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => { setMode("in"); setError(null); setNotice(null); }} className="hover:text-foreground">
                  Back to sign in
                </button>
              )}
            </div>
          </form>
        )}

        <div className="mt-6 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
          <p className="flex items-start gap-1.5"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Secure Supabase authentication</p>
          <p className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Your records stay private</p>
          <p className="flex items-start gap-1.5"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> Admin access is role-verified</p>
        </div>
      </Container>
    </>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.7l4-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.5 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  );
}
