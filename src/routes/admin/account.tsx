import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Globe2, LayoutDashboard, ShieldCheck, Users } from "lucide-react";
import { EmailForm, PasswordForm, ProfileEditor, SignOutCard, Avatar } from "@/components/account/AccountForms";
import { useIsAdmin, useProfile, useUser, SUPER_ADMIN_EMAIL } from "@/lib/auth";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/admin/account")({
  head: () => meta("Admin account", "Your ZONÉ administrator profile and credentials."),
  component: AdminAccountPage,
});

function AdminAccountPage() {
  const user = useUser();
  const admin = useIsAdmin();
  const profile = useProfile();
  const email = user.data?.email ?? "";

  return (
    <div className="space-y-6 text-white">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/40">Admin settings</p>
        <h1 className="mt-1 font-display text-2xl font-black uppercase tracking-tight">My account</h1>
        <p className="mt-1 text-sm text-white/60">
          Your administrator profile, sign-in credentials and session for the ZONÉ control room.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <Avatar
          name={profile.data?.full_name as string | undefined}
          email={email}
          url={profile.data?.avatar_url as string | undefined}
          size={64}
        />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold uppercase">
            {(profile.data?.full_name as string | undefined) || email.split("@")[0] || "Administrator"}
          </p>
          <p className="truncate text-xs text-white/60">{email}</p>
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="h-3 w-3" /> {admin.data ? "Administrator role verified" : "Role check unavailable"}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest hover:bg-white/10">
            <LayoutDashboard className="h-3.5 w-3.5" /> Control room
          </Link>
          <Link to="/account" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest hover:bg-white/10">
            <Users className="h-3.5 w-3.5" /> Customer view
          </Link>
          <a href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest hover:bg-white/10">
            <Globe2 className="h-3.5 w-3.5" /> Website
          </a>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="[&_form]:border-white/10 [&_form]:bg-white/[0.03] [&_h3]:text-white [&_p]:text-white/60">
            <ProfileEditor userId={String(user.data?.id ?? "")} email={email} />
          </div>
          <div className="[&_form]:border-white/10 [&_form]:bg-white/[0.03] [&_h3]:text-white [&_p]:text-white/60">
            <PasswordForm />
          </div>
        </div>

        <div className="space-y-5">
          <div className="[&_form]:border-white/10 [&_form]:bg-white/[0.03] [&_h3]:text-white [&_p]:text-white/60">
            <EmailForm currentEmail={email} />
          </div>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest">
              <BadgeCheck className="h-4 w-4 text-emerald-400" /> Privileges
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs text-white/60">
              <li>Full access to every section of the admin dashboard.</li>
              <li>Manage artists, music, news, tours, events and schedules.</li>
              <li>Manage products, orders, payments, memberships and customers.</li>
              <li>Manage website content, announcements and activity logs.</li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-white/40">
              Administrator rights come from the <code className="text-white/60">admin</code> role in your Supabase
              project, not from this page. Only {SUPER_ADMIN_EMAIL} can grant or revoke that role.
            </p>
          </section>

          <div className="[&_div]:border-white/10 [&_div]:bg-white/[0.03] [&_h3]:text-white [&_p]:text-white/60">
            <SignOutCard />
          </div>
        </div>
      </div>
    </div>
  );
}
