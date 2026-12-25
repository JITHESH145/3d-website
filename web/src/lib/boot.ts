"use client";

/**
 * What the page waits for before it opens, and the order in which the rest arrives.
 *
 * Two kinds of work register here:
 *
 * - Critical: what the first screen needs (the background picture, the font, the opening
 *   frames of the logo film). The loading screen (components/preloader.tsx) shows their
 *   total and calls `open()` when they are done, or when its time cap runs out.
 * - Background: the heavy layers nobody sees on the first screen (the vines, the
 *   construction villa). They never hold the page shut. Each asks for its `turn()`, which
 *   comes once the page is open, the things ahead of it have arrived and the visitor is
 *   not in the middle of a scroll, so a long task such as shader compilation does not
 *   land on a moving page.
 *
 * `mark()` records a milestone ("open", "intro", "film:coarse", "film", and every finished
 * task under its own name). Each is also written to the browser's performance timeline as
 * `boot:<name>`, so a measurement can read when it happened.
 *
 * Once the page is open, later critical tasks are ignored: coming back to the home page
 * from a project page must not bring the loading screen back.
 */

type Kind = "critical" | "background";
type Task = { kind: Kind; weight: number; progress: number; done: boolean; timer: number };

export type BootTask = {
  /** 0 to 1. Never moves backwards. */
  progress(fraction: number): void;
  done(): void;
};

export type TurnOptions = {
  /** Milestones that should be reached first. */
  after?: string[];
  /** Stop waiting for those milestones after this long (ms from the page opening), so one stalled layer cannot block the next. */
  patience?: number;
  /** Where the visitor will need this layer. Once it is within a screen and a half, the turn comes at once. */
  near?: Element | null;
  /** The longest to wait for a quiet moment (ms). */
  calm?: number;
};

/** Layers that load after the page has opened, by name, so the components that register them need no flag. */
const BACKGROUND = new Set(["villa", "vines"]);

/** How long the page must have been still before a background layer starts (ms). */
const QUIET_MS = 300;

const tasks = new Map<string, Task>();
const listeners = new Set<() => void>();
const openListeners = new Set<() => void>();
const reached = new Set<string>();
const waiters = new Map<string, Array<() => void>>();
let opened = false;
let scrolledAt = 0;
let watchingScroll = false;

const idle: BootTask = { progress: () => undefined, done: () => undefined };
const emit = () => listeners.forEach((listener) => listener());

function watchScroll() {
  if (watchingScroll || typeof window === "undefined") return;
  watchingScroll = true;
  window.addEventListener(
    "scroll",
    () => {
      scrolledAt = performance.now();
    },
    { passive: true },
  );
}

function mark(name: string) {
  if (reached.has(name)) return;
  reached.add(name);
  try {
    performance.mark(`boot:${name}`);
  } catch {
    // A measurement aid only.
  }
  const waiting = waiters.get(name);
  waiters.delete(name);
  waiting?.forEach((resume) => resume());
}

function handle(name: string): BootTask {
  return {
    progress(fraction) {
      const task = tasks.get(name);
      if (opened || !task || task.done) return;
      const next = Math.min(1, Math.max(task.progress, fraction));
      if (next === task.progress) return;
      task.progress = next;
      emit();
    },
    done() {
      const task = tasks.get(name);
      if (!task || task.done) return;
      window.clearTimeout(task.timer);
      task.done = true;
      task.progress = 1;
      mark(name);
      if (!opened) emit();
    },
  };
}

export const boot = {
  /**
   * Registers a task, or returns the handle of one already registered under this name.
   *
   * A critical task holds the loading screen: `weight` is its share of the progress bar,
   * and if it has not finished after `timeout` milliseconds it is counted as done, so one
   * stalled download cannot hold the page shut. A background task ("villa", "vines", or
   * `kind` given) never holds it and has no clock: whoever waits for it sets their own
   * limit (see `turn`).
   */
  task(name: string, weight = 1, timeout = 10000, kind: Kind = BACKGROUND.has(name) ? "background" : "critical"): BootTask {
    if (typeof window === "undefined") return idle;
    if (kind === "critical" && opened) return idle;
    if (!tasks.has(name)) {
      const task: Task = { kind, weight, progress: 0, done: false, timer: 0 };
      tasks.set(name, task);
      if (kind === "critical") {
        task.timer = window.setTimeout(() => handle(name).done(), timeout);
        emit();
      }
    }
    return handle(name);
  },

  /** Whether a task of this name has registered. */
  has: (name: string) => tasks.has(name),

  /** Weighted progress of the critical tasks, 0 to 1. */
  fraction() {
    let total = 0;
    let loaded = 0;
    tasks.forEach((task) => {
      if (task.kind !== "critical") return;
      total += task.weight;
      loaded += task.weight * task.progress;
    });
    return total ? loaded / total : 1;
  },

  /** Whether every critical task is done. */
  allDone() {
    for (const task of tasks.values()) if (task.kind === "critical" && !task.done) return false;
    return true;
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  isOpen: () => opened,

  /** The page opens. Called once, by the loading screen. */
  open() {
    if (opened) return;
    opened = true;
    tasks.forEach((task) => window.clearTimeout(task.timer));
    watchScroll();
    mark("open");
    openListeners.forEach((listener) => {
      try {
        listener();
      } catch (error) {
        // One layer failing to start must not stop the others, or the page from opening.
        console.error("A layer failed to start when the page opened:", error);
      }
    });
    openListeners.clear();
    listeners.clear();
  },

  /** Runs `listener` when the page opens, or at once if it already has. Returns an unsubscribe. */
  whenOpen(listener: () => void) {
    if (opened) {
      listener();
      return () => undefined;
    }
    openListeners.add(listener);
    return () => {
      openListeners.delete(listener);
    };
  },

  /** Records that a milestone has been reached. A finished task is marked under its own name. */
  mark,

  /** Whether a milestone has been reached. */
  reached: (name: string) => reached.has(name),

  /** Forgets milestones, for a component that starts again (the film, on coming back to the home page). */
  reset(...names: string[]) {
    names.forEach((name) => reached.delete(name));
  },

  /** Resolves when every named milestone has been reached, or after `timeout` milliseconds, whichever is first. */
  after(names: string[], timeout = 20000): Promise<void> {
    const pending = names.filter((name) => !reached.has(name));
    if (!pending.length || typeof window === "undefined") return Promise.resolve();
    return new Promise((resolve) => {
      let left = pending.length;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(finish, timeout);
      pending.forEach((name) => {
        const waiting = waiters.get(name) ?? [];
        waiting.push(() => {
          left -= 1;
          if (left === 0) finish();
        });
        waiters.set(name, waiting);
      });
    });
  },

  /**
   * Resolves at a quiet moment: the page has not scrolled for a third of a second and the
   * browser has time to spare. Never waits longer than `maxWait` milliseconds, and does
   * not wait at all in a tab that is not being shown.
   */
  calm(maxWait = 2500): Promise<void> {
    if (typeof window === "undefined") return Promise.resolve();
    watchScroll();
    const deadline = performance.now() + maxWait;
    return new Promise((resolve) => {
      const whenIdle = () => {
        const request = (window as Window & { requestIdleCallback?: (run: () => void, options?: { timeout: number }) => number })
          .requestIdleCallback;
        if (request) request.call(window, () => resolve(), { timeout: 400 });
        else window.setTimeout(resolve, 0);
      };
      const check = () => {
        const now = performance.now();
        const still = now - scrolledAt;
        if (document.hidden || still >= QUIET_MS) return whenIdle();
        if (now >= deadline) return resolve();
        window.setTimeout(check, Math.min(QUIET_MS - still + 16, deadline - now));
      };
      check();
    });
  },

  /**
   * A background layer's turn to load. Resolves once the page is open, the milestones in
   * `after` have been reached (or `patience` has run out) and the page is calm; or at
   * once, when the visitor comes within a screen and a half of `near`.
   */
  turn({ after = [], patience = 20000, near = null, calm = 2500 }: TurnOptions = {}): Promise<void> {
    if (typeof window === "undefined") return new Promise(() => undefined);
    return new Promise((resolve) => {
      let granted = false;
      let observer: IntersectionObserver | null = null;
      const grant = () => {
        if (granted) return;
        granted = true;
        observer?.disconnect();
        resolve();
      };
      boot.whenOpen(() => {
        if (near && "IntersectionObserver" in window) {
          observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && grant(), {
            rootMargin: "150% 0px",
          });
          observer.observe(near);
        }
        boot
          .after(after, patience)
          .then(() => boot.calm(calm))
          .then(grant);
      });
    });
  },
};
