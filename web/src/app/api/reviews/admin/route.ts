import { connection } from "next/server";
import { cleanText } from "@/lib/clean-text";
import { reason } from "@/lib/d1";
import { publicName } from "@/lib/reviews/auth";
import { deleteReview, listReviews, type ReviewStatus, setReviewReply, setReviewStatus } from "@/lib/reviews/db";
import { reply as answer } from "@/lib/reviews/guard";
import { readAdminBody, refuseUnlessAdmin } from "@/lib/reviews/moderator";

/**
 * Moderation, for the Google accounts listed in REVIEW_ADMIN_EMAILS. Every request
 * carries the moderator's Google ID token as "Authorization: Bearer <token>", and every
 * handler below starts with refuseUnlessAdmin: nothing is read or changed before it passes.
 *  GET    ?status=pending|approved|rejected|all
 *  PATCH  { id, status } or { id, reply } (an empty reply removes it)
 *  DELETE { id }
 */

const REPLY_MAX = 800;
const STATUSES: ReviewStatus[] = ["pending", "approved", "rejected"];

const unreachable = (what: string) => (error: unknown) => {
  console.error(`[reviews] admin ${what} failed:`, reason(error));
  return null;
};
const offline = () => answer({ error: "The database could not be reached." }, 503);
const outcome = (done: boolean | null) =>
  done === null ? offline() : done ? answer({ ok: true }) : answer({ error: "No such review." }, 404);

export async function GET(request: Request) {
  await connection();
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const status = new URL(request.url).searchParams.get("status") ?? "pending";
  if (status !== "all" && !STATUSES.includes(status as ReviewStatus)) {
    return answer({ error: "Unknown status." }, 400);
  }
  const rows = await listReviews(status as ReviewStatus | "all", 200).catch(unreachable("list"));
  if (rows === null) return offline();
  return answer({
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
  });
}

export async function PATCH(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id, status, reply } = await readAdminBody(request);
  if (id && typeof reply === "string") {
    const text = cleanText(reply);
    if (text.length > REPLY_MAX) return answer({ error: `Keep the reply under ${REPLY_MAX} characters.` }, 400);
    return outcome(await setReviewReply(id, text).catch(unreachable("reply")));
  }
  if (!id || typeof status !== "string" || !STATUSES.includes(status as ReviewStatus)) {
    return answer({ error: "Send an id and a status." }, 400);
  }
  return outcome(await setReviewStatus(id, status as ReviewStatus).catch(unreachable("status")));
}

export async function DELETE(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id } = await readAdminBody(request);
  if (!id) return answer({ error: "Send an id." }, 400);
  return outcome(await deleteReview(id).catch(unreachable("delete")));
}
