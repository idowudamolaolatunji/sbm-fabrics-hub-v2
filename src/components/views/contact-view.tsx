"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { MessageCircle, Instagram, Mail, Send, Phone, MapPin, ShieldCheck, Truck, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { submitContactMessage } from "@/actions/products";
import { unwrap } from "@/lib/action-result";
import { SITE, buildWhatsAppLink, phoneFromWhatsApp } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { trackEnquirySubmitted, trackWhatsAppOrder } from "@/lib/analytics";

const formSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  message: z.string().trim().min(1, "Please enter a message").max(1000),
});

export function ContactView() {
  const { whatsappNumber, contactEmail, businessAddress } = useSiteSettings();
  const phone = phoneFromWhatsApp(whatsappNumber);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) =>
      unwrap(await submitContactMessage(values)),
    onSuccess: () => {
      trackEnquirySubmitted({ method: "contact_form" });
      toast.success("Message sent! We'll be in touch shortly.");
      setErrors({});
    },
    onError: () => toast.error("Something went wrong. Please try again or use WhatsApp."),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value,
    };
    const parsed = formSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        if (i.path[0]) fieldErrors[String(i.path[0])] = i.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data, {
      onSuccess: () => form.reset(),
    });
  }

  return (
    <>
      <section className="border-b border-border bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 md:py-16">
          <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">Let's Talk Fabric</h1>
          <p className="mx-auto mt-3 max-w-xl text-balance text-muted-foreground">
            Have a question, a bulk order, or an occasion to dress for? We'd love to hear from you.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
        {/* Direct contact */}
        <div>
          <h2 className="font-serif text-2xl font-bold text-foreground">Reach us directly</h2>
          <p className="mt-2 text-muted-foreground">
            The fastest way to get answers and place an order is on WhatsApp.
          </p>

          <Button asChild variant="accent" size="lg" className="mt-6 w-full sm:w-auto">
            <a
              href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to make an enquiry.`, whatsappNumber)}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackWhatsAppOrder({ location: "contact_page", kind: "general" })}
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          </Button>

          <ul className="mt-8 space-y-4 text-sm">
            <li>
              <a href={`tel:${phone.href}`} className="flex items-center gap-3 text-foreground hover:text-accent">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                  <Phone className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">Call us</span>
                  <span className="text-muted-foreground">{phone.display}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={SITE.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-foreground hover:text-accent">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                  <Instagram className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">Instagram</span>
                  <span className="text-muted-foreground">@{SITE.instagramHandle}</span>
                </span>
              </a>
            </li>
            <li>
              <a href={`mailto:${contactEmail}`} className="flex items-center gap-3 text-foreground hover:text-accent">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                  <Mail className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">Email</span>
                  <span className="text-muted-foreground">{contactEmail}</span>
                </span>
              </a>
            </li>
            {businessAddress && (
              <li className="flex items-center gap-3 text-foreground">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                  <MapPin className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">Visit us</span>
                  <span className="text-muted-foreground">{businessAddress}</span>
                </span>
              </li>
            )}
          </ul>
        </div>

        {/* Contact form */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
          <h2 className="font-serif text-2xl font-bold text-foreground">Send a message</h2>
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" autoComplete="name" maxLength={100} className="mt-1.5" />
              {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" maxLength={255} className="mt-1.5" />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
            </div>
            <div>
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" name="message" rows={5} maxLength={1000} className="mt-1.5" />
              {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message}</p>}
            </div>
            <Button type="submit" variant="default" size="lg" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? "Sending…" : (<><Send className="h-4 w-4" /> Send message</>)}
            </Button>
          </form>
        </div>
      </div>

      {/* Supporting band — balances the lower half on desktop */}
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        <div className="weave-texture-light absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--orange-soft)]">
              Why shop with us
            </span>
            <h2 className="mt-3 text-balance font-serif text-2xl font-bold sm:text-3xl">
              {SITE.tagline}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-balance text-primary-foreground/80">
              From a single yard for that special outfit to bulk Aso-ebi for the whole celebration,
              we're a message away. Most enquiries are answered within the hour.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, title: "Authentic & quality-checked", body: "True colour, weight and finish on every length." },
              { icon: Truck, title: "Wholesale & retail", body: "Order one yard or supply a whole occasion." },
              { icon: Clock, title: "Fast, personal replies", body: "Real answers on WhatsApp — usually within the hour." },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 p-6 text-left">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--orange)]/20 text-[var(--orange-soft)]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/75">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild variant="hero" size="lg">
              <a
                href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to make an enquiry.`, whatsappNumber)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsAppOrder({ location: "contact_page_band", kind: "general" })}
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <a href={`tel:${phone.href}`}>
                <Phone className="h-4 w-4" /> Call {phone.display}
              </a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}