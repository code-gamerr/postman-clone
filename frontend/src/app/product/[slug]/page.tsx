import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductPageTemplate from "@/components/product/ProductPageTemplate";
import { PRODUCT_PAGES, PRODUCT_SLUGS } from "@/components/product/productData";

export function generateStaticParams() {
  return PRODUCT_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = PRODUCT_PAGES[slug];
  if (!page) return { title: "Product — Postman" };
  return {
    title: `${page.title} — Postman`,
    description: page.description,
  };
}

export default async function ProductSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = PRODUCT_PAGES[slug];
  if (!page) notFound();
  return <ProductPageTemplate page={page} />;
}
