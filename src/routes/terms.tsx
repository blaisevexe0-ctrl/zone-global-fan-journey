import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container } from "@/components/site/ui";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => meta("Terms and Conditions", "Rules for using the ZONÉ official website, ticketing and store."),
  component: () => (
    <>
      <PageHeader eyebrow="Legal" title="Terms and Conditions" subtitle="Rules for using the ZONÉ official website, ticketing and store." />
      <Container className="prose-zone max-w-3xl space-y-6 text-muted-foreground">
        <h2 className="text-lg font-bold text-foreground">1. Accounts</h2><p>You are responsible for your account and for keeping your sign-in details secure. One person per account.</p>
        <h2 className="text-lg font-bold text-foreground">2. Ticketing</h2><p>Reservations are held for a limited time. Tickets are issued only after payment is confirmed by the payment provider. Purchase limits and presale eligibility apply per event. Resale above face value may lead to cancellation.</p>
        <h2 className="text-lg font-bold text-foreground">3. Merchandise</h2><p>Stock is reserved when an order is placed and released if the order is cancelled before payment. Shipping times vary by destination.</p>
        <h2 className="text-lg font-bold text-foreground">4. Refunds</h2><p>Refund requests are reviewed by CM ENTERTAINMENT according to the event or product refund policy.</p>
        <h2 className="text-lg font-bold text-foreground">5. Community</h2><p>Follow the community guidelines. We may remove content or suspend accounts that break them.</p>
        <p className="text-xs">These terms are a starting template and should be reviewed by CM ENTERTAINMENT legal counsel before launch.</p>
      </Container>
    </>
  ),
});
void Link;
