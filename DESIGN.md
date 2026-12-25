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
  (blueprint lines, the bird, a focused field). It is never decoration.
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
| `copper` | `#e39f71` | The logo's copper. Primary action, blueprint lines, the bird, focus. 8.7:1 on `ink`. |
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
- Headings always name a thing. Buttons are a verb and an object ("Call +91 81292 88387",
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
- **Stacking order, back to front:** `ink` ground → the single WebGL canvas (bird, and the
  house through a `View`) → section content → the hero's 2D canvas (inside its own
  section) → glass nav.

## Elevation & Depth

Depth is made with glass and light, not with drop shadows on opaque cards. There are
exactly two levels: the ground, and one sheet of glass above it.

### The glass treatment

| Token | Value |
| --- | --- |
| `--glass-fill` | `rgba(14, 19, 41, 0.58)`: over the page ground and the bird |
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
| 1. Squash and stretch | Button press (0.97 with a 2% stretch). The stork's body lengthens 4% on a hard downstroke. |
| 2. Anticipation | The bird dips a few pixels and tucks before it darts. The call button and cards shift 2px against the pointer before they lift. On load the sparks gather before the reveal can be scrubbed. |
| 3. Staging | One focal motion per screen. While the hero scrubs, the house assembles or the gallery pans, the bird drops to a quiet mode: half opacity, slow, parked in the margin. |
| 4. Straight ahead and pose to pose | Pose to pose: the hero settle, the house's four stages and the gallery are keyframed timelines. Straight ahead: the bird is steered frame by frame, never keyframed. |
| 5. Follow-through and overlapping action | The stork's neck and legs lag its body. Headline lines stagger. A card's contents settle 60ms after the card. Hovers overshoot and rest (`--ease-settle`). |
| 6. Slow in and slow out | Every tween eases. `none` is reserved for scrubs. |
| 7. Arcs | The lockup docks into the nav along a curve (a quadratic arc computed per frame, so it survives resizing), not a straight line. The bird flies in curves and banks into them. The house camera orbits on an arc. |
| 8. Secondary action | The bird's head turns to the cursor while its wings keep their own rhythm. The sheen crosses a glass panel after it lands. |
| 9. Timing | The tokens above: 90–280ms for feedback, 600ms for reveals, 1.2s and longer for scenery. |
| 10. Exaggeration | Two places only: the hero reveal (the film supplies it) and the house's last beat, where the roof lands 6% past its seat and settles as the windows come on. |
| 11. Solid drawing | One light rig for bird and house: a warm key from the upper left, a cool rim from behind right, a low navy ambient. One perspective camera family. The bird's size holds across sections. |
| 12. Appeal | Calm and unhurried. Nothing loops for attention, nothing bounces, nothing moves because it can. |

### The background bird

Built in phase 3 (`web/src/components/scene/`). What follows describes the code.

- **One canvas.** `scene-root.tsx` mounts a single fixed, full-viewport WebGL canvas
  behind `main`, `pointer-events: none`, `aria-hidden`. It is loaded after the page's
  `load` event and an idle callback, as its own 958KB chunk (three.js is not in the
  234KB of initial script). `scene-canvas.tsx` draws two scenes into it each frame:
  the bird over the whole viewport, then the house into its section's box with a
  scissor. drei's `View` was tried and dropped: it never clears a transparent canvas,
  which leaves trails. drei is used only for `useGLTF`.
- **Model.** `public/models/stork.glb` (77KB, 358 vertices, a 1.3s wing-beat morph, no
  skeleton). 60 to 90px across on desktop, 48px on phones.
- **Material.** Copper `MeshPhysicalMaterial`: metalness 0.4, roughness 0.25, clearcoat 1,
  flat shaded, opacity 0.86. No `transmission`. A small procedural room is the
  reflection, so the clearcoat has something to catch.
- **Steering** (straight ahead, per frame, in viewport pixels): it seeks a goal with a
  speed ceiling (560px/s, 380 on phones) and a turning-force ceiling, so it always curves.
  The goal eases after the pointer; when the pointer rests for 0.9s the goal circles it.
- **Attitude.** It faces its velocity, seen slightly from above. Roll follows turn rate,
  pitch follows climb. Wing beat runs from 0.28x in a glide to 2x at full speed.
- **Follow-through** is done in the vertex shader, because the model has no bones: the
  body bows along its length with turn rate (lagged), so neck and legs trail, and the
  front third leans toward the pointer while the wings keep their own rhythm.
- **Anticipation.** It drops out of the mark before climbing away, and dips for 0.16s
  before darting at a goal more than 260px off.
- **Manners.** It keeps station up and to one side of the pointer, never on it. When
  the pointer rests on text, a photograph, a video, a form or a control it goes quiet,
  and when nobody is steering it, it wanders at 0.6 opacity.
- **States.** Follow · circle · wander (pointer gone, or four seconds after the last
  touch) · quiet (another section's main animation is playing: it holds a small circle
  in the right margin at 0.42 opacity) · absent (reduced motion, low power, no WebGL).
- **Scroll** pushes it along with the page and lets go.
- **Release.** It first appears from the nav mark the moment the hero lockup has docked.

### Fallbacks

| Condition | Result |
| --- | --- |
| `prefers-reduced-motion: reduce` | No WebGL canvas at all. The hero is the final frame, then the headline block. The house is its still and a written list. No bird. |
| Save-Data, or `deviceMemory` of 2GB or less | Same: the WebGL layer is never loaded. |
| Frame rate under 42fps for two seconds | First the pixel ratio drops to 1. If it happens again the WebGL layer is removed for the visit: the bird goes and the house becomes its still. |
| No WebGL | The house still and no bird; everything else unchanged. |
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
- Actions: copper **Call +91 81292 88387** and quiet **Message on WhatsApp**. A projects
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

Built in phase 3 (`components/house/house-section.tsx`, `components/scene/house.tsx`).

A procedural two-storey house in the manner of the firm's elevations: a tall main
block, a lower side block set forward and clad in dark stone, a car porch with a
terrace over it, a pergola, a tall stair window. About 60 boxes merged into 11 meshes.
It exists only while its section is within a screen of the viewport.

The section pins for 360vh (280vh on phones). A scrubbed GSAP timeline, one unit per
stage, tweens named channels on a plain object (`stage.house.rig`); the scene reads
them each frame. Pose to pose.

| Stage | Service | What assembles | Camera |
| --- | --- | --- | --- |
| 1 | Planning and 3D design | The plan draws itself on a one-metre grid; the massing stands up as outlines | High three-quarter view, descending |
| 2 | Structure | Columns and ring beams rise as a copper wire frame, a storey at a time | Quarter orbit down to eye level |
| 3 | Interiors | Walls, slabs, the front door and the stair fill in; the lines fade | Moves to the front |
| 4 | Handover | The roof and pergola seat with `back.out(1.6)`, glass goes in, then night falls: the sun and sky dim to 28% as the windows and a porch lamp come on | Pulls back to the whole elevation |

The pointer leans the camera by up to 0.08 radians. The picture is shifted right on wide
screens and up on phones, clear of the one glass card, which lists all four stages on
tablet and desktop and only the current one on phones. The bird is quiet throughout.

Without the WebGL layer the section is a plain block: the heading, a still render of the
finished house (`public/renders/house-handover.webp`, captured from this scene) and the
four stages written out.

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
- Simplify the bird first when anything stutters.

Don't:

- Stack glass on glass, animate blur, or add a second accent colour.
- Stretch a portrait photograph into a landscape frame.
- Show a homeowner, a guest or a private portrait.
- Show the retired gold "FN" logo or "Builders & Developers".
- Invent a number, a name, a quote or an address. Write `TODO(client)`.
- Open a second WebGL context.
- Let anything loop to attract attention.

## Known gaps

Recorded at the end of phase 5, so nobody mistakes them for decisions.

- **Taste Skill's gate does not pass** (65 findings on its second round). Most are the
  rules the brief overrides on purpose: pinned sections, a hero that runs past the
  first screen, the horizontal gallery, WebGL on a service page, real phone numbers,
  captions on photographs. Its copy lint passes with no fails and no warnings.
- **Glass over empty ground.** Panels that sit on bare `ink` (the contact form, the
  house's stage card) read as flat navy; the frost only shows over photographs and the
  bird. The copper top edge is faint.
- **The house is a diagram, not a rendering.** It has no shadows, and its lit windows
  are flat panels.
- **No Flip transition** from a project card to its page.
- **`.impeccable/design.json`** (Impeccable's token sidecar) has not been generated;
  this file is maintained by hand.
- **Never run on a real phone.** Frame rate, touch following and the low-power
  fallback's threshold are unmeasured on the mid-range Android devices this site is for.

## Loading screen

Added 2026-11-11 at the user's request, after a reference they supplied. A full-screen
ink cover over the hero while the opening frames of the logo film load: the mark (44px),
a 1px hairline that fills in copper (`scaleX`, linear, 0.3s per step), the line
"Raising the frame" and a tabular percentage. The count is the real share of opening
frames loaded. When they are in (or after 1.6s on a slow line) it fades over
`dur.reveal` with `ease.out` and the film's load intro starts underneath. Principle:
staging, and slow out on the lift. Not shown without scripting or under reduced motion;
a CSS failsafe lifts it at 4s. The nav's call button stays above it.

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
