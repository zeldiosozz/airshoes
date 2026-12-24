"use client";

import { useEffect } from "react";

const cards = ".bv-product, .bv-collection";
const headings = ".bv-section-heading, .bv-collections > h2, .bv-page-title, .bv-search-heading";
const galleries = ".bv-gallery-viewport";
const targets = [
  cards, headings, galleries, ".bv-view-all", ".bv-contact-form", ".bv-cart-page-row",
  ".bv-checkout-summary", ".bv-account-details", ".bv-cart-page-total", ".bv-empty-cart",
  ".bv-page-search", ".bv-catalog-toolbar", ".bv-detail-info > .bv-product-form",
  ".bv-description", ".bv-inner-page > .bv-rich-text", ".bv-policy-page .bv-rich-text p",
  ".bv-policy-page .bv-rich-text h2", ".bv-policy-page .bv-rich-text h3",
].join(", ");

export function useStoreMotion(pathname: string) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".bovant");
    if (!root || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const registered = new Set<HTMLElement>();
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const element = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          element.classList.remove("bv-motion-pending");
          element.classList.add("bv-motion-visible");
        } else {
          const above = entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0);
          element.classList.remove("bv-motion-visible", "bv-motion-enter");
          element.classList.toggle("bv-motion-from-top", above);
          element.classList.add("bv-motion-pending");
        }
      }
    }, { threshold: 0 });

    function register(element: HTMLElement) {
      if (registered.has(element) || !element.closest("main")) return;
      registered.add(element);
      element.classList.add("bv-motion-target");
      if (element.matches(cards)) element.classList.add("bv-motion-card");
      if (element.matches(headings)) element.classList.add("bv-motion-heading");
      if (element.matches(galleries)) element.classList.add("bv-motion-gallery");
      const position = element.parentElement ? Array.from(element.parentElement.children).indexOf(element) : 0;
      element.style.setProperty("--bv-motion-delay", `${Math.max(0, position % 4) * 65}ms`);
      const bounds = element.getBoundingClientRect();
      if (bounds.top < window.innerHeight && bounds.bottom > 0) {
        element.classList.add("bv-motion-visible");
        if (pathname !== "/" && bounds.height > 0 && bounds.bottom > 0) element.classList.add("bv-motion-enter");
      } else {
        element.classList.toggle("bv-motion-from-top", bounds.bottom <= 0);
        element.classList.add("bv-motion-pending");
      }
      reveal.observe(element);
    }

    function scan(node: Element) {
      if (node instanceof HTMLElement && node.matches(targets)) register(node);
      node.querySelectorAll<HTMLElement>(targets).forEach(register);
    }

    scan(root);
    const mutations = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => { if (node instanceof Element) scan(node); });
        record.removedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          for (const element of registered) {
            if (!root.contains(element) && (node === element || node.contains(element))) {
              reveal.unobserve(element);
              registered.delete(element);
            }
          }
        });
      }
    });
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      reveal.disconnect();
      registered.forEach(element => {
        element.classList.remove("bv-motion-target", "bv-motion-card", "bv-motion-heading", "bv-motion-gallery", "bv-motion-enter", "bv-motion-from-top", "bv-motion-pending", "bv-motion-visible");
        element.style.removeProperty("--bv-motion-delay");
      });
    };
  }, [pathname]);
}
