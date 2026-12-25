"use client";

import Image from "next/image";
import { useState } from "react";
import { Drafting } from "@/components/art";
import { services } from "@/content/projects";
import "./sections.css";

/**
 * The trades as one large index. On wide screens a single tall photograph stands beside
 * the list and changes with the row under the pointer; every name and description is
 * always readable, so the pointer only ever adds to it. On smaller screens each trade is
 * a card in a row that is swiped.
 */
/** The kitchen: the photograph the section opens on. */
const FIRST = 2;

export function Services() {
  const [active, setActive] = useState(FIRST);

  return (
    <section className="section services has-art" id="services" data-sheet data-tone="raised" aria-labelledby="services-title">
      <Drafting />
      <div className="wrap">
        <div className="section__head">
          <h2 className="section__title type-headline" id="services-title" data-ink>
            Seven trades, one team
          </h2>
          <p className="section__lead type-body-lg">
            You deal with one firm for the structure and for everything that goes inside it.
          </p>
        </div>
        <div className="services__layout">
          <ul className="services__list">
            {services.map((service, index) => (
              <li
                className="service"
                key={service.title}
                data-active={index === active || undefined}
                onPointerEnter={() => setActive(index)}
              >
                <div className="service__photo">
                  <Image src={service.photo.src} alt={service.photo.alt} fill sizes="(min-width: 768px) 42vw, 80vw" />
                </div>
                <h3 className="service__title">{service.title}</h3>
                <p className="service__text">{service.text}</p>
              </li>
            ))}
          </ul>
          {/* The same photographs as the cards above, which wide screens do not show. */}
          <div className="services__stage">
            {services.map((service, index) => (
              <div className="services__shot" key={service.title} data-active={index === active || undefined} aria-hidden={index !== active}>
                <Image src={service.photo.src} alt={service.photo.alt} fill sizes="(min-width: 1024px) 38vw, 1px" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
