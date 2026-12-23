import { createRemoteJWKSet, jwtVerify } from "jose";
import { reviewsConfig } from "./config";

/**
 * Who is signed in. The browser gets an ID token from Google Identity Services and
 * sends it with each request; it is verified here against Google's published keys,
 * this site's client ID and Google's issuer. No session is kept on the server.
 */

export type Reviewer = { sub: string; email: string; name: string };

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function verifyCredential(credential: unknown): Promise<Reviewer | null> {
  if (typeof credential !== "string" || credential.length < 8 || credential.length > 4096) return null;
  const config = reviewsConfig();

  // Local testing only (REVIEWS_DEV_AUTH=1, never in production): "dev:Name:email".
  if (config.devAuth && credential.startsWith("dev:")) {
    const [, name, email] = credential.split(":");
    if (!name || !email || !/^[^@\s]+@[^@\s]+$/.test(email)) return null;
    return { sub: `dev-${email.toLowerCase()}`, email: email.toLowerCase(), name: name.slice(0, 80) };
  }

  if (!config.googleClientId) return null;
  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: config.googleClientId,
    });
    if (payload.email_verified !== true || typeof payload.email !== "string" || typeof payload.sub !== "string") {
      return null;
    }
    const email = payload.email.toLowerCase();
    const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email.split("@")[0];
    return { sub: payload.sub, email, name: name.slice(0, 80) };
  } catch {
    return null;
  }
}

export function isAdmin(reviewer: Reviewer) {
  return reviewsConfig().admins.includes(reviewer.email);
}

/** How a reviewer is shown on the site: first name and last initial, never the email. */
export function publicName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)!.charAt(0).toUpperCase()}.` : parts[0];
}
