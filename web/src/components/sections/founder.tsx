import Image from "next/image";
import { site } from "@/content/site";
import "./founder.css";

/**
 * Who leads the firm: a portrait and a name, nothing else competing. Everything comes
 * from content/site.ts, and a detail the owner has not supplied is left out.
 */
export function Founder() {
  const { founder } = site;
  return (
    <section className="section founder" id="founder" data-sheet data-tone="raised" aria-labelledby="founder-title">
      <div className="wrap founder__layout">
        <div className="founder__photo">
          <Image src={founder.photo.src} alt={founder.photo.alt} fill sizes="(min-width: 1024px) 40vw, (min-width: 768px) 46vw, 100vw" />
        </div>
        <div className="founder__text">
          <h2 className="founder__name" id="founder-title" data-ink>
            {founder.name ?? "The person behind every handover"}
          </h2>
          <p className="founder__role type-label">Founder, {site.name}</p>
          {founder.message ? (
            <blockquote className="founder__message type-statement">{founder.message}</blockquote>
          ) : (
            <p className="founder__message type-statement">
              The person behind every handover. One team designs your house, builds the structure and fits the interiors, and
              this is who leads it.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
