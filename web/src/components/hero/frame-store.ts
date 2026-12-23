/**
 * Loads a film's frames (the logo reveal, the zoom into the house) and hands back
 * whichever loaded frame is nearest the one asked for, so the scrub is usable long
 * before every frame has arrived.
 */

export const FRAME_COUNT = 119;

export type FrameSet = "desktop" | "mobile";

/** A film: how many frames it has and where each one lives. */
export type FrameSource = { count: number; url(index: number): string };

/** The logo reveal's frames. */
export const logoFrames = (set: FrameSet): FrameSource => ({
  count: FRAME_COUNT,
  url: (index) => `/frames/${set}/frame_${String(index + 1).padStart(4, "0")}.webp`,
});

export type FrameStore = {
  /** The loaded frame closest to `index`, preferring an earlier one so the film never jumps ahead. */
  nearest(index: number): HTMLImageElement | null;
  /**
   * Asks the browser to decode the next few frames in the direction of travel, so
   * drawing them does not stall the scroll. A browser may drop decoded pictures it
   * has not drawn for a while; this puts them back just before they are needed.
   */
  warm(index: number, direction: number): void;
  /** Stops loading. Frames already in flight are dropped when they land. */
  stop(): void;
};

type Options = {
  /** The load intro plays frames 0..introEnd, so those come first. */
  introEnd: number;
  /** On Save-Data or a slow connection, load every second frame only. */
  lite: boolean;
  onFrame(index: number): void;
  /** Called as each frame arrives or fails: how many are settled, out of how many this visit loads. */
  onProgress?(settled: number, total: number): void;
};

/**
 * Opening frames first, then the final frame, then a coarse pass over the whole
 * film that gets finer each time round: every 8th frame, every 4th, every 2nd, all.
 */
function loadOrder(count: number, introEnd: number, finestStride: number): number[] {
  const seen = new Set<number>();
  const order: number[] = [];
  const push = (index: number) => {
    if (index < 0 || index >= count || seen.has(index)) return;
    seen.add(index);
    order.push(index);
  };

  push(0);
  for (let i = 2; i <= introEnd; i += 2) push(i);
  push(count - 1);
  for (let stride = 8; stride >= finestStride; stride /= 2) {
    for (let i = 0; i < count; i += stride) push(i);
  }
  return order;
}

export function createFrameStore(source: FrameSource, { introEnd, lite, onFrame, onProgress }: Options): FrameStore {
  const { count } = source;
  const images = new Array<HTMLImageElement | null>(count).fill(null);
  const order = loadOrder(count, introEnd, lite ? 2 : 1);
  const concurrency = lite ? 3 : 6;
  let next = 0;
  let inFlight = 0;
  let settled = 0;
  let stopped = false;
  let warmedAt = -1;

  const pump = () => {
    while (!stopped && inFlight < concurrency && next < order.length) {
      const index = order[next++];
      const image = new Image();
      image.decoding = "async";
      inFlight += 1;

      let finished = false;
      const settle = (loaded: boolean) => {
        if (finished) return;
        finished = true;
        inFlight -= 1;
        if (stopped) return;
        settled += 1;
        if (loaded) {
          images[index] = image;
          onFrame(index);
        }
        onProgress?.(settled, order.length);
        // A frame that fails to load is simply skipped: its neighbours stand in for it.
        pump();
      };
      image.onload = () => {
        settle(true);
        // Downloaded is not the same as ready to draw, so start the decode now, while
        // the loading screen is still up. It is not waited for: a browser only decodes
        // while the tab is being drawn, and a tab opened in the background must still load.
        if (typeof image.decode === "function") image.decode().catch(() => undefined);
      };
      image.onerror = () => settle(false);
      image.src = source.url(index);
    }
  };
  pump();

  return {
    warm(index, direction) {
      const target = Math.min(count - 1, Math.max(0, Math.round(index)));
      if (target === warmedAt) return;
      warmedAt = target;
      const step = direction < 0 ? -1 : 1;
      for (let ahead = 1; ahead <= 4; ahead += 1) {
        const image = images[target + ahead * step];
        if (image && typeof image.decode === "function") image.decode().catch(() => undefined);
      }
    },
    nearest(index) {
      const target = Math.min(count - 1, Math.max(0, Math.round(index)));
      for (let distance = 0; distance < count; distance += 1) {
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
