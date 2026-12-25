import { createHmac } from "node:crypto";
import { d1, sqlNow } from "./d1";
import { reviewsConfig } from "./reviews/config";
import { storeMode } from "./reviews/db";

/** Enquiries from the contact form, in the same D1 database as the reviews (db/schema.sql). */

export type EnquiryStatus = "new" | "called";
export type EnquiryRow = {
  id: number;
  name: string;
  phone: string;
  plan: string;
  message: string;
  status: EnquiryStatus;
  visitor: string;
  created_at: string;
};

/** Enquiries one visitor may send in an hour. */
const HOURLY_LIMIT = 5;
const HOUR = 3_600_000;

const store = globalThis as typeof globalThis & { __enquiries?: { rows: EnquiryRow[]; next: number } };
const mem = () => (store.__enquiries ??= { rows: [], next: 1 });

/** The visitor's address, scrambled with a server secret, so the limit works without keeping the address itself. */
export function visitorCode(request: Request) {
  // Cloudflare sets the first header itself; a visitor can fake the second there.
  const address =
    request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", reviewsConfig().d1.token || "development").update(address).digest("hex").slice(0, 32);
}

export async function overLimit(visitor: string): Promise<boolean> {
  const since = sqlNow(-HOUR);
  if (storeMode() === "memory") {
    return mem().rows.filter((row) => row.visitor === visitor && row.created_at > since).length >= HOURLY_LIMIT;
  }
  const [row] = await d1<{ count: number }>("SELECT COUNT(*) AS count FROM enquiries WHERE visitor = ? AND created_at > ?", [visitor, since]);
  return Number(row?.count ?? 0) >= HOURLY_LIMIT;
}

export async function addEnquiry(input: Pick<EnquiryRow, "name" | "phone" | "plan" | "message" | "visitor">) {
  if (storeMode() === "memory") {
    mem().rows.push({ ...input, id: mem().next++, status: "new", created_at: sqlNow() });
    return;
  }
  await d1("INSERT INTO enquiries (name, phone, plan, message, visitor) VALUES (?, ?, ?, ?, ?)", [
    input.name,
    input.phone,
    input.plan,
    input.message,
    input.visitor,
  ]);
}

export async function listEnquiries(limit = 200): Promise<EnquiryRow[]> {
  if (storeMode() === "memory") return [...mem().rows].reverse().slice(0, limit);
  return d1<EnquiryRow>("SELECT * FROM enquiries ORDER BY id DESC LIMIT ?", [limit]);
}

export async function setEnquiryStatus(id: number, status: EnquiryStatus): Promise<boolean> {
  if (storeMode() === "memory") {
    const row = mem().rows.find((item) => item.id === id);
    if (row) row.status = status;
    return Boolean(row);
  }
  return (await d1("UPDATE enquiries SET status = ? WHERE id = ? RETURNING id", [status, id])).length > 0;
}

export async function deleteEnquiry(id: number): Promise<boolean> {
  if (storeMode() === "memory") {
    const before = mem().rows.length;
    mem().rows = mem().rows.filter((row) => row.id !== id);
    return mem().rows.length < before;
  }
  return (await d1("DELETE FROM enquiries WHERE id = ? RETURNING id", [id])).length > 0;
}
