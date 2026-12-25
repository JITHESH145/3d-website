import { connection } from "next/server";
import { cleanText } from "@/lib/clean-text";
import { publicName } from "@/lib/reviews/auth";
import { deleteReview, listReviews, type ReviewStatus, setReviewReply, setReviewStatus } from "@/lib/reviews/db";
import { readAdminBody, refuseUnlessAdmin } from "@/lib/reviews/moderator";

/**
 * Moderation, for the Google accounts listed in REVIEW_ADMIN_EMAILS. Every request
 * carries the moderator's Google ID token as "Authorization: Bearer <token>".
 *  GET    ?status=pending|approved|rejected|all
 *  PATCH  { id, status } or { id, reply } (an empty reply removes it)
 *  DELETE { id }
 */

const REPLY_MAX = 800;
const STATUSES: ReviewStatus[] = ["pending", "approved", "rejected"];

export async function GET(request: Request) {
  await connection();
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const status = new URL(request.url).searchParams.get("status") ?? "pending";
  if (status !== "all" && !STATUSES.includes(status as ReviewStatus)) {
    return Response.json({ error: "Unknown status." }, { status: 400 });
  }
  try {
    const rows = await listReviews(status as ReviewStatus | "all", 200);
    return Response.json(
      {
        reviews: rows.map((row) => ({
          id: row.id,
          name: row.name,
          shownAs: publicName(row.name),
          email: row.email,
          rating: row.rating,
          body: row.body,
          status: row.status,
          reply: row.reply,
          created: row.created_at,
          updated: row.updated_at,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[reviews] admin list failed", error);
    return Response.json({ error: "The database could not be reached." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id, status, reply } = await readAdminBody(request);
  if (id && typeof reply === "string") {
    const text = cleanText(reply);
    if (text.length > REPLY_MAX) return Response.json({ error: `Keep the reply under ${REPLY_MAX} characters.` }, { status: 400 });
    const saved = await setReviewReply(id, text).catch(() => null);
    if (saved === null) return Response.json({ error: "The database could not be reached." }, { status: 503 });
    return saved ? Response.json({ ok: true }) : Response.json({ error: "No such review." }, { status: 404 });
  }
  if (!id || !STATUSES.includes(status as ReviewStatus)) {
    return Response.json({ error: "Send an id and a status." }, { status: 400 });
  }
  const done = await setReviewStatus(id, status as ReviewStatus).catch(() => null);
  if (done === null) return Response.json({ error: "The database could not be reached." }, { status: 503 });
  return done ? Response.json({ ok: true }) : Response.json({ error: "No such review." }, { status: 404 });
}

export async function DELETE(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id } = await readAdminBody(request);
  if (!id) return Response.json({ error: "Send an id." }, { status: 400 });
  const done = await deleteReview(id).catch(() => null);
  if (done === null) return Response.json({ error: "The database could not be reached." }, { status: 503 });
  return done ? Response.json({ ok: true }) : Response.json({ error: "No such review." }, { status: 404 });
}
