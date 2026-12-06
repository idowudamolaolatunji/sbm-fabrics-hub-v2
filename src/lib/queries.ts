// Shared TanStack Query definitions. On the server they're used to prefetch
// (the queryFn runs the server action directly); in the browser the same
// queryFn becomes a server-action call for refetches/invalidations.
import { queryOptions } from "@tanstack/react-query";
import {
  getCategoryShowcase,
  getFeaturedProducts,
  getProductById,
  getPublicProducts,
  getRecommendedProducts,
} from "@/actions/products";
import { getCategories } from "@/actions/categories";
import { getSiteSettings } from "@/actions/settings";
import { getPublishedTestimonials } from "@/actions/testimonials";
import { getPostBySlug, getPublishedPosts } from "@/actions/blog";

const FIVE_MIN = 5 * 60 * 1000;

export const siteSettingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: () => getSiteSettings(),
  staleTime: FIVE_MIN,
});

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: () => getCategories(),
  staleTime: FIVE_MIN,
});

export const featuredQuery = queryOptions({
  queryKey: ["featured-products"],
  queryFn: () => getFeaturedProducts(),
  // The order is partly random: don't reshuffle the homepage while it's open
  // (admin edits still refresh it by invalidating this key).
  staleTime: Infinity,
});

export const showcaseQuery = queryOptions({
  queryKey: ["category-showcase"],
  queryFn: () => getCategoryShowcase(),
});

export const productsQuery = queryOptions({
  queryKey: ["public-products"],
  queryFn: () => getPublicProducts(),
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["product", id],
    queryFn: () => getProductById(id),
  });

export const recommendationsQuery = (id: string) =>
  queryOptions({
    queryKey: ["product-recommendations", id],
    queryFn: () => getRecommendedProducts(id),
  });

export const testimonialsQuery = queryOptions({
  queryKey: ["published-testimonials"],
  queryFn: () => getPublishedTestimonials(),
  staleTime: FIVE_MIN,
});

export const postsQuery = queryOptions({
  queryKey: ["blog", "published"],
  queryFn: () => getPublishedPosts(),
});

export const postQuery = (slug: string) =>
  queryOptions({
    queryKey: ["blog", "post", slug],
    queryFn: () => getPostBySlug(slug),
  });
