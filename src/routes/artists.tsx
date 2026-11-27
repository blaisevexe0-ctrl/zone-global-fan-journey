import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { artistsQuery } from "@/lib/queries";
import { artistDirectoryQuery, profileOf } from "@/lib/artist-profile";
import { Artwork, Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/artists")({
  head: () => meta("Artists", "Official ZONÉ BOY artist profiles."),
  component: Artists,
});

function Artists() {
  const match = useMatchRoute();
  const { data, isLoading, isError } = useQuery(artistsQuery);
  const directory = useQuery(artistDirectoryQuery);
  if (match({ to: "/artists/$id", fuzzy: true })) return <Outlet />;

  const dir = directory.data ?? {};
  // Archived artists stay in the database but are hidden from visitors.
  const roster = (data ?? []).filter((a) => !profileOf(dir, a["id"]).archived);

  return (
    <>
      <PageHeader eyebrow="CM ENTERTAINMENT" title="Artists" subtitle="Official member profiles, published by the agency." />
      <Container>
        {isLoading ? (
          <Loading />
        ) : isError ? (
          <Empty title="Artists could not be loaded" body="Please refresh the page to try again." />
        ) : roster.length === 0 ? (
          <Empty title="Profiles coming soon" body="Official member profiles will be published here by CM ENTERTAINMENT." />
        ) : (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {roster.map((a) => {
              const prof = profileOf(dir, a["id"]);
              const label = [prof.artist_type, a["position"]].filter(Boolean).join(" · ");
              return (
                <Link key={a["id"]} to="/artists/$id" params={{ id: String(a["id"]) }} className="group">
                  <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border">
                    <Artwork src={a["profile_image"]} alt={a["name"]} className="transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <p className="mt-3 font-display font-bold uppercase">{a["stage_name"] || a["name"]}</p>
                  {label && <p className="text-xs text-muted-foreground">{label}</p>}
                  {prof.agency && <p className="text-[11px] uppercase tracking-widest text-muted-foreground/70">{prof.agency}</p>}
                </Link>
              );
            })}
          </div>
        )}
      </Container>
    </>
  );
}
