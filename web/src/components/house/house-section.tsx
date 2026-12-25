"use client";

import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { boot } from "@/lib/boot";
import { gsap, motion, ScrollSmoother, ScrollTrigger, scrubValue, useGSAP } from "@/lib/gsap";
import type { Villa } from "@/vendor/villa/villa-scroll";
import { CARD_RANGES, filmAt, STAGES, stepAt, STEPS } from "./house-story";
import "./house-section.css";

/** Bump when public/villa/villa.glb is replaced, so browsers drop their cached copy. */
const VILLA_VERSION = "1";

/** Size of public/renders/villa-complete.png, the still shown where the animation does not run. */
const VILLA_STILL = { src: "/renders/villa-complete.png", width: 1600, height: 1434 };

/**
 * The three arrangements of the pinned screen, mirrored in house-section.css:
 *   stack  title and rail, the model, one card under it (phones, upright tablets)
 *   wide   the model in the middle, cards on alternating sides (desktop)
 *   low    a phone on its side: text on the left, the model on the right
 */
const WIDE = "(min-width: 1100px) and (min-aspect-ratio: 5/4) and (min-height: 521px)";
const LOW = "(max-height: 520px) and (orientation: landscape)";
const NARROW = "(max-width: 767px)";
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

type Connection = { saveData?: boolean };
/** A pose (numbers only) and the point of the timeline, 0 to 1, at which it is held. */
type Pose = Record<string, number>;
type Key = [at: number, pose: Pose];

function canUseWebGL2() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return false;
    // The probe must not linger as a second context.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Whether this visitor gets the pinned, scroll-driven version. Asked once, at mount. */
function canRunLive() {
  const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
  return !(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    nav.connection?.saveData ||
    (nav.deviceMemory ?? 8) <= 2 ||
    !canUseWebGL2()
  );
}

/**
 * How far the build is pinned. Four screens on a desktop and 3.4 on a phone (4.8 and 4
 * before): the cut is the distance over which the old version stood still at each end.
 * The floor keeps a phone on its side from racing through the build; the ceiling keeps a
 * tall tablet from dragging.
 */
function pinLength() {
  const short = window.matchMedia(NARROW).matches || window.matchMedia(LOW).matches;
  return Math.round(gsap.utils.clamp(2200, 4400, window.innerHeight * (short ? 3.4 : 4)));
}

/** The pose a list of keys gives at one point, between its neighbours in a straight line. */
function poseAt(keys: Key[], at: number): Pose {
  const after = keys.findIndex(([time]) => time >= at);
  if (after === 0) return keys[0][1];
  if (after < 0) return keys[keys.length - 1][1];
  const [start, from] = keys[after - 1];
  const [end, to] = keys[after];
  const share = (at - start) / (end - start || 1);
  const pose: Pose = {};
  for (const name in to) pose[name] = from[name] + (to[name] - from[name]) * share;
  return pose;
}

/**
 * One tween that passes through `keys` on a timeline that is one unit long. Keys may be
 * written past either end (a card that starts to arrive before the pin does); the list
 * is cut to the timeline, so it always has a pose for its first and last moment.
 */
function through(keys: Key[], ease = "none") {
  // After a revert (the screen changed arrangement, or React re-ran the effect) GSAP reads
  // an element's transform back as pixels. A move given in percent would then be added
  // to that stale offset, so every such pose names its pixel offset as well: none.
  const whole = (pose: Pose): Pose => ("yPercent" in pose ? { y: 0, ...pose } : pose);
  const first = whole(poseAt(keys, 0));
  const cut: Key[] = [[0, first], ...keys.filter(([at]) => at > 0 && at < 1), [1, poseAt(keys, 1)]];
  const keyframes: Record<string, Pose | string> = { easeEach: ease };
  for (const [at, pose] of cut) keyframes[`${(at * 100).toFixed(3)}%`] = whole(pose);
  return { first, tween: { keyframes, duration: 1, ease: "none" } satisfies gsap.TweenVars };
}

/**
 * Blueprint to building: the pinned story of a build, with the villa from the Blender
 * package (public/villa, driven by vendor/villa/villa-scroll.js) as its centre.
 *
 * The scroll does everything. One scrubbed timeline, the pin's own, moves the film, the
 * four glass cards, the rail and the stage names behind the model, so they cannot fall
 * out of step. A second one carries what only decorates: the drafting sheets drifting
 * up at their own speeds, and the way the screen gathers as it arrives and loosens as it
 * leaves.
 *
 * The pin is made at mount, before the villa has loaded, so the page's length never
 * changes late. Until the model is ready (or if it never arrives) a still of the
 * finished villa stands in for it, rising from its base with the scroll.
 *
 * Without the live version (reduced motion, no WebGL2, data saving, little memory) the
 * section is a plain block: the heading, the still and the four stages written out.
 */
export function HouseSection() {
  const rootRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLOListElement>(null);
  const villaRef = useRef<Villa | null>(null);
  const liveRef = useRef<boolean | null>(null);
  /** Scroll position inside the pin (0 to 1) as the timeline last showed it. */
  const scrollRef = useRef(0);
  /** Whether the section is on screen or about to be; the villa only draws then. */
  const nearRef = useRef(false);
  const stepRef = useRef(0);
  const builtRef = useRef(false);
  const [step, setStep] = useState(0);
  /** Changes when the screen moves between arrangements, which rebuilds the timelines. */
  const [arrangement, setArrangement] = useState(0);
  const card = STEPS[step].card;

  const isLive = () => (liveRef.current ??= canRunLive());

  useEffect(() => {
    const queries = [WIDE, LOW, NARROW].map((query) => window.matchMedia(query));
    const onChange = () => setArrangement((value) => value + 1);
    queries.forEach((query) => query.addEventListener("change", onChange));
    return () => queries.forEach((query) => query.removeEventListener("change", onChange));
  }, []);

  // Pin the section and tie everything in it to the scroll, forwards and back.
  useGSAP(
    () => {
      const root = rootRef.current;
      const deck = deckRef.current;
      if (!root || !deck || !isLive()) return;

      const find = gsap.utils.selector(root);
      const wide = window.matchMedia(WIDE).matches;
      const cards = gsap.utils.toArray<HTMLElement>(deck.children);

      // The same markup serves both versions. Live, the list stops being one glass panel
      // and each stage becomes a glass card of its own.
      root.classList.add("house--live");
      deck.className = "house__deck";
      cards.forEach((item) => item.classList.add("glass"));

      // Declared before it exists: the trigger below reports a refresh while it is being made.
      let story: gsap.core.Timeline | null = null;
      const sync = () => {
        if (!story) return;
        const scroll = story.progress();
        scrollRef.current = scroll;
        villaRef.current?.setProgress(filmAt(scroll), true);
        const next = stepAt(scroll);
        if (next !== stepRef.current) {
          stepRef.current = next;
          setStep(next);
        }
      };

      // ---- The story: everything that must stay in step with the model.
      story = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: sync,
        scrollTrigger: {
          id: "house",
          trigger: root,
          start: "top top",
          end: () => `+=${pinLength()}`,
          pin: true,
          anticipatePin: 1,
          scrub: scrubValue(),
          // A refresh rewinds and replays the timeline without telling anyone.
          onRefresh: () => sync(),
        },
      });
      const timeline = story;
      const place = (target: gsap.TweenTarget, keys: Key[], ease?: string) => {
        const { first, tween } = through(keys, ease);
        gsap.set(target, first);
        timeline.to(target, tween, 0);
      };
      timeline.to({}, { duration: 1 }, 0);

      // Cards. One at a time where they share a place; on a wide screen the next one
      // waits, dimmed and set back, on the other side of the model.
      const shown = { opacity: 1, y: 0, scale: 1 };
      cards.forEach((item, index) => {
        const { from, to } = CARD_RANGES[index];
        const last = index === cards.length - 1;
        const keys: Key[] = [];
        if (wide) {
          const before = index ? CARD_RANGES[index - 1].from : 0;
          const hint = Math.max(before + (from - before) * 0.35, from - 0.16);
          const away = { opacity: 0, y: 64, scale: 0.9 };
          if (index) {
            keys.push([0, away], [hint, away], [hint + 0.03, { opacity: 0.5, y: 30, scale: 0.92 }]);
            keys.push([from - 0.012, { opacity: 0.5, y: 20, scale: 0.92 }], [from + 0.03, shown]);
          } else keys.push([0, shown]);
          if (last) keys.push([1, { opacity: 1, y: -34, scale: 1 }]);
          else keys.push([to - 0.02, { opacity: 1, y: -34, scale: 1 }], [to + 0.022, { opacity: 0, y: -90, scale: 0.96 }]);
        } else {
          const away = { opacity: 0, y: 44, scale: 0.97 };
          // They share one place, so one leaves before the next arrives, with no gap between.
          if (index) keys.push([0, away], [from + 0.002, away], [from + 0.03, shown]);
          else keys.push([0, shown]);
          if (last) keys.push([1, { opacity: 1, y: -10, scale: 1 }]);
          else keys.push([to - 0.03, { opacity: 1, y: -8, scale: 1 }], [to - 0.002, { opacity: 0, y: -30, scale: 0.98 }]);
        }
        place(item, keys, "power1.out");
      });

      // The rail fills to each mark as its stage begins.
      place(find(".house__fill"), [
        ...CARD_RANGES.map(({ from }, index): Key => [from, { scaleX: index / CARD_RANGES.length }]),
        [1, { scaleX: 1 }],
      ]);

      // The model's own stage names rise behind it; each is brightest as its stage is built.
      place(find(".house__words"), [[0, { yPercent: 0 }], [1, { yPercent: -100 }]]);
      // Each comes up dim from the foot of the screen and is gone before it reaches the title.
      gsap.utils.toArray<HTMLElement>(find(".house__word")).forEach((word, index) => {
        const { from, to } = STEPS[index];
        const middle = (from + to) / 2;
        const edge = (to - from) * 0.25;
        const dim = 0.4;
        place(word, [
          [middle - 0.36, { opacity: 0 }],
          [middle - 0.24, { opacity: dim }],
          [from, { opacity: dim }],
          [from + edge, { opacity: 1 }],
          [to - edge, { opacity: 1 }],
          [to + 0.02, { opacity: dim }],
          [middle + 0.12, { opacity: dim }],
          [middle + 0.19, { opacity: 0 }],
        ]);
      });

      // The stand-in for the model: the still rises from its base to a level line.
      const built = (scroll: number) => 100 * (1 - (0.05 + 0.95 * filmAt(scroll)));
      const levels = [0, 0.09, 0.975, 1];
      place(find(".house__rise"), levels.map((at): Key => [at, { yPercent: built(at) }]));
      place(find(".house__rise-inner"), levels.map((at): Key => [at, { yPercent: -built(at) }]));

      // ---- The passage: from the section's head reaching the foot of the screen until
      // its foot has left the top. Decoration only, so nothing here needs to be exact.
      const arrive = window.innerHeight;
      const total = arrive + pinLength() + root.offsetHeight;
      const pinned = arrive / total;
      const released = (arrive + pinLength()) / total;
      const passage = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top bottom",
          end: () => `+=${window.innerHeight + pinLength() + root.offsetHeight}`,
          scrub: scrubValue(),
        },
      });
      const carry = (target: gsap.TweenTarget, keys: Key[], ease?: string) => {
        const { first, tween } = through(keys, ease);
        gsap.set(target, first);
        passage.to(target, tween, 0);
      };
      passage.to({}, { duration: 1 }, 0);

      // Three sheets at three speeds, slowest at the back.
      carry(find(".house__grid"), [[0, { yPercent: 0 }], [1, { yPercent: -12 }]]);
      carry(find(".house__sheet--marks"), [[0, { yPercent: 0 }], [1, { yPercent: -32 }]]);
      carry(find(".house__sheet--details"), [[0, { yPercent: 0 }], [1, { yPercent: -46 }]]);
      // The shade and the drawings come up with the section, so its edge never shows as a line.
      const fade: Key[] = [
        [0, { opacity: 0 }],
        [pinned * 0.8, { opacity: 1 }],
        [released + (1 - released) * 0.25, { opacity: 1 }],
        [1, { opacity: 0 }],
      ];
      carry(find(".house__shade"), fade);
      carry(find(".house__story"), fade);

      // The screen gathers as it arrives and loosens as it leaves.
      carry(
        find(".house__head"),
        [
          [0, { opacity: 0, y: 64 }],
          [pinned * 0.3, { opacity: 0, y: 64 }],
          [pinned * 0.9, { opacity: 1, y: 0 }],
          [released, { opacity: 1, y: 0 }],
          [1, { opacity: 1, y: -48 }],
        ],
        "power1.out",
      );
      carry(
        find(".house__drift"),
        [
          [0, { scale: 0.82, yPercent: 10 }],
          [pinned + (released - pinned) * 0.05, { scale: 0.965, yPercent: 0 }],
          [released, { scale: 1, yPercent: -1.5 }],
          [1, { scale: 1, yPercent: 7 }],
        ],
        "power1.out",
      );
      carry(
        deck,
        [
          [0, { opacity: 0, y: 80 }],
          [pinned * 0.5, { opacity: 0, y: 80 }],
          [pinned * 0.97, { opacity: 1, y: 0 }],
          [released, { opacity: 1, y: 0 }],
          [1, { opacity: 1, y: -64 }],
        ],
        "power1.out",
      );

      // The villa draws only while the section is on screen or a little way off it.
      const setNear = (self: ScrollTrigger) => {
        nearRef.current = self.isActive;
        villaRef.current?.setActive(self.isActive);
      };
      ScrollTrigger.create({
        trigger: root,
        start: "top 160%",
        end: () => `+=${window.innerHeight * 1.75 + pinLength() + root.offsetHeight}`,
        onToggle: setNear,
        onRefresh: setNear,
      });

      // A mouse or pen leans the scene a little; the layers answer by different amounts.
      // Nothing listens for touch, so a finger always scrolls.
      let unhook = () => {};
      if (window.matchMedia(FINE_POINTER).matches) {
        const tilt = find(".house__tilt");
        gsap.set(tilt, { transformPerspective: 1400 });
        const ease = { duration: motion.dur.scene, ease: motion.ease.out };
        const lean = [
          [gsap.quickTo(tilt, "rotationY", ease), 2.4, 0],
          [gsap.quickTo(tilt, "rotationX", ease), 0, -1.8],
          [gsap.quickTo(tilt, "x", ease), 10, 0],
          [gsap.quickTo(tilt, "y", ease), 0, 6],
          [gsap.quickTo(find(".house__dock"), "x", ease), -9, 0],
          [gsap.quickTo(find(".house__dock"), "y", ease), 0, -5],
          [gsap.quickTo(find(".house__story"), "x", ease), -16, 0],
          [gsap.quickTo(find(".house__story"), "y", ease), 0, -10],
        ] as const;
        const onMove = (event: PointerEvent) => {
          if (event.pointerType === "touch") return;
          const x = (event.clientX / window.innerWidth) * 2 - 1;
          const y = (event.clientY / window.innerHeight) * 2 - 1;
          lean.forEach(([to, byX, byY]) => to(x * byX + y * byY));
        };
        const onLeave = () => lean.forEach(([to]) => to(0));
        root.addEventListener("pointermove", onMove, { passive: true });
        root.addEventListener("pointerleave", onLeave, { passive: true });
        unhook = () => {
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
        };
      }

      // At mount the pin is made in page order. Made again later (the screen changed
      // arrangement), it comes after the sections below have measured themselves: put
      // every trigger back in page order and measure again.
      const reorder = builtRef.current
        ? gsap.delayedCall(0, () => {
            ScrollTrigger.sort();
            ScrollTrigger.refresh();
          })
        : null;
      builtRef.current = true;
      sync();

      return () => {
        reorder?.kill();
        unhook();
        root.classList.remove("house--live");
        deck.className = "house__stages glass";
        cards.forEach((item) => item.classList.remove("glass"));
        // Leaving also changes the page's length for everything below.
        requestAnimationFrame(() => ScrollTrigger.refresh());
      };
    },
    { scope: rootRef, dependencies: [arrangement], revertOnUpdate: true },
  );

  // Load the villa. The page does not wait for it: the pin, the cards and the rail above
  // already work, and the still stands in the model's place until this is ready.
  useEffect(() => {
    const root = rootRef.current;
    const view = viewRef.current;
    const draft = draftRef.current;
    if (!root || !view || !draft || !isLive()) return;

    const task = boot.task("villa", 4, 15000);
    const bar = draft.querySelector(".house__loading-bar");
    let dead = false;
    let first = 0;
    let second = 0;
    root.dataset.model = "loading";

    // Its turn comes after the logo film and the vines, in a quiet moment, or at once when
    // the visitor comes near the section (lib/boot.ts).
    boot
      .turn({ after: ["film", "vines"], near: root, patience: 30000, calm: 4000 })
      .then(() => (dead ? Promise.reject(new Error("left the page")) : import("@/vendor/villa/villa-scroll")))
      .then(({ createVillaScroll }) =>
        createVillaScroll(view, {
          assetBase: "/villa/",
          dracoPath: "/draco/",
          version: VILLA_VERSION,
          // The scroll is mapped onto the film here (house-story.ts), rest included.
          hold: 0,
          onLoadProgress: (fraction) => {
            task.progress(fraction * 0.9);
            if (bar) gsap.set(bar, { scaleX: fraction });
          },
        }),
      )
      .then((villa) => {
        if (dead) {
          villa.dispose();
          return;
        }
        villaRef.current = villa;
        // The timeline has been running without it; take up where the scroll is now.
        villa.setProgress(filmAt(scrollRef.current), true);
        // The module draws its first frame (and compiles its shaders) on the next frame.
        first = requestAnimationFrame(() => {
          second = requestAnimationFrame(() => {
            task.done();
            villa.setActive(nearRef.current);
            root.dataset.model = "ready";
            gsap.to(view, { opacity: 1, duration: motion.dur.reveal, ease: motion.ease.out });
            gsap.to(draft, {
              opacity: 0,
              duration: motion.dur.reveal,
              ease: motion.ease.out,
              // Out of the layout, so the still is never fetched for a visitor who has the model.
              onComplete: () => gsap.set(draft, { display: "none" }),
            });
          });
        });
      })
      // Without the villa the still keeps its place.
      .catch(() => {
        if (dead) return;
        task.done();
        root.dataset.model = "failed";
      });

    return () => {
      dead = true;
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      villaRef.current?.dispose();
      villaRef.current = null;
      gsap.killTweensOf([view, draft]);
      gsap.set([view, draft], { clearProps: "opacity,display" });
      delete root.dataset.model;
    };
  }, []);

  // Keyboard focus arriving on the rail from outside the section. The smooth scroller would
  // bring the button to the middle of the screen, but it measures a button inside a pinned
  // section in the wrong place and leaves the section out of sight. So the rail answers
  // first: it takes the page to the nearest end of the pinned stretch, at once, and keeps
  // the event to itself.
  useEffect(() => {
    const rail = rootRef.current?.querySelector<HTMLElement>(".house__rail");
    if (!rail) return;
    const onFocusIn = (event: FocusEvent) => {
      const pin = ScrollTrigger.getById("house");
      if (!liveRef.current || !pin) return;
      event.stopPropagation();
      const smoother = ScrollSmoother.get();
      // The browser may have scrolled the scroller's fixed frame to show the button.
      if (smoother) smoother.wrapper().scrollTop = 0;
      const length = pin.end - pin.start;
      const now = smoother ? smoother.scrollTop() : window.scrollY;
      const top = Math.round(gsap.utils.clamp(pin.start + length * 0.012, pin.end - length * 0.02, now));
      if (Math.abs(top - now) < 1) return;
      if (smoother) smoother.scrollTo(top, false);
      else window.scrollTo({ top, behavior: "instant" });
    };
    rail.addEventListener("focusin", onFocusIn);
    return () => rail.removeEventListener("focusin", onFocusIn);
  }, []);

  /** Takes the page to a stage. The rail's buttons are the only way to reach this. */
  const goTo = (index: number) => {
    const pin = ScrollTrigger.getById("house");
    if (!pin) return;
    // A little way in, where the stage's card has settled.
    const scroll = index ? CARD_RANGES[index].from + 0.04 : 0.012;
    const top = Math.round(pin.start + (pin.end - pin.start) * scroll);
    const glide = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smoother = ScrollSmoother.get();
    if (smoother) smoother.scrollTo(top, glide);
    else window.scrollTo({ top, behavior: glide ? "smooth" : "instant" });
  };

  const still = { src: VILLA_STILL.src, width: VILLA_STILL.width, height: VILLA_STILL.height };

  return (
    <section className="house" id="stages" ref={rootRef} aria-labelledby="house-title">
      <div className="house__shade" aria-hidden="true" />
      <div className="house__story" aria-hidden="true">
        <div className="house__grid" />
        <div className="house__sheet house__sheet--marks" />
        <div className="house__sheet house__sheet--details" />
        <div className="house__words">
          {STEPS.map((item, index) => (
            <span
              className="house__word"
              key={item.name}
              data-side={index % 2 ? "end" : "start"}
              style={{ "--at": ((item.from + item.to) / 2).toFixed(4) } as CSSProperties}
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>

      <div className="house__inner wrap wrap--wide">
        <div className="house__head">
          <h2 className="house__title type-headline" id="house-title">
            The four stages of a build
          </h2>
          <nav className="house__rail" aria-label="Stages of the build">
            <span className="house__track" aria-hidden="true">
              <span className="house__fill" />
            </span>
            <ol className="house__marks">
              {STAGES.map((item, index) => (
                <li key={item.title}>
                  <button
                    className="house__mark type-label"
                    type="button"
                    data-state={index < card ? "done" : index === card ? "current" : "ahead"}
                    aria-current={index === card ? "step" : undefined}
                    aria-label={`Stage ${index + 1} of ${STAGES.length}: ${item.title}`}
                    onClick={() => goTo(index)}
                  >
                    {index + 1}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div className="house__scene" aria-hidden="true">
          <div className="house__drift">
            <div className="house__tilt">
              <div className="house__view" ref={viewRef} />
              <div className="house__draft" ref={draftRef}>
                <Image className="house__ghost" {...still} alt="" sizes="(min-width: 1100px) 62vw, 100vw" />
                <div className="house__rise">
                  <div className="house__rise-inner">
                    <Image {...still} alt="" sizes="(min-width: 1100px) 62vw, 100vw" />
                  </div>
                </div>
                <p className="house__loading type-label">
                  Loading the 3D model
                  <span className="house__loading-bar" />
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="house__still">
          <Image
            {...still}
            alt="A finished two-storey villa with full-height glazing, a pool and a planted garden, lit from inside"
            sizes="(min-width: 1024px) 62vw, 100vw"
          />
        </div>

        <div className="house__dock">
          <ol className="house__stages glass" ref={deckRef}>
            {STAGES.map((item, index) => (
              <li className="house__stage" key={item.title} data-active={index === card}>
                <span className="house__number type-label" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="house__copy">
                  <h3 className="house__name type-title">{item.title}</h3>
                  <div className="house__body">
                    <p className="house__text">{item.text}</p>
                    <ul className="house__steps">
                      {STEPS.map((part, at) =>
                        part.card === index ? (
                          <li
                            className="house__step"
                            key={part.name}
                            data-state={at < step ? "done" : at === step ? "current" : "ahead"}
                          >
                            {part.name}
                          </li>
                        ) : null,
                      )}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
