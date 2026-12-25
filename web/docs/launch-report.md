# Launch report: pre-launch pass

Written 2026-12-26. Live site: <https://3d-website.jitheshps559.workers.dev/>.
Released as [JITHESH145/3d-website#1](https://github.com/JITHESH145/3d-website/pull/1),
merge commit `8433a5d`, Cloudflare version `92fd38d5`, followed by
[#2](https://github.com/JITHESH145/3d-website/pull/2) (`4b98929`, version `87f47ced`).

Every measurement here was taken in headless Chrome on the developer's Mac. After the
release the live site was also walked through in Safari on an iPhone simulator (section
10, "iPhone simulator"). Nothing was run on a real phone, in desktop Safari or in Firefox.
Where a thing was not checked, it says so.

## 1. Executive summary

- **Verdict: CONDITIONAL GO.** The public site is released and working. No blocker was
  found. The conditions are in section 10: a check on real phones, and the owner's
  accounts for reviews and saved enquiries.
- **Loading.** On the throttled phone profile the loading screen used to lift after
  20.7 s; on the live site it now lifts after 5.6 s. On an unthrottled desktop it
  went from 5.5 s to 2.8 s. The page no longer waits for the 3D model or the vines.
  One number went the wrong way: desktop first paint was 1.4 s against 0.6 s, with a slower
  first byte from the server in those runs. The cause is not established (section 3).
- **Phones.** The vines stay on the foot of the screen when the address bar shows or
  hides. Every size from 320 to 2560 px has no sideways overflow and a layout shift of 0.
- **The villa section** was rebuilt: floating glass stage cards, a clickable rail, a
  drafting background, one timeline for everything, and a still that stands in until the
  model has loaded.
- **Security.** Nothing critical or high was found. A Content-Security-Policy and the
  other headers are live. Four findings stay open and are listed in section 5.
- **Reviews, enquiries and the admin area are complete in code and switched off.** They
  need the owner's Google and Cloudflare settings. Until then the reviews section shows
  its empty state and the contact form opens WhatsApp. No fake review exists anywhere.
- **The private admin dashboard is a plan only.** Nothing in it was built.

### Tracker

| Task | Agent | Status | Verification | Blockers |
| --- | --- | --- | --- | --- |
| Mobile vine alignment | Lead | Verified (emulation, and Safari on an iPhone simulator) | Eleven phone and tablet sizes and landscape; vines measured on the screen's foot; in the simulator the vines stand on the bottom edge with Safari's address bar shown and hidden | A real iPhone and an Android Chrome check |
| Loading speed | Performance agent, lead | Verified | Same script before and after on the live site (section 3) | None |
| Villa section redesign | House agent, lead | Verified (emulation) | Stage buttons, keyboard, reduced motion, no WebGL, layout shift 0 | None |
| Premium UI and glass system | Design agent, lead | Verified (emulation) | Contact sheets at sixteen sizes | None |
| Liquid cursor reveal | Cursor agent, lead | Verified on desktop Chrome | Canvas under content, off on touch and reduced motion | Not seen in Safari or Firefox |
| Reviews and sign-in | Security agent, lead | Implemented | 78 API checks with the local test sign-in | Owner's Google client and D1 database |
| Admin dashboard | Planning agent | Plan only, as asked | Document reviewed | The developer's approval of 13 decisions |
| Code quality and cleanup | Audit agent, review agent, lead | Verified | `tsc`, `eslint`, clean-checkout build | None |
| Cloudflare cleanup | Lead | Blocked | Not done | Wrangler is not signed in on this machine |
| Security audit | Security agent, lead | Verified | Section 5 | Four findings open |
| Full QA | Lead | Verified in Chrome emulation | Section 10 | Real devices, Safari, Firefox |
| Git, deploy, live check | Lead | Verified | Section 9 | None |

## 2. What was done

| Feature | Root cause | Changes made | Verification | Status |
| --- | --- | --- | --- | --- |
| Vines misplaced on phones | Fixed layers were sized with `100vh` from the top, so they moved when the address bar changed the visible height | `--screen-h` (large viewport height) and `--foot`; layers anchored to the bottom; a size guard in the vines' `layout()` | Vines' box measured at 0 to 844 px on a 390x844 screen; sheets at eleven sizes | Verified in emulation and in Safari on an iPhone simulator; real phones not checked |
| Slow first load | The loading screen waited for all 119 logo frames, the 4.3 MB model and the vines, and its time limit was counted from when the script ran | Critical and background tasks in `lib/boot.ts`; 9 s cap from navigation; frames coarse to fine; posters loaded near; recompressed posters and backdrop; long-lived caching | Section 3 | Verified |
| Villa section felt frozen | The pin was made after the model loaded, cards did not follow the scroll, and nothing moved for stretches | One scrubbed timeline for model, cards, rail and background; pin at mount; the still stands in | Tap on each rail mark lands on its stage; keyboard; reduced motion and no WebGL keep the content | Verified in emulation |
| Layout shift at pinned sections | A pinned (fixed) section with `overflow: clip` makes Chrome report a full-screen shift when the pin engages | `clip-path` on the pinned sections; `overflow-x: clip` on `html` | CLS 0 at sixteen sizes | Verified |
| Glass looked different on every container | Each surface had its own recipe | Tokens and six tiers in `liquid-glass.css` | Contact sheets | Verified |
| Dark sections were flat | Nothing answered the pointer | Liquid cursor reveal: a 2D canvas under each dark section's content | One canvas inside the hovered section, no pointer events, off on touch and reduced motion | Verified on desktop Chrome |
| Enquiry could be dropped silently | The trap field was called "Website", which browsers autofill | A name and label no autofill maps | 78 API checks | Verified |
| Enquiry limit could be passed | The limits were compared as text when the database API sends them that way | `CAST(? AS INTEGER)` | SQLite: the old statement let a sixth and seventh through, the new one stops at five | Verified |
| No security headers | Never added | CSP, COOP, frame, permissions and robots headers; `x-powered-by` removed | Headers read from the live site; no CSP violation at any size | Verified live |
| No 404 page, no favicon, wrong canonical address | Never added; the address pointed at an unregistered domain | Branded 404 and error pages, icons, `NEXT_PUBLIC_SITE_URL` | Live: 404 page, `/favicon.ico` 200, sitemap and canonical on the working address | Verified live |
| Form errors were easy to miss | Focus stayed on the button | Focus moves to the first field that needs attention | Type-checked; not re-run in a browser | Implemented |
| Loading screen could return or stick | A late script cancelled the CSS failsafe; a failing listener ran before the fade | The late script leaves the screen lifted; the fade starts first and listeners are guarded | Loader gone at every size; the two paths themselves were not reproduced | Implemented |

Rejected on purpose: a change of FAQ wording made by the design agent was reverted, because
copy is the owner's call.

## 3. Performance, before and after

Same script, same machine, cold cache, the live site both times
(`perf.sh`, three desktop runs and two phone runs, medians).
"Before" is commit `ecf3617`; "after" is the release.

| | Desktop before | Desktop after | Phone before | Phone after |
| --- | --- | --- | --- | --- |
| Profile | 1440x900, no throttling | same | 390x844, 1.6 Mbps, 150 ms, CPU 4x slower | same |
| FCP / LCP (Chrome) | 628 ms | 1384 ms | 1600 ms | 1236 ms |
| **Loading screen gone, page usable** | **5.5 s** | **2.8 s** | **20.7 s** | **5.6 s** |
| Everything loaded | 5.5 s | 14.3 s (9.1 to 21.6) | 41.3 s | 39.9 s |
| CLS | 0 | 0 | 0 | 0 |
| Total blocking time | 172 ms | 253 ms | 352 ms | 364 ms |
| JavaScript transferred | 468 KB | 497 KB | 469 KB | 497 KB |
| Images other than frames | 1036 KB | 477 KB | 1022 KB | 360 KB |
| Logo frames | 4770 KB | 4770 KB | 1984 KB | 1984 KB |
| 3D model | 4304 KB | 4304 KB | 4304 KB | 4304 KB |
| Requests | 162 | 163 | 162 | 162 |
| Scrolling fps (hero / villa / below) | 58.8 / 59.2 / 57.8 | 59.0 / 59.3 / 60.0 | not measured | not measured |

Reading the table:

- Chrome's LCP is misleading here: before the change the element it timed was painted
  under the loading screen. "Loading screen gone" is what a visitor waits for.
- **Two numbers got worse on the desktop.** FCP/LCP went from 628 ms to 1384 ms. In these
  runs the server's first byte took 893 ms against 221 ms before; eight plain requests
  afterwards took 270 to 610 ms. The page's HTML is the same size and is served from the
  prerender cache, so the cause is not known: it may be the network at the time, or the
  larger server bundle. It should be measured again on another day. Total blocking time
  rose from 172 to 253 ms (the page now starts the vines and the cursor layer after it
  opens instead of behind the loading screen).
- "Everything loaded" is later on the desktop by design: the model and the remaining
  frames now arrive after the page is open, when the scroll is calm.
- JavaScript grew by 29 KB (the cursor reveal and the villa's cards); other images
  shrank by 560 to 660 KB.
- Targets from the brief: LCP at or under 2.5 s and CLS at or under 0.1 are met in this
  lab. **INP was not measured**, and there is no field data: the site has no real-user
  monitoring, so nothing here says what visitors on real phones experience.
- "Everything loaded" on the phone profile is dominated by the 4.3 MB model, which now
  arrives after the page is usable. Reducing its textures by 1.5 to 2 MB is proposed and
  not done.
- Full method, diagnosis and the local runs are in `performance-report.md`.

## 4. Visual before and after

Screenshots are in `docs/evidence/`.

| | Before | After |
| --- | --- | --- |
| Villa section, desktop | `before-house-desktop.jpg`: one fixed card listing four stages beside the model | `after-live-desktop-1440.jpg`, frames 6 to 9: a card per stage that travels with the build, a rail of four marks, drafting lines behind |
| Villa section, phone | `before-house-phone.jpg` | `after-live-phone-390.jpg`, frames 5 to 9: rail under the heading, the model above, one card below |
| Whole site, phone | not captured as a sheet | `after-live-phone-390.jpg`: the live site at 390x844, home page top to bottom, then `/photos`, a project, `/privacy` and the 404 page |
| Whole site, desktop | not captured as a sheet | `after-live-desktop-1440.jpg` |

In the phone sheet the villa frames show the still with "Loading the 3D model": the sheet
was shot by scrolling straight through on a cold cache, faster than the model arrives. That
is the intended stand-in, not a fault.

## 5. Security

The full audit is `security-audit.md`. Nothing critical or high.

| ID | Finding | Severity | Status |
| --- | --- | --- | --- |
| M1 | Plain HTTP answers 200 instead of redirecting | Medium | **Open.** Needs a custom domain with "Always Use HTTPS"; `workers.dev` has no such switch. HSTS is sent. Checked live: still 200 |
| M2 | Enquiry form accepted cross-site requests | Medium | Fixed, tested |
| M3 | Enquiry limit could be passed | Medium | Fixed, tested |
| M4 | Review submissions unlimited | Medium | Fixed, tested |
| M5 | Database reached over the account API, which has a shared limit | Medium | `DB` binding declared on 2026-12-26 for the new `futurenest` database. Not exercised until `VISITOR_HASH_SECRET` is set on the Worker |
| M6 | In-memory limits do not hold on Workers | Medium | Rate-limit binding deployed and accepted by Cloudflare. Its effect is not observable until the database is set up (section 9) |
| L1 | No Content-Security-Policy | Low | Fixed, live |
| L2 to L6 | Admin by email alone; email fragments in public; text clean-up; loose input checks; visitor-code key | Low | Fixed, tested. A missing key now fails closed |
| L7 | No record of what administrators did | Low | **Open.** Acceptable with one administrator |
| L8 | Enquiries kept for ever | Low | **Open.** The owner chooses a period |
| L9 | Server named its software | Low | Fixed, live |

Checked and found sound: SQL is fully bound, every admin method checks the session, the
local test sign-in cannot be switched on in a production build, no secret is in the
repository or its history, `npm audit --omit=dev` reports 0 vulnerabilities.

**Cloudflare's security-audit skill** (`github.com/cloudflare/security-audit-skill`) was
read before use. A full run starts about 29 agent processes, takes the better part of an
hour and sends the project's package names to OSV. Its checklists were used by hand
instead. Running it in full is the developer's call.

## 6. Cleanup

Removed, each after a search showed no use: an unused icon, two unused drawings and the
function that made them, a lint override for a folder that no longer exists, the
scaffold's README, one stylesheet folded into `globals.css`.

Left alone, for the developer to decide:

- Motion tokens in `lib/gsap.ts` and `@theme` tokens in `globals.css` that nothing reads.
- Old `--lg-*` aliases in `liquid-glass.css`; `[data-lg]` is offered and never used.
- `@types/three` is 0.187 while `three` is pinned to 0.182.
- `.env.example` mentions port 3210; `npm run dev` uses Next's default.
- Three Vercel projects (`3d-website`, `3d-website-245k`, `3d-website-web`) still build
  every push. They are not the live site. Disconnect them in Vercel if they are not wanted.

**Cloudflare account: not touched.** Wrangler is not signed in on this machine, so no
resource was listed, changed or deleted.

## 7. Reviews: what the owner has to set up

The walkthrough is `reviews-setup-guide.md`. In short:

1. A Google Cloud OAuth client (type Web) with the site's address as an authorised
   JavaScript origin. Its client ID goes in `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
2. A D1 database, with `db/schema.sql` run once, bound to the Worker as `DB`
   (uncomment the template in `wrangler.jsonc` and fill in the id).
3. Secrets in the Cloudflare dashboard: `VISITOR_HASH_SECRET` (a long random string) and
   `REVIEW_ADMIN_EMAILS` (the Gmail addresses that may moderate).
4. Sign in at `/admin`, send a test review from another account, approve it, see it appear.

Until step 3 is complete the site behaves as if there were no database. New reviews wait
as pending; one review per Google account; none is ever seeded.

## 8. Private admin dashboard: plan only

`admin-dashboard-plan.md`. Recommendation: build it inside this site on Cloudflare, with
the existing Google sign-in exchanged for a server-side session, content in D1, photographs
in R2, and publishing by rebuild. Estimated US$0 a month at this firm's scale and 21 to 29
working days. The alternative is Sanity: 12 to 16 days, a second vendor and login.

Nothing was built. It waits for 13 decisions, listed in section 18 of the plan; the ones
with money or ownership in them are R2 (a subscription must be added to the account even
though the allowance is free), whose Cloudflare account the site lives in, and the domain.

## 9. Deployment

| | |
| --- | --- |
| Pull request | [JITHESH145/3d-website#1](https://github.com/JITHESH145/3d-website/pull/1), nine commits, merged with a merge commit |
| Merge commit | `8433a5d` on `main` |
| Checks before merge | `tsc`, `eslint`, clean-checkout `opennextjs-cloudflare build`, `wrangler deploy --dry-run`; three Vercel builds green |
| Cloudflare production build | Success in 104 s, version `92fd38d5` |
| Rollback | Revert `4b98929` and `8433a5d`, or redeploy the version before the release (`d1fe8afb`, commit `ecf3617`) from the Cloudflare dashboard |

**The red check on the pull request.** Cloudflare's build of the branch failed in about 20
seconds. The commit that was live at the time, pushed as a temporary branch, failed the
same way, so the failure does not come from the change: Cloudflare builds only `main`
correctly. The build log is readable only in the dashboard. The likely cause is that the
build settings (root directory `web`, the build command) apply to the production branch
only. It is worth fixing in Settings → Build, because until then a pull request cannot
get a preview build.

**Checked on the live site after the release:**

- Routes: `/`, `/photos`, `/privacy`, two project pages 200; `/admin` redirects to
  `/admin/reviews`; an unknown address returns 404 with the branded page; `/favicon.ico`,
  `/apple-icon.png`, `/robots.txt`, `/sitemap.xml`, the share image and the model 200.
- Headers: Content-Security-Policy, HSTS, `nosniff`, frame, permissions, referrer and
  opener policies present; no `x-powered-by`; `noindex` on `/admin` and `/api`.
- Caching: `/brand` immutable for 30 days; resized photographs immutable.
- API: reviews answer `{"open":false,...}`; an enquiry is refused with "cannot be saved
  yet", so the form's WhatsApp path is the one in use.
- Browser: 390x844, 360x800, 768x1024 and 1440x900: loading screen gone in 2.5 to 3.7 s
  unthrottled, no sideways overflow, CLS 0, no console error and no CSP violation on the
  home page, `/photos`, a project page and `/privacy`.

**The rate-limit binding** went out separately as
[JITHESH145/3d-website#2](https://github.com/JITHESH145/3d-website/pull/2) (merge commit
`4b98929`, Cloudflare version `87f47ced`, built in 93 s), so that a refusal would have
cost one revert. Cloudflare accepted it. Whether it counts cannot be seen yet: 36 quick
requests to each write route all came back 503 "cannot be saved yet", because the routes
answer that before they reach the limiter while no database is set up. Check it again
once the database is connected (the thirty-first request in a minute should get 429).

## 10. Go-live checklist

### Blocker

None found.

### High

- **Test on real phones.** A mid-range Android phone in Chrome and an iPhone in Safari:
  the vines when the address bar hides, the villa section by thumb, the menu, the contact
  buttons. The phone checks so far are Chrome's emulation and Safari on an iPhone
  simulator, which runs Safari's real engine on the Mac's processor and graphics: it shows
  layout and behaviour, and says nothing about speed, heat or memory on a real phone.
  Android has not been seen at all.
- **Safari and Firefox on a desktop.** Neither was available to the test runner. Liquid
  glass and the cursor reveal are the parts most likely to differ.
- **Decide the address.** `future-nest.in` is printed on the firm's photos and is not
  connected. Everything (canonical links, sitemap, share cards) uses the `workers.dev`
  address until `NEXT_PUBLIC_SITE_URL` is set. A custom domain also closes M1.

### Medium

- Set up reviews and saved enquiries (section 7), or accept WhatsApp-only enquiries for now.
- Fix Cloudflare's build settings for branches other than `main` (section 9).
- The owner's facts: opening hours, the founder's own message, the wording of `/privacy`,
  how long enquiries are kept.
- Confirm the licence of the vines (ThreeUI's Sylva) for a client's commercial site.
- The background picture is not a Future Nest house. Replace it when a good exterior
  photograph exists.

### Low

- Reduce the villa's textures (1.5 to 2 MB).
- An admin action log before a second administrator is added.
- Disconnect the three Vercel projects.
- The decisions left in section 6.
- INP and real-user measurements once the site has visitors.

### What was and was not tested

| | Result |
| --- | --- |
| 320x568, 360x800, 375x812, 390x844, 393x873, 412x915, 430x932, 768x1024, 820x1180, 1024x1366, 844x390, 1280x720, 1366x768, 1440x900, 1920x1080, 2560x1440 | Chrome emulation on a production build: no overflow, CLS 0, clean console on five pages each |
| Menu, photo filter and viewer, FAQ, before/after by keyboard, form validation, villa stage buttons, project links | Pass (emulation) |
| Skip link, focus rings, labels, alt text, heading order, landmarks, 24 px minimum targets | Pass (scripted checks). Not a full WCAG 2.2 AA audit: no screen reader was used and contrast was not measured page by page |
| Reduced motion; no WebGL | Pass: content present, nothing pinned or hidden |
| Title, description, canonical, Open Graph, structured data, robots, sitemap | Present on every public page. `og:url` is not set |
| Safari on an iPhone simulator (iPhone 18 Pro, iOS 27.3), live site | Pass, by hand: see "iPhone simulator" below |
| Real iPhone or Android phone | **Not tested** |
| Desktop Safari, Firefox, Android Chrome | **Not tested** |
| Real Google sign-in, real D1 database | **Not tested** (needs the owner's accounts) |
| Automated regression tests in the repository | None were added. The check scripts lived in a temporary folder |

### iPhone simulator (added 2026-12-26, after the release)

The live site in Safari on Xcode's iPhone 18 Pro simulator, iOS 27.3, driven by hand.
The developer also scrolled the whole home page in it.

| Checked | Result |
| --- | --- |
| Loading screen | Shows, then lifts; the Call button is usable above it |
| Logo film | Scrubs with the thumb |
| Vines | Stand on the bottom edge with the address bar shown and with it hidden; no cut ends (`evidence/ios-sim-vines-bar-shown.jpg`, `ios-sim-vines-bar-hidden.jpg`) |
| Villa section | Pins; the 3D model draws; the stage rail and glass card follow the scroll (`evidence/ios-sim-villa-stage-3.jpg`) |
| Menu | Opens and closes. **Found:** the page behind the open menu was still in the accessibility tree, so VoiceOver could walk into content the sheet covers. Fixed: the page is `inert` while the menu is open (`site-nav.tsx`), checked in the simulator against the local build |
| Contact form | Empty send shows both messages and puts the cursor in the first field |
| Before/after | Dragging the handle by touch moved it from 50% to 84% |
| Photos | Room filter (1 photo for Kitchens) and the viewer dialog, which is modal |
| Deep links | `/#before-after` opens at the section |
| Landscape | Layout holds; the bar keeps clear of the notch |

Not possible there: reading Safari's console, measuring speed, the cursor reveal (it is
for mouse pointers only). A simulator is not a phone: this does not replace the check on
real hardware.
