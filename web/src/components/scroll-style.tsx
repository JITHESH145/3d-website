"use client";

import { gsap, motion, scrubValue, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

/**
 * The page's scroll style: everything here is tied to the scroll position rather
 * than fired once, so it runs forwards and backwards with the wheel.
 *
 * - [data-sheet]  a whole section moves like a page: it arrives tilted and small, straightens
 *                 and fills the screen, then tilts the other way and shrinks as it leaves.
 * - [data-rise]   a card comes up and into focus as its own row enters.
 * - [data-ink]    a heading's words go from dim to full strength as it crosses the screen
 *                 (data-ink="early": by the time it is a fifth of the way up, for the
 *                 projects heading, which stops low on the screen when its row pins).
 * - [data-draw]   an architectural drawing is drawn in from the left as it comes up.
 *
 * Rendered last on the home page; it reaches across sections, so it asks `document`.
 * Under reduced motion none of it runs and everything is simply in place.
 */
export function ScrollStyle() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // With inertial scrolling the page is already eased; without it, ease the scrub.
      const scrub = scrubValue();

      // Narrow screens get a gentler turn: a 7 degree tilt on a tall phone column swings too far.
      const narrow = window.matchMedia("(max-width: 767px)").matches;
      const tilt = narrow ? 3.2 : 7;
      const shrink = narrow ? 0.12 : 0.16;
      const clamp01 = gsap.utils.clamp(0, 1);

      gsap.utils.toArray<HTMLElement>("[data-sheet]", document).forEach((sheet, index, all) => {
        const last = index === all.length - 1;
        // One setter, reused: gsap.set() here made a new tween on every scroll update, and
        // the surrounding context kept them all.
        const setPose = gsap.quickSetter(sheet, "css") as (vars: gsap.TweenVars) => void;
        const pose = (self: ScrollTrigger) => {
          const screen = window.innerHeight;
          const scroll = self.scroll();
          // 0 while arriving, 1 once the page has straightened.
          const arrived = clamp01((scroll - self.start) / (screen * 0.7));
          // 0 until the page starts to leave, 1 as its foot reaches the top. The last page never leaves.
          const leaving = last ? 0 : clamp01((scroll - (self.end - screen * 0.55)) / (screen * 0.55));
          setPose({
            rotation: tilt * (1 - arrived) - tilt * leaving,
            scale: 1 - shrink * (1 - arrived) - shrink * leaving,
            // Turn about the part of the page that is on screen: its head on the way in, its foot on the way out.
            transformOrigin: leaving > 0 ? "50% calc(100% - 45vh)" : "50% 45vh",
          });
        };
        ScrollTrigger.create({
          trigger: sheet,
          start: "top bottom",
          end: "bottom top",
          onUpdate: pose,
          onRefresh: pose,
          // Its own compositor layer only while it is on screen and moving. Four
          // section-sized layers held for the whole visit is a lot of memory on a phone.
          onToggle: (self) => {
            sheet.style.willChange = self.isActive ? "transform" : "";
          },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-rise]", document).forEach((card, index) => {
        gsap.fromTo(
          card,
          { y: 56, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            ease: motion.ease.scrub,
            // Cards that share a row finish a little apart, left to right.
            scrollTrigger: { trigger: card, start: "top 97%", end: `top ${72 - (index % 3) * 6}%`, scrub },
          },
        );
      });

      const splits = gsap.utils.toArray<HTMLElement>("[data-ink]", document).map((title) => {
        const split = SplitText.create(title, { type: "words" });
        gsap.fromTo(
          split.words,
          { opacity: 0.22 },
          {
            opacity: 1,
            ease: motion.ease.scrub,
            stagger: 0.12,
            // A heading that stops where its section pins never climbs to the middle of the
            // screen, so it has to finish on the way in or half of it stays dim for good.
            scrollTrigger:
              title.dataset.ink === "early"
                ? { trigger: title, start: "top 100%", end: "top 78%", scrub }
                : { trigger: title, start: "top 90%", end: "top 55%", scrub },
          },
        );
        return split;
      });

      // Architectural drawings draw themselves in from the left as they come up the screen.
      gsap.utils.toArray<HTMLElement>("[data-draw]", document).forEach((art) => {
        gsap.fromTo(
          art,
          { clipPath: "inset(0% 100% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            ease: motion.ease.scrub,
            // Clamped, so a drawing near the foot of the page still finishes.
            scrollTrigger: { trigger: art, start: "top 92%", end: "clamp(top 38%)", scrub },
          },
        );
      });

      // These were created after the pinned sections but sit between them on the page.
      ScrollTrigger.sort();
      return () => {
        splits.forEach((split) => split.revert());
        gsap.utils.toArray<HTMLElement>("[data-sheet]", document).forEach((sheet) => {
          sheet.style.willChange = "";
        });
      };
    });
  });
  return null;
}
