"use client";

import { useRef } from "react";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { primaryPhone, whatsappHref } from "@/content/site";
import { gsap, motion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import "./sections/sections.css";

/**
 * Phones only: Call and WhatsApp, one thumb away, on a glass bar at the foot of the
 * screen. It stays down while the hero is on screen (the hero has the same two
 * buttons) and again once the contact section arrives.
 */
export function PhoneBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const bar = barRef.current;
      if (!bar) return;

      let shown = false;
      const show = (visible: boolean) => {
        if (visible === shown) return;
        shown = visible;
        bar.inert = !visible;
        gsap.to(bar, { yPercent: visible ? 0 : 130, duration: motion.dur.base, ease: motion.ease.out, overwrite: true });
      };
      gsap.set(bar, { yPercent: 130 });
      bar.inert = true;

      const trigger = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const hero = ScrollTrigger.getById("hero");
          const contact = document.getElementById("contact");
          const pastHero = hero ? self.scroll() > hero.end : self.scroll() > window.innerHeight * 0.6;
          const atContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.85 : false;
          show(pastHero && !atContact);
        },
      });
      return () => trigger.kill();
    },
    { scope: barRef },
  );

  return (
    <div className="phone-bar" ref={barRef}>
      <div className="phone-bar__inner glass">
        <a className="btn btn--primary" href={`tel:${primaryPhone.tel}`}>
          <PhoneIcon />
          Call {primaryPhone.label}
        </a>
        <a className="btn btn--quiet" href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="Message on WhatsApp">
          <WhatsAppIcon />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
