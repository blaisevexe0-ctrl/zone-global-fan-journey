import { ArrowUpRight } from "lucide-react";
import type { SocialLink } from "@/lib/social-links";

/**
 * Clickable cards for every official profile added in the dashboard.
 * Renders the previous placeholder when no links are published yet.
 */
export function SocialLinks({ links, className = "" }: { links: SocialLink[]; className?: string }) {
  if (links.length === 0) {
    return (
      <p className="mt-4 text-xs text-muted-foreground">
        Official social links will appear here once added by the admin.
      </p>
    );
  }

  return (
    <ul aria-label="Official social links" className={`mt-4 grid gap-2 sm:grid-cols-2 ${className}`}>
      {links.map((link) => (
        <li key={link.url}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card/40 px-4 py-3 transition-colors hover:border-chrome hover:bg-accent"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
                {link.platform}
              </span>
              {link.handle && (
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{link.handle}</span>
              )}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
