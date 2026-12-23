/**
 * Settings for the customer reviews, read from the environment (see .env.example).
 * Server only, apart from NEXT_PUBLIC_GOOGLE_CLIENT_ID, which the browser needs too.
 */
export function reviewsConfig() {
  return {
    /** OAuth client ID of the Google Cloud project used for "Sign in with Google". */
    googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
    /** Cloudflare D1, reached over Cloudflare's HTTP API so it works from any host. */
    d1: {
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID ?? "",
      databaseId: process.env.CLOUDFLARE_D1_DATABASE_ID ?? "",
      token: process.env.CLOUDFLARE_D1_API_TOKEN ?? "",
    },
    /** Google accounts allowed to moderate, comma separated. */
    admins: (process.env.REVIEW_ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
    /**
     * Local testing only: accept a made-up "dev:" sign-in and keep reviews in memory
     * when D1 is not configured. Never active in a production build.
     */
    devAuth: process.env.NODE_ENV !== "production" && process.env.REVIEWS_DEV_AUTH === "1",
  };
}

export function d1Configured() {
  const { d1 } = reviewsConfig();
  return Boolean(d1.accountId && d1.databaseId && d1.token);
}
