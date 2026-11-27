import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => meta("Privacy Policy", "How CM ENTERTAINMENT collects and protects your information."),
  component: () => (
    <>
      <PageHeader eyebrow="Legal" title="Privacy Policy" subtitle="How CM ENTERTAINMENT collects and protects your information." />
      <Container className="prose-zone max-w-3xl space-y-6 text-muted-foreground">
        <p>We collect the information you provide (name, email, shipping details, membership applications) and records of your orders and reservations, to deliver tickets, products and membership services.</p>
        <p>Card numbers and security codes are never stored on this website; payments are handled by the payment provider.</p>
        <p>Your private data is only visible to you and to authorized CM ENTERTAINMENT administrators.</p>
        <p>To request a copy or deletion of your data, use the <Link to="/contact" className="underline">contact form</Link>.</p>
        <p className="text-xs">This policy is a starting template and should be reviewed by legal counsel before launch.</p>
      </Container>
    </>
  ),
});
void Link;
