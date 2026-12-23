import Image from "next/image";
import "./art.css";

/**
 * The site's architectural drawings (public/art): copper linework generated from
 * simple 3D models of each subject, so every one is original. All are decorative:
 * no alt text, hidden from assistive technology, and they never take a click.
 */
const SIZES = {
  kitchen: [1100, 1019],
  "villa-dusk": [1200, 731],
  "villa-ivory": [1100, 631],
  structure: [1100, 1126],
  living: [1300, 493],
  "canopy-1": [320, 244],
  "canopy-2": [320, 244],
  contours: [640, 360],
} as const;

export type ArtName = keyof typeof SIZES;

/** `draw`: the drawing is revealed by the scroll (scroll-style.tsx), left to right. */
export function Art({ name, className, draw = true }: { name: ArtName; className?: string; draw?: boolean }) {
  const [width, height] = SIZES[name];
  return (
    <Image
      className={className ? `art ${className}` : "art"}
      src={`/art/${name}.svg`}
      width={width}
      height={height}
      alt=""
      aria-hidden="true"
      unoptimized
      data-draw={draw || undefined}
    />
  );
}

/** A hairline frame with drafting crosses in its corners, inset from a section's edge. */
export function Drafting() {
  return <span className="drafting" aria-hidden="true" />;
}
