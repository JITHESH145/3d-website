"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Art } from "@/components/art";
import { ArrowIcon } from "@/components/icons";
import { sitePhotos } from "@/content/photos";
import { projects } from "@/content/projects";
import { gsap, motion, scrubValue, useGSAP } from "@/lib/gsap";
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
        const travel = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

        // The heading stands at the start of the row and travels with it.
        const head = root.querySelector<HTMLElement>("[data-gallery-head]");
        const slide = gsap.to([head, track], {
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
          },
        });

        // Each photograph drifts a little slower than its frame, which gives the row depth.
        gsap.utils.toArray<HTMLElement>("[data-gallery-photo]", root).forEach((photo) => {
          gsap.fromTo(
            photo,
            { xPercent: -5 },
            {
              xPercent: 5,
              ease: motion.ease.scrub,
              scrollTrigger: { trigger: photo.parentElement, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
            },
          );
        });

        return () => {
          root.classList.remove("gallery--pinned");
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <section className="gallery" id="projects" data-tone="ink" ref={rootRef} aria-labelledby="projects-title">
      <div className="wrap gallery__head" data-gallery-head>
        {/* The front elevation of the house whose plan stands behind the founder. Shown only where the row is pinned. */}
        <Art name="elevation" className="art--elevation" />
        <h2 className="section__title type-headline" id="projects-title" data-ink="early">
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
                <span className="project-card__frame" data-gallery-photo>
                  <Image
                    className="project-card__photo"
                    src={project.cover.src}
                    alt={project.cover.alt}
                    fill
                    sizes="(min-width: 768px) 46vw, 90vw"
                  />
                </span>
                <span className="project-card__caption">
                  <span>
                    <span className="project-card__title type-title">{project.title}</span>
                    <span className="project-card__meta type-label">
                      {project.locality ? `${project.kind}, ${project.locality}` : project.kind}
                    </span>
                  </span>
                  <ArrowIcon className="project-card__arrow" />
                </span>
              </Link>
            </li>
          ))}
          <li className="gallery__item gallery__item--all">
            <Link className="gallery__all" href="/photos" prefetch={false}>
              <span className="gallery__all-count">{sitePhotos.length}</span>
              <span className="type-title">See every photograph</span>
              <ArrowIcon className="project-card__arrow" />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
