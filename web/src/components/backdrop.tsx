import "./backdrop.css";

/**
 * The still picture behind every public page: a stone house in the jungle at dusk.
 * Upright screens get their own crop, framed on the house, so a phone neither loses
 * the house off one side nor downloads a wide picture it cannot show. Plain HTML, no
 * script; the loading screen waits for it (preloader.tsx).
 */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <picture>
        <source
          media="(max-aspect-ratio: 1/1)"
          type="image/avif"
          srcSet="/backdrop/tall-810.avif 810w, /backdrop/tall-1200.avif 1200w"
          sizes="max(100vw, 75vh)"
        />
        <source media="(max-aspect-ratio: 1/1)" srcSet="/backdrop/tall-1200.jpg" />
        <source
          type="image/avif"
          srcSet="/backdrop/wide-1280.avif 1280w, /backdrop/wide-1920.avif 1920w, /backdrop/wide-2560.avif 2560w"
          sizes="max(100vw, 177.7vh)"
        />
        <img className="backdrop__img" src="/backdrop/wide-1920.jpg" alt="" width={1920} height={1080} fetchPriority="high" decoding="async" />
      </picture>
    </div>
  );
}
