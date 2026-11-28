import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/server/data/settings";
import { SITE, SITE_LOCATION, phoneFromWhatsApp } from "@/lib/site";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";
import { POLICIES, type Policy } from "@/lib/policies";

export function policyMetadata(policy: Policy): Metadata {
  const path = `/${policy.slug}`;
  return {
    title: `${policy.title} — ${SITE.name}`,
    description: policy.description,
    openGraph: { ...baseOpenGraph, title: `${policy.title} | ${SITE.name}`, description: policy.description, url: path },
    twitter: baseTwitter,
    alternates: { canonical: path },
  };
}

export async function PolicyPage({ policy }: { policy: Policy }) {
  // Contact details come from admin settings, falling back to the static SITE config.
  const { settings } = await getSiteSettings();
  const email = settings.contactEmail || SITE.email;
  const phone = phoneFromWhatsApp(settings.whatsappNumber || SITE.whatsappNumber);
  const location = settings.businessAddress || SITE_LOCATION;

  return (
    <>
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        <div className="weave-texture-light absolute inset-0 opacity-70" aria-hidden />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">{policy.title}</h1>
          {policy.effectiveDate && (
            <p className="mt-4 text-sm text-primary-foreground/75">Effective date: {policy.effectiveDate}</p>
          )}
        </div>
      </section>

      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-20">
        <p className="text-lg leading-relaxed text-muted-foreground">{policy.intro}</p>

        <ol className="mt-12 space-y-10">
          {policy.sections.map((section, i) => (
            <li key={section.heading}>
              <h2 className="font-serif text-2xl font-bold text-foreground">
                {i + 1}. {section.heading}
              </h2>
              <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
                {section.blocks.map((block, j) =>
                  block.type === "p" ? (
                    <p key={j}>{block.text}</p>
                  ) : block.type === "h3" ? (
                    <h3 key={j} className="pt-2 font-semibold text-accent">
                      {block.text}
                    </h3>
                  ) : (
                    <ul key={j} className="list-disc space-y-2 pl-6 marker:text-accent">
                      {block.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ),
                )}
              </div>
            </li>
          ))}

          <li>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              {policy.sections.length + 1}. {policy.contactHeading}
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{policy.contactIntro}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl border border-border bg-secondary/60 p-6 text-sm">
              <dt className="font-semibold text-foreground">Business name</dt>
              <dd className="text-muted-foreground">{SITE.name}</dd>
              <dt className="font-semibold text-foreground">Email</dt>
              <dd>
                <a href={`mailto:${email}`} className="text-muted-foreground hover:text-accent">
                  {email}
                </a>
              </dd>
              <dt className="font-semibold text-foreground">WhatsApp</dt>
              <dd>
                <a href={`tel:${phone.href}`} className="text-muted-foreground hover:text-accent">
                  {phone.display}
                </a>
              </dd>
              <dt className="font-semibold text-foreground">Location</dt>
              <dd className="text-muted-foreground">{location}</dd>
            </dl>
          </li>
        </ol>

        <p className="mt-12 font-semibold text-foreground">{policy.closing}</p>
        <p className="mt-2 font-serif italic text-accent">Shop SBM Fabrics, Shop Elegance.</p>

        <nav className="mt-12 border-t border-border pt-6 text-sm">
          <p className="font-semibold text-foreground">Other policies</p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
            {POLICIES.filter((p) => p.slug !== policy.slug).map((p) => (
              <li key={p.slug}>
                <Link href={`/${p.slug}`} className="hover:text-accent">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </>
  );
}
