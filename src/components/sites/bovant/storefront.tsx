"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { asset } from "./data";
import { findProduct, money, searchCatalog } from "./catalog";
import { Icon, SocialLinks } from "./store-icons";
import { useStore } from "./store-context";
import { useStoreMotion } from "./store-motion";
import "./bovant.css";
import "./store-pages.css";
import "./store-motion.css";
import "./navigation-motion.css";
import "./product-gallery.css";

const navigation = [
  { label: "Home Page", href: "/" },
  { label: "Best Seller", href: "/collections/best-selling" },
  { label: "Contact us", href: "/pages/contact" },
];
const announcements = ["Buy 1 NIKE SB Get 40% Discount", "Buy 3 Items Get Free Shipping"];

export function Storefront({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lines, cartOpen, setCartOpen, updateQuantity } = useStore();
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  const [menuBehindSearch, setMenuBehindSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [panelTop, setPanelTop] = useState(0);
  const [menuHeight, setMenuHeight] = useState(0);
  const [headerHidden, setHeaderHidden] = useState(false);
  const header = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const previousPath = useRef(pathname);
  useStoreMotion(pathname);

  useEffect(() => {
    let last = window.scrollY;
    const scroll = () => {
      const next = Math.max(0, window.scrollY);
      if (Math.abs(next - last) > 4) {
        setHeaderHidden(next > (header.current?.offsetHeight ?? 110) && next > last);
        last = next;
      }
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      setPanel(null);
      setCartOpen(false);
      setHeaderHidden(false);
    }
  }, [pathname, setCartOpen]);

  useEffect(() => {
    if (!panel && !cartOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (panel === "search") input.current?.focus();
    if (cartOpen) document.querySelector<HTMLElement>(".bv-cart-close")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (cartOpen) setCartOpen(false);
        else setPanel(panel === "search" && menuBehindSearch ? "menu" : null);
        requestAnimationFrame(() => trigger.current?.focus());
      }
      if (event.key === "Tab" && (cartOpen || panel === "search")) {
        const dialog = document.querySelector<HTMLElement>(cartOpen ? ".bv-cart-panel" : ".bv-search-panel");
        const controls = dialog?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])");
        if (!controls?.length) return;
        if (event.shiftKey && document.activeElement === controls[0]) {
          event.preventDefault(); controls[controls.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) {
          event.preventDefault(); controls[0].focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", key); };
  }, [panel, cartOpen, menuBehindSearch, setCartOpen]);

  function openPanel(next: "menu" | "search", element: HTMLElement) {
    trigger.current = element;
    const bounds = header.current?.getBoundingClientRect();
    setPanelTop(Math.max(0, bounds?.top ?? 0));
    setMenuHeight(window.innerHeight - Math.max(0, bounds?.bottom ?? 118));
    setMenuBehindSearch(next === "search" && panel === "menu");
    setQuery("");
    setHeaderHidden(false);
    setPanel(next);
  }
  function closePanel() {
    setPanel(panel === "search" && menuBehindSearch ? "menu" : null);
    setMenuBehindSearch(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function closeCart() {
    setCartOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPanel(null);
    setMenuBehindSearch(false);
    router.push("/search?q=" + encodeURIComponent(query.trim()));
  }
  const matches = searchCatalog(query).slice(0, 6);
  const cartItems = lines.flatMap(line => {
    const product = findProduct(line.handle);
    const variant = product?.variants.find(v => v.id === line.variantId);
    return product && variant ? [{ ...line, product, variant }] : [];
  });
  const total = cartItems.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0);
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const searchOpen = panel === "search";
  const menuOpen = panel === "menu" || (searchOpen && menuBehindSearch);

  return <div className="bovant">
    <a className="bv-skip" href="#MainContent">Skip to content</a>
    <div className="bv-announcement" aria-label="Announcement bar">
      <Link className="bv-ticker-link" href="/collections/best-selling" aria-label={announcements.join(". ")}>
        <span className="bv-ticker-track" aria-hidden="true">
          {[0, 1].map(group => <span className="bv-ticker-group" key={group}>
            {Array.from({ length: 12 }, (_, repeat) => announcements.map((message, index) =>
              <span className="bv-ticker-item" key={`${repeat}-${index}`}>
                {message}<span className="bv-ticker-dot">•</span>
              </span>))}
          </span>)}
        </span>
      </Link>
    </div>
    <header ref={header} className={`bv-header ${headerHidden && !panel && !cartOpen ? "bv-header-hidden" : ""}`}>
      <div className="bv-header-inner bv-width">
        <nav className="bv-desktop-nav" aria-label="Main navigation">
          {navigation.map(n => <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined}>{n.label}</Link>)}
        </nav>
        <button className={`bv-menu-toggle bv-icon-button ${menuOpen ? "is-open" : ""}`} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={e => menuOpen ? closePanel() : openPanel("menu", e.currentTarget)}>
          <Icon name="hamburger" className="bv-menu-open-icon" /><Icon name="close" className="bv-menu-close-icon" />
        </button>
        <Link className="bv-logo" href="/" aria-label="AiryShoes home"><img src={asset("airyshoes-logo.png")} alt="AiryShoes" width="600" height="311" /></Link>
        <div className="bv-header-actions">
          <button className={`bv-icon-button bv-search-toggle ${searchOpen ? "is-open" : ""}`} aria-label="Search" aria-haspopup="dialog" aria-expanded={searchOpen} onClick={e => openPanel("search", e.currentTarget)}><Icon name="search" /></button>
          <Link className="bv-icon-button bv-account" aria-label="Log in" href="/account"><Icon name="account" /></Link>
          <button className={`bv-icon-button bv-cart-button ${cartOpen ? "is-open" : ""}`} aria-label={`Cart${count ? `, ${count} items` : ""}`} aria-haspopup="dialog" aria-expanded={cartOpen} onClick={e => {
            trigger.current = e.currentTarget; setPanel(null); setHeaderHidden(false); setCartOpen(true);
          }}><Icon name="cart-empty" />{count > 0 && <span className="bv-cart-count">{count}</span>}</button>
        </div>
      </div>
      <div className={`bv-mobile-menu ${menuOpen ? "is-open" : ""}`} style={{ height: menuHeight }} inert={!menuOpen} aria-hidden={!menuOpen}>
        <nav aria-label="Mobile navigation">{navigation.map(n => <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined} onClick={() => setPanel(null)}>{n.label}</Link>)}</nav>
        <div className="bv-menu-bottom"><Link href="/account" onClick={() => setPanel(null)}><Icon name="account" /> Log in</Link><SocialLinks /></div>
      </div>
    </header>
    <div className={`bv-overlay bv-search-overlay ${searchOpen ? "is-open" : ""}`} style={{ top: panelTop }} inert={!searchOpen} aria-hidden={!searchOpen} onMouseDown={closePanel}>
      <section role="dialog" aria-modal="true" aria-label="Search" className="bv-search-panel" onMouseDown={e => e.stopPropagation()}>
        <div className="bv-search-row">
          <form onSubmit={submitSearch} role="search" className="bv-search-form">
            <label htmlFor="bv-search">Search</label>
            <input ref={input} id="bv-search" name="q" type="search" value={query} onChange={e => setQuery(e.target.value)} autoComplete="off" />
            <button aria-label="Submit search"><Icon name="search" /></button>
          </form>
          <button className="bv-icon-button" aria-label="Close search" onClick={closePanel}><Icon name="close" /></button>
        </div>
        {query.trim() && <div className="bv-search-results" aria-live="polite">
          {matches.map(p => <Link key={p.handle} href={`/products/${p.handle}`} onClick={() => { setPanel(null); setMenuBehindSearch(false); }}>
            {p.images[0] && <img src={p.images[0]} alt="" />}{p.title}
          </Link>)}
          <Link className="bv-search-all" href={`/search?q=${encodeURIComponent(query.trim())}`} onClick={() => { setPanel(null); setMenuBehindSearch(false); }}>Search for “{query}”</Link>
        </div>}
      </section>
    </div>
    <div className={`bv-overlay bv-cart-overlay ${cartOpen ? "is-open" : ""}`} inert={!cartOpen} aria-hidden={!cartOpen} onMouseDown={closeCart}>
      <section role="dialog" aria-modal="true" aria-label="Your cart" className="bv-cart-panel" onMouseDown={e => e.stopPropagation()}>
        <button className="bv-icon-button bv-cart-close" aria-label="Close cart" onClick={closeCart}><Icon name="close" /></button>
        {cartItems.length === 0 ? <div className="bv-cart-content">
          <h2>Your cart is empty</h2>
          <Link className="bv-dark-button" href="/collections/all" onClick={closeCart}>Continue shopping</Link>
          <h3>Have an account?</h3>
          <p><Link href="/account" onClick={closeCart}>Log in</Link> to check out faster.</p>
        </div> : <>
          <div className="bv-cart-heading"><h2>Your cart</h2></div>
          <div className="bv-cart-items">{cartItems.map(({ product, variant, quantity }) =>
            <div className="bv-cart-item" key={variant.id}>
              <Link href={`/products/${product.handle}`} onClick={closeCart}>{product.images[0] && <img src={product.images[0]} alt={product.title} />}</Link>
              <div><Link href={`/products/${product.handle}`} onClick={closeCart}>{product.title}</Link>
                <p>{variant.title !== "Default Title" && variant.title}</p><p>{money(variant.price)}</p>
                <div className="bv-quantity"><button aria-label="Decrease quantity" onClick={() => updateQuantity(variant.id, quantity - 1)}>−</button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => updateQuantity(variant.id, quantity + 1)}>+</button></div>
                <button className="bv-text-button" onClick={() => updateQuantity(variant.id, 0)}>Remove</button>
              </div>
            </div>)}</div>
          <div className="bv-cart-summary"><p>Subtotal <strong>{money(total)}</strong></p><Link className="bv-dark-button" href="/checkout" onClick={closeCart}>Check out</Link>
            <Link className="bv-text-button" href="/cart" onClick={closeCart}>View cart</Link></div>
        </>}
      </section>
    </div>
    {children}
    <footer className="bv-footer">
      <div className="bv-footer-top">
        <nav aria-label="Policies">
          <Link href="/policies/refund-policy">Refund Policy</Link>
          <Link href="/policies/privacy-policy">Privacy Policy</Link>
          <Link href="/policies/terms-of-service">Terms of Service</Link>
        </nav><SocialLinks />
      </div>
      <div className="bv-footer-bottom"><div className="bv-width">
        <span>© 2026, <Link href="/">AiryShoes</Link></span>
        <Link href="/pages/shopify">Powered by Shopify</Link>
        <Link href="/policies/privacy-policy">Privacy policy</Link>
        <Link href="/policies/refund-policy">Refund policy</Link>
        <Link href="/policies/terms-of-service">Terms of service</Link>
        <Link href="/policies/contact-information">Contact information</Link>
      </div></div>
    </footer>
  </div>;
}
