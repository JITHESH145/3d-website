# Reviews and enquiries: setup guide

For the developer. It covers the configuration outside the code that makes customer
reviews, the contact form's saved enquiries and the `/admin` moderation area work in
production.

Written 2026-12-26 from the code as it stood that day. `src/lib/reviews/`, `src/lib/d1.ts`
and the API routes were being hardened by another change on the same day and were not
committed when this was written, so check file and function names against the
repository if anything here does not match. Limits and prices were read from the
vendors' pages on 2026-12-26; sources are numbered and listed at the end.

**State of the live site on 2026-12-26:** `https://3d-website.jitheshps559.workers.dev/api/reviews`
answered `{"open":false,"signIn":null,…}` and `/api/enquiries` answered `{"open":false}`.
Nothing below has been configured yet. Until it is, the reviews section shows its empty
state with no "Write a review" button, and the contact form hands the enquiry to
WhatsApp.

Never put a real secret in this file, in Git, or in a chat. Placeholders look like
`<this>`.

## Already implemented in the code

You do not build any of this. You only supply the settings it reads.

- **Sign-in in the browser.** `src/lib/reviews/google-client.ts` loads Google Identity
  Services when someone chooses to write a review or opens `/admin`, and draws Google's
  own button. Popup mode with a JavaScript callback.
- **Token check on the server.** `verifyCredential` in `src/lib/reviews/auth.ts` verifies
  the Google ID token with `jose`: signature against Google's keys, RS256 only, issuer,
  audience (this site's client ID), expiry, and `email_verified`.
- **Public API.** `src/app/api/reviews/route.ts`: `GET` returns approved reviews, the
  average, whether reviews are open, and the Google client ID for the browser. `POST`
  saves a review as `pending`. One review per Google account; a second one replaces the
  first after a two-minute wait, drops any reply and goes back for moderation. 20 to
  1,200 characters, no web links.
- **Enquiries.** `src/app/api/enquiries/route.ts` and `src/lib/enquiries.ts`: saves name,
  phone, plan and message. A hidden trap field, five an hour per visitor, 200 a day in
  total.
- **Admin API.** `src/app/api/reviews/admin/route.ts` and
  `src/app/api/enquiries/admin/route.ts`. Every handler starts with `refuseUnlessAdmin`
  (`src/lib/reviews/moderator.ts`): a verified Google token in the `Authorization`
  header, from a Gmail or Google Workspace account, whose address is in
  `REVIEW_ADMIN_EMAILS`.
- **Admin page.** `/admin` redirects to `/admin/reviews`
  (`src/app/admin/reviews/reviews-admin.tsx`). Not linked from the site, marked noindex.
  Its protection is the server check above, not the address.
- **Storage.** `src/lib/d1.ts` talks to Cloudflare D1 in one of two ways, tried in this
  order: a D1 binding named `DB` on the Worker, or Cloudflare's HTTP API with an API
  token.
- **Schema.** `db/schema.sql`: tables `reviews` and `enquiries`, with indexes.
- **Request guards.** `src/lib/reviews/guard.ts`: same-origin check, body size limits,
  per-visitor attempt limits.
- **Local test mode.** `REVIEWS_DEV_AUTH=1` gives a made-up sign-in and an in-memory
  store. It is ignored by a production build.
- **Deploy settings.** `wrangler.jsonc` has `keep_vars: true`, so variables set in the
  Cloudflare dashboard survive a deploy.

## You must configure this by hand

| # | What | Where |
| --- | --- | --- |
| 1 | A Google Cloud project with an OAuth client of type "Web application" | Google Cloud console (section 2) |
| 2 | A D1 database | **Done 2026-12-26:** `futurenest`, Asia-Pacific, in the account that holds the Worker |
| 3 | The two tables | **Done 2026-12-26:** `db/schema.sql` applied; `reviews`, `enquiries` and three indexes present, both empty |
| 4 | How the Worker reaches D1: the `DB` binding, or three variables for the HTTP API | **Done 2026-12-26:** the `DB` binding is in `wrangler.jsonc` (route A). Still needed: the `VISITOR_HASH_SECRET` secret (section 7); until it is set the site treats the database as absent |
| 5 | The Google client ID and the admin list | The Worker's settings and build settings (sections 6, 7) |
| 6 | A deploy, then the checks in section 12 | Workers Builds |

## 1. Accounts and services required

| Service | Needed for | Plan | Who should own it |
| --- | --- | --- | --- |
| Cloudflare account with Workers | Running the site (already in use) | Workers Free | The client in the end; see `admin-dashboard-plan.md`, section 15 |
| Cloudflare D1 | Reviews and enquiries | Included in Workers Free [3] | Same account as the Worker |
| Google Cloud project | The OAuth client ID for "Sign in with Google" | No billing account is needed to create an OAuth client (**not verified** on a pricing page) | The client's Google account as Owner, the developer added |
| A Google account for each moderator | Signing in to `/admin` | Any Gmail or Google Workspace account | Each person, individually |
| GitHub repository connected to Workers Builds | Deploying (already in use: `JITHESH145/3d-website`) | — | See the plan, section 15 |

Not needed: a Google client secret, a billing account for Google, R2, KV, a custom
domain, or any paid Cloudflare plan.

## 2. Authentication provider setup: Google Cloud OAuth client

Google's own guide is [8]. Menu names below are the ones it uses on 2026-12-26.

1. Sign in to <https://console.cloud.google.com/> with the account that should own the
   project. Create a project, for example "Future Nest website", or select the existing
   one.
2. Open **Google Auth Platform → Branding**. Fill in the app name (the firm's name), the
   user support email and the developer contact email. Save. A logo, home page link and
   privacy policy link are optional for sign-in to work; if you add links they must be on
   a domain listed under authorised domains [8].
3. Open **Google Auth Platform → Audience**. User type: **External** (any Google account
   may sign in) [11]. Set the publishing status to **In production**. This app asks only
   for the default scopes (`openid`, `email`, `profile`), which Google says are enough for
   sign-in [8]. Whether those scopes ever need Google's verification review was **not
   verified** from the pages read; Google's help says verification is not mandatory for
   apps that use only non-sensitive scopes and show no logo [12].
4. Open **Google Auth Platform → Data access**. Add nothing. The defaults are what the
   code uses.
5. Open **Google Auth Platform → Clients → Create client**.
   - Application type: **Web application**.
   - Name: for example "Future Nest website".
   - **Authorised JavaScript origins.** Add each of these as its own entry:

     | Origin | When |
     | --- | --- |
     | `https://3d-website.jitheshps559.workers.dev` | Now. The live address. |
     | `http://localhost:3210` | Now. Local development. |
     | `http://localhost` | Now. Google's guide says to add both this and the address with the port for local testing [8]. |
     | `https://future-nest.in` | Only once the domain is registered and serving the site. It is still unconfirmed; a note in `src/content/site.ts` says it was not registered when checked on 2026-12-26. |
     | `https://www.future-nest.in` | Only if the `www` address will also serve the site. |

     An origin is the scheme and host, plus the port if there is one. No path, no trailing
     slash, no wildcard [8]. `http` and `https` are different origins.
   - **Authorised redirect URIs.** Leave empty (section 5).
   - Create. Copy the **Client ID**. It ends in `.apps.googleusercontent.com`.
6. Google also shows a client secret. This site never uses it. Do not copy it anywhere.

Notes:

- The client ID is public. It is sent to every browser by `GET /api/reviews` and appears
  in every sign-in request. It still belongs in settings, not in the code, so it can
  change without an edit.
- A build from a branch other than production gets its own preview address on a different
  host. Sign-in will not work there unless that exact origin is added too.
- Google's guide recommends the `Referrer-Policy: strict-origin-when-cross-origin`
  header [8]. The site already sends it (`next.config.ts`, `public/_headers`).
- The site sends no Content-Security-Policy today. If one is added later it must allow
  `https://accounts.google.com/gsi/client` (script), `https://accounts.google.com/gsi/`
  (frames and connections) and `https://accounts.google.com/gsi/style` (styles) [8].

## 3. Database setup: create the D1 database

Use the Cloudflare account the Worker `3d-website` is in. The database name below is an
example; any name works.

With Wrangler, from the `web/` folder:

```sh
npx wrangler login
npx wrangler d1 create futurenest
```

The command prints the `database_id` [5]. If it offers to add the binding to the config
file for you, answer according to the route you pick in section 7.

Or in the dashboard: **Workers & Pages → D1 SQL database → Create Database**, give it the
name, optionally a location hint, **Create** [5].

Write down two values:

- **Database ID.** Printed by `wrangler d1 create`; also listed by `npx wrangler d1 list`.
- **Account ID.** Printed by `npx wrangler whoami`.

Neither is a secret, but neither belongs in public text.

For local work against real Google sign-in, create a second database (for example
`futurenest-dev`) the same way, so test reviews never reach the production one. The Free
plan allows 10 databases [4].

## 4. Schema and migrations

There is one schema file, `db/schema.sql`, and no migration system yet. Apply it once to
each database, from `web/`:

```sh
npx wrangler d1 execute futurenest --remote --file=db/schema.sql
```

Wrangler asks you to confirm before it runs against the remote database [5]. Or paste the
file's contents into the database's **Console** tab in the dashboard and press
**Execute** [5].

Check it:

```sh
npx wrangler d1 execute futurenest --remote --command="SELECT name FROM sqlite_master WHERE type IN ('table','index') ORDER BY name"
```

Expect `reviews`, `enquiries`, and the indexes `reviews_status_created`,
`enquiries_visitor_created` and `enquiries_created`.

Things to know:

- Every statement is `CREATE … IF NOT EXISTS`. Running the file again is safe and changes
  nothing. That also means it will not alter a table that already exists; a later change
  to a column needs its own `ALTER TABLE` statement.
- When the schema next changes, move to numbered migration files and
  `wrangler d1 migrations apply`, which records what has been applied in a
  `d1_migrations` table [6]. The admin dashboard plan assumes that.
- D1 keeps its own history: any minute in the last 7 days on the Free plan can be
  restored with `wrangler d1 time-travel restore` [4][7]. A full copy at any time:
  `npx wrangler d1 export futurenest --remote --output=futurenest-backup.sql` [13].

## 5. Redirect and callback URLs

**This implementation needs none.**

What it does:

- `renderGoogleButton` in `src/lib/reviews/google-client.ts` initialises Google Identity
  Services with `ux_mode: "popup"`, a JavaScript `callback`, and
  `use_fedcm_for_button: true`.
- Google returns the ID token to that callback in the page. The page sends it to this
  site's own API: in the JSON body for `POST /api/reviews`, and as
  `Authorization: Bearer <token>` for the admin routes.
- The server verifies the token and keeps nothing. No session, no cookie.

So:

| Setting | Needed? | Why |
| --- | --- | --- |
| Authorised JavaScript origins | **Yes**, exact | Google refuses to issue a token to a page on an origin that is not listed |
| Authorised redirect URIs | No | Only used when credentials are returned by redirect to an endpoint you host [8]. Google's reference says `login_uri` is "only used when `ux_mode: "redirect"` is set" [10], and the code does not set it |
| Client secret | No | There is no code exchange on the server |
| A callback route in the app | No | None exists and none is needed |
| `g_csrf_token` check | No | That applies when Google posts the credential to your server [9], which never happens here |

The Worker does make one outbound request for sign-in: it fetches Google's public keys
from `https://www.googleapis.com/oauth2/v3/certs` (`auth.ts`). Nothing needs configuring
for that.

One consequence to know: Google's ID token lasts one hour [10], and the admin page holds
it in memory only. A moderator is asked to sign in again after an hour, and after
reloading the page.

## 6. Required environment variables

Names are exactly as the code reads them. All are read in `src/lib/reviews/config.ts`
unless stated.

| Variable | What it is | Used by | Secret? | Needed when |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | The OAuth client ID from section 2 | `auth.ts` as the token's required audience; `api/reviews/route.ts` sends it to the browser as `clientId` | No. Public by nature | Always |
| `REVIEW_ADMIN_EMAILS` | Google accounts allowed into `/admin`, comma separated. Compared in lower case. Must be Gmail or Google Workspace addresses: `isAdmin` in `auth.ts` refuses any other mailbox | `auth.ts` → `moderator.ts` | Not a credential, but it is personal data. A plain text variable is fine | Always |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account that holds the database | `src/lib/d1.ts`, HTTP route | No | HTTP route only |
| `CLOUDFLARE_D1_DATABASE_ID` | The database ID from section 3 | `src/lib/d1.ts`, HTTP route | No | HTTP route only |
| `CLOUDFLARE_D1_API_TOKEN` | A Cloudflare API token with D1 edit permission | `src/lib/d1.ts` as the bearer token | **Yes** | HTTP route only |
| `VISITOR_HASH_SECRET` | A long random string that keys the scrambling of visitors' network addresses | `visitorCode` in `src/lib/reviews/guard.ts` | **Yes** | Always on the binding route; optional on the HTTP route, where the D1 token is used instead |
| `REVIEWS_DEV_AUTH` | `1` turns on the made-up sign-in and the in-memory store | `config.ts`, `db.ts` | No | Local only. Ignored when `NODE_ENV` is `production`. Never set it in Cloudflare |
| `NEXT_PUBLIC_SITE_URL` | The site's public address, for links, sitemap and share pictures | `src/content/site.ts` | No | Optional. Not part of reviews; listed because it is set in the same place. Build time only |

Rules the code applies:

- Reviews are "open" only when there is a database to talk to **and** a client ID
  (`signInMode` in `api/reviews/route.ts`). The enquiry form saves only when there is a
  database (`storeMode` in `src/lib/reviews/db.ts`).
- "A database to talk to" means the `DB` binding exists, or all three `CLOUDFLARE_*`
  variables are set (`d1Available` in `src/lib/d1.ts`).
- With no admin in `REVIEW_ADMIN_EMAILS`, nobody can moderate and reviews wait forever.

### `NEXT_PUBLIC_` and build time

`NEXT_PUBLIC_GOOGLE_CLIENT_ID` is now read only on the server; the browser gets the value
from `GET /api/reviews`. Next.js still treats the name specially: if the variable exists
**when the site is built**, every reference to it is replaced with that value in the
built code (Next.js docs, `node_modules/next/dist/docs/app/guides/environment-variables.md`).
If it does not exist at build time, the reference stays and the Worker reads its runtime
variable.

Practical rule: **set it in both places, with the same value** (section 7). Then it works
however the build behaves, and changing it means changing both and deploying again. If
the two differ, the build-time value wins.

`NEXT_PUBLIC_SITE_URL` is used by prebuilt pages, so only the build-time value matters.

### The visitor code key

`visitorCode` (`src/lib/reviews/guard.ts`) scrambles a visitor's network address before it
is counted or stored. Its key is `VISITOR_HASH_SECRET`; when that is empty it falls back to
`CLOUDFLARE_D1_API_TOKEN`. The fixed word `development` is used only on a developer's machine.

On the binding route there is no API token, so **set `VISITOR_HASH_SECRET`** as a secret:
a long random string, generated with `openssl rand -hex 32`. Until it is set, the live site
behaves as if the database were not connected (`d1Available` in `src/lib/d1.ts`): reviews
stay closed and the contact form opens WhatsApp. If the binding is in place and reviews
still say they are not open, this is the first thing to check. Changing the value later
only resets the hourly counts.

## 7. Cloudflare bindings and secrets

### Choose how the Worker reaches D1

| | Route A: `DB` binding | Route B: HTTP API |
| --- | --- | --- |
| What to change | One entry in `wrangler.jsonc` (a file change, committed) | Three variables in the dashboard, no file change |
| Credential stored | None | An API token with write access to D1 |
| Request limit | D1's own [4] | Also Cloudflare's API limit: 1,200 requests in five minutes per user, shared with the dashboard and Wrangler; when exceeded, all API calls are blocked for five minutes [14] |
| Works outside Cloudflare | No | Yes, from any host |
| Recommended for production | **Yes** | As a stopgap, or for local development |

`src/lib/d1.ts` uses the binding when it is present and the HTTP API otherwise.
Cloudflare describes the binding as the way to query from a Worker and the REST API as
mainly for managing databases [15]. The binding route has **not been exercised on the
deployed Worker** as far as this guide knows; section 12 checks it.

**Route A.** Add this to `wrangler.jsonc`, with the real ID, and commit it:

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "futurenest",
    "database_id": "<database-id>"
  }
]
```

The binding name must be exactly `DB`; that is the name `src/lib/d1.ts` looks for. Put it
in the file, not only in the dashboard's Bindings tab: Cloudflare advises treating the
Wrangler file as the source of truth, and states that Wrangler overrides dashboard
changes to variables and routes on deploy [16]. Whether a binding added only in the
dashboard survives a deploy was **not verified**; do not rely on it.

**Route B.** Create the token: profile icon → **Settings**, then **User settings → API
credentials → API tokens → Create token → Start from scratch**, an Account policy for
this one account with the **D1** permission at edit level (listed as "D1 Edit" or "D1
Write"), then **Create token** [17][18]. The token is shown once [17]. Then set the
three `CLOUDFLARE_*` variables as below.

### Where runtime values go

These are read by the running Worker.

**Workers & Pages → `3d-website` → Settings → Variables and Secrets → Add**, choose the
type, enter name and value, then **Deploy** [19][20].

| Name | Type | Route |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Text | Both |
| `REVIEW_ADMIN_EMAILS` | Text | Both |
| `CLOUDFLARE_D1_API_TOKEN` | **Secret** | B: the real token. A: leave unset |
| `VISITOR_HASH_SECRET` | **Secret** | A: a long random string (section 6). B: optional |
| `CLOUDFLARE_ACCOUNT_ID` | Text | B only |
| `CLOUDFLARE_D1_DATABASE_ID` | Text | B only |

Or from `web/`: `npx wrangler secret put CLOUDFLARE_D1_API_TOKEN`. That creates a new
version of the Worker and deploys it at once [19].

Why a deploy does not wipe them:

- **Secrets** are never deleted by a deploy. They go only with
  `wrangler secret delete` [16].
- **Text variables** set in the dashboard would be overwritten on the next deploy,
  except that `wrangler.jsonc` has `"keep_vars": true`, which tells Wrangler to keep
  them [16]. Do not remove that line.
- Do not put these values under `vars` in `wrangler.jsonc`. That file is committed.

### Where build-time values go

These are seen only while Workers Builds runs the build. Cloudflare is explicit that the
two sets are separate: build variables are not available to the Worker at runtime, and
declaring a runtime variable does not make it available to the build [21].

**Workers & Pages → `3d-website` → Settings → Build → Build variables and secrets** [21].

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | The same client ID as the runtime variable |
| `NEXT_PUBLIC_SITE_URL` | Optional. The public address once the domain is live |

A change here takes effect on the next build [21]. Start one by pushing a commit or
retrying the last build. OpenNext's guide gives the same split: runtime variables in the
dashboard, and `NEXT_PUBLIC_` values in Build variables and secrets so the build can
inline them [25].

While you are on that page, confirm the build settings match the repository: root
directory `web`, and build and deploy commands that run the OpenNext build
(`package.json` has `cf:build`: `opennextjs-cloudflare build`) and then deploy. The
commands configured in the dashboard cannot be seen from the repository, so they are
**not verified** here. The Worker's name in the dashboard must be `3d-website`, the
`name` in `wrangler.jsonc`, or the build fails [22].

## 8. Local testing

`package.json` runs `next dev` with no port, which means port 3000. The Google client and
`.env.example` expect 3210, so start it like this from `web/`:

```sh
npm run dev -- -p 3210
```

### A. With no accounts at all

`.env.local` (ignored by Git):

```sh
REVIEWS_DEV_AUTH=1
REVIEW_ADMIN_EMAILS=<a test address, for example moderator@example.com>
```

Leave the `CLOUDFLARE_*` variables out.

1. Open `http://localhost:3210/#reviews`. Choose **Write a review**, then **Sign in
   (local test only)**. Rate, write at least 20 characters, submit.
2. Open `http://localhost:3210/admin`. Enter the address from `REVIEW_ADMIN_EMAILS`.
   Approve the review. Add a reply.
3. Reload the home page. The review and reply are there.
4. Send the contact form. It appears under **Enquiries** in the admin.

Reviews and enquiries are held in memory and vanish when the dev server restarts. The
made-up sign-in is compiled out of a production build (`devAuth` in `config.ts` is the
constant `false` there).

### B. With real Google sign-in

`.env.local`:

```sh
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<client-id>.apps.googleusercontent.com
CLOUDFLARE_ACCOUNT_ID=<account-id>
CLOUDFLARE_D1_DATABASE_ID=<dev-database-id>
CLOUDFLARE_D1_API_TOKEN=<api-token>
REVIEW_ADMIN_EMAILS=<your own Gmail address>
```

- Remove `REVIEWS_DEV_AUTH`. While it is `1`, the site offers only the made-up sign-in.
- Use the **dev** database. `next dev` has no D1 binding, so local work always goes
  through the HTTP API.
- Never combine `REVIEWS_DEV_AUTH=1` with the production database's details: test rows
  with made-up accounts would be written to the real table.
- If the Google button does not appear and the browser console says the origin is not
  allowed, the address in the bar does not match an authorised origin exactly. Check the
  port. Changes to origins can take some minutes to apply (**not verified** how long).

### C. In Cloudflare's local runtime

`npm run cf:preview` builds for production and runs it in Wrangler. `REVIEWS_DEV_AUTH` is
ignored there. It listens on Wrangler's own port, which would need its own authorised
origin for Google sign-in. Use it to check the build, not the sign-in.

## 9. Production deployment

In this order:

1. Section 2: Google client, with the live origin.
2. Sections 3 and 4: database and schema.
3. Section 7: binding or HTTP variables; client ID and admin list at runtime; client ID
   at build time.
4. Deploy. Route A needs the `wrangler.jsonc` change pushed to the production branch,
   which starts a build. Route B needs only a new build so the build-time value is picked
   up; the runtime variables were deployed when you saved them.
5. Section 12.

When the domain goes live later: add its origin to the Google client (section 2), set
`NEXT_PUBLIC_SITE_URL` in the build variables, build again, and repeat section 12 on the
new address. A Worker custom domain needs the domain to be an active zone in the same
Cloudflare account [23].

If the Worker is ever moved to another Cloudflare account, every item in section 7 is set
again there, and the database is exported and imported [13].

## 10. Review moderation

For the owner, on a phone or a computer.

1. Open `<site address>/admin`. Tap **Sign in with Google** and choose the account that
   the developer listed. Any other account is told it cannot use the admin area.
2. **Reviews** has three tabs:
   - **Waiting**: new reviews. Nothing here is on the website.
   - **On the website**: approved.
   - **Hidden**: rejected. Kept, not shown.
3. For each review:
   - **Approve** puts it on the website.
   - **Hide** takes it off, or keeps it off. This is how a review is rejected.
   - **Reply** writes the firm's public answer, up to 800 characters, shown under the
     review as "Reply from Future Nest". **Edit reply** changes it; saving it empty
     removes it.
   - **Delete** removes the review for good, after a confirmation. It cannot be undone.
4. **Enquiries** lists what people sent through the contact form: **Call** dials the
   number, **Mark as called** files it, **Delete** removes it for good.

What the owner should know:

- The customer's words cannot be edited by anyone. Only approved, hidden, replied to or
  deleted.
- The website shows the customer's first name and last initial. The admin shows the full
  name and email address; these are for the firm only.
- If a customer rewrites their review, it returns to **Waiting** and the firm's old reply
  is removed.
- An approved review can take up to a minute or two to appear: each running copy of the
  site keeps the public list for 30 seconds (`PUBLIC_TTL_MS` in `src/lib/reviews/db.ts`)
  and the response allows shared caches 60 seconds.
- Google signs the moderator out after an hour, and whenever the page is reloaded. Sign
  in again.
- To add or remove a moderator today, the developer edits `REVIEW_ADMIN_EMAILS` in the
  Worker's settings and deploys. The admin dashboard plan replaces this with a People
  screen.
- New reviews and enquiries send no alert. Someone has to look. (Not built.)

## 11. Expected operating costs

Reviews and enquiries add nothing to the bill at this scale.

| Item | Free allowance (verified 2026-12-26) | What this feature uses | Cost |
| --- | --- | --- | --- |
| Workers | 100,000 requests a day; 10 ms CPU per request [1][2] | One `GET /api/reviews` and one `GET /api/enquiries` per home page view; one request per review, enquiry or admin action | US$0 |
| D1 | 5 million rows read a day, 100,000 rows written a day, 5 GB, 10 databases; no egress or per-query charge [3][4] | Reads: at most one query per 30 seconds per running copy of the site for the public list, over the approved reviews. Writes: one row per review or enquiry | US$0 |
| Google sign-in | No charge is listed for Sign in with Google (**not verified**: no pricing page was found for it) | A sign-in per review and per moderation session | US$0 |
| Workers Builds | 3,000 build minutes a month [24] | No extra builds | US$0 |

What happens at the limits, all on the Free plan:

- Over 100,000 Worker requests in a day, further requests fail with error 1027 until
  midnight UTC [2]. This is the whole site's limit, not this feature's.
- Over D1's daily rows, queries return errors until 00:00 UTC [3]. The reviews section
  then shows that reviews could not be loaded, and the contact form tells people to call
  or use WhatsApp.
- On the HTTP route only: over 1,200 Cloudflare API requests in five minutes for the
  token's user, every API call is refused for five minutes [14].

The first paid step, if ever needed, is Workers Paid at US$5 a month, which also raises
D1's allowances [1][3]. Nothing here requires it.

## 12. End-to-end verification checklist

On the live address, after deploying.

Configuration

- [ ] `GET /api/reviews` returns `"open":true`, `"signIn":"google"` and a `clientId`
      equal to the client ID from section 2.
- [ ] `GET /api/enquiries` returns `{"open":true}`.
- [ ] Workers & Pages → `3d-website` → Settings shows the variables from section 7, and,
      on route A, a D1 binding named `DB` under Bindings.
- [ ] After one more deploy, the variables are still there.

A customer's review, on a phone

- [ ] The reviews section shows **Write a review**.
- [ ] **Sign in with Google** appears, signs in, and the form shows "Signed in as …".
- [ ] A review of under 20 characters is refused with a clear message. So is one
      containing a web link.
- [ ] A valid review ends with the thank-you message.
- [ ] The review is **not** on the website yet.
- [ ] In D1 (`SELECT id, name, rating, status FROM reviews ORDER BY id DESC LIMIT 5`)
      the row is there with `status = 'pending'`.

Moderation

- [ ] `/admin` with a Google account that is **not** on the list: refused, nothing shown.
- [ ] `/admin` with a listed account: the review is under **Waiting**.
- [ ] **Approve**. Within two minutes it is on the home page as first name and last
      initial, with the right stars and month.
- [ ] **Reply**. The reply appears under the review.
- [ ] **Hide**. The review leaves the home page.
- [ ] Submit a second review from the same Google account after two minutes. There is
      still one row for that account; it is `pending` again and the reply is gone.
- [ ] **Delete** the test review. The row is gone from D1.

Enquiries

- [ ] Send the contact form. It confirms on the page and does not open WhatsApp.
- [ ] The enquiry is under **Enquiries** in the admin. **Call** opens the dialler.
      **Mark as called** changes its label.
- [ ] Six enquiries in a row from one phone: the sixth is refused with the message to
      call.
- [ ] Delete the test enquiries.

Safety

- [ ] `curl -i <site>/api/reviews/admin` with no header returns 401.
- [ ] `curl -i <site>/api/enquiries/admin` with no header returns 401.
- [ ] No secret, token or client secret is in Git: `git grep -n "CLOUDFLARE_D1_API_TOKEN="`
      shows only the empty line in `.env.example`.
- [ ] `/privacy` matches what is stored: name, email, Google account number, rating and
      review; name, phone, plan and message; a scrambled network code. Its wording still
      needs the owner's check (`TODO(client)` in `src/app/(site)/privacy/page.tsx`).
- [ ] A backup command has been run once:
      `npx wrangler d1 export futurenest --remote --output=futurenest-backup.sql`, and the
      file is stored somewhere private. It contains customers' names, emails and phone
      numbers.

If something fails

| What you see | Likely cause |
| --- | --- |
| `"open":false` on `/api/reviews` | No database reachable (no `DB` binding and not all three `CLOUDFLARE_*` set), or no `NEXT_PUBLIC_GOOGLE_CLIENT_ID` at runtime |
| `"open":true` but no Google button; console mentions the origin | The page's origin is not in the client's authorised JavaScript origins, exactly |
| "Please sign in with Google again" straight after signing in | The token's audience is not the client ID the server holds: the build-time and runtime values of `NEXT_PUBLIC_GOOGLE_CLIENT_ID` differ, or belong to another client |
| "This account cannot use the admin area" | The address is not in `REVIEW_ADMIN_EMAILS`, or it is not a Gmail or Google Workspace account |
| "Too many attempts. Try again later." in the admin | Thirty refused admin requests from one network in ten minutes (`moderator.ts`). Wait |
| "The database could not be reached" or "Reviews are unavailable right now" | Tables missing (section 4), wrong database ID, a token without D1 edit permission, or a daily limit reached. The Worker's log has a line starting `[reviews]` or `[enquiries]` with D1's own error |

## Sources

All read on 2026-12-26.

1. Workers pricing — https://developers.cloudflare.com/workers/platform/pricing/
2. Workers limits — https://developers.cloudflare.com/workers/platform/limits/
3. D1 pricing — https://developers.cloudflare.com/d1/platform/pricing/
4. D1 limits — https://developers.cloudflare.com/d1/platform/limits/
5. D1 get started — https://developers.cloudflare.com/d1/get-started/
6. D1 migrations — https://developers.cloudflare.com/d1/reference/migrations/
7. D1 Time Travel — https://developers.cloudflare.com/d1/reference/time-travel/
8. Google: get a client ID — https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
9. Google: verify the ID token — https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
10. Google: Sign in with Google JavaScript reference — https://developers.google.com/identity/gsi/web/reference/js-reference
11. Google: manage app audience — https://support.google.com/cloud/answer/15549945
12. Google: OAuth app verification — https://support.google.com/cloud/answer/13463073
13. D1 import and export — https://developers.cloudflare.com/d1/best-practices/import-export-data/
14. Cloudflare API rate limits — https://developers.cloudflare.com/fundamentals/api/reference/limits/
15. Query D1 — https://developers.cloudflare.com/d1/best-practices/query-d1/
16. Wrangler configuration — https://developers.cloudflare.com/workers/wrangler/configuration/
17. Create an API token — https://developers.cloudflare.com/fundamentals/api/get-started/create-token/
18. API token permissions — https://developers.cloudflare.com/fundamentals/api/reference/permissions/
19. Workers secrets — https://developers.cloudflare.com/workers/configuration/secrets/
20. Workers environment variables — https://developers.cloudflare.com/workers/configuration/environment-variables/
21. Workers Builds configuration — https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
22. Workers Builds — https://developers.cloudflare.com/workers/ci-cd/builds/
23. Workers custom domains — https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
24. Workers Builds limits and pricing — https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
25. OpenNext for Cloudflare, environment variables — https://opennext.js.org/cloudflare/howtos/env-vars
