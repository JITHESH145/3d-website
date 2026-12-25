import { d1, d1Available, sqlNow as now } from "@/lib/d1";
import { reviewsConfig } from "./config";

/**
 * Review storage: Cloudflare D1 (schema in db/schema.sql, access in lib/d1.ts).
 * During local development without D1, an in-memory store stands in so the flow can be
 * tried; it is never used by a production build.
 */

export type ReviewStatus = "pending" | "approved" | "rejected";

export type ReviewRow = {
  id: number;
  google_sub: string;
  name: string;
  email: string;
  rating: number;
  body: string;
  status: ReviewStatus;
  /** The firm's public answer, if any. */
  reply: string | null;
  created_at: string;
  updated_at: string;
};

/** What the public may see of a review. The email and the Google account never leave the database on this path. */
export type PublicReview = Pick<ReviewRow, "id" | "name" | "rating" | "body" | "reply" | "created_at">;
export type PublicReviews = { reviews: PublicReview[]; summary: { count: number; average: number | null } };

export type NewReview = { sub: string; name: string; email: string; rating: number; body: string };

/** A customer may change their review, but not more often than this (seconds). Stops a loop of rewrites. */
export const EDIT_COOLDOWN_SECONDS = 120;

/** How long one running copy of the site reuses the public list before asking the database again. */
const PUBLIC_TTL_MS = 30_000;
/** How old a kept list may be and still be shown when the database cannot be reached. */
const PUBLIC_STALE_MS = 600_000;
const PUBLIC_LIMIT = 60;

export function storeMode(): "d1" | "memory" | "none" {
  if (d1Available()) return "d1";
  if (process.env.NODE_ENV !== "production" && reviewsConfig().devAuth) return "memory";
  return "none";
}

/* ---------- Development store ---------- */

const memory = globalThis as typeof globalThis & { __reviews?: { rows: ReviewRow[]; next: number } };
const mem = () => (memory.__reviews ??= { rows: [], next: 1 });

/* ---------- The public list ---------- */

let kept: { at: number; value: PublicReviews } | null = null;

/** Forget the kept public list: called after a review changes, so this copy of the site shows it at once. */
function forgetPublic() {
  kept = null;
}

/** Approved reviews, newest first, with how many there are in all and their average rating. One query. */
export async function publicReviews(): Promise<PublicReviews> {
  if (storeMode() === "memory") {
    const approved = mem()
      .rows.filter((row) => row.status === "approved")
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    const sum = approved.reduce((total, row) => total + row.rating, 0);
    return {
      reviews: approved.slice(0, PUBLIC_LIMIT).map(({ id, name, rating, body, reply, created_at }) => ({ id, name, rating, body, reply, created_at })),
      summary: { count: approved.length, average: approved.length ? sum / approved.length : null },
    };
  }

  if (kept && Date.now() - kept.at < PUBLIC_TTL_MS) return kept.value;
  try {
    const rows = await d1<PublicReview & { total: number; average: number | null }>(
      `SELECT id, name, rating, body, reply, created_at,
              COUNT(*) OVER () AS total, AVG(rating) OVER () AS average
       FROM reviews WHERE status = 'approved'
       ORDER BY created_at DESC, id DESC LIMIT ?`,
      [PUBLIC_LIMIT],
    );
    const value: PublicReviews = {
      reviews: rows.map(({ id, name, rating, body, reply, created_at }) => ({ id, name, rating, body, reply, created_at })),
      summary: {
        count: Number(rows[0]?.total ?? 0),
        average: rows[0]?.average == null ? null : Number(rows[0].average),
      },
    };
    kept = { at: Date.now(), value };
    return value;
  } catch (error) {
    // The database is unreachable: a list from the last few minutes is better than none.
    if (kept && Date.now() - kept.at < PUBLIC_STALE_MS) return kept.value;
    throw error;
  }
}

/* ---------- Moderation list ---------- */

export async function listReviews(status: ReviewStatus | "all", limit = 60): Promise<ReviewRow[]> {
  if (storeMode() === "memory") {
    return mem()
      .rows.filter((row) => status === "all" || row.status === status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
      .slice(0, limit);
  }
  if (status === "all") {
    return d1<ReviewRow>("SELECT * FROM reviews ORDER BY created_at DESC, id DESC LIMIT ?", [limit]);
  }
  return d1<ReviewRow>("SELECT * FROM reviews WHERE status = ? ORDER BY created_at DESC, id DESC LIMIT ?", [status, limit]);
}

/* ---------- Writing ---------- */

/**
 * One review per Google account. A second submission replaces the first, drops any reply
 * to the old words, and goes back for moderation, but only once the cooldown has passed:
 * "too_soon" means nothing was changed. The check and the write are one statement, so two
 * requests at the same moment cannot both get through.
 */
export async function upsertReview(review: NewReview): Promise<"created" | "replaced" | "too_soon"> {
  if (storeMode() === "memory") {
    const store = mem();
    const existing = store.rows.find((row) => row.google_sub === review.sub);
    if (existing) {
      if (existing.updated_at > now(-EDIT_COOLDOWN_SECONDS * 1000)) return "too_soon";
      Object.assign(existing, { name: review.name, email: review.email, rating: review.rating, body: review.body, status: "pending", reply: null, updated_at: now() });
      return "replaced";
    }
    store.rows.push({
      id: store.next++,
      google_sub: review.sub,
      name: review.name,
      email: review.email,
      rating: review.rating,
      body: review.body,
      status: "pending",
      reply: null,
      created_at: now(),
      updated_at: now(),
    });
    return "created";
  }
  const [row] = await d1<{ created_at: string; updated_at: string }>(
    `INSERT INTO reviews (google_sub, name, email, rating, body, status)
     VALUES (?, ?, ?, ?, ?, 'pending')
     ON CONFLICT(google_sub) DO UPDATE SET
       name = excluded.name, email = excluded.email, rating = excluded.rating,
       body = excluded.body, status = 'pending', reply = NULL, updated_at = datetime('now')
     WHERE reviews.updated_at <= datetime('now', ?)
     RETURNING created_at, updated_at`,
    [review.sub, review.name, review.email, review.rating, review.body, `-${EDIT_COOLDOWN_SECONDS} seconds`],
  );
  if (!row) return "too_soon";
  forgetPublic();
  return row.updated_at > row.created_at ? "replaced" : "created";
}

export async function setReviewStatus(id: number, status: ReviewStatus): Promise<boolean> {
  if (storeMode() === "memory") {
    const row = mem().rows.find((item) => item.id === id);
    if (!row) return false;
    row.status = status;
    row.updated_at = now();
    return true;
  }
  const rows = await d1<{ id: number }>(
    "UPDATE reviews SET status = ?, updated_at = datetime('now') WHERE id = ? RETURNING id",
    [status, id],
  );
  forgetPublic();
  return rows.length > 0;
}

/** Sets the firm's reply, or removes it when `reply` is empty. The customer's own words cannot be changed. */
export async function setReviewReply(id: number, reply: string): Promise<boolean> {
  if (storeMode() === "memory") {
    const row = mem().rows.find((item) => item.id === id);
    if (row) row.reply = reply || null;
    return Boolean(row);
  }
  const rows = await d1<{ id: number }>("UPDATE reviews SET reply = ? WHERE id = ? RETURNING id", [reply || null, id]);
  forgetPublic();
  return rows.length > 0;
}

export async function deleteReview(id: number): Promise<boolean> {
  if (storeMode() === "memory") {
    const store = mem();
    const before = store.rows.length;
    store.rows = store.rows.filter((row) => row.id !== id);
    return store.rows.length < before;
  }
  const rows = await d1<{ id: number }>("DELETE FROM reviews WHERE id = ? RETURNING id", [id]);
  forgetPublic();
  return rows.length > 0;
}
