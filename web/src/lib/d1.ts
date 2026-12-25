import { d1Configured, reviewsConfig } from "./reviews/config";

/**
 * Cloudflare D1, for the reviews and the enquiries. Server only.
 *
 * Two ways in, tried in this order:
 *  1. A D1 binding called "DB" on the Worker (wrangler.jsonc "d1_databases"). No token is
 *     stored anywhere, queries do not leave Cloudflare's network, and Cloudflare's API
 *     request limit does not apply. This is the one to use in production.
 *  2. Cloudflare's HTTP API with an API token (CLOUDFLARE_* in .env.example). Works from any
 *     host, but every query is a call to api.cloudflare.com, which allows about 1,200 calls
 *     in five minutes for the whole account.
 *
 * Every statement goes through here with its values passed separately (`params`), never
 * pasted into the SQL text.
 */

type D1Binding = {
  prepare(sql: string): { bind(...values: unknown[]): { all<T>(): Promise<{ results?: T[] }> } };
};

/** How long one HTTP query may take before it is given up. */
const TIMEOUT_MS = 8000;

/** The Worker's "DB" binding, where OpenNext keeps the Cloudflare context; null anywhere else. */
function binding(): D1Binding | null {
  try {
    const context = (globalThis as unknown as Record<symbol, { env?: { DB?: D1Binding } } | undefined>)[
      Symbol.for("__cloudflare-context__")
    ];
    const db = context?.env?.DB;
    return db && typeof db.prepare === "function" ? db : null;
  } catch {
    return null;
  }
}

/**
 * True when there is a database to talk to, by either way, and a secret to scramble
 * visitors' addresses with. Without that secret (the "DB" binding set up, VISITOR_HASH_SECRET
 * forgotten) the stored codes could be undone by anyone who reads this file, so the site
 * behaves as if the database were not set up: reviews stay closed and the form uses WhatsApp.
 */
export function d1Available() {
  if (binding() === null && !d1Configured()) return false;
  return process.env.NODE_ENV !== "production" || Boolean(reviewsConfig().visitorSecret);
}

/** Runs one statement and returns its rows. */
export async function d1<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = binding();
  if (db) {
    const { results } = await db.prepare(sql).bind(...params).all<T>();
    return results ?? [];
  }

  const { accountId, databaseId, token } = reviewsConfig().d1;
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/d1/database/${encodeURIComponent(databaseId)}/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql, params }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  const json = (await response.json().catch(() => null)) as
    | { success?: boolean; errors?: unknown; result?: { results?: T[] }[] }
    | null;
  if (!response.ok || !json?.success) {
    // For the server log only. Cloudflare's error text names the fault, never the token.
    throw new Error(`D1 query failed (${response.status}): ${JSON.stringify(json?.errors ?? null).slice(0, 300)}`);
  }
  return json.result?.[0]?.results ?? [];
}

/** "2026-12-25 11:04:00", the form SQLite's datetime('now') writes. */
export const sqlNow = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString().replace("T", " ").slice(0, 19);

/** What to write in the server log about a failure: the reason, never a visitor's details. */
export const reason = (error: unknown) => (error instanceof Error ? error.message : "unknown error");
