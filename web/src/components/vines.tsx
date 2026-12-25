"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { boot } from "@/lib/boot";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import "./vines.css";

type Connection = { saveData?: boolean };

/** Pages of photographs or plain text, where the vines would only be in the way. */
const PLAIN_PAGES = ["/photos", "/privacy"];

/**
 * The 3D moss and vines in front of the background picture: ThreeUI's Sylva scene, run
 * from its own source in src/vendor/sylva. This component gives it its box, canvas and
 * layout stage (vines.css roots that stage to the foot of the screen) and decides when
 * it draws.
 *
 * It belongs to the opening of a page. It fades as the first panel comes up, and once
 * gone it stops drawing, so the construction villa has the graphics card to itself.
 */
export function Vines() {
  const plain = PLAIN_PAGES.includes(usePathname());
  return plain ? null : <Scene />;
}

function Scene() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /** Set when the device cannot keep up: the vines go, the picture stays. */
  const [off, setOff] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!root || !canvas || !stage || off) return;

    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2) return;
    // A phone on its side has no room for them under the text.
    if (window.matchMedia("(max-width: 900px) and (orientation: landscape)").matches) return;

    const phone = window.matchMedia("(max-width: 767px)").matches;
    const task = boot.task("vines", 2, 8000);
    let dead = false;
    let ready = false;
    let shown = 1;
    let covered = false;
    let scrolledAt = 0;
    let skip = false;
    let dispose: (() => void) | undefined;

    /** Asked by the scene before every frame. */
    const paused = () => {
      // Until its first frames are drawn it always runs: that is the warm-up, under the loading screen.
      if (!ready) return false;
      if (covered || shown <= 0 || document.hidden) return true;
      // Half rate on phones, and anywhere while the page is moving.
      if (phone || performance.now() - scrolledAt < 160) {
        skip = !skip;
        return skip;
      }
      return false;
    };

    const watch = { time: 0, frames: 0, strikes: 0, warmup: 3 };
    const tick = (_time: number, deltaMs: number) => {
      const screen = window.innerHeight;
      const film = ScrollTrigger.getById("hero");
      covered = film ? window.scrollY < film.start + (film.end - film.start) * 0.4 : false;
      const panel = document.getElementById("founder");
      const left = panel ? panel.getBoundingClientRect().top / (screen * 0.6) : 1 - window.scrollY / (screen * 0.6);
      const next = Math.min(1, Math.max(0, left));
      if (Math.abs(next - shown) > 0.003 || (next !== shown && (next === 0 || next === 1))) {
        shown = next;
        root.style.setProperty("--shown", shown.toFixed(3));
      }

      // Frame rate, only while the vines are really being drawn. Two slow stretches in a row and they go.
      const delta = deltaMs / 1000;
      if (!ready || !boot.isOpen() || covered || shown <= 0 || document.hidden || delta > 0.25) return;
      if (watch.warmup > 0) {
        watch.warmup -= delta;
        return;
      }
      watch.time += delta;
      watch.frames += 1;
      if (watch.time < 2) return;
      watch.strikes = watch.frames / watch.time < 28 ? watch.strikes + 1 : 0;
      watch.time = 0;
      watch.frames = 0;
      if (watch.strikes >= 2) setOff(true);
    };
    const onScroll = () => {
      scrolledAt = performance.now();
    };

    Promise.all([import("three"), import("@/vendor/sylva/sylva-world")])
      .then(([THREE, sylva]) => {
        if (dead) return;
        dispose = sylva.mountSylva(THREE, {
          canvas,
          hero: root,
          stage,
          paused,
          maxPixelRatio: phone ? 1 : 1.5,
          density: phone ? 0.6 : 1,
          // The hazy second root stood across the house; the user had it removed.
          hideFar: true,
          onReady: () => {
            ready = true;
            task.done();
          },
        });
      })
      // Without the vines the page still works; do not hold the loading screen for them.
      .catch(() => task.done());

    gsap.ticker.add(tick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      dead = true;
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", onScroll);
      dispose?.();
    };
  }, [off]);

  if (off) return null;
  return (
    <div className="vines" ref={rootRef} aria-hidden="true">
      <canvas className="vines__canvas" ref={canvasRef} />
      <div className="vines__stage" ref={stageRef} />
    </div>
  );
}
