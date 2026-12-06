import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { ProductDetailView } from "@/components/views/product-detail-view";
import { getProductById } from "@/server/data/products";
import { getServerQueryClient } from "@/lib/query-client.server";
import { productQuery, recommendationsQuery } from "@/lib/queries";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";
import { SITE, AVAILABILITY_SCHEMA_ORG, productImageAlt } from "@/lib/site";
import { discountedPrice } from "@/lib/price";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ productId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productId } = await params;
  const { product } = await getProductById(productId);
  if (!product) return {};
  const title = `${product.name} — ${product.category} Fabric | SBM Fabrics Hub`;
  const description =
    product.description ||
    `Buy ${product.name}, premium ${product.category} fabric in Nigeria from SBM Fabrics Hub. Wholesale and retail — enquire on WhatsApp.`;
  const image = product.imageUrl;
  return {
    title,
    description,
    openGraph: {
      ...baseOpenGraph,
      title: product.name,
      description,
      // Next's typed OpenGraph has no "product" type; "website" + JSON-LD
      // Product schema below carries the product semantics.
      url: `/shop/${productId}`,
      ...(image
        ? { images: [{ url: image, alt: productImageAlt(product.name, product.category) }] }
        : {}),
    },
    twitter: {
      ...baseTwitter,
      title: product.name,
      description,
      ...(image ? { images: [image] } : {}),
    },
    alternates: { canonical: `/shop/${productId}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { productId } = await params;
  const { product, error } = await getProductById(productId);
  // A database failure shows the "Something went wrong" boundary, a missing
  // (or hidden / invalid-id) product shows "Fabric not found".
  if (error) throw new Error(error);
  if (!product) notFound();

  const queryClient = getServerQueryClient();
  await Promise.all([
    queryClient.prefetchQuery(productQuery(productId)),
    queryClient.prefetchQuery(recommendationsQuery(productId)),
  ]);

  const description =
    product.description ||
    `Buy ${product.name}, premium ${product.category} fabric in Nigeria from SBM Fabrics Hub. Wholesale and retail — enquire on WhatsApp.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    category: product.category,
    description,
    ...(product.imageUrl ? { image: product.imageUrl } : {}),
    brand: { "@type": "Brand", name: SITE.name },
    offers: {
      "@type": "Offer",
      availability: AVAILABILITY_SCHEMA_ORG[product.availability],
      priceCurrency: "NGN",
      ...(product.price !== null
        ? { price: Math.round(discountedPrice(product.price, product.discount)) }
        : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProductDetailView key={productId} productId={productId} />
      </HydrationBoundary>
    </>
  );
}
