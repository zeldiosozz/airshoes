import { notFound } from "next/navigation";
import { findProduct } from "@/components/sites/bovant/catalog";
import { ProductDetails } from "@/components/sites/bovant/product-details";

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ variant?: string }> };
export async function generateMetadata({ params }: Props) {
  const product = findProduct((await params).handle);
  return { title: product ? `${product.title} – AiryShoes` : "Product not found – AiryShoes" };
}
export default async function ProductPage({ params, searchParams }: Props) {
  const product = findProduct((await params).handle);
  if (!product) notFound();
  const variant = Number((await searchParams).variant);
  return <ProductDetails key={product.handle} product={product} initialVariant={Number.isFinite(variant) ? variant : undefined} />;
}
