import { isAdmin, verifyCredential } from "./auth";
import { storeMode } from "./db";
import { MINUTE, overLimit, readJson, reply, tooMany, visitorCode } from "./guard";

const REFUSALS = 30;

/**
 * The check every admin request goes through, on the server, before anything is read or
 * changed: a verified Google sign-in, on the admin list, with a database to work on.
 * The admin page itself is only a shell; it holds no data until these routes answer.
 */
export async function refuseUnlessAdmin(request: Request): Promise<Response | null> {
  // Thirty refusals in ten minutes from one visitor, then their tokens are not even looked at.
  const visitor = visitorCode(request);
  if (overLimit("admin-refused", visitor, REFUSALS)) return reply({ error: "Too many attempts. Try again later." }, 429);
  const refuse = (body: { error: string }, status: number) => {
    tooMany("admin-refused", visitor, REFUSALS, 10 * MINUTE);
    return reply(body, status);
  };

  const header = request.headers.get("authorization") ?? "";
  const reviewer = await verifyCredential(header.startsWith("Bearer ") ? header.slice(7) : "");
  if (!reviewer) return refuse({ error: "Sign in again." }, 401);
  if (!isAdmin(reviewer)) return refuse({ error: "This account cannot use the admin area." }, 403);
  if (storeMode() === "none") return reply({ error: "The database is not configured." }, 503);
  return null;
}

/** The JSON body of an admin request, with its id checked. */
export async function readAdminBody(request: Request) {
  const { input } = await readJson(request, 4000);
  const id = input?.id;
  return { ...input, id: typeof id === "number" && Number.isInteger(id) && id > 0 ? id : null } as { id: number | null; [key: string]: unknown };
}
