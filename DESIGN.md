---
name: Future Nest Builders & Interiors
description: A dark, glass-finished site where a builder's own footage does the persuading.
colors:
  ink: "#060f13"
  ink-raised: "#0c1620"
  navy: "#0e1329"
  navy-lit: "#182432"
  copper: "#e39f71"
  copper-bright: "#f2bd96"
  copper-deep: "#b87549"
  paper: "#f3efe9"
  mist: "#a9b4bf"
  slate: "#7d8894"
  danger: "#ff9a85"
  success: "#8fd3a8"
typography:
  display:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(2.5rem, 1.5rem + 3.9vw, 5.25rem)"
    fontWeight: 360
    lineHeight: 1
    letterSpacing: "-0.038em"
    fontVariation: "'wdth' 112"
  statement:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.75rem, 1.2rem + 2.3vw, 3.25rem)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 112"
  headline:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.7vw, 5.5rem)"
    fontWeight: 340
    lineHeight: 0.98
    letterSpacing: "-0.042em"
    fontVariation: "'wdth' 110"
  title:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.25rem, 1.1rem + 0.6vw, 1.625rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.012em"
    fontVariation: "'wdth' 106"
  body-lg:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.125rem, 1.06rem + 0.27vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.5
    fontVariation: "'wdth' 100"
  body:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
    fontVariation: "'wdth' 100"
  label:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 100"
  numeral:
    fontFamily: "Archivo, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(2.5rem, 1.9rem + 2.5vw, 4.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 118"
    fontFeature: "'tnum' 1"
rounded:
  sm: "8px"
  md: "14px"
  lg: "22px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "18": "72px"
  "28": "112px"
  "40": "160px"
  gutter-phone: "24px"
  gutter-tablet: "40px"
  gutter-desktop: "72px"
  wrap-max: "1296px"
components:
  button-primary:
    backgroundColor: "{colors.copper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "48px"
    padding: "0 26px"
  button-primary-hover:
    backgroundColor: "{colors.copper-bright}"
  button-primary-active:
    backgroundColor: "{colors.copper-deep}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "48px"
    padding: "0 20px"
  glass-panel:
    backgroundColor: "rgba(14, 19, 41, 0.58)"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    padding: "24px"
  glass-panel-on-photo:
    backgroundColor: "rgba(9, 14, 26, 0.78)"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  input:
    backgroundColor: "rgba(6, 15, 19, 0.6)"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: "52px"
    padding: "0 16px"
---

# Design System: Future Nest Builders & Interiors

Status: **direction seed, written before any code (phase 1).** Values marked *calibrate*
are confirmed against the rendered page in phase 2, and `/impeccable document` refreshes
this file once the visual system exists in code. Where Taste Skill and Impeccable
disagree, this file decides. The developer's brief outranks all three.

## Overview

**North star: the site at night.** A finished house seen after dark, lit from inside:
the ground is navy-black, the warmth comes from the work itself, and the firm's copper
mark is the one light source the interface owns. The project photographs are almost all
warm timber, white walls and soft downlight, so on this ground they glow without any
treatment.

The direction is pinned by the brief, not rolled: *"a premium, cinematic, dark site with
a glassy finish: deep navy-black backgrounds, a copper/rose-gold accent taken from the
logo, frosted-glass surfaces, large confident typography, real project photography, and
motion that feels engineered rather than decorative"*, opening on *"a pinned full-screen
`<canvas>` … that draws the 119 frames, scrubbed by ScrollTrigger"*.

What keeps it from reading as the stock dark landing page:

- **The footage is the content.** The firm's own photographs and site reels fill the
  page. Nothing is illustrated that could have been photographed.
- **The page is ordered like a build.** Plan, structure, interiors, handover: the same
  four stages name the 3D scene, the process strip and the copy.
- **One light.** Copper appears where a hand should go or where the build is "live"
  (blueprint lines, a focused field). It is never decoration.
- **Portrait pictures, honestly.** Every photograph on hand is 4:5 portrait or square.
  Layouts are built from tall frames and columns; nothing is stretched into a landscape
  banner.

Mode: Persuade. The visitor decides and acts; the action is a phone call or a WhatsApp
message.

## Colors

Strategy: **committed dark, one accent.** The ground is the colour. Copper is the only
hue the interface adds; the photographs supply every other colour.

| Token | Value | Role |
| --- | --- | --- |
| `ink` | `#060f13` | Page ground. Sampled from the edges of the logo frames, so the hero hands off into the page with no seam. *Calibrate.* |
| `ink-raised` | `#0c1620` | Solid raised surface and the glass fallback base. |
| `navy` | `#0e1329` | The logo's navy. The tint inside glass. |
| `navy-lit` | `#182432` | The lit centre of the logo frames. Top-of-section glow only. |
| `copper` | `#e39f71` | The logo's copper. Primary action, blueprint lines, focus. 8.7:1 on `ink`. |
| `copper-bright` | `#f2bd96` | Hover, specular edge, sparks. |
| `copper-deep` | `#b87549` | Pressed state, copper hairlines on glass. |
| `paper` | `#f3efe9` | Primary text. A white warmed toward the copper. 16.8:1 on `ink`. |
| `mist` | `#a9b4bf` | Secondary text. 9.1:1 on `ink`. |
| `slate` | `#7d8894` | Tertiary text and inactive labels, on `ink` only. 5.3:1. |
| `danger` / `success` | `#ff9a85` / `#8fd3a8` | Form states only. |

Rules:

- Copper covers a small fraction of any screen. One primary button per screen; the rest
  are quiet.
- Text on copper is `ink`, never white.
- Over a photograph or a video, text sits on `glass-panel-on-photo` and is `paper`
  (`mist` at the minimum for secondary). `slate` is never used over glass.
- No gradients as decoration, no second accent, no violet. The only gradients are the
  radial `navy-lit` glow carried over from the logo frames and the feathers that blend the
  hero canvas into `ink`.

## Typography

One family, two widths: **Archivo** (variable, weight and width axes) through
`next/font/google`, self-hosted by Next, `display: swap`, Latin subset.

- **Wide for statements** (`wdth` 106–112, weight 340–360, tight tracking, very large, sentence case).
  A broad, firm grotesque reads as structural and gives the engineered feel the motion is
  meant to have. It is also a deliberate counterweight to the soft rounded wordmark it
  sits beside.
- **Normal width for reading** (`wdth` 100, 17px, line-height 1.6, lines capped near 64
  characters).
- The width axis is tuned per breakpoint: at 390px the display steps down to `wdth` 108 so
  the headline holds three lines.
- Labels are sentence case at 14px, weight 500. No all-caps tracked labels, no mono.
- Numerals in the numbers row use tabular figures.
- Headings always name a thing. Buttons are a verb and an object ("Call +91 91886 35580",
  "See the projects").

Provenance: Taste Skill dealt Source Serif 4 / Libre Franklin first, then Schibsted
Grotesk, then Archivo. The serif was passed over because it clashes with the rounded
geometric wordmark it must sit directly beside in the hero. Archivo was taken over
Schibsted for its width axis. **Schibsted Grotesk is the fallback** if the wide voice is
rejected at approval.

## Layout

- **Grid:** 12 columns, 24px column gap, wrap capped at 1296px. Gutters 24px (phone),
  40px (tablet), 72px (desktop), always equal left and right. Checked at 1440, 1024, 820,
  768 and 390.
- **One section per screen at desktop.** Each section is one or two viewports tall, starts
  with its heading on the top line, and no neighbour's heading shows in its screen. The
  three pinned sequences (hero, house, project gallery) are the stated exceptions.
- **Rhythm:** the page alternates a dense passage with a quiet one (hero → one sentence →
  3D scene → dense services → gallery → strip → slider → contact). Section padding
  `clamp(80px, 11vh, 150px)`; more space above a heading than below it.
- **Portrait-first media.** Photo frames are 4:5. Desktop compositions pair a text column
  with one or two tall frames or run tall frames in a row. Phones stack text first, then
  the picture.
- **Phones:** one column; buttons full width; no fixed contact bar (removed at the
  user's request on 2026-12-25; do not bring it back); the nav collapses to the logo, a Call button and a
  full-screen menu.
- **Stacking order, back to front:** the background picture → the vines' canvas → section
  content (each section's cursor-reveal canvas sits under its own content; the villa's
  canvas and the hero's 2D canvas sit inside their sections) → glass nav.

## Elevation & Depth

Depth is made with glass and light, not with drop shadows on opaque cards. There are
exactly two levels: the ground, and one sheet of glass above it.

### The glass treatment

| Token | Value |
| --- | --- |
| `--glass-fill` | `rgba(14, 19, 41, 0.58)`: over the page ground |
| `--glass-fill-strong` | `rgba(9, 14, 26, 0.78)`: over photographs and video |
| `--glass-fill-solid` | `rgba(12, 22, 32, 0.94)`: fallback where `backdrop-filter` is unsupported |
| `--glass-blur` | `blur(14px) saturate(1.2)` desktop · `blur(10px) saturate(1.15)` at 768px and below |
| `--glass-border` | `1px solid rgba(243, 239, 233, 0.10)`: the hairline |
| `--glass-edge` | `inset 0 1px 0 rgba(227, 159, 113, 0.28)`: the copper edge highlight, top edge only |
| `--glass-shadow` | `0 24px 60px -32px rgba(0, 0, 0, 0.65)` |
| `--glass-sheen` | a 120° band of `rgba(255, 255, 255, 0.06)`, 30% of the panel's width |

Rules:

1. **Never glass on glass.** A glass panel's children are text, photographs and solid
   controls. A dropdown or tooltip over glass is solid `ink-raised`.
2. **Budget.** At most the nav plus four glass panels on screen at once on a phone. A long
   list of cards uses glass for the cards in view, and off-screen cards are not composited.
3. **Blur never animates.** Panels move by transform and fade by opacity; the blur radius
   is fixed.
4. **Fallback.** `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))`
   swaps in `--glass-fill-solid`. The low-power path (see Motion) uses the same solid fill.
5. **Contrast.** `paper` on `--glass-fill` over the page: 14:1 or better. `paper` on
   `--glass-fill-strong` over a white photograph: 8.6:1; `mist`: 4.6:1. Anything dimmer is
   not allowed over a photograph.
6. No rainbow refraction, no noise texture, no coloured glow behind panels.

Where glass is used: the nav (a pill), the before/after label, the intro photo's label, the
contact form and the 3D scene's stage card.

## Shapes

- Radius: 8px controls and inputs, 14px small photo frames, 22px large
  photographs and glass panels. Buttons, the nav bar and chips are pills.
- Photographs are plain rounded rectangles. No masks, blobs or clipped polygons.
- Hairlines are 1px. Copper hairlines mark only "live" things: the active process step,
  the slider handle, a focused field.
- Focus ring: `2px` solid `copper-bright`, `3px` offset, on every interactive element.
- Icons: one outline set at 1.5px stroke for interface affordances (arrow, phone, close).
  WhatsApp uses its real mark in its own colour.

## Components

**Navigation (glass).** Logo left (the mark beside the wordmark, cut from the supplied
PNG until a vector logo arrives), section links right from phase 4, one copper "Call"
button. The button is there from first paint; on the home page the bar and the logo
appear when the hero lockup docks. Hides on scroll down and returns
on scroll up, by transform.

**Buttons.** Primary: solid copper, `ink` label, 48px tall. Quiet: text plus a 1px
`paper` 16% outline. Hover: 2px lift, an arrow nudges 3px, the fill warms to
`copper-bright`. Press: scale 0.97 with a 2% horizontal stretch for 90ms, then back with a
slight overshoot.

**Glass panel.** The treatment above. On enter, the sheen crosses once (900ms) after the
panel has settled, never on a loop.

**Services list.** From 1024px: seven rows with hairlines, a large light name and one line of
scope, beside one tall photograph that crossfades to the row under the pointer or focus. Opens
on the kitchen. Below 1024px: a swiped row of 4:5 photographs with name and scope beneath.

**Project card.** A tall photograph, the name and type on a shade at its foot, a round arrow.
The whole card is the link. The photograph drifts sideways as the row moves and zooms to 1.04
on hover. Sizes are staggered; the row ends on a tile that leads to `/photos`.

**Process panels.** From 1024px: six panels side by side, the chosen one opens (hover, focus or
click) and only its film plays. Below that: a swiped row of large films.

**Before / after.** Two images in one frame, a vertical copper handle, a glass label that
reads "Before" or "After" by side. Draggable, and operable with the arrow keys as a
`slider` role.

**Form (glass).** Name, phone, what you are planning (new house, interiors, kitchen,
renovation, commercial), a short message. Labels are always visible above the fields.
Errors appear under their own field in `danger` with the fix in words. *Open decision:*
until an email address exists, submission opens WhatsApp with the message prefilled.

## Motion

GSAP only. Plugins are registered once. Every animation lives in `useGSAP` with a `scope`
and is cleaned up on unmount. Sequences are timelines. Only transforms and `autoAlpha`
animate. `ScrollTrigger.refresh()` runs after fonts, images and layout changes.

### Timing tokens

| Token | Value | Used for |
| --- | --- | --- |
| `--dur-press` | 90ms | Button press, slider grab |
| `--dur-fast` | 160ms | Hover, focus, small state changes |
| `--dur-base` | 280ms | Menus, the nav showing and hiding, form feedback |
| `--dur-reveal` | 600ms | A line of text or a card's contents arriving |
| `--dur-scene` | 1200ms | A scenic move not tied to scroll: the lockup docking, the sheen (900ms) |
| `--dur-film` | 1600ms | The one photographic develop on the project page |
| `--stagger-line` | 70ms | Between lines of a split headline |
| `--stagger-item` | 60ms | Between a card's children, and between cards |
| `--scrub-smooth` | 0.6s | Catch-up on every scroll scrub |

| Ease | GSAP | Used for |
| --- | --- | --- |
| `--ease-out` | `power3.out` | Anything arriving |
| `--ease-in-out` | `power2.inOut` | Scenic moves and camera moves |
| `--ease-line` | `expo.out` | Text lines rising from their mask |
| `--ease-settle` | `back.out(1.4)` | Hover and press release: a slight overshoot, then rest |
| `--ease-scrub` | `none` | Scroll-scrubbed progress only |

Distances: text lines rise 110% of their own height from a mask; cards' children rise
24px; hover lift 2px; photo zoom 1.03; press scale 0.97; tilt 5° at most.

Scroll lengths: hero pin 260vh desktop and 180vh on phones; house pin 360vh desktop and
280vh on phones; gallery pin equal to its track width.

### The 12 principles, and where each one lives

| Principle | Key motion that uses it |
| --- | --- |
| 1. Squash and stretch | Button press (0.97 with a 2% stretch). |
| 2. Anticipation | The call button and cards shift 2px against the pointer before they lift. On load the sparks gather before the reveal can be scrubbed. |
| 3. Staging | One focal motion per screen. While the hero scrubs, the house assembles or the gallery pans, nothing else moves; the vines have faded before the villa draws. |
| 4. Straight ahead and pose to pose | Pose to pose: the hero settle, the house's four stages and the gallery are keyframed timelines. Straight ahead: the cursor reveal's liquid is simulated frame by frame, never keyframed. |
| 5. Follow-through and overlapping action | Headline lines stagger. The cursor reveal's film closes behind the pointer. A card's contents settle 60ms after the card. Hovers overshoot and rest (`--ease-settle`). |
| 6. Slow in and slow out | Every tween eases. `none` is reserved for scrubs. |
| 7. Arcs | The lockup docks into the nav along a curve (a quadratic arc computed per frame, so it survives resizing), not a straight line. The villa's camera orbits on an arc. |
| 8. Secondary action | The sheen crosses a glass panel after it lands. Drafting lines behind the villa change with its stage. |
| 9. Timing | The tokens above: 90–280ms for feedback, 600ms for reveals, 1.2s and longer for scenery. |
| 10. Exaggeration | Two places only: the hero reveal (the film supplies it) and the house's last beat, the finished villa taking the light. |
| 11. Solid drawing | One light for the villa and the glass: a warm key from the upper left. One perspective camera family; the villa is always seen from the same three-quarter view. |
| 12. Appeal | Calm and unhurried. Nothing loops for attention, nothing bounces, nothing moves because it can. |

### The background

The bird that this section used to describe was removed on 2026-12-25, with React Three
Fiber and drei; it is in Git before that date. What is there now:

- **One still picture** behind every public page (`components/backdrop.tsx`), AVIF with JPEG
  fallbacks, a 3:4 crop for upright screens.
- **3D moss and vines** in front of it (`components/vines.tsx`, ThreeUI's Sylva in
  `src/vendor/sylva`), standing on the foot of the screen. They fade and stop drawing as
  the founder section rises, so they never draw together with the villa.
- **The foot of the screen** is `--screen-h` and `--foot` (`globals.css`): the large
  viewport height, and the strip a phone's address bar covers. Every fixed layer is
  anchored to the bottom at `height: var(--screen-h)`, so the vines keep their place
  whether the address bar is showing or not. No device-specific offsets.

### Fallbacks

| Condition | Result |
| --- | --- |
| `prefers-reduced-motion: reduce` | No loading screen, no vines, no cursor reveal. The hero is the final frame, then the headline block. The house is its still and a written list of the four stages; nothing is pinned. |
| Save-Data, or `deviceMemory` of 2GB or less | No vines and no cursor reveal. |
| No WebGL | The picture without vines; the house keeps its still (`public/renders/villa-complete.png`) and its stage cards still follow the scroll. Opens in about a second locally. |
| Touch screens | No cursor reveal (there is no pointer to follow). |
| No JavaScript | All content visible in order; the hero is the final frame as an `<img>`. |
| Tab in the background | Nothing is drawn. |

Content is visible by default. Reveals are set up by script as `from` tweens, so a failed
script never leaves anything hidden.

## The hero: logo reveal

Built in phase 2 (`web/src/components/hero/`). What follows describes the code.

**First paint (scroll 0).** The canvas, a lone copper Call button where the nav will
be, and one line at the foot of the screen: the trade, the towns, and a scroll cue. The
visitor can call before any animation has run. Once the opening frames are in (or after
1.6s on a slow line) frames 1 to 24 play once on their own in one second, then scroll
takes over. If the visitor scrolls first, scroll wins.

**Loading.** Opening frames first, then the last frame, then a coarse pass over the whole
film that refines: every 8th frame, every 4th, every 2nd, all. The scrub draws the
nearest loaded frame, so it works early and sharpens. The mobile set (960x540, 1.9MB) is
used under 768px. On Save-Data or a 2G/3G connection only every second frame is fetched.
Frames are cached for 30 days.

**Fit.** Frames are 16:9; phones are portrait. A pure cover fit at 390px would crop the
wordmark. The draw scale eases from **cover** (frame 44, abstract sparks) to a **safe-box
fit** (frame 80 on) that keeps a box 46% of the frame wide on screen with a 24px margin.
That box is wider than the resting lockup because the lockup is larger while it is still
arriving. Where the picture cannot fill the screen its edges are feathered into `ink` on
the canvas. Pixel ratio is capped at 2 (1.5 on phones).

**Timeline** (fractions of the pin: 260vh desktop, 180vh phones; scrub 0.6s):

| From | To | What |
| --- | --- | --- |
| 0 | 0.70 | The film, frame 24 to 119 |
| 0.30 | 0.38 | The foot line fades |
| 0.48 | 0.58 | A radial feather closes the film down to the lockup |
| 0.58 | 0.78 | The lockup travels on an arc (a quadratic curve: lift, then sweep) to the nav's logo slot, shrinking by a constant ratio. The ring lands on the nav mark to the pixel. |
| 0.76 | 0.80 | The glass bar and the real logo fade in as the film fades out |
| 0.80 | 1 | The settled screen holds while the headline plays |

**The settled screen** plays by time, not by scroll, once the timeline passes 0.80, so
it always completes; it reverses at double speed on the way back up.

- Headline: three lines rising from masks (0.9s, `expo.out`, 70ms stagger).
- Photograph: the staircase through the timber portal (set C), uncovered from its foot.
- Lead, then the two actions (60ms stagger), then the glass caption.
- Actions: copper **Call +91 91886 35580** and quiet **Message on WhatsApp**. A projects
  link was dropped from the hero: for this audience the second action is WhatsApp.

Layouts: desktop is text in columns 1 to 6 and a 4:5 photograph in columns 8 to 12, top
lines aligned. Tablets upright run the headline full width, with lead and actions beside
a tall photograph and the actions on its bottom line. Phones stack headline, lead,
full-width buttons and the photograph filling the rest of the screen; phones shorter
than 700px drop the photograph.

**Access.** The headline block is invisible before the settle but never removed, so a
screen reader reads the `h1` at any scroll position, and it takes no clicks until it is
visible. If keyboard focus reaches one of its buttons first, the page jumps to the
settled screen. Under reduced motion or without scripting the hero is two plain screens:
the final frame, then the headline block.

Headline: **"Home builders and interiors in Thrissur"**. Taste Skill's copy rule (the
`h1` names the trade and the place) won over a brand line; the brand line, "We build the
house, then we make it home.", opens the intro section instead.

## The 3D scene: blueprint to building

Rebuilt on 2026-12-19 around the user's Blender villa and redesigned on 2026-12-26
(`components/house/house-section.tsx`, `house-story.ts`, `src/vendor/villa/villa-scroll.js`).
The procedural box house this section used to describe is in Git before 2026-12-19.

- **One timeline drives everything.** The section pins for four screens on a desktop and
  3.4 on a phone. One scrubbed GSAP timeline (ScrollTrigger id `house`) places the model
  (`setProgress`), the stage cards, the rail and the background from the same numbers in
  `house-story.ts`, so a card can never name a stage the model is not showing.
- **Four stages over the villa's eight:** planning and 3D design (the plan) · structure
  (foundation, frame, walls, roof) · interiors (glazing and fit-out) · handover (pool,
  landscape, the finished villa).
- **Floating cards.** Each stage has its own liquid-glass card that rises in beside the
  model, holds, and leaves as the next arrives (pose to pose; follow-through on the list
  inside). On phones the card sits under the model.
- **The rail** under the heading shows four marks and a line that fills with the scroll.
  Each mark is a button: it scrolls to its stage, and works from the keyboard.
- **Background storytelling.** Copper drafting lines behind the model change with the
  stage (setting-out lines for the plan, structure details for the frame) and fade out
  as the finished house takes the light.
- **No dead scroll, no hijack.** Something moves for every part of the pin; the page's own
  scrolling is never taken over or snapped.
- **Loading.** The pin and the still are there from the first paint. The model is a
  background task (`lib/boot.ts`): it loads after the logo film and the vines, or at once
  when the visitor is within 1.75 screens, and the still stands in until then.
- **Pinned sections are clipped with `clip-path`, never `overflow`.** A fixed, pinned
  section with `overflow: clip` makes Chrome report a full-screen layout shift when the pin
  engages and lets go. `html` carries `overflow-x: clip` instead.

## Page plan

All eight sections and the project page are built (phases 2 to 4).

| # | Section | At 1440 | What it carries | Material |
| --- | --- | --- | --- | --- |
| 1 | Logo reveal | pinned, 260vh | The mark assembling; then headline, lead, Call, WhatsApp, one photograph | 119 frames; photo C `_03` |
| 2 | Intro | 1 screen | The brand line revealed line by line, a lead, and the five towns in plain words | The numbers strip is held back until the owner supplies real figures (`TODO(client)`); counting the site's own lists read as filler |
| 3 | Blueprint to building | pinned, 360vh | The four stages, each named by its real service | Procedural house |
| 4 | Services | 1 screen | Seven rows beside one photograph that follows the pointer | Project photos and loop posters |
| 5 | Selected projects | pinned horizontal on tablet and desktop; a swipeable snap row on phones | Five staggered cards, each linking to its page, then a tile to all photographs | Sets A, B, C; loop posters for the two fit-outs |
| 6 | Process in motion | 1 screen | Six muted loops in build order as panels; the open one plays; posters only under reduced motion | `public/loops`, 2.9MB in total |
| 7 | Before / after | 1 screen | A draggable comparison built on a real range input (drag, tap, arrow keys, screen reader) | Two stills from the kitchen reel, not shot from the same spot; the corridor originals are `TODO(client)` |
| 8 | Contact | 1 screen footer | Both phone numbers, WhatsApp, the towns, a form on glass that writes the enquiry into a WhatsApp message | Email and address are `TODO(client)` and are not rendered while empty |

**Navigation.** Section links sit in the bar from 1024px; below that a Menu button opens
a solid full-screen sheet.

**Project page** (`/projects/[slug]`, prerendered for all five): the title, kind and
locality, a summary, what was done, the two contact actions, a 4:5 cover that develops
once on arrival (grey to colour over 1.6s), the site loop where there is one, the
photographs in a three-column portrait grid, and the next project. The card-to-page
transition is a plain route change; Flip has not been tried.

## Tool reconciliation

**Taste Skill** (page kind `service`). Its deal for this build: hero `split`, nav
`nav-split`, footer `footer-columns`, close `close-type`, buttons `solid`, moments
`photo-chapters` and `picture-develops`.

Kept: one section per screen, equal content edges, real photographs leading, the split
composition for the hero's settled state, solid buttons, 2px hover lift and 1.03 photo
zoom, 44px tap targets, the five-width browser checks, `picture-develops` (on the project
page cover), copy rules for headings and buttons.

Overridden by the brief: the dark ground and glass (it reserves dark for tech); WebGL and
the three scroll scenes; pointer tilt on service cards; text reveals on scroll; real phone
numbers; captions on project cards; no static export, because photographs go through
`next/image` on Vercel. `photo-chapters` is declined: the pinned gallery already does that
job and a fourth pinned sequence would exhaust the scroll. The `initial` mark is unused
because the firm has a real logo.

**Impeccable.** The direction is pinned whole by the brief, so no concept roll was run
(`seed: none (pinned)`). No image generation is available, so the build is code-led. Its
warning that a split hero is a template is answered by composition A: the split is the
last frame of a film in which the mark becomes the navigation, not a static layout.

## Do's and Don'ts

Do:

- Put a real photograph or loop next to every claim.
- Keep copper for actions and "live" things.
- Keep text on photographs inside a strong glass caption.
- Give every pinned or animated sequence a still equivalent with the same content.
- Simplify decoration first when anything stutters: the cursor reveal, then the vines.

Don't:

- Stack glass on glass, animate blur, or add a second accent colour.
- Stretch a portrait photograph into a landscape frame.
- Show a homeowner, a guest or a private portrait.
- Show the retired gold "FN" logo or "Builders & Developers".
- Invent a number, a name, a quote or an address. Write `TODO(client)`.
- Open a second WebGL context.
- Let anything loop to attract attention.

## Known gaps

Reviewed on 2026-12-26, so nobody mistakes them for decisions.

- **Never run on a real phone.** Every size from 320 to 2560px was checked in Chrome's
  emulation only. Frame rate, touch following and the address-bar behaviour of the vines
  on iOS Safari and Android Chrome are unmeasured on real devices.
- **Safari and Firefox are untested.** Neither engine was available to the test runner.
- **Taste Skill's gate does not pass.** Most findings are the rules the brief overrides
  on purpose: pinned sections, a hero that runs past the first screen, the horizontal
  gallery, WebGL on a service page, real phone numbers, captions on photographs.
- **The villa's textures are heavy** (the model is 4.3 MB). It never blocks the page, but
  reducing them by 1.5 to 2 MB is proposed and not done.
- **No Flip transition** from a project card to its page.
- **`.impeccable/design.json`** has not been generated; this file is maintained by hand.

## Loading screen

`components/preloader.tsx`, fed by `lib/boot.ts`. A full-screen ink cover with the mark, a
hairline that fills in copper and a tabular percentage. Since 2026-12-26 it waits only for
what the first screen needs: the font, the background picture and the 13 opening frames of
the logo film. The vines and the villa are background tasks and never hold it shut. It
opens at 9 s from navigation at the latest, and a CSS failsafe lifts it at 6 s if the
script never runs (a script that arrives later than that leaves it lifted). Wheel, touch
and scroll keys are refused while it is up. Not shown without scripting or under reduced
motion. Principle: staging, and slow out on the lift.

## Premium pass (2026-12-25)

Asked for by the user, with the MotionSites design skill installed as a guide (its craft rules
only; none of its media is used). Where older text in this file disagrees, this section wins.

- **Type does the work.** Headings are large and light. Section labels above them are gone.
- **One family of near-blacks** (`ink`, `raised`, `dusk`), so the photographs bring the colour.
  Only `umber` (before/after) and `paper` (about) step out. The green, navy, purple and red
  grounds are gone.
- **Red light is a whisper:** a faint lit edge and halo on glass. Hairlines are warm white.
- **Contact buttons appear where someone decides:** hero, nav, FAQ, contact, project page.
  Not in the founder section, and never fixed to the foot of the screen. In the contact
  section the phone number itself is set large.
- Each section has its own layout; no two neighbours repeat one.
- The background is a still picture with the 3D vines; the bird described elsewhere in this
  file was removed on 2026-12-25.

## Liquid glass (2026-12-25)

A removable layer over the glass treatment above, and it wins while it is switched on. Clear body, a
rim of light at two corners, light and shade inside the edge, a glow under the pointer, and
bent edges on desktop Chromium. Captions on photographs are floating plates. Backdrops are
darkened (0.5, the nav 0.42) so text stays readable over white photographs. Panels on plain
ground take no live blur. Details and undo steps: `web/LIQUID-GLASS.md`.

## Neon red light

The values below are the original ones; the premium pass above softened them.

Added 2026-11-12 at the user's request; it replaces the copper edge highlight on glass.
Tokens: `neon` `#ff2b47`, `neon-soft` `#ff6b7d`.

- Glass: border `rgba(255,107,125,.2)`; top edge `inset 0 1px 0 rgba(255,107,125,.6)`
  with an inner glow; outer halo `0 0 34px -14px rgba(255,43,71,.5)`; a sheen gradient
  from the top-left corner (13% red fading out by 62%) laid over the navy fill.
- Layout: each `.section` has a faint red radial wash (13%), alternating left and right,
  fading out inside the section so no seam shows.
- Quiet buttons take a red border and tint on hover.
- Copper remains the brand and action colour (logo, primary buttons, focus ring, loader).
  Red is light only: never body text, never a primary button. All static; no added blur.

## Scroll style

Added 2026-11-12 at the user's request, modelled on the scroll behaviour of a reference
page they supplied (inertial scroll, everything tied to scroll position). Built with
GSAP only; nothing from the reference is used.

- Inertial scroll: `ScrollSmoother`, `smooth: 1.1`, mouse and trackpad only. Touch keeps
  native scrolling. Off under reduced motion.
- Sheet (`data-sheet`, a section's content): rises 12vh, un-tilts from 1.5deg about its
  bottom-left corner and grows from 0.965, scrubbed from the section's top at the bottom
  of the screen to 45%. Principle: arcs, slow settle via the scroll itself.
- Rise (`data-rise`, service and process cards): y 56, opacity 0, scale 0.95 to rest,
  scrubbed from 97% to 72-60% (later columns finish later: overlapping action).
- Ink (`data-ink`, section headings): words go from 22% to full opacity left to right,
  scrubbed from 90% to 55%. Opacity only, so the text stays readable to screen readers.
- Scrub is direct where the smoother runs and 0.6s where it does not (phones).
- These replace the one-shot card reveal in Services. Pinned sections are unchanged.

## Pre-launch pass (2026-12-26)

Where older text in this file disagrees, this section wins.

- **Glass is a system.** `liquid-glass.css` starts with tokens (radii, tints, filters, rims,
  depth, sheen) and six tiers: sheet, bar, panel, card, plate, control. A new surface picks
  a tier; it does not get its own recipe. Details: `web/LIQUID-GLASS.md`.
- **Architectural drawings carry dimensions.** A floor plan and an elevation
  (`public/art/plan.svg`, `elevation.svg`, from `scripts/art/plans.py`) and `<Dimension>`
  ticks in `components/art.tsx`. In-flow drawings are hidden under 1024px.
  `data-ink="early"` starts a line reveal sooner for text near the top of a section.
- **Liquid cursor reveal** (`components/cursor-reveal.tsx`). On dark sections the pointer
  opens the ground like a thin film and shows the background picture beneath. It is a 2D
  canvas at `z-index: -1` inside the hovered `[data-tone]` section: under all content,
  taking no pointer events. Its brightness is capped (luminance 0.044) so text keeps AA
  contrast, and it stays shut behind forms. Off on touch, reduced motion, Save-Data and
  low memory; `data-cursor-reveal="off"` on a section switches it off there. Principle:
  secondary action, with follow-through as the film closes.
- **Status pages.** `app/not-found.tsx` and `app/error.tsx` share the `.status` rules in
  `globals.css`: the mark, one line, the way home and the phone number.
- **Touch targets** are at least 44px; the nav wordmark is dropped under 340px so the mark,
  Menu and Call never collide.
