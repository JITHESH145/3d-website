# Future Nest Builders & Interiors — marketing site

Marketing website for a construction and interior-design company in Kerala, India
(sites around Chalakudy, Koratty, Muringoor, Kaipamangalam and Thrissur). The developer
is the user; the company owner is their client.

**The one job:** make a homeowner who is about to build or renovate trust this company
enough to call. The 3D, the animation and everything else serve that.

**The feel:** premium, cinematic, dark, glassy. Deep navy-black backgrounds, a
copper/rose-gold accent taken from the logo, frosted-glass surfaces, large confident
typography, real project photography, motion that feels engineered rather than
decorative. Not a template, not a generic AI landing page.

`PRODUCT.md` and `DESIGN.md` at this root are the detailed sources of truth for strategy
and for the visual and motion system. Read them before any design or UI work.

## Folder zones

### 1. Source material — read and copy from, never modify

- `logo animation/frames/desktop/frame_0001.webp` … `frame_0119.webp` (1920x1080) and
  `logo animation/frames/mobile/` (960x540, same names). The 24fps logo reveal for
  scroll scrubbing, watermark already removed.
- `future nest-01.png` — the static logo.
- `assets/pictures ` — **the folder name has a trailing space; always quote the path.**
  38 project photos named `futurenest_<date>_<postcode>_<nn>.jpg`. Photos sharing a
  postcode are the same project.
- `assets/videos` — 40 reels, mostly vertical 720x1280. Sample frames to choose from
  them; never read the video files directly. Many have burned-in text or the old gold
  "FN" logo.

Never delete, rename, move or edit anything in `assets/`, `logo animation/` or the logo
file, even to tidy up. Copy into `web/public` and rename the copy.

### 2. Ignore completely — do not read, copy, reference or use

- `assets/_removed_posters/` — rejected posters and greeting cards.
- `logo animation/Animate_business_logo_f1186aa2_1080p.mp4` — watermarked original.
  Never use it or re-export frames from it; `frames/` is the only approved version.
- `MASTER_PROMPT.md`.
- Root `package.json`, `package-lock.json`, `node_modules/` — leftovers from an earlier
  install. Do not build on them, install into them, or delete them.
- `.DS_Store` files and anything not listed here. If a file cannot be placed, ask.

### 3. Where to write

- `web/` — all site code and the copies of assets the site uses. The only place to
  create or change files freely. Site dependencies go in `web/package.json`.
- At this root, only: `CLAUDE.md`, `.gitignore`, `PRODUCT.md`, `DESIGN.md`, and
  Impeccable's `.impeccable/` folder (allowed by the user on 2026-11-11; commit its
  briefs and config, its runtime folders ignore themselves).
- Taste Skill's state (`.taste-skill/`) lives inside `web/`, never at the root.

Git: the repo is at this root. Raw material is gitignored and stays on the user's
machine; only `web/` and the root docs are committed. In Cloudflare the project's root
directory is `web`.

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS, deployed on Cloudflare Workers, scaffolded in `web/`.
- Reviews and enquiries live in Cloudflare D1. Project content lives in one typed file, `web/src/content/projects.ts`,
  so it can move to a CMS later without touching components.
- Frames and chosen photos are copied into `web/public` with lowercase, no-space names.
  Photos are served through `next/image`.
- Raw videos are never committed. The best 6 to 8 are transcoded to short muted H.264
  loops plus poster images; their URLs are read from the data file.
- Animation: `gsap` + `@gsap/react` only. No other animation library.
- 3D: `three`, for the construction villa only. Check the docs for the
  installed version rather than relying on memory.

## Tools and precedence

| Tool | Job |
| --- | --- |
| GSAP | The only animation library. All plugins (ScrollTrigger, ScrollSmoother, SplitText, Flip, MotionPathPlugin) come from the public npm package. |
| gsap-skills | The rulebook. Load the relevant skill before writing any animation code: register plugins once, `useGSAP` with a `scope`, timelines not chained delays, transforms and `autoAlpha` not layout properties, `ScrollTrigger.refresh()` after layout changes, clean up on unmount. |
| three.js | The construction villa. |
| Impeccable | Design process and quality gate: `init`, `shape` before code; `document` once the visual system exists; `critique` and `audit` on each finished section; `polish`, `adapt`, `optimize` before done. `overdrive` only on the hero and the 3D section. |
| Taste Skill (`design-taste-frontend`) | Art direction with page kind `service`: palette, font pairing, hero layout, one section per screen at desktop, equal content edges, real photographs, browser checks at 1440, 1024, 820, 768, 390. |
| playwright-cli | How work is verified. After every section: open the dev server, resize to desktop and phone widths, scroll through, screenshot, read console and requests. Never report a section done on the strength of the code alone. |

**Precedence, highest first:**

1. The user's instructions.
2. `DESIGN.md`, where Taste Skill and Impeccable disagree.
3. Taste Skill and Impeccable.

Taste Skill normally forbids WebGL and scroll scenes on service-business pages. That is
overridden on purpose here: the 3D and scroll animation are the brief. All its other
rules stand.

## Look and motion rules

### Glass

Glass is the material of the site, not a gimmick. The nav, the villa's stage card, the
before/after label and the contact form sit on frosted-glass panels: translucent navy fill, `backdrop-filter` blur, and a neon-red
light (added by the user on 2026-11-12): softened on 2026-12-25 to a faint lit edge and halo, warm hairline border.
Copper stays the brand and action colour; red is only light, never text or a primary button.

- Modest blur radii, few stacked layers (heavy blur is slow on mid-range Android).
- Solid translucent fallback where `backdrop-filter` is unsupported.
- Text on glass must meet contrast.
- No glass on top of glass. No rainbow refraction.

### The background

One still picture behind every public page (`components/backdrop.tsx`), chosen by the user
on 2026-12-25 for loading speed, with the 3D moss and vines (`components/vines.tsx`) in
front of it. The user wants the vines kept: never remove them unasked. Do not bring back
the 3D bird or a scroll-driven video. The vines and the construction villa are the only WebGL.

### The 12 principles of animation

Applied wherever they fit, kept subtle, and each key motion's principle is named in
`DESIGN.md` together with the timing tokens.

Squash and stretch · anticipation · staging (one focal motion per screen) · pose-to-pose GSAP
timelines for scripted sequences · follow-through
and overlapping action · slow in and slow out (linear only for scroll scrubbing) · arcs ·
secondary action · timing tokens · restrained exaggeration (hero reveal and the house's
final assembly only) · solid drawing (consistent light and perspective) · appeal (calm, crafted, confident).

## The site

One long home page plus a project detail page. Sections in order:

1. Logo reveal hero — pinned 2D `<canvas>` scrubbing the 119 frames over ~250–300vh.
2. Intro and numbers — SplitText line reveals.
3. 3D blueprint-to-building scene — the Blender construction villa, scroll-driven.
4. Services — a large list beside one photograph that follows the pointer; swiped cards on phones.
5. Selected projects — pinned horizontal gallery; cards open a detail page.
6. Process in motion — six film panels; the open one plays.
7. Before / after — draggable comparison slider.
8. Contact — phone, WhatsApp, email, location, short form, in a one-screen footer.

Copy is real and specific to what the photos and videos show. Never invent statistics,
client names, awards, addresses or testimonials. Missing facts become a clearly marked
`TODO(client)`, and all of them are listed for the user at the end. The running list is
in `PRODUCT.md` under "Open facts".

Decisions the user made on 2026-11-11 (details in `PRODUCT.md`):

- Positioning: one team from foundation to furnished handover.
- No identifiable clients: no homeowners, families, ceremony guests or private portraits.
  Site workers at a distance or from behind are fine.
- Contact details (number changed by the user on 2026-12-26): +91 91886 35580 for calls and
  WhatsApp, futurenest.in@gmail.com, 5+ years, 70+ projects. All of them live in
  `web/src/content/site.ts`. The office (2026-12-25) is in Koratty, near Navya Bakers, with
  the owner's own Google Maps link. The domain `future-nest.in` still needs confirming.
- The retired gold "FN" logo and the "Builders & Developers" name never appear.

## Non-negotiables

- **Phones first.** Most visitors are on mid-range Android phones on mobile data. Every
  section works at 390px wide; the first screen is usable quickly on a slow connection.
- **Fallbacks.** With `prefers-reduced-motion`, or on a device that cannot hold a steady
  frame rate: final logo frame and a static house render instead of the scrubbed and 3D
  versions. Nothing is reachable only
  through animation.
- **Performance.** Two WebGL contexts at most, never drawing together. Lazy-load the three.js bundle,
  cap pixel ratio at 2 (lower on phones), pause rendering when the tab is hidden,
  dispose of geometries and materials, keep scroll animation on transforms and opacity.
- **Accessibility and SEO.** Semantic headings, alt text, visible focus, sufficient
  contrast on dark and glass surfaces, page metadata, Open Graph image, LocalBusiness
  structured data. The background picture is decorative and hidden from assistive tech.
- **Respect the folder zones.**

## How to work

Phases, stopping for the user's approval at the end of phases 1 and 2:

1. Direction — asset review, Impeccable `init` and `shape`, Taste Skill direction,
   `PRODUCT.md`, `DESIGN.md`, section plan, photo-to-project grouping. No code.
2. Foundation and hero.
3. 3D: the house scene.
4. Remaining sections and the project page.
5. Finish — Impeccable `critique`, `audit`, `adapt`, `optimize`, `polish`; Taste Skill's
   finish gate; production build with no errors or console warnings; final summary.

After each phase, say plainly what works, what was checked in the browser, and anything
unfinished or unverified.

## Working notes from the build

- Run the site with `npm run dev` inside `web/`. Import GSAP and its plugins only from
  `web/src/lib/gsap.ts`, which registers them once and holds the motion tokens.
- Never let GSAP animate an element that carries a CSS transition on the same property
  (every `.btn` transitions `transform`). Animate a wrapper instead. In phase 2 this
  left the hero buttons stuck 16px low after React re-ran the effect.
- Text that is revealed by animation is faded with `opacity`, not `autoAlpha` or
  `visibility`, so it stays readable to screen readers. Anything invisible takes no
  clicks (`pointer-events: none`) until it is shown.
- Run `playwright-cli` from the scratchpad, not from the repo, so its `.playwright-cli/`
  folder never lands here.
- `three` is pinned to 0.182.0, the version the villa was checked with.
- The construction villa (2026-12-19, replaced the procedural house): `public/villa/villa.glb`
  and `villa_timeline.json`, driven by `src/vendor/villa/villa-scroll.js` (vendored from
  the user's Blender package; only its default asset path changed), mounted by
  `house/house-section.tsx` on its own transparent canvas in `.house__view`, one of two WebGL
  contexts (the vines are the other). Since 2026-12-26 the pin is made at mount and one scrubbed
  timeline (ScrollTrigger id `house`) drives model, cards, rail and background from the numbers in
  `house/house-story.ts`; the villa's eight stages map onto the four cards. The still stands in
  until the model has loaded. Draco decoder is served from `public/draco`. It
  registers a `villa` boot task. Its fallback still is
  `public/renders/villa-complete.png`, captured from the model. Bump `VILLA_VERSION`
  when the GLB changes.
- Inside `useGSAP` with a `scope`, GSAP's selectors (including `gsap.utils.toArray`)
  only see that component. To reach something outside it, such as the nav from the
  hero, ask `document` directly.
- Never put a `position: fixed` element inside something GSAP moves with a transform
  (the nav bar): it gets trapped in that box. The phone menu sheet is a sibling of the
  bar for this reason.
- `ffmpeg` was still missing in phase 4. The loops in `web/public/loops` were cut with
  a Swift/AVFoundation script (540px wide, muted H.264, 3 to 5 seconds, 220 to 460KB).
  Three reels remain unreviewed because AVFoundation cannot decode them.
- Hosting (2026-12-25): Cloudflare Workers through `@opennextjs/cloudflare`
  (`wrangler.jsonc`, `open-next.config.ts`). `npm run cf:build` builds, `npm run cf:preview`
  runs it in Cloudflare's local runtime. Cache Components is off because the adapter does
  not fully support it. Files in `public/` get their headers from `public/_headers`, not
  `next.config.ts`; keep both in step. Free plan limits: 3 MB compressed server code (1.6 now),
  25 MB a file. The adapter needs Next 16.5.2 or newer.
- A ScrollTrigger refresh rewinds and replays a scrubbed timeline silently. Any state
  derived from its progress (the hero's "settled" flag) must be re-read in `onRefresh`.
  In phase 5 the low-power fallback changed the page's length, refreshed everything,
  and left the hero's headline hidden.
- A pin created late (the house, once WebGL has loaded) must be followed by
  `ScrollTrigger.sort()` and `ScrollTrigger.refresh()`, or the pins below it land in
  the wrong place.
- Project links on the home page use `prefetch={false}`. Prefetching them preloads the
  project stylesheet, which browsers then log as "preloaded but not used".
- The loading screen is `components/preloader.tsx`: fixed, outside the smooth-scroll
  content, z-index 40 under the nav. Since 2026-12-26 it waits only for the critical tasks in
  `lib/boot.ts` (the font, the background picture, the logo film's 13 opening frames) and
  opens 9s after navigation regardless. The vines and the villa are background tasks: each
  asks `boot.turn()` and loads once the page is open and the scroll is calm, so they never
  hold the page shut. Anything heavy added later must be a background task too. A CSS
  animation lifts the screen after 6s if the script never runs; it is `display: none`
  without scripting or under reduced motion.
- Scroll-driven timelines take `scrub: scrubValue()` from `lib/gsap.ts`: `true` where
  ScrollSmoother is on (the page is already eased), `motion.scrubSmooth` elsewhere.
  Easing both made everything trail the wheel.
- Glass cards inside a `[data-sheet]` panel have no `backdrop-filter` (too costly while
  the panel turns).
- Scroll style (2026-11-12, after a reference the user supplied): `ScrollSmoother` gives
  inertial scrolling for mouse and trackpad only (`smooth-scroll.tsx`, rendered first in
  the layout so it exists before any ScrollTrigger). Everything that scrolls lives in
  `#smooth-wrapper > #smooth-content`; anything `position: fixed` (background, nav) must stay outside it, and nothing inside it may be fixed. Scrubbed entrances are
  in `scroll-style.tsx`, driven by `data-sheet`, `data-rise` and `data-ink`.
- Background picture (2026-12-25, user's request): `web/public/backdrop/` holds AVIF at
  1280, 1920 and 2560px wide, a 3:4 crop framed on the house for upright screens (810,
  1200), and JPEG fallbacks. It replaced the jungle zoom film and the 3D stork, both removed with React Three Fiber and drei; they are in Git
  before this date. The vines (ThreeUI's Sylva, `src/vendor/sylva`) stand on the foot of the
  screen by `vines.css`; they fade and stop drawing as the founder section rises, so they never
  draw together with the villa. Text on the picture uses `.wrap--wide` and stays left of the house.
  AVIFs written by macOS need an even height or Chromium draws them empty.
- The loading screen blocks wheel, touch and scroll keys instead of using
  `overflow: hidden`: hiding the scrollbar changed the page width while the hero pin was
  being measured and left the hero 11px narrow. Frames count as loaded on download, not
  on `image.decode()`, which never resolves in a tab that is not being drawn.
- Reviews (2026-12-20): Google sign-in (Identity Services in the browser, the ID token
  verified on the server with `jose`) and Cloudflare D1 reached over its HTTP API, so it
  works from any host. Code in `web/src/lib/reviews/`, routes in `web/src/app/api/reviews/`,
  moderation at `/admin/reviews` for `REVIEW_ADMIN_EMAILS`, schema in `web/db/schema.sql`,
  settings in `web/.env.example`. New reviews wait as `pending`; one review per Google
  account. Never seed fake reviews. `REVIEWS_DEV_AUTH=1` (development only) allows a fake
  sign-in and an in-memory store for testing.
- Section surfaces (2026-12-20): every section after the villa has `data-tone` (its own
  ground, in `globals.css` "Section surfaces").
  About is the one light page. Home page order after before/after: About, Reviews, FAQ,
  then the contact footer.
- Architectural drawings (2026-12-20, from the user's design handover): copper line
  drawings in before/after (kitchen), about (villa elevation, stat details, office-card
  contours), reviews (living room), FAQ (structure) and contact (villa at dusk), plus
  grain and plaster textures. All original, generated by `web/scripts/art/` into
  `web/public/art/`, placed by `components/art.tsx` (`<Art>`, `<Drafting>`), styled in
  `components/art.css`. Decorative: empty alt, `aria-hidden`, no pointer events;
  `data-draw` reveals them with the scroll. Kitchen and structure are hidden on phones.
- Founder, photos, contact (2026-12-25, from "Admin and Reviews Plan" PDF, public parts only):
  founder section after the intro (`sections/founder.tsx`; Aghil Babu; the message is `null` in
  `site.ts` and stays hidden until supplied), `/photos` with room filters and a dialog
  viewer (`content/photos.ts` maps each photo to a room), menu About, Services, Projects,
  Photos, Contact. The user chose to keep
  Google sign-in and D1 over the PDF's Supabase (2026-12-25), so do not add Supabase.
- Admin and enquiries (2026-12-25): `/admin` (Google accounts in `REVIEW_ADMIN_EMAILS`)
  manages reviews, replies and enquiries. The contact form saves to D1 (`lib/enquiries.ts`,
  hidden trap field, five an hour per visitor) and falls back to WhatsApp while D1 is not
  configured. Public pages live in `app/(site)/`, whose layout holds the 3D, nav and smooth
  scroll; `/admin` sits outside it. After moving route folders, clear `.next` or the dev
  server reloads in a loop. Not built: photo upload, editing projects, founder or contact
  details in the admin, email alerts. `/privacy` wording needs the owner's check.
- Premium pass (2026-12-25, user's request): large light headings, one family of near-black
  grounds, services list, staggered project row, opening process panels, pill buttons and nav.
  The user does not want contact buttons fixed to the foot of the screen: never bring the
  phone bar back. Details in `DESIGN.md` "Premium pass". The MotionSites skill
  (`motionsites-web-builder`) is installed for the user; use its craft rules, not its media,
  and put no credit for it on the site.
- Liquid glass (2026-12-25, user's request, may be reversed): every container's glass look is in
  `components/liquid-glass.css` and `.tsx`, switched by `data-glass="liquid"` on `<html>`. Never
  edit older glass rules for it; keep it removable. Changes and undo steps: `web/LIQUID-GLASS.md`.
- Pre-launch pass (2026-12-26, branch `pre-launch`; reports in `web/docs/`):
  - Fixed layers use `--screen-h` and `--foot` (`globals.css`) and are anchored to the bottom,
    so the vines hold their place when a phone's address bar comes and goes. Never add
    device-specific offsets.
  - A pinned section is clipped with `clip-path`, never `overflow` (Chrome reports a
    full-screen layout shift otherwise); `html` has `overflow-x: clip`.
  - Cursor reveal: `components/cursor-reveal.tsx`, a 2D canvas under each dark section's
    content. Its brightness ceiling (0.044) protects text contrast; do not raise it.
    `data-cursor-reveal="off"` switches it off for a section.
  - Glass is tokens and tiers at the top of `liquid-glass.css`; pick a tier, do not write a
    new recipe. New drawings come from `scripts/art/plans.py`; in-flow drawings hide under 1024px.
  - Security headers: the CSP is in `next.config.ts` (production only); anything loaded from
    another origin must be added there or it is blocked. `public/_headers` holds the rest.
    API routes go through `lib/reviews/guard.ts`; `wrangler.jsonc` has a rate-limit binding
    (`API_LIMITER`). The database works only with a `DB` binding or the HTTP settings, plus
    `VISITOR_HASH_SECRET` (`web/docs/reviews-setup-guide.md`).
  - `/brand`, `/photos`, `/founder`, `/renders` and `/loops` are cached as immutable: a
    changed picture needs a new file name.
  - The site's address comes from `NEXT_PUBLIC_SITE_URL` (`content/site.ts`); it is the
    `workers.dev` address until the owner registers a domain.
  - The private admin dashboard is a plan only (`web/docs/admin-dashboard-plan.md`); build
    nothing from it until the user approves.
  - Checked by hand in Safari on an iPhone simulator. Not checked: real phones, Android,
    desktop Safari, Firefox.
  - Cloudflare builds only `main`. Its builds of other branches fail in about 20 seconds
    whatever the code is (shown with the live commit itself), so a red "Workers Builds" check
    on a pull request says nothing about the change. Before merging, build a clean checkout
    with `npx opennextjs-cloudflare build` and run `npx wrangler deploy --dry-run`.
- Status: all five phases are done. Open items are listed in `PRODUCT.md` ("Open
  facts") and at the end of `DESIGN.md` ("Known gaps").

## Machine notes

- `ffmpeg` is needed for transcoding the reels and for sampling the three reels that
  macOS AVFoundation cannot decode (`DDU7tfYyLwp`, `DEtqgiLSGCO`, `DV0yGN1j3O9`). It was
  not installed on 2026-11-11; check before phase 4.
- Every photograph is portrait 4:5 or square. There is no landscape photography.
- The logo frames' edge colour is `#060f13`; the page ground matches it so the hero has
  no seam.
