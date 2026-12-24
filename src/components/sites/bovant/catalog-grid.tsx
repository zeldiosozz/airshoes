"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type Product, catalogCollections, money } from "./catalog";
import { QuickAdd } from "./product-details";
import { useStore } from "./store-context";

export function CatalogCard({ product }: { product: Product }) {
  const [quick, setQuick] = useState(false);
  const { addItem } = useStore();
  const close = useCallback(() => setQuick(false), []);
  const first = product.variants[0];
  const sale = first.compareAtPrice && Number(first.compareAtPrice) > Number(first.price);
  const available = product.variants.some(v => v.available);
  return <article className="bv-product">
    <Link className="bv-product-link" href={`/products/${product.handle}`}>
      <div className="bv-product-image">
        {product.images[0] ? <img src={product.images[0]} alt={product.title} loading="lazy" /> : <div className="bv-no-image">AiryShoes</div>}
        {product.images[1] && <img className="bv-alternate" src={product.images[1]} alt="" loading="lazy" />}
        {(!available || sale) && <span className="bv-sale">{available ? "Sale" : "Sold out"}</span>}
      </div>
      <div className="bv-product-info"><h3>{product.title}</h3>
        <div className="bv-price">{sale && <del>{money(first.compareAtPrice!)}</del>}<span>{money(first.price)}</span></div>
      </div>
    </Link>
    <button className="bv-outline-button bv-quick-button" disabled={!available} onClick={() => {
      if (product.options[0]?.name === "Title") {
        const variant = product.variants.find(v => v.available);
        if (variant) addItem(product.handle, variant, 1);
      } else setQuick(true);
    }}>{!available ? "Sold out" : product.options[0]?.name === "Title" ? "Add to cart" : "Choose options"}</button>
    {quick && <QuickAdd product={product} onClose={close} />}
  </article>;
}

const sortOptions = [
  ["manual", "Featured"], ["best-selling", "Best selling"], ["title-ascending", "Alphabetically, A-Z"],
  ["title-descending", "Alphabetically, Z-A"], ["price-ascending", "Price, low to high"],
  ["price-descending", "Price, high to low"], ["created-ascending", "Date, old to new"], ["created-descending", "Date, new to old"],
];

export function CatalogGrid({ products, query = "", params = {}, search = false }: {
  products: Product[]; query?: string; params?: Record<string, string>; search?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileFilters, setMobileFilters] = useState(false);
  const [minimum, setMinimum] = useState(params.min ?? "");
  const [maximum, setMaximum] = useState(params.max ?? "");
  const sort = params.sort_by || "manual";
  const availability = params.availability || "";
  const min = params.min ? Number(params.min) : 0;
  const max = params.max ? Number(params.max) : Infinity;
  const filtered = products.filter(p => {
    const available = p.variants.some(v => v.available);
    return (!availability || (availability === "in-stock" ? available : !available)) &&
      Number(p.variants[0].price) >= min && Number(p.variants[0].price) <= max;
  });
  if (sort.startsWith("title-")) filtered.sort((a, b) => a.title.localeCompare(b.title) * (sort.endsWith("ascending") ? 1 : -1));
  if (sort.startsWith("price-")) filtered.sort((a, b) => (Number(a.variants[0].price) - Number(b.variants[0].price)) * (sort.endsWith("ascending") ? 1 : -1));
  if (sort === "created-ascending" || sort === "created-descending") filtered.sort((a, b) => (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * (sort.endsWith("ascending") ? 1 : -1));
  if (sort === "best-selling") {
    const ranking = catalogCollections.find(c => c.handle === "best-selling")?.products ?? [];
    const rank = (handle: string) => { const index = ranking.indexOf(handle); return index < 0 ? Infinity : index; };
    filtered.sort((a, b) => rank(a.handle) - rank(b.handle));
  }
  const page = Math.max(1, Math.min(Math.ceil(filtered.length / 16) || 1, Number(params.page) || 1));
  const pages = Math.ceil(filtered.length / 16);
  const shown = filtered.slice((page - 1) * 16, page * 16);
  function url(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    if (search) next.set("q", query);
    Object.entries(changes).forEach(([k, v]) => v ? next.set(k, v) : next.delete(k));
    return pathname + (next.size ? "?" + next.toString() : "");
  }
  function change(changes: Record<string, string>) {
    router.push(url({ page: "", ...changes }), { scroll: false });
  }
  function applyPrice() {
    change({ min: minimum, max: maximum });
    setMobileFilters(false);
  }
  const filters = <div className="bv-filter-fields">
    <details className="bv-filter-details"><summary>Availability</summary>
      <div className="bv-filter-popover">{[["in-stock", "In stock"], ["out-of-stock", "Out of stock"]].map(([value, label]) =>
        <label key={value}><input type="checkbox" checked={availability === value} onChange={() => change({ availability: availability === value ? "" : value })} /> {label}</label>)}</div>
    </details>
    <details className="bv-filter-details"><summary>Price</summary>
      <div className="bv-filter-popover bv-price-filter">
        <label>From <input type="number" min="0" value={minimum} onChange={e => setMinimum(e.target.value)} placeholder="0" /></label>
        <label>To <input type="number" min="0" value={maximum} onChange={e => setMaximum(e.target.value)} placeholder="Max" /></label>
        <button className="bv-outline-button" onClick={applyPrice}>Apply</button>
      </div>
    </details>
  </div>;
  return <section className="bv-catalog">
    <div className="bv-catalog-toolbar">
      {filters}
      <button className="bv-mobile-filter-button bv-outline-button" onClick={() => setMobileFilters(true)}>Filter and sort</button>
      <div className="bv-sort"><label htmlFor="bv-sort">Sort by:</label>
        <select id="bv-sort" value={sort} onChange={e => change({ sort_by: e.target.value })}>
          {sortOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <span className="bv-count">{filtered.length} products</span>
      </div>
    </div>
    {(availability || params.min || params.max) && <div className="bv-active-filters">
      {availability && <button onClick={() => change({ availability: "" })}>{availability === "in-stock" ? "In stock" : "Out of stock"} ×</button>}
      {(params.min || params.max) && <button onClick={() => { setMinimum(""); setMaximum(""); change({ min: "", max: "" }); }}>Price ×</button>}
      <button onClick={() => { setMinimum(""); setMaximum(""); change({ availability: "", min: "", max: "" }); }}>Clear all</button>
    </div>}
    {shown.length ? <div className="bv-product-grid">{shown.map(p => <CatalogCard product={p} key={p.handle} />)}</div>
      : <p className="bv-empty-results">No products found. Try changing your filters.</p>}
    {pages > 1 && <nav className="bv-pagination" aria-label="Pagination">
      {page > 1 && <Link href={url({ page: String(page - 1) })} aria-label="Previous page">‹</Link>}
      {Array.from({ length: pages }, (_, i) => i + 1).map(n => <Link key={n} aria-current={n === page ? "page" : undefined} href={url({ page: String(n) })}>{n}</Link>)}
      {page < pages && <Link href={url({ page: String(page + 1) })} aria-label="Next page">›</Link>}
    </nav>}
    {mobileFilters && <div className="bv-quick-overlay" onClick={() => setMobileFilters(false)}>
      <section className="bv-filter-drawer" role="dialog" aria-modal="true" aria-label="Filter and sort" onClick={e => e.stopPropagation()}>
        <button className="bv-filter-close" aria-label="Close filters" onClick={() => setMobileFilters(false)}>×</button>
        <h2>Filter and sort</h2>{filters}
        <label>Sort by <select value={sort} onChange={e => change({ sort_by: e.target.value })}>{sortOptions.map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select></label>
        <button className="bv-dark-button" onClick={() => setMobileFilters(false)}>Show results</button>
      </section>
    </div>}
  </section>;
}
