import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const BLOG_STATUS_VALUES = ["draft", "published"] as const;

const BlogPostSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    readingTime: { type: String, required: true, default: "4 min read" },
    excerpt: { type: String, default: "" },
    content: { type: String, default: "" },
    featuredImageUrl: { type: String, default: null },
    seoTitle: { type: String, default: null },
    seoDescription: { type: String, default: null },
    status: { type: String, enum: BLOG_STATUS_VALUES, required: true, default: "draft" },
    publishedAt: { type: Date, default: null },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

BlogPostSchema.index({ status: 1, publishedAt: -1 });

export type BlogPostDoc = InferSchemaType<typeof BlogPostSchema>;

export const BlogPost: Model<BlogPostDoc> =
  (models.BlogPost as Model<BlogPostDoc>) || model<BlogPostDoc>("BlogPost", BlogPostSchema);
