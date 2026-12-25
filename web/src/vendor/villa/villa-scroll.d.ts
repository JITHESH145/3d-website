export type VillaStage = { id: number; name: string; start: number; end: number };

export type VillaOptions = {
  assetBase?: string;
  dracoPath?: string;
  version?: string;
  track?: HTMLElement | null;
  damping?: number;
  hold?: number;
  maxPixelRatio?: number;
  crop?: boolean;
  maxPixels?: number;
  onProgress?: ((progress: number, stage: VillaStage) => void) | null;
  onLoadProgress?: ((fraction: number) => void) | null;
};

export type Villa = {
  renderer: import("three").WebGLRenderer;
  timeline: { fps: number; frames: number; stages: VillaStage[] };
  getProgress(): number;
  setProgress(progress: number, immediate?: boolean): void;
  refresh(): void;
  /** Future Nest: false stops the draw loop (the section is off screen), true starts it again. */
  setActive(on: boolean): void;
  render(): void;
  dispose(): void;
};

export const VILLA_ASPECT: number;
export function createVillaScroll(container: HTMLElement, options?: VillaOptions): Promise<Villa>;
