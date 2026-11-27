import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-hero-glow">
      <div className="absolute inset-0 grain opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{eyebrow}</p>}
        <h1 className="animate-rise text-3xl font-bold uppercase text-chrome sm:text-5xl md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-7xl px-4 py-12 sm:px-6", className)}>{children}</div>;
}

export function SectionTitle({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{eyebrow}</p>}
        <h2 className="truncate text-xl font-bold uppercase sm:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
      <p className="font-display text-sm font-semibold uppercase tracking-widest">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return <div className="py-16 text-center text-sm uppercase tracking-widest text-muted-foreground">{label}…</div>;
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "open" | "soon" | "closed" }) {
  return (
    <span className={cn(
      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
      tone === "open" && "border-success/40 bg-success/10 text-success",
      tone === "soon" && "border-warning/40 bg-warning/10 text-warning",
      tone === "closed" && "border-destructive/40 bg-destructive/10 text-destructive",
      tone === "default" && "border-border bg-secondary text-secondary-foreground",
    )}>{children}</span>
  );
}

export function Artwork({ src, alt, label, className }: { src?: string | null; alt: string; label?: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={cn("h-full w-full object-cover", className)} />;
  return (
    <div className={cn("relative flex h-full w-full items-center justify-center overflow-hidden bg-hero-glow", className)} role="img" aria-label={alt}>
      <div className="absolute inset-0 grain" />
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-chrome opacity-20 blur-2xl" />
      <span className="relative px-4 text-center font-display text-sm font-bold uppercase tracking-widest text-chrome">{label ?? alt}</span>
    </div>
  );
}
