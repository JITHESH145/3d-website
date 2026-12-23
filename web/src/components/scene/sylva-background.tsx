"use client";

import { useEffect, useRef } from "react";
import { boot } from "@/lib/boot";
import { ScrollTrigger } from "@/lib/gsap";
import { useFlag } from "@/lib/stage";
import "./sylva-background.css";
import { mountZoomFilm } from "./zoom-film";

type Connection = { saveData?: boolean };


/**
 * The moss-root world behind the page: ThreeUI's Sylva hero scene ("living green"),
 * run from its own source in src/vendor/sylva. This component only supplies the three
 * elements that scene expects (its box, its canvas, its layout stage) and decides
 * when it runs.
 *
 * Behind the roots is the zoom film (scene/zoom-film.ts): a drone shot of a house in
 * the jungle that pushes in as the page is scrolled, leaving the roots behind. It is
 * a plain 2D canvas under the moss, so it is there even on a device where the moss
 * itself is switched off.
 *
 * It is built while the loading screen is up, which waits for it (lib/boot.ts):
 * growing the roots and compiling the shaders takes a few hundred milliseconds of
 * main thread, and that must not land in the middle of somebody's scroll. After
 * that it draws nothing while the logo film covers the screen or the tab is hidden,
 * and it drops to every second frame while the page is being scrolled (and always on
 * phones), so the scroll animation gets the graphics card when it needs it.
 *
 * It has its own WebGL context, separate from the bird and the house. It is left out
 * on a device with very little memory or with data saving on, and dropped on one
 * that cannot hold its frame rate.
 */
export function SylvaBackground() {
  const heroRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  /** Set once the zoom has carried the camera past the roots: there is nothing of them left to draw. */
  const mossGone = useRef(false);
  const lowPower = useFlag("lowPower");

  // The film behind everything. It tells the moss when the camera has left it behind.
  useEffect(() => {
    const root = heroRef.current;
    const canvas = filmRef.current;
    const moss = canvasRef.current;
    if (!root || !canvas || !moss) return;
    return mountZoomFilm({
      root,
      canvas,
      moss,
      onMossGone: (gone) => {
        mossGone.current = gone;
      },
    });
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!hero || !canvas || !stage || lowPower) return;

    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2) return;

    const phone = window.matchMedia("(max-width: 767px)").matches;
    const task = boot.task("moss", 2, 8000);

    let dead = false;
    let ready = false;
    let covered = false;
    let scrolledAt = 0;
    let skip = false;
    let dispose: (() => void) | undefined;

    const check = () => {
      // The logo film is opaque and full-screen for the first part of the hero's scroll.
      const film = ScrollTrigger.getById("hero");
      covered = film ? window.scrollY < film.start + (film.end - film.start) * 0.4 : false;
    };
    const onScroll = () => {
      scrolledAt = performance.now();
      check();
    };

    /** Asked by the scene before every frame. */
    const paused = () => {
      // Until it has drawn its first frames it always runs: that is the warm-up.
      if (!ready) return false;
      if (covered || document.hidden || mossGone.current) return true;
      // Half rate on phones, and anywhere while the page is moving.
      if (phone || performance.now() - scrolledAt < 160) {
        skip = !skip;
        return skip;
      }
      return false;
    };

    Promise.all([import("three"), import("@/vendor/sylva/sylva-world")])
      .then(([THREE, sylva]) => {
        if (dead) return;
        dispose = sylva.mountSylva(THREE, {
          canvas,
          hero,
          stage,
          paused,
          maxPixelRatio: phone ? 1 : 1.5,
          density: phone ? 0.6 : 1,
          // The hazy second root stood across the house in the film; the user had it removed.
          hideFar: true,
          onReady: () => {
            ready = true;
            check();
            task.done();
          },
        });
      })
      // Without the moss the page still works; do not hold the loading screen for it.
      .catch(() => task.done());

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      dead = true;
      window.removeEventListener("scroll", onScroll);
      dispose?.();
    };
  }, [lowPower]);

  return (
    <div className="sylva" ref={heroRef} aria-hidden="true" data-off={lowPower || undefined}>
      <canvas className="sylva__film" ref={filmRef} />
      <div className="sylva__wash" />
      <canvas className="sylva__canvas" ref={canvasRef} />
      <div className="sylva__stage" ref={stageRef} />
    </div>
  );
}
