import { connection } from "next/server";
import { isAdmin, publicName, verifyCredential } from "@/lib/reviews/auth";
import { deleteReview, listReviews, type ReviewStatus, setReviewStatus, storeMode } from "@/lib/reviews/db";

/**
 * Moderation, for the Google accounts listed in REVIEW_ADMIN_EMAILS. Every request
 * carries the moderator's Google ID token as "Authorization: Bearer <token>".
 *  GET    ?status=pending|approved|rejected|all
 *  PATCH  { id, status }
 *  DELETE { id }
 */

const STATUSES: ReviewStatus[] = ["pending", "approved", "rejected"];

async function moderator(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const reviewer = await verifyCredential(token);
  if (!reviewer) return { error: Response.json({ error: "Sign in again." }, { status: 401 }) };
  if (!isAdmin(reviewer)) return { error: Response.json({ error: "This account cannot moderate reviews." }, { status: 403 }) };
  if (storeMode() === "none") return { error: Response.json({ error: "The database is not configured." }, { status: 503 }) };
  return { reviewer };
}

async function readId(request: Request) {
  const input = (await request.json().catch(() => null)) as { id?: unknown; status?: unknown } | null;
  const id = Number(input?.id);
  return { id: Number.isInteger(id) && id > 0 ? id : null, status: input?.status };
}

export async function GET(request: Request) {
  await connection();
  const auth = await moderator(request);
  if (auth.error) return auth.error;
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
  const auth = await moderator(request);
  if (auth.error) return auth.error;
  const { id, status } = await readId(request);
  if (!id || !STATUSES.includes(status as ReviewStatus)) {
    return Response.json({ error: "Send an id and a status." }, { status: 400 });
  }
  const done = await setReviewStatus(id, status as ReviewStatus).catch(() => null);
  if (done === null) return Response.json({ error: "The database could not be reached." }, { status: 503 });
  return done ? Response.json({ ok: true }) : Response.json({ error: "No such review." }, { status: 404 });
}

export async function DELETE(request: Request) {
  const auth = await moderator(request);
  if (auth.error) return auth.error;
  const { id } = await readId(request);
  if (!id) return Response.json({ error: "Send an id." }, { status: 400 });
  const done = await deleteReview(id).catch(() => null);
  if (done === null) return Response.json({ error: "The database could not be reached." }, { status: 503 });
  return done ? Response.json({ ok: true }) : Response.json({ error: "No such review." }, { status: 404 });
}
