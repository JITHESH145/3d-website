import { Art, Drafting } from "@/components/art";
import { DirectionsIcon, ExternalIcon, PinIcon } from "@/components/icons";
import { directionsHref, mapsHref, site } from "@/content/site";
import "./trust.css";

/**
 * The firm in two figures, and where to find it. The figures come from the owner
 * (content/site.ts). The office is a placeholder until the real location arrives,
 * and the card says so.
 */
export function About() {
  const { location, stats } = site;
  return (
    <section className="section about has-art" id="about" data-sheet data-tone="paper" aria-labelledby="about-title">
      <Drafting />
      <div className="wrap about__layout">
        <div className="about__text">
          <Art name="villa-ivory" className="art--villa-ivory" />
          <p className="section__kicker">About Future Nest</p>
          <h2 className="section__title type-headline" id="about-title" data-ink>
            One firm, from the first drawing to the keys
          </h2>
          <p className="section__lead type-body-lg">
            Homes, interiors and renovations around {site.towns.slice(0, -1).join(", ")} and {site.towns.at(-1)}, designed,
            built and fitted by the same team.
          </p>
          <dl className="about__stats">
            <div className="about__stat" data-rise>
              <Art name="canopy-1" className="art--stat" draw={false} />
              <dt className="type-label">Years building</dt>
              <dd>{stats.years}</dd>
            </div>
            <div className="about__stat" data-rise>
              <Art name="canopy-2" className="art--stat" draw={false} />
              <dt className="type-label">Projects completed</dt>
              <dd>{stats.projects}</dd>
            </div>
          </dl>
        </div>

        <div className="about__place" data-rise>
          <div className="about__map" aria-hidden="true">
            <Art name="contours" className="art--contours" draw={false} />
            <span className="about__map-ring" />
            <span className="about__map-ring about__map-ring--2" />
            <span className="about__map-pin">
              <PinIcon width={28} height={28} />
            </span>
            <ul className="about__towns">
              {site.towns.map((town) => (
                <li key={town}>{town}</li>
              ))}
            </ul>
          </div>
          <div className="about__card">
            <p className="type-label about__card-label">Our office</p>
            <p className="about__card-place type-title">{location.label}</p>
            {location.placeholder ? (
              <p className="about__card-note">Approximate location. The exact office address will be added here soon.</p>
            ) : null}
            <div className="about__card-actions">
              {location.placeholder ? (
                // No directions to a placeholder: they would send people to the wrong place.
                <span className="btn btn--primary btn--disabled" aria-disabled="true" title="Directions open once the office address is added">
                  <DirectionsIcon />
                  Get directions
                </span>
              ) : (
                <a className="btn btn--primary" href={directionsHref} target="_blank" rel="noopener noreferrer">
                  <DirectionsIcon />
                  Get directions
                </a>
              )}
              <a className="btn btn--quiet" href={mapsHref} target="_blank" rel="noopener noreferrer">
                <ExternalIcon />
                Open in Google Maps
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
