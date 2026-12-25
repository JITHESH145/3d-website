import { connection } from "next/server";
import { cleanText } from "@/lib/clean-text";
import { addEnquiry, overLimit, visitorCode } from "@/lib/enquiries";
import { storeMode } from "@/lib/reviews/db";

/** The contact form. GET says whether enquiries can be saved yet; POST saves one. */

export async function GET() {
  await connection();
  return Response.json({ open: storeMode() !== "none" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (storeMode() === "none") return Response.json({ error: "Enquiries cannot be saved yet." }, { status: 503 });
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "Send JSON." }, { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > 6000) return Response.json({ error: "That is too long." }, { status: 413 });
  let input: Record<string, unknown>;
  try {
    input = JSON.parse(raw) ?? {};
  } catch {
    return Response.json({ error: "Send JSON." }, { status: 400 });
  }

  // A field people never see. Only a robot fills it in, and it is told all went well.
  if (cleanText(input.website)) return Response.json({ ok: true });

  const name = cleanText(input.name).replace(/\s+/g, " ");
  const phone = cleanText(input.phone).replace(/[^\d+]/g, "");
  const plan = cleanText(input.plan);
  const message = cleanText(input.message);
  const digits = phone.replace(/\D/g, "").length;
  if (!name || name.length > 80) return Response.json({ error: "Write your name.", field: "name" }, { status: 400 });
  if (digits < 10 || digits > 15) {
    return Response.json({ error: "Write a phone number with at least 10 digits.", field: "phone" }, { status: 400 });
  }
  if (plan.length > 60 || message.length > 2000) return Response.json({ error: "That message is too long." }, { status: 400 });

  try {
    const visitor = visitorCode(request);
    if (await overLimit(visitor)) {
      return Response.json({ error: "You have sent several enquiries already. Please call us instead." }, { status: 429 });
    }
    await addEnquiry({ name, phone, plan, message, visitor });
    return Response.json({ ok: true });
  } catch (error) {
    // The reason only: never the visitor's name or number.
    console.error("[enquiries] save failed", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "Your enquiry could not be saved. Please call or use WhatsApp." }, { status: 503 });
  }
}
