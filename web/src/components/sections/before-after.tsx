"use client";

import Image from "next/image";
import { useState } from "react";
import { Art, Drafting } from "@/components/art";
import { beforeAfter } from "@/content/projects";
import "./sections.css";

/**
 * A draggable comparison. The control is a real range input laid over the picture,
 * so dragging, tapping, arrow keys and screen readers all work without extra code.
 */
export function BeforeAfter() {
  const [position, setPosition] = useState(50);

  return (
    <section className="section compare has-art" id="before-after" data-sheet data-tone="ember" aria-labelledby="compare-title">
      <Drafting />
      <div className="wrap compare__layout">
        <div className="compare__text">
          <p className="section__kicker">Before and after</p>
          <h2 className="section__title type-headline" id="compare-title" data-ink>
            {beforeAfter.title}
          </h2>
          <p className="section__lead type-body-lg">
            Two frames from our own site reel of one kitchen, taken from different spots. Drag the
            handle: on the left, the old counter and bare walls; on the right, the kitchen we fitted.
          </p>
          <Art name="kitchen" className="art--kitchen art--fade" />
        </div>
        <div
          className="compare__frame"
          style={{ aspectRatio: `${beforeAfter.width} / ${beforeAfter.height}`, "--position": `${position}%` } as React.CSSProperties}
        >
          <Image src={beforeAfter.after.src} alt={beforeAfter.after.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" />
          <div className="compare__before">
            <Image src={beforeAfter.before.src} alt={beforeAfter.before.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" />
          </div>
          <span className="compare__label compare__label--before glass glass--on-photo type-label" aria-hidden="true">
            Before
          </span>
          <span className="compare__label compare__label--after glass glass--on-photo type-label" aria-hidden="true">
            After
          </span>
          <span className="compare__handle" aria-hidden="true" />
          <input
            className="compare__range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={position}
            onChange={(event) => setPosition(Number(event.target.value))}
            aria-label="How much of the before photograph to show"
            aria-valuetext={`${position}% before, ${100 - position}% after`}
          />
        </div>
      </div>
    </section>
  );
}
