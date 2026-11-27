import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sb } from "@/lib/db";

export const homeQuery = {
  queryKey: ["site", "home"],
  queryFn: async () => {
    const { data } = await sb.from("site_settings").select("payload").eq("key", "home").maybeSingle();
    return (data?.payload ?? {}) as Record<string, any>;
  },
};

export function Footer() {
  const { data } = useQuery(homeQuery);
  const socials = Object.entries((data?.["socials"] ?? {}) as Record<string, string>).filter(([, v]) => v);
  const col = (title: string, links: [string, string][]) => (
    <div>
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">{title}</p>
      <ul className="space-y-2 text-sm">{links.map(([l, to]) => <li key={to}><Link to={to} className="hover:text-chrome">{l}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="mt-20 border-t border-border bg-card/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <p className="font-display text-2xl font-black tracking-[0.2em] text-chrome">ZONÉ</p>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">The official ZONÉ BOY global portal by CM ENTERTAINMENT. Your world, your ZONÉ.</p>
          {socials.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-3">{socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noreferrer" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground">{k}</a>)}</div>
          ) : <p className="mt-4 text-xs text-muted-foreground">Official social links will appear here once added by the admin.</p>}
        </div>
        {col("Explore", [["World Tour", "/world-tour"], ["Ticketing", "/ticketing"], ["Shop", "/shop"], ["Music", "/music"]])}
        {col("Fans", [["Membership", "/membership"], ["Fanclub", "/fanclub"], ["Community", "/community"], ["News", "/news"]])}
        {col("Support", [["Contact", "/contact"], ["FAQ", "/faq"], ["Terms", "/terms"], ["Privacy", "/privacy"]])}
      </div>
      <div className="border-t border-border py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} CM ENTERTAINMENT. All rights reserved.</div>
    </footer>
  );
}
