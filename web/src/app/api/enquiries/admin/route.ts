import { connection } from "next/server";
import { reason } from "@/lib/d1";
import { deleteEnquiry, listEnquiries, setEnquiryStatus } from "@/lib/enquiries";
import { reply } from "@/lib/reviews/guard";
import { readAdminBody, refuseUnlessAdmin } from "@/lib/reviews/moderator";

/**
 * Enquiries, for the admin accounts. GET lists; PATCH { id, status: new | called }; DELETE { id }.
 * Every handler starts with refuseUnlessAdmin: a visitor's name and number are never read
 * before a moderator's Google sign-in has been verified on the server.
 */

const unreachable = (what: string) => (error: unknown) => {
  console.error(`[enquiries] admin ${what} failed:`, reason(error));
  return reply({ error: "The database could not be reached." }, 503);
};
const result = (done: boolean) => (done ? reply({ ok: true }) : reply({ error: "No such enquiry." }, 404));

export async function GET(request: Request) {
  await connection();
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  return listEnquiries().then(
    (rows) =>
      reply({
        enquiries: rows.map(({ id, name, phone, plan, message, status, created_at }) => ({ id, name, phone, plan, message, status, created: created_at })),
      }),
    unreachable("list"),
  );
}

export async function PATCH(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id, status } = await readAdminBody(request);
  if (!id || (status !== "new" && status !== "called")) {
    return reply({ error: "Send an id and a status." }, 400);
  }
  return setEnquiryStatus(id, status).then(result, unreachable("status"));
}

export async function DELETE(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id } = await readAdminBody(request);
  if (!id) return reply({ error: "Send an id." }, 400);
  return deleteEnquiry(id).then(result, unreachable("delete"));
}
