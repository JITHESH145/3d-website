"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PhoneIcon } from "@/components/icons";
import { primaryPhone, site } from "@/content/site";
import { gsap, motion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import "./site-nav.css";

const LINKS = [
  { href: "/#founder", label: "About" },
  { href: "/#services", label: "Services" },
  { href: "/#projects", label: "Projects" },
  { href: "/photos", label: "Photos" },
  { href: "/#contact", label: "Contact" },
];

/**
 * The glass bar. Its call button is on screen from first paint, so the action
 * exists before any animation has run. On the home page the bar and its logo
 * appear when the hero's lockup docks (hero/logo-reveal.tsx finds the slots by
 * their data attributes).
 */
export function SiteNav() {
  const headerRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      let hidden = false;
      const show = (visible: boolean) => {
        if (hidden === !visible) return;
        hidden = !visible;
        gsap.to(header, {
          y: visible ? 0 : -(header.offsetHeight + header.offsetTop + 8),
          duration: motion.dur.base,
          ease: motion.ease.out,
          overwrite: true,
        });
      };

      // Tuck away while reading down the page, come back on the way up. It always
      // stays put through the hero, where the lockup needs somewhere to land.
      const trigger = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const hero = ScrollTrigger.getById("hero");
          const pastHero = hero ? self.scroll() > hero.end + 8 : self.scroll() > 120;
          const menuIsOpen = header.dataset.menu === "open";
          show(menuIsOpen || !(pastHero && self.direction === 1));
        },
      });

      // Keyboard users must never tab into a bar that is off screen.
      const onFocus = () => show(true);
      header.addEventListener("focusin", onFocus);

      return () => {
        header.removeEventListener("focusin", onFocus);
        trigger.kill();
      };
    },
    { scope: headerRef },
  );

  // Escape closes the menu, and the page behind it does not scroll while it is open.
  // The page is also made inert: the sheet covers it, so a screen reader or the Tab key
  // must not wander into what cannot be seen (found in iOS Safari's accessibility tree).
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const page = document.getElementById("smooth-wrapper");
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    page?.setAttribute("inert", "");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      page?.removeAttribute("inert");
    };
  }, [menuOpen]);

  return (
    <>
    <header className="site-nav" ref={headerRef} data-menu={menuOpen ? "open" : "closed"}>
      <div className="wrap wrap--wide">
        <div className="site-nav__bar">
          <div className="site-nav__glass glass" aria-hidden="true" data-nav-glass />
          <Link className="site-nav__logo" href="/" aria-label={`${site.name}, home`} data-nav-await>
            {/* On the first screen of every page, so neither waits to be scrolled to. */}
            <Image className="site-nav__mark" src="/brand/mark.png" alt="" width={72} height={72} loading="eager" data-nav-mark />
            <Image className="site-nav__wordmark" src="/brand/wordmark.png" alt="" width={240} height={44} loading="eager" />
          </Link>

          <nav className="site-nav__links" aria-label="Sections" data-nav-await>
            {LINKS.map((link) => (
              <Link className="site-nav__link type-label" key={link.href} href={link.href} prefetch={false}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="site-nav__actions">
            <button
              className="site-nav__menu-button type-label"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen((open) => !open)}
              data-nav-await
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
            <a
              className="btn btn--primary btn--compact site-nav__call"
              href={`tel:${primaryPhone.tel}`}
              aria-label={`Call ${primaryPhone.label}`}
            >
              <PhoneIcon />
              <span>
                Call<span className="site-nav__number"> {primaryPhone.label}</span>
              </span>
            </a>
          </div>
        </div>
      </div>

    </header>
      {/* A solid sheet, not glass: the bar above it is already glass. */}
    <nav className="site-menu" id="site-menu" aria-label="Sections" hidden={!menuOpen}>
      <div className="wrap wrap--wide site-menu__inner">
        {LINKS.map((link) => (
          <Link className="site-menu__link type-headline" key={link.href} href={link.href} prefetch={false} onClick={() => setMenuOpen(false)}>
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
    </>
  );
}
