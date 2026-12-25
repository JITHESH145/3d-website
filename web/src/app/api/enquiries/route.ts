import { connection } from "next/server";
import { cleanLine, cleanText } from "@/lib/clean-text";
import { reason } from "@/lib/d1";
import { addEnquiry } from "@/lib/enquiries";
import { storeMode } from "@/lib/reviews/db";
import { crossSite, edgeLimited, MINUTE, readJson, reply, tooMany, visitorCode } from "@/lib/reviews/guard";

/** The contact form. GET says whether enquiries can be saved yet; POST saves one. */

export async function GET() {
  await connection();
  return reply({ open: storeMode() !== "none" });
}

export async function POST(request: Request) {
  if (storeMode() === "none") return reply({ error: "Enquiries cannot be saved yet." }, 503);
  if (crossSite(request)) return reply({ error: "Send your enquiry from our website, or call us." }, 403);
  const visitor = visitorCode(request);
  const busy = () => reply({ error: "You have sent several enquiries already. Please call us instead." }, 429);
  if (tooMany("enquiry", visitor, 20, 10 * MINUTE) || (await edgeLimited("enquiry", visitor))) return busy();

  const { input, refused } = await readJson(request, 8000);
  if (refused) return refused;

  // A field people never see. Only a robot fills it in, and it is told all went well.
  if (cleanText(input.check)) return reply({ ok: true });

  const name = cleanLine(input.name);
  const phone = cleanText(input.phone).replace(/[^\d+]/g, "");
  const plan = cleanLine(input.plan);
  const message = cleanText(input.message);
  const digits = phone.replace(/\D/g, "").length;
  if (!name || name.length > 80) return reply({ error: "Write your name.", field: "name" }, 400);
  if (digits < 10 || digits > 15 || phone.length > 16) {
    return reply({ error: "Write a phone number with at least 10 digits.", field: "phone" }, 400);
  }
  if (plan.length > 60 || message.length > 2000) return reply({ error: "That message is too long." }, 400);

  try {
    return (await addEnquiry({ name, phone, plan, message, visitor })) ? reply({ ok: true }) : busy();
  } catch (error) {
    // The reason only: never the visitor's name or number.
    console.error("[enquiries] save failed:", reason(error));
    return reply({ error: "Your enquiry could not be saved. Please call or use WhatsApp." }, 503);
  }
}
