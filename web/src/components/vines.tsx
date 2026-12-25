"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { boot } from "@/lib/boot";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import "./vines.css";

type Connection = { saveData?: boolean };

/** Whether this browser can draw the scene at all. Asked before three.js is fetched, and the test context is given back at once. */
function canUseWebGL() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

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
 *
 * It is not part of the first screen (on the home page the logo film covers it until the
 * film docks), so it loads after the page has opened: three.js and the scene are fetched
 * once the film's intro has played and its coarse frames are in, and the scene is built
 * at a moment when the page is not scrolling (lib/boot.ts, `turn` and `calm`).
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
    if (!root || !canvas || !stage) return;

    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    if (
      off ||
      nav.connection?.saveData ||
      (nav.deviceMemory ?? 8) <= 2 ||
      // A phone on its side has no room for them under the text.
      window.matchMedia("(max-width: 900px) and (orientation: landscape)").matches
    ) {
      // Nothing that queues behind the vines (the rest of the film, the villa) should wait for them.
      boot.mark("vines:code");
      boot.mark("vines");
      return;
    }

    const phone = window.matchMedia("(max-width: 767px)").matches;
    // A background layer: it never holds the loading screen (lib/boot.ts).
    const task = boot.task("vines", 2, 8000);
    let dead = false;
    let ready = false;
    let shown = 1;
    let covered = false;
    let scrolledAt = 0;
    let skip = false;
    let dispose: (() => void) | undefined;
    let lastY = -1;
    let movedAt = 0;

    /** Asked by the scene before every frame. */
    const paused = () => {
      // Until its first frames are drawn it always runs: that is the warm-up.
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
      // Where the vines stand only changes while the page moves. Inertial scrolling carries
      // the page on for about a second after the wheel stops, so look for that long; a
      // page at rest is not measured at all.
      const now = performance.now();
      const y = window.scrollY;
      if (y !== lastY) {
        lastY = y;
        movedAt = now;
      }
      if (now - movedAt < 1500) {
        const screen = window.innerHeight;
        const film = ScrollTrigger.getById("hero");
        covered = film ? y < film.start + (film.end - film.start) * 0.4 : false;
        const panel = document.getElementById("founder");
        const left = panel ? panel.getBoundingClientRect().top / (screen * 0.6) : 1 - y / (screen * 0.6);
        const next = Math.min(1, Math.max(0, left));
        if (Math.abs(next - shown) > 0.003 || (next !== shown && (next === 0 || next === 1))) {
          shown = next;
          root.style.setProperty("--shown", shown.toFixed(3));
        }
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

    // Where the logo film plays, wait for its intro and its coarse pass; elsewhere there is nothing to wait for.
    const film = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && document.querySelector("[data-hero-film]");
    boot
      // No wait for a quiet page here: fetching the code costs the page nothing, and the film holds its finer frames for it.
      .turn({ after: film ? ["intro", "film:coarse"] : [], patience: 6000, calm: 0 })
      .then(() => {
        if (dead) return null;
        // No WebGL, no vines: the picture stays, and 200 KB of three.js is never fetched.
        if (!canUseWebGL()) throw new Error("WebGL is not available");
        return Promise.all([import("three"), import("@/vendor/sylva/sylva-world")]);
      })
      // Building the scene and compiling its shaders is one long task: keep it off a moving page.
      .then((loaded) => {
        if (!loaded) return null;
        boot.mark("vines:code");
        return boot.calm(1500).then(() => loaded);
      })
      .then((loaded) => {
        if (!loaded || dead) return;
        const [THREE, sylva] = loaded;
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
      // Without the vines the page still works, and whatever queues behind them should go ahead.
      .catch(() => {
        if (dead) return;
        boot.mark("vines:code");
        task.done();
      });
    // If the scene never reports (it failed to build, or the tab is not being drawn), let
    // whatever queues behind the vines go ahead after a while.
    const giveUp = window.setTimeout(() => task.done(), 12000);

    gsap.ticker.add(tick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      dead = true;
      window.clearTimeout(giveUp);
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
