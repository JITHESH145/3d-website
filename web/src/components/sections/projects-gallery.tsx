"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { projects } from "@/content/projects";
import { gsap, motion, scrubValue, useGSAP } from "@/lib/gsap";
import { stage } from "@/lib/stage";
import "./sections.css";

/**
 * Selected projects. On tablets and desktops the section pins and vertical scroll
 * carries the row of cards sideways. On phones the row is simply swiped: a native
 * scroller with snap points is lighter and feels right under a thumb.
 */
export function ProjectsGallery() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const viewport = root?.querySelector<HTMLElement>("[data-gallery-viewport]");
      const track = root?.querySelector<HTMLElement>("[data-gallery-track]");
      if (!root || !viewport || !track) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        root.classList.add("gallery--pinned");
        let holdingFloor = false;
        const holdFloor = (hold: boolean) => {
          if (hold === holdingFloor) return;
          holdingFloor = hold;
          stage.quiet += hold ? 1 : -1;
        };
        const travel = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        gsap.to(track, {
          x: () => -travel(),
          // Scroll and sideways travel must stay one to one.
          ease: motion.ease.scrub,
          scrollTrigger: {
            id: "gallery",
            trigger: root,
            start: "top top",
            end: () => `+=${travel()}`,
            pin: true,
            scrub: scrubValue(),
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onToggle: (self) => holdFloor(self.isActive),
          },
        });

        return () => {
          holdFloor(false);
          root.classList.remove("gallery--pinned");
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <section className="gallery" id="projects" data-tone="gallery" ref={rootRef} aria-labelledby="projects-title">
      <div className="wrap gallery__head">
        <p className="section__kicker">Selected work</p>
        <h2 className="section__title type-headline" id="projects-title" data-ink>
          Selected projects
        </h2>
        <p className="section__lead type-body-lg">Finished homes and fit-outs from our own sites.</p>
      </div>
      <div className="gallery__viewport" data-gallery-viewport>
        <ul className="gallery__track" data-gallery-track>
          {projects.map((project) => (
            <li className="gallery__item" key={project.slug}>
              {/* No prefetch: prefetching five project pages from here preloads their stylesheet, which browsers then report as unused. */}
              <Link className="project-card" href={`/projects/${project.slug}`} prefetch={false}>
                <Image
                  className="project-card__photo"
                  src={project.cover.src}
                  alt={project.cover.alt}
                  fill
                  sizes="(min-width: 768px) 34vw, 78vw"
                />
                <span className="project-card__caption glass glass--on-photo">
                  <span className="project-card__title type-title">{project.title}</span>
                  <span className="project-card__meta type-label">
                    {project.locality ? `${project.kind}, ${project.locality}` : project.kind}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
