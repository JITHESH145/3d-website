import { connection } from "next/server";
import { cleanText } from "@/lib/clean-text";
import { reason } from "@/lib/d1";
import { publicName, verifyCredential } from "@/lib/reviews/auth";
import { reviewsConfig } from "@/lib/reviews/config";
import { EDIT_COOLDOWN_SECONDS, publicReviews, storeMode, upsertReview } from "@/lib/reviews/db";
import { crossSite, edgeLimited, MINUTE, readJson, reply, tooMany, visitorCode } from "@/lib/reviews/guard";

/**
 * Public reviews.
 *  GET  approved reviews, the average rating, and whether reviews can be written yet.
 *  POST a signed-in customer's review; it waits for moderation before it is shown.
 */

const BODY_MIN = 20;
const BODY_MAX = 1200;
/** Room for the longest review in any script, plus Google's token. */
const REQUEST_MAX_BYTES = 12_000;

function signInMode() {
  const config = reviewsConfig();
  if (storeMode() === "none") return null;
  if (config.devAuth) return "dev" as const;
  return config.googleClientId ? ("google" as const) : null;
}

export async function GET() {
  await connection();
  const mode = signInMode();
  if (storeMode() === "none") {
    return reply({ open: false, signIn: null, clientId: null, reviews: [], summary: { count: 0, average: null } });
  }
  try {
    const { reviews, summary } = await publicReviews();
    return Response.json(
      {
        open: mode !== null,
        signIn: mode,
        // Public by nature; sent from here so the browser does not depend on how the site was built.
        clientId: mode === "google" ? reviewsConfig().googleClientId : null,
        reviews: reviews.map((row) => ({
          id: row.id,
          name: publicName(row.name),
          rating: row.rating,
          body: row.body,
          reply: row.reply,
          date: row.created_at,
        })),
        summary,
      },
      // Browsers always ask again (no "stale-while-revalidate": Chrome honours it and showed a
      // list up to five minutes old, without a review that had just been approved). A shared
      // cache put in front of the site later may keep the list for half a minute.
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=30" } },
    );
  } catch (error) {
    console.error("[reviews] list failed:", reason(error));
    return reply({ error: "Reviews are unavailable right now." }, 503);
  }
}

export async function POST(request: Request) {
  if (signInMode() === null) return reply({ error: "Reviews are not open yet." }, 503);
  if (crossSite(request)) return reply({ error: "Send your review from our website." }, 403);
  const visitor = visitorCode(request);
  if (tooMany("review", visitor, 20, 10 * MINUTE) || (await edgeLimited("review", visitor))) {
    return reply({ error: "Too many attempts. Please try again in a few minutes." }, 429);
  }

  const { input, refused } = await readJson(request, REQUEST_MAX_BYTES);
  if (refused) return refused;

  const reviewer = await verifyCredential(input.credential);
  if (!reviewer) return reply({ error: "Please sign in with Google again." }, 401);

  const rating = input.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return reply({ error: "Choose a rating from one to five stars.", field: "rating" }, 400);
  }
  const body = cleanText(input.body);
  if (body.length < BODY_MIN) {
    return reply({ error: `Write at least ${BODY_MIN} characters.`, field: "body" }, 400);
  }
  if (body.length > BODY_MAX) {
    return reply({ error: `Keep it under ${BODY_MAX} characters.`, field: "body" }, 400);
  }
  if (/(https?:\/\/|www\.)\S/i.test(body)) {
    return reply({ error: "Please leave out web links.", field: "body" }, 400);
  }

  try {
    const outcome = await upsertReview({ sub: reviewer.sub, name: reviewer.name, email: reviewer.email, rating, body });
    if (outcome === "too_soon") {
      return reply(
        { error: `We already have a review from you. You can change it in ${Math.ceil(EDIT_COOLDOWN_SECONDS / 60)} minutes.` },
        429,
        { "Retry-After": String(EDIT_COOLDOWN_SECONDS) },
      );
    }
    return reply({ status: "pending", replaced: outcome === "replaced" });
  } catch (error) {
    // The reason only: never the reviewer's name, address or words.
    console.error("[reviews] save failed:", reason(error));
    return reply({ error: "Your review could not be saved. Please try again." }, 503);
  }
}
