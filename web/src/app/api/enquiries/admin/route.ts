import { connection } from "next/server";
import { deleteEnquiry, listEnquiries, setEnquiryStatus } from "@/lib/enquiries";
import { readAdminBody, refuseUnlessAdmin } from "@/lib/reviews/moderator";

/** Enquiries, for the admin accounts. GET lists; PATCH { id, status: new | called }; DELETE { id }. */

const unreachable = () => Response.json({ error: "The database could not be reached." }, { status: 503 });
const result = (done: boolean) =>
  done ? Response.json({ ok: true }) : Response.json({ error: "No such enquiry." }, { status: 404 });

export async function GET(request: Request) {
  await connection();
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  try {
    const rows = await listEnquiries();
    return Response.json(
      {
        enquiries: rows.map(({ id, name, phone, plan, message, status, created_at }) => ({ id, name, phone, plan, message, status, created: created_at })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return unreachable();
  }
}

export async function PATCH(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id, status } = await readAdminBody(request);
  if (!id || (status !== "new" && status !== "called")) {
    return Response.json({ error: "Send an id and a status." }, { status: 400 });
  }
  return setEnquiryStatus(id, status).then(result, unreachable);
}

export async function DELETE(request: Request) {
  const refused = await refuseUnlessAdmin(request);
  if (refused) return refused;
  const { id } = await readAdminBody(request);
  if (!id) return Response.json({ error: "Send an id." }, { status: 400 });
  return deleteEnquiry(id).then(result, unreachable);
}
