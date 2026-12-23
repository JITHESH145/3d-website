"use client";

/**
 * The one place GSAP plugins are registered. Import gsap and its plugins from here,
 * never from "gsap" directly, so registration cannot be skipped or repeated.
 */
import gsap from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother, SplitText);

if (typeof window !== "undefined") {
  // Phone browsers resize the viewport every time the address bar slides away.
  // Re-measuring on each of those makes pinned sections jump.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** Motion tokens from DESIGN.md, in GSAP's units (seconds, ease names). */
export const motion = {
  dur: { press: 0.09, fast: 0.16, base: 0.28, reveal: 0.6, scene: 1.2, film: 1.6 },
  stagger: { line: 0.07, item: 0.06 },
  ease: {
    out: "power3.out",
    inOut: "power2.inOut",
    line: "expo.out",
    settle: "back.out(1.4)",
    scrub: "none",
  },
  scrubSmooth: 0.6,
  /** Seconds the page takes to catch up with the wheel (ScrollSmoother, mouse and trackpad only). */
  smooth: 0.9,
} as const;

/**
 * The `scrub` value for a scroll-driven animation. Where inertial scrolling is on, the
 * page position is already eased, so the animation follows it exactly: easing it a
 * second time makes everything trail behind the wheel. Elsewhere (phones, touch) the
 * scrub does the easing itself.
 */
export const scrubValue = (): true | number => (ScrollSmoother.get() ? true : motion.scrubSmooth);

export { gsap, ScrollSmoother, ScrollTrigger, SplitText, useGSAP };
