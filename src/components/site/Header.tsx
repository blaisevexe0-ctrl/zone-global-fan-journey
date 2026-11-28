import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, ShoppingBag, User, ChevronDown, LayoutDashboard } from "lucide-react";
import { useEffect, useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { useIsAdmin, useUser } from "@/lib/auth";
import { supabase } from "@/lib/db";

export const NAV: { label: string; to?: string; items?: { label: string; to: string }[] }[] = [
  { label: "Home", to: "/" },
  { label: "About", items: [{ label: "CM Entertainment", to: "/about" }, { label: "About ZONÉ", to: "/zone" }, { label: "Artists", to: "/artists" }] },
  { label: "Music", items: [{ label: "All Music", to: "/music" }, { label: "Albums", to: "/albums" }, { label: "Mini Albums", to: "/mini-albums" }, { label: "Singles", to: "/singles" }, { label: "Discography", to: "/discography" }, { label: "Music Videos", to: "/music-videos" }] },
  { label: "News", items: [{ label: "News", to: "/news" }, { label: "Announcements", to: "/announcements" }] },
  { label: "Tour", items: [{ label: "World Tour", to: "/world-tour" }, { label: "Events", to: "/events" }, { label: "Schedules", to: "/schedules" }, { label: "Ticketing", to: "/ticketing" }] },
  { label: "Shop", to: "/shop" },
  { label: "Membership", items: [{ label: "Membership", to: "/membership" }, { label: "Official Fanclub", to: "/fanclub" }] },
  { label: "My Account", to: "/account" },
  { label: "Community", items: [{ label: "Community", to: "/community" }, { label: "Fan Zone", to: "/fan-zone" }] },
];

// Every public section, flattened for the mobile drawer so nothing is buried
// inside a desktop-only dropdown.
export const MOBILE_NAV: { label: string; to?: string; items?: { label: string; to: string }[] }[] = [
  { label: "CM Entertainment", to: "/about" },
  { label: "About ZONÉ", to: "/zone" },
  { label: "Artists", to: "/artists" },
  { label: "Music", items: [{ label: "All Music", to: "/music" }, { label: "Albums", to: "/albums" }, { label: "Mini Albums", to: "/mini-albums" }, { label: "Singles", to: "/singles" }, { label: "Discography", to: "/discography" }, { label: "Music Videos", to: "/music-videos" }] },
  { label: "News", items: [{ label: "News", to: "/news" }, { label: "Announcements", to: "/announcements" }] },
  { label: "Tour", items: [{ label: "World Tour", to: "/world-tour" }, { label: "Events", to: "/events" }, { label: "Schedules", to: "/schedules" }, { label: "Ticketing", to: "/ticketing" }] },
  { label: "Shop", to: "/shop" },
  { label: "Membership", items: [{ label: "Membership", to: "/membership" }, { label: "Official Fanclub", to: "/fanclub" }] },
  { label: "Community", items: [{ label: "Community", to: "/community" }, { label: "Fan Zone", to: "/fan-zone" }] },
  { label: "My Account", to: "/account" },
];

export function Header() {
  const { count } = useCart();
  const user = useUser();
  const admin = useIsAdmin();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const close = () => setOpen(false);

  // Close the drawer on navigation (link clicks, back button, or programmatic).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Open the drawer with the group containing the current page already expanded.
  useEffect(() => {
    if (!open) return;
    const current = MOBILE_NAV.find((n) =>
      n.items?.some((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)),
    );
    setExpanded(current?.label ?? null);
  }, [open, pathname]);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="shrink-0 font-display text-lg font-black tracking-[0.2em] text-chrome">ZONÉ</Link>
        <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) =>
            n.to ? (
              <Link key={n.label} to={n.to} className="rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }} activeOptions={{ exact: n.to === "/" }}>{n.label}</Link>
            ) : (
              <DropdownMenu key={n.label}>
                <DropdownMenuTrigger className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground outline-hidden transition-colors hover:text-foreground">
                  {n.label} <ChevronDown className="h-3 w-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="min-w-48">
                  {n.items!.map((i) => (
                    <DropdownMenuItem key={i.to} asChild><Link to={i.to}>{i.label}</Link></DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Link to="/cart" className="relative rounded-md p-2 text-muted-foreground hover:text-foreground" aria-label="Shopping cart">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{count}</span>}
          </Link>
          {admin.data && (
            <Link to="/admin" className="hidden rounded-md p-2 text-muted-foreground hover:text-foreground sm:block" aria-label="Admin dashboard"><LayoutDashboard className="h-5 w-5" /></Link>
          )}
          {user.data ? (
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-md p-2 text-muted-foreground outline-hidden hover:text-foreground" aria-label="Account menu"><User className="h-5 w-5" /></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild><Link to="/account">My account</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/account" search={{ tab: "orders" }}>My orders</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/account" search={{ tab: "reservations" }}>My reservations</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/account" search={{ tab: "tickets" }}>Ticket wallet</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/account" search={{ tab: "settings" }}>Account settings</Link></DropdownMenuItem>
                {admin.data && <DropdownMenuItem asChild><Link to="/admin">Admin dashboard</Link></DropdownMenuItem>}
                <DropdownMenuItem onSelect={signOut}>Log out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-1">
              <Link to="/auth" className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold uppercase tracking-widest hover:bg-accent">Sign in</Link>
              <Link to="/auth" search={{ mode: "up" }} className="hidden rounded-md bg-primary px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-foreground hover:opacity-90 sm:block">Register</Link>
            </div>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="rounded-md p-2 lg:hidden" aria-label="Open menu" data-mobile-menu-trigger><Menu className="h-5 w-5" /></SheetTrigger>
            <SheetContent side="right" className="flex h-full w-[88vw] max-w-sm flex-col gap-0 p-0">
              <SheetHeader className="shrink-0 border-b border-border px-5 py-4 text-left">
                <SheetTitle className="font-display tracking-[0.2em]">ZONÉ</SheetTitle>
              </SheetHeader>
              <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2 pb-[calc(1rem+env(safe-area-inset-bottom))]" aria-label="Mobile">
                <ul className="flex flex-col">
                  {MOBILE_NAV.map((n) => {
                    if (n.to) {
                      return (
                        <li key={n.label}>
                          <Link
                            to={n.to}
                            onClick={close}
                            className="block rounded-md px-3 py-2.5 font-display text-sm font-semibold uppercase tracking-widest text-foreground hover:bg-accent"
                            activeProps={{ className: "text-chrome" }}
                            activeOptions={{ exact: n.to === "/" }}
                          >
                            {n.label}
                          </Link>
                        </li>
                      );
                    }
                    const isOpen = expanded === n.label;
                    return (
                      <li key={n.label}>
                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : n.label)}
                          aria-expanded={isOpen}
                          aria-controls={`mobile-group-${n.label.replace(/\s+/g, "-").toLowerCase()}`}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2.5 text-left font-display text-sm font-semibold uppercase tracking-widest text-foreground hover:bg-accent"
                        >
                          <span>{n.label}</span>
                          <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                        </button>
                        {isOpen && (
                          <ul id={`mobile-group-${n.label.replace(/\s+/g, "-").toLowerCase()}`} className="mb-1 ml-4 border-l border-border/70 pl-2">
                            {n.items!.map((i) => (
                              <li key={i.to}>
                                <Link
                                  to={i.to}
                                  onClick={close}
                                  className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                                  activeProps={{ className: "text-foreground" }}
                                >
                                  {i.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 border-t border-border pt-3">
                  <Link to="/contact" onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">Contact</Link>
                  <Link to="/faq" onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">FAQ</Link>
                  {admin.data && <Link to="/admin" onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">Admin dashboard</Link>}
                  {user.data ? (
                    <Link to="/account" onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">My account</Link>
                  ) : (
                    <>
                      <Link to="/auth" onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">Sign in</Link>
                      <Link to="/auth" search={{ mode: "up" }} onClick={close} className="block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground">Create account</Link>
                    </>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
