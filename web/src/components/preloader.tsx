"use client";

import { useRef } from "react";
import { boot } from "@/lib/boot";
import { gsap, motion, useGSAP } from "@/lib/gsap";
import "./preloader.css";

/**
 * The page opens this long after the visit began (ms) whatever is still loading, so a bad
 * line never leaves it shut. Counted from the start of the visit, not from when this
 * script arrives: on a slow phone the script itself is several seconds in.
 */
const CAP_MS = 9000;
/** If the script arrives after the cap, what the first screen needs still gets this long (ms). */
const GRACE_MS = 1500;

/**
 * The loading screen: the mark, a hairline that fills, and a count. It covers the page
 * only until the first screen can be shown and used: the script is running, the font and
 * the background picture are in, and on the home page so are the opening frames of the
 * logo film. The page cannot be scrolled until then. The bar shows that progress, not a
 * timer. Everything else (the rest of the film, the vines, the construction villa) loads
 * after the page has opened; see lib/boot.ts.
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
        // Already open, or the script is so late that the stylesheet's failsafe has lifted the
        // screen by itself (6 s): leave it lifted rather than cover the page again.
        if (boot.isOpen() || performance.now() > 6000) {
          boot.open();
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

        // The font swaps in when it arrives, so it is waited for only briefly.
        const fonts = boot.task("fonts", 1, 2000);
        document.fonts.ready.then(() => fonts.done());

        const picture = document.querySelector<HTMLImageElement>(".backdrop__img");
        if (picture && !picture.complete) {
          const backdrop = boot.task("backdrop", 3, 6000);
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
          // The page underneath takes clicks from this moment, not from the end of the fade.
          root.style.pointerEvents = "none";
          gsap.to(root, { autoAlpha: 0, duration: motion.dur.base, ease: motion.ease.out });
          boot.open();
        };

        // On the home page the logo film registers its opening frames a moment after this
        // runs. Until it has, an empty list must not count as "everything is loaded".
        const film = document.querySelector("[data-hero-film]");
        const update = () => {
          const done = (!film || boot.has("frames")) && boot.allDone();
          // Hold the last few percent back until the page really is ready to open.
          show(done ? 1 : Math.min(0.98, boot.fraction()));
          if (done) finish();
        };
        const unsubscribe = boot.subscribe(update);
        const cap = window.setTimeout(finish, Math.max(GRACE_MS, CAP_MS - performance.now()));
        update();

        return () => {
          unsubscribe();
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
        {/* A 3 KB file of its own, not next/image: the loading screen must not wait on an image service. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pre__mark" src="/brand/mark-132.png" alt="" width={88} height={88} decoding="async" />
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
