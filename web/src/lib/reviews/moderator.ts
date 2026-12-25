import { isAdmin, verifyCredential } from "./auth";
import { storeMode } from "./db";

/** The check every admin request goes through: a verified Google sign-in, on the admin list, with a database to work on. */
export async function refuseUnlessAdmin(request: Request): Promise<Response | null> {
  const header = request.headers.get("authorization") ?? "";
  const reviewer = await verifyCredential(header.startsWith("Bearer ") ? header.slice(7) : "");
  if (!reviewer) return Response.json({ error: "Sign in again." }, { status: 401 });
  if (!isAdmin(reviewer)) return Response.json({ error: "This account cannot use the admin area." }, { status: 403 });
  if (storeMode() === "none") return Response.json({ error: "The database is not configured." }, { status: 503 });
  return null;
}

/** The JSON body of an admin request, with its id checked. */
export async function readAdminBody(request: Request) {
  const input = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(input?.id);
  return { ...input, id: Number.isInteger(id) && id > 0 ? id : null } as { id: number | null; [key: string]: unknown };
}
