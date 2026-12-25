# Admin dashboard plan

Status: a plan for the developer's approval. Nothing here is built or configured yet.
Written 2026-12-26. Every limit and price below was read from the vendor's own page on
that date; the sources are numbered and listed at the end. Where a number could not be
confirmed it says "not verified".

## 1. Summary

Build the dashboard inside the existing site, on the stack that is already there:

- **Sign-in:** the Google sign-in that reviews already use, verified on the server, then
  exchanged for a server-side session cookie. Who is an admin is a table in D1, not a
  hidden address and not a build setting.
- **Content:** projects, photos, categories and business details move from
  `src/content/projects.ts` and `src/content/site.ts` into D1.
- **Photographs:** originals and ready-made sizes in Cloudflare R2. Sizes are made once,
  at upload, with the Images binding the Worker already has.
- **Publishing:** the public pages stay prebuilt. "Update website" saves a snapshot of
  the content and starts a normal Workers Build, so the site changes a few minutes
  later. Nothing is rendered per visitor.
- **Cost:** US$0 a month at this firm's scale, on the assumptions in section 12. R2 needs
  a subscription added to the Cloudflare account even though the allowance is free, so
  it needs approval.

The main alternative is a hosted CMS (Sanity is the realistic one). By this plan's own
estimates it would take about 12 to 16 working days against 21 to 29, and cost a second
vendor, a second login system and an editor that is not designed for a phone. Section 4
compares them.

## 2. What exists today

Read from the code on 2026-12-26. A hardening pass was changing `src/lib/reviews/` and
`src/lib/d1.ts` on the same day, so check the details against the files before building.

- `/admin` redirects to `/admin/reviews`, one client page with two areas: reviews
  (waiting, on the website, hidden; approve, hide, reply, delete) and enquiries (call,
  mark as called, delete). It sits outside the `(site)` route group, so it has no 3D,
  nav or smooth scroll.
- Sign-in is Google Identity Services in the browser. The ID token is sent as
  `Authorization: Bearer …` on every admin request and verified with `jose` in
  `src/lib/reviews/auth.ts` (signature, issuer, audience, expiry, `email_verified`).
- An admin is an address listed in the `REVIEW_ADMIN_EMAILS` variable
  (`src/lib/reviews/config.ts`), checked on the server for every admin request in
  `src/lib/reviews/moderator.ts`.
- Reviews and enquiries are in D1 (`db/schema.sql`: tables `reviews`, `enquiries`).
- Projects and photos are typed files (`src/content/projects.ts`, `photos.ts`) with 25
  pictures, 12 MB, in `public/photos`. Business details are in `src/content/site.ts`.
- Every public page is prebuilt at deploy time. `open-next.config.ts` uses the static
  assets incremental cache, which cannot regenerate a page after deploy [O1].

Gaps this plan closes:

| Gap today | Why it matters |
| --- | --- |
| No server session. The Google ID token is the credential and it lasts one hour [G3]. | The owner is sent back to the sign-in button every hour. A sign-in cannot be ended from the server. |
| The admin list is an environment variable. | Adding or removing a staff member needs the developer and the Cloudflare dashboard. |
| An admin is recognised by email address. | Google says to use the `sub` value as the identifier, because an address can change hands [G2]. |
| No record of who did what. | Nothing to look at after a mistake or a break-in. |
| No project editing or photo upload. | Every content change is a code change. |
| No Content-Security-Policy (noted in `next.config.ts`). | The admin area deserves one of its own. |

## 3. What the owner needs, and where it is met

| Capability | Where in this plan |
| --- | --- |
| Secure admin login | Section 7: Google sign-in, server session, server-side check on every request |
| Authorised client accounts | Section 7: `admin_users` table, two roles |
| Account recovery | Section 7: Google's own recovery, plus a break-glass owner list |
| MFA where appropriate | Section 7: Google 2-Step Verification now; an enforced second factor is decision 5 |
| Add completed projects, edit, update descriptions | Sections 6 and 10: project editor |
| Upload multiple photographs, reorder images | Sections 8 and 10 |
| Manage categories, choose featured projects | Sections 6 and 10 |
| Preview before publishing, publish and unpublish | Section 9 |
| Archive or delete safely | Section 9: archive, 30-day trash, owner-only permanent delete |
| Approve and reject reviews | Already built; moves into the new shell unchanged |
| Manage business information | Sections 6 and 10: `settings` table, owner only |

## 4. Options evaluated

### 4.1 The building blocks, with verified limits

| Service | Free allowance (verified) | What costs money | Role in this plan |
| --- | --- | --- | --- |
| Workers | 100,000 requests a day, 10 ms CPU per request; requests for static files are free and unlimited [C1][C3]. Over the daily limit, requests fail with error 1027 [C2]. The 10 ms has "some built-in flexibility" for the odd slow request; a Worker that keeps hitting it is stopped with error 1102 [C2]. | Workers Paid: US$5 a month, 10 million requests and 30 million CPU ms included, 30 s CPU per request by default [C1][C2]. | Runs the site and the admin API. Already in use. |
| Workers Builds | 3,000 build minutes a month, 1 build at a time, 20-minute limit per build [C30]. | Paid plans: 6,000 minutes, then US$0.005 a minute [C30]. | Rebuilds the site when the owner publishes. Already in use. |
| D1 | 5 million rows read and 100,000 rows written a day, 5 GB in total, 500 MB per database, 10 databases, 7 days of Time Travel [C4][C5]. At the daily limit queries return errors until 00:00 UTC [C4]. No egress or per-query charge [C4]. | With Workers Paid: 25 billion reads and 50 million writes a month included, 10 GB per database, 30 days of Time Travel [C4][C5]. | Reviews and enquiries today. Adds content, admins, sessions, audit log, snapshots. |
| R2 | 10 GB stored, 1 million Class A (write, list) and 10 million Class B (read) operations a month. Egress is free. Deleting is free [C11]. | Beyond the allowance: US$0.0185 per GB a month, US$4.50 per million Class A, US$0.36 per million Class B [C11]. R2 must be added to the account through a checkout step first [C12]. Whether that step demands a payment card is **not verified** in the official docs; community reports say it does. | Stores uploaded photographs. New. |
| Images, transformations | 5,000 unique transformations a month. The same picture at two widths is two; format and quality do not count. Over the limit, new transformations fail with error 9422, ones already cached keep working, and nothing is charged [C17]. The Worker binding is billed the same way; `.info()` is free; input up to 20 MB [C18][C19]. | Images Paid: US$0.50 per 1,000 unique transformations above 5,000 [C17]. | Already bound as `IMAGES` for `next/image`. Makes the fixed sizes at upload. |
| Images, hosted storage | None. Storage in Cloudflare Images is on paid plans only [C17]. | US$5 per 100,000 images stored and US$1 per 100,000 delivered a month [C17]. | Not used. R2 does the same job inside the free allowance. |
| Access (Zero Trust) | Free plan up to 50 users; logs kept up to 24 hours [C20]. Onboarding asks for a payment step even on the Free plan; it says you are not charged [C21]. | Pay-as-you-go US$7 a user a month [C20]. | Optional outer gate. See 4.3. |
| Google sign-in | No charge is listed for Sign in with Google. **Not verified** on a pricing page; none was found. | Nothing known. | Identity for reviewers and admins. Already in use. |

### 4.2 Whole approaches compared

A. **Extend the built-in admin** (recommended): Workers, D1, R2, the Images binding and
the existing Google sign-in with server sessions.
B. **The same, with Cloudflare Access** in front of the admin instead of the app's own
sign-in.
C. **Hosted headless CMS.** Sanity is the realistic candidate: its Free plan has 20 seats,
10,000 documents, 100 GB of assets and 100 GB of bandwidth a month, 2 roles, and public
datasets only [M1]. Contentful's Free plan (10 users, 10,000 records, 100,000 API calls a
month, hard caps) is workable too, but the next plan is US$300 a month [M2].
D. **Payload CMS on Cloudflare.** Open source, runs on Workers with D1 and R2 from an
official template [M3].
E. **Git-based CMS** (Decap, TinaCMS) or the admin committing files to GitHub.

| Criterion | A. Built-in, Google sign-in | B. Built-in, Access gate | C. Sanity | D. Payload on Cloudflare | E. Git-based |
| --- | --- | --- | --- | --- | --- |
| Security | Server checks every request against D1. Sessions can be ended at once. MFA depends on each Google account (section 7). The quality of the auth code is ours to get right. | Cloudflare checks identity before the app is reached; the app must still validate the Access token itself [C22][C23]. Can add its own second factor [C24]. | Vendor-run login with its own 2FA (**not verified**). Free datasets are public: anyone can read all content, drafts included, through the API [M1]. | Its own user table and passwords to protect. More code exposed. | Decap: every editor needs a GitHub account with push access to the code repository [M4]. A leaked token can change the site's code. |
| Cost | US$0 (section 12). | US$0 up to 50 users [C20]. | US$0 on Free; US$15 a seat a month on Growth [M1]. | US$0 in principle, but the template's README warns that 10 ms CPU on the Free plan can be too little for sign-in and rendering [M3]. In practice US$5 a month. | US$0. TinaCloud Free: 2 users [M5]. |
| Ease of implementation | Most code to write: about 21 to 29 working days (section 13). | A to D minus the session code, plus Zero Trust setup and token validation. Needs the domain on Cloudflare to cover only `/admin` [C22]. | Least code: about 12 to 16 days. Schemas, a build-time reader, a webhook to start the build. | Middling. A second large app to fit beside this one, or to run as a second Worker. | Decap needs a separate OAuth server when not on Netlify [M4]. |
| Client usability on a phone | Designed for it: six plain screens, the firm's own words. | Same screens, one more login page. | The Studio is a desktop-first editing tool. Usable on a phone, not pleasant (**judgement, not verified by testing**). | A general CMS panel; workable on a phone, not tailored. | Poor. Git terms leak through; each save is a commit and a build. |
| Maintenance | Ours: one codebase, one deploy. No vendor upgrades. | Ours, plus a Zero Trust organisation to look after. | Low on the editor side. Studio and API version upgrades over the years. | Highest: Payload major versions plus Next and OpenNext compatibility. | Low, but repository size grows with every photograph. |
| Storage | D1 5 GB, R2 10 GB free [C4][C11]. | Same. | 100 GB assets [M1]. | D1 and R2, same as A. | In Git. Static asset limits are 20,000 files and 25 MiB each [C2]. |
| Scalability | Far above this firm's needs. The first limits to meet are 100,000 Worker requests a day and 10 ms CPU [C1]. | Same. | Generous. Limits are documents and API calls [M1]. | Same as A, with a heavier Worker. | Build time and repository size grow together. |
| Vendor dependency | Cloudflare and Google only, both already chosen. Data is plain SQL and plain files; easy to export. | Deeper into Cloudflare. | Adds Sanity: content, images and logins live there. | Cloudflare, plus the Payload project's direction. | GitHub becomes part of the editing path. |
| Fit with this project | Best. Same D1, same sign-in, same components for preview, same deploy. | Good once there is a domain. On `workers.dev`, Access covers the whole address, not one path [C27]. | Works with prebuilt pages. Reviews and enquiries stay in D1, so two systems and two admin screens. | Overlaps awkwardly with the existing admin. | Works with prebuilt pages; fights "phones first". |

### 4.3 Why not Cloudflare Access as the login

Access is a good product and its free plan covers this firm. It is not the recommended
first step for four reasons:

1. To cover `/admin` and nothing else it needs a self-hosted application on a domain
   that is an active zone in the account [C22]. The site is on `workers.dev` today.
2. It does not replace the app's own check. Cloudflare's guide says the origin must
   validate the Access token on every request [C22][C23]. The role check (owner or
   editor) is ours either way.
3. It adds a Zero Trust organisation, with a payment step at sign-up [C21], that has to
   be configured, documented and handed over.
4. The owner would pass two sign-in steps unless the app is rewritten to trust the
   Access token in place of its own Google sign-in. Access can use Google as its
   identity provider, with its own OAuth client and callback address [C25], or email a
   one-time code with no provider at all [C26].

It becomes worth adding if the firm wants a second factor that is enforced by the system
and not by each person's Google settings. Access has "independent MFA" with authenticator
apps, security keys and phone biometrics [C24]. Whether that feature is included in the
Free plan is **not verified**: the page does not say.

### 4.4 Why not a CMS

- The owner already has one admin area. A CMS would be a second, with a second login.
- Sanity's free datasets are public [M1]. Unpublished projects and draft text would be
  readable by anyone who finds the project ID.
- The firm's rule is that no identifiable client appears. Keeping originals in a private
  bucket that the firm's own account controls is simpler to reason about.
- The saving is real but modest, because the build-time reader, the publish trigger and
  the image component are needed in every option.

If the developer's time is the binding constraint, Sanity is the fallback. Decision 1.

## 5. Recommended architecture

One Worker, as now. The admin stays a separate part of it: its own route folder
(`src/app/admin`, outside `(site)`), its own API prefix (`/api/admin/*`), its own
headers, and no link from the public pages. Visitors never download admin code. Its
security does not depend on the address being unknown: every admin API call is refused
without a valid session that belongs to an active row in `admin_users` with the right
role.

Why this shape:

- **It reuses what is verified and deployed.** Google sign-in, token verification, D1,
  the Images binding and the Workers Build are all in production already.
- **Public pages stay static.** They are prebuilt and served as files, so content
  changes cannot slow a visitor's first screen, and the public site keeps working if D1
  or R2 is unavailable. Rendering pages per request would have to fit in 10 ms of CPU on
  the Free plan [C1][C2], which a page this long is unlikely to do.
- **Photographs never depend on a monthly quota.** Sizes are made once at upload and
  stored as files. Today each size is made on demand through `next/image` and counts
  against 5,000 unique transformations a month; past that, new sizes fail [C17].
- **One place for the firm's data.** Reviews, enquiries, content and photographs sit in
  one Cloudflare account that the client can own.

```mermaid
flowchart TB
  subgraph people[People]
    visitor[Visitor's phone]
    owner[Owner or staff phone]
  end

  google[Google Identity Services]

  subgraph cf[Cloudflare account]
    assets[(Static assets<br/>prebuilt pages, scripts,<br/>logo frames, villa)]
    worker[Worker<br/>Next.js through OpenNext]
    d1[(D1<br/>reviews, enquiries,<br/>content, admins,<br/>sessions, audit log,<br/>snapshots)]
    r2pub[(R2 public bucket<br/>ready-made photo sizes)]
    r2priv[(R2 private bucket<br/>originals, backups)]
    images[Images binding]
    builds[Workers Builds]
  end

  github[GitHub repository]

  visitor -->|pages and files| assets
  visitor -->|reviews, enquiry form| worker
  visitor -->|photographs| r2pub

  owner -->|Step 1: sign in| google
  owner -->|Step 2: ID token, then session cookie| worker
  worker -->|verify token against Google keys| google
  worker <-->|DB binding| d1
  worker -->|store original| r2priv
  worker -->|resize once| images
  worker -->|store sizes| r2pub
  worker -->|Step 3: Update website starts a build| builds
  github -->|code on push| builds
  builds -->|read latest snapshot| d1
  builds -->|deploy| assets
  builds -->|deploy| worker
```

Until the domain is on Cloudflare, photographs are served by a Worker route (`/media/*`)
that reads the public bucket, because an R2 bucket's own public address (`r2.dev`) is
rate-limited and meant for development only [C13]. Once there is a domain, the bucket gets
a custom domain such as `media.<domain>` and visitors fetch photographs through
Cloudflare's cache without calling the Worker [C13].

### Moving D1 to a binding

Recommended, for production. Reasons:

- Cloudflare's HTTP API allows 1,200 requests in five minutes per user, shared with the
  dashboard and Wrangler; past that, every call is blocked for five minutes [C10]. With
  the HTTP route, a busy hour on the site could lock the developer out of their own
  account's API and stop reviews and enquiries at the same time.
- Cloudflare describes the REST API as mainly for managing databases and the binding as
  the way to query from a Worker [C9].
- No long-lived API token with write access sits in the Worker's settings.
- A binding supports `batch()`, which the publish step needs to write a snapshot as one
  unit.

What the move involves. `src/lib/d1.ts`, as changed on 2026-12-26 and not yet committed,
already uses a binding named `DB` when the Worker has one and falls back to the HTTP API
when it does not. What remains: a `d1_databases` entry named `DB` in `wrangler.jsonc`
(bindings belong in the config file, which Wrangler treats as the source of truth
[C33]); a dedicated secret for the visitor code in `src/lib/reviews/guard.ts`, which is
keyed with the D1 API token today and falls back to a fixed word when there is none; a
check on the deployed Worker that the binding is really picked up; and
`initOpenNextCloudflareForDev` in `next.config.ts` if local development should use a
local D1 [O2]. `reviews-setup-guide.md`, section 7, has the steps.

The HTTP API keeps one job: the build reads the published snapshot through it, because
the token Workers Builds creates for itself has no D1 permission [C29]. That needs a
separate token. Cloudflare lists a "D1 Read" permission [C41]; whether the query endpoint
accepts a read-only token for `SELECT` is **not verified** and is part of the phase 0
spike.

## 6. Database design

New tables, added as numbered migration files (`web/migrations/0002_admin.sql`,
`0003_content.sql`) and applied with `wrangler d1 migrations apply` [C8]. The existing
`db/schema.sql` becomes `0001_reviews_enquiries.sql` unchanged. D1 limits that shape the
design: 2 MB per row or text value, 100 bound parameters per query [C5].

```sql
-- 0002_admin.sql: who may use the admin, their sessions, and what they did.

CREATE TABLE admin_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,       -- lower case; how a person is invited
  google_sub    TEXT    UNIQUE,                -- set at first sign-in; the identity from then on
  name          TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor')),
  status        TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  invited_by    INTEGER REFERENCES admin_users (id),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE admin_sessions (
  id_hash      TEXT    PRIMARY KEY,            -- SHA-256 of the cookie value; the value is never stored
  user_id      INTEGER NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT    NOT NULL DEFAULT (datetime('now')),
  expires_at   TEXT    NOT NULL,               -- 30 days after created_at
  reauth_at    TEXT    NOT NULL DEFAULT (datetime('now')),  -- last fresh Google sign-in
  device       TEXT    NOT NULL DEFAULT ''     -- short label, shown under "Signed-in devices"
);
CREATE INDEX admin_sessions_user   ON admin_sessions (user_id);
CREATE INDEX admin_sessions_expiry ON admin_sessions (expires_at);

CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES admin_users (id),
  action     TEXT    NOT NULL,                 -- 'project.publish', 'photo.delete', 'review.approve', 'user.add' ...
  entity     TEXT    NOT NULL DEFAULT '',
  entity_id  TEXT    NOT NULL DEFAULT '',
  detail     TEXT    NOT NULL DEFAULT '',      -- short JSON; never a customer's name, phone or email
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX audit_log_created ON audit_log (created_at DESC);
```

```sql
-- 0003_content.sql: what the public site shows.

CREATE TABLE categories (                      -- today's Project["kind"]
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  slug       TEXT    NOT NULL UNIQUE,
  name       TEXT    NOT NULL,                 -- 'Residence', 'Interior', 'Commercial fit-out'
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived   INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))
);

CREATE TABLE rooms (                           -- today's ROOMS in photos.ts
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  slug       TEXT    NOT NULL UNIQUE,
  name       TEXT    NOT NULL,                 -- 'Kitchens', 'Bedrooms', 'Stairs' ...
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived   INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))
);

CREATE TABLE projects (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT    NOT NULL UNIQUE,         -- the address: /projects/<slug>; never reused
  title       TEXT    NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories (id),
  locality    TEXT,                            -- NULL until the owner supplies it
  summary     TEXT    NOT NULL DEFAULT '',
  scope       TEXT    NOT NULL DEFAULT '[]',   -- JSON array of short lines: "What we did"
  status      TEXT    NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  featured    INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  loop_src    TEXT,                            -- the short films stay as files in public/loops
  loop_poster TEXT,
  loop_width  INTEGER,
  loop_height INTEGER,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_by  INTEGER REFERENCES admin_users (id),
  deleted_at  TEXT                             -- in the trash since; NULL when not
);
CREATE INDEX projects_status_order ON projects (status, sort_order);

CREATE TABLE photos (
  id         TEXT    PRIMARY KEY,              -- 22 random characters; also the folder name in R2
  project_id INTEGER NOT NULL REFERENCES projects (id),
  source     TEXT    NOT NULL DEFAULT 'r2' CHECK (source IN ('r2', 'static')),
  static_src TEXT,                             -- for pictures that stay in public/, such as loop posters
  width      INTEGER NOT NULL,
  height     INTEGER NOT NULL,
  bytes      INTEGER NOT NULL DEFAULT 0,       -- size of the stored original
  variants   TEXT    NOT NULL DEFAULT '[]',    -- widths that exist, for example [480,800,1200,1920]
  alt        TEXT    NOT NULL DEFAULT '',      -- what the picture shows; required before publishing
  room_id    INTEGER REFERENCES rooms (id),
  is_cover   INTEGER NOT NULL DEFAULT 0 CHECK (is_cover IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  status     TEXT    NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'failed')),
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  created_by INTEGER REFERENCES admin_users (id),
  deleted_at TEXT
);
CREATE INDEX photos_project_order ON photos (project_id, sort_order);
CREATE UNIQUE INDEX photos_one_cover ON photos (project_id) WHERE is_cover = 1 AND deleted_at IS NULL;

CREATE TABLE settings (                        -- business details from site.ts
  key        TEXT PRIMARY KEY,                 -- 'phone', 'whatsapp', 'email', 'hours', 'founder_message' ...
  value      TEXT NOT NULL,                    -- JSON
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by INTEGER REFERENCES admin_users (id)
);

-- What the public site is built from. One snapshot per press of "Update website".
CREATE TABLE site_snapshots (
  version            INTEGER PRIMARY KEY AUTOINCREMENT,
  created_by         INTEGER REFERENCES admin_users (id),
  created_at         TEXT NOT NULL DEFAULT (datetime('now')),
  note               TEXT NOT NULL DEFAULT '',
  build_requested_at TEXT,
  live_at            TEXT                      -- when the admin first saw this version on the site
);

CREATE TABLE site_snapshot_items (
  version INTEGER NOT NULL REFERENCES site_snapshots (version) ON DELETE CASCADE,
  kind    TEXT    NOT NULL CHECK (kind IN ('project', 'categories', 'rooms', 'settings')),
  key     TEXT    NOT NULL,                    -- the project slug, or 'all'
  json    TEXT    NOT NULL,                    -- one project with its photographs: far below 2 MB
  PRIMARY KEY (version, kind, key)
);
```

Notes on the design:

- **Working copy and snapshot are separate.** Edits change the working tables. The site
  is built only from the newest snapshot. A code deploy by the developer therefore never
  publishes half-finished edits, and restoring an older snapshot is a rollback.
- **Soft delete.** `deleted_at` puts a project or photo in the trash. Rows and files are
  removed for good only by an owner, or 30 days later (section 9).
- **Slugs are permanent.** Changing a title does not change the address. A slug is
  generated once, shown to the owner as "web address", and editable only before the
  first publish.
- **No customer data in content tables.** Project text follows the same rule as today:
  no client names.

### How today's content moves

A one-off script, `web/scripts/content/import-from-files.ts`, run once by the developer:

| Today | Becomes |
| --- | --- |
| `Project["kind"]` values (3) | 3 rows in `categories` |
| `ROOMS` in `photos.ts` (6) | 6 rows in `rooms` |
| `projects[]` (5 entries: slug, title, kind, locality, scope, summary) | 5 rows in `projects`, `status = 'published'`, `featured = 1`, `sort_order` from the array order |
| `project.cover` | The project's photo with `is_cover = 1` |
| `project.photos[]`, with `alt` | Rows in `photos`, `sort_order` from the array order, `alt` copied |
| `ROOM_OF` in `photos.ts` | `photos.room_id` |
| Files in `public/photos/<project>/` | Uploaded through the same pipeline as a phone upload (section 8), so they get the same sizes. The files stay in Git until the new path is verified live. |
| `project.loop` and covers under `/loops/` | `loop_*` columns and `photos.source = 'static'`. The films stay in `public/loops`. |
| `site.ts`: phones, email, hours, stats, founder message, location | Rows in `settings`. Values not supplied stay `null` and stay off the page, as now. |
| `services`, `processSteps`, `beforeAfter` | Stay in `projects.ts`. They are page design, not client content. Decision 9 if the owner wants them editable. |

After the import the script writes the first snapshot and a copy of it to
`src/content/generated/site-content.json`, which is committed. `projects.ts` keeps its
types and exports the same shapes, now read from that file, so components do not change.
The committed copy also lets `npm run dev` work with no database.

## 7. Authentication and authorisation

### Who is an admin

- A row in `admin_users` with `status = 'active'`.
- Two roles. **Owner:** everything, including people, business details, permanent delete
  and restoring an old version. **Editor:** projects, photos and reviews. Whether editors
  see enquiries is decision 9.
- **Break-glass owners:** addresses in the existing `REVIEW_ADMIN_EMAILS` variable are
  always treated as owners, even with no row. This is how the first owner gets in, and
  how the firm gets back in if the table is damaged. Only someone with the Cloudflare
  account can change it.
- A person is matched by Google's `sub` once they have signed in, as Google advises [G2].
  The email address is used only for the invitation and the first sign-in.

### Sign-in and sessions

```mermaid
sequenceDiagram
  participant P as Owner's phone
  participant G as Google
  participant W as Worker
  participant D as D1

  P->>W: Open /admin
  W-->>P: Sign-in page (no data)
  P->>G: Sign in with Google (popup, with a nonce)
  G-->>P: ID token (valid one hour)
  P->>W: POST /api/admin/session with the ID token
  W->>G: Fetch signing keys (cached)
  W->>W: Verify signature, issuer, audience, expiry, nonce, email_verified
  W->>D: Find admin_users by google_sub, else by email
  alt not an active admin
    W-->>P: 403, nothing else
  else active admin
    W->>D: Insert admin_sessions (hash of a random 256-bit value)
    W-->>P: Set-Cookie __Host-fn_admin (HttpOnly, Secure, SameSite=Strict, 30 days)
  end
  P->>W: Any /api/admin/* request (cookie sent by the browser)
  W->>D: Session valid? User active? Role allows this action?
  W-->>P: Data, or 401 / 403
```

Rules the server enforces on every admin request, in this order:

1. The request comes from this site's own pages (the same-origin check already written
   in `src/lib/reviews/guard.ts`). With `SameSite=Strict` this closes cross-site request
   forgery.
2. The cookie matches a session row that has not expired.
3. The user is active.
4. The role allows the action.
5. For sensitive actions (adding or removing people, permanent delete, changing business
   details, restoring an old version) the last fresh Google sign-in is under 15 minutes
   old. If not, the app asks for Google sign-in again and continues.

Session behaviour:

- 30 days, then sign in again. Long enough that the owner is not asked every hour, as
  now.
- "Sign out" deletes the session row. "Sign out everywhere" deletes all of a user's rows.
- Disabling a user deletes their sessions in the same statement. It takes effect at once.
- Sessions are in D1, not in a signed token, so they can be listed and ended.

Admin responses carry `Cache-Control: no-store`, `X-Robots-Tag: noindex`, and a
Content-Security-Policy that allows only this site and Google's sign-in addresses
(`https://accounts.google.com/gsi/client` for scripts, `https://accounts.google.com/gsi/`
for frames and connections [G1]).

### MFA

A second factor is appropriate here: the admin can change what the public sees, and it
shows customers' names and phone numbers.

- **At launch:** every admin Google account must have Google 2-Step Verification on. It
  is on the handover checklist. The app cannot check it: Google's ID token carries no
  claim that says how the person signed in [G2].
- **Enforced second factor, if wanted (decision 5):** either a passkey step inside the
  app (fingerprint or face on the phone, about 2 to 3 days of work), or Cloudflare Access
  with independent MFA once there is a domain [C24]. Not built until approved.

### Recovery

| Situation | What happens |
| --- | --- |
| Admin forgets their password or loses their phone | Google's account recovery. The site holds no password. At handover each admin sets a recovery phone and email on their Google account and saves backup codes. |
| An admin's Google account is taken over | An owner disables that person in People. Sessions end at once. |
| The only owner loses their Google account for good | Whoever holds the Cloudflare account changes `REVIEW_ADMIN_EMAILS` to a new address and deploys. This is why the Cloudflare account needs its own 2FA and saved backup codes [C37]. |
| A device is lost while signed in | "Sign out everywhere" from another device, or an owner disables and re-enables the user. |

### Adding and removing a second staff member

Add: an owner opens People, enters the person's Gmail address and picks a role. A row is
created with no `google_sub`. The person opens `/admin` and signs in with that Google
account; the first sign-in fills in `google_sub`. No password is created or sent.

Remove: an owner opens People and taps Disable. The row stays for the audit log; the
sessions go. The last active owner cannot be disabled or demoted.

Only Gmail or Google Workspace addresses are accepted, because only for those is Google
the authority on who owns the mailbox [G2]. The Google client's audience stays
"External", so that staff with ordinary Gmail accounts can sign in [G4]; who gets into
the admin is decided by `admin_users`, not by Google.

## 8. Image upload and optimisation

### Limits

| Limit | Value | Why |
| --- | --- | --- |
| Accepted formats | JPEG, PNG, WebP, HEIC | All are accepted as input by Cloudflare Images [C19] |
| Size per file as sent | 15 MB | The Images binding takes up to 20 MB [C18][C19]; the Worker accepts request bodies up to 100 MB [C2] |
| Smallest picture | 1,200 px on the long edge | Below that it looks soft on a phone at full width |
| Photos per project | 40 | Keeps a project page loadable on mobile data |
| Files per upload action | 20, sent one at a time | A dropped connection loses one photo, not twenty |

### Steps

1. **Pick.** The owner taps "Add photos" and chooses several from the phone's gallery.
2. **Shrink on the phone.** The browser redraws each picture to at most 3,000 px on the
   long edge as JPEG. This cuts a typical phone photo to about 1 to 2 MB, which matters
   on mobile data, and it drops the location and device details stored inside phone
   photos. If the browser cannot read the file, it is sent as it is.
3. **Send.** One request per photo to `POST /api/admin/photos`, with a progress bar per
   photo and a retry button on failure.
4. **Check on the server.** Session and role; size; the real format, width and height
   read with the binding's `.info()` call, which is free [C17][C18]. The file name and
   the browser's stated type are not trusted.
5. **Store the original** in the private bucket at `originals/<photo id>.<ext>`. It is
   never served to the public. R2's `put` needs a body of known length, so the Worker
   reads the file into memory first [C16]; 15 MB is far inside R2's 5 GiB limit for one
   upload [C14] and the Worker's 128 MB of memory [C2].
6. **Make the sizes once** with the Images binding: 480, 800, 1,200 and 1,920 px wide in
   WebP, plus one 1,200 px JPEG for link previews in WhatsApp and search results. Stored
   in the public bucket at `p/<photo id>/<width>.webp`. Metadata is stripped.
7. **Record** the row in `photos` with `status = 'ready'`. The editor then asks for a
   one-line description and a room.

Five transformations per photo, counted once, in the month of upload [C17]. Whether AVIF
is worth adding is left to the spike: Cloudflare's limits page says AVIF is limited to
1,200 pixels and falls back to WebP or JPEG when encoding would be slow [C19].

### How the public site reads them

- The snapshot holds each photo's id, width, height, available widths and description.
- A small image component builds `srcset` from those widths, pointing at
  `<media base>/p/<id>/<width>.webp`. `next/image` keeps its layout behaviour through a
  custom loader file [O3]; pictures that stay in `public/` keep using the current
  `/_next/image` path.
- These pictures no longer go through `/_next/image`, so they use no transformation quota
  after upload. This also matters technically: the adapter's image route fetches local
  paths from the static assets binding (`node_modules/@opennextjs/cloudflare/dist/cli/templates/images.js`),
  so it cannot read a photo that lives in R2 behind a Worker route.
- The media base is `/media` (a Worker route reading R2) until the domain is on
  Cloudflare, then `https://media.<domain>` (the bucket's custom domain) [C13].

### Cache invalidation

- **Photographs never change in place.** A photo's address contains its random id. A
  replaced photo is a new id. So every photo response carries
  `Cache-Control: public, max-age=31536000, immutable`, and nothing ever needs purging in
  normal use.
- **Pages change only by a new build.** The prebuilt pages are replaced as a set when the
  build deploys. There is no page cache to purge on `workers.dev`.
- **Urgent removal.** If a photo must come down now (for example a homeowner objects):
  delete it in the admin, which removes the files from R2 at once, then press "Update
  website". On a custom media domain, also purge that photo's addresses from Cloudflare's
  cache in the dashboard. Copies already in a visitor's browser cannot be recalled.

Draft photos are in the public bucket before the project is published. Their addresses
contain 128 random bits and are not listed anywhere [C13], but they are not secret in the
strict sense. If that is not acceptable, sizes can be kept private until first publish at
the cost of one more copy step. Decision 11.

## 9. Preview, publish, unpublish, archive, delete

- **Preview.** "Preview" on a project opens the real project page layout inside the
  admin, drawn in the browser from the working copy with the same components the public
  page uses. No server rendering, so no CPU concern. A bar across the top says "Preview.
  Not on the website yet."
- **Publish and unpublish** are a switch on each project. Flipping it changes the working
  copy only.
- **Update website.** A bar on every admin screen says how many changes are not on the
  website yet. Pressing it:
  1. Checks every published project: a title, a category, a cover, at least one photo, a
     description on every photo. Problems are listed with links; nothing is published
     until they are fixed.
  2. Writes a new snapshot in one batch.
  3. Calls the Workers Builds deploy hook. A hook is a secret address; a POST to it
     starts a build of one branch, repeated calls while a build is still queued do not
     stack up, and the limit is 10 builds a minute per Worker [C31].
  4. Shows "Updating the website. This takes a few minutes." and checks a small file on
     the public site (`/content-version.json`) until it shows the new version, then
     "Live". The build time has **not been measured** for this plan; measure it in
     Workers Builds during phase 0.
- **If the build fails,** the public site stays exactly as it was. After 15 minutes the
  bar says the update did not finish and to contact the developer.
- **Restore an earlier version** (owner only): pick an older snapshot from a dated list;
  it is copied forward as a new snapshot and built.
- **Archive.** Takes a project off the site and out of the main list, keeps everything.
  Reversible with one tap.
- **Delete.** Moves a project or photo to Recently deleted for 30 days. Reversible.
- **Delete for good** (owner only, fresh sign-in, type the project title to confirm).
  Removes the rows and the files in both buckets. Items older than 30 days are removed
  the same way the next time an owner opens Recently deleted. Old snapshots that mention
  a deleted photo are kept as text, but cannot be restored to a state with that photo.

Why a rebuild and not instant publishing: the current cache setup serves build-time pages
only, and its own documentation says revalidation is not supported [O1]. Instant
publishing needs an R2 cache, a tag cache in D1 and runtime rendering [O1], and runtime
rendering of the home page has to fit the Free plan's 10 ms of CPU [C1]. (The pieces
themselves are free: Durable Objects, which the adapter's revalidation queue uses, are
available on the Free plan [C39].) On Workers Paid
(US$5 a month, 30 s of CPU [C1][C2]) that route is sound and publishing would take
seconds. Decision 2.

## 10. Dashboard, screen by screen

Phone first: one column, 44 px touch targets, large type, the firm's plain words, no
table that scrolls sideways. A bottom tab bar with four items; the rest under More.
Every destructive action asks once, in a sentence that says what will happen.

1. **Sign in.** The firm's name, one "Sign in with Google" button, one line of help:
   "Use the Google account your developer added." Nothing else.
2. **Home.** What needs attention, as large rows: new enquiries (count), reviews waiting
   (count), changes not on the website yet (count, with the Update website button), and
   "Add a project".
3. **Projects.** A list of cards: cover, title, town, a status chip (Draft, On the
   website, Archived), a star for featured. Filter chips for status and category. A
   "Reorder" mode with up and down arrows on each card; dragging is offered as well but is
   never the only way.
4. **Project editor.** One long form, saved as you go, in this order:
   - Photos: a grid. "Add photos" opens the gallery. Each tile has: make cover, describe
     (the one-line description, with an example), room, move earlier, move later, delete.
     Upload progress per tile.
   - Title, category, town.
   - Short description (with a character count) and "What we did" (a list of short
     lines; add, remove, reorder).
   - Featured on the home page (switch).
   - On the website (switch).
   - Preview, Archive, Delete.
5. **Reviews.** Today's screen: Waiting, On the website, Hidden; Approve, Hide, Reply,
   Delete.
6. **Enquiries.** Today's screen: Call, Mark as called, Delete.
7. **More → Categories.** Two short lists, project categories and rooms: add, rename,
   reorder, archive. One in use cannot be deleted, only archived.
8. **More → Business details** (owner). Phone and WhatsApp number, email, opening hours,
   founder's message, years and project count, office landmark and map link. Each field
   says where it appears on the site. Saving needs a fresh sign-in.
9. **More → People** (owner). Each person with role, last sign-in and signed-in devices.
   Add a person, change role, disable, sign out everywhere.
10. **More → Recently deleted** (owner sees Delete for good; editors see Restore).
11. **More → Activity.** The audit log as plain sentences: "Aghil published Two-storey
    residence, 26 Dec, 4:10 pm."
12. **More → Website versions** (owner). Dated snapshots with Restore.

Reviews and enquiries keep their current behaviour and move behind the session.

## 11. Cloudflare configuration required

| Item | Where | Value or purpose | Secret |
| --- | --- | --- | --- |
| D1 binding `DB` | `wrangler.jsonc` → `d1_databases` | The existing reviews database, plus `migrations_dir` | No |
| R2 binding `MEDIA` | `wrangler.jsonc` → `r2_buckets` | Public bucket: ready-made sizes | No |
| R2 binding `ORIGINALS` | `wrangler.jsonc` → `r2_buckets` | Private bucket: originals and backup files | No |
| Images binding `IMAGES` | `wrangler.jsonc` → `images` | Already present | No |
| `keep_vars: true` | `wrangler.jsonc` | Already present. Without it Wrangler overwrites dashboard variables on deploy [C33] | No |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Worker → Settings → Variables and Secrets, and Settings → Build → Build variables and secrets | The Google client ID | No |
| `REVIEW_ADMIN_EMAILS` | Worker → Settings → Variables and Secrets | Break-glass owners | Treat as one |
| `VISITOR_CODE_SECRET` (new) | Worker secret | Key for the enquiry form's visitor code, replacing the API token in that role | Yes |
| `DEPLOY_HOOK_URL` (new) | Worker secret | The deploy hook address; anyone who has it can start builds [C31] | Yes |
| `CONTENT_READ_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID` | Build variables and secrets | Lets the build read the snapshot. Build variables are not visible to the running Worker [C29] | Token: yes |
| `CLOUDFLARE_D1_API_TOKEN` | Removed from the Worker once the binding is live | No longer needed at runtime | n/a |
| Deploy hook | Worker → Settings → Builds → Deploy Hooks, on the production branch [C31] | Started by "Update website" | The address is |
| R2 subscription | Dashboard → Storage & databases → R2 → Overview, checkout [C12] | Needed once before any bucket | n/a |
| Lifecycle rule | Private bucket → Settings → Object lifecycle rules [C15] | Delete `backups/` files after 180 days | No |
| Custom domain for the site | Worker → Settings → Domains & Routes, or `routes` with `custom_domain: true` [C28] | When the domain is an active zone | No |
| Custom domain for media | R2 public bucket → Settings → Custom domains [C13] | `media.<domain>` | No |
| Rate limiting rule | Zone → Security → WAF. The Free plan has one rule, counted per IP over 10 seconds [C38] | On `/api/admin/session`. Needs a zone | No |
| Access application (only if decision 4 goes that way) | Zero Trust → Access controls → Applications [C22]. Account limits (500 applications, 50 identity providers) are far above need [C42] | Path `/admin` and `/api/admin` | AUD tag is config, not secret |

Secrets set in the dashboard or with `wrangler secret put` are not removed by a deploy
[C33][C34]. Bindings are different: they must be in `wrangler.jsonc`, because Wrangler
deploys what the file says [C33].

## 12. Estimated monthly operating cost

Assumptions. They are planning figures, not facts about the firm; change them and the
table changes.

- Up to 5 new projects a month, 12 photos each: 60 photos a month, 720 a year.
- Each photo stored: an original of about 1.5 MB after shrinking, plus five sizes of about
  1 MB together. About 2.5 MB a photo.
- Up to 3 admin accounts.
- Up to 20 presses of "Update website" a month, 5 minutes a build (**not measured**).
- Up to 1,000 visits a day (**not measured**; no analytics script was found in `src/`).
- One Cloudflare account on the Workers Free plan.

| Item | Expected use | Free allowance | Monthly cost |
| --- | --- | --- | --- |
| Workers requests | Under 50,000 a day at 1,000 visits (pages, two API calls and optimised images each go through the Worker today; **estimate**) | 100,000 a day [C1] | US$0 |
| Workers Builds | About 100 minutes | 3,000 minutes [C30] | US$0 |
| D1 | A few thousand rows written a month; storage in MB | 100,000 writes a day, 5 GB [C4] | US$0 |
| R2 storage | 1.8 GB after year one, growing 1.8 GB a year | 10 GB [C11] | US$0 for about five years |
| R2 operations | About 400 writes a month; reads mostly from cache | 1 million and 10 million [C11] | US$0 |
| Image transformations | 300 a month for uploads, plus today's `next/image` use for pictures that stay in `public/` | 5,000 unique a month [C17] | US$0 |
| Google sign-in | A few sign-ins a week | No charge listed (**not verified**) | US$0 |
| Cloudflare Access | Not used unless approved | 50 users [C20] | US$0 |
| **Total recurring** | | | **US$0** |

Not in the table: the domain's yearly registration fee, paid to its registrar (**not
verified**; the domain was not yet registered when the site address was checked on
2026-12-26, per the note in `src/content/site.ts`).

When money would first be needed:

- **Traffic or CPU.** Workers Paid, US$5 a month for the account [C1]. It also lifts D1 to
  30 days of Time Travel [C5] and makes instant publishing practical.
- **Storage past 10 GB.** About US$0.02 per extra GB a month [C11].
- **A second factor through Access beyond 50 users.** Not a realistic case here.

## 13. Complexity and implementation plan

Overall complexity: medium. Nothing new in kind (the site already has D1, sign-in and an
admin page), but the photo pipeline and the phone-first editor are real work. Effort is
for one developer who knows this codebase, in working days, and is an estimate.

| Phase | What | Effort | Done when |
| --- | --- | --- | --- |
| 0. Decisions and spike | Approvals from section 18. Create or confirm the client-owned Cloudflare account. Add R2. Spike: one phone photo through upload, five sizes, R2, measured against the 10 ms CPU limit; build reading D1 with a read-only token; build time. | 1–2 | The spike's numbers are written into this document |
| 1. Sign-in foundation | Migrations `0002`. Session endpoint, cookie, role checks, step-up, audit log. New admin shell and navigation. People screen. Existing reviews and enquiries APIs moved to the session. D1 binding live. CSP for `/admin`. | 3–4 | Owner stays signed in for 30 days; a disabled user is out at once; old Bearer route removed |
| 2. Content model | Migrations `0003`. Import script. Snapshot writer. Build-time reader and `site-content.json`. `projects.ts` and `site.ts` read from it. | 3–4 | The public site looks identical, built from the snapshot |
| 3. Photo pipeline | Upload endpoint, validation, sizes, both buckets, `/media` route, image component and loader, existing photos re-imported. | 4–5 | A photo taken on an Android phone appears in preview within seconds at four sizes |
| 4. Project editor | Projects list, editor, reorder, categories and rooms, featured, preview. Phone first, checked at 390 px. | 5–7 | The owner adds a project with ten photos from a phone without help |
| 5. Publishing | Update website, checks, deploy hook, live detection, versions and restore, archive, trash, permanent delete. | 2–3 | A change is live within one build; a failed build leaves the site untouched |
| 6. Business details, hardening, handover | Business details screen. Rate limits. Backups (section 14). End-to-end checks on real phones. Owner's guide. Handover (sections 15, 16). | 3–4 | Handover checklist complete |
| **Total** | | **21–29 days** | |

Each phase can ship on its own. Phases 1 and 2 change nothing the visitor sees.

Risks to settle in phase 0:

- Upload processing may exceed 10 ms of CPU on the Free plan. The resizing itself runs in
  the Images service, not in the Worker, but this is **not verified** by measurement. If
  it does not fit: make sizes one per request from the browser, or move to Workers Paid.
- The read-only token may not be accepted by D1's query endpoint (**not verified**). If
  not: give the build an edit-scoped token limited to this account, kept only in build
  secrets.
- Android's gallery picker and HEIC from iPhones need testing on real devices.

## 14. Backup and recovery

| What | Protection | Recovery |
| --- | --- | --- |
| D1 (everything in tables) | Time Travel: always on, restore to any minute in the last 7 days on the Free plan, no cost [C5][C6]. | `wrangler d1 time-travel restore <db> --timestamp=…`. It overwrites the database in place and can itself be undone [C6]. |
| D1, longer than 7 days | A weekly full export, `wrangler d1 export <db> --remote --output=…` [C7], kept in the private bucket under `backups/` and copied off Cloudflare (the client's Google Drive). Run by hand from a checklist at first; an export blocks other queries while it runs [C7]. | `wrangler d1 execute <db> --remote --file=…` into a new database [C7]. |
| Published content | Every snapshot is kept in D1. | Restore from Website versions. |
| Original photographs | Never overwritten: each has its own id. Deletes go through a 30-day trash. | Restore from trash. After permanent delete there is no copy unless the monthly off-site copy has it. |
| Ready-made sizes | Can always be remade from originals. | A "rebuild sizes" script. |
| All of R2 | A monthly copy of the private bucket to storage outside Cloudflare. R2 lifecycle rules can expire old files [C15]; the page does not mention object versioning (**not verified** either way). | Copy back. |
| Code and configuration | Git. `wrangler.jsonc` holds every binding. | Redeploy. |
| Secrets | Cannot be read back from Cloudflare [O4]. A list of names, purposes and how to remake each one is kept in the handover document; values live in the owner's password manager. | Remake and set again. |

A restore drill (restore last week's export into a scratch database, open the admin
against it) is part of phase 6 and of the yearly check.

## 15. Client ownership and account transfer

Principle: the client owns every account in their own name from the start; the developer
is a member with the access the work needs. Moving data between accounts later is the
expensive path.

Where things are today, from the repository: the code is at
`github.com/JITHESH145/3d-website`; the live address `3d-website.jitheshps559.workers.dev`
is on a Cloudflare account subdomain that looks like the developer's. Who holds the
Google Cloud project and the domain is not recorded in the repository.

| Asset | Should be held by | How to get there | Note |
| --- | --- | --- | --- |
| Cloudflare account (Worker, D1, R2, builds, secrets) | The client, under the firm's email, with 2FA and saved backup codes [C37] | Best: create the client's account now and deploy there before real reviews, enquiries or photos exist. Then add the developer as a member; a Super Administrator can invite another [C35]. | A Worker cannot simply be handed to another account; it is deployed again there, with a new D1 (export and import [C7]), new buckets, new secrets, a new deploy hook and a new `workers.dev` address (**no transfer feature was found; not verified**). If the developer's account is kept instead, the client can be made Super Administrator and the developer can later leave it [C35]. |
| Domain | The client, at the registrar, in the firm's name | Register it from the client's own registrar account. Add it to the client's Cloudflare account and point the nameservers there. | Moving a zone between Cloudflare accounts later means adding it to the new account and changing nameservers again [C36]. |
| Google Cloud project (OAuth client) | The client's Google account as Owner | In the Cloud console, IAM → Grant access → Owner, done in the console [G5]. Or create the project from the client's account in the first place. | The client ID is public and stays the same when owners change. Keep the support email on the consent screen pointing at the firm. |
| GitHub repository | Agreed in writing. Either the client's GitHub account or organisation, with the developer as collaborator, or the developer's with the client given access. | Settings → Danger Zone → Transfer; the new owner has one day to accept; the old address redirects [H1]. | Workers Builds needs the Cloudflare GitHub App installed on the account that owns the repository [C32]. What happens to the connection on transfer is not documented (**not verified**); plan to reconnect and run one test build. |
| Admin accounts | Each person's own Google account | People screen | Never a shared login. |
| API tokens | The client's Cloudflare user, or account-owned tokens where supported [C40] | Recreate at handover | A user's tokens stop being useful when that user leaves. Workers Builds supports only user tokens for now [C29]. |

Order of work for a transfer to a new Cloudflare account, if it happens after launch:
export D1; copy both buckets; deploy the Worker in the new account; import D1; set
secrets and variables; create the deploy hook; add the new address to the Google client's
JavaScript origins; test sign-in, a review, an enquiry and an upload; move the domain;
remove the old Worker last.

## 16. Client handover checklist

Accounts and access

- [ ] Cloudflare account is in the client's name; 2FA on; backup codes stored by the client.
- [ ] Developer's role on the Cloudflare account agreed and set (kept for maintenance, or removed).
- [ ] Domain registered in the firm's name; renewal date and card known to the client.
- [ ] Google Cloud project lists the client's Google account as Owner.
- [ ] GitHub repository ownership agreed in writing; client has access.
- [ ] Each admin has their own row in People; no shared account.
- [ ] Each admin's Google account has 2-Step Verification, a recovery phone and email.
- [ ] `REVIEW_ADMIN_EMAILS` holds the owner's address and one fallback the client controls.

Configuration

- [ ] Every secret in section 11 is set; names and purposes are listed in the handover note; no values in Git, email or chat.
- [ ] Old tokens made during development are deleted.
- [ ] Google client's JavaScript origins list only live addresses and the local one.
- [ ] Deploy hook works from "Update website".

Proof it works, done by the owner on their own phone

- [ ] Sign in; stay signed in the next day.
- [ ] Add a project with photos; preview; publish; see it on the site.
- [ ] Unpublish; archive; delete; restore from Recently deleted.
- [ ] Approve a review, reply, hide it.
- [ ] Mark an enquiry as called.
- [ ] Add a second person, then disable them.
- [ ] Restore an earlier website version.

Safety net

- [ ] One full D1 export and one copy of the originals bucket stored outside Cloudflare.
- [ ] A restore has been tried once.
- [ ] The client knows who to call, and what the developer will and will not do after handover.
- [ ] A two-page owner's guide in plain language, with screenshots from a phone.
- [ ] `/privacy` wording checked by the owner, including that photographs and admin sign-ins are stored with Cloudflare.

## 17. Not verified

- Whether adding R2 requires a payment card. The official page says only to "complete the
  checkout flow" [C12].
- Whether Access independent MFA is in the Zero Trust Free plan [C24].
- Whether Sign in with Google has any charge or quota that matters at this scale.
- Whether D1's query endpoint accepts a token with only "D1 Read" [C41].
- Whether a Worker can be moved between Cloudflare accounts without redeploying.
- What happens to a Workers Builds connection when the GitHub repository is transferred.
- Whether R2 has object versioning.
- Build time, upload CPU time, and visitor numbers: none measured.
- Sanity's 2FA and its Studio's behaviour on a phone: not tested.
- The domain's registration status and price.
- The root `CLAUDE.md` says the Free plan limits server code to 3 MB compressed.
  Cloudflare's limits page read on 2026-12-26 says the limit is 64 MiB uncompressed and
  that there is no compressed limit [C2]; Payload's Cloudflare template says the same
  [M3]. Worth re-checking before relying on either.

## 18. Decisions that need the developer's approval

1. **Approach.** Built-in admin on Cloudflare (recommended), or Sanity as the editor.
2. **Publishing speed and plan.** Stay on Workers Free with publish-by-rebuild, a few
   minutes (recommended), or pay US$5 a month for Workers Paid and build instant
   publishing.
3. **R2.** Add the R2 subscription to the Cloudflare account. Free allowance, but usage
   beyond it is billable and a checkout step is required. Whose account and whose card.
4. **Login model.** Google sign-in with server sessions and the D1 admin table
   (recommended), or Cloudflare Access as the gate.
5. **Second factor.** Google 2-Step Verification required by policy at launch
   (recommended), or an enforced second factor: an in-app passkey step (2 to 3 more days)
   or Access independent MFA.
6. **D1 binding.** Use the `DB` binding in production and keep the HTTP API only for the
   build-time reader.
7. **One Worker or two.** Keep the admin in the site's Worker (recommended), or split it
   into a second Worker so the public Worker holds no write access to R2. The split adds a
   second build and shared code to manage.
8. **Ownership and timing.** Create the client-owned Cloudflare account and deploy there
   before the admin is built (recommended), or transfer at handover. Who owns the GitHub
   repository and the Google Cloud project.
9. **Scope.** Which business details the owner may edit. Whether editors see enquiries.
   Whether services, process steps and before/after become editable. Whether an "All
   projects" page is added for projects that are published but not featured. Alerts for
   new enquiries (not in this plan).
10. **Domain.** Register `future-nest.in` or choose another, in the firm's name. It
    unlocks the media domain, the rate limiting rule and, if wanted, Access.
11. **Photographs.** Keep originals (recommended) or only the sizes. WebP only, or WebP
    plus AVIF after the spike. Whether draft photos may sit in the public bucket at
    unguessable addresses.
12. **Retention.** 30 days in Recently deleted; how long enquiries are kept.
13. **Time.** 21 to 29 working days for the full plan, or a first release of phases 0 to
    5.

## 19. Sources

All checked on 2026-12-26.

Cloudflare

- [C1] Workers pricing — https://developers.cloudflare.com/workers/platform/pricing/
- [C2] Workers limits — https://developers.cloudflare.com/workers/platform/limits/
- [C3] Static assets billing and limitations — https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- [C4] D1 pricing — https://developers.cloudflare.com/d1/platform/pricing/
- [C5] D1 limits — https://developers.cloudflare.com/d1/platform/limits/
- [C6] D1 Time Travel — https://developers.cloudflare.com/d1/reference/time-travel/
- [C7] D1 import and export — https://developers.cloudflare.com/d1/best-practices/import-export-data/
- [C8] D1 migrations — https://developers.cloudflare.com/d1/reference/migrations/
- [C9] Query D1 — https://developers.cloudflare.com/d1/best-practices/query-d1/
- [C10] Cloudflare API rate limits — https://developers.cloudflare.com/fundamentals/api/reference/limits/
- [C11] R2 pricing — https://developers.cloudflare.com/r2/pricing/
- [C12] R2 get started — https://developers.cloudflare.com/r2/get-started/
- [C13] R2 public buckets — https://developers.cloudflare.com/r2/buckets/public-buckets/
- [C14] R2 limits — https://developers.cloudflare.com/r2/platform/limits/
- [C15] R2 object lifecycles — https://developers.cloudflare.com/r2/buckets/object-lifecycles/
- [C16] R2 Workers API — https://developers.cloudflare.com/r2/api/workers/workers-api-reference/
- [C17] Images pricing — https://developers.cloudflare.com/images/pricing/
- [C18] Images binding — https://developers.cloudflare.com/images/transform-images/bindings/
- [C19] Images limits and formats — https://developers.cloudflare.com/images/get-started/limits/
- [C20] Zero Trust plans — https://www.cloudflare.com/plans/zero-trust-services/
- [C21] Cloudflare One setup — https://developers.cloudflare.com/cloudflare-one/setup/
- [C22] Access self-hosted public application — https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/
- [C23] Validating the Access token — https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- [C24] Access independent MFA — https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/independent-mfa/
- [C25] Access with Google as identity provider — https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/google/
- [C26] Access one-time PIN — https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/
- [C27] workers.dev — https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- [C28] Workers custom domains — https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- [C29] Workers Builds configuration — https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- [C30] Workers Builds limits and pricing — https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
- [C31] Workers Builds deploy hooks — https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/
- [C32] Workers Builds GitHub integration — https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- [C33] Wrangler configuration — https://developers.cloudflare.com/workers/wrangler/configuration/
- [C34] Workers secrets — https://developers.cloudflare.com/workers/configuration/secrets/
- [C35] Manage account members — https://developers.cloudflare.com/fundamentals/manage-members/manage/
- [C36] Move a domain between accounts — https://developers.cloudflare.com/fundamentals/manage-domains/move-domain/
- [C37] Cloudflare account 2FA — https://developers.cloudflare.com/fundamentals/user-profiles/2fa/
- [C38] WAF rate limiting rules — https://developers.cloudflare.com/waf/rate-limiting-rules/
- [C39] Durable Objects pricing (read for the instant-publishing alternative) — https://developers.cloudflare.com/durable-objects/platform/pricing/
- [C40] Create an API token — https://developers.cloudflare.com/fundamentals/api/get-started/create-token/
- [C41] API token permissions — https://developers.cloudflare.com/fundamentals/api/reference/permissions/
- [C42] Cloudflare One account limits — https://developers.cloudflare.com/cloudflare-one/account-limits/

OpenNext

- [O1] Caching — https://opennext.js.org/cloudflare/caching
- [O2] Bindings — https://opennext.js.org/cloudflare/bindings
- [O3] Image optimisation — https://opennext.js.org/cloudflare/howtos/image
- [O4] Environment variables — https://opennext.js.org/cloudflare/howtos/env-vars

Google

- [G1] Get a Google API client ID — https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- [G2] Verify the Google ID token — https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- [G3] Sign in with Google JavaScript reference — https://developers.google.com/identity/gsi/web/reference/js-reference
- [G4] Manage app audience — https://support.google.com/cloud/answer/15549945
- [G5] Granting access in IAM — https://docs.cloud.google.com/iam/docs/granting-changing-revoking-access

CMS vendors

- [M1] Sanity pricing — https://www.sanity.io/pricing
- [M2] Contentful pricing — https://www.contentful.com/pricing/
- [M3] Payload, Cloudflare D1 template — https://github.com/payloadcms/payload/tree/main/templates/with-cloudflare-d1
- [M4] Decap CMS, GitHub backend — https://decapcms.org/docs/github-backend/
- [M5] TinaCMS pricing — https://tina.io/pricing

GitHub

- [H1] Transferring a repository — https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository
