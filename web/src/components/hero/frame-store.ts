/**
 * Loads the logo-reveal frames and hands back whichever loaded frame is nearest the
 * one asked for, so the scrub is usable long before all 119 have arrived.
 */

export const FRAME_COUNT = 119;

export type FrameSet = "desktop" | "mobile";

export type FrameStore = {
  /** The loaded frame closest to `index`, preferring an earlier one so the film never jumps ahead. */
  nearest(index: number): HTMLImageElement | null;
  /** Stops loading. Frames already in flight are dropped when they land. */
  stop(): void;
};

type Options = {
  /** The load intro plays frames 0..introEnd, so those come first. */
  introEnd: number;
  /** On Save-Data or a slow connection, load every second frame only. */
  lite: boolean;
  onFrame(index: number): void;
};

const frameUrl = (set: FrameSet, index: number) =>
  `/frames/${set}/frame_${String(index + 1).padStart(4, "0")}.webp`;

/**
 * Opening frames first, then the final frame, then a coarse pass over the whole
 * film that gets finer each time round: every 8th frame, every 4th, every 2nd, all.
 */
function loadOrder(introEnd: number, finestStride: number): number[] {
  const seen = new Set<number>();
  const order: number[] = [];
  const push = (index: number) => {
    if (index < 0 || index >= FRAME_COUNT || seen.has(index)) return;
    seen.add(index);
    order.push(index);
  };

  push(0);
  for (let i = 2; i <= introEnd; i += 2) push(i);
  push(FRAME_COUNT - 1);
  for (let stride = 8; stride >= finestStride; stride /= 2) {
    for (let i = 0; i < FRAME_COUNT; i += stride) push(i);
  }
  return order;
}

export function createFrameStore(set: FrameSet, { introEnd, lite, onFrame }: Options): FrameStore {
  const images = new Array<HTMLImageElement | null>(FRAME_COUNT).fill(null);
  const order = loadOrder(introEnd, lite ? 2 : 1);
  const concurrency = lite ? 3 : 6;
  let next = 0;
  let inFlight = 0;
  let stopped = false;

  const pump = () => {
    while (!stopped && inFlight < concurrency && next < order.length) {
      const index = order[next++];
      const image = new Image();
      image.decoding = "async";
      inFlight += 1;

      const settle = (loaded: boolean) => {
        inFlight -= 1;
        if (stopped) return;
        if (loaded) {
          images[index] = image;
          onFrame(index);
        }
        // A frame that fails to load is simply skipped: its neighbours stand in for it.
        pump();
      };
      image.onload = () => settle(true);
      image.onerror = () => settle(false);
      image.src = frameUrl(set, index);
    }
  };
  pump();

  return {
    nearest(index) {
      const target = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(index)));
      for (let distance = 0; distance < FRAME_COUNT; distance += 1) {
        const before = images[target - distance];
        if (before) return before;
        const after = images[target + distance];
        if (after) return after;
      }
      return null;
    },
    stop() {
      stopped = true;
    },
  };
}
