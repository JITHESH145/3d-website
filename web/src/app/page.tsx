import { LogoReveal } from "@/components/hero/logo-reveal";
import { HouseSection } from "@/components/house/house-section";
import { BeforeAfter } from "@/components/sections/before-after";
import { Contact } from "@/components/sections/contact";
import { Intro } from "@/components/sections/intro";
import { Process } from "@/components/sections/process";
import { ProjectsGallery } from "@/components/sections/projects-gallery";
import { Services } from "@/components/sections/services";

export default function Home() {
  return (
    <>
      <main id="content">
        <LogoReveal />
        <Intro />
        <HouseSection />
        <Services />
        <ProjectsGallery />
        <Process />
        <BeforeAfter />
      </main>
      <Contact />
    </>
  );
}
