# Liquid glass: what changed and how to undo it

Added 2026-12-25 on top of the premium redesign. The user chose to keep it.

## Turn it off (one word)

In `src/app/layout.tsx`, delete `data-glass="liquid"` from the `<html>` tag. The site goes
back to the plain frosted glass at once. Put it back to switch the effect on again.

## Remove it completely

1. `src/app/layout.tsx`: delete `data-glass="liquid"` from `<html>`.
2. `src/app/(site)/layout.tsx`: delete the `LiquidGlass` import line and the `<LiquidGlass />` line.
3. Delete `src/components/liquid-glass.tsx`, `src/components/liquid-glass.css` and this file.
4. Remove the "Liquid glass" notes from `CLAUDE.md` and `DESIGN.md` at the project root.

## Safety copy

The whole project as it stood just before this change is saved in Git on this computer only,
under `refs/backup/before-liquid-glass`. It is not on any branch and an ordinary push does not send it.
See what differs: `git diff refs/backup/before-liquid-glass -- web/src`.

## Files

| File | Change |
| --- | --- |
| `src/components/liquid-glass.css` | New. All the styling, every rule under `:root[data-glass="liquid"]`. Rewritten as tokens and tiers on 2026-12-26 |
| `src/components/liquid-glass.tsx` | New. Light under the pointer; bent edges in desktop Chrome and Edge (the bar and the villa card) |
| `src/app/layout.tsx` | One attribute added: the switch |
| `src/app/(site)/layout.tsx` | One import and one line added |

No existing style rule, picture, text or animation was edited.

## What it changes on the page

| Container | Before | Now |
| --- | --- | --- |
| Menu bar | Navy frosted bar | Clear glass, bent edges, brighter links |
| Villa stage card | Navy frosted card | Clear glass, bent edges |
| Project captions | Words on a dark fade | A floating glass plate |
| Process captions | Words on a dark fade | A glass plate on the open panel (every card on phones) |
| Photo labels | Navy chip | Clear glass |
| "See every photograph" tile | Thin outline | Glass with a faint copper glow |
| Office card | Solid panel under the map | Glass plate floating on the map |
| Empty reviews panel | Dashed outline | A quiet glass card |
| Review cards and write-a-review box | Solid navy | Same glass (not visible until reviews open) |
| Contact form | Solid navy panel | Glass, with fields pressed into it |
| Buttons | Flat | A wet highlight; the clear ones have a glass rim |
| Whole sections | Thin outline | Light along the top edge |

## The system (2026-12-26)

The first version styled each container on its own. It is now one material with six tiers.
Every glass piece reads five private properties (`--g-sheen`, `--g-tint`, `--g-rim`,
`--g-depth`, `--g-edge`); a tier is nothing more than a choice of values for them, so a new
container never needs new glass rules.

### Tokens (top of `liquid-glass.css`)

| Token | Value | Used for |
| --- | --- | --- |
| `--lg-r-panel` | 22px | Panels and cards |
| `--lg-r-plate` | 12px | Plates on photographs |
| `--lg-r-field` | 10px | Form fields |
| `--lg-r-pill` | 999px | The bar and buttons |
| `--lg-tint-clear` | navy at 42% | Glass over a picture: bar, plates, villa card |
| `--lg-tint-panel` | navy at 52% | Panels on a dark section |
| `--lg-tint-card` | navy at 44% | Quiet cards |
| `--lg-filter` | blur 9px, brightness 0.5, saturate 1.8 | Live blur behind plates and the villa card |
| `--lg-filter-bar` | blur 9px, brightness 0.42 | The bar, which crosses the light About page |
| `--lg-filter-control` | blur 6px | Clear buttons standing on a picture |
| `--lg-rim-top` | top-lit, even along the length | The bar, plates, buttons |
| `--lg-rim-corner` | lit from the top left corner | Panels (roughly square shapes only) |
| `--lg-rim-quiet` | faint, top-lit | Cards |
| `--lg-depth-panel`, `-card`, `-plate`, `-control`, `-sheet` | inner highlights and shadow | One per tier |
| `--lg-sheen`, `--lg-sheen-quiet` | the reflection inside the glass | Panels; cards |

### Tiers

| Tier | What it is | Where | Blur behind it |
| --- | --- | --- | --- |
| Sheet | A whole section: light along its top edge only | Every dark `[data-sheet]` section | None (far too large) |
| Bar | The menu bar | `.site-nav__glass` | Yes, with bent edges |
| Panel | The main surface of a section | Contact form, write-a-review box, villa stage card | Only the villa card, which stands on the picture |
| Card | A quiet information card, one of several | Review cards, the empty reviews card, the "see every photograph" tile | None |
| Plate | A small label standing on a photograph or the map | Project captions, process captions, before/after labels, the intro photo credit, the office card | Yes (not the office card) |
| Control | Buttons and fields | Clear buttons, form fields | Only clear buttons standing on a picture |

To put a new element on glass without writing CSS, give it `data-lg="panel"`, `"card"`,
`"plate"` or `"control"`. It must be positioned (`position: relative` is enough) so the rim
can be drawn. A bare `.glass` is a panel.

Rules the tiers keep:

- No glass on glass. A clear button inside any glass surface is a plain outline; a field
  inside a panel is a dark well, not another sheet.
- The light that follows the pointer is on the bar, panels and the one card that is a link.
  Plates and review cards do not have it.
- Copper glows behind cards were cut back: the contact and reviews sections no longer get
  their own glow from this file, the office-card glow is roughly halved and the photograph
  tile's glow is under half of what it was.
- Readability, measured with pure white forced behind each plate (the worst a photograph
  can do): captions and labels 5.3:1 or better, the large step numbers 3.8:1 or better.

### The bracket by the logo, and its fix

On a wide screen the bar is a pill about 1760px long and 64px high. Its rim was a diagonal
gradient with stops in percent, which on that shape lights both short end caps at full
strength while the long edges nearly vanish. The result read as a bright "(" to the left
of the logo and a ")" after the Call button. The bar, plates and buttons now use
`--lg-rim-top`, which runs top to bottom and is the same all along the length. Keep
`--lg-rim-corner` for shapes that are roughly square.

### Undo this pass only

`git diff ecf3617 -- web/src/components/liquid-glass.css web/src/components/liquid-glass.tsx`
shows the whole of it; `git checkout ecf3617 -- ` followed by those two paths puts back the
version committed before this pass (the bracket by the logo comes back with it). Turning the effect off or
removing it altogether works exactly as described above.

## Limits

- Bent edges need desktop Chrome or Edge on a secure address (https or localhost). Safari, Firefox and
  phones get the same glass without the bend.
- People who ask their device for less transparency or more contrast get nearly solid panels.
