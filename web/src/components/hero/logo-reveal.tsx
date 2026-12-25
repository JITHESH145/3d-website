"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { primaryPhone, site, whatsappHref } from "@/content/site";
import { boot } from "@/lib/boot";
import { gsap, motion, scrubValue, SplitText, useGSAP } from "@/lib/gsap";
import { createFrameStore, FRAME_COUNT, type FrameStore, logoFrames, openingFrames } from "./frame-store";
import "./logo-reveal.css";

/* ---------- The film ---------- */

const INK = "6, 15, 19";
const LAST_FRAME = FRAME_COUNT - 1;
/** On load the film plays itself this far (one second), then scroll takes over. */
const INTRO_END = 24;
/** Both frame sets are 16:9; only the proportions matter here. */
const FRAME_W = 1920;
const FRAME_H = 1080;
/** Between these frames the picture eases from a cover fit to one that keeps the whole lockup on screen. */
const FIT_FROM = 44;
const FIT_TO = 80;
/** Where the lockup and its ring sit in the final frame, as fractions of the frame. Measured from frame 119. */
const LOCKUP = { x: 0.305, y: 0.262, w: 0.397, h: 0.495 };
/** The lockup is larger while it is still arriving (frames 80 to 110), so the fit keeps this wider box on screen. */
const FIT_BOX = { w: 0.46, h: 0.56 };
const RING = { cx: 0.5016, cy: 0.425, d: 0.181 };
/** Point on the scroll timeline (0 to 1) at which the headline comes in. */
const SETTLE_AT = 0.8;

/** The frames the intro plays. The page does not open without them, so the document asks for them itself. */
const OPENING = openingFrames(FRAME_COUNT, INTRO_END);
const frameUrl = (set: "desktop" | "mobile", index: number) => `/frames/${set}/frame_${String(index + 1).padStart(4, "0")}.webp`;
/**
 * Preloads, by screen: the opening frames where the film plays, the final frame where it
 * stands still. The widths match the test in the component (`phone`), and each frame is
 * asked for again by the frame store or the still, so none is fetched and left unused.
 */
const PRELOADS = (["mobile", "desktop"] as const).flatMap((set) => {
  const width = set === "mobile" ? "(max-width: 767px)" : "(min-width: 768px)";
  return [
    ...OPENING.map((index) => ({
      href: frameUrl(set, index),
      media: `${width} and (prefers-reduced-motion: no-preference)`,
      first: index === 0,
    })),
    { href: frameUrl(set, LAST_FRAME), media: `${width} and (prefers-reduced-motion: reduce)`, first: true },
  ];
});

type View = { w: number; h: number; dpr: number; navBottom: number };
/** `feather`: this screen is a shape the picture cannot always fill, so its edges are melted into the ground. */
type Rect = { x: number; y: number; w: number; h: number; feather: boolean };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function smoothstep(from: number, to: number, value: number) {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * Where to draw a frame. `t` runs from 0 (cover the screen) to 1 (keep the lockup
 * inside the screen with a margin). On a wide screen the two are the same fit; on a
 * portrait phone a cover fit would crop the wordmark, so the picture pulls back.
 */
function frameRect(view: View, t: number): Rect {
  const cover = Math.max(view.w / FRAME_W, view.h / FRAME_H);
  const margin = 24;
  const safeW = (view.w - margin * 2) / (FIT_BOX.w * FRAME_W);
  const safeH = (view.h - view.navBottom - margin * 2) / (FIT_BOX.h * FRAME_H);
  const safe = Math.min(cover, safeW, safeH);
  const scale = cover + (safe - cover) * t;
  const w = FRAME_W * scale;
  const h = FRAME_H * scale;
  return { x: (view.w - w) / 2, y: (view.h - h) / 2, w, h, feather: safe < cover };
}

function paint(ctx: CanvasRenderingContext2D, image: HTMLImageElement, view: View, t: number) {
  const rect = frameRect(view, t);
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = `rgb(${INK})`;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h);
  if (!rect.feather) return;

  // Melt the picture's edges into the page ground. Each band is anchored to an edge
  // of the picture, so it stays off screen for as long as that edge does.
  const fade = (x0: number, y0: number, x1: number, y1: number, x: number, y: number, w: number, h: number) => {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, `rgba(${INK}, 1)`);
    gradient.addColorStop(1, `rgba(${INK}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
  };
  const bandY = rect.h * 0.2;
  const bandX = rect.w * 0.12;
  const bottom = rect.y + rect.h;
  const right = rect.x + rect.w;
  fade(0, rect.y, 0, rect.y + bandY, 0, rect.y - 1, view.w, bandY + 1);
  fade(0, bottom, 0, bottom - bandY, 0, bottom - bandY, view.w, bandY + 1);
  fade(rect.x, 0, rect.x + bandX, 0, rect.x - 1, 0, bandX + 1, view.h);
  fade(right, 0, right - bandX, 0, right - bandX, 0, bandX + 1, view.h);
}

/* ---------- The component ---------- */

export function LogoReveal() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The headline timeline, and whether the scroll has passed the point where it plays. Shared by the two hooks below. */
  const settleRef = useRef<gsap.core.Timeline | null>(null);
  const settledRef = useRef(false);

  const [fontsReady, setFontsReady] = useState(false);
  const [layoutKey, setLayoutKey] = useState(0);

  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => {
      if (alive) setFontsReady(true);
    });

    // Line breaks depend on width, so the headline is re-split when the width changes.
    // Height alone changes whenever a phone's address bar moves; that is ignored.
    let width = window.innerWidth;
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (window.innerWidth === width) return;
        width = window.innerWidth;
        setLayoutKey((key) => key + 1);
      }, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // 1. The film: loading, drawing, the scroll scrub and the dock into the nav.
  useGSAP(
    () => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d", { alpha: false });
      const stage = root?.querySelector<HTMLElement>("[data-hero-stage]");
      const film = root?.querySelector<HTMLElement>("[data-hero-film]");
      if (!root || !canvas || !ctx || !stage || !film) return;

      // Everything in the bar that waits for the lockup to dock: logo, links, menu button.
      // (Asked of the document directly: GSAP's own selector is scoped to this section.)
      const navWaiting = Array.from(document.querySelectorAll<HTMLElement>("[data-nav-await]"));
      const navMark = document.querySelector<HTMLElement>("[data-nav-mark]");
      const navGlass = document.querySelector<HTMLElement>("[data-nav-glass]");
      const navHeader = navMark?.closest<HTMLElement>("header") ?? null;

      const phone = window.matchMedia("(max-width: 767px)").matches;
      const frameSet = phone ? "mobile" : "desktop";
      const view: View = { w: 0, h: 0, dpr: 1, navBottom: 0 };
      /** intro: frames played on load. p: scroll progress through the film. dock: progress of the move into the nav. */
      const state = { intro: 0, p: 0, dock: 0 };
      let store: FrameStore | null = null;
      let stillFrame: HTMLImageElement | null = null;
      let painted: { image: HTMLImageElement; t: number } | null = null;

      let lastFrame = 0;
      const render = (force = false) => {
        const frame = state.intro + (LAST_FRAME - state.intro) * state.p;
        // Have the frames just ahead loaded and decoded before the scroll reaches them.
        if (!stillFrame) store?.warm(frame, frame - lastFrame);
        lastFrame = frame;
        const image = stillFrame ?? store?.nearest(frame) ?? null;
        if (!image) return;
        const t = stillFrame ? 1 : smoothstep(FIT_FROM, FIT_TO, frame);
        if (!force && painted?.image === image && painted.t === t) return;
        paint(ctx, image, view, t);
        painted = { image, t };
      };

      const measure = () => {
        view.w = stage.clientWidth;
        view.h = stage.clientHeight;
        view.dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
        view.navBottom = navHeader ? navHeader.offsetTop + navHeader.offsetHeight : 0;
        canvas.width = Math.round(view.w * view.dpr);
        canvas.height = Math.round(view.h * view.dpr);
        render(true);
      };

      const mm = gsap.matchMedia();

      // Reduced motion: the final frame, still. The layout is handled in CSS.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        const image = new window.Image();
        image.decoding = "async";
        image.onload = () => {
          stillFrame = image;
          render(true);
        };
        image.src = frameUrl(frameSet, LAST_FRAME);

        const observer = new ResizeObserver(measure);
        observer.observe(stage);
        return () => {
          observer.disconnect();
          image.onload = null;
          stillFrame = null;
        };
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const feather = root.querySelector<HTMLElement>("[data-hero-feather]");
        const glow = root.querySelector<HTMLElement>("[data-hero-glow]");
        const foot = root.querySelector<HTMLElement>("[data-hero-foot]");
        document.documentElement.classList.remove("hero-off");

        // --- Loading, and the one-second intro that plays on its own.
        const connection = (
          navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
        ).connection;
        const lite = Boolean(connection?.saveData) || /2g|3g/.test(connection?.effectiveType ?? "");

        // The milestones belong to this showing of the film (see lib/boot.ts).
        boot.reset("intro", "film:coarse", "film");
        const intro = gsap.to(state, {
          intro: INTRO_END,
          duration: 1,
          ease: "power1.inOut",
          paused: true,
          onUpdate: () => render(),
          // The heavier layers wait for this, so they never start in the middle of it.
          onComplete: () => boot.mark("intro"),
        });
        let introLoaded = 0;

        // Only the opening frames are part of what the loading screen waits for
        // (components/preloader.tsx). The intro plays once that screen lifts and they are
        // in; the rest of the film loads from then on, ahead of the scroll.
        const framesTask = boot.task("frames", 2, 6000);
        let pageOpen = false;
        let introStarted = false;
        let introFallback: gsap.core.Tween | null = null;
        const startIntro = () => {
          if (introStarted) return;
          introStarted = true;
          intro.play();
        };
        const tryIntro = () => {
          if (pageOpen && introLoaded >= OPENING.length) startIntro();
        };

        store = createFrameStore(logoFrames(frameSet), {
          introEnd: INTRO_END,
          lite,
          onFrame: (index) => {
            if (index <= INTRO_END && index % 2 === 0) {
              introLoaded += 1;
              tryIntro();
            }
            render();
          },
          onOpening: (settled, total) => {
            framesTask.progress(settled / total);
            if (settled >= total) framesTask.done();
          },
          onCoarse: () => {
            boot.mark("film:coarse");
            // The film can now be scrubbed from end to end. The vines stand behind its last
            // third, so their code is fetched next (components/vines.tsx) and the film's
            // finer passes take a smaller share of the line until it is in.
            if (boot.reached("vines:code")) return;
            store?.giveWay(true);
            boot.after(["vines:code"], 5000).then(() => store?.giveWay(false));
          },
          onComplete: () => boot.mark("film"),
        });

        const offOpen = boot.whenOpen(() => {
          pageOpen = true;
          store?.release();
          tryIntro();
          // If the loading screen gave up waiting on a slow line, do not wait much longer here.
          if (!introStarted) introFallback = gsap.delayedCall(1.6, startIntro);
        });

        // --- The dock: the lockup travels on an arc into the nav's logo slot.
        const dock = { tx: 0, ty: 0, cx: 0, cy: 0, scale: 1 };
        // A setter, not gsap.set: this runs on every scroll update, inside the timeline's
        // callback, where GSAP records each new tween against this component until it
        // unmounts. One per update is memory that only ever grows.
        const setFilm = gsap.quickSetter(film, "css") as (vars: gsap.TweenVars) => void;
        const applyDock = () => {
          const p = state.dock;
          const q = 1 - p;
          setFilm({
            x: 2 * q * p * dock.cx + p * p * dock.tx,
            y: 2 * q * p * dock.cy + p * p * dock.ty,
            // Shrinking by a constant ratio per step reads as steady; a linear scale stalls at the end.
            scale: Math.pow(dock.scale, p),
          });
        };
        const measureDock = () => {
          const rect = frameRect(view, 1);
          const ring = { x: rect.x + RING.cx * rect.w, y: rect.y + RING.cy * rect.h, d: RING.d * rect.w };
          // The radial feather hugs the lockup. It is sized from the frame, but it must
          // reach solid ground before the edge of the film's own box, or that box
          // would show as a rectangle once the film shrinks and travels.
          const centreX = rect.x + (LOCKUP.x + LOCKUP.w / 2) * rect.w;
          const centreY = rect.y + (LOCKUP.y + LOCKUP.h / 2) * rect.h;
          const radiusX = Math.min(0.36 * rect.w, Math.min(centreX, view.w - centreX) * 0.98);
          const radiusY = Math.min(0.46 * rect.h, Math.min(centreY, view.h - centreY) * 0.98);
          const clear = Math.max((LOCKUP.w * rect.w) / 2 / radiusX, (LOCKUP.h * rect.h) / 2 / radiusY);
          film.style.setProperty("--fx", `${centreX}px`);
          film.style.setProperty("--fy", `${centreY}px`);
          film.style.setProperty("--frx", `${radiusX}px`);
          film.style.setProperty("--fry", `${radiusY}px`);
          film.style.setProperty("--fclear", `${Math.round(Math.min(94, Math.max(62, clear * 104)))}%`);
          gsap.set(film, { transformOrigin: `${ring.x}px ${ring.y}px` });
          if (navMark) {
            const target = navMark.getBoundingClientRect();
            const navShift = navHeader ? Number(gsap.getProperty(navHeader, "y")) || 0 : 0;
            dock.tx = target.left + target.width / 2 - ring.x;
            dock.ty = target.top - navShift + target.height / 2 - ring.y;
            // Control point of the arc: lift first, then sweep across.
            dock.cx = dock.tx * 0.12;
            dock.cy = dock.ty * 1.05;
            dock.scale = target.width / ring.d;
          }
          applyDock();
        };

        measure();

        // --- The scroll timeline. Positions and durations are fractions of the pin.
        const setSettled = (settled: boolean) => {
          settledRef.current = settled;
          // The stylesheet lets clicks through to the headline block only once it is on screen.
          root.classList.toggle("hero--settled", settled);
        };
        const syncSettle = (progress: number = timeline.progress()) => {
          if (!settledRef.current && progress >= SETTLE_AT) {
            setSettled(true);
            settleRef.current?.timeScale(1).play();
          } else if (settledRef.current && progress < SETTLE_AT - 0.05) {
            setSettled(false);
            settleRef.current?.timeScale(2).reverse();
          }
        };
        const timeline = gsap.timeline({
          defaults: { ease: motion.ease.scrub },
          onUpdate: () => syncSettle(),
          scrollTrigger: {
            id: "hero",
            trigger: root,
            start: "top top",
            end: () => `+=${Math.round(window.innerHeight * (phone ? 1.8 : 2.6))}`,
            pin: true,
            scrub: scrubValue(),
            anticipatePin: 1,
            invalidateOnRefresh: true,
            // A refresh (a resize, or the page changing length when the 3D layer drops
            // out on a slow phone) rewinds and replays this timeline without telling
            // anyone. Re-read where the scroll really is, or the headline can be left hidden.
            onRefresh: (self) => {
              measureDock();
              syncSettle(self.progress);
            },
            onScrubComplete: (self) => syncSettle(self.progress),
          },
        });
        timeline
          .to(state, { p: 1, duration: 0.7, onUpdate: () => render() }, 0)
          .to(foot, { autoAlpha: 0, duration: 0.08 }, 0.3)
          .to(feather, { autoAlpha: 1, duration: 0.1 }, 0.48)
          .to(state, { dock: 1, duration: 0.2, ease: motion.ease.inOut, onUpdate: applyDock }, 0.58)
          .to(glow, { autoAlpha: 1, duration: 0.2 }, 0.58)
          // The bar and the real logo arrive only as the film lands, so the lockup
          // travels over open ground and is never dimmed by the glass.
          .fromTo(navGlass, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.76)
          .fromTo(navWaiting, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0.77)
          .to(film, { autoAlpha: 0, duration: 0.025 }, 0.775)
          // The rest of the pin holds the settled screen while the headline plays.
          .to({}, { duration: 0.2 }, 0.8);

        // The headline block is readable by a screen reader before it is revealed. If
        // keyboard focus reaches a control inside it first, bring the settled screen up at once.
        const content = root.querySelector<HTMLElement>("[data-hero-content]");
        const onFocusIn = () => {
          if (settledRef.current) return;
          const trigger = timeline.scrollTrigger;
          if (!trigger) return;
          trigger.scroll(trigger.end - 1);
          timeline.progress(1);
          setSettled(true);
          settleRef.current?.progress(1);
        };
        content?.addEventListener("focusin", onFocusIn);

        const observer = new ResizeObserver(() => {
          measure();
          measureDock();
        });
        observer.observe(stage);

        return () => {
          observer.disconnect();
          content?.removeEventListener("focusin", onFocusIn);
          offOpen();
          introFallback?.kill();
          store?.stop();
          store = null;
          // The setter's work is not undone with the rest of the context.
          gsap.set(film, { clearProps: "transform" });
          setSettled(false);
          // Tell the stylesheet the hero no longer owns the nav's logo slot.
          document.documentElement.classList.add("hero-off");
        };
      });
    },
    { scope: rootRef },
  );

  // 2. The settled screen: headline, lead and actions. Played by time
  //    once the scroll passes SETTLE_AT, so it always completes however the page is scrolled.
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || !fontsReady) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create("[data-hero-title]", {
          type: "lines",
          mask: "lines",
          linesClass: "hero__line",
        });

        const timeline = gsap.timeline({
          paused: true,
          defaults: { ease: motion.ease.out, duration: motion.dur.reveal },
        });
        timeline
          .from(
            split.lines,
            { yPercent: 110, duration: 0.9, ease: motion.ease.line, stagger: motion.stagger.line },
            0,
          )
          .from("[data-hero-lead]", { y: 24, opacity: 0 }, 0.22)
          .from("[data-hero-actions] > *", { y: 16, opacity: 0, stagger: motion.stagger.item }, 0.34);

        settleRef.current = timeline;
        if (settledRef.current) timeline.progress(1);
        // Everything now starts from its hidden pose, so the stylesheet can stop hiding the block.
        root.classList.add("hero--ready");

        return () => {
          settleRef.current = null;
        };
      });
    },
    { scope: rootRef, dependencies: [fontsReady, layoutKey], revertOnUpdate: true },
  );

  return (
    <section className="hero" id="top" ref={rootRef} aria-labelledby="hero-title">
      {PRELOADS.map((preload) => (
        <link
          key={preload.href + preload.media}
          rel="preload"
          as="image"
          type="image/webp"
          href={preload.href}
          media={preload.media}
          fetchPriority={preload.first ? "high" : undefined}
        />
      ))}
      <div className="hero__stage" data-hero-stage>
        <div className="hero__film" data-hero-film>
          <canvas
            ref={canvasRef}
            className="hero__canvas"
            role="img"
            aria-label={`The ${site.name} logo`}
          />
          <div className="hero__feather" data-hero-feather aria-hidden="true" />
        </div>
        <div className="hero__glow" data-hero-glow aria-hidden="true" />
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain still for browsers without scripting */}
          <img className="hero__still" src="/frames/desktop/frame_0119.webp" alt="" />
        </noscript>
        <div className="hero__foot wrap wrap--wide" data-hero-foot>
          <p className="hero__where type-title">
            Home builders and interiors
            <span>{site.towns.join(" · ")}</span>
          </p>
          <p className="hero__cue type-label">
            Scroll
            <ArrowDownIcon />
          </p>
        </div>
      </div>

      <div className="hero__content" data-hero-content>
        <div className="hero__grid wrap wrap--wide">
          <div className="hero__text">
            <h1 className="hero__title type-display" id="hero-title" data-hero-title>
              Home builders and interiors in Thrissur
            </h1>
            <p className="hero__lead type-body-lg" data-hero-lead>
              One team designs your house in 3D, builds the structure and fits the interiors:
              ceilings, kitchens, wardrobes and stairs. Sites around Chalakudy, Koratty, Muringoor
              and Kaipamangalam.
            </p>
            <div className="hero__actions" data-hero-actions>
              <span className="hero__action">
                <a className="btn btn--primary" href={`tel:${primaryPhone.tel}`}>
                  <PhoneIcon />
                  Call {primaryPhone.label}
                </a>
              </span>
              <span className="hero__action">
                <a className="btn btn--quiet" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon />
                  Message on WhatsApp
                </a>
              </span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
