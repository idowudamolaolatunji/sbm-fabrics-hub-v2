"use server";

import { z } from "zod";
import { BlogPost } from "@/server/models/BlogPost";
import { toBlogPost } from "@/server/mappers";
import * as data from "@/server/data/blog";
import {
  UserFacingError,
  adminAction,
  idInput,
  isDuplicateKeyError,
  objectIdSchema,
  revalidateSite,
} from "@/server/admin-action";

/* ---------------------------- Public read fns ---------------------------- */

export async function getPublishedPosts() {
  return data.getPublishedPosts();
}

export async function getPostBySlug(slug: string) {
  return data.getPostBySlug(String(slug));
}

/* ------------------------------- Admin fns ------------------------------- */

export async function getAllPostsAdmin() {
  return adminAction(async () => {
    const rows = await BlogPost.find({}).sort({ updatedAt: -1 }).lean();
    return { posts: rows.map(toBlogPost) };
  }, "Could not load posts");
}

const postInput = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Slug must be lowercase letters, numbers, and hyphens"),
  category: z.string().trim().min(1).max(100),
  readingTime: z.string().trim().min(1, "Reading time is required").max(40),
  excerpt: z.string().trim().max(500).default(""),
  content: z.string().max(200_000).default(""),
  featuredImageUrl: z.string().trim().max(1000).nullable().optional(),
  seoTitle: z.string().trim().max(200).nullable().optional(),
  seoDescription: z.string().trim().max(400).nullable().optional(),
  status: z.enum(["draft", "published"]).default("draft"),
});

const updatePostInput = postInput.extend({ id: objectIdSchema });

function slugTaken(error: unknown): never {
  if (isDuplicateKeyError(error)) throw new UserFacingError("A post with that slug already exists");
  throw error;
}

export async function createPost(input: unknown) {
  return adminAction(async () => {
    const values = postInput.parse(input);
    try {
      await BlogPost.create({
        title: values.title,
        slug: values.slug.toLowerCase(),
        category: values.category,
        readingTime: values.readingTime,
        excerpt: values.excerpt,
        content: values.content,
        featuredImageUrl: values.featuredImageUrl ?? null,
        seoTitle: values.seoTitle ?? null,
        seoDescription: values.seoDescription ?? null,
        status: values.status,
        publishedAt: values.status === "published" ? new Date() : null,
      });
    } catch (error) {
      slugTaken(error);
    }
    revalidateSite();
    return undefined;
  }, "Could not save post");
}

export async function updatePost(input: unknown) {
  return adminAction(async () => {
    const values = updatePostInput.parse(input);
    const existing = await BlogPost.findById(values.id).select("publishedAt").lean();
    let publishedAt: Date | null = existing?.publishedAt ?? null;
    if (values.status === "published" && !publishedAt) publishedAt = new Date();
    if (values.status === "draft") publishedAt = null;

    try {
      await BlogPost.updateOne(
        { _id: values.id },
        {
          $set: {
            title: values.title,
            slug: values.slug.toLowerCase(),
            category: values.category,
            readingTime: values.readingTime,
            excerpt: values.excerpt,
            content: values.content,
            featuredImageUrl: values.featuredImageUrl ?? null,
            seoTitle: values.seoTitle ?? null,
            seoDescription: values.seoDescription ?? null,
            status: values.status,
            publishedAt,
          },
        },
      );
    } catch (error) {
      slugTaken(error);
    }
    revalidateSite();
    return undefined;
  }, "Could not save post");
}

export async function deletePost(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await BlogPost.deleteOne({ _id: id });
    revalidateSite();
    return undefined;
  }, "Could not delete post");
}
