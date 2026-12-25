import { d1, sqlNow } from "./d1";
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
/**
 * Enquiries the form accepts in a day from everyone together. Far above a normal day; it
 * keeps a flood from many addresses from burying the real ones. Once reached, the form
 * tells people to call or use WhatsApp.
 */
const DAILY_LIMIT = 200;
const HOUR = 3_600_000;

const store = globalThis as typeof globalThis & { __enquiries?: { rows: EnquiryRow[]; next: number } };
const mem = () => (store.__enquiries ??= { rows: [], next: 1 });

/**
 * Saves an enquiry unless a limit has been reached; false means it was not saved. The
 * counting and the saving are one statement, so a burst of requests sent together cannot
 * slip past the limit between a check and a write.
 */
export async function addEnquiry(input: Pick<EnquiryRow, "name" | "phone" | "plan" | "message" | "visitor">): Promise<boolean> {
  if (storeMode() === "memory") {
    const rows = mem().rows;
    const hourAgo = sqlNow(-HOUR);
    const dayAgo = sqlNow(-24 * HOUR);
    if (rows.filter((row) => row.visitor === input.visitor && row.created_at > hourAgo).length >= HOURLY_LIMIT) return false;
    if (rows.filter((row) => row.created_at > dayAgo).length >= DAILY_LIMIT) return false;
    rows.push({ ...input, id: mem().next++, status: "new", created_at: sqlNow() });
    return true;
  }
  const saved = await d1<{ id: number }>(
    `INSERT INTO enquiries (name, phone, plan, message, visitor)
     SELECT ?, ?, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM enquiries WHERE visitor = ? AND created_at > datetime('now', '-1 hour')) < CAST(? AS INTEGER)
       AND (SELECT COUNT(*) FROM enquiries WHERE created_at > datetime('now', '-1 day')) < CAST(? AS INTEGER)
     RETURNING id`,
    [input.name, input.phone, input.plan, input.message, input.visitor, input.visitor, HOURLY_LIMIT, DAILY_LIMIT],
  );
  return saved.length > 0;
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
