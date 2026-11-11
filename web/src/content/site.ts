/**
 * Facts about the business, in one place.
 *
 * The phone numbers and the domain were read off the firm's own photographs and
 * reels. Everything marked TODO(client) still needs the owner's confirmation.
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
  phones: [
    // TODO(client): confirm this number, and that it is the one on WhatsApp.
    { label: "91886 35580", tel: "+919188635580", whatsapp: "919188635580" },
    // TODO(client): confirm this number.
    { label: "99466 39475", tel: "+919946639475", whatsapp: null },
  ] satisfies Phone[],
  // TODO(client): email address.
  email: null as string | null,
  // TODO(client): office address (street and locality) and opening hours.
  address: null as string | null,
  towns: ["Chalakudy", "Koratty", "Muringoor", "Kaipamangalam", "Thrissur"],
} as const;

export const primaryPhone = site.phones[0];

export const whatsappHref = `https://wa.me/${primaryPhone.whatsapp}`;
