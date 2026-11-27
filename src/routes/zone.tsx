import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/zone")({
  head: () => meta("About ZONÉ", "ZONÉ BOY — your world, your ZONÉ."),
  component: () => (
    <>
      <PageHeader eyebrow="The group" title="About ZONÉ" subtitle="ZONÉ BOY — your world, your ZONÉ." />
      <Container className="prose-zone max-w-3xl space-y-6 text-muted-foreground">
        <p>ZONÉ BOY is the artist group of CM ENTERTAINMENT, currently on WORLD TOUR 2026 [ECLIPSE: ZERO].</p>
        <p>Official member profiles, biographies and discography are published by the agency in the Artists and Music sections as they are released.</p>
        <div className="flex flex-wrap gap-3 pt-2"><Link to="/artists" className="underline">Member profiles</Link><Link to="/discography" className="underline">Discography</Link><Link to="/world-tour" className="underline">World Tour</Link></div>
      </Container>
    </>
  ),
});
void Link;
