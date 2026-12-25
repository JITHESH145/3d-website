/**
 * Settings for the customer reviews, read from the environment (see .env.example).
 * Server only. The browser never imports this file: it is told the one public value it
 * needs, the Google client ID, by GET /api/reviews.
 */
export function reviewsConfig() {
  return {
    /**
     * OAuth client ID of the Google Cloud project used for "Sign in with Google". Public by
     * nature (it is in every sign-in request). Read when a request arrives, so setting it in
     * the host's dashboard is enough; it does not have to be present while the site is built.
     */
    googleClientId: (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim(),
    /** Cloudflare D1 over Cloudflare's HTTP API, used when the Worker has no "DB" binding (lib/d1.ts). */
    d1: {
      accountId: (process.env.CLOUDFLARE_ACCOUNT_ID ?? "").trim(),
      databaseId: (process.env.CLOUDFLARE_D1_DATABASE_ID ?? "").trim(),
      token: (process.env.CLOUDFLARE_D1_API_TOKEN ?? "").trim(),
    },
    /**
     * The key that scrambles visitors' network addresses before they are counted or stored
     * (lib/reviews/guard.ts). Its own setting where there is one; otherwise the D1 token, which
     * is equally secret. With the "DB" binding there is no token, so set VISITOR_HASH_SECRET.
     */
    visitorSecret: (process.env.VISITOR_HASH_SECRET ?? "").trim() || (process.env.CLOUDFLARE_D1_API_TOKEN ?? "").trim(),
    /** Google accounts allowed to moderate, comma separated. Compared in lower case, spaces ignored. */
    admins: (process.env.REVIEW_ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
    /**
     * Local testing only: accept a made-up "dev:" sign-in and keep reviews in memory
     * when D1 is not configured. Never active in a production build: the bundler replaces
     * process.env.NODE_ENV with "production" there, so this is the constant `false` and the
     * code behind it is unreachable whatever the environment says.
     */
    devAuth: process.env.NODE_ENV !== "production" && process.env.REVIEWS_DEV_AUTH === "1",
  };
}

/** True when the three settings for D1's HTTP API are all present. */
export function d1Configured() {
  const { d1 } = reviewsConfig();
  return Boolean(d1.accountId && d1.databaseId && d1.token);
}
