"use client";

import { useEffect, useRef } from "react";
import { processSteps } from "@/content/projects";
import "./sections.css";

/**
 * Process in motion: six short site loops in build order. A loop plays only while
 * it is on screen, is never fetched before it is near, and under reduced motion it
 * stays on its poster.
 */
export function Process() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const videos = Array.from(root.querySelectorAll<HTMLVideoElement>("video"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            // A browser may refuse to autoplay (data saver, low power). The poster stays, which is fine.
            video.play().catch(() => undefined);
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.35 },
    );
    videos.forEach((video) => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
    };
  }, []);

  return (
    <section className="section process" id="process" data-sheet data-tone="forest" ref={rootRef} aria-labelledby="process-title">
      <div className="wrap">
        <p className="section__kicker">On site</p>
        <h2 className="section__title type-headline" id="process-title" data-ink>
          Site progress, from foundation to finish
        </h2>
        <p className="section__lead type-body-lg">Filmed on our own sites around Thrissur district.</p>
        <ol className="process__strip">
          {processSteps.map((step, index) => (
            <li className="process__step glass" key={step.title} data-rise>
              <div className="process__media">
                <video
                  src={step.loop.src}
                  poster={step.loop.poster}
                  width={step.loop.width}
                  height={step.loop.height}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-label={step.alt}
                />
              </div>
              <div className="process__body">
                <span className="process__number type-label" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3 className="process__title type-title">{step.title}</h3>
                  <p className="process__text">{step.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
