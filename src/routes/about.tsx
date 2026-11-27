import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => meta("CM Entertainment", "The agency behind ZONÉ BOY, building a global stage for music, performance and fandom."),
  component: () => (
    <>
      <PageHeader eyebrow="About" title="CM Entertainment" subtitle="The agency behind ZONÉ BOY, building a global stage for music, performance and fandom." />
      <Container className="prose-zone max-w-3xl space-y-6 text-muted-foreground">
        <p>CM ENTERTAINMENT is the management and production company of ZONÉ BOY. We develop artists, produce music and performances, and connect fans worldwide through tours, membership and official merchandise.</p>
        <p>This official portal is the single trusted source for ZONÉ news, tour dates, ticketing, merchandise and membership. Information published here is managed directly by CM ENTERTAINMENT.</p>
        <div className="flex flex-wrap gap-3 pt-2"><Link to="/zone" className="underline">About ZONÉ</Link><Link to="/artists" className="underline">Meet the artists</Link><Link to="/contact" className="underline">Contact us</Link></div>
      </Container>
    </>
  ),
});
void Link;
