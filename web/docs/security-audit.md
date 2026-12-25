# Security audit: reviews, enquiries, admin area and the live deployment

Date: 2026-12-26. Branch: `pre-launch`. Live site checked: `https://3d-website.jitheshps559.workers.dev/`.

> **This file is in a public repository.** It holds no secret, key, address or account name.
> The findings still open on the live site (M1, M5, L7, L8) are either visible to anyone with
> a browser or are about records the owner keeps. If the owner would rather not publish it,
> remove it from the repository and keep it privately.

## Summary

- **Nothing critical or high was found.** No way was found to read enquiries or reviews
  without an administrator's Google sign-in, to publish a review without moderation, to
  inject SQL or script, or to turn the local test sign-in on in production.
- **Reviews and enquiries are complete in code and switched off on the live site.** The live
  API answers `{"open":false,"signIn":null,...}`: neither a database nor a Google client ID is
  set there. Until the owner sets them (see "Needs the owner"), the reviews section shows
  its empty state and the contact form opens WhatsApp.
- **Six medium findings.** Four are fixed in code and verified. The rate-limit binding (M6)
  was added to `wrangler.jsonc` by the lead afterwards. Two stay open because they need the
  owner's Cloudflare account: plain HTTP is not redirected to HTTPS (M1, needs a custom
  domain) and the database binding (M5, needs the database's id).
- **The Content-Security-Policy (L1) is applied.** The lead added the policy proposed below
  to `next.config.ts`, with the other proposed headers, and ran every page at fifteen screen
  sizes on a production build in Cloudflare's local runtime with no violation reported.
- **Status after integration (2026-12-26)** is recorded under each finding as
  "Lead's follow-up". Open at release: M1, M5, L7, L8.

## Scope and method

In scope: `src/lib/reviews/**`, `src/lib/d1.ts`, `src/lib/enquiries.ts`, `src/lib/clean-text.ts`,
`src/app/api/**`, `src/app/admin/**`, `src/components/sections/reviews.tsx`, `db/schema.sql`,
`.env.example`, the configuration that decides headers and deployment (`next.config.ts`,
`public/_headers`, `wrangler.jsonc`, read only), and the live deployment's behaviour.

What was done:

1. **Read every file in scope**, following each request from the route to the database.
2. **Applied the checklists of Cloudflare's `security-audit` skill** (status in the next section).
3. **Ran the code, not only read it**, with four scripts kept outside the repository:
   - 78 API checks against the dev server (in-memory store): every refusal path of the review,
     enquiry and admin routes, the limits, the clean-up of text, cross-site requests.
   - 40 checks of the storage code against a real local D1 engine (wrangler's local platform
     proxy, in memory), by both ways in: the Worker binding and the HTTP API. Includes
     requests sent at the same moment, and SQL-injection text stored as plain data.
   - 35 checks of the Google token verification as a production build compiles it, with
     Google's key endpoint answered locally so that accepted and refused tokens could both be made.
   - 4 checks of the optional Cloudflare rate-limit binding against wrangler's local limiter.
4. **Drove the whole flow in a browser** (headless Chromium) at 1440 and 390 wide: sign in,
   submit, pending state, admin approve, reply, hide and delete, public display, an immediate
   duplicate, a replacement after the cooldown, empty, too short, too long, sign out, and
   keyboard-only use.
5. **Live checks, all safe and few**: about 30 requests with `curl`, most of them `GET`, `HEAD`
   or `OPTIONS`, and a handful of deliberately invalid `POST` and `DELETE` requests, every one
   of which was refused (401 or 503). Nothing was written to the live site. No scanning
   tools were used. The policy test in point 6 also loaded five live pages in a browser, a
   few times each.
6. **Tested the proposed Content-Security-Policy** by loading the live pages in the local
   browser with the header added there (nothing changed on the server), plus two deliberately
   broken policies to prove the test detects violations.
7. `npm audit` (read only), a pattern search of the whole Git history for committed secrets,
   and a search of the existing build output for server-only names in browser code.

Not done, and why: no production build or deploy was run in this pass (the lead owns both);
no real Google sign-in was possible (there is no client ID yet); nothing was run against the
real D1 database or inside the real Workers runtime. "Tested and uncertain" below lists
exactly what that leaves unproven.

## The Cloudflare security-audit skill

Repository: `https://github.com/cloudflare/security-audit-skill` (cloned at commit `ff8913c`
into its own empty folder in the scratch directory; not installed into `~/.claude`).

- **What it is.** Not a scanner of a Cloudflare account. It is a set of instructions and
  zero-dependency Node scripts that turn a coding agent into a code auditor: a planner
  splits the repository into units, one read-only agent reviews each, further agents check
  the findings. It also has a "guidance mode": use the relevant checklists for a focused review.
- **Compatibility.** Works with Claude Code (its README lists version 2.1.318 as tested).
  Needs Node 18 or later and git; both are present. It fits this repository:
  its `advise.cjs` reported 7 units, 59 files, one security dependency (`jose`), no routes
  it could map automatically, and no threat-model file.
- **Permissions it needs.** Read access to the repository; read-only git commands (`ls-files`,
  `rev-parse`, `config --list`, `status`); a writable output folder outside the repository.
  A full audit also needs, each after the user's approval: about 29 agent processes for
  roughly 0.7 hours here, one network step that sends the names and versions of public
  packages to OSV and the package registries, and optionally fetching dependency source.
  It recommends running inside a disposable container. It needs no Cloudflare credentials
  and changes no remote state.
- **What was run.** `advise.cjs` only, after checking what it and the modules it loads can
  do (read-only git through a guarded wrapper, a temporary folder it deletes, no network).
  Then guidance mode: `SKILL.md` (workflow choice and operating modes), the Cloudflare
  sections of `FRAMEWORK-DEFAULTS.md` (Workers, static assets and `_headers`, Workers
  runtime, secrets), and from the attack-class files the items that apply here: JWT
  verification and claim binding, content type as the only defence, ordinary CSRF, host and
  forwarded-header trust, canonical identifiers, limits on work before authentication,
  property-level read exposure, shared state in a reused isolate, database query
  amplification, function layer skipped by asset rules.
- **What was not run.** The full unit review, the cross-unit pass and the six-phase audit:
  each starts many agents and the skill requires the user's approval first, which this pass
  could not obtain. Its dependency check was not run; `npm audit` was used instead. If the
  owner wants the full audit, run it from outside the repository, ideally in a container:
  "security audit this codebase, scope web/src and web/db".
- Several findings below came straight from its checklists (M2 from "content type as the
  only defence", L2 from "canonical identifiers", M5 from "database query amplification").

## State of the reviews system

**Before this pass: complete, not static.** All parts existed and worked in local test mode:
public list with average, Google sign-in in the browser with the token verified on the
server, one review per Google account, star rating, moderation (approve, hide, reply,
delete) behind an allow-list, D1 storage. It was, and still is, **off on the live site**
because the production settings are not there.

Problems found in it and fixed in this pass:

| | Problem | Fix | Checked |
| --- | --- | --- | --- |
| F1 | The browser took the Google client ID from the build. Set only in the Cloudflare dashboard (the natural place), the server would have offered Google sign-in while the browser had an empty ID, and the button would have failed. | `GET /api/reviews` now sends `clientId`; the browser uses that. Setting the value on the host is enough. | API test; code read of the earlier build output (`NEXT_PUBLIC_GOOGLE_CLIENT_ID??""` left in the browser chunk). Not checked with a real client ID. |
| F2 | The list was sent with `stale-while-revalidate=300`. Chrome honours that: after a review was approved, the page still showed "No reviews yet" from its own cache. | Header is now `public, max-age=0, s-maxage=30`. | Seen in the browser before the change; correct after it. |
| F3 | A second submission silently replaced the first, with no word to the customer, and could be repeated without limit. | Two-minute cooldown held in the database; an early retry gets "We already have a review from you. You can change it in 2 minutes."; a later one says the new review replaced the earlier one. | Browser (both messages), API test, D1 test with three requests at the same moment. |
| F4 | Moving between steps left keyboard focus behind; errors were not announced; an error stayed on screen after the field was corrected. | Focus moves to each step's first stop; errors have `role="alert"`; an error clears when its field changes. | Keyboard-only run at 1440; 390 run. |
| F5 | The local test sign-in button and form were part of the code sent to every browser (inert, but there). | Written as a direct `process.env.NODE_ENV` comparison so a production compile removes them. | Compiled both files for production with esbuild: the strings are gone (they remain in a development compile). |
| F6 | "Rated 4.0 out of 5 from 1 reviews" (screen readers). | Singular handled. | Browser. |

What works now, as observed in the browser at 1440 and 390 wide with the local test sign-in:
view published reviews with the average; sign in; choose a rating by mouse, touch-sized
targets (44 px) or arrow keys; submit; see the pending message; empty rating, text under 20
characters and text over 1,200 characters are refused with a message beside the field
(the box itself stops at 1,200); an immediate duplicate is refused; a later one replaces the
first and returns to moderation with the firm's reply removed; a moderator approves, replies,
hides and deletes; the approved review and reply appear publicly with first name and last
initial only; sign out returns to the start and leaves nothing in cookies or browser storage.

Not built, by design or by decision: a customer cannot delete their own review (a moderator
can); there is no email to the owner when a review or enquiry arrives; admin lists show the
newest 200 with no paging.

Small things seen and left, because they are in files this audit did not own: the admin
"Sign out" link is 27 px high on a phone (`admin.css`), and the status tabs use
`role="tab"` without tab panels (the style sheet selects on `aria-selected`).

## Findings

Severity follows impact, not distance from a checklist. A missing second layer of defence
is a hardening note, not a vulnerability.

### Critical

None.

### High

None.

### Medium

#### M1. Plain HTTP is answered instead of being redirected to HTTPS

- **Component:** the live deployment (`workers.dev` hostname).
- **Description:** a request to `http://…` gets the site, not a redirect.
- **Evidence:** `curl -sI http://3d-website.jitheshps559.workers.dev/api/enquiries` returned
  `HTTP/1.1 200 OK` with the JSON body. The `Strict-Transport-Security` header is present,
  but browsers ignore it on an HTTP response; it only protects after a first HTTPS visit.
- **Impact:** someone who follows an `http://` link (an old message, a typed address in an
  older browser) uses the site in clear text. Once reviews and enquiries are on, that
  includes an enquiry's name and phone number and, for the owner, the Google sign-in token
  that opens the admin area. Anyone on the same network could read or change them.
- **Remediation:** put the site on its own domain in Cloudflare and turn on *Always Use
  HTTPS* (SSL/TLS, Edge Certificates); then set `"workers_dev": false` and
  `"preview_urls": false` in `wrangler.jsonc` so the HTTP-answering hostname stops serving
  the site. If the `workers.dev` address must stay public for now, redirect in code (see
  "Proposed changes in other files").
- **Implementation:** not done (dashboard and `wrangler.jsonc`, outside this audit's files).
- **Verification:** not applicable yet. Afterwards `curl -sI http://<host>/` must show a
  301 or 308 to `https://`.

#### M2. The enquiry form accepted requests started by other websites

- **Component:** `POST /api/enquiries` (and the same loose check on `POST /api/reviews`).
- **Description:** the only barrier was `content-type.includes("application/json")`. A
  browser will send `Content-Type: text/plain;application/json` from any website without
  asking permission first, and that value passes the check.
- **Evidence:** from a page on a second origin, `fetch(…, {mode: "no-cors", headers:
  {"Content-Type": "text/plain;application/json"}})` is sent by the browser (observed). That
  the old check would then have saved it is from reading the old code, which was replaced
  before the browser test was run.
- **Impact:** any web page could make its visitors' browsers file enquiries, each from a
  different address, so the per-visitor limit did not apply: a flood of fake enquiries that
  buries real ones. Reviews were not affected (they need the reviewer's token in the body).
- **Remediation / implementation: fixed.** `lib/reviews/guard.ts`: the media type must be
  exactly `application/json`, and a request a browser marks as started by another site
  (`Sec-Fetch-Site`, or `Origin` on browsers without it) is refused with 403.
- **Verification:** in Chromium, from `http://127.0.0.1:3210` to `http://localhost:3210`
  (two different sites to a browser): both `text/plain` variants were sent and nothing was
  saved; a JSON post was blocked by the browser itself; the same post from the site's own
  page reached validation normally. API tests for `Origin`, `Origin: null`,
  `Sec-Fetch-Site: cross-site` and `same-site`.

#### M3. The enquiry limit could be passed

- **Component:** `lib/enquiries.ts`, `POST /api/enquiries`.
- **Description:** three gaps. The count and the save were two separate database calls, so
  a burst sent together all passed the count. An IPv6 visitor owns a whole /64 network and
  could use a new address for every request. There was no limit on the total.
- **Evidence:** code read; with the new code, eight enquiries sent at the same moment
  against the local D1 engine store exactly five.
- **Impact:** the "five an hour" promise did not hold against anyone who tried; the admin
  list (newest 200) could be filled with junk.
- **Remediation / implementation: fixed.** Counting and saving are one SQL statement;
  IPv6 addresses are counted by their /64; a ceiling of 200 enquiries a day for the whole
  site (the form then tells people to call or use WhatsApp); new index `enquiries_created`.
- **Verification:** D1 test (binding and HTTP), API test (two addresses in one /64 share the
  limit; 5 saved, 2 refused), SQLite query plans use the indexes.
- **Remaining:** a patient attacker with many IPv4 addresses can still file up to the daily
  ceiling. If that ever happens, add Cloudflare Turnstile to the form (see "Needs the owner").

#### M4. Review submissions were unlimited

- **Component:** `POST /api/reviews`.
- **Description:** every request carrying a valid sign-in rewrote that account's review, with
  no limit on how often, and every request (valid or not) was processed in full.
- **Impact:** one signed-in account could loop: thousands of database writes, a moderation
  queue that keeps changing, and, with the HTTP route to D1, the account's API quota used up (M5).
- **Remediation / implementation: fixed.** A two-minute cooldown enforced inside the upsert
  statement itself; 20 attempts in ten minutes per visitor before anything else is looked
  at; web links in a review are refused; the request body is counted as it arrives and
  dropped past 12 KB.
- **Verification:** API tests (cooldown, 21st attempt, 13 KB body, link), D1 test (three
  simultaneous first submissions: one created, two refused).

#### M5. The database is reached through the account's API, which has a shared request limit

- **Component:** `lib/d1.ts`, `GET /api/reviews`. **Applies once D1 is configured; not today.**
- **Description:** each query was an HTTPS call to `api.cloudflare.com` with an account API
  token. Cloudflare limits that API to roughly 1,200 calls in five minutes for the whole
  account. The public reviews list made two calls for every page view.
- **Impact:** a few requests a second to a public URL would use up the quota. Until it
  refills, reviews, enquiries and the admin area all fail, and so do the owner's own
  dashboard API actions. Separately, the token is a standing secret with write access to the
  account's D1 databases.
- **Remediation:** use a D1 binding: no token, no quota, no round trip outside Cloudflare.
- **Implementation: partly done.** In code: the public list is one query instead of two, and
  each running copy of the site keeps it for 30 seconds (and for up to ten minutes if the
  database cannot be reached); `lib/d1.ts` now uses a binding called `DB` whenever the
  Worker has one and falls back to the HTTP API otherwise. **Still needed:** the
  `d1_databases` lines in `wrangler.jsonc` (below) and the database's ID from the owner.
- **Verification:** the same storage checks pass through a real local D1 binding and
  through the HTTP path; repeated public reads make no further calls; a simulated outage
  still serves the kept list. **Not verified:** the binding inside the real Workers runtime
  under OpenNext (it is read from the same global object OpenNext's `getCloudflareContext`
  uses, `Symbol.for("__cloudflare-context__")`, which is an internal detail of that package).

#### M6. Limits kept in memory do not hold on Workers

- **Component:** all write routes.
- **Description:** the answer to "is the limiter in memory per isolate, and does that hold
  on Workers?". Before this pass there was no in-memory limiter at all: the only limit was
  the enquiry count in D1 (which does hold, being in the database). The new per-visitor
  attempt counters in `guard.ts` are in memory, per running copy of the site, and a copy can
  be replaced at any moment or exist many times over. They slow one noisy visitor on one
  copy; they are not a guarantee, and the code says so.
- **Impact:** without a shared limit, request floods reach the code and the database.
- **Remediation / implementation: partly done.** The limits that matter are in the database
  (M3, M4). In addition the write routes now call Cloudflare's rate limiter when the Worker
  has a binding called `API_LIMITER`, which counts across all copies in a location.
  On a custom domain a WAF rate-limiting rule for `/api/*` is a further layer; WAF rules do
  not exist on `workers.dev`.
- **Lead's follow-up: done.** `wrangler.jsonc` now declares `API_LIMITER` (30 requests in 60
  seconds per visitor and location). Cloudflare accepted it on 2026-12-26. Whether it counts
  in the deployed runtime could not be observed: while no database is set up the routes
  answer 503 before they reach the limiter (`launch-report.md`, section 9).
- **Verification:** against wrangler's local limiter: 30 pass, the next 10 are refused,
  another visitor is unaffected, a failing limiter lets requests through. Not verified in
  the real runtime.

### Low

#### L1. No Content-Security-Policy

- **Component:** `next.config.ts`, `public/_headers`.
- **Evidence:** no `Content-Security-Policy` header on any live response.
- **Impact:** no script injection was found, so nothing is exploitable today. A policy is the
  second line if one is ever introduced, and it matters more here than usual because the
  administrator's sign-in token lives in the page's memory.
- **Remediation:** the policy in "Proposed headers".
- **Implementation:** not done by this audit (outside its files). **Verification:** the proposed
  policy was tested; see that section.
- **Lead's follow-up: fixed.** The policy is in `next.config.ts` (production builds only),
  with `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `X-Robots-Tag` on `/admin` and
  `/api`, and `X-Frame-Options` and `Permissions-Policy` in `public/_headers`.
  `upgrade-insecure-requests` was left out on purpose: every address the site uses is on its
  own origin and HSTS is sent, and the directive breaks testing on `localhost` in Safari.
  Verified on a production build in Cloudflare's local runtime: header present on every page,
  no violation in the console at any of fifteen screen sizes.

#### L2. An administrator was recognised by email address alone

- **Component:** `lib/reviews/auth.ts`.
- **Description:** Google states that an email in an ID token is authoritative only for
  Gmail addresses and Google Workspace domains. For any other address Google verified it
  once; the mailbox may since belong to someone else.
- **Impact:** only if a non-Google address were ever put in `REVIEW_ADMIN_EMAILS`. The
  configured address is a Gmail one, so nothing was exposed.
- **Implementation: fixed.** An administrator must be on the list **and** have a Gmail
  address or a Workspace (`hd`) claim. Also added: RS256 only, and `exp`, `iat`, `sub` and
  `email` required. **Verification:** token tests (listed Yahoo-style address refused,
  listed Workspace address accepted, look-alike addresses refused).

#### L3. Part of a reviewer's email address could appear in public

- **Component:** `lib/reviews/auth.ts`.
- **Description:** with no name on the Google account, the part of the email before the `@`
  was used as the name and shown on the site. A name that is itself an email was shown whole.
- **Implementation: fixed.** Both cases are shown as "Customer". **Verification:** token and API tests.

#### L4. Text clean-up let through characters that reorder text; names were not cleaned

- **Component:** `lib/clean-text.ts`, `lib/reviews/auth.ts`.
- **Impact:** a public review or name could be made to read differently on screen from
  what a moderator approved.
- **Implementation: fixed.** Bidi overrides and isolates, the byte-order mark and C1
  controls are removed; text is normalised (NFC); the Google name goes through the same
  cleaning. The zero-width joiner and non-joiner are kept on purpose: Malayalam needs them.
  **Verification:** API test with a mixed English and Malayalam body.

#### L5. Loose input checks

- **Component:** review, enquiry and admin routes.
- **Description:** a rating of `true`, `"5"` or `[3]` was accepted as a number; admin ids
  likewise; the whole body was read before its size was checked; a phone number could
  carry more than one `+`.
- **Implementation: fixed.** Types are checked, bodies are counted while they arrive, and
  the schema repeats the length limits as `CHECK` constraints for a newly created database.
  **Verification:** API tests; SQLite refuses an out-of-range rating and an over-long body.

#### L6. The stored visitor code was keyed with the database token, or a fixed word

- **Component:** `visitorCode` (now in `guard.ts`).
- **Impact:** with the binding there is no token, and the key would have been the word
  `development`: the "scrambled" addresses in the enquiries table could be reversed by trying
  every address.
- **Implementation: fixed in code**, needs one setting: `VISITOR_HASH_SECRET` (a long random
  secret). With it unset the token is used as before.
- **Lead's follow-up: closed.** A production build with a database and no secret of either
  kind now behaves as if the database were not set up (`d1Available` in `src/lib/d1.ts`), so
  the fixed word can never key a stored code on the live site.

#### L7. No record of what administrators did

- **Component:** admin routes. Approvals, deletions and replies leave no trace beyond
  `updated_at`. With one administrator this is acceptable; with more, add an `admin_log`
  table (who, what, which row, when). **Not implemented.**

#### L8. Enquiries are kept for ever

- **Component:** `enquiries` table. Names and phone numbers stay until someone deletes them
  by hand. The owner should choose a period (for example 12 months) and the privacy page
  should state it. **Not implemented** (a policy decision).

#### L9. The server names its software

- **Evidence:** `x-powered-by: Next.js` on pages, `x-opennext: 1` on every response.
- **Remediation:** `poweredByHeader: false` in `next.config.ts`. `x-opennext` comes from the
  adapter and can stay. **Lead's follow-up: fixed** (`poweredByHeader: false`; the header is
  gone on the production build).

### Informational

- **I1. Dependencies.** `npm audit --omit=dev`: 0 vulnerabilities (next 16.5.3, react 19.3.0,
  jose 6.3.1, three 0.182.0, gsap 3.15.1). Including development tools: 12 advisories
  (11 moderate, 1 critical). The critical one is `cross-spawn` command injection on Windows
  only; the rest are `minimatch`, `terser` and `@typescript-eslint` chains under ESLint and
  the OpenNext build tool. None is in code that runs on the Worker. `npm audit fix`
  (without `--force`) clears the ones that have a compatible fix; the `terser` one needs a
  release of `@opennextjs/cloudflare`.
- **I2. Every hostname runs the same code.** After a custom domain is added, the
  `workers.dev` address and preview URLs keep serving the site, without the domain's WAF
  rules or HTTPS setting, unless they are switched off (`workers_dev`, `preview_urls`).
- **I3. The admin page is a public, cached shell.** `/admin/reviews` is prebuilt and anyone
  can load it; it contains no data and is marked `noindex`. All data comes from the admin
  API routes, which check the sign-in on the server every time. An `X-Robots-Tag` header is
  proposed below. For a further lock, Cloudflare Access can sit in front of `/admin` and
  the two `/api/*/admin` routes on a custom domain.
- **I4. The sign-in token is a bearer token for up to an hour.** It is held in page memory
  only (never in a cookie or browser storage: checked), so it is gone on reload, and another
  site cannot use it (no cookie means no CSRF). If it were stolen by an injected script it
  could be replayed until it expires; that is the reason L1 matters. No nonce is used; that
  is normal for this Google flow.
- **I5. Structured data is written with `dangerouslySetInnerHTML`.** `src/app/layout.tsx`
  line 80. The content is fixed site data, so it is safe today. Escaping `<` makes it safe
  whatever is added later (one-line change below).
- **I6. Secrets.** No secret is in the repository or its history (pattern search over all
  commits); `.env*` is ignored apart from `.env.example`; no server-only name or value is in
  the browser bundles (the only match was the local test form's help text naming the
  setting `REVIEW_ADMIN_EMAILS`, which a production compile now drops with the form); source maps are not served (404).
- **I7. Error handling.** Routes answer with fixed sentences and a status; database errors
  go to the server log as a reason only, never with a visitor's name, number, address or
  words, and never with the token (checked with a simulated outage). Admin route failures
  were previously swallowed without a log line; they are now logged.
- **I8. Image optimiser, redirects and CORS.** `/_next/image` refuses
  outside URLs (400). The only redirect is the fixed `/admin` to `/admin/reviews`. No route
  sends `Access-Control-Allow-*` headers, so no other site can read API answers.

### Checked and found sound

- **Authorisation on every admin action.** All six handlers (`GET`, `PATCH`, `DELETE` on both
  admin routes) begin with `refuseUnlessAdmin`. Tested without a token (401), with a valid
  non-admin sign-in (403) and with an admin (200), per method.
- **The local test sign-in cannot be active in production.** Shown three ways: the earlier
  production build compiled the switch to the constant `devAuth:!1`; the token code compiled
  for production refuses a `dev:` credential with `REVIEWS_DEV_AUTH=1` set; and the live site
  answers `signIn: null` and returns 401 to `Authorization: Bearer dev:…`.
- **SQL.** Every statement passes its values separately. Injection text in names, bodies
  and messages is stored as text; the tables survive.
- **Google token checks.** Signature against Google's published keys, issuer (both of
  Google's forms), audience (this site's client ID), expiry, not-before, `email_verified`
  strictly `true`. Refused in tests: another site's audience, wrong issuer, expired, no
  expiry, future `nbf`, unverified email, a different signing key under the same key ID,
  HS256 with the public key as the secret, `alg: none`, a payload changed after signing.
- **Allow-list matching.** Letter case and surrounding spaces are ignored on both sides;
  look-alike addresses do not match; an empty list admits nobody.
- **Moderation before display.** A new or replaced review is `pending`; only `approved`
  rows are selected for the public list, and that query does not select the email or
  Google account columns at all.
- **Output encoding.** Review text, names and replies are rendered by React as text. A body
  containing `<script>` is displayed as those characters.

## Tested and uncertain

Observed directly: everything under "Verification" above; the live responses quoted.

Assumed, not proven:

- **A real Google sign-in.** No client ID exists yet. The server side was tested with locally
  signed tokens against the real verification code; the browser side (Google's button, the
  popup, FedCM) was not. Under the proposed policy Google's script, style sheet and button
  frame all loaded with no violation, but with a made-up client ID Google draws nothing, so
  the finished button was never seen.
- **The real D1 and the real Workers runtime.** Storage was tested on wrangler's local D1,
  which is the same engine, not the same service. That `process.env` carries the dashboard's
  variables at request time is how OpenNext documents it and how the existing code already
  worked; it could not be observed because no variables are set on the live site.
- **The cross-site check behind OpenNext.** Modern browsers send `Sec-Fetch-Site`, which is
  decisive and was tested. Old browsers without it fall back to comparing `Origin` with the
  request's host; if OpenNext presents a different host there, such a browser's enquiry would
  be refused with 403 and the form would tell the visitor to call. Check once on a preview
  deployment: send the contact form and a review from a phone.
- **Safari and Firefox** for the Content-Security-Policy: tested in Chromium only.

## Proposed headers

These were applied by the lead on 2026-12-26, as written here apart from
`upgrade-insecure-requests` (see L1). The section is kept as the record of what was tested.

### `next.config.ts`

Add `poweredByHeader: false` to the config object, and replace the "Basic hardening" block.
The policy is switched off in development, where Next needs `eval` and a websocket.

```ts
const production = process.env.NODE_ENV === "production";

// One policy for every page. Tested on the live build with the header added in a local
// browser (docs/security-audit.md): home with the 3D villa, /photos, a project page,
// /privacy and /admin/reviews, with no violation.
const contentSecurityPolicy = [
  "default-src 'self'",
  // 'unsafe-inline': Next writes each page's data in inline <script> tags, and the pages are
  // prebuilt, so there is no per-request nonce to give them. 'wasm-unsafe-eval': the villa's
  // Draco decoder is WebAssembly. 'unsafe-eval' is NOT allowed.
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client",
  // 'unsafe-inline': the prebuilt pages carry style="" attributes, and Google's sign-in
  // button adds a <style> tag of its own.
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' blob: https://accounts.google.com/gsi/",
  "media-src 'self'",
  // The Draco decoder runs in workers made from blob: URLs.
  "worker-src 'self' blob:",
  "child-src 'self' blob: https://accounts.google.com/gsi/",
  "frame-src https://accounts.google.com/gsi/",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "manifest-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

// in headers():
{
  source: "/:path*",
  headers: [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    // Google's sign-in opens a popup; "same-origin" here would cut it off from the page.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    ...(production ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
  ],
},
// Not for search engines, whatever links to them.
{ source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
{ source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
```

What stays loose, and why:

- **`script-src 'unsafe-inline'`.** This is the real weakness of the policy: an injected inline
  script would still run. It cannot be removed while the pages are prebuilt: a nonce needs a
  fresh value on every request, which means rendering every page on every request (Next's own
  guide says the same, and its recipe for static sites is this one). Next's experimental
  `sri` option adds integrity checks to script files but does not cover the inline ones. What
  the policy still stops: scripts from any other host, `eval`, plugins, a changed `<base>`,
  forms posting elsewhere, framing by other sites, and data sent to other hosts by `fetch`.
- **`style-src 'unsafe-inline'`.** A stricter split (inline `style=""` attributes allowed,
  inline `<style>` tags refused) passed on every page of the site, but Google's button
  script adds a `<style>` tag (`googleidentityservice_button_styles`) and was blocked by it.
  GSAP is not the reason: it sets styles through the DOM, which a policy does not restrict.
- **`'wasm-unsafe-eval'`.** Required: without it the Draco decoder fails with
  "Compiling or instantiating WebAssembly module violates…" (tested). It permits WebAssembly
  only, not JavaScript `eval`.
- **`blob:` and `data:`.** Draco workers are created from `blob:` URLs (without `blob:` in
  `worker-src` they were blocked, tested), and the model's textures are loaded from `blob:`
  URLs. `data:` images are in Next's own recommended policy; whether this site needs them
  was not tested separately.

How it was tested: headless Chromium, live production build, header added in the browser.
Zero violations on `/` (scrolled top to bottom, villa canvas mounted, Draco workers started,
fonts loaded), `/photos`, `/projects/courtyard-home`, `/privacy`, `/admin/reviews`, and with
Google's client script, style sheet and button frame loaded. Two control policies (no
`blob:` workers and no inline style attributes; no `'wasm-unsafe-eval'`) produced the
expected violations, so the test does detect them.

Not covered, so check after deploying: a real Google sign-in from button to popup under
the policy and under the `Cross-Origin-Opener-Policy` line (untested; it is the value
Google documents); Safari and Firefox; the photo viewer dialog and the contact form
(nothing in them loads from another host). Open the browser console on each page: a
violation is reported there as "Refused to …".

### `public/_headers`

Keep the first block in step with `next.config.ts`:

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
```

**Do not put the page policy here.** Files served from `public/` are scripts, styles,
images, fonts, video, the model and the decoder; a policy on those responses changes
nothing, because a policy only acts on the page (or worker) that is loaded as a document.
There is one risk in adding one anyway: OpenNext reads the prebuilt pages through the same
assets store, and if `_headers` rules were ever passed through to those pages, a page would
carry two policies and the stricter would win. If a policy for files opened directly is
wanted (for example an SVG opened in its own tab), the candidate is
`Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'`,
and the test is `curl -sI https://<preview>/ | grep -ic content-security-policy` answering
exactly `1`. **Untested.**

## Proposed changes in other files

Applied by the lead on 2026-12-26: the `ratelimits` binding. The `d1_databases` binding is
in `wrangler.jsonc` as a commented template, because it needs the owner's database id.

An independent review of the whole change afterwards added four small hardening fixes:
the form's trap field has a name no browser autofills (a real enquiry could have been
dropped silently), the enquiry limits compare as numbers whatever type the database API
gives the parameters (run in SQLite with the limits passed as text: the old statement let
a sixth and seventh enquiry through, the new one stops at five), and a failed script can no
longer leave the loading screen up. The 78 API checks were run again afterwards and pass.

`wrangler.jsonc` (the code is already written for both bindings and does nothing until they exist):

```jsonc
// The reviews and enquiries database. With this, remove CLOUDFLARE_ACCOUNT_ID,
// CLOUDFLARE_D1_DATABASE_ID and CLOUDFLARE_D1_API_TOKEN from the Worker's settings.
"d1_databases": [{ "binding": "DB", "database_name": "<name>", "database_id": "<id from the dashboard>" }],
// A shared brake on the write routes: 30 requests a minute per visitor, per route.
"ratelimits": [{ "name": "API_LIMITER", "namespace_id": "1001", "simple": { "limit": 30, "period": 60 } }],
// Once the site is on its own domain:
"workers_dev": false,
"preview_urls": false
```

`src/app/layout.tsx`, line 80 (I5):

```tsx
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
```

HTTP to HTTPS in code, only if the `workers.dev` address has to stay public (M1).
**Untested, and it adds a step to every request**; the dashboard setting is the better fix.
A new `src/proxy.ts`:

```ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const scheme = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  if (scheme !== "http" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(request.nextUrl.hostname)) return;
  const secure = new URL(request.url);
  secure.protocol = "https:";
  return NextResponse.redirect(secure, 308);
}
```

`docs/reviews-setup-guide.md` (another author's file): its section "The visitor code key"
can now name `VISITOR_HASH_SECRET` instead of the workaround with the token variable.

`CLAUDE.md` working notes worth adding: the D1 binding and rate-limit binding are optional
and read from OpenNext's context; `lib/reviews/guard.ts` holds the shared request checks;
the review cooldown is two minutes; the browser gets the client ID from the API.

## Needs the owner

Nothing below can be done from the code. In rough order:

1. **Google sign-in.** In Google Cloud, create an OAuth client of type "Web application".
   Authorised JavaScript origins: the production address, the `workers.dev` address while
   it is used, and `http://localhost:3210`. Publish the consent screen (in "Testing" only
   listed test users can sign in). Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` on the Worker.
2. **Database.** Create the D1 database, apply `db/schema.sql`, and bind it as `DB`
   (`wrangler.jsonc` lines above). If the HTTP route is used instead, store
   `CLOUDFLARE_D1_API_TOKEN` as a **Secret** (not a plain variable), scoped to "D1: Edit" on
   this account only.
3. **`VISITOR_HASH_SECRET`.** A long random value, stored as a Secret (`openssl rand -hex 32`).
4. **`REVIEW_ADMIN_EMAILS`.** The owner's Gmail or Workspace address. The admin area is
   exactly as safe as that Google account: turn on 2-Step Verification for it, and for the
   Cloudflare account.
5. **Domain and HTTPS (M1).** Attach the domain, turn on *Always Use HTTPS*, then switch off
   `workers.dev` and preview URLs.
6. **Rate limiting (M6).** Add the `ratelimits` binding. On the custom domain, optionally a
   WAF rate-limiting rule for `/api/*`. If fake enquiries ever arrive in numbers, add
   Cloudflare Turnstile to the contact form: a script tag in the form and one server call
   to verify the token; no new package.
7. **Backups** (next section): decide who takes the monthly copy and where it is kept.
8. **Privacy wording and retention (L8).** The `/privacy` page should say what is kept for a
   review (name, email address, Google account number, the text) and for an enquiry (name,
   phone number, message, a scrambled form of the network address used only to limit
   repeats), who can see it, and for how long. Choose the period.
9. **This report and the public repository.** Decide whether it is committed.
10. **After the first deployment with these settings**, on a phone and a desktop: sign in
    with a real Google account, send a review, approve it in `/admin`, see it appear; send
    an enquiry and find it in `/admin`; confirm the browser console shows no "Refused to …"
    lines; confirm `curl -sI http://<domain>/` redirects.

## Backup and recovery

What exists only in the database: reviews (with the firm's replies) and enquiries.
Everything else is in Git and is rebuilt by a deploy. Settings and secrets live in the
Cloudflare dashboard only: keep a copy of each in a password manager, because a secret
cannot be read back from Cloudflare once saved.

- **Point-in-time restore.** D1 keeps its own history ("Time Travel"; 30 days on the paid
  plan, 7 on the free plan; confirm the current figures in Cloudflare's documentation).
  To undo a mistake: `npx wrangler d1 time-travel restore <database-name> --timestamp=<ISO time>`.
- **A copy outside Cloudflare.** Once a month, and before any change to the schema:
  `npx wrangler d1 export <database-name> --remote --output=futurenest-YYYY-MM-DD.sql`.
  The file holds customers' names, emails and phone numbers: keep it somewhere private,
  never in the repository.
- **Restoring a copy.** Create a new database, run the exported file with
  `npx wrangler d1 execute <new-name> --remote --file=<file>`, and point the `DB` binding at it.
- **Not ready today:** nobody has run a restore. Do it once with a test database before
  the first real review matters.
- **A deleted review or enquiry** is gone from the site at once and recoverable only
  through Time Travel within its window.

## Re-running the checks

The scripts are in the session's scratch folder (`…/scratchpad/launch/security/scripts/`),
which is temporary: `api-test.mjs` (needs the dev server with `REVIEWS_DEV_AUTH=1` and a
test address in `REVIEW_ADMIN_EMAILS`), `d1-test.mjs` and `rl-test.mjs` (wrangler's local
proxy; nothing remote), `auth-test.mjs`, and `csp-run.sh` with `csp-probe.js`. If they are
worth keeping, copy them into `web/scripts/security/`; they use only packages the project
already has.

`web/.env.local` was created for these tests and left in place. It contains
`REVIEWS_DEV_AUTH=1` and `REVIEW_ADMIN_EMAILS=moderator@example.com` (a made-up moderator,
needed to reach the admin area locally). Git ignores it. While it is there, the dev server
shows the review form with the local test sign-in and saves enquiries in memory.
