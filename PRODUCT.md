# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Set by the developer, not delegated: Next.js (App Router) with TypeScript and Tailwind CSS
in `web/`, deployed on Cloudflare Workers through `@opennextjs/cloudflare` with `web` as
the project root. GSAP (`gsap`, `@gsap/react`) is the only animation library. `three` alone
draws the real-time 3D (the construction villa and the vines). Reviews and enquiries are
kept in Cloudflare D1; project content lives in `web/src/content/projects.ts`.

## Users

A homeowner in central Kerala (around Chalakudy, Koratty, Muringoor, Kaipamangalam and
Thrissur) who is about to build a house or renovate one. They are choosing who to trust
with the largest spend of their life, usually comparing two or three local builders, often
on a recommendation, and they arrive on a mid-range Android phone on mobile data, most
likely from Instagram or WhatsApp.

Their job on this site is to decide whether Future Nest is worth a phone call. They want
to see finished homes that look like the home they want, evidence that the firm really
runs sites, and a way to call or message without friction.

Secondary audience: owners of small commercial spaces (a clinic, a salon) planning a
fit-out.

## Product Purpose

The marketing website for Future Nest Builders & Interiors. It has one job: make a
homeowner who is about to build or renovate trust this company enough to call.

Success is a phone call or a WhatsApp message from a serious enquirer. Everything on the
site, including the 3D and the animation, is judged by whether it earns that.

## Positioning

**One team from foundation to furnished handover.** Future Nest designs the house in 3D,
builds the structure, and fits out the interiors (ceilings, modular kitchens, wardrobes,
staircases) itself. A homeowner deals with one firm instead of a builder and then a
separate interior contractor. Confirmed by the developer on 2026-11-11 as the lead
message; every stage is backed by the firm's own footage.

Not claimed, because nothing on hand proves it: price, speed, guarantees, warranties,
awards, team size, number of homes built.

## Operating Context

- Visitors arrive mostly on phones, mostly from social links, and decide fast.
- Calling and WhatsApp are the normal ways to contact a builder here; a web form is
  secondary.
- The firm documents its sites publicly as short vertical reels. The site's proof is
  that same material, curated.
- Work is residential first (new two-storey homes, interiors, renovations) with some
  commercial fit-outs.
- Sites seen in the firm's footage: Muringoor, Chalakudy, Koratty, Kaipamangalam,
  Cheruvaloor, Thiruthiparambu, Kallettumkara (Thrissur) and one 3D elevation for a site
  in Ernakulam.

## Capabilities and Constraints

**Services** (from the brief, each visible in the footage): construction, interiors,
modular kitchens, staircases, gypsum ceilings, renovation, commercial fit-outs.

**Site scope:** one long home page plus a project detail page. Sections in order: logo
reveal hero, intro and numbers, 3D blueprint-to-building scene, services, selected
projects, process in motion, before/after, contact.

**Binding constraints**

- Phones first. Every section works at 390px wide; the first screen is usable quickly on
  a slow connection.
- With `prefers-reduced-motion`, or on a device that cannot hold a steady frame rate,
  the animated and 3D versions are replaced by still equivalents. Nothing is reachable
  only through animation.
- One WebGL context for the whole site.
- No invented statistics, client names, awards, addresses or testimonials. A missing fact
  is a marked `TODO(client)`.
- No identifiable clients. Homeowners, their families, guests at ceremonies and private
  portraits inside homes are not shown. Site workers at a distance or from behind are
  acceptable. (Developer's decision, 2026-11-11, until the owner confirms consent.)
- Source material in `assets/`, `logo animation/` and the logo file is read-only.

**Contact details found burned into the firm's own photos and reels** (in use, each still
to be confirmed by the owner):

- +91 91886 35580 — the only number (call and WhatsApp), set by the user on 2026-12-26.
  It replaced +91 81292 88387, which the owner gave on 2026-12-20 in place of this same
  number and 99466 39475.
- futurenest.in@gmail.com — email, given by the owner on 2026-12-20.
- 5+ years and 70+ completed projects — figures given by the owner on 2026-12-20.
- Office — Koratty, near Navya Bakers, Kochi–Salem Highway, 680309 (map link sent 2026-12-25).
- Founder — Aghil Babu; photo supplied 2026-12-25. TODO(client): message in their own words.
- Opening hours — TODO(client).
- `future-nest.in` — printed on recent photos; treated as the canonical domain.

**Open facts — `TODO(client)`** (reviewed 2026-12-26; settled items removed)

1. The domain. `future-nest.in` is printed on recent photos but is not registered to the
   site. Until it is, the site's address is its `workers.dev` address
   (`NEXT_PUBLIC_SITE_URL`, `web/src/content/site.ts`).
2. Opening hours.
3. The founder's message in his own words (the section shows a neutral line until then).
4. Locality and scope for each featured project (see Evidence on Hand).
5. Whether the medical centre and the salon may be named.
6. The two original photographs behind the before/after corridor image.
7. A clean exterior photograph of the finished residence (the only exterior on hand has
   the logo and a tint burned in).
8. A vector (SVG) logo. Only a PNG on a navy ground is on hand.
9. Reviews and enquiries need the owner's accounts before they open: a Google sign-in
   client, a D1 database and the settings in `web/docs/reviews-setup-guide.md`. Until then
   the reviews section says none have been collected and the form opens WhatsApp.
10. Who may moderate (`REVIEW_ADMIN_EMAILS`), how long enquiries are kept, and the wording
    of `/privacy`.
11. The licence terms of the vines (ThreeUI's Sylva) for a client's commercial site.
12. Whether the background picture, which is not a Future Nest house, should be replaced
    by a photograph of one when a good exterior exists (see 7).

## Brand Commitments

- Name: **Future Nest Builders & Interiors**. Lowercase "future nest" in the lockup.
- Logo: a tree and a house inside a ring, copper on navy; wordmark "future" in copper and
  "nest" in white. Static file `future nest-01.png`; sampled colours navy `#0e1329`,
  copper `#e39f71`.
- Logo reveal: 119 approved frames in `logo animation/frames/` (desktop and mobile).
  The watermarked source video is never used.
- The feel the developer has made binding: premium, cinematic, dark, with a glassy
  finish. Deep navy-black backgrounds, the logo's copper as the accent, frosted-glass
  surfaces, large confident typography, real project photography, motion that feels
  engineered rather than decorative. Not a template.
- One still picture behind every page, with 3D moss and vines in front of it (the stork
  and the zoom film were retired on 2026-12-25).
- The older gold "FN" logo and the "Builders & Developers" name are retired and do not
  appear on the site.

## Evidence on Hand

All paths are under the project root. `assets/pictures ` has a trailing space.

### Photographs: 38 files grouped by postcode into 7 sets

Every photograph is portrait (4:5) or square. None is landscape.

| Set | Postcode(s) | Files | What it shows | Use |
| --- | --- | --- | --- | --- |
| A. Finished two-storey residence | `DYUdETFD-qT` (2026-05-14, 15) + `DZKpM-dj-e1` (2026-06-04, 2) | 17 | Living wall with marble-pattern panel and TV unit, prayer unit, dining under a wood-and-gypsum ceiling, modular kitchen, black-granite stair with glass and timber rail, stairwell chandelier, three bedrooms with wardrobes, study desk, balcony, upper living room, exterior | Lead project. The two June photos are the same blue-wardrobe bedroom. |
| B. Courtyard home | `DW-vk1UANBU` (2026-04-11, 2) + `DXJOIWPj-vr` (2026-04-15, 5) | 7 | Open courtyard with planting and a statue, backlit pooja unit, metal-and-glass partition, fluted TV wall, aquarium cabinet | Second project. |
| C. Wood-lined interior | `DWT1r-4D9os` (2026-03-25) | 5 | Fluted TV wall, living room with timber ceiling, staircase seen through a timber portal, stair from above, stairwell wall | Third project. |
| D. Clinic fit-out | `DZPuhlIDwyN` (2026-06-06) | 1 | A promotional image with a text panel and a staged doctor and patient | Held back; the clinic reel carries this project. |
| E. Before / after corridor | `DZ1ho_Rvua-` (2026-06-21) | 1 | One composite: finished corridor on the left, bare corridor on the right, logo and text over the middle | Held back; needs the two originals. |
| F. 3D elevation, Ernakulam | `Cixjzu6JMpN` (2022-09-21) | 1 | A rendered two-storey elevation on a title sheet | Planning-stage visual, cropped to the render (the sheet names a client). |
| G. Office opening, 2022 | `CiN6YzKPDhB` (2022-09-07) | 6 | The office front on opening day, guests, a lamp lighting | Held back: guests' faces and the retired name. |

Per-file notes for the three featured sets:

- **A.** `_02` prayer unit and living wall · `_03` TV wall · `_04` dining, ceiling, kitchen
  beyond · `_05` bedroom, blue wardrobe · `_06` blue wardrobe (a person stands in the
  doorway: use `DZKpM-dj-e1_02` instead) · `_07` study desk · `_08` kitchen · `_09` stair ·
  `_10` stairwell chandelier · `_11` bedroom, white wardrobe · `_12` wardrobe and dresser ·
  `_13` balcony · `_14` upper living room · `_15` bedside · `_16` exterior with logo and
  tint burned in (held back). `_02`–`_04` are 818px wide; the rest are 3,000px or more.
- **B.** `DXJOIWPj-vr_01` courtyard (cover) · `_02` pooja unit · `_03` partition (crop the
  web-address line at the foot) · `_04` TV wall · `_05` and `DW-vk1UANBU_04` aquarium under
  a framed family portrait (held back, or cropped below the portrait) ·
  `DW-vk1UANBU_02` a framed slide of the TV wall (not used).
- **C.** `_03` stair through the timber portal (cover) · `_02` living room · `_04` stair
  from above · `_05` stairwell wall · `_01` TV wall with a logo on the screen and contact
  text at the foot (crop the foot).

### Reels: 40 files in `assets/videos`

37 were sampled; three could not be decoded without `ffmpeg` (`DDU7tfYyLwp`,
`DEtqgiLSGCO`, `DV0yGN1j3O9`) and are still to review. Shortlist for the 6 to 8 loops:

| Role | Reel | Shows |
| --- | --- | --- |
| Process 1, foundation | `CqKMx9eNLZx` (2023-03-24) | Rubble foundation going in, Thiruthiparambu |
| Process 2, structure | `Cuo3SfWt8_3` (2023-07-13) | Slab steel laid before the pour, Muringoor |
| Process 3, services | `DeUJhdahYKJ` (2026-10-10) | Wall chasing in a plastered shell |
| Process 4, ceilings | `CtyOWaKvU-L` (2023-06-22) | Gypsum ceiling and interior work, Kaipamangalam |
| Process 5, kitchen | `C2h2eqqyT30` (2024-01-25) | A modular kitchen from bare counter to finished |
| Process 6, handover | `DYbch8TACvk` (2026-05-17) | Walk-through of residence A |
| Project, salon | `Cq-H411ut-0` (2023-04-13) | A salon in Koratty from bare shell to finished |
| Project, clinic | `DZPvx_DvvQC` (2026-06-06) | Medical centre front, reception, treatment room |

Alternates: staircase fabrication and finished stairs (`Cs2xWPSLiob`, `CtvtTVWN7wS`,
`Cz6IJwXSFe-`), kitchens (`CjkoIqNJnV-`, `C5Th7n5yhdb`), courtyard home walk-through
(`DXBXbG6ANor`), 3D modelling on screen (`CkfWkLyDg6z`).

Almost every reel has burned-in text, a location pin, or the retired gold logo. Loops are
cut and cropped to avoid them where the picture allows.

### What does not exist and must not be fabricated

Testimonials, client names, awards, certifications, prices, completion counts, a team
page, an email address, an office address, a house 3D model (the site builds one
procedurally), aligned before/after originals, a vector logo.

## Product Principles

1. **Show the work, not the adjective.** Every claim sits next to a photograph or a reel
   of the firm doing that thing.
2. **One team, start to finish.** The page's order is the build's order: plan, structure,
   interiors, handover.
3. **The call is the product.** Phone and WhatsApp are never more than one thumb reach
   away on a phone.
4. **Nothing invented.** A gap is a marked `TODO(client)`, and a section ships without a
   fact rather than with a made-up one.
5. **Spectacle serves trust.** A motion that does not help a homeowner believe the firm is
   careful gets cut, and it is always the decoration that gets simplified first.

## Accessibility & Inclusion

- Semantic headings, alt text on every photograph, visible focus, text contrast of at
  least 4.5:1 on the dark ground and on glass (3:1 for large text).
- The background canvas is decorative and hidden from assistive technology.
- `prefers-reduced-motion` gets still equivalents of every scrubbed, pinned and 3D
  sequence, with all content present.
- Tap targets at least 44px. Copy in plain English that reads easily as a second language.
