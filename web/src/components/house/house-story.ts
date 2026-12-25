import timeline from "../../../public/villa/villa_timeline.json";

/**
 * How the scroll, the four stages and the villa's own film line up.
 *
 * Three scales are used in the house section:
 *   scroll  0 to 1 through the pinned stretch
 *   film    0 to 1 through the villa's animation clip (public/villa/villa_timeline.json)
 *   step    the film's eight stages; each belongs to one of the four stages on the cards
 *
 * Everything on screen (model, cards, rail, background) is placed from these numbers,
 * so a card can never name a stage the model is not showing.
 */

export const STAGES = [
  {
    title: "Planning and 3D design",
    text: "Your plan is drawn and modelled in 3D, so you see the elevation before the site is marked out.",
  },
  {
    title: "Structure",
    text: "Foundation, columns, block walls and the roof slab go up floor by floor.",
  },
  {
    title: "Interiors",
    text: "Gypsum ceilings, the modular kitchen, wardrobes and the staircase are made and fitted by the same firm.",
  },
  {
    title: "Handover",
    text: "Glass in, lights on, floors finished. You get the keys to a house that is ready to live in.",
  },
];

/**
 * The villa animation has eight stages of its own. The cards name four, so each card
 * covers a run of them: plan; foundation, frame, walls and roof; glazing and interiors;
 * pool, landscape and the finished villa.
 */
const CARD_STAGE_FOR_VILLA_STAGE: Record<number, number> = { 1: 0, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 };

/**
 * The plan lies still for the first 7% of the film. It is given 9% of the scroll, enough
 * to read the first card, and the build takes the rest at an even pace. The film ends
 * just before the pin lets go, so the finished villa is seen at rest but not for long.
 */
const SCROLL_PLAN = 0.09;
const SCROLL_DONE = 0.975;
const FILM_PLAN = timeline.stages[0].end / timeline.frames;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Where the film stands at a scroll position. */
export function filmAt(scroll: number) {
  const s = clamp01(scroll);
  if (s <= SCROLL_PLAN) return (s / SCROLL_PLAN) * FILM_PLAN;
  if (s >= SCROLL_DONE) return 1;
  return FILM_PLAN + ((s - SCROLL_PLAN) / (SCROLL_DONE - SCROLL_PLAN)) * (1 - FILM_PLAN);
}

/** The scroll position at which the film reaches a point. */
function scrollAt(film: number) {
  const f = clamp01(film);
  if (f <= FILM_PLAN) return (f / FILM_PLAN) * SCROLL_PLAN;
  return SCROLL_PLAN + ((f - FILM_PLAN) / (1 - FILM_PLAN)) * (SCROLL_DONE - SCROLL_PLAN);
}

export type Step = {
  /** As the model's own timeline names it. */
  name: string;
  /** Which of the four cards it belongs to. */
  card: number;
  /** Scroll positions between which the model shows it. The last one runs to the end. */
  from: number;
  to: number;
};

export const STEPS: Step[] = timeline.stages.map((stage, index, all) => ({
  name: stage.name,
  card: CARD_STAGE_FOR_VILLA_STAGE[stage.id] ?? 0,
  from: scrollAt(stage.start / timeline.frames),
  to: index === all.length - 1 ? 1 : scrollAt(stage.end / timeline.frames),
}));

/** Scroll positions between which each card's stage is the one being built. */
export const CARD_RANGES = STAGES.map((_, card) => {
  const own = STEPS.filter((step) => step.card === card);
  return { from: own[0].from, to: own[own.length - 1].to };
});

/** The step the model shows at a scroll position. */
export function stepAt(scroll: number) {
  const index = STEPS.findIndex((step) => scroll < step.to);
  return index < 0 ? STEPS.length - 1 : index;
}
