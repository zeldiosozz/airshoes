import { notFound } from "next/navigation";
import { catalog, findCollection } from "@/components/sites/bovant/catalog";
import { CatalogGrid } from "@/components/sites/bovant/catalog-grid";

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<Record<string, string>> };
export async function generateMetadata({ params }: Props) {
  const { handle } = await params;
  return { title: `${handle === "all" ? "All products" : findCollection(handle)?.title ?? "Collection"} – AiryShoes` };
}
export default async function CollectionPage({ params, searchParams }: Props) {
  const { handle } = await params;
  const collection = findCollection(handle);
  if (!collection && handle !== "all") notFound();
  const products = collection ? collection.products.flatMap(h => {
    const p = catalog.find(item => item.handle === h);
    return p ? [p] : [];
  }) : catalog;
  return <main id="MainContent" className="bv-width bv-inner-page">
    <h1 className="bv-page-title">{collection?.title ?? "All products"}</h1>
    {collection?.description && <div className="bv-rich-text" dangerouslySetInnerHTML={{ __html: collection.description }} />}
    <CatalogGrid products={products} params={await searchParams} />
  </main>;
}
