"use client";

/**
 * What the loading screen waits for.
 *
 * Anything heavy that must be in place before the page opens (the logo film's frames,
 * the construction villa, the background picture) registers a task here and reports
 * its progress. The loading screen (components/preloader.tsx) shows the total and
 * calls `open()` when every task is done, or when its time cap runs out.
 *
 * Once the page is open, later tasks are ignored: coming back to the home page from a
 * project page must not bring the loading screen back.
 */

type Task = { weight: number; progress: number; done: boolean; timer: number };

export type BootTask = {
  /** 0 to 1. Never moves backwards. */
  progress(fraction: number): void;
  done(): void;
};

const tasks = new Map<string, Task>();
const listeners = new Set<() => void>();
const openListeners = new Set<() => void>();
let opened = false;

const idle: BootTask = { progress: () => undefined, done: () => undefined };
const emit = () => listeners.forEach((listener) => listener());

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
      if (!opened) emit();
    },
  };
}

export const boot = {
  /**
   * Registers a task, or returns the handle of one already registered under this name.
   * `weight` is its share of the progress bar. A task that has not finished after
   * `timeout` milliseconds is counted as done, so one stalled layer cannot hold the
   * page shut.
   */
  task(name: string, weight = 1, timeout = 10000): BootTask {
    if (opened || typeof window === "undefined") return idle;
    if (!tasks.has(name)) {
      const task: Task = { weight, progress: 0, done: false, timer: 0 };
      tasks.set(name, task);
      task.timer = window.setTimeout(() => handle(name).done(), timeout);
      emit();
    }
    return handle(name);
  },

  /** Weighted progress of every registered task, 0 to 1. */
  fraction() {
    let total = 0;
    let loaded = 0;
    tasks.forEach((task) => {
      total += task.weight;
      loaded += task.weight * task.progress;
    });
    return total ? loaded / total : 1;
  },

  allDone() {
    for (const task of tasks.values()) if (!task.done) return false;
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
    openListeners.forEach((listener) => listener());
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
};
