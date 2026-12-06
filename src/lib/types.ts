// Plain, serialisable shapes shared by server data functions, server actions
// and client components. (Mongo documents never cross the server boundary.)

import type { ProductDiscount } from "@/lib/promotions";

/** Most photos a product can have. */
export const MAX_PRODUCT_IMAGES = 3;

export type AvailabilityStatus = "in_stock" | "out_of_stock";

export type PublicProduct = {
  id: string;
  name: string;
  category: string;
  /** Naira for one unit, before any discount; null = can't be bought online. */
  price: number | null;
  /** "yard", "set"…; null = per item. */
  priceUnit: string | null;
  /** Fewest units that can be ordered. */
  minimumOrderQuantity: number;
  /** Units left; null = not tracked. */
  stock: number | null;
  description: string;
  /** Public Cloudinary URL of the main photo (or null when the product has no photo yet). */
  imageUrl: string | null;
  /** Every photo in order, the main one first (up to MAX_PRODUCT_IMAGES); [] = none. */
  images: string[];
  inStock: boolean;
  availability: AvailabilityStatus;
  isFeatured: boolean;
  isVisible: boolean;
  /** When it was added (ISO); the shop's Newest / Oldest sort. */
  createdAt: string | null;
  /** The discount running on it now (best of the live promotions); null = full price. */
  discount: ProductDiscount | null;
};

export type CategoryShowcaseTile = { name: string; images: string[] };

export type PublicCategory = {
  id: string;
  name: string;
  sortOrder: number;
  parentId: string | null;
};

export type EnquiryStatus = "new" | "replied" | "closed";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: EnquiryStatus;
  adminNotes: string;
};

export type BlogStatus = "draft" | "published";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  category: string;
  readingTime: string;
  excerpt: string;
  content: string;
  featuredImageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: BlogStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PublicTestimonial = {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  sortOrder: number;
  isPublished: boolean;
};

export type SiteSettings = {
  bannerHeadline: string;
  bannerSubheading: string;
  bannerPromo: string;
  whatsappNumber: string;
  contactEmail: string;
  businessAddress: string;
};

export type CircleSource = "popup" | "inline";

export type CircleSubscriber = {
  id: string;
  contact: string;
  source: CircleSource;
  createdAt: string;
};

/** Payment state, set only by Paystack confirmation. The admin only ever sees "paid" orders. */
export type OrderStatus = "pending" | "paid" | "failed";

/** What the admin tracks after payment. Every paid order starts "pending". */
export type FulfillmentStatus = "pending" | "fulfilled" | "returned";

export type DeliveryRate = {
  id: string;
  title: string;
  /** Naira; 0 for free delivery. */
  fee: number;
  isVisible: boolean;
};

export type AdminOrderItem = {
  name: string;
  imageUrl: string | null;
  unit: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type AdminOrder = {
  id: string;
  reference: string;
  status: OrderStatus;
  fulfillment: FulfillmentStatus;
  items: AdminOrderItem[];
  subtotal: number;
  /** null on orders placed before delivery rates existed. */
  delivery: { title: string; fee: number } | null;
  /** Subtotal plus delivery: what the customer paid. */
  total: number;
  customer: { name: string; email: string; phone: string; address: string; note: string };
  paymentChannel: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type AnalyticsRange = "7d" | "30d" | "all";

export type ProductSalesStat = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unit: string | null;
  unitsSold: number;
  revenue: number; // naira
  orders: number;
};

export type ProductViewStat = { productId: string; name: string; imageUrl: string | null; views: number };

export type CustomerStat = { email: string; name: string; phone: string; orders: number; spent: number };

export type AdminAnalytics = {
  visitors: { unique: number; visits: number; today: number };
  mostShopped: ProductSalesStat[];
  leastShopped: ProductSalesStat[];
  popular: ProductViewStat[];
  topCustomers: CustomerStat[];
};
