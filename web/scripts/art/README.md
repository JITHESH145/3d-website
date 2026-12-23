# Architectural drawings

Generates the copper line drawings and textures in `public/art/` (used by
`src/components/art.tsx`). Each drawing is a small 3D scene of boxes, projected in
perspective, with hidden lines removed by painting faces back to front.

    python3 scenes.py ../../public/art    # the SVG drawings
    python3 tex.py ../../public/art       # grain.png and plaster.png

Python 3 standard library only. Edit a scene in `scenes.py` and rerun.
