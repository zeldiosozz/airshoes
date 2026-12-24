import { searchCatalog } from "@/components/sites/bovant/catalog";
import { CatalogGrid } from "@/components/sites/bovant/catalog-grid";

export const metadata = { title: "Search – AiryShoes" };
export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  const query = params.q ?? "";
  return <main id="MainContent" className="bv-width bv-inner-page">
    <h1 className="bv-page-title">Search</h1>
    <form action="/search" className="bv-page-search" role="search">
      <input name="q" defaultValue={query} type="search" aria-label="Search" placeholder="Search" />
      <button className="bv-dark-button">Search</button>
    </form>
    {query && <><h2 className="bv-search-heading">Search results for “{query}”</h2>
      <CatalogGrid products={searchCatalog(query)} query={query} params={params} search /></>}
  </main>;
}
