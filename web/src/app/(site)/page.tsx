import { HashScroll } from "@/components/hash-scroll";
import { ScrollStyle } from "@/components/scroll-style";
import { LogoReveal } from "@/components/hero/logo-reveal";
import { HouseSection } from "@/components/house/house-section";
import { About } from "@/components/sections/about";
import { BeforeAfter } from "@/components/sections/before-after";
import { Contact } from "@/components/sections/contact";
import { Faq } from "@/components/sections/faq";
import { Founder } from "@/components/sections/founder";
import { Intro } from "@/components/sections/intro";
import { Process } from "@/components/sections/process";
import { ProjectsGallery } from "@/components/sections/projects-gallery";
import { Reviews } from "@/components/sections/reviews";
import { Services } from "@/components/sections/services";

export default function Home() {
  return (
    <>
      <main id="content">
        <LogoReveal />
        <Intro />
        <Founder />
        <HouseSection />
        <Services />
        <ProjectsGallery />
        <Process />
        <BeforeAfter />
        <About />
        <Reviews />
        <Faq />
      </main>
      <Contact />
      <ScrollStyle />
      <HashScroll />
    </>
  );
}
