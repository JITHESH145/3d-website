"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Art, Drafting } from "@/components/art";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { mapsHref, officeAddress, primaryPhone, site, whatsappHref } from "@/content/site";
import "./sections.css";

const PLANS = ["A new house", "Interiors", "A modular kitchen", "A renovation", "A commercial fit-out"];

type Errors = { name?: string; phone?: string };
type Outcome = "saved" | "whatsapp" | { error: string } | null;

/**
 * Contact, in a footer that fills one screen.
 *
 * With the database set up, the form saves the enquiry for the admin area and WhatsApp
 * is the second choice. Until then (`saves` is false) the form opens WhatsApp with the
 * enquiry written out, so it always reaches the firm.
 */
export function Contact() {
  const [errors, setErrors] = useState<Errors>({});
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [saves, setSaves] = useState(false);
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/enquiries")
      .then((response) => response.json())
      .then((json) => alive && setSaves(json.open === true))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  /** What was typed, or null (with the errors shown) if something is missing. */
  const read = () => {
    if (!formRef.current) return null;
    const data = new FormData(formRef.current);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const next: Errors = {};
    if (!field("name")) next.name = "Write your name so we know who to ask for.";
    if (field("phone").replace(/\D/g, "").length < 10) next.phone = "Write a phone number with at least 10 digits.";
    setErrors(next);
    setOutcome(null);
    if (next.name || next.phone) return null;
    return { name: field("name"), phone: field("phone"), plan: field("plan"), message: field("message"), website: field("website") };
  };

  const openWhatsApp = () => {
    const entry = read();
    if (!entry) return;
    const lines = [`Hello Future Nest, I am ${entry.name}.`, `I am planning: ${entry.plan}.`, entry.message, `My number: ${entry.phone}`];
    window.open(`${whatsappHref}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`, "_blank", "noopener,noreferrer");
    setOutcome("whatsapp");
  };

  const save = async () => {
    const entry = read();
    if (!entry) return;
    setSending(true);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      const json = await response.json().catch(() => ({}));
      if (response.ok) {
        formRef.current?.reset();
        setOutcome("saved");
      } else if (json.field === "name" || json.field === "phone") setErrors({ [json.field]: json.error });
      else setOutcome({ error: json.error ?? "Your enquiry could not be sent. Please call or use WhatsApp." });
    } catch {
      setOutcome({ error: "Your enquiry could not be sent. Check your connection, or call us." });
    } finally {
      setSending(false);
    }
  };

  const send = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saves) save();
    else openWhatsApp();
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
          </ul>
          <dl className="contact__details">
            <div>
              <dt className="type-label">Office</dt>
              <dd>
                <a href={mapsHref} target="_blank" rel="noopener noreferrer">
                  {officeAddress}
                </a>
              </dd>
            </div>
            {site.hours ? (
              <div>
                <dt className="type-label">Open</dt>
                <dd>{site.hours}</dd>
              </div>
            ) : null}
            {site.email ? (
              <div>
                <dt className="type-label">Email</dt>
                <dd>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </dd>
              </div>
            ) : null}
          </dl>
          <Art name="villa-dusk" className="art--villa-dusk" />
        </div>

        <form className="contact__form glass" ref={formRef} onSubmit={send} noValidate>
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
          {/* Hidden from people; only robots fill it in. */}
          <div className="visually-hidden" aria-hidden="true">
            <label>
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <div className="contact__buttons">
            <button className="btn btn--primary contact__send" type="submit" disabled={sending}>
              {saves ? null : <WhatsAppIcon fill="currentColor" />}
              {saves ? (sending ? "Sending…" : "Send enquiry") : "Send on WhatsApp"}
            </button>
            {saves ? (
              <button className="btn btn--quiet contact__send" type="button" onClick={openWhatsApp}>
                <WhatsAppIcon />
                Send on WhatsApp
              </button>
            ) : null}
          </div>
          <p className="contact__note" role="status">
            {outcome === "saved" ? (
              "Thank you. Future Nest has your enquiry and will call you back."
            ) : outcome === "whatsapp" ? (
              "WhatsApp has opened with your enquiry written out. Press send there to reach us."
            ) : outcome ? (
              <span className="field__error">{outcome.error}</span>
            ) : saves ? (
              "Future Nest receives your enquiry and calls you back."
            ) : (
              `This opens WhatsApp with your enquiry written out, addressed to ${primaryPhone.label}.`
            )}
          </p>
        </form>
      </div>

      <div className="wrap contact__foot">
        <p>
          {site.name} · <Link href="/privacy" prefetch={false}>Privacy</Link>
        </p>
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
