"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, motion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { setFlag, stage, useFlag } from "@/lib/stage";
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
 * Blueprint to building. The house itself is drawn by scene/house.tsx into the
 * site's shared WebGL canvas, inside the box of `.house__view`. This component owns
 * the scroll timeline that poses it, and the card that names each stage.
 *
 * Without the WebGL layer (reduced motion, a slow device, no WebGL) the section is a
 * plain block: a still of the finished house and the four stages written out.
 */
export function HouseSection() {
  const rootRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const sceneLive = useFlag("sceneLive");
  const [current, setCurrent] = useState(0);

  // Tell the scene where to draw, and build the house only when the section is near.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    stage.house.el = viewRef.current;
    const observer = new IntersectionObserver(([entry]) => setFlag("houseNear", entry.isIntersecting), {
      rootMargin: "100% 0px",
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      setFlag("houseNear", false);
      stage.house.el = null;
    };
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || !sceneLive) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rig = stage.house.rig;
        const phone = window.matchMedia("(max-width: 767px)").matches;
        root.classList.add("house--live");

        // Staging: while the house assembles, the bird steps aside.
        let holdingFloor = false;
        const holdFloor = (hold: boolean) => {
          if (hold === holdingFloor) return;
          holdingFloor = hold;
          stage.quiet += hold ? 1 : -1;
        };

        // One unit of timeline time per stage. Pose to pose: each line is a keyed
        // channel of the house or of the camera's orbit.
        const timeline = gsap.timeline({
          defaults: { ease: motion.ease.inOut },
          onUpdate: () => {
            const index = Math.min(STAGES.length - 1, Math.floor(timeline.time()));
            setCurrent((previous) => (previous === index ? previous : index));
          },
          scrollTrigger: {
            id: "house",
            trigger: root,
            start: "top top",
            end: () => `+=${Math.round(window.innerHeight * (phone ? 2.8 : 3.6))}`,
            pin: true,
            scrub: motion.scrubSmooth,
            anticipatePin: 1,
            onToggle: (self) => holdFloor(self.isActive),
          },
        });
        timeline
          // 1. Planning: the plan draws, the massing stands up; a high view coming down.
          .to(rig, { plan: 1, duration: 0.65, ease: motion.ease.scrub }, 0.05)
          .to(rig, { outline: 1, duration: 0.4, ease: motion.ease.out }, 0.6)
          .to(rig, { azimuth: -0.5, height: 11, distance: 25, duration: 1 }, 0)
          // 2. Structure: the frame, a storey at a time; a quarter orbit down to eye level.
          .to(rig, { frame1: 1, duration: 0.45, ease: motion.ease.out }, 1.05)
          .to(rig, { frame2: 1, duration: 0.45, ease: motion.ease.out }, 1.45)
          .to(rig, { azimuth: 0.45, height: 4.5, distance: 25, duration: 1 }, 1)
          // 3. Interiors: surfaces and joinery fill in; the camera pushes to the front.
          .to(rig, { walls: 1, duration: 0.55 }, 2.05)
          .to(rig, { lines: 0.22, duration: 0.6 }, 2.1)
          .to(rig, { interior: 1, duration: 0.5 }, 2.2)
          .to(rig, { azimuth: 0.2, height: 4, distance: 23.5, duration: 1 }, 2)
          // 4. Handover: the roof seats with a slight overshoot (the one exaggerated
          //    beat), glass, then lights; the camera pulls back to the whole elevation.
          .to(rig, { roof: 1, duration: 0.5, ease: "back.out(1.6)" }, 3.05)
          .to(rig, { lines: 0, duration: 0.4 }, 3.2)
          .to(rig, { glass: 1, duration: 0.35 }, 3.3)
          .to(rig, { lights: 1, duration: 0.35 }, 3.5)
          .to(rig, { azimuth: -0.42, height: 6, distance: 27, duration: 1 }, 3)
          .to({}, { duration: 0.15 }, 4);

        // This pin is created late, once the WebGL layer has loaded, by which time the
        // sections below have already measured themselves. Put every trigger back in
        // page order and measure again, or the pins below land in the wrong place.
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
      });
    },
    { scope: rootRef, dependencies: [sceneLive], revertOnUpdate: true },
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
            src="/renders/house-handover.webp"
            alt="A drawing of a two-storey house with a car porch, a terrace under a pergola and a tall stair window, lit from inside"
            width={1600}
            height={1000}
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
