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
| `src/components/liquid-glass.css` | New. All the styling, every rule under `:root[data-glass="liquid"]` |
| `src/components/liquid-glass.tsx` | New. Light under the pointer; bent edges in desktop Chrome and Edge |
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
| "See every photograph" tile | Thin outline | Glass with a copper glow |
| Office card | Solid panel under the map | Glass plate floating on the map |
| Empty reviews panel | Dashed outline | Glass with a soft copper glow behind it |
| Review cards and write-a-review box | Solid navy | Same glass (not visible until reviews open) |
| Contact form | Solid navy panel | Glass, with fields pressed into it, copper glow behind |
| Buttons | Flat | A wet highlight; the clear ones have a glass rim |
| Whole sections | Thin outline | Light along the top edge |

## Limits

- Bent edges need desktop Chrome or Edge on a secure address (https or localhost). Safari, Firefox and
  phones get the same glass without the bend.
- People who ask their device for less transparency or more contrast get nearly solid panels.
