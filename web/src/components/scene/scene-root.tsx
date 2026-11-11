"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { setFlag, stage, useFlag } from "@/lib/stage";

// three.js, the renderer and the bird model stay out of the first load entirely.
const SceneCanvas = dynamic(() => import("./scene-canvas"), { ssr: false });

type Connection = { saveData?: boolean };

function canUseWebGL() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!gl) return false;
    // The probe must not linger as a second context.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Decides whether this visit gets the WebGL layer at all, and mounts the one canvas
 * the whole site shares: fixed, full-viewport, behind every section, taking no
 * pointer events and hidden from assistive technology.
 */
export function SceneRoot() {
  const [allowed, setAllowed] = useState(false);
  const lowPower = useFlag("lowPower");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
    const constrained = Boolean(nav.connection?.saveData) || (nav.deviceMemory ?? 8) <= 2;

    let idle = 0;
    let timer = 0;
    const mount = () => {
      if (reduced.matches || constrained || !canUseWebGL()) return;
      setAllowed(true);
    };
    // Wait for the page to finish loading and go quiet, so the hero's frames come first.
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(mount, { timeout: 2500 });
      else timer = window.setTimeout(mount, 600);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    const onMotionChange = () => setAllowed(!reduced.matches && !constrained && canUseWebGL());
    reduced.addEventListener("change", onMotionChange);

    // The pointer, for the bird to follow and the house to lean toward.
    const pointer = stage.pointer;
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      pointer.touch = event.pointerType === "touch";
      pointer.movedAt = performance.now();
      // Is the pointer on something a person reads or presses? The bird keeps clear of those.
      const target = event.target instanceof Element ? event.target : null;
      pointer.onContent = Boolean(target?.closest("a, button, input, select, textarea, label, p, h1, h2, h3, li, dl, figure, video, form"));
    };
    const onLeave = () => {
      pointer.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      if (idle) window.cancelIdleCallback?.(idle);
      window.clearTimeout(timer);
      window.removeEventListener("load", whenIdle);
      reduced.removeEventListener("change", onMotionChange);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  const live = allowed && !lowPower;
  useEffect(() => {
    if (!live) setFlag("sceneLive", false);
  }, [live]);

  if (!live) return null;
  return (
    <div className="scene" aria-hidden="true">
      <SceneCanvas />
    </div>
  );
}
