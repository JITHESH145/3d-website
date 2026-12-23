import { d1Configured, reviewsConfig } from "./config";

/**
 * Review storage: Cloudflare D1 through its HTTP API (schema in db/schema.sql).
 * During local development without D1 credentials, an in-memory store stands in so
 * the flow can be tried; it is never used by a production build.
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
  created_at: string;
  updated_at: string;
};

export type NewReview = { sub: string; name: string; email: string; rating: number; body: string };

export function storeMode(): "d1" | "memory" | "none" {
  if (d1Configured()) return "d1";
  if (process.env.NODE_ENV !== "production" && reviewsConfig().devAuth) return "memory";
  return "none";
}

/* ---------- D1 over HTTP ---------- */

async function d1<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const { accountId, databaseId, token } = reviewsConfig().d1;
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql, params }),
      cache: "no-store",
    },
  );
  const json = (await response.json().catch(() => null)) as
    | { success?: boolean; errors?: unknown; result?: { results?: T[] }[] }
    | null;
  if (!response.ok || !json?.success) {
    throw new Error(`D1 query failed (${response.status}): ${JSON.stringify(json?.errors ?? null)}`);
  }
  return json.result?.[0]?.results ?? [];
}

/* ---------- Development store ---------- */

const memory = globalThis as typeof globalThis & { __reviews?: { rows: ReviewRow[]; next: number } };
const mem = () => (memory.__reviews ??= { rows: [], next: 1 });
const now = () => new Date().toISOString().replace("T", " ").slice(0, 19);

/* ---------- Queries ---------- */

export async function listReviews(status: ReviewStatus | "all", limit = 60): Promise<ReviewRow[]> {
  if (storeMode() === "memory") {
    return mem()
      .rows.filter((row) => status === "all" || row.status === status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit);
  }
  if (status === "all") {
    return d1<ReviewRow>("SELECT * FROM reviews ORDER BY created_at DESC LIMIT ?", [limit]);
  }
  return d1<ReviewRow>("SELECT * FROM reviews WHERE status = ? ORDER BY created_at DESC LIMIT ?", [status, limit]);
}

export async function reviewSummary(): Promise<{ count: number; average: number | null }> {
  if (storeMode() === "memory") {
    const approved = mem().rows.filter((row) => row.status === "approved");
    const sum = approved.reduce((total, row) => total + row.rating, 0);
    return { count: approved.length, average: approved.length ? sum / approved.length : null };
  }
  const [row] = await d1<{ count: number; average: number | null }>(
    "SELECT COUNT(*) AS count, AVG(rating) AS average FROM reviews WHERE status = 'approved'",
  );
  return { count: Number(row?.count ?? 0), average: row?.average == null ? null : Number(row.average) };
}

/** One review per Google account: a second submission replaces the first and goes back for moderation. */
export async function upsertReview(review: NewReview): Promise<ReviewRow> {
  if (storeMode() === "memory") {
    const store = mem();
    const existing = store.rows.find((row) => row.google_sub === review.sub);
    if (existing) {
      Object.assign(existing, { name: review.name, email: review.email, rating: review.rating, body: review.body, status: "pending", updated_at: now() });
      return existing;
    }
    const row: ReviewRow = {
      id: store.next++,
      google_sub: review.sub,
      name: review.name,
      email: review.email,
      rating: review.rating,
      body: review.body,
      status: "pending",
      created_at: now(),
      updated_at: now(),
    };
    store.rows.push(row);
    return row;
  }
  const [row] = await d1<ReviewRow>(
    `INSERT INTO reviews (google_sub, name, email, rating, body, status)
     VALUES (?, ?, ?, ?, ?, 'pending')
     ON CONFLICT(google_sub) DO UPDATE SET
       name = excluded.name, email = excluded.email, rating = excluded.rating,
       body = excluded.body, status = 'pending', updated_at = datetime('now')
     RETURNING *`,
    [review.sub, review.name, review.email, review.rating, review.body],
  );
  return row;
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
  return rows.length > 0;
}
