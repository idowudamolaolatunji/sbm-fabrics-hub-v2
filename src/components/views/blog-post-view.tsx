"use client";

import Link from "next/link";
import Image from "next/image";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postQuery } from "@/lib/queries";
import { SITE, buildWhatsAppLink } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { canOptimize } from "@/lib/image";

export function BlogPostView({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(postQuery(slug));
  const post = data.post!;
  const { whatsappNumber } = useSiteSettings();

  return (
    <>
      <article
        className="mx-auto"
        style={{ maxWidth: "680px", padding: "32px 16px" }}
      >
        <div className="hidden md:block" style={{ height: "16px" }} />
        <Link
          href="/blog"
          className="inline-flex items-center gap-1 font-sans"
          style={{ fontSize: "13px", fontWeight: 500, color: "#888888" }}
        >
          <ArrowLeft className="h-4 w-4" /> The Fabric Journal
        </Link>

        <header className="mt-6">
          <div className="flex items-center gap-3" style={{ marginBottom: "12px" }}>
            <span
              className="font-sans uppercase"
              style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.12em", color: "#E8762C" }}
            >
              {post.category}
            </span>
            <span
              className="inline-flex items-center gap-1 font-sans"
              style={{ fontSize: "11px", color: "#AAAAAA" }}
            >
              <Clock className="h-3 w-3" /> 2 min read
            </span>
          </div>
          <h1
            className="text-balance font-serif"
            style={{
              fontWeight: 700,
              fontStyle: "normal",
              color: "#1A1A1A",
              lineHeight: 1.1,
              marginBottom: "16px",
              fontSize: "clamp(32px, 5vw, 48px)",
            }}
          >
            {post.title}
          </h1>
          {post.excerpt && (
            <p
              className="text-balance font-sans"
              style={{
                color: "#555555",
                lineHeight: 1.7,
                fontWeight: 400,
                maxWidth: "640px",
                marginBottom: "28px",
                fontSize: "clamp(16px, 1.6vw, 18px)",
              }}
            >
              {post.excerpt}
            </p>
          )}
        </header>

        {post.featuredImageUrl && (
          <div
            className="overflow-hidden bg-secondary"
            style={{ borderRadius: "12px", marginTop: "24px", marginBottom: "36px" }}
          >
            <Image
              src={post.featuredImageUrl}
              alt={post.title}
              width={1360}
              height={765}
              priority
              sizes="(min-width: 712px) 680px, 100vw"
              unoptimized={!canOptimize(post.featuredImageUrl)}
              className="w-full object-cover aspect-[4/3] sm:aspect-[16/9]"
              style={{ objectPosition: "center top" }}
            />
          </div>
        )}

        <div
          className="blog-article"
          style={{ marginTop: "32px" }}
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <div className="mt-14 rounded-2xl border border-border bg-secondary/50 p-6 text-center">
          <h2 className="font-serif text-2xl font-bold text-foreground">Ready to shop the look?</h2>
          <p className="mt-2 text-muted-foreground">
            Browse the collection or chat with us for personal recommendations.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg"><Link href="/shop">Shop fabrics</Link></Button>
            <Button asChild size="lg" variant="accent">
              <a
                href={buildWhatsAppLink(
                  `Hi ${SITE.name}, I just read "${post.title}" and I'd like to enquire.`,
                  whatsappNumber,
                )}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </article>
    </>
  );
}