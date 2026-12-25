"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { site } from "@/content/site";
import { gsap, motion, SplitText, useGSAP } from "@/lib/gsap";
import "./sections.css";

// TODO(client): homes handed over and years building. A numbers strip goes here once
// the owner confirms figures he can stand behind. Until then the section names the
// towns instead of counting the site's own lists.
export function Intro() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Re-splits itself when the font arrives or the width changes; the tween it
        // returns is rebuilt with it.
        SplitText.create("[data-intro-statement]", {
          type: "lines",
          mask: "lines",
          linesClass: "intro__line",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 110,
              duration: 0.9,
              ease: motion.ease.line,
              stagger: motion.stagger.line,
              scrollTrigger: {
                trigger: "[data-intro-statement]",
                start: "top 80%",
                once: true,
              },
            }),
        });
        gsap.from("[data-intro-rise]", {
          y: 24,
          opacity: 0,
          duration: motion.dur.reveal,
          ease: motion.ease.out,
          stagger: motion.stagger.item,
          scrollTrigger: {
            trigger: "[data-intro-rise]",
            start: "top 88%",
            once: true,
          },
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      className="section intro"
      id="intro"
      ref={rootRef}
      aria-labelledby="intro-title"
    >
      <div className="wrap wrap--wide intro__layout">
        <div className="intro__text">
          <h2
            className="intro__statement type-headline"
            id="intro-title"
            data-intro-statement
          >
            We build the house, then we make it home.
          </h2>
          <p className="intro__lead type-body-lg" data-intro-rise>
            The team that pours your foundation also hangs your ceilings, fits
            your kitchen and builds your staircase. One firm from the first
            drawing to the day you move in.
          </p>
          <p className="intro__towns type-body-lg" data-intro-rise>
            Building around {site.towns.slice(0, -1).join(", ")} and{" "}
            {site.towns.at(-1)}.
          </p>
        </div>
        {/* One finished interior beside the promise it illustrates. */}
        <figure className="intro__photo" data-intro-rise>
          <Image
            src="/photos/wood-lined-interior/stair-portal.jpg"
            alt="A staircase with a timber and glass rail, seen through a timber-clad opening hung with woven pendant lamps"
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 100vw"
          />
          <figcaption className="intro__chip glass glass--on-photo type-label">
            <Link href="/projects/wood-lined-interior" prefetch={false}>
              Stair and timber portal by Future Nest
            </Link>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
