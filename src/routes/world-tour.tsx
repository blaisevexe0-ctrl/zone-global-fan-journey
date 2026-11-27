import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container, Empty } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/world-tour")({
  head: () => meta("World Tour", "World — ZONÉ Official"),
  
  component: () => (
    <>
      <PageHeader eyebrow="ZONÉ" title="World Tour" />
      <Container><Empty title="This section is still being built" body="It will be connected to your existing records in the next build session." action={<Link to="/" className="underline">Back home</Link>} /></Container>
    </>
  ),
});
