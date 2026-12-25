"use client";

import Image from "next/image";
import { useRef } from "react";
import { boot } from "@/lib/boot";
import { gsap, motion, useGSAP } from "@/lib/gsap";
import "./preloader.css";

/** The page opens after this many seconds whatever is still loading, so a bad line never leaves it shut. */
const CAP_SECONDS = 14;

/**
 * The loading screen: the mark, a hairline that fills, and a count. It covers the
 * page until everything registered in lib/boot.ts is in place (the logo film's
 * frames, the construction villa, the background picture, the vines, the font), and the page
 * cannot be scrolled until then. The bar shows real progress, not a timer.
 *
 * Fixed and outside the smooth-scroll content. It sits under the nav in the stacking
 * order. Without scripting, or under reduced motion, it never appears.
 */
export function Preloader() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      // Nothing plays under reduced motion, so there is nothing to wait for.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        boot.open();
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (boot.isOpen()) {
          gsap.set(root, { autoAlpha: 0 });
          return;
        }

        const fill = root.querySelector<HTMLElement>("[data-pre-fill]");
        const count = root.querySelector<HTMLElement>("[data-pre-count]");
        // The script is here: the stylesheet's own failsafe is no longer needed.
        root.classList.add("pre--live");

        // No scrolling under the loading screen. Done by refusing the wheel, the finger
        // and the scroll keys rather than with `overflow: hidden`: hiding the scrollbar
        // changes the page's width, and the hero is pinned at the width it was measured at.
        const SCROLL_KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
        const refuse = (event: Event) => event.preventDefault();
        const refuseKey = (event: KeyboardEvent) => {
          if (SCROLL_KEYS.has(event.key)) event.preventDefault();
        };
        let locked = true;
        const unlock = () => {
          if (!locked) return;
          locked = false;
          window.removeEventListener("wheel", refuse);
          window.removeEventListener("touchmove", refuse);
          window.removeEventListener("keydown", refuseKey);
        };
        window.addEventListener("wheel", refuse, { passive: false });
        window.addEventListener("touchmove", refuse, { passive: false });
        window.addEventListener("keydown", refuseKey);

        const fonts = boot.task("fonts", 1, 4000);
        document.fonts.ready.then(() => fonts.done());

        const picture = document.querySelector<HTMLImageElement>(".backdrop__img");
        if (picture && !picture.complete) {
          const backdrop = boot.task("backdrop", 1, 6000);
          picture.addEventListener("load", backdrop.done, { once: true });
          picture.addEventListener("error", backdrop.done, { once: true });
        }

        let shown = 0;
        const show = (fraction: number) => {
          shown = Math.max(shown, fraction);
          if (fill) gsap.to(fill, { scaleX: shown, duration: 0.3, ease: motion.ease.scrub, overwrite: true });
          if (count) count.textContent = String(Math.round(shown * 100));
        };

        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          show(1);
          unlock();
          boot.open();
          gsap.to(root, { autoAlpha: 0, duration: motion.dur.reveal, ease: motion.ease.out, delay: 0.15 });
        };

        // Tasks register as their components mount. Give them a moment before an
        // empty list can count as "everything is loaded".
        let sealed = false;
        const update = () => {
          // Hold the last few percent back until the page really is ready to open.
          const done = sealed && boot.allDone();
          show(done ? 1 : Math.min(0.98, boot.fraction()));
          if (done) finish();
        };
        const unsubscribe = boot.subscribe(update);
        const seal = window.setTimeout(() => {
          sealed = true;
          update();
        }, 120);
        const cap = window.setTimeout(finish, CAP_SECONDS * 1000);

        return () => {
          unsubscribe();
          window.clearTimeout(seal);
          window.clearTimeout(cap);
          unlock();
          root.classList.remove("pre--live");
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <div className="pre" ref={rootRef} aria-hidden="true">
      <div className="pre__inner">
        <Image className="pre__mark" src="/brand/mark.png" alt="" width={88} height={88} preload />
        <div className="pre__bar">
          <i data-pre-fill />
        </div>
        <div className="pre__meta type-label">
          <span>Raising the frame</span>
          <b>
            <span data-pre-count>0</span>%
          </b>
        </div>
      </div>
    </div>
  );
}
