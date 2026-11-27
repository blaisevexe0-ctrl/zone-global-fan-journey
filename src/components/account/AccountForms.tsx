import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Check, KeyRound, Loader2, LogOut, Mail, UserRound } from "lucide-react";
import { saveProfile, uploadAvatar, useProfile, useUser, type Profile } from "@/lib/auth";
import { supabase, errMsg } from "@/lib/db";
import { cn } from "@/lib/utils";

export const FIELD =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
export const LABEL = "mb-1 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground";
export const PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground transition hover:opacity-90 disabled:opacity-60";
export const OUTLINE =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest transition hover:bg-secondary disabled:opacity-60";

export function initials(name?: string | null, email?: string | null) {
  const source = (name ?? "").trim() || (email ?? "").trim();
  if (!source) return "Z";
  return source
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function Avatar({
  name,
  email,
  url,
  size = 44,
}: {
  name?: string | null | undefined;
  email?: string | null | undefined;
  url?: string | null | undefined;
  size?: number;
}) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/15 font-display font-bold uppercase text-primary"
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34) }}
      aria-hidden
    >
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : initials(name, email)}
    </span>
  );
}

function Status({ error, message }: { error?: string | null; message?: string | null }) {
  if (error) return <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">{error}</p>;
  if (message)
    return (
      <p className="mt-3 flex items-start gap-1.5 rounded-md border border-primary/40 bg-primary/10 p-2.5 text-xs">
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {message}
      </p>
    );
  return null;
}

/** Profile picture + display name + username, saved to public.profiles. */
export function ProfileEditor({ userId, email }: { userId: string; email?: string | null }) {
  const profile = useProfile();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const current = profile.data as Profile | undefined;

  useEffect(() => {
    if (!current) return;
    setFullName(String(current.full_name ?? ""));
    setUsername(String(current.username ?? ""));
    setAvatarUrl(current.avatar_url ? String(current.avatar_url) : null);
  }, [current?.id, current?.full_name, current?.username, current?.avatar_url]);

  async function pickFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError("Choose an image smaller than 6 MB.");
      return;
    }
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const url = await uploadAvatar(userId, file);
      setAvatarUrl(url);
      await saveProfile(userId, { avatar_url: url });
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      setMessage("Profile picture updated.");
    } catch (uploadError) {
      setError(errMsg(uploadError));
    } finally {
      setUploading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (fullName.trim().length > 80) return void setError("Keep your name under 80 characters.");
    setBusy(true);
    try {
      await saveProfile(userId, {
        full_name: fullName.trim() || null,
        username: username.trim() || null,
        avatar_url: avatarUrl,
      });
      await qc.invalidateQueries({ queryKey: ["profile", userId] });
      setMessage("Your profile details were saved.");
    } catch (saveError) {
      setError(errMsg(saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="rounded-xl border border-border bg-card/50 p-5">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest">
        <UserRound className="h-4 w-4 text-primary" /> Profile details
      </h3>

      <div className="mt-4 flex items-center gap-4">
        <Avatar name={fullName} email={email} url={avatarUrl} size={64} />
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={OUTLINE}>
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
            {uploading ? "Uploading…" : avatarUrl ? "Replace photo" : "Upload photo"}
          </button>
          <p className="mt-1.5 text-[11px] text-muted-foreground">JPG or PNG. Resized automatically.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>Full name</span>
          <input className={FIELD} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" />
        </label>
        <label className="block">
          <span className={LABEL}>Username</span>
          <input className={FIELD} value={username} onChange={(event) => setUsername(event.target.value)} placeholder="fanclub name" />
        </label>
        <label className="block sm:col-span-2">
          <span className={LABEL}>Email on account</span>
          <input className={cn(FIELD, "opacity-70")} value={email ?? ""} readOnly disabled />
        </label>
      </div>

      <Status error={error} message={message} />

      <button type="submit" disabled={busy || profile.isLoading} className={cn(PRIMARY, "mt-4")}>
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Save profile
      </button>
    </form>
  );
}

export function EmailForm({ currentEmail }: { currentEmail?: string | null }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const next = email.trim().toLowerCase();
    if (!next || next === (currentEmail ?? "").toLowerCase()) return void setError("Enter a different email address.");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ email: next }, { emailRedirectTo: `${window.location.origin}/account` });
    setBusy(false);
    if (updateError) return void setError(errMsg(updateError));
    setEmail("");
    setMessage(`Confirmation sent to ${next}. Your email changes after you open the link.`);
    await qc.invalidateQueries({ queryKey: ["me"] });
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-border bg-card/50 p-5">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest">
        <Mail className="h-4 w-4 text-primary" /> Change email
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">Current: {currentEmail ?? "—"}</p>
      <label className="mt-3 block">
        <span className={LABEL}>New email</span>
        <input className={FIELD} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="new@email.com" required />
      </label>
      <Status error={error} message={message} />
      <button type="submit" disabled={busy} className={cn(PRIMARY, "mt-4")}>
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Update email
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) return void setError("Use at least 8 characters.");
    if (password !== confirm) return void setError("The two passwords do not match.");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) return void setError(errMsg(updateError));
    setPassword("");
    setConfirm("");
    setMessage("Your password was changed.");
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-border bg-card/50 p-5">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest">
        <KeyRound className="h-4 w-4 text-primary" /> Change password
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>New password</span>
          <input className={FIELD} type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required autoComplete="new-password" />
        </label>
        <label className="block">
          <span className={LABEL}>Confirm password</span>
          <input className={FIELD} type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} required autoComplete="new-password" />
        </label>
      </div>
      <Status error={error} message={message} />
      <button type="submit" disabled={busy} className={cn(PRIMARY, "mt-4")}>
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Save password
      </button>
    </form>
  );
}

export function SignOutCard() {
  const qc = useQueryClient();
  const user = useUser();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    window.location.assign("/");
  }

  return (
    <div className="rounded-xl border border-border bg-card/50 p-5">
      <h3 className="font-display text-sm font-bold uppercase tracking-widest">Session</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Signed in as {user.data?.email ?? "your account"}. Sessions stay active after a page refresh on this device.
      </p>
      <button type="button" onClick={signOut} disabled={busy} className={cn(OUTLINE, "mt-3 text-destructive")}>
        <LogOut className="h-3.5 w-3.5" /> {busy ? "Signing out…" : "Log out of this device"}
      </button>
    </div>
  );
}
