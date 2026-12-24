"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

interface DragState { pointer: number; x: number; left: number; dragging: boolean }

export function ProductGallery({ images, title, onOpen }: {
  images: string[]; title: string; onOpen: (index: number) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const drag = useRef<DragState | null>(null);
  const suppressClick = useRef(false);
  const activeIndex = useRef(0);
  const [active, setActive] = useState(0);

  function goTo(index: number, smooth = true) {
    const track = viewport.current;
    if (!track) return;
    const next = Math.max(0, Math.min(images.length - 1, index));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: next * track.clientWidth, behavior: smooth && !reduce ? "smooth" : "auto" });
  }

  function updateSlides() {
    const track = viewport.current;
    if (!track || !track.clientWidth) return;
    const position = track.scrollLeft / track.clientWidth;
    const next = Math.max(0, Math.min(images.length - 1, Math.round(position)));
    if (next !== activeIndex.current) {
      activeIndex.current = next;
      setActive(next);
    }
    Array.from(track.children).forEach((slide, index) => {
      const offset = Math.max(-1, Math.min(1, index - position));
      const element = slide as HTMLElement;
      element.style.setProperty("--bv-slide-shift", `${offset * -3}%`);
      element.style.setProperty("--bv-slide-scale", String(1 + Math.abs(offset) * .045));
      element.style.setProperty("--bv-slide-opacity", String(1 - Math.abs(offset) * .18));
    });
  }

  function scheduleUpdate() {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => { frame.current = null; updateSlides(); });
  }

  useEffect(() => {
    const resize = () => {
      const track = viewport.current;
      if (track) track.scrollTo({ left: activeIndex.current * track.clientWidth, behavior: "auto" });
    };
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    const strip = thumbnails.current;
    const thumb = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    const stripBox = strip.getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    if (thumbBox.left < stripBox.left || thumbBox.right > stripBox.right) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      strip.scrollTo({ left: strip.scrollLeft + thumbBox.left - stripBox.left - (strip.clientWidth - thumb.clientWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    }
  }, [active]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    goTo(activeIndex.current + (event.key === "ArrowRight" ? 1 : -1));
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { pointer: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft, dragging: false };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const delta = event.clientX - state.x;
    if (!state.dragging && Math.abs(delta) < 6) return;
    if (!state.dragging) {
      state.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.classList.add("is-dragging");
    }
    event.preventDefault();
    event.currentTarget.scrollLeft = state.left - delta;
    scheduleUpdate();
  }
  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    if (!state.dragging) return;
    const track = event.currentTarget;
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    track.classList.remove("is-dragging");
    suppressClick.current = true;
    window.setTimeout(() => { suppressClick.current = false; }, 0);
    goTo(Math.round(track.scrollLeft / track.clientWidth));
  }

  return <div className="bv-horizontal-gallery" aria-label="Product photos">
    <div className="bv-gallery-viewport" ref={viewport} tabIndex={0} aria-label="Scrollable product photos"
      onScroll={scheduleUpdate} onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={finishDrag} onPointerCancel={finishDrag} onPointerLeave={event => { if (!drag.current?.dragging) finishDrag(event); }}>
      {images.map((src, index) => <div className="bv-gallery-slide" key={src + index}>
        <button aria-label={`Open media ${index + 1} in modal`} onClick={() => { if (!suppressClick.current) onOpen(index); }}>
          <img src={src} alt={`${title} – ${index + 1}`} loading={index ? "lazy" : "eager"} draggable={false} />
        </button>
      </div>)}
    </div>
    {images.length > 1 && <>
      <div className="bv-gallery-navigation">
        <button aria-label="Previous photo" disabled={active === 0} onClick={() => goTo(active - 1)}>‹</button>
        <div className="bv-gallery-thumbnails" ref={thumbnails}>
          {images.map((src, index) => <button key={src + index} className={index === active ? "is-active" : ""}
            aria-label={`Show photo ${index + 1}`} aria-current={index === active ? "true" : undefined} onClick={() => goTo(index)}>
            <img src={src} alt="" loading="lazy" />
          </button>)}
        </div>
        <button aria-label="Next photo" disabled={active === images.length - 1} onClick={() => goTo(active + 1)}>›</button>
      </div>
      <p className="bv-gallery-count" aria-live="polite">{active + 1} / {images.length}</p>
    </>}
  </div>;
}
