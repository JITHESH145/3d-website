# Architectural drawings

Generates the copper line drawings and textures in `public/art/` (used by
`src/components/art.tsx`). Each drawing is a small 3D scene of boxes, projected in
perspective, with hidden lines removed by painting faces back to front.

    python3 scenes.py ../../public/art    # the perspective drawings
    python3 plans.py ../../public/art     # plan.svg and elevation.svg
    python3 tex.py ../../public/art       # grain.png and plaster.png

`plans.py` draws the flat drafting sheets: a ground-floor plan and a front elevation of
the same house, on one structural grid. Walls, columns, doors, windows, a stair, grid
bubbles and dimension lines, with no figures or letters: they are decoration, not a
document of any real building.

Python 3 standard library only. Edit a scene in `scenes.py` or a sheet in `plans.py` and
rerun. If a drawing's size changes, update `SIZES` in `src/components/art.tsx`.
