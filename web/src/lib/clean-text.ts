/**
 * Plain text only, for anything a visitor or a moderator types (imported by the routes in
 * app/api and by lib/reviews/auth.ts).
 *
 * Removed: control characters, the byte-order mark, and the Unicode characters that reorder
 * text on screen (the "bidi" overrides and isolates), which can make a sentence read as
 * something other than what was stored. Runs of blank lines are collapsed.
 *
 * Kept on purpose: the zero-width joiner and non-joiner (U+200C, U+200D). Malayalam needs them.
 */
export function cleanText(value: unknown) {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The same, on one line: for names and other short fields. */
export function cleanLine(value: unknown) {
  return cleanText(value).replace(/\s+/g, " ");
}
