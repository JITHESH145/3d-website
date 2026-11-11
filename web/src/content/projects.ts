/**
 * Everything the site says about the firm's work, in one typed file. Components
 * only read from here, so this can be swapped for a CMS without touching them.
 *
 * Media paths are plain URLs. Photographs live under /photos and loops under /loops
 * today; pointing the loops at a video host later means changing the strings below.
 *
 * Nothing here is invented. A fact the owner has not supplied is `null` and marked
 * TODO(client); components leave it out rather than show a blank.
 */

export type Photo = {
  src: string;
  /** What is in the picture, for someone who cannot see it. */
  alt: string;
};

export type Loop = {
  /** Muted H.264, a few seconds, safe to loop. */
  src: string;
  poster: string;
  width: number;
  height: number;
};

export type Project = {
  slug: string;
  title: string;
  kind: "Residence" | "Interior" | "Commercial fit-out";
  /** Town or locality. TODO(client) wherever it is null. */
  locality: string | null;
  /** What Future Nest did there, as seen in the photographs. */
  scope: string[];
  summary: string;
  cover: Photo;
  photos: Photo[];
  loop?: Loop;
};

const loop = (name: string, height: number): Loop => ({
  src: `/loops/${name}.mp4`,
  poster: `/loops/${name}.jpg`,
  width: 540,
  height,
});

export const projects: Project[] = [
  {
    slug: "two-storey-residence",
    title: "Two-storey residence",
    kind: "Residence",
    // TODO(client): the town this house is in.
    locality: null,
    scope: ["Modular kitchen", "Granite and glass staircase", "Gypsum and timber ceilings", "Wardrobes", "TV wall and prayer unit"],
    summary:
      "A finished family home: a gloss modular kitchen, a black granite stair with a glass and timber rail, timber-lined ceilings and fitted wardrobes in every bedroom.",
    cover: { src: "/photos/residence/03-stair.jpg", alt: "A black granite staircase with a glass balustrade and a timber handrail, with storage built in beneath it" },
    photos: [
      { src: "/photos/residence/01-dining.jpg", alt: "A dining area under a timber and gypsum ceiling with cove lighting, the kitchen visible beyond" },
      { src: "/photos/residence/02-kitchen.jpg", alt: "A U-shaped modular kitchen with gloss white wall units, beige base units and a black granite counter" },
      { src: "/photos/residence/04-tv-wall.jpg", alt: "A wall-hung TV unit in white and walnut against a marble-pattern fluted wall panel" },
      { src: "/photos/residence/05-prayer-unit.jpg", alt: "A backlit timber prayer unit with drawers, set against a marble-pattern wall" },
      { src: "/photos/residence/06-chandelier.jpg", alt: "A stairwell with a cascading glass chandelier hung from a timber ceiling panel" },
      { src: "/photos/residence/07-bedroom-blue.jpg", alt: "A bedroom with a full-height blue wardrobe, a dressing mirror and a timber ceiling strip with spotlights" },
      { src: "/photos/residence/08-wardrobe-blue.jpg", alt: "A full-height blue wardrobe with black handles beside a floating dressing shelf and an arched mirror" },
      { src: "/photos/residence/09-bedroom-white.jpg", alt: "A bedroom with a gloss white wardrobe and a dressing niche" },
      { src: "/photos/residence/10-wardrobe-white.jpg", alt: "A gloss white wardrobe with a walnut side panel, an arched mirror and a floating shelf" },
      { src: "/photos/residence/11-study.jpg", alt: "A compact study desk in white and walnut beside full-height curtains" },
      { src: "/photos/residence/12-upper-living.jpg", alt: "An upper living room with a slatted timber ceiling panel and a ceiling fan" },
      { src: "/photos/residence/13-balcony.jpg", alt: "A balcony with wood-look floor tiles, a glass balustrade and a terracotta ceiling" },
      { src: "/photos/residence/14-bedside.jpg", alt: "A bedside table beside an upholstered green headboard" },
    ],
    loop: loop("handover", 676),
  },
  {
    slug: "courtyard-home",
    title: "Courtyard home",
    kind: "Interior",
    // TODO(client): the town this house is in.
    locality: null,
    scope: ["Courtyard", "Pooja unit", "Metal and glass partition", "Fluted TV wall"],
    summary:
      "A house planned around an open courtyard, with a backlit pooja unit, a gold-framed glass partition and a fluted timber TV wall.",
    cover: { src: "/photos/courtyard-home/01-courtyard.jpg", alt: "An open courtyard with planting and a bronze statue, framed by blue columns and timber doors" },
    photos: [
      { src: "/photos/courtyard-home/02-pooja-unit.jpg", alt: "A timber-framed pooja unit with a backlit panel and two drawers" },
      { src: "/photos/courtyard-home/04-partition.jpg", alt: "A full-height partition of gold metal framing and etched glass beside the courtyard" },
      { src: "/photos/courtyard-home/03-tv-wall.jpg", alt: "A fluted timber TV wall with warm backlighting above a white and walnut console" },
    ],
  },
  {
    slug: "wood-lined-interior",
    title: "Wood-lined interior",
    kind: "Interior",
    // TODO(client): the town this house is in.
    locality: null,
    scope: ["Timber portal and ceiling", "Staircase with glass rail", "Fluted TV wall"],
    summary:
      "Timber carried through a whole ground floor: a clad portal framing the stair, a coffered timber ceiling and a fluted TV wall with shelf lighting.",
    cover: { src: "/photos/wood-lined-interior/stair-portal.jpg", alt: "A staircase with a timber and glass rail, seen through a timber-clad opening hung with woven pendant lamps" },
    photos: [
      { src: "/photos/wood-lined-interior/02-living.jpg", alt: "A living room with a timber panelled ceiling, timber window frames and a corner sofa" },
      { src: "/photos/wood-lined-interior/03-stair-above.jpg", alt: "A granite staircase with a glass balustrade and timber handrail, seen from the landing" },
      { src: "/photos/wood-lined-interior/05-tv-wall.jpg", alt: "A fluted timber TV wall with lit shelves and a floating console" },
      { src: "/photos/wood-lined-interior/04-stair-wall.jpg", alt: "A stairwell wall with a blind and three framed pictures stepping up with the stair" },
    ],
  },
  {
    slug: "medical-centre-fit-out",
    // TODO(client): whether the medical centre may be named, and its town.
    title: "Medical centre fit-out",
    kind: "Commercial fit-out",
    locality: null,
    scope: ["Reception", "Treatment rooms", "Ceilings and glazing"],
    summary: "Reception, glazed partitions and treatment rooms for a medical centre.",
    cover: { src: "/loops/clinic.jpg", alt: "A bright clinic interior with white walls, a large wall clock and a glazed door" },
    photos: [],
    loop: loop("clinic", 676),
  },
  {
    slug: "salon-fit-out",
    // TODO(client): whether the salon may be named.
    title: "Salon fit-out",
    kind: "Commercial fit-out",
    locality: "Koratty",
    scope: ["Ceiling with line lighting", "Display shelving", "Seating"],
    summary: "A bare shell in Koratty turned into a salon, with a line-lit ceiling, arched display shelves and fitted seating.",
    cover: { src: "/loops/salon.jpg", alt: "A salon interior with a white line-lit ceiling, arched display shelves and black leather seating" },
    photos: [],
    loop: loop("salon", 676),
  },
];

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);

/* ---------- Services ---------- */

export type Service = {
  title: string;
  text: string;
  photo: Photo;
  /** The two lead services get a larger card. */
  lead?: boolean;
};

export const services: Service[] = [
  {
    title: "Construction",
    text: "New houses from the foundation up: rubble footings, block walls, slabs and plaster.",
    photo: { src: "/loops/structure.jpg", alt: "Reinforcing steel laid across a roof slab before the concrete pour" },
    lead: true,
  },
  {
    title: "Interiors",
    text: "TV walls, wardrobes, prayer units and partitions, designed for the room and built to fit it.",
    photo: { src: "/photos/courtyard-home/03-tv-wall.jpg", alt: "A fluted timber TV wall with warm backlighting" },
    lead: true,
  },
  {
    title: "Modular kitchens",
    text: "Gloss or matt units, stone counters and under-cabinet lighting.",
    photo: { src: "/photos/residence/02-kitchen.jpg", alt: "A U-shaped modular kitchen with gloss units and a black granite counter" },
  },
  {
    title: "Staircases",
    text: "Granite or timber treads on steel, with glass and timber rails.",
    photo: { src: "/photos/residence/03-stair.jpg", alt: "A black granite staircase with a glass balustrade and timber handrail" },
  },
  {
    title: "Gypsum ceilings",
    text: "Gypsum, PVC and multiwood ceilings with cove and line lighting.",
    photo: { src: "/photos/residence/01-dining.jpg", alt: "A timber and gypsum ceiling with cove lighting over a dining table" },
  },
  {
    title: "Renovation",
    text: "Old kitchens, corridors and rooms stripped back and finished again.",
    photo: { src: "/photos/before-after/kitchen-after.jpg", alt: "A renovated kitchen with gloss beige units and a marble-pattern splashback" },
  },
  {
    title: "Commercial fit-outs",
    text: "Clinics, salons and shops fitted out from a bare shell.",
    photo: { src: "/loops/salon.jpg", alt: "A fitted-out salon with a line-lit ceiling and display shelving" },
  },
];

/* ---------- Process in motion ---------- */

export type ProcessStep = {
  title: string;
  text: string;
  loop: Loop;
  /** What the loop shows, for the poster's alt text. */
  alt: string;
};

export const processSteps: ProcessStep[] = [
  { title: "Foundation", text: "Rubble footings set out and built.", loop: loop("foundation", 676), alt: "A rubble stone foundation being built on a cleared site" },
  { title: "Structure", text: "Slab steel tied before the pour.", loop: loop("structure", 676), alt: "Reinforcing steel laid across a roof slab" },
  { title: "Wiring", text: "Walls chased for wiring and pipes.", loop: loop("services", 468), alt: "A worker cutting a channel into a plastered wall" },
  { title: "Ceilings", text: "Gypsum boarded, jointed and wired.", loop: loop("ceilings", 556), alt: "A new gypsum ceiling with joints filled and light wiring in place" },
  { title: "Kitchen", text: "Units, counter and hob fitted.", loop: loop("kitchen", 646), alt: "A newly fitted modular kitchen with gloss units" },
  { title: "Handover", text: "A finished room, ready to live in.", loop: loop("handover", 676), alt: "A finished bedroom with a timber ceiling strip and fitted lighting" },
];

/* ---------- Before / after ---------- */

// TODO(client): the two original photographs behind the corridor before/after post.
// Until they arrive this pair, taken from the firm's own kitchen reel, stands in. The
// two frames show the same kitchen but were not shot from the same spot.
export const beforeAfter = {
  title: "The same kitchen, before and after",
  before: { src: "/photos/before-after/kitchen-before.jpg", alt: "A bare kitchen with an old stone counter and unfinished walls" },
  after: { src: "/photos/before-after/kitchen-after.jpg", alt: "The same kitchen fitted with gloss beige units, a hob and a marble-pattern splashback" },
  width: 720,
  height: 860,
} as const;
