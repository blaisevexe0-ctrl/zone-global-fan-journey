import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Container } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sb, errMsg } from "@/lib/db";
import { useUser } from "@/lib/auth";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => meta("Contact", "Contact CM ENTERTAINMENT customer support."),
  component: Contact,
});

function Contact() {
  const user = useUser().data;
  const [topic, setTopic] = useState("General");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || message.length < 5) { toast.error("Please enter your name, a valid email and a message."); return; }
    setBusy(true);
    const { error } = await sb.from("contact_messages").insert({ name, email, message, topic, ...(user ? { user_id: user.id } : {}) });
    setBusy(false);
    if (error) toast.error(errMsg(error));
    else { setDone(true); toast.success("Message sent. Our team will reply soon."); }
  }

  return (
    <>
      <PageHeader eyebrow="Support" title="Contact" subtitle="Questions about tickets, orders or membership? Send us a message." />
      <Container className="max-w-2xl">
        {done ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center">
            <p className="font-display font-bold uppercase">Thank you</p>
            <p className="mt-2 text-sm text-muted-foreground">Your inquiry was saved.{user ? " You can follow its status in your account." : ""}</p>
            <Button className="mt-4" variant="outline" onClick={() => setDone(false)}>Send another</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-lg border border-border bg-card p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required defaultValue={user?.user_metadata?.["full_name"] ?? ""} /></div>
              <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required defaultValue={user?.email ?? ""} /></div>
            </div>
            <div className="space-y-2">
              <Label>Topic</Label>
              <Select value={topic} onValueChange={setTopic}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["General", "Ticketing", "Merchandise", "Membership", "Payments", "Refunds", "Business"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label htmlFor="message">Message</Label><Textarea id="message" name="message" rows={6} required maxLength={5000} /></div>
            <Button type="submit" disabled={busy} className="w-full uppercase tracking-widest">{busy ? "Sending…" : "Send message"}</Button>
          </form>
        )}
      </Container>
    </>
  );
}
