"use client";

import Image from "next/image";
import { useRef } from "react";
import { services } from "@/content/projects";
import { gsap, motion, useGSAP } from "@/lib/gsap";
import "./sections.css";

/** How far a card leans toward the pointer, in degrees. Restrained on purpose. */
const TILT = 5;

export function Services() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const root = rootRef.current;
      if (!root || !contextSafe) return;

      const mm = gsap.matchMedia();
      // The cards' entrance is scroll-scrubbed and lives in scroll-style.tsx ([data-rise]).
      // Pointer tilt, for mice and trackpads only. A touch has no hover to lean toward.
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-service]", root);
        const onMove = contextSafe((event: PointerEvent) => {
          const card = event.currentTarget as HTMLElement;
          const box = card.getBoundingClientRect();
          const x = (event.clientX - box.left) / box.width - 0.5;
          const y = (event.clientY - box.top) / box.height - 0.5;
          gsap.to(card, {
            rotationY: x * TILT * 2,
            rotationX: -y * TILT * 2,
            transformPerspective: 900,
            duration: 0.4,
            ease: motion.ease.out,
            overwrite: "auto",
          });
          // The photograph shifts the other way a few pixels, which is what sells the depth.
          gsap.to(card.querySelector("[data-service-photo]"), {
            x: -x * 12,
            y: -y * 12,
            duration: 0.4,
            ease: motion.ease.out,
            overwrite: "auto",
          });
        });
        const onLeave = contextSafe((event: PointerEvent) => {
          const card = event.currentTarget as HTMLElement;
          gsap.to(card, { rotationX: 0, rotationY: 0, duration: 0.6, ease: motion.ease.settle, overwrite: "auto" });
          gsap.to(card.querySelector("[data-service-photo]"), { x: 0, y: 0, duration: 0.6, ease: motion.ease.out, overwrite: "auto" });
        });
        cards.forEach((card) => {
          card.addEventListener("pointermove", onMove);
          card.addEventListener("pointerleave", onLeave);
        });
        return () => {
          cards.forEach((card) => {
            card.removeEventListener("pointermove", onMove);
            card.removeEventListener("pointerleave", onLeave);
          });
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <section className="section services" id="services" data-sheet data-tone="midnight" ref={rootRef} aria-labelledby="services-title">
      <div className="wrap">
        <p className="section__kicker">What we do</p>
        <h2 className="section__title type-headline" id="services-title" data-ink>
          Seven trades, one team
        </h2>
        <p className="section__lead type-body-lg">
          You deal with one firm for the structure and for everything that goes inside it.
        </p>
        <ul className="services__grid">
          {services.map((service) => (
            <li className="services__item" key={service.title} data-lead={service.lead || undefined} data-rise>
              <article className="service glass" data-service>
                <div className="service__photo">
                  <Image
                    src={service.photo.src}
                    alt={service.photo.alt}
                    fill
                    sizes={service.lead ? "(min-width: 1024px) 46vw, 100vw" : "(min-width: 1024px) 22vw, (min-width: 640px) 46vw, 100vw"}
                    data-service-photo
                  />
                </div>
                <div className="service__body">
                  <h3 className="service__title type-title" data-service-part>
                    {service.title}
                  </h3>
                  <p className="service__text" data-service-part>
                    {service.text}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
