"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { type Product, money } from "./catalog";
import { Icon } from "./store-icons";
import { useStore } from "./store-context";
import { ProductGallery } from "./product-gallery";

export function ProductForm({ product, initialVariant, quick = false, onAdded }: { product: Product; initialVariant?: number; quick?: boolean; onAdded?: () => void }) {
  const first = product.variants.find(v => v.id === initialVariant) ?? product.variants.find(v => v.available) ?? product.variants[0];
  const [selected, setSelected] = useState(first?.options ?? []);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useStore();
  const router = useRouter();
  const variant = product.variants.find(v => product.options.every((_, i) => v.options[i] === selected[i]));
  const old = variant?.compareAtPrice;
  const sale = !!old && Number(old) > Number(variant?.price);

  function selectOption(index: number, value: string) {
    const next = [...selected];
    next[index] = value;
    setSelected(next);
    const match = product.variants.find(v => product.options.every((_, i) => v.options[i] === next[i]));
    if (match && !quick) {
      const url = new URL(window.location.href);
      url.searchParams.set("variant", String(match.id));
      window.history.replaceState(window.history.state, "", url);
    }
  }
  function add(buyNow = false) {
    if (!variant?.available) return;
    onAdded?.();
    addItem(product.handle, variant, quantity, !buyNow);
    if (buyNow) router.push("/checkout");
  }
  return <div className="bv-product-form">
    {!quick && <div className="bv-vendor">{product.vendor}</div>}
    {quick ? <h2><Link href={`/products/${product.handle}`}>{product.title}</Link></h2> : <h1>{product.title}</h1>}
    <div className="bv-detail-price">
      {sale && <del>{money(old!)}</del>}
      <span>{money(variant?.price ?? first.price)}</span>
      {sale && <span className="bv-sale-inline">Sale</span>}
    </div>
    {product.options.map((option, index) => option.name !== "Title" && <fieldset className="bv-options" key={option.name}>
      <legend>{option.name}</legend>
      <div className="bv-option-list">{option.values.map(value =>
        <label key={value} className={selected[index] === value ? "bv-option-selected" : ""}>
          <input type="radio" name={`option-${product.handle}-${index}`} value={value} checked={selected[index] === value} onChange={() => selectOption(index, value)} />
          {value}
        </label>)}</div>
    </fieldset>)}
    <div className="bv-quantity-field"><label htmlFor={`quantity-${product.handle}`}>Quantity</label>
      <div className="bv-quantity">
        <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
        <input id={`quantity-${product.handle}`} type="number" min="1" max="99" value={quantity} onChange={e => setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} />
        <button type="button" aria-label="Increase quantity" disabled={quantity >= 99} onClick={() => setQuantity(q => Math.min(99, q + 1))}>+</button>
      </div>
    </div>
    <p className="bv-stock"><span className={variant?.available ? "bv-stock-yes" : "bv-stock-no"} />{variant?.available ? "In stock" : "Sold out"}</p>
    <div className="bv-purchase-buttons">
      <button className="bv-outline-button" disabled={!variant?.available} onClick={() => add()}>{variant?.available ? "Add to cart" : "Sold out"}</button>
      <button className="bv-dark-button" disabled={!variant?.available} onClick={() => add(true)}>Buy it now</button>
    </div>
  </div>;
}

export function ProductDetails({ product, initialVariant }: { product: Product; initialVariant?: number }) {
  const [zoom, setZoom] = useState<number | null>(null);
  const [zoomDirection, setZoomDirection] = useState(1);
  const zoomTouch = useRef<number | null>(null);
  const images = product.images;
  function step(delta: number) {
    if (!images.length) return;
    setZoomDirection(delta);
    setZoom(i => ((i ?? 0) + delta + images.length) % images.length);
  }
  useEffect(() => {
    if (zoom === null) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const delta = e.key === "ArrowRight" ? 1 : -1;
        setZoomDirection(delta);
        setZoom(i => ((i ?? 0) + delta + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [zoom, images.length]);
  return <main id="MainContent" className="bv-detail bv-width">
    <div className="bv-detail-gallery">
      {images.length ? <ProductGallery images={images} title={product.title} onOpen={index => { setZoomDirection(1); setZoom(index); }} />
        : <div className="bv-no-image">AiryShoes</div>}
    </div>
    <div className="bv-detail-info"><ProductForm product={product} initialVariant={initialVariant} />
      <div className="bv-rich-text bv-description" dangerouslySetInnerHTML={{ __html: product.description }} />
    </div>
    {zoom !== null && <div className="bv-zoom-overlay" role="dialog" aria-modal="true" aria-label="Product media" onClick={() => setZoom(null)}
      onTouchStart={e => { zoomTouch.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (zoomTouch.current !== null) {
          const distance = e.changedTouches[0].clientX - zoomTouch.current;
          if (Math.abs(distance) > 45) step(distance < 0 ? 1 : -1);
        }
        zoomTouch.current = null;
      }}>
      <button className="bv-zoom-close" aria-label="Close media" onClick={() => setZoom(null)}><Icon name="close" /></button>
      <button className="bv-zoom-prev" aria-label="Previous image" onClick={e => { e.stopPropagation(); step(-1); }}>‹</button>
      <img key={zoom} className={`bv-zoom-image ${zoomDirection < 0 ? "is-previous" : ""}`} src={images[zoom]} alt={product.title} onClick={e => e.stopPropagation()} />
      <button className="bv-zoom-next" aria-label="Next image" onClick={e => { e.stopPropagation(); step(1); }}>›</button>
    </div>}
  </main>;
}

export function QuickAdd({ product, onClose }: { product: Product; onClose: () => void }) {
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [onClose]);
  return <div className="bv-quick-overlay" onClick={onClose}>
    <section className="bv-quick-modal" role="dialog" aria-modal="true" aria-label={`Choose options for ${product.title}`} onClick={e => e.stopPropagation()}>
      <button className="bv-quick-close" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      <div className="bv-quick-image">{product.images[0] && <img src={product.images[0]} alt={product.title} />}</div>
      <ProductForm product={product} quick onAdded={onClose} />
      <Link className="bv-text-button" href={`/products/${product.handle}`} onClick={onClose}>View full details</Link>
    </section>
  </div>;
}
