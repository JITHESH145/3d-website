# Performance report: pre-launch pass

Written 2026-12-26 on branch `pre-launch`. Every number here is a **lab** number. The site has
no field data (no CrUX record, no real-user monitoring), so nothing in this report says what
real visitors experience for LCP, CLS or INP. INP was not measured at all.

## 1. Method and conditions

| | |
|---|---|
| Machine | The developer's Mac, headless Chrome through `playwright-cli`, cold cache for every run |
| Live baseline | `https://3d-website.jitheshps559.workers.dev/` (Cloudflare, HTTP/2), same code as the first commit of `pre-launch` |
| Local builds | `next build` + `next start` on localhost (HTTP/1.1, six connections per host). "Baseline" is the build of the starting commit; "after" is an isolated copy of the repository with the changed files |
| Phone profile | 390x844, DPR 2, touch; network 1.6 Mbps down / 150 ms latency; CPU slowed 4x |
| Desktop "cable" | 1440x900; 10 Mbps / 40 ms; CPU not slowed |
| Fast 4G | phone screen; 9 Mbps / 60 ms; CPU slowed 4x |
| Timings | Read from `performance.mark("boot:<name>")` written by `lib/boot.ts`, and from a frame-by-frame watch of the loading screen's computed style |

Timings on a throttled connection move by a few hundred milliseconds between runs. The
facts that do not move are listed first wherever possible: bytes, request counts, what the
loading screen waits for, how many frames have arrived when it lifts.

The local server is not Cloudflare. Over HTTP/2 the browser's request priorities matter more
than over six HTTP/1.1 connections, so the order of arrival on the deployed site can differ.
The "after" table at the end is for the deployed build and is empty on purpose.

## 2. Baseline (measured by the lead on the live site)

| | Desktop 1440x900, no throttling (3 runs, median) | Phone 390x844, slow 4G 1.6 Mbps/150 ms + CPU 4x (2 runs) |
|---|---|---|
| FCP / LCP as Chrome reports it | 628 ms / 628 ms (LCP element: the hero's `p.hero__where` text) | 1600 ms / 1600 ms |
| **Loading screen gone, page usable** | **5.5 s** | **20.7 s** |
| Network idle | 5.5 s | 41.3 s |
| CLS | 0 | 0 |
| Total blocking time | 172 ms | 352 ms |
| Transfer: JS / CSS / fonts | 468 KB / 18 KB / 88 KB | 469 / 18 / 88 KB |
| Transfer: logo frames | 4770 KB | 1984 KB |
| Transfer: other images | 1036 KB | 1022 KB |
| Transfer: 3D model | 4304 KB | 4304 KB |
| Requests | 162 | 162 |
| JS heap after load | 49 MB | 28 MB |
| Scrolling fps (hero / house / below) | 58.8 / 59.2 / 57.8, worst frames 83 / 50 / 267 ms | not measured |

Chrome's LCP is misleading on this page: the element it picks is hero text painted
**underneath** the loading screen. What a visitor waits for is the loading screen.

## 3. Diagnosis

### 3.1 Why the loading screen took 20 s when its limit was 14 s

Live site, phone profile: the script became live at 5.4 s, the loading screen started to
fade at 19.5 s and was gone at 20.1 s. The 14 s limit was counted from the moment the script
ran (5.4 s), then 0.15 s of delay and a 0.6 s fade were added. The page never opened because
it was ready; it only ever opened because the limit ran out. At that moment 108 of 119 frames
had arrived and the 4.3 MB model was a third of the way through (it finished at 39.8 s).

### 3.2 What the loading screen waited for

Everything: all 119 logo frames (2.0 MB on a phone, 4.85 MB on a desktop), the villa model
(4.35 MB) and its first drawn frame, the vines (three.js, 178 KB compressed, plus building
the scene), the background picture and the font.

What the first screen actually shows: the logo film, opaque, on the dark ground. The
background picture and the vines only become visible when the film docks into the nav,
about 60% of the way through the hero's pinned scroll. The villa is five screens down.

### 3.3 What was on the line before the page could even hydrate (live, phone)

| Request | Size | Needed for the first screen |
|---|---|---|
| Initial JavaScript (react-dom 72, Next runtime 48, GSAP and plugins 53, rest) | about 230 KB | yes |
| Background `tall-1200.avif`, high priority | 312 KB | counted as critical by decision |
| Six `<video poster>` pictures in the Process section | 512 KB | no, twelve screens down |
| Font | 88 KB | yes |
| Grain and plaster textures | 33 KB | no |
| Two `loading="lazy"` photographs near the fold | about 96 KB | no |
| `/icon.png` | 59 KB | no |

Right after hydration: three.js (178 KB), then the model at **High** priority (a `fetch`),
119 frames, `/api/reviews`, `/api/enquiries`, two RSC prefetches.

### 3.4 JavaScript

- three.js is in **one** lazy chunk (`704,645` bytes raw, about 178 KB compressed). It is not
  duplicated. The vines and the villa share it.
- Initial JavaScript is about 230 KB compressed. Nothing large in it is unused on the home page.
- No React state is set from a scroll callback anywhere (checked by reading every
  ScrollTrigger `onUpdate` and scroll listener). State changes come from clicks and pointers only.

### 3.5 Headers served by Cloudflare (`curl -sI` on the live site)

| Asset | Compression | Cache-Control | Verdict |
|---|---|---|---|
| HTML | brotli | `s-maxage=31536000` | fine |
| `/_next/static/*` | zstd / brotli | one year, immutable | fine |
| `/frames/*`, `/backdrop/*`, `/brand/*`, `/photos/*`, `/villa/*`, `/draco/*` | n/a | 30 days + stale-while-revalidate | fine |
| `/loops/*`, `/art/*`, `/renders/*` | n/a | `max-age=0, must-revalidate` | **revalidated on every visit** |
| `/_next/image?...` (every `next/image` photograph) | n/a | **none**, no ETag, no `cf-cache-status` | **downloaded and resized again on every visit** |
| `villa.glb` (`model/gltf-binary`) | **none** | 30 days | travels uncompressed; gzip would only save 10% (see 6.1) |

The `/_next/image` finding comes from reading the adapter
(`.open-next/cloudflare/images.js`): it only sets `Cache-Control` on a resized picture when
the original's own `Cache-Control` contains the word `immutable`.

### 3.6 Runtime (desktop 1440x900, no throttling, starting commit)

- **Memory grows with scrolling and is never given back.** JS heap after forced garbage
  collection, one full scroll to the bottom and back per round:
  12.7 → 13.6 → 14.4 → 15.1 MB over three rounds; 12.96 → 16.85 MB over eight. About
  0.5 to 0.9 MB per round, a straight line. DOM nodes and listeners stay constant.
  An allocation sample points at GSAP tween construction: `gsap.set()` called on every scroll
  update from inside a GSAP context (`applyDock` in `logo-reveal.tsx`, `pose` in
  `scroll-style.tsx`). GSAP records every tween made inside a context so it can revert them,
  and keeps that record until the component unmounts.
- **The finished villa keeps drawing after the visitor has left it.** With the page still, at
  the Services, Process and footer positions: about 6,800 WebGL draw calls a second from the
  villa's canvas (its water ripple, 30 fps through the bloom pass), indefinitely.
- The vines draw about 1,150 draw calls a second while they are on screen, and none before
  the film docks or after the founder section. That is as designed.
- Scrolling: 59.8 to 60.1 fps in the hero, the house and below, worst frame 50 ms. Turning
  every `backdrop-filter` off made no measurable difference **on this Mac**. At the seven
  positions sampled, no more than two glass panels were on screen at once on the starting
  commit (four during the house section in the current working copy, 19% of the screen). This says nothing about a mid-range Android GPU.
- Long tasks under 4x CPU: 559 ms and 792 ms at 12 to 14 s (three.js and the vines being
  built, judging by when they happen; hidden by the loading screen) and 967 ms at 40 s (the villa's first frame).
- No console errors or warnings on the starting commit, except with WebGL unavailable, where
  three.js logged two errors and the loading screen stayed for 8.8 s (desktop, no throttling).

### 3.7 Layout shift that the load-time number hides (phones)

CLS at load is 0 in every run. During scrolling on the phone profile Chrome's
`layout-shift` observer reports a shift of **about 1.0 each time the house section's pin
engages or releases** (source: `section#stages`, previous rectangle empty, new rectangle the
whole screen). Nothing moves on screen: the section's top edge goes 5 px → 0 px as expected.
The starting commit does the same once its pin exists, and so does the reworked house
section. The hero's pin does not do it.

Injecting `overflow: visible; clip-path: inset(0)` in place of `overflow: clip` on
`.house--live` made the 1.0 entries disappear in two runs (what remains is about 0.06 per
pin change, attributed to the fixed background layer). Whether Chrome's field CLS counts
these entries the same way is unknown without field data, but it is the same observer the
`web-vitals` library reads. This is the one finding that could put the site over the
CLS target of 0.1 for phone visitors who scroll to the house. Not fixed here: the file is
not mine and the visual result of the replacement was not checked.

On desktop a full scroll reports 0.07 in total from 22 small moves of `li.process__step`
(the process panels opening), plus 0.04 from the house's stage card on the starting commit.

## 4. What changed, and what each change did

### 4.1 The loading screen waits only for the first screen

`lib/boot.ts`, `components/preloader.tsx`, `components/hero/frame-store.ts`,
`components/hero/logo-reveal.tsx` (loading code only), `components/vines.tsx`.

Before: one list of tasks, all of them holding the page shut.

After: two kinds of task.

- **Critical** (hold the loading screen): the font, the background picture, and the 13 frames
  the film's opening plays (every second frame from 0 to 24: 108 KB on a phone, 277 KB on a
  desktop). These frames are also announced with `<link rel="preload">` so they start with
  the HTML instead of after hydration.
- **Background** (`villa`, `vines`, by name): never hold the loading screen and have no timer.

After the page opens the rest is ordered, not left to chance:

1. The film's frames in passes: every 8th, then every 4th, every 2nd, every one, always
   starting from the frame nearest ahead of where the visitor is and in the direction they
   are scrolling. The film draws the nearest loaded frame, so it is coarser for a moment
   rather than blank.
2. The vines' code as soon as the opening has played and the coarse pass is in. While it
   downloads, the frames give up two thirds of their connections instead of stopping.
   The scene is built in a quiet moment (no scrolling for 300 ms and an idle callback).
3. The villa after the film is complete and the vines are up, in a quiet moment, or at once
   if the visitor comes within a screen and a half of it. **This step needs one line in
   `house-section.tsx`, which is not mine; see section 5.**

The loading screen's limit is 9 s counted from navigation (it was 14 s counted from
hydration). The 0.15 s delay is gone and the fade is 0.28 s (it was 0.6 s). No timer was
added anywhere to make the page wait. No-script and reduced-motion behaviour is unchanged.

Measured on local production builds (this Mac, headless Chrome, cold cache):

| Profile | Starting commit: script live / fade starts / screen gone | After |
|---|---|---|
| Phone, 1.6 Mbps / 150 ms, CPU 4x | 5.2 s / 19.3 s / 19.9 s | 2.9 s / 4.35 s / **4.6 s** |
| Desktop, 10 Mbps / 40 ms | 0.8 s / 8.5 s / 9.1 s | 0.5 s / 0.98 s / **1.2 s** |
| Phone screen, 9 Mbps / 60 ms, CPU 4x | 1.0 s / 7.3 s / 7.9 s | 0.76 s / 0.85 s / **1.1 s** |
| Desktop, localhost, no throttling | 0.18 s / 1.0 s / 1.6 s | 0.11 s / 0.13 s / **0.4 s** |
| Project page, phone profile | 5.7 s gone | 3.9 s gone |
| Photos page, phone profile | 4.6 s gone | 4.2 s gone |

Facts that do not depend on timing (phone profile):

| | Starting commit | After |
|---|---|---|
| Frames loaded when the page opens | 108 of 119 (and only because the limit ran out) | 13 of 119 (by design) |
| Bytes before the page opens | everything: about 2.0 MB frames, 1.0 MB pictures, 470 KB JS, part of the model | JS 224 KB, pictures 331 KB, frames 234 KB, font 88 KB, CSS 19 KB |
| What opens the page | the time limit | font (2.9 s), opening frames (3.6 s), background (4.3 s) |

Order after opening, phone profile, one run: film opening played 5.3 s, coarse pass 5.6 s,
vines' code 7.9 s, vines drawn 8.2 s, all 119 frames 15.4 s, villa live 35.5 s (the model
is 4.3 MB on a 1.6 Mbps line: 21 s of download whatever is done around it).

Long tasks after the change, phone profile: seven in the whole load, 735 ms in total, the
longest 194 ms (vines built at 8 s) and 230 ms (villa's first frame at 35 s).

### 4.2 Scroll straight down the moment the page opens (the acceptance check)

Phone profile, scrolling 500 px a second starting on the frame the page opens, sampled
twice a second with a screenshot each time. Three runs (two with the starting commit's house
section, one with the reworked one from the working copy).

- Film: never blank. The canvas had picture content at every sample; 13 frames at the
  start, 46 by the time the film docked, all 119 about 12 s after opening.
- Background: loaded at every sample, including the first.
- Vines: not ready when the film docked 4.5 s after opening; ready 0.7 to 3 s later and
  they arrive with their own entrance. On a slow line a visitor who scrolls at once sees
  the picture without the vines for a moment. Nothing is missing or broken.
- House section (reworked version, pinned from the start): shows its still, stays pinned,
  no jump in scroll position, the model takes over when ready (37 s in this run, one
  626 ms long task at CPU 4x). With the starting commit's house section the late pin moved
  the page by 300 px and produced a 1.5 s long task; the rework removes that.
- Console: clean. CLS as reported at load: 0 (see 3.7 for the pin).

### 4.3 Reduced motion, no WebGL, coming back to the home page

- Reduced motion: loading screen never shown, one frame fetched (the last), no model. Same as before.
- No WebGL: the vines now ask for a WebGL context before fetching three.js. Page open at
  0.1 s and loading screen gone at 0.39 s (desktop, no throttling) against 8.8 s before; no
  console errors (there were two); the film and the house still work.
- Home → project → back: the loading screen does not return, the film reloads from cache and
  plays its opening, the villa comes back. Console clean.

### 4.4 Memory

`logo-reveal.tsx`: the dock's per-update `gsap.set()` is now a `gsap.quickSetter`, which
writes the same values without creating a tween.

With that and the same change in `scroll-style.tsx` (not mine, section 5): heap after
garbage collection over six rounds of scrolling down and back:
12.34 → 12.52 → 12.58 → 12.64 → 12.79 → 12.83 → 12.83 MB. The starting commit gained
0.5 to 0.9 MB every round. How the saving splits between the two files was not measured.

### 4.5 Vines when the page is still

`vines.tsx` no longer reads layout (`getBoundingClientRect`) on every frame; it does so only
while the page has moved in the last 1.5 s. Effect not measured separately; it removes a
forced layout read from an otherwise idle page.

### 4.6 Weight

| File | Before | After | Check |
|---|---|---|---|
| `public/backdrop/tall-1200.avif` (the phone's background) | 319,493 B | 214,550 B | Compared at 100% and 200% against the JPEG original: slightly softer stone texture at 200%, under a 50 to 62% shade on the page |
| Eight posters in `public/loops/*.jpg` | 664,190 B | 439,127 B | PSNR 35.8 dB or better against the previous files; no visible difference at 100% |
| `public/brand/mark-132.png` (new, the loading screen's mark) | a resized request through the image service | 3,015 B | identical at 4x |

The logo frames were not touched (see section 7).

### 4.7 Caching

`public/_headers` and `next.config.ts`, caching rules only:

- `/art/*` joins the 30-day group (it was revalidated on every visit).
- `/brand/*`, `/photos/*`, `/founder/*`, `/renders/*`, `/loops/*` now say
  `public, max-age=2592000, immutable`, which is what makes the adapter put
  `public, max-age=315360000, immutable` on every `/_next/image` copy.

**Not verified**: this only shows on Cloudflare. After deploying, check with
`curl -sI "https://<host>/_next/image?url=%2Fphotos%2F<a real file>&w=640&q=75"` that
`cache-control` is present. **The rule that comes with it**: a picture in those folders that
changes must get a new file name, or returning visitors keep the old one.

## 5. Changes needed in files that are not mine

1. **`components/house/house-section.tsx`, the villa's `import` (required for the order in 4.1).**
   Replace

   ```ts
   import("@/vendor/villa/villa-scroll")
     .then(({ createVillaScroll }) =>
   ```

   with

   ```ts
   boot
     .turn({ after: ["film", "vines"], near: root, patience: 30000, calm: 4000 })
     .then(() => (dead ? Promise.reject(new Error("left the page")) : import("@/vendor/villa/villa-scroll")))
     .then(({ createVillaScroll }) =>
   ```

   `boot.task("villa", 4, 15000)` stays as it is. Measured with the working copy on the
   phone profile, with and without this line: page open 4.49 s against 4.80 s; JavaScript
   before opening 250 KB against 449 KB; film complete 15.5 s against 17.7 s; the model
   starts at 15.8 s instead of 7.2 s and is live at 35 s either way. (The `dead` guard was
   not in the version tested; the tested line was a plain `import`.)

2. **`components/scroll-style.tsx`, the sheet pose (memory, 4.4).** Before `const pose`:
   `const setPose = gsap.quickSetter(sheet, "css") as (vars: gsap.TweenVars) => void;`
   and call `setPose({ ... })` where `pose` calls `gsap.set(sheet, { ... })`.

3. **`components/sections/process.tsx`, the six posters (512 KB before, 439 KB now, fetched
   while the first screen loads).** `poster={step.loop.poster}` becomes
   `data-poster={step.loop.poster}`, and the effect sets `film.poster` from an
   `IntersectionObserver` with `rootMargin: "100% 0px"` before the reduced-motion return.
   Tested in the isolated copy: the posters appear as the section approaches. Without
   scripting the films would have no poster.

4. **`components/house/house-section.css`, `.house--live { overflow: clip }` (3.7).** Try
   `clip-path: inset(0)` instead and look at the section; in the lab it removes a reported
   layout shift of 1.0 at each pin change on phones.

5. **`app/not-found.tsx` and `app/error.tsx` imported a stylesheet of their own**, which Next
   preloaded on every page ("preloaded using link preload but not used" in the console).
   Done by the lead: the `.status` rules now live in `globals.css`.

6. **`house-section.tsx`, the "near" range.** The villa now stops drawing far from the
   section (measured: 0 draw calls a second at Process and the footer), but it is still
   drawing 6,850 a second at the top of Services, where none of it is on screen.

## 6. Remaining opportunities

| | Estimated gain | Cost |
|---|---|---|
| 6.1 The model's textures. Of 4,345,536 bytes: 19 WebP textures 3.40 MB, Draco geometry 0.53 MB, JSON 0.29 MB, animation 0.13 MB. The largest are `ground_c` 449 KB, `marble_c` 414 KB, `ao_LAND` 293 KB, `concrete_c` 277 KB. Halving the size of the big ones | 1.5 to 2 MB, about 8 to 10 s sooner on a 1.6 Mbps line (estimate, not measured) | Re-export from Blender or `gltf-transform` (not installed; this tool would pay for itself), a visual check, bump `VILLA_VERSION` |
| 6.2 About 125 KB still fetched before the page opens that the first screen does not use: the nav's mark and wordmark through `next/image`, grain and plaster, two lazy photographs near the fold, two RSC prefetches, two API calls | about 0.5 s on the phone profile (estimate) | Small edits in the nav, the intro and founder sections, `globals.css` |
| 6.3 Take the background out of the critical set. It is the last thing the page waits for and is not visible until the film docks | 0.7 s on the phone profile (measured gap between frames and background) | A fast scroller on a slow line could reach the dock before it arrives; the brief lists it as critical, so it stays |
| 6.4 `renderer.compileAsync` for the villa's first frame | the 230 to 630 ms long task at CPU 4x (untested) | A change in the vendored villa script |
| 6.5 `/icon.png` is 58.8 KB | about 50 KB | Re-export at favicon sizes |
| 6.6 three.js as named imports so it can be tree-shaken | unknown, not measured | Both vendored scenes take the whole namespace as an argument; a real refactor |
| 6.7 A versioned image loader instead of `immutable` | removes the new-file-name rule | A custom `next/image` loader |

## 7. What was left alone, and why

- **The logo frames.** `web/public/frames` is byte-identical to the approved source frames,
  and WebP is the only master. Encoding them again would be a second lossy generation and
  risks moving the `#060f13` edge colour. With only 13 frames in front of the loading screen
  their total weight no longer decides when the page opens.
- **`backdrop.tsx`.** Already AVIF with a phone crop, correct `sizes`, `fetchPriority="high"`.
- **The model.** Measured and proposed (6.1), not recompressed, as instructed.
- **`preloader.css`, `smooth-scroll.tsx`, `develop-image.tsx`, `hash-scroll.tsx`,
  `app/layout.tsx`, `open-next.config.ts`.** Nothing measured pointed at them.
- **Glass.** No measurable cost on this machine, and no phone GPU to measure on.

## 8. Limits of these measurements

- No field data exists. LCP, CLS and INP for real visitors are unknown. INP was not measured.
- Chrome's LCP on the home page is text under the loading screen; "loading screen gone" is
  the honest number, and it is a custom measurement, not a Web Vital.
- "After" timings are from a local server over HTTP/1.1 with emulated throttling, not from
  Cloudflare over a real mobile network. Most "after" figures are single runs.
- CPU 4x on a Mac is a rough stand-in for a mid-range Android phone. Frame rates, the cost of
  `backdrop-filter` and WebGL behaviour on a phone GPU were not measured.
- The `/_next/image` caching change can only be confirmed on the deployed site.
- The isolated "after" build used the starting commit plus the changed files and the three
  small patches in section 5 (items 1 to 3). One further build used the whole working copy
  with the same patches; its numbers are quoted where they differ.

## 9. After (measured by lead on the deployed build)

Live site, release `8433a5d`, the same script and machine as section 2, 2026-12-26.

| | Desktop 1440x900, no throttling (3 runs, median) | Phone 390x844, slow 4G 1.6 Mbps/150 ms + CPU 4x (2 runs) |
|---|---|---|
| FCP / LCP as Chrome reports it | 1384 ms / 1384 ms (runs: 1340, 1824, 1384) | 1236 ms / 1236 ms (runs: 1236, 880) |
| **Loading screen gone, page usable** | **2.8 s** (runs: 2.8, 2.2, 3.8) | **5.6 s** (runs: 5.6, 5.2) |
| Network idle | 14.3 s (runs: 14.3, 9.1, 21.6) | 39.9 s |
| CLS | 0 | 0 |
| Total blocking time | 253 ms | 364 ms |
| Time to first byte | 893 ms | 562 ms |
| Transfer: JS / CSS / fonts | 497 KB / 21 KB / 88 KB | 497 / 21 / 88 KB |
| Transfer: logo frames | 4770 KB | 1984 KB |
| Transfer: other images | 477 KB | 360 KB |
| Transfer: 3D model | 4304 KB | 4304 KB |
| Requests | 163 | 162 |
| JS heap after load | 43 MB | 31 MB |
| Scrolling fps (hero / house / below) | 59.0 / 59.3 / 60.0, worst frames 67 / 50 / 17 ms | not measured |

What the comparison with section 2 says, and does not say:

- The loading screen lifts in half the time on the desktop (5.5 s to 2.8 s) and in about a
  quarter on the phone profile (20.7 s to 5.6 s). The page is usable from then on.
- Desktop FCP/LCP is **worse** in this run (628 ms to 1384 ms). The first byte took 893 ms
  against 221 ms in the baseline. Eight plain requests afterwards took 270 to 610 ms. The
  cause is not established: measure again on another day before drawing a conclusion.
- Network idle is later on the desktop on purpose: the model and the finer frames arrive
  after the page opens.
- Total blocking time rose (172 to 253 ms on the desktop, 352 to 364 ms on the phone
  profile): work that used to run behind the loading screen now runs after it.
- The worst frame in the lower sections fell from 267 ms to 17 ms (the memory fix in the
  sheet poses).
- INP was not measured. These are lab numbers from one machine.
