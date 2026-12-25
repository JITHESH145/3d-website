"use client";

import { useEffect, useRef, useState } from "react";
import { Drafting } from "@/components/art";
import { processSteps } from "@/content/projects";
import "./sections.css";

/**
 * Process in motion: six site films in build order. On wide screens they stand side by
 * side and the chosen one opens to full width and plays; on phones they are a row to
 * swipe, each playing while it is in view. A film is never fetched before it is needed,
 * and under reduced motion it stays on its poster.
 */
export function Process() {
  const rootRef = useRef<HTMLElement>(null);
  const activeRef = useRef(0);
  const syncRef = useRef<() => void>(undefined);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const videos = Array.from(root.querySelectorAll<HTMLVideoElement>("video"));
    // The six posters are fetched when the section is a screen away, not with the first screen.
    const posters = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        videos.forEach((video) => {
          if (video.dataset.poster) video.poster = video.dataset.poster;
        });
        posters.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    posters.observe(root);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => posters.disconnect();

    const wide = window.matchMedia("(min-width: 1024px)");
    const visible = new Set<Element>();
    const sync = () => {
      videos.forEach((video, index) => {
        if (visible.has(video) && (!wide.matches || index === activeRef.current)) {
          // A browser may refuse to autoplay (data saver, low power). The poster stays, which is fine.
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      });
    };
    syncRef.current = sync;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
        sync();
      },
      { threshold: 0.35 },
    );
    videos.forEach((video) => observer.observe(video));
    wide.addEventListener("change", sync);
    return () => {
      posters.disconnect();
      observer.disconnect();
      wide.removeEventListener("change", sync);
      videos.forEach((video) => video.pause());
    };
  }, []);

  useEffect(() => {
    activeRef.current = active;
    syncRef.current?.();
  }, [active]);

  return (
    <section className="section process has-art" id="process" data-sheet data-tone="raised" ref={rootRef} aria-labelledby="process-title">
      <Drafting />
      <div className="wrap">
        <div className="section__head">
          <h2 className="section__title type-headline" id="process-title" data-ink>
            From foundation to finish
          </h2>
          <p className="section__lead type-body-lg">Filmed on our own sites around Thrissur district.</p>
        </div>
        <ol className="process__strip">
          {processSteps.map((step, index) => (
            <li
              className="process__step"
              key={step.title}
              data-active={index === active || undefined}
              onPointerEnter={(event) => event.pointerType === "mouse" && setActive(index)}
            >
              <video
                className="process__film"
                src={step.loop.src}
                data-poster={step.loop.poster}
                width={step.loop.width}
                height={step.loop.height}
                muted
                loop
                playsInline
                preload="none"
                aria-label={step.alt}
              />
              <div className="process__body">
                <span className="process__number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className="process__title type-title">{step.title}</h3>
                <p className="process__text">{step.text}</p>
              </div>
              <button
                className="process__open"
                type="button"
                aria-label={`Show ${step.title}`}
                aria-pressed={index === active}
                onClick={() => setActive(index)}
                onFocus={() => setActive(index)}
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
