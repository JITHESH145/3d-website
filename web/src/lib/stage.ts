"use client";

import { useSyncExternalStore } from "react";

/**
 * What the DOM side and the WebGL side share.
 *
 * `stage` is plain mutable data, written by event handlers and GSAP and read once a
 * frame by the scene. Nothing in it causes a React render. The few things React
 * does need to react to live in the flag store at the bottom.
 */
export const stage = {
  /** Last pointer position in viewport pixels. `movedAt` is a performance.now() stamp. */
  pointer: { x: 0, y: 0, active: false, touch: false, movedAt: 0, onContent: false },
  /** How many sections are currently playing their main animation. The bird steps aside while this is above zero. */
  quiet: 0,
  bird: {
    /** The bird stays out of sight until something releases it (the hero, once its lockup has docked). */
    released: false,
    /** Where it first appears, in viewport pixels. */
    spawn: null as { x: number; y: number } | null,
  },
};

/* ---------- Flags React components subscribe to ---------- */

type Flags = {
  /** The WebGL canvas is mounted and drawing. */
  sceneLive: boolean;
  /** The device could not hold a steady frame rate; 3D is switched off for the visit. */
  lowPower: boolean;
};

let flags: Flags = { sceneLive: false, lowPower: false };
const listeners = new Set<() => void>();

export function setFlag<K extends keyof Flags>(key: K, value: Flags[K]) {
  if (flags[key] === value) return;
  flags = { ...flags, [key]: value };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFlag<K extends keyof Flags>(key: K): Flags[K] {
  return useSyncExternalStore(
    subscribe,
    () => flags[key],
    () => false as Flags[K],
  );
}
