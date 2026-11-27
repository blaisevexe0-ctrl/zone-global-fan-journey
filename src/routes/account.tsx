import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container, Empty } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/account")({
  head: () => meta("Account", "Account — ZONÉ Official"),
  validateSearch: (s: Record<string, unknown>): { tab?: string } => (typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
  component: () => (
    <>
      <PageHeader eyebrow="ZONÉ" title="Account" />
      <Container><Empty title="This section is still being built" body="It will be connected to your existing records in the next build session." action={<Link to="/" className="underline">Back home</Link>} /></Container>
    </>
  ),
});
