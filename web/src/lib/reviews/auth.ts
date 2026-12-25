import { createRemoteJWKSet, jwtVerify } from "jose";
import { cleanLine } from "@/lib/clean-text";
import { reviewsConfig } from "./config";

/**
 * Who is signed in. The browser gets an ID token from Google Identity Services and
 * sends it with each request; it is verified here against Google's published keys,
 * this site's client ID and Google's issuer. No session is kept on the server and no
 * cookie is set: without the token in the request there is nothing to act on, which is
 * also why another site cannot ride on a visitor's sign-in.
 */

export type Reviewer = {
  sub: string;
  email: string;
  name: string;
  /**
   * True when Google itself runs the mailbox (Gmail, or a Google Workspace domain). Only
   * then is the email address a safe way to recognise an administrator: for any other
   * address Google checked it once, and the mailbox may have changed hands since.
   */
  googleHosted: boolean;
};

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function verifyCredential(credential: unknown): Promise<Reviewer | null> {
  if (typeof credential !== "string" || credential.length < 8 || credential.length > 4096) return null;
  const config = reviewsConfig();

  // Local testing only (REVIEWS_DEV_AUTH=1, never in production): "dev:Name:email".
  if (config.devAuth && credential.startsWith("dev:")) {
    const [, name, email] = credential.split(":");
    if (!name || !email || !/^[^@\s]+@[^@\s]+$/.test(email)) return null;
    return { sub: `dev-${email.toLowerCase()}`, email: email.toLowerCase(), name: cleanLine(name).slice(0, 80), googleHosted: true };
  }

  if (!config.googleClientId) return null;
  try {
    // Signature (Google's keys, RS256 only), issuer, audience (this site's client ID, so a
    // token issued to any other site is refused) and expiry are all checked by jwtVerify.
    const { payload } = await jwtVerify(credential, googleKeys, {
      algorithms: ["RS256"],
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: config.googleClientId,
      requiredClaims: ["exp", "iat", "sub", "email"],
      clockTolerance: 10,
    });
    if (payload.email_verified !== true || typeof payload.email !== "string" || typeof payload.sub !== "string" || !payload.sub) {
      return null;
    }
    const email = payload.email.trim().toLowerCase();
    // No name on the account: say "Customer" rather than show part of the email address.
    const name = cleanLine(payload.name) || "Customer";
    const googleHosted = /@(gmail|googlemail)\.com$/.test(email) || (typeof payload.hd === "string" && payload.hd.length > 0);
    return { sub: payload.sub, email, name: name.slice(0, 80), googleHosted };
  } catch {
    return null;
  }
}

/** On the admin list (REVIEW_ADMIN_EMAILS), with a mailbox Google vouches for. */
export function isAdmin(reviewer: Reviewer) {
  return reviewer.googleHosted && reviewsConfig().admins.includes(reviewer.email);
}

/** How a reviewer is shown on the site: first name and last initial, never the email. */
export function publicName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  // Some accounts carry the email address as their name; that never goes on the site.
  if (!parts.length || name.includes("@")) return "Customer";
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)!.charAt(0).toUpperCase()}.` : parts[0];
}
