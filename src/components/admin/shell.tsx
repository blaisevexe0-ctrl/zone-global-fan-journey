import { useEffect, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Disc3,
  Download,
  FileText,
  Globe2,
  History,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Mic2,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useUser, SUPER_ADMIN_EMAIL } from "@/lib/auth";
import { errMsg } from "@/lib/db";
import { cn } from "@/lib/utils";
import { Button, TextInput } from "./ui";

export const ADMIN_NAV = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
  { label: "World Tour Management", to: "/admin/tour", icon: Globe2 },
  { label: "Countries and Cities", to: "/admin/locations", icon: MapPin },
  { label: "Concert Venues", to: "/admin/venues", icon: Building2 },
  { label: "Events Management", to: "/admin/events", icon: CalendarDays },
  { label: "Ticket Management", to: "/admin/tickets", icon: Ticket },
  { label: "Reservations", to: "/admin/reservations", icon: ClipboardList },
  { label: "Customer Management", to: "/admin/customers", icon: Users },
  { label: "Payment Management", to: "/admin/payments", icon: CreditCard },
  { label: "Merchandise Shop", to: "/admin/merch", icon: ShoppingBag },
  { label: "Digital Merchandise", to: "/admin/digital", icon: Download },
  { label: "Membership Management", to: "/admin/membership", icon: BadgeCheck },
  { label: "Artists Management", to: "/admin/artists", icon: Mic2 },
  { label: "Music Releases", to: "/admin/releases", icon: Disc3 },
  { label: "Announcements", to: "/admin/announcements", icon: Megaphone },
  { label: "Community Management", to: "/admin/community", icon: Users },
  { label: "Notifications", to: "/admin/notifications", icon: Megaphone },
  { label: "Website Content", to: "/admin/content", icon: FileText },
  { label: "Activity Logs", to: "/admin/logs", icon: History },
  { label: "Admin Settings", to: "/admin/settings", icon: Settings },
  { label: "My Account", to: "/admin/account", icon: UserRound },
];

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const router = useRouter();

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      await router.invalidate();
    } catch (signInError) {
      setError(errMsg(signInError));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!email.trim()) {
      setError("Enter your administrator email first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetError) throw resetError;
      setSent(true);
    } catch (resetError) {
      setError(errMsg(resetError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08070b] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-white/50">CM Entertainment</p>
          <h1 className="mt-2 font-display text-4xl font-black uppercase tracking-tight text-white">ZONÉ</h1>
          <p className="mt-2 text-xs uppercase tracking-[0.3em] text-white/40">Admin Control Room</p>
        </div>
        <form onSubmit={signIn} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl backdrop-blur">
          <div className="flex items-center gap-2 text-white/70">
            <Lock className="h-4 w-4" />
            <h2 className="text-sm font-semibold uppercase tracking-wider">Administrator sign in</h2>
          </div>
          <label className="block space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Email</span>
            <TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" placeholder="admin@cm-entertainment.com" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Password</span>
            <TextInput type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" placeholder="••••••••" />
          </label>
          {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-300">{error}</p>}
          {sent && <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">Password reset email sent. Check your inbox.</p>}
          <Button type="submit" busy={busy} disabled={!email || !password}>Sign in to dashboard</Button>
          <div className="flex items-center justify-between text-xs text-white/50">
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 hover:text-white">
              <Mail className="h-3.5 w-3.5" /> Forgot password
            </button>
            <Link to="/" className="hover:text-white">Back to website</Link>
          </div>
        </form>
        <p className="mt-6 flex items-start gap-2 text-center text-[11px] leading-relaxed text-white/40">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Access is restricted to Supabase accounts holding the <code className="text-white/60">admin</code> role. Request access from{" "}
            <span className="text-white/60">{SUPER_ADMIN_EMAIL}</span>.
          </span>
        </p>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const user = useUser();
  const admin = useIsAdmin();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (user.isLoading || (user.data && admin.isLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08070b] text-white/60">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying administrator session…
      </div>
    );
  }

  if (!user.data) return <LoginScreen />;

  if (!admin.data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08070b] px-4">
        <div className="max-w-md space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-amber-400" />
          <h1 className="font-display text-xl font-bold uppercase text-white">Not an administrator</h1>
          <p className="text-sm text-white/60">
            You are signed in as <span className="text-white">{user.data.email}</span>, but this account has no admin role. Ask{" "}
            {SUPER_ADMIN_EMAIL} to grant access.
          </p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => supabase.auth.signOut().then(() => router.invalidate())}>Sign out</Button>
            <Button onClick={() => router.navigate({ to: "/" })}>Back to website</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08070b] text-foreground">
      {/* mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-[#08070b]/95 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-white/15 p-2 text-white/80" aria-label="Open admin menu">
          <Menu className="h-4 w-4" />
        </button>
        <span className="font-display text-sm font-bold uppercase tracking-[0.3em] text-white">ZONÉ Admin</span>
        <span className="h-8 w-8 rounded-full bg-white/10" aria-hidden />
      </div>

      <div className="flex">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 w-72 shrink-0 overflow-y-auto border-r border-white/10 bg-[#0b0a10] px-3 py-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="mb-5 flex items-center justify-between px-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-white/40">CM Entertainment</p>
              <p className="font-display text-2xl font-black uppercase tracking-tight text-white">ZONÉ</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-white/50 lg:hidden" aria-label="Close menu">
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-0.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const activeItem = item.to === "/admin" ? pathname === "/admin" || pathname === "/admin/" : pathname.startsWith(item.to);
              return (
                <a
                  key={item.to}
                  href={item.to}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                    activeItem ? "bg-white text-[#08070b]" : "text-white/65 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
            <p className="px-3 text-[10px] uppercase tracking-wider text-white/35">Signed in</p>
            <p className="truncate px-3 text-xs text-white/70">{user.data.email}</p>
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                await router.invalidate();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-red-300 transition hover:bg-red-500/15"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
            <a href="/" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-white/50 hover:bg-white/10 hover:text-white">
              <Globe2 className="h-4 w-4" /> View website
            </a>
          </div>
        </aside>

        {open && <button type="button" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} aria-label="Close overlay" />}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
