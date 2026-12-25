import { createHmac } from "node:crypto";
import { reviewsConfig } from "./config";

/**
 * Checks shared by the routes that accept writes (app/api/reviews, app/api/enquiries and
 * their admin routes): who is asking, whether the request came from this site's own pages,
 * how much it may send, and how often.
 */

/** Every API answer is JSON that no cache may keep, unless the route says otherwise. */
export function reply(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/* ---------- Who is asking ---------- */

/** An IPv6 visitor holds a whole /64 network, so that is what gets counted, not one address of it. */
function network(address: string) {
  const value = address.trim().toLowerCase().slice(0, 64);
  if (!value.includes(":")) return value;
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value);
  if (mapped) return mapped[1];
  const [head, tail = ""] = value.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = value.includes("::")
    ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right]
    : left;
  return `${groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":")}::/64`;
}

/**
 * The visitor's network address, scrambled with a server secret, so limits work without
 * the address itself being kept. On Cloudflare the first header is set by the edge and a
 * visitor cannot fake it; the second is only read where there is no Cloudflare in front
 * (local development).
 */
export function visitorCode(request: Request) {
  const address =
    request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
  return createHmac("sha256", reviewsConfig().visitorSecret || "development")
    .update(network(address))
    .digest("hex")
    .slice(0, 32);
}

/* ---------- Where the request came from ---------- */

/**
 * True when a browser says the request was started by another site. Our own pages only
 * ever call these routes from the same origin, so anything else is refused: it stops a
 * page elsewhere from making a visitor's browser send an enquiry or a review.
 * Requests with neither header (curl, server scripts) are not browsers and carry no
 * visitor's authority, so they pass and are judged by the other checks.
 */
export function crossSite(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin" && fetchSite !== "none";

  const origin = request.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host.toLowerCase();
  } catch {
    return true; // "null" or malformed
  }
  const own = [
    new URL(request.url).host,
    request.headers.get("host"),
    request.headers.get("x-forwarded-host")?.split(",")[0].trim(),
  ];
  return !own.some((value) => value && value.toLowerCase() === host);
}

/* ---------- How much it may send ---------- */

type JsonBody = { input: Record<string, unknown>; refused?: undefined } | { input?: undefined; refused: Response };

/**
 * Reads a JSON object from the request, or says why not. The media type must be exactly
 * application/json ("text/plain; application/json" is a way round a looser check), and the
 * body is counted as it arrives, so an oversized one is dropped without being held in memory.
 */
export async function readJson(request: Request, maxBytes: number): Promise<JsonBody> {
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return { refused: reply({ error: "Send JSON." }, 415) };
  const tooLong = { refused: reply({ error: "That is too long." }, 413) };
  if (Number(request.headers.get("content-length")) > maxBytes) return tooLong;

  let raw = "";
  const reader = request.body?.getReader();
  if (reader) {
    const decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return tooLong;
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  }

  try {
    const input: unknown = JSON.parse(raw);
    if (input && typeof input === "object" && !Array.isArray(input)) return { input: input as Record<string, unknown> };
  } catch {
    // Falls through to the refusal.
  }
  return { refused: reply({ error: "Send JSON." }, 400) };
}

/* ---------- How often ---------- */

const MAX_KEYS = 5000;
const counters = new Map<string, { count: number; resets: number }>();

/**
 * A first, cheap brake: counts requests per visitor in this server process and says when
 * there have been too many in the window.
 *
 * On Cloudflare Workers each running copy of the site ("isolate") has its own count, and a
 * copy can be replaced at any moment, so this slows a single noisy visitor but is not a
 * guarantee. The limits that must hold are kept in the database (lib/enquiries.ts,
 * lib/reviews/db.ts); a Cloudflare rate-limiting rule is the place for a hard one
 * (docs/security-audit.md).
 */
export function tooMany(bucket: string, visitor: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (counters.size > MAX_KEYS) {
    for (const [key, entry] of counters) if (entry.resets <= now) counters.delete(key);
    if (counters.size > MAX_KEYS) counters.clear();
  }
  const key = `${bucket}:${visitor}`;
  const entry = counters.get(key);
  if (!entry || entry.resets <= now) {
    counters.set(key, { count: 1, resets: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

type EdgeLimiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

/**
 * The hard limit: Cloudflare's own rate limiter, which counts across every running copy of
 * the site in a location. Used when the Worker has a rate-limit binding called "API_LIMITER"
 * (wrangler.jsonc "ratelimits"); without the
 * binding this always answers false and the other limits stand alone. If the limiter itself
 * fails, the request is let through rather than turned away.
 */
export async function edgeLimited(bucket: string, visitor: string) {
  try {
    const context = (globalThis as unknown as Record<symbol, { env?: { API_LIMITER?: EdgeLimiter } } | undefined>)[
      Symbol.for("__cloudflare-context__")
    ];
    const limiter = context?.env?.API_LIMITER;
    if (!limiter || typeof limiter.limit !== "function") return false;
    return !(await limiter.limit({ key: `${bucket}:${visitor}` })).success;
  } catch {
    return false;
  }
}

/** Whether a visitor has already used up a limit, without counting this request. */
export function overLimit(bucket: string, visitor: string, limit: number) {
  const entry = counters.get(`${bucket}:${visitor}`);
  return Boolean(entry && entry.resets > Date.now() && entry.count >= limit);
}

export const MINUTE = 60_000;
