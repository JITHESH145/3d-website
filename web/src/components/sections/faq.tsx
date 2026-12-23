import { Art, Drafting } from "@/components/art";
import { WhatsAppIcon } from "@/components/icons";
import { site, whatsappHref } from "@/content/site";
import "./trust.css";

// TODO(client): the owner should read these answers once before launch.
const QUESTIONS = [
  {
    q: "Do you build the house and do the interiors too?",
    a: "Yes. The same team designs the house, builds the structure and fits the interiors: ceilings, the kitchen, wardrobes and the staircase. You deal with one firm from the first drawing to the day you move in.",
  },
  {
    q: "Can you take on only interiors or a renovation?",
    a: "Yes. Tell us which rooms and what you have in mind. We visit, measure and suggest a design for the space, whether it is a new kitchen, wardrobes, a TV wall or a renovation of an older home.",
  },
  {
    q: "Will I see the design before work starts?",
    a: "Yes. Your plan is drawn and modelled in 3D, so you can see the elevation and the rooms and ask for changes before anything is built.",
  },
  {
    q: "How long does a build take?",
    a: "It depends on the size of the house, the design and the approvals. Once the plan is fixed, we give you a schedule for each stage, from the foundation to handover, so you know what happens when.",
  },
  {
    q: "Which areas do you work in?",
    a: `Our sites are around ${site.towns.slice(0, -1).join(", ")} and ${site.towns.at(-1)}. If your plot is elsewhere in Thrissur district, call us and ask.`,
  },
  {
    q: "How do I start, and how does the first consultation work?",
    a: "Call or message us on WhatsApp with what you are planning and where. We arrange a time to talk it through and, where it helps, to visit the site before we suggest a design or an estimate.",
  },
];

/** Questions homeowners ask before they call. Native details elements: keyboard and screen-reader friendly without script. */
export function Faq() {
  return (
    <section className="section faq has-art" id="faq" data-sheet data-tone="ink" aria-labelledby="faq-title">
      <Drafting />
      <div className="wrap faq__layout">
        <div className="faq__text">
          <p className="section__kicker">Questions</p>
          <h2 className="section__title type-headline" id="faq-title" data-ink>
            Before you call
          </h2>
          <p className="section__lead type-body-lg">The questions homeowners ask us most, about building, interiors, timelines and getting started.</p>
          <a className="btn btn--quiet faq__ask" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon />
            Ask us something else
          </a>
          <Art name="structure" className="art--structure art--fade" />
        </div>
        <div className="faq__list">
          {QUESTIONS.map((item, index) => (
            <details className="faq__item" key={item.q} name="faq" open={index === 0} data-rise>
              <summary className="faq__question type-title">
                <span>{item.q}</span>
                <span className="faq__sign" aria-hidden="true" />
              </summary>
              <p className="faq__answer">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
