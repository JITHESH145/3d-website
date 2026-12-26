/**
 * Facts about the business, in one place. Every call button, WhatsApp link, email
 * link, the structured data and the location card read from here.
 *
 * The email, years and project count were given by the owner on 2026-12-20; the phone
 * number was changed on 2026-12-26. Everything marked TODO(client) still needs the owner's confirmation.
 */

export type Phone = {
  /** As a person would read it out. */
  label: string;
  /** E.164, for tel: links. */
  tel: string;
  /** Digits only, for wa.me links. Null when the number is not on WhatsApp. */
  whatsapp: string | null;
};

export const site = {
  name: "Future Nest Builders & Interiors",
  shortName: "Future Nest",
  /**
   * Where the site really lives. Share pictures, the sitemap and the address search
   * engines are told to index are all built from this, so it must be an address that
   * works. The planned domain, future-nest.in, was not registered when checked on
   * 2026-12-26, so this is the Cloudflare address for now.
   * TODO(client): once the domain is bought and connected, set NEXT_PUBLIC_SITE_URL in
   * Cloudflare's build variables (or change the address below) and deploy again.
   */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://3d-website.jitheshps559.workers.dev").replace(/\/+$/, ""),
  phones: [{ label: "+91 91886 35580", tel: "+919188635580", whatsapp: "919188635580" }] satisfies Phone[],
  email: "futurenest.in@gmail.com" as string | null,
  // TODO(client): opening hours.
  hours: null as string | null,
  /** Figures the owner stands behind (2026-12-20). */
  stats: { years: "5+", projects: "70+" },
  /**
   * The founder. The photo was chosen by the owner's side on 2026-12-25. The
   * message stays null, and off the page, until it is supplied.
   */
  founder: {
    name: "Aghil Babu" as string | null,
    // TODO(client): two or three sentences in the founder's own words.
    message: null as string | null,
    photo: { src: "/founder/portrait.jpg", alt: "Aghil Babu, founder of Future Nest, seated at a table and looking down at a phone" },
  },
  /** The office (map link supplied 2026-12-25). The bakery is the landmark, not the office itself. */
  location: {
    label: "Koratty, Thrissur",
    landmark: "Near Navya Bakers",
    road: "Kochi–Salem Highway",
    postalCode: "680309",
    /** The exact link the owner sent. */
    mapsUrl: "https://maps.app.goo.gl/93HWEbA85zyMUt4LA",
    /** What Google Maps routes to for directions. */
    query: "Navya Bake Shop, Kochi - Salem Hwy, Koratty, Thrissur, Kerala 680309",
  },
  towns: ["Chalakudy", "Koratty", "Muringoor", "Kaipamangalam", "Thrissur"],
} as const;

export const primaryPhone = site.phones[0];

export const whatsappHref = `https://wa.me/${primaryPhone.whatsapp}`;

/** The office on one line: landmark first, since that is how people find it. */
export const officeAddress = `${site.location.landmark}, ${site.location.road}, ${site.location.label} ${site.location.postalCode}`;

export const mapsHref = site.location.mapsUrl;
export const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.location.query)}`;
