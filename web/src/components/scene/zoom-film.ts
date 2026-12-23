import { createFrameStore, type FrameSource, type FrameStore } from "@/components/hero/frame-store";
import { boot } from "@/lib/boot";
import { gsap, ScrollSmoother, ScrollTrigger } from "@/lib/gsap";

/**
 * The zoom into the house: the film behind the whole page.
 *
 * A drone shot that pushes in from the wide jungle view to the lit glazing, cut into
 * frames (public/zoom, made from the user's video) and tied to the scroll: the top of
 * the page is the wide view, the foot of the page is the close-up. As the camera
 * moves in, the moss roots in front grow and fade out, as things do when you fly
 * past them, and the dark wash over the film deepens, because the closing frames
 * are bright and the page's text is light.
 *
 * Under reduced motion only the first frame is shown and nothing moves.
 */

const FILMS: Record<"desktop" | "mobile", FrameSource> = {
  desktop: { count: 72, url: (index) => `/zoom/desktop/frame_${String(index + 1).padStart(4, "0")}.avif` },
  mobile: { count: 60, url: (index) => `/zoom/mobile/frame_${String(index + 1).padStart(4, "0")}.avif` },
};

/** The roots are gone by this point in the page's scroll (0 to 1). */
const VINES_GONE_AT = 0.3;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

type Options = {
  /** The fixed, full-screen layer everything sits in. */
  root: HTMLElement;
  /** The canvas the film is drawn on. */
  canvas: HTMLCanvasElement;
  /** The moss scene's canvas, which is left behind as the camera moves in. */
  moss: HTMLCanvasElement;
  /** Told when the moss has faded out completely (so it can stop drawing) and when it is back. */
  onMossGone(gone: boolean): void;
};

export function mountZoomFilm({ root, canvas, moss, onMossGone }: Options): () => void {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return () => undefined;

  const phone = window.matchMedia("(max-width: 767px)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const film = phone ? FILMS.mobile : FILMS.desktop;
  const task = boot.task("backdrop", 3, 9000);

  const view = { w: 0, h: 0, dpr: 1 };
  let painted: HTMLImageElement | null = null;

  /** Fills the screen with a frame, cropping whatever does not fit. */
  const paint = (image: HTMLImageElement) => {
    const scale = Math.max(view.w / image.naturalWidth, view.h / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    context.drawImage(image, (view.w - w) / 2, (view.h - h) / 2, w, h);
    painted = image;
  };
  const measure = () => {
    view.w = root.clientWidth;
    view.h = root.clientHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.5);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    if (painted) paint(painted);
  };
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  measure();

  // Reduced motion: the opening frame, still.
  if (reduced) {
    const still = new Image();
    still.onload = () => {
      paint(still);
      task.done();
    };
    still.onerror = () => task.done();
    still.src = film.url(0);
    return () => {
      still.onload = still.onerror = null;
      observer.disconnect();
    };
  }

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  const lite = Boolean(connection?.saveData) || /2g|3g/.test(connection?.effectiveType ?? "");

  let progress = 0;
  let applied = -1;
  let lastFrame = 0;
  let mossGone = false;
  let store: FrameStore | null = null;

  const apply = (force = false) => {
    if (!force && Math.abs(progress - applied) < 0.0004) return;
    applied = progress;

    const frame = progress * (film.count - 1);
    store?.warm(frame, frame - lastFrame);
    lastFrame = frame;
    const image = store?.nearest(frame) ?? null;
    if (image && image !== painted) paint(image);

    // The roots: closer and closer, then past.
    const near = clamp01(progress / VINES_GONE_AT);
    const opacity = 1 - smoothstep(0.35, 1, near);
    moss.style.transform = `scale(${(1 + 2.6 * near * near).toFixed(4)})`;
    moss.style.opacity = opacity.toFixed(3);
    const gone = opacity <= 0.002;
    if (gone !== mossGone) {
      mossGone = gone;
      onMossGone(gone);
    }

    root.style.setProperty("--deep", (0.3 * smoothstep(0.3, 1, progress)).toFixed(3));
  };

  // The loading screen waits for a coarse pass over the film (every fourth frame);
  // the frames in between arrive behind it, and the nearest loaded one stands in.
  const coarse = Math.ceil(film.count / 4) + 2;
  store = createFrameStore(film, {
    introEnd: 0,
    lite,
    onFrame: () => apply(true),
    onProgress: (settled) => {
      task.progress(settled / coarse);
      if (settled >= coarse) task.done();
    },
  });

  // Driven by the scroll position directly, once a frame, rather than by a
  // ScrollTrigger: its range starts where the hero's headline has settled, and the
  // hero's own trigger is created after this layer and re-measured whenever the
  // page changes length.
  moss.style.transformOrigin = "50% 62%";
  moss.style.transition = "none";
  const tick = (_time: number, deltaTime: number) => {
    const hero = ScrollTrigger.getById("hero");
    const start = hero ? hero.start + (hero.end - hero.start) * 0.78 : 0;
    const end = Math.max(start + 1, ScrollTrigger.maxScroll(window));
    const smoother = ScrollSmoother.get();
    const target = clamp01(((smoother ? smoother.scrollTop() : window.scrollY) - start) / (end - start));
    // Inertial scrolling has already eased the position; a finger's scroll is eased here.
    progress = smoother ? target : progress + (target - progress) * (1 - Math.exp(-deltaTime * 0.007));
    if (Math.abs(target - progress) < 0.0002) progress = target;
    apply();
  };
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    observer.disconnect();
    store?.stop();
    store = null;
    moss.style.transform = "";
    moss.style.opacity = "";
    moss.style.transition = "";
    moss.style.transformOrigin = "";
    root.style.removeProperty("--deep");
    if (mossGone) onMossGone(false);
  };
}
