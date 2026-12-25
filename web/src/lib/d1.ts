import { reviewsConfig } from "./reviews/config";

/** Runs one statement on Cloudflare D1 through its HTTP API. Server only. */
export async function d1<T>(sql: string, params: unknown[] = []): Promise<T[]> {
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

/** "2026-12-25 11:04:00", the form SQLite's datetime('now') writes. */
export const sqlNow = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString().replace("T", " ").slice(0, 19);
