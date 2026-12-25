import { PhoneBar } from "@/components/phone-bar";
import { Preloader } from "@/components/preloader";
import { SceneRoot } from "@/components/scene/scene-root";
import { SylvaBackground } from "@/components/scene/sylva-background";
import { SiteNav } from "@/components/site-nav";
import { SmoothScroll } from "@/components/smooth-scroll";

/** The public site: the 3D layers, the bar and smooth scrolling. The admin area sits outside this and loads none of it. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Preloader />
      <SylvaBackground />
      <SceneRoot />
      <SiteNav />
      {/* Everything that scrolls. Fixed things (canvas, nav, phone bar) stay outside it. */}
      <div id="smooth-wrapper">
        <div id="smooth-content">{children}</div>
      </div>
      <PhoneBar />
    </>
  );
}
