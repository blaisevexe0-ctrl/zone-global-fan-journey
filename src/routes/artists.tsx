import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { artistsQuery } from "@/lib/queries";
import { Artwork, Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/artists")({
  head: () => meta("Artists", "Official ZONÉ BOY member profiles."),
  component: Artists,
});

function Artists() {
  const match = useMatchRoute();
  const { data, isLoading } = useQuery(artistsQuery);
  if (match({ to: "/artists/$id", fuzzy: true })) return <Outlet />;
  return (
    <>
      <PageHeader eyebrow="CM ENTERTAINMENT" title="Artists" subtitle="Official member profiles, published by the agency." />
      <Container>
        {isLoading ? <Loading /> : !data?.length ? <Empty title="Profiles coming soon" body="Official member profiles will be published here by CM ENTERTAINMENT." /> : (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {data.map((a) => (
              <Link key={a["id"]} to="/artists/$id" params={{ id: String(a["id"]) }} className="group">
                <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border"><Artwork src={a["profile_image"]} alt={a["name"]} className="transition-transform duration-500 group-hover:scale-105" /></div>
                <p className="mt-3 font-display font-bold uppercase">{a["stage_name"] || a["name"]}</p>
                {a["position"] && <p className="text-xs text-muted-foreground">{a["position"]}</p>}
              </Link>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
