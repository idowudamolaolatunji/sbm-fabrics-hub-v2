import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { BlogPostView } from "@/components/views/blog-post-view";
import { getPostBySlug } from "@/server/data/blog";
import { getServerQueryClient } from "@/lib/query-client.server";
import { postQuery } from "@/lib/queries";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getPostBySlug(slug);
  const title =
    post?.seoTitle || (post ? `${post.title} — SBM Fabrics Hub` : "Article — SBM Fabrics Hub");
  const description =
    post?.seoDescription ||
    post?.excerpt ||
    "Read the article on The Fabric Journal by SBM Fabrics Hub.";
  const image = post?.featuredImageUrl ?? undefined;
  return {
    title,
    description,
    openGraph: {
      ...baseOpenGraph,
      title,
      description,
      type: "article",
      url: `/blog/${slug}`,
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      ...baseTwitter,
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    alternates: { canonical: `/blog/${slug}` },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const { post, error } = await getPostBySlug(slug);
  if (error) throw new Error(error);
  if (!post) notFound();

  const queryClient = getServerQueryClient();
  await queryClient.prefetchQuery(postQuery(slug));
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BlogPostView slug={slug} />
    </HydrationBoundary>
  );
}
