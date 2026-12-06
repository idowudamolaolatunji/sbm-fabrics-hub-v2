// Mongo document -> plain DTO converters (shared by data functions and actions).
import type { Types } from "mongoose";
import type {
  AdminOrder,
  AvailabilityStatus,
  BlogPost as BlogPostDto,
  BlogStatus,
  CircleSource,
  CircleSubscriber as CircleSubscriberDto,
  ContactMessage as ContactMessageDto,
  DeliveryRate as DeliveryRateDto,
  EnquiryStatus,
  FulfillmentStatus,
  OrderStatus,
  PublicCategory,
  PublicProduct,
  PublicTestimonial,
  SiteSettings as SiteSettingsDto,
} from "@/lib/types";
import type { ProductDoc } from "@/server/models/Product";
import type { CategoryDoc } from "@/server/models/Category";
import type { BlogPostDoc } from "@/server/models/BlogPost";
import type { TestimonialDoc } from "@/server/models/Testimonial";
import type { SiteSettingsDoc } from "@/server/models/SiteSettings";
import type { ContactMessageDoc } from "@/server/models/ContactMessage";
import type { CircleSubscriberDoc } from "@/server/models/CircleSubscriber";
import type { OrderDoc } from "@/server/models/Order";
import type { DeliveryRateDoc } from "@/server/models/DeliveryRate";
import type { PromotionDoc } from "@/server/models/Promotion";
import {
  legacyDiscount,
  promotionStatus,
  type AdminPromotion,
  type DiscountType,
  type PromotionScope,
} from "@/lib/promotions";

type WithId<T> = T & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);

export function toPublicProduct(r: WithId<ProductDoc>): PublicProduct {
  return {
    id: String(r._id),
    name: r.name,
    category: r.category,
    price: r.price ?? null,
    priceUnit: r.priceUnit ?? null,
    minimumOrderQuantity: r.minimumOrderQuantity ?? 1,
    stock: r.stock ?? null,
    description: r.description ?? "",
    imageUrl: r.imageUrl ?? null,
    images: r.images?.length ? r.images : r.imageUrl ? [r.imageUrl] : [],
    inStock: r.inStock,
    availability: r.availability as AvailabilityStatus,
    isFeatured: r.isFeatured,
    isVisible: r.isVisible,
    createdAt: iso(r.createdAt),
    // Only the product's own older "% off" here; withDiscounts() adds live promotions.
    discount: legacyDiscount(r.discountPercent),
  };
}

export function toAdminPromotion(r: WithId<PromotionDoc>): AdminPromotion {
  return {
    id: String(r._id),
    name: r.name,
    type: r.type as DiscountType,
    value: r.value,
    scope: r.scope as PromotionScope,
    categories: r.categories ?? [],
    productIds: (r.products ?? []).map(String),
    startsAt: iso(r.startsAt),
    endsAt: iso(r.endsAt),
    isActive: r.isActive,
    status: promotionStatus(r),
    createdAt: iso(r.createdAt) ?? "",
  };
}

export function toPublicCategory(c: WithId<CategoryDoc>): PublicCategory {
  return {
    id: String(c._id),
    name: c.name,
    sortOrder: c.sortOrder,
    parentId: c.parent ? String(c.parent) : null,
  };
}

export function toBlogPost(r: WithId<BlogPostDoc>): BlogPostDto {
  return {
    id: String(r._id),
    title: r.title,
    slug: r.slug,
    category: r.category,
    readingTime: r.readingTime,
    excerpt: r.excerpt ?? "",
    content: r.content ?? "",
    featuredImageUrl: r.featuredImageUrl ?? null,
    seoTitle: r.seoTitle ?? null,
    seoDescription: r.seoDescription ?? null,
    status: r.status as BlogStatus,
    publishedAt: iso(r.publishedAt),
    createdAt: iso(r.createdAt) ?? "",
    updatedAt: iso(r.updatedAt) ?? "",
  };
}

export function toTestimonial(r: WithId<TestimonialDoc>): PublicTestimonial {
  return {
    id: String(r._id),
    name: r.name,
    role: r.role ?? "",
    quote: r.quote,
    rating: r.rating,
    sortOrder: r.sortOrder,
    isPublished: r.isPublished,
  };
}

export function toSiteSettings(r: SiteSettingsDoc | null | undefined): SiteSettingsDto {
  return {
    bannerHeadline: r?.bannerHeadline ?? "",
    bannerSubheading: r?.bannerSubheading ?? "",
    bannerPromo: r?.bannerPromo ?? "",
    whatsappNumber: r?.whatsappNumber ?? "",
    contactEmail: r?.contactEmail ?? "",
    businessAddress: r?.businessAddress ?? "",
  };
}

export function toContactMessage(m: WithId<ContactMessageDoc>): ContactMessageDto {
  return {
    id: String(m._id),
    name: m.name,
    email: m.email,
    message: m.message,
    createdAt: iso(m.createdAt) ?? "",
    status: m.status as EnquiryStatus,
    adminNotes: m.adminNotes ?? "",
  };
}

export function toCircleSubscriber(s: WithId<CircleSubscriberDoc>): CircleSubscriberDto {
  return {
    id: String(s._id),
    contact: s.contact,
    source: s.source as CircleSource,
    createdAt: iso(s.createdAt) ?? "",
  };
}

export function toAdminOrder(o: WithId<OrderDoc>): AdminOrder {
  return {
    id: String(o._id),
    reference: o.reference,
    status: o.status as OrderStatus,
    fulfillment: (o.fulfillment ?? "pending") as FulfillmentStatus,
    items: o.items.map((i) => ({
      name: i.name,
      imageUrl: i.imageUrl ?? null,
      unit: i.unit ?? null,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    delivery: o.delivery?.title ? { title: o.delivery.title, fee: o.delivery.fee ?? 0 } : null,
    total: o.subtotal + (o.delivery?.fee ?? 0),
    customer: {
      name: o.customer?.name ?? "",
      email: o.customer?.email ?? "",
      phone: o.customer?.phone ?? "",
      address: o.customer?.address ?? "",
      note: o.customer?.note ?? "",
    },
    paymentChannel: o.paymentChannel ?? null,
    paidAt: iso(o.paidAt),
    createdAt: iso(o.createdAt) ?? "",
  };
}

export function toDeliveryRate(r: WithId<DeliveryRateDoc>): DeliveryRateDto {
  return { id: String(r._id), title: r.title, fee: r.fee ?? 0, isVisible: r.isVisible };
}

/** Strict 24-hex check (mongoose.isValidObjectId also accepts any 12-char string). */
export function isObjectIdString(id: string): boolean {
  return /^[a-f0-9]{24}$/i.test(id);
}
