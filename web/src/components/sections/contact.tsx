"use client";

import { useState } from "react";
import { Art, Drafting } from "@/components/art";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { primaryPhone, site, whatsappHref } from "@/content/site";
import "./sections.css";

const PLANS = ["A new house", "Interiors", "A modular kitchen", "A renovation", "A commercial fit-out"];

type Errors = { name?: string; phone?: string };

/**
 * Contact, in a footer that fills one screen.
 *
 * The form writes the enquiry as a WhatsApp message to the firm's number and opens
 * it for the visitor to send; the email address is offered beside it. Swap `send`
 * for a real endpoint if the firm later wants enquiries in an inbox.
 */
export function Contact() {
  const [errors, setErrors] = useState<Errors>({});
  const [opened, setOpened] = useState(false);

  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const plan = String(data.get("plan") ?? "");
    const message = String(data.get("message") ?? "").trim();

    const next: Errors = {};
    if (!name) next.name = "Write your name so we know who to ask for.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Write a phone number with at least 10 digits.";
    setErrors(next);
    if (next.name || next.phone) {
      setOpened(false);
      return;
    }

    const lines = [`Hello Future Nest, I am ${name}.`, `I am planning: ${plan}.`, message, `My number: ${phone}`];
    const text = encodeURIComponent(lines.filter(Boolean).join("\n"));
    window.open(`${whatsappHref}?text=${text}`, "_blank", "noopener,noreferrer");
    setOpened(true);
  };

  return (
    <footer className="contact has-art" id="contact" data-sheet data-tone="dusk" aria-labelledby="contact-title">
      <Drafting />
      <div className="wrap contact__layout">
        <div className="contact__text">
          <p className="section__kicker">Contact</p>
          <h2 className="section__title type-headline" id="contact-title" data-ink>
            Call or message Future Nest
          </h2>
          <p className="section__lead type-body-lg">
            Tell us what you are planning and where. We build around {site.towns.slice(0, -1).join(", ")} and{" "}
            {site.towns.at(-1)}.
          </p>
          <ul className="contact__ways">
            {site.phones.map((phone, index) => (
              <li key={phone.tel}>
                <a className={index === 0 ? "btn btn--primary" : "btn btn--quiet"} href={`tel:${phone.tel}`}>
                  <PhoneIcon />
                  Call {phone.label}
                </a>
              </li>
            ))}
            <li>
              <a className="btn btn--quiet" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                Message on WhatsApp
              </a>
            </li>
            {site.email ? (
              <li>
                <a className="btn btn--quiet" href={`mailto:${site.email}`}>
                  Email {site.email}
                </a>
              </li>
            ) : null}
          </ul>
          {site.address ? <p className="contact__address">{site.address}</p> : null}
          <Art name="villa-dusk" className="art--villa-dusk" />
        </div>

        <form className="contact__form glass" onSubmit={send} noValidate>
          <div className="field">
            <label className="field__label type-label" htmlFor="contact-name">
              Your name
            </label>
            <input
              className="field__input"
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
            />
            {errors.name ? (
              <p className="field__error" id="contact-name-error">
                {errors.name}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label className="field__label type-label" htmlFor="contact-phone">
              Phone number
            </label>
            <input
              className="field__input"
              id="contact-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? "contact-phone-error" : undefined}
            />
            {errors.phone ? (
              <p className="field__error" id="contact-phone-error">
                {errors.phone}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label className="field__label type-label" htmlFor="contact-plan">
              What you are planning
            </label>
            <select className="field__input" id="contact-plan" name="plan" defaultValue={PLANS[0]}>
              {PLANS.map((plan) => (
                <option key={plan}>{plan}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label type-label" htmlFor="contact-message">
              Anything we should know
            </label>
            <textarea className="field__input field__input--area" id="contact-message" name="message" rows={3} />
          </div>
          <button className="btn btn--primary contact__send" type="submit">
            <WhatsAppIcon fill="currentColor" />
            Send on WhatsApp
          </button>
          <p className="contact__note" role="status">
            {opened
              ? "WhatsApp has opened with your enquiry written out. Press send there to reach us."
              : `This opens WhatsApp with your enquiry written out, addressed to ${primaryPhone.label}.`}
          </p>
        </form>
      </div>

      <div className="wrap contact__foot">
        <p>{site.name}</p>
        <p>
          Stork model by{" "}
          <a href="https://mirada.com/" target="_blank" rel="noopener noreferrer">
            mirada
          </a>
          , from ro.me, via three.js.
        </p>
      </div>
    </footer>
  );
}
