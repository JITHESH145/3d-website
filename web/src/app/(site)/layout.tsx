import { Backdrop } from "@/components/backdrop";
import { CursorReveal } from "@/components/cursor-reveal";
import { LiquidGlass } from "@/components/liquid-glass";
import { Preloader } from "@/components/preloader";
import { SiteNav } from "@/components/site-nav";
import { SmoothScroll } from "@/components/smooth-scroll";
import { Vines } from "@/components/vines";

/** The public site: the background, the bar and smooth scrolling. The admin area sits outside this and loads none of it. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Preloader />
      <Backdrop />
      <Vines />
      <SiteNav />
      <LiquidGlass />
      <CursorReveal />
      {/* Everything that scrolls. Fixed things (background, vines, nav) stay outside it. */}
      <div id="smooth-wrapper">
        <div id="smooth-content">{children}</div>
      </div>
    </>
  );
}
