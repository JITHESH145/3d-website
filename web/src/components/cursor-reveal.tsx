"use client";

import { useEffect } from "react";
import { gsap } from "@/lib/gsap";
import "./cursor-reveal.css";

/**
 * The liquid cursor reveal.
 *
 * Moving the pointer over a dark section opens its ground like a thin film of liquid and
 * shows the background picture (and a faint drafting grid) underneath. The film trails
 * the pointer, curls a little with its speed, closes again and settles.
 *
 * How it is made, and why:
 * - The site's WebGL budget is spent (vines and villa), so this is a small fluid solver
 *   on the CPU: a grid of ink and velocity a few thousand cells large, pushed by the
 *   pointer, carried along its own flow, kept incompressible, diffused and decayed. Only
 *   the cells that hold ink are worked on.
 * - The ink becomes a soft-edged shape (smoothed up to a finer mask), and an ordinary 2D
 *   canvas draws the picture through it. The canvas lives inside the section at z-index
 *   -1: above the section's ground, below every piece of content in it. It takes no
 *   pointer events. Text, photographs, drawings, forms and buttons are never under it,
 *   filtered by it or moved by it.
 * - The canvas is screen-sized and is held still on the screen while the section scrolls
 *   or tilts beneath it, so the picture it shows lines up exactly with the real one.
 * - What it draws is tone-mapped under a fixed ceiling (see CEILING), so the site's text
 *   keeps WCAG AA contrast over the brightest part of the picture. Text too weak for
 *   even that is found per section and the film stays shut around it, as it does
 *   behind every form and field (see scan).
 *
 * Cost: nothing until the pointer moves over a toned section; the frame loop stops as
 * soon as the last ink has gone; canvases are freed after a while. Off under reduced
 * motion, without a mouse, with data saving on, on low-memory devices, in a hidden tab,
 * and for good once its own frame-time check says the device cannot keep up.
 *
 * To switch it off: remove <CursorReveal /> from app/(site)/layout.tsx, or put
 * data-cursor-reveal="off" on <html> (or on one section to exempt just that one).
 */

/** Every toned ground except the light page, unless a section opts out. */
const HOSTS = '[data-tone]:not([data-tone="paper"]):not([data-cursor-reveal="off"])';
/** What the film stays shut behind, whatever it is standing on. */
const CONTROLS = "form, input, textarea, select, iframe, dialog";

type Rgb = readonly [number, number, number];

/** The picture is multiplied by this, so no part of it can come out brighter. */
const TINT: Rgb = [56, 60, 63];
/** The meniscus line and the drafting grid: the logo's copper, held under the same ceiling. */
const RIM: Rgb = [76, 54, 39];

const linear = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/**
 * The brightest anything on the canvas can be (relative luminance, about 0.044). Every
 * pixel is a mix of colours at or under it. Copper and mist text on it measure 5:1.
 */
const CEILING = Math.max(luminance(...TINT), luminance(...RIM));
/** A section's own ground, near enough, for working out what sits behind text in a glass card. */
const GROUND = 0.006;

/** Mask pixels along one side of a solver cell. */
const K = 4;
/** Cells worked on around the ink. */
const PAD = 3;
/** Cells at the grid's edge that never hold ink, so neighbours can be read without checks. */
const EDGE = 3;

const TUNE = {
  /** Seconds-free numbers below are per frame at 60 frames a second. */
  inkKeep: 0.969, // share of the ink left after a frame
  inkDrain: 0.0026, // and a little more gone, so it reaches nothing
  inkSpread: 0.2, // how readily ink runs into the next cell
  flowKeep: 0.93, // how long the liquid keeps moving
  drag: 0.42, // how much of the pointer's speed the liquid takes up
  flowMax: 1.7, // cells per frame
  wobble: 0.55, // sideways sway laid along the path, which curls the trail
  wobbleLength: 70, // px of travel per sway
  inkLength: 30, // px of travel that lays down about two thirds of the ink
  fast: 2.2, // px per ms that counts as a fast pointer
  pressure: 8, // passes that keep the flow incompressible
  /** The film opens between these ink levels, and clears fully by the third. */
  edge0: 0.1,
  edge1: 0.24,
  body1: 0.8,
  bodyMin: 0.56,
  /** The meniscus: the ink level it follows and its half width in mask pixels. */
  rimAt: 0.17,
  rimWidth: 1.15,
} as const;

/** Light falls from the top left, as on the glass panels. */
const LIGHT_X = -0.56;
const LIGHT_Y = -0.83;

const clamp = (value: number, min: number, max: number) => (value < min ? min : value > max ? max : value);
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

type Pool = {
  wrap: HTMLDivElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  host: HTMLElement | null;
  look: CSSStyleDeclaration | null;
  /** Ink, and the flow across and down (cells per frame). */
  d: Float32Array;
  u: Float32Array;
  v: Float32Array;
  /** Where the grid's first cell sits in the section, in cells. */
  gx: number;
  gy: number;
  /** The cells that hold ink; x1 < x0 when there is none. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** What was drawn last frame, in canvas pixels. */
  px: number;
  py: number;
  pw: number;
  ph: number;
  /** Section to screen, and back. */
  m: Float64Array;
  inv: Float64Array;
  moved: boolean;
  css: string;
  /** Where the film must stay shut (0) around text that could not take it, per section cell. */
  lim: Float32Array | null;
  limCols: number;
  limRows: number;
  limW: number;
  limH: number;
  scannedAt: number;
  /** Distance travelled by the pointer, for the sway. */
  path: number;
  frozen: boolean;
};

type Sample = { x: number; y: number; t: number; host: HTMLElement };

type Stats = {
  frames: number;
  running: boolean;
  starts: number;
  cpu: number;
  cpuMax: number;
  scale: number;
  cell: number;
  disabled: string;
  ceiling: number;
  scans: number;
  scanMs: number;
};

function createReveal(): () => void {
  const root = document.documentElement;
  const picture = document.querySelector<HTMLImageElement>(".backdrop__img");
  const backdrop = picture?.closest<HTMLElement>(".backdrop");
  if (!picture || !backdrop) return () => {};

  const device = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  const memory = device.deviceMemory ?? 8;
  /** Data saving or very little memory: not at all. A modest machine: at a lower resolution. */
  const capable = !device.connection?.saveData && memory > 2;
  const modest = memory <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;

  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const stats: Stats = { frames: 0, running: false, starts: 0, cpu: 0, cpuMax: 0, scale: 0, cell: 0, disabled: "", ceiling: CEILING, scans: 0, scanMs: 0 };

  let on = false;
  let gaveUp = false;
  let built = false;
  let sizeDirty = true;
  let plateDirty = true;
  let running = false;
  let freeTimer = 0;

  // The screen, the grid and the resolution in use.
  let vw = 0;
  let vh = 0;
  let cell = 16;
  let cols = 0;
  let rows = 0;
  let wide = 0; // mask width
  let radius = 90;
  let scale = 1;
  let tiers: number[] = [1];
  let tier = 0;

  // Working memory shared by both pools: each is used and finished within one step.
  let a0 = new Float32Array(0);
  let a1 = new Float32Array(0);
  let pressure = new Float32Array(0);
  let spread = new Float32Array(0);
  let across = new Float32Array(0);
  let fine = new Float32Array(0);
  const wm = new Float32Array(K);
  const w0 = new Float32Array(K);
  const wp = new Float32Array(K);
  for (let phase = 0; phase < K; phase++) {
    // A quadratic B-spline: smooth, never negative, so the upscaled ink has no ripples.
    const t = (phase + 0.5) / K - 0.5;
    wm[phase] = 0.5 * (0.5 - t) ** 2;
    w0[phase] = 0.75 - t * t;
    wp[phase] = 0.5 * (0.5 + t) ** 2;
  }

  const maskCanvas = document.createElement("canvas");
  const lightCanvas = document.createElement("canvas");
  const plate = document.createElement("canvas");
  const maskCtx = maskCanvas.getContext("2d");
  const lightCtx = lightCanvas.getContext("2d");
  const plateCtx = plate.getContext("2d");
  let maskImage: ImageData | null = null;
  let lightImage: ImageData | null = null;
  let mask32 = new Uint32Array(0);
  let light32 = new Uint32Array(0);
  let plateReady = false;

  const pools: Pool[] = [];
  const queue: Sample[] = [];
  const stroke = { host: null as HTMLElement | null, t: 0, x: 0, y: 0, down: false };

  // Frame pacing, measured only while the page itself is still.
  let warm = 0;
  let paced = 0;
  let slow = 0;
  let strikes = 0;
  let pinned = false;

  function makePool(): Pool | null {
    const wrap = document.createElement("div");
    wrap.className = "cursor-reveal";
    wrap.setAttribute("aria-hidden", "true");
    wrap.hidden = true;
    const canvas = document.createElement("canvas");
    canvas.className = "cursor-reveal__canvas";
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    wrap.append(canvas);
    return {
      wrap,
      canvas,
      ctx,
      host: null,
      look: null,
      d: new Float32Array(0),
      u: new Float32Array(0),
      v: new Float32Array(0),
      gx: 0,
      gy: 0,
      x0: 0,
      y0: 0,
      x1: -1,
      y1: -1,
      px: 0,
      py: 0,
      pw: 0,
      ph: 0,
      m: new Float64Array([1, 0, 0, 1, 0, 0]),
      inv: new Float64Array([1, 0, 0, 1, 0, 0]),
      moved: false,
      css: "",
      lim: null,
      limCols: 0,
      limRows: 0,
      limW: 0,
      limH: 0,
      scannedAt: 0,
      path: 0,
      frozen: false,
    };
  }

  /** Sizes everything for the screen as it is now. Whatever ink there was is dropped. */
  function build() {
    if (!maskCtx || !lightCtx || !plateCtx) return false;
    if (!pools.length) {
      const first = makePool();
      const second = makePool();
      if (!first || !second) return false;
      pools.push(first, second);
    }
    vw = root.clientWidth;
    vh = window.innerHeight;
    if (!vw || !vh) return false;
    cell = clamp(Math.round(vw / 120), 10, 18);
    radius = clamp(vw * 0.064, 74, 124);
    // A tilted, shrunken section shows more of itself than the screen is wide or tall.
    cols = Math.ceil((vw * 1.3) / cell) + 2 * EDGE + 2;
    rows = Math.ceil((vh * 1.45) / cell) + 2 * EDGE + 2;
    wide = cols * K;
    const cells = cols * rows;

    // Sharp where the machine can afford it, never more than about 2.4 megapixels.
    const top = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (vw * vh)));
    tiers = [top, 1, 0.75, 0.5].filter((value, index) => index === 0 || value < top);
    tier = Math.min(tier, tiers.length - 1);
    if (modest) tier = Math.max(tier, tiers.findIndex((value) => value <= 0.75));
    scale = tiers[tier];

    a0 = new Float32Array(cells);
    a1 = new Float32Array(cells);
    pressure = new Float32Array(cells);
    spread = new Float32Array(cells);
    across = new Float32Array(rows * wide);
    fine = new Float32Array(wide * rows * K);
    maskCanvas.width = lightCanvas.width = wide;
    maskCanvas.height = lightCanvas.height = rows * K;
    maskImage = maskCtx.createImageData(wide, rows * K);
    lightImage = lightCtx.createImageData(wide, rows * K);
    mask32 = new Uint32Array(maskImage.data.buffer);
    light32 = new Uint32Array(lightImage.data.buffer);

    for (const pool of pools) {
      pool.d = new Float32Array(cells);
      pool.u = new Float32Array(cells);
      pool.v = new Float32Array(cells);
      pool.x1 = pool.y1 = -1;
      pool.x0 = pool.y0 = 0;
      pool.pw = 0;
      pool.lim = null;
      pool.scannedAt = 0;
      pool.frozen = false;
      pool.canvas.width = Math.round(vw * scale);
      pool.canvas.height = Math.round(vh * scale);
      pool.canvas.style.width = `${vw}px`;
      pool.canvas.style.height = `${vh}px`;
      pool.wrap.hidden = true;
    }
    stroke.down = false;
    built = true;
    sizeDirty = false;
    plateDirty = true;
    stats.scale = scale;
    stats.cell = cell;
    return true;
  }

  /**
   * The picture as the film shows it: the same crop as the real background, shadows
   * lifted, then multiplied down under the ceiling, with a drafting grid over it.
   */
  function buildPlate() {
    plateReady = false;
    if (!plateCtx || !picture || !backdrop || !picture.complete || !picture.naturalWidth) return;
    plate.width = Math.round(vw * scale);
    plate.height = Math.round(vh * scale);
    const box = backdrop.getBoundingClientRect();
    const [alongX, alongY] = getComputedStyle(picture)
      .objectPosition.split(" ")
      .map((part) => (part.endsWith("%") ? parseFloat(part) / 100 : 0.5));
    const fit = Math.max(box.width / picture.naturalWidth, box.height / picture.naturalHeight);
    const width = picture.naturalWidth * fit;
    const height = picture.naturalHeight * fit;
    const x = box.left + (box.width - width) * (alongX ?? 0.5);
    const y = box.top + (box.height - height) * (alongY ?? 0.5);

    const c = plateCtx;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000";
    c.fillRect(0, 0, vw, vh);
    c.drawImage(picture, x, y, width, height);
    // Screened over itself: the dusk jungle comes up out of the black, the sky hardly moves.
    c.globalCompositeOperation = "screen";
    c.drawImage(picture, x, y, width, height);
    // A breath of grey over the blacks, so the film reads as glass even over deep shade.
    c.fillStyle = "rgb(255 255 255 / 0.13)";
    c.fillRect(0, 0, vw, vh);
    c.globalCompositeOperation = "multiply";
    c.fillStyle = `rgb(${TINT.join(" ")})`;
    c.fillRect(0, 0, vw, vh);

    // The drafting grid: hairlines, every fourth one firmer, snapped to whole pixels.
    c.globalCompositeOperation = "source-over";
    const pitch = 52;
    const hair = Math.max(1, 1 / scale);
    const snap = (value: number) => Math.round(value * scale) / scale;
    const startX = ((vw / 2) % pitch) - pitch;
    const startY = ((vh / 2) % pitch) - pitch;
    for (let at = startX; at < vw; at += pitch) {
      const major = Math.round((at - vw / 2) / pitch) % 4 === 0;
      c.fillStyle = `rgb(${RIM.join(" ")} / ${major ? 0.62 : 0.3})`;
      c.fillRect(snap(at), 0, hair, vh);
    }
    for (let at = startY; at < vh; at += pitch) {
      const major = Math.round((at - vh / 2) / pitch) % 4 === 0;
      c.fillStyle = `rgb(${RIM.join(" ")} / ${major ? 0.62 : 0.3})`;
      c.fillRect(0, snap(at), vw, hair);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    plateReady = true;
    plateDirty = false;
  }

  /** Empties a pool and takes its layer out of the section it was in. */
  function release(pool: Pool) {
    if (pool.x1 >= pool.x0 || pool.frozen) {
      pool.d.fill(0);
      pool.u.fill(0);
      pool.v.fill(0);
    }
    pool.x1 = pool.y1 = -1;
    pool.x0 = pool.y0 = 0;
    pool.frozen = false;
    if (pool.pw > 0) {
      pool.ctx.setTransform(1, 0, 0, 1, 0, 0);
      pool.ctx.clearRect(pool.px, pool.py, pool.pw, pool.ph);
      pool.pw = 0;
    }
    pool.wrap.hidden = true;
    pool.wrap.remove();
    pool.host = null;
    pool.look = null;
    pool.lim = null;
    pool.css = "";
  }

  /**
   * Where the section is on the screen right now, as a matrix, whatever the smooth
   * scroll, a pin or the page tilt has done to it. Then the canvas is set against that
   * so it stays exactly over the screen. False when the section is gone or out of sight.
   */
  function measure(pool: Pool) {
    const host = pool.host;
    if (!host || !host.isConnected) return false;
    const box = host.getBoundingClientRect();
    if (box.width === 0 || box.bottom <= 0 || box.top >= vh) return false;

    let a = 1;
    let b = 0;
    let c = 0;
    let d = 1;
    let e = box.left;
    let f = box.top;
    const transform = pool.look?.transform;
    if (transform && transform !== "none") {
      const n = transform.slice(transform.indexOf("(") + 1, -1).split(",").map(Number);
      const flat = !transform.startsWith("matrix3d");
      a = n[0];
      b = n[1];
      c = flat ? n[2] : n[4];
      d = flat ? n[3] : n[5];
      if (a !== 1 || b !== 0 || c !== 0 || d !== 1) {
        // A turned box's bounds are centred on the turned box's own centre, and their size
        // gives the box's own size back exactly (layout sizes are rounded to whole pixels).
        const span = Math.abs(a * d) - Math.abs(b * c);
        const exact = span > 0.2;
        const halfW = exact ? (box.width * Math.abs(d) - box.height * Math.abs(c)) / span / 2 : host.offsetWidth / 2;
        const halfH = exact ? (box.height * Math.abs(a) - box.width * Math.abs(b)) / span / 2 : host.offsetHeight / 2;
        e = box.left + box.width / 2 - (a * halfW + c * halfH);
        f = box.top + box.height / 2 - (b * halfW + d * halfH);
      }
    }
    const det = a * d - b * c;
    if (!det) return false;
    const m = pool.m;
    pool.moved = Math.abs(m[4] - e) > 0.01 || Math.abs(m[5] - f) > 0.01 || m[0] !== a || m[1] !== b;
    m[0] = a;
    m[1] = b;
    m[2] = c;
    m[3] = d;
    m[4] = e;
    m[5] = f;
    const inv = pool.inv;
    inv[0] = d / det;
    inv[1] = -b / det;
    inv[2] = -c / det;
    inv[3] = a / det;
    inv[4] = (c * f - d * e) / det;
    inv[5] = (b * e - a * f) / det;

    // The layer starts at the section's padding edge.
    const css = `matrix(${inv[0].toFixed(6)},${inv[1].toFixed(6)},${inv[2].toFixed(6)},${inv[3].toFixed(6)},${(inv[4] - host.clientLeft).toFixed(3)},${(inv[5] - host.clientTop).toFixed(3)})`;
    if (css !== pool.css) {
      pool.canvas.style.transform = css;
      pool.css = css;
    }

    // Keep the grid under the screen: when the section has moved on, move the ink across it.
    const centreX = inv[0] * (vw / 2) + inv[2] * (vh / 2) + inv[4];
    const centreY = inv[1] * (vw / 2) + inv[3] * (vh / 2) + inv[5];
    const gx = Math.round(centreX / cell - cols / 2);
    const gy = Math.round(centreY / cell - rows / 2);
    if (gx !== pool.gx || gy !== pool.gy) {
      shift(pool, pool.gx - gx, pool.gy - gy);
      pool.gx = gx;
      pool.gy = gy;
    }
    return true;
  }

  /** Moves a pool's ink and flow by whole cells. What leaves the grid is lost. */
  function shift(pool: Pool, dx: number, dy: number) {
    if (pool.x1 < pool.x0) return;
    const x0 = pool.x0 - 2;
    const x1 = pool.x1 + 2;
    const y0 = pool.y0 - 2;
    const y1 = pool.y1 + 2;
    const width = x1 - x0 + 1;
    const height = y1 - y0 + 1;
    // The part of the moved block that is still on the grid.
    const fromX = Math.max(x0, EDGE - dx);
    const toX = Math.min(x1, cols - 1 - EDGE - dx);
    for (const field of [pool.d, pool.u, pool.v]) {
      for (let row = 0; row < height; row++) {
        const start = (y0 + row) * cols + x0;
        a0.set(field.subarray(start, start + width), row * width);
        field.fill(0, start, start + width);
      }
      if (toX < fromX) continue;
      for (let row = 0; row < height; row++) {
        const y = y0 + row + dy;
        if (y < EDGE || y > rows - 1 - EDGE) continue;
        field.set(a0.subarray(row * width + (fromX - x0), row * width + (toX - x0) + 1), y * cols + fromX + dx);
      }
    }
    pool.x0 = Math.max(EDGE, pool.x0 + dx);
    pool.x1 = Math.min(cols - 1 - EDGE, pool.x1 + dx);
    pool.y0 = Math.max(EDGE, pool.y0 + dy);
    pool.y1 = Math.min(rows - 1 - EDGE, pool.y1 + dy);
    if (pool.x1 < pool.x0 || pool.y1 < pool.y0) {
      pool.x1 = pool.y1 = -1;
      pool.x0 = pool.y0 = 0;
    }
  }

  /**
   * Marks the ground the film must not open: behind forms and fields, and around any
   * text that could not keep WCAG AA over the film at its brightest (small slate print,
   * mostly). Everything else on the site clears 4.5:1 against the ceiling by construction.
   * Run when a pool moves into a section, when the section changes size, and every two
   * seconds while the pointer keeps moving there.
   */
  function scan(pool: Pool) {
    const host = pool.host;
    if (!host) return;
    pool.scannedAt = performance.now();
    stats.scans++;
    pool.limW = host.offsetWidth;
    pool.limH = host.offsetHeight;
    pool.limCols = Math.ceil(pool.limW / cell) + 1;
    pool.limRows = Math.ceil(pool.limH / cell) + 1;
    const lim = new Float32Array(pool.limCols * pool.limRows).fill(1);
    let marked = false;

    const parse = (colour: string) => {
      const n = colour.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
      return [n[0], n[1], n[2], n[3] ?? 1] as const;
    };
    /** How much of the film shows through whatever lies between this element and the ground. */
    const through = new Map<Element, number>();
    const passes = (element: Element): number => {
      if (element === host) return 1;
      const known = through.get(element);
      if (known !== undefined) return known;
      const style = getComputedStyle(element);
      let share = style.backgroundImage.includes("url(") ? 0 : 1 - parse(style.backgroundColor)[3];
      if (share > 0.03 && element.parentElement) share *= passes(element.parentElement);
      through.set(element, share);
      return share;
    };
    const ceilingGrey = (level: number) => {
      const c = level <= 0.0031308 ? level * 12.92 : 1.055 * level ** (1 / 2.4) - 0.055;
      return c * 255;
    };

    const inv = pool.inv;
    /** Marks the ground under a box on the screen (and a margin around it) as shut. */
    const shut = (box: DOMRect) => {
      if (!box.width || !box.height) return;
      // The box in the section's own space, whichever way the section is turned.
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (const [x, y] of [
        [box.left, box.top],
        [box.right, box.top],
        [box.left, box.bottom],
        [box.right, box.bottom],
      ]) {
        const lx = inv[0] * x + inv[2] * y + inv[4];
        const ly = inv[1] * x + inv[3] * y + inv[5];
        left = Math.min(left, lx);
        right = Math.max(right, lx);
        top = Math.min(top, ly);
        bottom = Math.max(bottom, ly);
      }
      marked = true;
      // Three cells wider than the box: the softening below takes two of them back.
      const c0 = Math.max(0, Math.floor((left - 8) / cell) - 3);
      const c1 = Math.min(pool.limCols - 1, Math.floor((right + 8) / cell) + 3);
      const r0 = Math.max(0, Math.floor((top - 8) / cell) - 3);
      const r1 = Math.min(pool.limRows - 1, Math.floor((bottom + 8) / cell) + 3);
      for (let row = r0; row <= r1; row++) lim.fill(0, row * pool.limCols + c0, row * pool.limCols + c1 + 1);
    };

    // Forms, fields and embedded sign-in buttons: the film never passes behind them, glass card or not.
    for (const control of host.querySelectorAll(CONTROLS)) shut(control.getBoundingClientRect());

    const range = document.createRange();
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const judged = new Map<Element, boolean>();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.parentElement;
      if (!element || !node.nodeValue?.trim()) continue;
      let weak = judged.get(element);
      if (weak === undefined) {
        const share = passes(element);
        if (share <= 0.03) weak = false;
        else {
          const style = getComputedStyle(element);
          const behind = GROUND + (CEILING - GROUND) * share;
          const grey = ceilingGrey(behind);
          const [r, g, b, alpha] = parse(style.color);
          const text = luminance(r * alpha + grey * (1 - alpha), g * alpha + grey * (1 - alpha), b * alpha + grey * (1 - alpha));
          const size = parseFloat(style.fontSize);
          const large = size >= 24 || (size >= 18.66 && parseInt(style.fontWeight, 10) >= 700);
          const ratio = (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05);
          weak = ratio < (large ? 3 : 4.5);
        }
        judged.set(element, weak);
      }
      if (!weak) continue;
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) shut(box);
    }
    if (marked) {
      // Soften the edge of the shut ground, twice, so the film closes gently towards it.
      const copy = new Float32Array(lim.length);
      for (let pass = 0; pass < 2; pass++) {
        copy.set(lim);
        for (let row = 0; row < pool.limRows; row++) {
          for (let col = 0; col < pool.limCols; col++) {
            let sum = 0;
            let count = 0;
            for (let y = Math.max(0, row - 1); y <= Math.min(pool.limRows - 1, row + 1); y++) {
              for (let x = Math.max(0, col - 1); x <= Math.min(pool.limCols - 1, col + 1); x++) {
                sum += copy[y * pool.limCols + x];
                count++;
              }
            }
            lim[row * pool.limCols + col] = sum / count;
          }
        }
      }
    }
    pool.lim = marked ? lim : null;
    stats.scanMs = Math.max(stats.scanMs, performance.now() - pool.scannedAt);
  }

  /** The pool already in this section, or a spare one moved into it. None if both are busy elsewhere. */
  function poolFor(host: HTMLElement) {
    for (const pool of pools) if (pool.host === host) return pool;
    const spare = pools.find((pool) => !pool.host) ?? pools.find((pool) => pool.x1 < pool.x0 && !pool.frozen);
    if (!spare) return null;
    if (spare.host) release(spare);
    if (getComputedStyle(host).position === "static") host.setAttribute("data-cursor-reveal-host", "static");
    host.append(spare.wrap);
    spare.host = host;
    spare.look = getComputedStyle(host);
    spare.m[4] = NaN;
    if (!measure(spare)) {
      release(spare);
      return null;
    }
    scan(spare);
    return spare;
  }

  /** Lays ink and motion along one stretch of the pointer's path (section space, px). */
  function lay(pool: Pool, ax: number, ay: number, bx: number, by: number, ms: number) {
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy);
    if (length < 0.4) return;
    const time = Math.max(ms, 4);
    const quick = Math.min(1, length / time / TUNE.fast);
    // A fast pointer cuts a slightly wider channel and pulls the liquid harder.
    const reach = (radius * (0.8 + 0.45 * quick)) / cell;
    const steps = Math.max(1, Math.ceil(length / (radius * 0.3)));
    const amount = 1 - Math.exp(-length / steps / TUNE.inkLength);
    let flowX = (dx / time) * (1000 / 60 / cell) * TUNE.drag;
    let flowY = (dy / time) * (1000 / 60 / cell) * TUNE.drag;
    const pace = Math.hypot(flowX, flowY);
    if (pace > TUNE.flowMax) {
      flowX *= TUNE.flowMax / pace;
      flowY *= TUNE.flowMax / pace;
    }
    const { d, u, v } = pool;
    const lowX = EDGE;
    const highX = cols - 1 - EDGE;
    const lowY = EDGE;
    const highY = rows - 1 - EDGE;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      pool.path += length / steps;
      const sway = Math.sin(pool.path / TUNE.wobbleLength) * TUNE.wobble;
      const pushX = flowX - flowY * sway;
      const pushY = flowY + flowX * sway;
      const cx = (ax + dx * t) / cell - pool.gx - 0.5;
      const cy = (ay + dy * t) / cell - pool.gy - 0.5;
      const i0 = Math.max(lowX, Math.ceil(cx - reach));
      const i1 = Math.min(highX, Math.floor(cx + reach));
      const j0 = Math.max(lowY, Math.ceil(cy - reach));
      const j1 = Math.min(highY, Math.floor(cy + reach));
      if (i1 < i0 || j1 < j0) continue;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const far = ((i - cx) * (i - cx) + (j - cy) * (j - cy)) / (reach * reach);
          if (far >= 1) continue;
          const weight = (1 - far) * (1 - far);
          const index = j * cols + i;
          d[index] += (1 - d[index]) * amount * weight;
          u[index] += (pushX - u[index]) * weight * 0.7;
          v[index] += (pushY - v[index]) * weight * 0.7;
        }
      }
      if (pool.x1 < pool.x0) {
        pool.x0 = i0;
        pool.x1 = i1;
        pool.y0 = j0;
        pool.y1 = j1;
      } else {
        pool.x0 = Math.min(pool.x0, i0);
        pool.x1 = Math.max(pool.x1, i1);
        pool.y0 = Math.min(pool.y0, j0);
        pool.y1 = Math.max(pool.y1, j1);
      }
    }
  }

  /** One step of the liquid: carry the flow, keep it incompressible, carry the ink, let it thin. */
  function flow(pool: Pool, rate: number) {
    const { d, u, v } = pool;
    const x0 = Math.max(EDGE, pool.x0 - PAD);
    const x1 = Math.min(cols - 1 - EDGE, pool.x1 + PAD);
    const y0 = Math.max(EDGE, pool.y0 - PAD);
    const y1 = Math.min(rows - 1 - EDGE, pool.y1 + PAD);
    const maxX = cols - 1.001;
    const maxY = rows - 1.001;
    const keep = Math.pow(TUNE.flowKeep, rate);

    // The flow carries itself.
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const index = j * cols + i;
        const x = clamp(i - rate * u[index], 0, maxX);
        const y = clamp(j - rate * v[index], 0, maxY);
        const xi = x | 0;
        const yi = y | 0;
        const fx = x - xi;
        const fy = y - yi;
        const at = yi * cols + xi;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        a0[index] = (u[at] * w00 + u[at + 1] * w10 + u[at + cols] * w01 + u[at + cols + 1] * w11) * keep;
        a1[index] = (v[at] * w00 + v[at + 1] * w10 + v[at + cols] * w01 + v[at + cols + 1] * w11) * keep;
      }
    }
    for (let j = y0; j <= y1; j++) {
      const from = j * cols + x0;
      const to = j * cols + x1 + 1;
      u.set(a0.subarray(from, to), from);
      v.set(a1.subarray(from, to), from);
    }

    // Liquid does not pile up: take out whatever part of the flow squeezes or stretches it.
    for (let j = y0 - 1; j <= y1 + 1; j++) pressure.fill(0, j * cols + x0 - 1, j * cols + x1 + 2);
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const index = j * cols + i;
        spread[index] = 0.5 * (u[index + 1] - u[index - 1] + v[index + cols] - v[index - cols]);
      }
    }
    for (let pass = 0; pass < TUNE.pressure; pass++) {
      for (let j = y0; j <= y1; j++) {
        for (let i = x0; i <= x1; i++) {
          const index = j * cols + i;
          pressure[index] =
            (pressure[index - 1] + pressure[index + 1] + pressure[index - cols] + pressure[index + cols] - spread[index]) * 0.25;
        }
      }
    }
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const index = j * cols + i;
        u[index] -= 0.5 * (pressure[index + 1] - pressure[index - 1]);
        v[index] -= 0.5 * (pressure[index + cols] - pressure[index - cols]);
      }
    }

    // The flow carries the ink.
    for (let j = y0 - 1; j <= y1 + 1; j++) a0.fill(0, j * cols + x0 - 1, j * cols + x1 + 2);
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const index = j * cols + i;
        const x = clamp(i - rate * u[index], 0, maxX);
        const y = clamp(j - rate * v[index], 0, maxY);
        const xi = x | 0;
        const yi = y | 0;
        const fx = x - xi;
        const fy = y - yi;
        const at = yi * cols + xi;
        a0[index] =
          (d[at] * (1 - fx) + d[at + 1] * fx) * (1 - fy) + (d[at + cols] * (1 - fx) + d[at + cols + 1] * fx) * fy;
      }
    }

    // It runs into its neighbours a little, thins, and is gone below a trace.
    const stay = Math.pow(TUNE.inkKeep, rate);
    const drain = TUNE.inkDrain * rate;
    const run = Math.min(0.9, TUNE.inkSpread * rate);
    let nx0 = cols;
    let nx1 = -1;
    let ny0 = rows;
    let ny1 = -1;
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const index = j * cols + i;
        const here = a0[index];
        const around = 0.25 * (a0[index - 1] + a0[index + 1] + a0[index - cols] + a0[index + cols]);
        let ink = (here + (around - here) * run) * stay - drain;
        if (ink < 0.004) ink = 0;
        else {
          if (ink > 1) ink = 1;
          if (i < nx0) nx0 = i;
          if (i > nx1) nx1 = i;
          if (j < ny0) ny0 = j;
          if (j > ny1) ny1 = j;
        }
        d[index] = ink;
      }
    }

    // Motion is only kept beside ink; everywhere else returns to exactly nothing.
    const empty = nx1 < nx0;
    for (let j = y0; j <= y1; j++) {
      const inRow = !empty && j >= ny0 - 2 && j <= ny1 + 2;
      for (let i = x0; i <= x1; i++) {
        if (inRow && i >= nx0 - 2 && i <= nx1 + 2) continue;
        const index = j * cols + i;
        u[index] = 0;
        v[index] = 0;
      }
    }
    if (empty) {
      pool.x1 = pool.y1 = -1;
      pool.x0 = pool.y0 = 0;
    } else {
      pool.x0 = nx0;
      pool.x1 = nx1;
      pool.y0 = ny0;
      pool.y1 = ny1;
    }
  }

  /** Turns the ink into a soft-edged shape with a lit rim and draws the picture through it. */
  function draw(pool: Pool) {
    const ctx = pool.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (pool.pw > 0) {
      ctx.clearRect(pool.px, pool.py, pool.pw, pool.ph);
      pool.pw = 0;
    }
    if (pool.x1 < pool.x0 || !plateReady || !maskImage || !lightImage || !maskCtx || !lightCtx) {
      pool.wrap.hidden = true;
      return;
    }
    // Two cells beyond the ink the smoothed shape is exactly nothing.
    const cx0 = pool.x0 - 2;
    const cx1 = pool.x1 + 2;
    const cy0 = pool.y0 - 2;
    const cy1 = pool.y1 + 2;

    let ink = pool.d;
    const lim = pool.lim;
    if (lim) {
      // The film stays shut where the section's weakest text is.
      ink = a1;
      for (let j = cy0 - 1; j <= cy1 + 1; j++) {
        const row = j + pool.gy;
        for (let i = cx0 - 1; i <= cx1 + 1; i++) {
          const col = i + pool.gx;
          const index = j * cols + i;
          const open = row < 0 || col < 0 || row >= pool.limRows || col >= pool.limCols ? 1 : lim[row * pool.limCols + col];
          a1[index] = pool.d[index] * open;
        }
      }
    }

    const X0 = cx0 * K;
    const X1 = (cx1 + 1) * K - 1;
    const Y0 = cy0 * K;
    const Y1 = (cy1 + 1) * K - 1;
    for (let j = cy0 - 1; j <= cy1 + 1; j++) {
      const row = j * cols;
      const out = j * wide;
      for (let X = X0; X <= X1; X++) {
        const i = (X / K) | 0;
        const phase = X - i * K;
        across[out + X] = wm[phase] * ink[row + i - 1] + w0[phase] * ink[row + i] + wp[phase] * ink[row + i + 1];
      }
    }
    for (let Y = Y0; Y <= Y1; Y++) {
      const j = (Y / K) | 0;
      const phase = Y - j * K;
      const above = (j - 1) * wide;
      const level = j * wide;
      const below = (j + 1) * wide;
      const wa = wm[phase];
      const wb = w0[phase];
      const wc = wp[phase];
      const out = Y * wide;
      for (let X = X0; X <= X1; X++) fine[out + X] = wa * across[above + X] + wb * across[level + X] + wc * across[below + X];
    }

    const { edge0, edge1, body1, bodyMin, rimAt, rimWidth } = TUNE;
    const rim = (RIM[2] << 16) | (RIM[1] << 8) | RIM[0];
    for (let Y = Y0; Y <= Y1; Y++) {
      const out = Y * wide;
      for (let X = X0; X <= X1; X++) {
        const at = out + X;
        const level = fine[at];
        if (level <= edge0) {
          mask32[at] = 0;
          light32[at] = 0;
          continue;
        }
        // The film: a definite edge, thin just inside it, clear in the middle.
        const open = smooth(edge0, edge1, level) * (bodyMin + (1 - bodyMin) * smooth(edge1, body1, level));
        mask32[at] = ((open * 255 + 0.5) | 0) << 24;
        // The meniscus: a line of even width along one ink level, brightest where it faces the light.
        const gx = fine[at + 1] - fine[at - 1];
        const gy = fine[at + wide] - fine[at - wide];
        const slope = Math.sqrt(gx * gx + gy * gy) * 0.5 + 1e-5;
        const line = 1 - Math.abs(level - rimAt) / (slope * rimWidth);
        if (line <= 0) {
          light32[at] = 0;
          continue;
        }
        const facing = -(gx * LIGHT_X + gy * LIGHT_Y) / (slope * 2);
        const glow = line * (facing > 0 ? 0.2 + 0.8 * facing : 0.2 * (1 + facing));
        // A shallow slope means the ink is nearly flat there: no line across open ground.
        const firm = Math.min(1, slope * 90);
        light32[at] = ((((glow * firm * 255 + 0.5) | 0) << 24) | rim) >>> 0;
      }
    }
    const width = X1 - X0 + 1;
    const height = Y1 - Y0 + 1;
    maskCtx.putImageData(maskImage, 0, 0, X0, Y0, width, height);
    lightCtx.putImageData(lightImage, 0, 0, X0, Y0, width, height);

    // Where that lands on the screen.
    const m = pool.m;
    const left = (pool.gx + cx0) * cell;
    const right = (pool.gx + cx1 + 1) * cell;
    const top = (pool.gy + cy0) * cell;
    const bottom = (pool.gy + cy1 + 1) * cell;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let corner = 0; corner < 4; corner++) {
      const lx = corner & 1 ? right : left;
      const ly = corner & 2 ? bottom : top;
      const sx = m[0] * lx + m[2] * ly + m[4];
      const sy = m[1] * lx + m[3] * ly + m[5];
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    const px = Math.max(0, Math.floor(minX * scale) - 1);
    const py = Math.max(0, Math.floor(minY * scale) - 1);
    const pw = Math.min(pool.canvas.width, Math.ceil(maxX * scale) + 1) - px;
    const ph = Math.min(pool.canvas.height, Math.ceil(maxY * scale) + 1) - py;
    if (pw <= 0 || ph <= 0) {
      pool.wrap.hidden = true;
      return;
    }

    // Mask pixels to canvas pixels: into the section, through its matrix, up to the canvas.
    const unit = (cell / K) * scale;
    const ox = pool.gx * cell;
    const oy = pool.gy * cell;
    const ta = m[0] * unit;
    const tb = m[1] * unit;
    const tc = m[2] * unit;
    const td = m[3] * unit;
    const te = (m[0] * ox + m[2] * oy + m[4]) * scale;
    const tf = (m[1] * ox + m[3] * oy + m[5]) * scale;

    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    ctx.globalCompositeOperation = "source-over";
    ctx.setTransform(ta, tb, tc, td, te, tf);
    ctx.drawImage(maskCanvas, X0, Y0, width, height, X0, Y0, width, height);
    // The picture, only where the shape is.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(plate, px, py, pw, ph, px, py, pw, ph);
    ctx.globalCompositeOperation = "source-over";
    ctx.setTransform(ta, tb, tc, td, te, tf);
    ctx.drawImage(lightCanvas, X0, Y0, width, height, X0, Y0, width, height);
    ctx.restore();

    pool.px = px;
    pool.py = py;
    pool.pw = pw;
    pool.ph = ph;
    pool.wrap.hidden = false;
  }

  /** Steps the resolution down, then gives up, if frames keep arriving late while the page is still. */
  function pace(delta: number, still: boolean) {
    if (pinned) return;
    if (warm > 0) {
      warm--;
      return;
    }
    if (!still) return;
    paced++;
    if (delta > 24) slow++;
    if (paced < 40) return;
    strikes = slow >= 12 ? strikes + 1 : 0;
    paced = 0;
    slow = 0;
    if (strikes < 2) return;
    strikes = 0;
    if (tier < tiers.length - 1) {
      tier++;
      sizeDirty = true;
    } else {
      gaveUp = true;
      stats.disabled = "frame time";
      disable();
    }
  }

  function tick(_time: number, delta: number) {
    const began = performance.now();
    stats.frames++;
    if (sizeDirty || !built) {
      for (const pool of pools) if (pool.host) release(pool);
      queue.length = 0;
      if (!build()) {
        stop();
        return;
      }
    }
    if (plateDirty) buildPlate();
    const rate = clamp(delta / (1000 / 60), 0.5, 2.5);

    let still = true;
    for (const pool of pools) {
      if (!pool.host) continue;
      if (!measure(pool)) release(pool);
      else if (pool.moved) still = false;
    }

    // The pointer's path since the last frame.
    for (const sample of queue) {
      const pool = poolFor(sample.host);
      if (!pool) {
        stroke.down = false;
        continue;
      }
      if (began - pool.scannedAt > 2000) scan(pool);
      else if (pool.host && (pool.host.offsetHeight !== pool.limH || pool.host.offsetWidth !== pool.limW)) scan(pool);
      const x = pool.inv[0] * sample.x + pool.inv[2] * sample.y + pool.inv[4];
      const y = pool.inv[1] * sample.x + pool.inv[3] * sample.y + pool.inv[5];
      // A new stroke after a pause or in a new section: nothing is drawn across the gap.
      if (stroke.down && stroke.host === sample.host && sample.t - stroke.t < 140) {
        lay(pool, stroke.x, stroke.y, x, y, sample.t - stroke.t);
      }
      stroke.host = sample.host;
      stroke.t = sample.t;
      stroke.x = x;
      stroke.y = y;
      stroke.down = true;
    }
    queue.length = 0;

    let live = false;
    for (const pool of pools) {
      if (!pool.host) continue;
      if (pool.x1 >= pool.x0 && !pool.frozen) flow(pool, rate);
      draw(pool);
      if (pool.x1 >= pool.x0) live = true;
    }
    // Between two samples of a stroke there may be no ink yet: keep going until it has clearly ended.
    if (stroke.down && began - stroke.t < 140) live = true;

    const cost = performance.now() - began;
    stats.cpu += (cost - stats.cpu) * 0.1;
    if (cost > stats.cpuMax) stats.cpuMax = cost;
    pace(delta, still);
    if (!live && on) stop();
  }

  function start() {
    if (running || !on) return;
    window.clearTimeout(freeTimer);
    running = true;
    stats.running = true;
    stats.starts++;
    warm = 3;
    gsap.ticker.add(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    stats.running = false;
    gsap.ticker.remove(tick);
    // Nothing to show for a while: hand the memory back. It is rebuilt on the next move.
    window.clearTimeout(freeTimer);
    freeTimer = window.setTimeout(free, 15000);
  }

  function free() {
    for (const pool of pools) {
      if (pool.host) release(pool);
      pool.canvas.width = pool.canvas.height = 0;
      pool.d = pool.u = pool.v = new Float32Array(0);
    }
    plate.width = plate.height = 0;
    maskCanvas.width = maskCanvas.height = lightCanvas.width = lightCanvas.height = 0;
    a0 = a1 = pressure = spread = across = fine = new Float32Array(0);
    mask32 = light32 = new Uint32Array(0);
    maskImage = lightImage = null;
    plateReady = false;
    built = false;
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
    const host = event.target.closest<HTMLElement>(HOSTS);
    if (!host) {
      stroke.down = false;
      return;
    }
    queue.push({ x: event.clientX, y: event.clientY, t: event.timeStamp, host });
    if (!running) start();
  };

  const onVisibility = () => {
    if (!document.hidden) return;
    // A hidden tab draws nothing: drop the ink rather than hold a frame loop for it.
    queue.length = 0;
    for (const pool of pools) if (pool.host) release(pool);
    stop();
  };

  const onResize = () => {
    sizeDirty = true;
  };

  const onPicture = () => {
    plateDirty = true;
  };

  function enable() {
    if (on) return;
    on = true;
    root.dataset.cursorReveal = "on";
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    picture?.addEventListener("load", onPicture);
  }

  function disable() {
    if (!on) return;
    on = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    picture?.removeEventListener("load", onPicture);
    queue.length = 0;
    for (const pool of pools) if (pool.host) release(pool);
    stop();
    window.clearTimeout(freeTimer);
    free();
    if (root.dataset.cursorReveal === "on") delete root.dataset.cursorReveal;
    document.querySelectorAll("[data-cursor-reveal-host]").forEach((host) => host.removeAttribute("data-cursor-reveal-host"));
  }

  /** On only with a mouse, with motion allowed, on a capable machine, and unless switched off in the markup. */
  function decide() {
    if (!capable) stats.disabled = "device";
    else if (root.dataset.cursorReveal === "off") stats.disabled = "switched off";
    else if (!mouse.matches) stats.disabled = "no mouse";
    else if (calm.matches) stats.disabled = "reduced motion";
    else if (!gaveUp) stats.disabled = "";
    if (stats.disabled) disable();
    else enable();
  }

  mouse.addEventListener("change", decide);
  calm.addEventListener("change", decide);
  decide();

  if (process.env.NODE_ENV !== "production") {
    // For checking in the browser only: counters, and a way to hold the film fully open.
    (window as unknown as { __cursorReveal?: unknown }).__cursorReveal = {
      stats,
      pin(value: boolean) {
        pinned = value;
      },
      /** The same switch as the attribute on <html>, thrown while the page is open. */
      power(value: boolean) {
        if (value) delete root.dataset.cursorReveal;
        else {
          disable();
          root.dataset.cursorReveal = "off";
        }
        decide();
      },
      flood(selector: string, level = 1) {
        const host = document.querySelector<HTMLElement>(selector);
        if (!host || !on) return false;
        pinned = true;
        if ((sizeDirty || !built) && !build()) return false;
        const pool = poolFor(host);
        if (!pool) return false;
        pool.d.fill(0);
        for (let j = EDGE; j <= rows - 1 - EDGE; j++) pool.d.fill(level, j * cols + EDGE, j * cols + cols - EDGE);
        pool.x0 = pool.y0 = EDGE;
        pool.x1 = cols - 1 - EDGE;
        pool.y1 = rows - 1 - EDGE;
        pool.frozen = true;
        if (!running) start();
        return true;
      },
      drain() {
        for (const pool of pools) if (pool.frozen && pool.host) release(pool);
      },
      peek() {
        return pools.map((pool) => ({
          host: pool.host?.id ?? null,
          cells: pool.x1 < pool.x0 ? null : [pool.x0, pool.y0, pool.x1, pool.y1],
          grid: [pool.gx, pool.gy, cols, rows],
          most: pool.d.reduce((most, value) => Math.max(most, value), 0),
          queue: queue.length,
          sinceSample: performance.now() - stroke.t,
        }));
      },
    };
  }

  return () => {
    mouse.removeEventListener("change", decide);
    calm.removeEventListener("change", decide);
    disable();
    for (const pool of pools) pool.wrap.remove();
    if (process.env.NODE_ENV !== "production") delete (window as unknown as { __cursorReveal?: unknown }).__cursorReveal;
  };
}

/** Mounted once in the public layout. Renders nothing itself. */
export function CursorReveal() {
  useEffect(() => createReveal(), []);
  return null;
}
