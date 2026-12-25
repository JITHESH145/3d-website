"use client";

import { useEffect } from "react";
import { ScrollSmoother, ScrollTrigger } from "@/lib/gsap";

/** How long after arriving the page may still change length (the villa loads and pins itself). */
const SETTLE_MS = 16000;

/**
 * Arriving on the home page at a section (/#contact from the photos page, or a shared
 * link). The browser jumps before the pinned sections exist, so it lands in the wrong
 * place. This holds the target in place each time the page is measured again, and lets
 * go the moment the visitor scrolls for themselves.
 */
export function HashScroll() {
  useEffect(() => {
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (!target) return;

    const align = () => {
      const smoother = ScrollSmoother.get();
      const scroll = smoother ? smoother.scrollTop() : window.scrollY;
      const top = Math.max(0, target.getBoundingClientRect().top + scroll);
      if (smoother) smoother.scrollTop(top);
      else window.scrollTo({ top, behavior: "instant" });
    };

    let frame = 0;
    const onRefresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(align);
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const stop = () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      inputs.forEach((name) => window.removeEventListener(name, stop));
    };
    const timer = window.setTimeout(stop, SETTLE_MS);
    ScrollTrigger.addEventListener("refresh", onRefresh);
    inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    onRefresh();
    return stop;
  }, []);
  return null;
}
