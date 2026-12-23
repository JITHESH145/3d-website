"use client";

import { gsap, motion, ScrollSmoother, useGSAP } from "@/lib/gsap";

/**
 * Inertial scrolling: the page glides to where the wheel has sent it instead of
 * stepping there. Mouse and trackpad only; a finger already scrolls with momentum,
 * so phones keep the browser's own scrolling. Off under reduced motion.
 *
 * Rendered before everything else in the layout so that its effect runs first:
 * ScrollSmoother has to exist before any ScrollTrigger is created.
 */
export function SmoothScroll() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const smoother = ScrollSmoother.create({
        wrapper: "#smooth-wrapper",
        content: "#smooth-content",
        smooth: motion.smooth,
        smoothTouch: false,
        effects: false,
      });
      return () => smoother.kill();
    });
  });
  return null;
}
