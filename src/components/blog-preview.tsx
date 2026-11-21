"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock } from "lucide-react";
import { postsQuery as previewQuery } from "@/lib/queries";
import { canOptimize } from "@/lib/image";

export function BlogPreview() {
  const { data } = useQuery(previewQuery);
  const posts = (data?.posts ?? []).slice(0, 3);
  if (posts.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            The Fabric Journal
          </span>
          <h2 className="mt-2 font-serif text-2xl font-bold text-foreground sm:text-3xl">
            Style notes & fabric know-how
          </h2>
        </div>
        <Link
          href="/blog"
          className="hidden shrink-0 text-sm font-semibold text-primary hover:text-accent sm:inline-flex sm:items-center sm:gap-1"
        >
          Read all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <article
            key={p.id}
            className="group overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)]"
          >
            <Link href={`/blog/${p.slug}`} className="block">
              <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
                {p.featuredImageUrl && (
                  <Image
                    src={p.featuredImageUrl}
                    alt={p.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized={!canOptimize(p.featuredImageUrl)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <span
                    className="font-sans font-semibold uppercase"
                    style={{ fontSize: "11px", letterSpacing: "0.12em", color: "#E8762C" }}
                  >
                    {p.category}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-sans"
                    style={{ fontSize: "11px", color: "#AAAAAA" }}
                  >
                    <Clock className="h-3 w-3" /> 2 min read
                  </span>
                </div>
                <h3
                  className="mt-3 font-serif group-hover:opacity-90"
                  style={{ fontSize: "17px", fontWeight: 600, color: "#1E2A78", lineHeight: 1.35 }}
                >
                  {p.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.excerpt}</p>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <div className="mt-8 text-center sm:hidden">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-accent"
        >
          Read all articles <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}