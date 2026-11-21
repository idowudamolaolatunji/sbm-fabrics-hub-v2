import "server-only";
import { cache } from "react";
import { connectDB } from "@/server/db";
import { BlogPost } from "@/server/models/BlogPost";
import { toBlogPost } from "@/server/mappers";
import type { BlogPost as BlogPostDto } from "@/lib/types";

export async function getPublishedPosts(): Promise<{ posts: BlogPostDto[]; error?: string }> {
  try {
    await connectDB();
    const rows = await BlogPost.find({ status: "published" }).sort({ publishedAt: -1 }).lean();
    return { posts: rows.map(toBlogPost) };
  } catch (error) {
    console.error("[blog] getPublishedPosts", (error as Error).message);
    return { posts: [], error: "Unable to load the journal right now." };
  }
}

export const getPostBySlug = cache(
  async (slug: string): Promise<{ post: BlogPostDto | null; error?: string }> => {
    const clean = slug.trim().toLowerCase();
    if (!clean || clean.length > 200) return { post: null };
    try {
      await connectDB();
      const row = await BlogPost.findOne({ slug: clean, status: "published" }).lean();
      return { post: row ? toBlogPost(row) : null };
    } catch (error) {
      console.error("[blog] getPostBySlug", (error as Error).message);
      return { post: null, error: "Unable to load this article right now." };
    }
  },
);
