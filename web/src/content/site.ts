/**
 * Facts about the business, in one place. Every call button, WhatsApp link, email
 * link, the structured data and the location card read from here.
 *
 * The phone number, email, years and project count were given by the owner on
 * 2026-12-20. Everything marked TODO(client) still needs the owner's confirmation.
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
  // TODO(client): confirm future-nest.in is owned and is the launch domain.
  url: "https://future-nest.in",
  phones: [{ label: "+91 81292 88387", tel: "+918129288387", whatsapp: "918129288387" }] satisfies Phone[],
  email: "futurenest.in@gmail.com" as string | null,
  // TODO(client): office address (street and locality) and opening hours.
  address: null as string | null,
  /** Figures the owner stands behind (2026-12-20). */
  stats: { years: "5+", projects: "70+" },
  /**
   * The office on the map. PLACEHOLDER until the owner sends the real location: it
   * points at Thrissur town, and the page labels it as approximate. Replace `label`,
   * `query` (what Google Maps searches for, or "lat,lng") and set `placeholder: false`.
   */
  // TODO(client): office location for the map card.
  location: {
    placeholder: true,
    label: "Thrissur, Kerala",
    query: "Thrissur, Kerala, India",
  },
  towns: ["Chalakudy", "Koratty", "Muringoor", "Kaipamangalam", "Thrissur"],
} as const;

export const primaryPhone = site.phones[0];

export const whatsappHref = `https://wa.me/${primaryPhone.whatsapp}`;

export const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.location.query)}`;
export const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.location.query)}`;
