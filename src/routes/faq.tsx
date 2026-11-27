import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Container } from "@/components/site/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { meta } from "@/lib/seo";

const FAQ: [string, string][] = [
  ["How do I buy concert tickets?", "Open the World Tour or Ticketing page, choose a concert, pick a ticket category and quantity (or seats), then press RESERVE & CONTINUE. Your tickets are held while you complete payment."],
  ["How long is my reservation held?", "A countdown on the checkout page shows exactly how long your tickets are held. When it ends, the tickets return to sale."],
  ["Who can join a presale?", "Presales are limited to verified members of the groups listed on the event (for example Z-ONE Royal VIP or Official Fanclub). Some presales also require an access code."],
  ["When do I receive my QR ticket?", "Your QR ticket appears in your Ticket Wallet only after the payment provider confirms your payment."],
  ["How do I become a member?", "Go to Membership, choose a plan and submit an application. You will be notified when it is approved and your digital membership card will appear in your account."],
  ["Can I cancel a merchandise order?", "Unpaid orders can be cancelled from your account. For paid orders, submit a refund request."],
  ["How do I contact support?", "Use the contact form. You can follow the status of your inquiry from your account."],
];

export const Route = createFileRoute("/faq")({
  head: () => meta("FAQ", "Answers about tickets, presales, membership, merchandise and support."),
  component: () => (
    <>
      <PageHeader eyebrow="Support" title="FAQ" subtitle="Answers to common questions about tickets, membership and the official store." />
      <Container className="max-w-3xl">
        <Accordion type="single" collapsible>
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}><AccordionTrigger className="text-left">{q}</AccordionTrigger><AccordionContent className="text-muted-foreground">{a}</AccordionContent></AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-sm text-muted-foreground">Still need help? <Link to="/contact" className="underline">Contact us</Link>.</p>
      </Container>
    </>
  ),
});
