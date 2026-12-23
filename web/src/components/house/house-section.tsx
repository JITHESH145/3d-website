"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { boot } from "@/lib/boot";
import { gsap, ScrollSmoother, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import type { Villa } from "@/vendor/villa/villa-scroll";
import "./house-section.css";

const STAGES = [
  {
    title: "Planning and 3D design",
    text: "Your plan is drawn and modelled in 3D, so you see the elevation before the site is marked out.",
  },
  {
    title: "Structure",
    text: "Foundation, columns, block walls and the roof slab go up floor by floor.",
  },
  {
    title: "Interiors",
    text: "Gypsum ceilings, the modular kitchen, wardrobes and the staircase are made and fitted by the same firm.",
  },
  {
    title: "Handover",
    text: "Glass in, lights on, floors finished. You get the keys to a house that is ready to live in.",
  },
];

/**
 * The villa animation has eight stages of its own (public/villa/villa_timeline.json).
 * The card names four, so each of the card's stages covers a run of them: plan;
 * foundation, frame, walls and roof; glazing and interiors; pool, landscape and the finished villa.
 */
const CARD_STAGE_FOR_VILLA_STAGE: Record<number, number> = { 1: 0, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 };

/** Bump when public/villa/villa.glb is replaced, so browsers drop their cached copy. */
const VILLA_VERSION = "1";

/** Size of public/renders/villa-complete.png, the still shown where the animation does not run. */
const VILLA_STILL = { width: 1600, height: 1434 };

type Connection = { saveData?: boolean };

function canUseWebGL2() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return false;
    // The probe must not linger as another context.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Blueprint to building. The construction animation is the villa from the Blender
 * package (public/villa, driven by vendor/villa/villa-scroll.js): model, materials,
 * baked lighting, camera and the whole build in one clip, drawn on its own transparent
 * canvas inside `.house__view`. This component pins the section, feeds the pin's
 * progress to the animation, and names the current stage on the card.
 *
 * The villa is loaded while the loading screen is up, which waits for it. Without it
 * (reduced motion, no WebGL2, data saving, a failed load) the section is a plain
 * block: a still of the finished villa and the four stages written out.
 */
export function HouseSection() {
  const rootRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const villaRef = useRef<Villa | null>(null);
  const [live, setLive] = useState(false);
  const [current, setCurrent] = useState(0);

  // Load the villa.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      nav.connection?.saveData ||
      (nav.deviceMemory ?? 8) <= 2 ||
      !canUseWebGL2()
    ) {
      return;
    }

    const task = boot.task("villa", 4, 15000);
    let dead = false;
    let first = 0;
    let second = 0;

    import("@/vendor/villa/villa-scroll")
      .then(({ createVillaScroll }) =>
        createVillaScroll(view, {
          assetBase: "/villa/",
          dracoPath: "/draco/",
          version: VILLA_VERSION,
          // Inertial scrolling has already eased the scroll position; follow it closely then.
          damping: ScrollSmoother.get() ? 14 : 7,
          onLoadProgress: (fraction) => task.progress(fraction * 0.9),
          onProgress: (_progress, villaStage) => {
            const index = CARD_STAGE_FOR_VILLA_STAGE[villaStage.id] ?? 0;
            setCurrent((previous) => (previous === index ? previous : index));
          },
        }),
      )
      .then((villa) => {
        if (dead) {
          villa.dispose();
          return;
        }
        villaRef.current = villa;
        setLive(true);
        // The module draws its first frame (and compiles its shaders) on the next frame.
        first = requestAnimationFrame(() => {
          second = requestAnimationFrame(() => task.done());
        });
      })
      // Without the villa the section falls back to its still; do not hold the loading screen.
      .catch(() => task.done());

    return () => {
      dead = true;
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      villaRef.current?.dispose();
      villaRef.current = null;
      setLive(false);
    };
  }, []);

  // Pin the section and play the build with the scroll, forwards and back.
  useGSAP(
    () => {
      const root = rootRef.current;
      const villa = villaRef.current;
      if (!root || !live || !villa) return;

      const phone = window.matchMedia("(max-width: 767px)").matches;
      root.classList.add("house--live");

      // Staging: while the house assembles, the bird steps aside.
      let holdingFloor = false;
      const holdFloor = (hold: boolean) => {
        if (hold === holdingFloor) return;
        holdingFloor = hold;
        stage.quiet += hold ? 1 : -1;
      };

      ScrollTrigger.create({
        id: "house",
        trigger: root,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * (phone ? 4 : 4.8))}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => villa.setProgress(self.progress),
        onRefresh: (self) => villa.setProgress(self.progress, true),
        onToggle: (self) => holdFloor(self.isActive),
      });

      // This pin is created once the villa has loaded, by which time the sections below
      // have already measured themselves. Put every trigger back in page order and
      // measure again, or the pins below land in the wrong place.
      const reorder = gsap.delayedCall(0, () => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });

      return () => {
        reorder.kill();
        holdFloor(false);
        root.classList.remove("house--live");
        // Leaving also changes the page's length for everything below.
        requestAnimationFrame(() => ScrollTrigger.refresh());
      };
    },
    { scope: rootRef, dependencies: [live], revertOnUpdate: true },
  );

  return (
    <section className="house" id="stages" ref={rootRef} aria-labelledby="house-title">
      <div className="house__view" ref={viewRef} aria-hidden="true" />
      <div className="house__inner wrap">
        <h2 className="house__title type-headline" id="house-title">
          The four stages of a build
        </h2>
        <div className="house__still">
          <Image
            src="/renders/villa-complete.png"
            alt="A finished two-storey villa with full-height glazing, a pool and a planted garden, lit from inside"
            width={VILLA_STILL.width}
            height={VILLA_STILL.height}
            sizes="(min-width: 1024px) 62vw, 100vw"
          />
        </div>
        <ol className="house__stages glass">
          {STAGES.map((item, index) => (
            <li
              className="house__stage"
              key={item.title}
              data-active={index === current}
              aria-current={index === current ? "step" : undefined}
            >
              <span className="house__number type-label" aria-hidden="true">
                {index + 1}
              </span>
              <div className="house__copy">
                <h3 className="house__name type-title">{item.title}</h3>
                <p className="house__text">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
