import { projects, type Photo } from "./projects";

/**
 * Every project photograph in one list, for /photos. The pictures and their
 * descriptions come from projects.ts; this file only says which room each one shows.
 */

export const ROOMS = ["Kitchens", "Bedrooms", "Stairs", "Living rooms", "Prayer units", "Other"] as const;
export type Room = (typeof ROOMS)[number];

export type SitePhoto = Photo & { room: Room; project: { slug: string; title: string } };

/** Anything not listed here is filed under "Other". */
const ROOM_OF: Record<string, Room> = {
  "/photos/residence/01-dining.jpg": "Living rooms",
  "/photos/residence/02-kitchen.jpg": "Kitchens",
  "/photos/residence/03-stair.jpg": "Stairs",
  "/photos/residence/04-tv-wall.jpg": "Living rooms",
  "/photos/residence/05-prayer-unit.jpg": "Prayer units",
  "/photos/residence/06-chandelier.jpg": "Stairs",
  "/photos/residence/07-bedroom-blue.jpg": "Bedrooms",
  "/photos/residence/08-wardrobe-blue.jpg": "Bedrooms",
  "/photos/residence/09-bedroom-white.jpg": "Bedrooms",
  "/photos/residence/10-wardrobe-white.jpg": "Bedrooms",
  "/photos/residence/12-upper-living.jpg": "Living rooms",
  "/photos/residence/14-bedside.jpg": "Bedrooms",
  "/photos/courtyard-home/02-pooja-unit.jpg": "Prayer units",
  "/photos/courtyard-home/03-tv-wall.jpg": "Living rooms",
  "/photos/wood-lined-interior/stair-portal.jpg": "Stairs",
  "/photos/wood-lined-interior/02-living.jpg": "Living rooms",
  "/photos/wood-lined-interior/03-stair-above.jpg": "Stairs",
  "/photos/wood-lined-interior/04-stair-wall.jpg": "Stairs",
  "/photos/wood-lined-interior/05-tv-wall.jpg": "Living rooms",
};

const byProject: SitePhoto[][] = projects.map((project) =>
  [project.cover, ...project.photos].map((photo) => ({
    ...photo,
    room: ROOM_OF[photo.src] ?? "Other",
    project: { slug: project.slug, title: project.title },
  })),
);

/** One from each project in turn, so the first screen shows a mix of homes. */
export const sitePhotos: SitePhoto[] = Array.from({ length: Math.max(...byProject.map((list) => list.length)) })
  .flatMap((_, index) => byProject.map((list) => list[index]))
  .filter((photo): photo is SitePhoto => Boolean(photo));
