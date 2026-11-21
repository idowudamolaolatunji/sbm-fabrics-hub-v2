"use client";

import Link from "next/link";
import Image from "next/image";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Clock } from "lucide-react";
import { postsQuery } from "@/lib/queries";
import { canOptimize } from "@/lib/image";

export function BlogIndexView() {
  const { data } = useSuspenseQuery(postsQuery);
  const posts = data.posts;

  return (
    <>
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        <div className="weave-texture-light absolute inset-0 opacity-50" aria-hidden />
        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 md:py-20">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
            The Fabric Journal
          </span>
          <h1 className="mt-3 text-balance font-serif text-4xl font-bold sm:text-5xl">
            Style, sourcing and care — from the SBM archive
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-white/80">
            Practical guides, buying tips and care notes for the fabrics you love — Ankara,
            Aso-ebi, Men's suiting, silk, linen and Austrian lace.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        {posts.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">
            {data.error ?? "No posts yet — check back soon."}
          </p>
        ) : (
          <motion.div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
          >
            {posts.map((p) => (
              <motion.article
                key={p.id}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
                }}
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
                    <h2
                      className="mt-3 font-serif sm:text-[20px]"
                      style={{ fontWeight: 600, color: "#1E2A78", lineHeight: 1.3, fontSize: "17px", marginBottom: "8px" }}
                    >
                      {p.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                      {p.excerpt}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      Read article <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </motion.div>
        )}
      </section>
    </>
  );
}