/**
 * Loads the logo film's frames and hands back whichever loaded frame is nearest the one
 * asked for, so the scrub is usable long before every frame has arrived.
 *
 * Loading comes in two parts. The opening frames (the one-second intro that plays by
 * itself) load at once and at high priority: the page does not open without them. The
 * rest waits for `release()`, called when the page opens, and then streams in behind the
 * visitor: a coarse pass over the whole film first, then finer ones, each starting from
 * the frame on screen and working ahead in the direction of travel.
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

/** The frames the intro plays: every second one up to `introEnd`. */
export function openingFrames(count: number, introEnd: number): number[] {
  const frames: number[] = [];
  for (let index = 0; index <= introEnd && index < count; index += 2) frames.push(index);
  return frames;
}

export type FrameStore = {
  /** The loaded frame closest to `index`, preferring an earlier one so the film never jumps ahead. */
  nearest(index: number): HTMLImageElement | null;
  /**
   * Tells the store where the film is and how fast it is moving (`delta`: frames since the
   * last call, signed). It asks the browser to decode the frames just ahead, so drawing
   * them does not stall the scroll, and it loads the frames ahead before the ones behind.
   */
  warm(index: number, delta: number): void;
  /** Lets the frames after the opening load. */
  release(): void;
  /** Loads fewer frames at a time, to leave most of the line to something needed sooner, or goes back to full speed. */
  giveWay(yielding: boolean): void;
  /** Stops loading. Frames already in flight are dropped when they land. */
  stop(): void;
};

type Options = {
  /** The load intro plays frames 0..introEnd, so those come first. */
  introEnd: number;
  /** On Save-Data or a slow connection, load every second frame only. */
  lite: boolean;
  onFrame(index: number): void;
  /** Called as each opening frame arrives or fails: how many are settled, out of how many. */
  onOpening?(settled: number, total: number): void;
  /** Every eighth frame and the last one are in: the film can be scrubbed from end to end. */
  onCoarse?(): void;
  /** Every frame this visit loads has arrived or failed. */
  onComplete?(): void;
};

const WAITING = 0;
const IN_FLIGHT = 1;
const SETTLED = 2;
/** The coarsest pass over the film: every eighth frame. */
const COARSE = 8;

export function createFrameStore(
  source: FrameSource,
  { introEnd, lite, onFrame, onOpening, onCoarse, onComplete }: Options,
): FrameStore {
  const { count } = source;
  const last = count - 1;
  const images = new Array<HTMLImageElement | null>(count).fill(null);
  const state = new Uint8Array(count);
  const opening = openingFrames(count, introEnd);
  const isOpening = (index: number) => index <= introEnd && index % 2 === 0;
  /** Each pass loads every nth frame that is still missing. */
  const strides = lite ? [COARSE, 4, 2] : [COARSE, 4, 2, 1];
  const finest = strides[strides.length - 1];
  let total = 0;
  for (let index = 0; index < count; index += 1) {
    if (index % finest === 0 || index === last || isOpening(index)) total += 1;
  }
  const concurrency = lite ? 3 : 6;

  let nextOpening = 0;
  let openingSettled = 0;
  let released = false;
  let yielding = false;
  let stopped = false;
  let inFlight = 0;
  let settled = 0;
  let pass = 0;
  let coarse = false;
  let complete = false;
  /** The frame on screen, and which way the film is moving. */
  let focus = 0;
  let heading = 1;
  let warmedAt = -1;

  const decode = (image: HTMLImageElement | null) => {
    if (image && typeof image.decode === "function") image.decode().catch(() => undefined);
  };

  const coarseIn = () => {
    if (state[last] !== SETTLED) return false;
    for (let index = 0; index < count; index += COARSE) if (state[index] !== SETTLED) return false;
    return true;
  };

  /** The next frame to ask for, or -1 when there is nothing to ask for yet. */
  const pick = () => {
    if (nextOpening < opening.length) return opening[nextOpening++];
    if (!released) return -1;
    // Where the film comes to rest.
    if (state[last] === WAITING) return last;
    for (; pass < strides.length; pass += 1) {
      const stride = strides[pass];
      let best = -1;
      let bestCost = Infinity;
      for (let index = 0; index < count; index += stride) {
        if (state[index] !== WAITING) continue;
        // Frames ahead of the scroll, nearest first; then the ones behind it.
        const ahead = (index - focus) * heading;
        const cost = ahead >= 0 ? ahead : count - ahead;
        if (cost < bestCost) {
          bestCost = cost;
          best = index;
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  };

  const load = (index: number) => {
    const image = new Image();
    image.decoding = "async";
    // The opening frames are part of the first screen; the rest must not crowd it out.
    image.fetchPriority = isOpening(index) ? "high" : "low";
    state[index] = IN_FLIGHT;
    inFlight += 1;

    let finished = false;
    const settle = (loaded: boolean) => {
      if (finished) return;
      finished = true;
      state[index] = SETTLED;
      inFlight -= 1;
      if (stopped) return;
      settled += 1;
      if (loaded) {
        images[index] = image;
        // Downloaded is not the same as ready to draw. The frames about to be shown are
        // decoded now; the rest are decoded as the scroll approaches them (`warm`), because
        // a browser keeps only so many decoded pictures. Never waited for: a browser only
        // decodes while the tab is being drawn, and a tab opened in the background must still load.
        if (isOpening(index) || Math.abs(index - focus) <= COARSE) decode(image);
        onFrame(index);
      }
      // A frame that fails to load is simply skipped: its neighbours stand in for it.
      if (isOpening(index)) {
        openingSettled += 1;
        onOpening?.(openingSettled, opening.length);
      }
      if (!coarse && coarseIn()) {
        coarse = true;
        onCoarse?.();
      }
      if (!complete && settled >= total) {
        complete = true;
        onComplete?.();
      }
      pump();
    };
    image.onload = () => settle(true);
    image.onerror = () => settle(false);
    image.src = source.url(index);
  };

  const pump = () => {
    // The opening frames always go at full speed.
    const limit = yielding && nextOpening >= opening.length ? Math.max(1, Math.floor(concurrency / 3)) : concurrency;
    while (!stopped && inFlight < limit) {
      const index = pick();
      if (index < 0) return;
      load(index);
    }
  };
  pump();

  return {
    warm(index, delta) {
      const target = Math.min(last, Math.max(0, Math.round(index)));
      focus = target;
      if (delta !== 0) heading = delta < 0 ? -1 : 1;
      if (target === warmedAt) return;
      warmedAt = target;
      // Further ahead the faster the film is moving.
      const reach = Math.min(10, Math.max(4, Math.ceil(Math.abs(delta) * 2) + 2));
      for (let ahead = 1; ahead <= reach; ahead += 1) decode(images[target + ahead * heading] ?? null);
    },
    nearest(index) {
      const target = Math.min(last, Math.max(0, Math.round(index)));
      for (let distance = 0; distance < count; distance += 1) {
        const before = images[target - distance];
        if (before) return before;
        const after = images[target + distance];
        if (after) return after;
      }
      return null;
    },
    release() {
      if (released) return;
      released = true;
      pump();
    },
    giveWay(value) {
      yielding = value;
      if (!yielding) pump();
    },
    stop() {
      stopped = true;
    },
  };
}
