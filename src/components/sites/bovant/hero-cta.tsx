"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

export function HeroCta() {
  const sweep = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = sweep.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    function start() {
      if (!motion.matches) element?.classList.add("is-sweeping");
    }
    function stop() {
      window.clearTimeout(timer);
      element?.classList.remove("is-sweeping");
    }
    function finished(event: AnimationEvent) {
      if (event.animationName !== "bv-cta-sweep" || !element) return;
      element.classList.remove("is-sweeping");
      const value = getComputedStyle(element).getPropertyValue("--cta-sweep-pause").trim();
      const amount = Number.parseFloat(value);
      const milliseconds = Number.isFinite(amount) ? amount * (value.endsWith("ms") ? 1 : 1000) : 2000;
      if (milliseconds <= 0) element.getBoundingClientRect();
      timer = window.setTimeout(start, Math.max(0, milliseconds));
    }
    function motionChanged() { stop(); start(); }

    element.addEventListener("animationend", finished);
    motion.addEventListener("change", motionChanged);
    start();
    return () => {
      stop();
      element.removeEventListener("animationend", finished);
      motion.removeEventListener("change", motionChanged);
    };
  }, []);

  return <Link className="bv-light-button" href="/collections/all">
    SHOP NOW<span ref={sweep} className="bv-cta-sweep" aria-hidden="true" />
  </Link>;
}
