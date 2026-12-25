import Image from "next/image";
import { Drafting } from "@/components/art";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { primaryPhone, site, whatsappHref } from "@/content/site";
import "./founder.css";

/**
 * Who leads the firm. Everything comes from content/site.ts, and a detail the owner
 * has not supplied (name, message) is left out rather than filled in.
 */
export function Founder() {
  const { founder, stats } = site;
  return (
    <section className="section founder has-art" id="founder" data-sheet data-tone="midnight" aria-labelledby="founder-title">
      <Drafting />
      <div className="wrap founder__layout">
        <div className="founder__photo">
          <Image src={founder.photo.src} alt={founder.photo.alt} fill sizes="(min-width: 1024px) 34vw, (min-width: 768px) 44vw, 100vw" />
        </div>
        <div className="founder__text">
          <p className="section__kicker">Our founder</p>
          <h2 className="section__title type-headline" id="founder-title" data-ink>
            The person behind every handover
          </h2>
          {founder.message ? (
            <blockquote className="founder__message type-body-lg">{founder.message}</blockquote>
          ) : (
            <p className="section__lead type-body-lg">
              One team designs your house, builds the structure and fits the interiors. This is who leads it.
            </p>
          )}
          <p className="founder__who">
            {founder.name ? <span className="founder__name type-title">{founder.name}</span> : null}
            <span className="founder__role">Founder, {site.name}</span>
          </p>
          <div className="founder__actions">
            <a className="btn btn--primary" href={`tel:${primaryPhone.tel}`}>
              <PhoneIcon />
              Call {primaryPhone.label}
            </a>
            <a className="btn btn--quiet" href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon />
              Message on WhatsApp
            </a>
          </div>
          <dl className="founder__stats">
            <div>
              <dt className="type-label">projects completed</dt>
              <dd>{stats.projects}</dd>
            </div>
            <div>
              <dt className="type-label">years building</dt>
              <dd>{stats.years}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
