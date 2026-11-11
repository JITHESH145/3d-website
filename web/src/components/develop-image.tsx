"use client";

import Image from "next/image";
import { useRef } from "react";
import type { Photo } from "@/content/projects";
import { gsap, motion, useGSAP } from "@/lib/gsap";

/**
 * A photograph that develops once as it arrives, like a print in the tray: a faint
 * grey image first, its darks before its lights, then its colour, settling from a
 * slight zoom. Used once per page, for the project's cover.
 */
export function DevelopImage({ photo, sizes }: { photo: Photo; sizes: string }) {
  const frameRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "img",
          { opacity: 0.15, scale: 1.06, filter: "grayscale(1) contrast(0.5) brightness(1.5)" },
          {
            opacity: 1,
            scale: 1,
            filter: "grayscale(0) contrast(1) brightness(1)",
            duration: motion.dur.film,
            ease: motion.ease.inOut,
            clearProps: "filter",
          },
        );
      });
    },
    { scope: frameRef },
  );

  return (
    <div className="develop" ref={frameRef}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} preload />
    </div>
  );
}
