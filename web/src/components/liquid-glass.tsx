"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import "./liquid-glass.css";

/** The two pieces that stand over the picture and are large enough for a bent edge to read: the bar and the villa's stage card. */
const BENDS = ".site-nav__glass, .house__stages";
/** The pieces that take light under the pointer: panels and the one linked card (see the tiers in liquid-glass.css). */
const LIT = '.glass:not(.glass--on-photo, .review), .gallery__all, [data-lg="panel"]';

const SVG = "http://www.w3.org/2000/svg";
/** How far in from the edge the glass curves, and how far it moves the picture there (px). */
const BEZEL = 26;
const STRENGTH = 58;

/**
 * A picture of which way the glass bends at each point: red is sideways, green is up and
 * down, mid grey is flat. Only a band along the rounded edge bends, and it pulls the
 * picture in from the middle, the way the lip of a thick lens does.
 */
function bendMap(width: number, height: number, radius: number) {
  const w = Math.max(2, Math.round(width / 2));
  const h = Math.max(2, Math.round(height / 2));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(w, h);
  const r = Math.min(radius, width / 2, height / 2);
  const bezel = Math.min(BEZEL, height / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = ((x + 0.5) / w) * width - width / 2;
      const py = ((y + 0.5) / h) * height - height / 2;
      // Distance to the edge of a rounded rectangle, and the direction out of it.
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = r - corner - Math.min(Math.max(qx, qy), 0);
      let nx = 0;
      let ny = 0;
      if (corner > 0) {
        nx = (Math.max(qx, 0) / corner) * Math.sign(px);
        ny = (Math.max(qy, 0) / corner) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const curve = Math.min(1, Math.max(0, 1 - inside / bezel)) ** 2;
      const i = (y * w + x) * 4;
      image.data[i] = 128 - nx * curve * 127;
      image.data[i + 1] = 128 - ny * curve * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function make(name: string, attributes: Record<string, string | number>) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

/** Only Chromium can bend a backdrop, and only a desktop should be asked to. */
function canBend() {
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  return Boolean(
    brands?.some(({ brand }) => brand === "Chromium") &&
      window.matchMedia(
        "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-transparency: no-preference)",
      ).matches,
  );
}

/**
 * The live half of the liquid glass: light under the pointer, and bent edges where the
 * browser can draw them. Without it the panels are still glass; see liquid-glass.css.
 */
export function LiquidGlass() {
  const pathname = usePathname();

  useEffect(() => {
    if (document.documentElement.dataset.glass !== "liquid") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const target = event.target instanceof Element ? event.target : null;
        const panel =
          target?.closest(".site-nav__bar")?.querySelector<HTMLElement>(".site-nav__glass") ??
          target?.closest<HTMLElement>(LIT);
        if (!panel) return;
        const box = panel.getBoundingClientRect();
        panel.style.setProperty("--lx", `${event.clientX - box.left}px`);
        panel.style.setProperty("--ly", `${event.clientY - box.top}px`);
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
    };
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.glass !== "liquid" || !canBend()) return;
    const defs = make("svg", { width: 0, height: 0, "aria-hidden": "true" });
    defs.style.position = "absolute";
    document.body.append(defs);
    const panels = [...document.querySelectorAll<HTMLElement>(BENDS)];

    const draw = (panel: HTMLElement) => {
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      if (!width || !height) return;
      const map = bendMap(width, height, parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0);
      if (!map) return;
      // A new id each time: the browser keeps the old drawing if only the filter's insides change.
      const id = `bend-${panels.indexOf(panel)}-${width}x${height}`;
      if (panel.dataset.bend === id) return;
      const size = { x: 0, y: 0, width, height };
      const filter = make("filter", { id, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...size });
      filter.append(
        make("feImage", { href: map, preserveAspectRatio: "none", result: "map", ...size }),
        make("feDisplacementMap", {
          in: "SourceGraphic",
          in2: "map",
          scale: Math.min(STRENGTH, height),
          xChannelSelector: "R",
          yChannelSelector: "G",
        }),
      );
      const old = panel.dataset.bend;
      defs.append(filter);
      panel.style.setProperty("--lg-bend", `url(#${id})`);
      panel.dataset.bend = id;
      if (old) defs.querySelector(`#${CSS.escape(old)}`)?.remove();
    };

    const watcher = new ResizeObserver((entries) => entries.forEach(({ target }) => draw(target as HTMLElement)));
    panels.forEach((panel) => watcher.observe(panel));
    return () => {
      watcher.disconnect();
      panels.forEach((panel) => {
        delete panel.dataset.bend;
        panel.style.removeProperty("--lg-bend");
      });
      defs.remove();
    };
  }, [pathname]);

  return null;
}
