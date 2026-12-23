import { connection } from "next/server";
import { publicName, verifyCredential } from "@/lib/reviews/auth";
import { reviewsConfig } from "@/lib/reviews/config";
import { listReviews, reviewSummary, storeMode, upsertReview } from "@/lib/reviews/db";

/**
 * Public reviews.
 *  GET  approved reviews, the average rating, and whether reviews can be written yet.
 *  POST a signed-in customer's review; it waits for moderation before it is shown.
 */

const BODY_MIN = 20;
const BODY_MAX = 1200;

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
    return Response.json({ open: false, signIn: null, reviews: [], summary: { count: 0, average: null } });
  }
  try {
    const [rows, summary] = await Promise.all([listReviews("approved"), reviewSummary()]);
    return Response.json(
      {
        open: mode !== null,
        signIn: mode,
        reviews: rows.map((row) => ({
          id: row.id,
          name: publicName(row.name),
          rating: row.rating,
          body: row.body,
          date: row.created_at,
        })),
        summary,
      },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("[reviews] list failed", error);
    return Response.json({ error: "Reviews are unavailable right now." }, { status: 503 });
  }
}

/** Plain text only: no control characters, runs of blank lines collapsed. */
function cleanText(value: unknown) {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function POST(request: Request) {
  if (signInMode() === null) {
    return Response.json({ error: "Reviews are not open yet." }, { status: 503 });
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "Send JSON." }, { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > 8000) return Response.json({ error: "That is too long." }, { status: 413 });

  let input: { credential?: unknown; rating?: unknown; body?: unknown };
  try {
    input = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Send JSON." }, { status: 400 });
  }

  const reviewer = await verifyCredential(input.credential);
  if (!reviewer) {
    return Response.json({ error: "Please sign in with Google again." }, { status: 401 });
  }

  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json({ error: "Choose a rating from one to five stars.", field: "rating" }, { status: 400 });
  }
  const body = cleanText(input.body);
  if (body.length < BODY_MIN) {
    return Response.json({ error: `Write at least ${BODY_MIN} characters.`, field: "body" }, { status: 400 });
  }
  if (body.length > BODY_MAX) {
    return Response.json({ error: `Keep it under ${BODY_MAX} characters.`, field: "body" }, { status: 400 });
  }

  try {
    await upsertReview({ sub: reviewer.sub, name: reviewer.name, email: reviewer.email, rating, body });
    return Response.json({ status: "pending" });
  } catch (error) {
    console.error("[reviews] save failed", error);
    return Response.json({ error: "Your review could not be saved. Please try again." }, { status: 503 });
  }
}
