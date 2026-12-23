export type SylvaContext = {
  canvas: HTMLCanvasElement;
  /** The box the scene fills (the reference page's #hero). */
  hero: HTMLElement;
  /** The 1600 x 880 layout stage the roots are pinned to (the reference page's #stage). */
  stage: HTMLElement;
  /** While true, nothing is simulated or drawn. */
  paused: () => boolean;
  /** Called once the scene is built and has drawn its first frames. */
  onReady?: () => void;
  /** Upper limit on the drawing resolution (device pixels per CSS pixel). Default: 2, or 1.6 on small screens. */
  maxPixelRatio?: number;
  /** Multiplier on the number of moss blades. Default 1. */
  density?: number;
  /** Leave out the far ridge, the hazy second root low on the left. */
  hideFar?: boolean;
};

export function mountSylva(THREE: typeof import("three"), ctx: SylvaContext): () => void;
