import math, random, sys
from draw import Scene

STY_DARK = {"e": (1.15, 0.92), "t": (0.7, 0.62), "c": (0.5, 0.22), "h": (0.55, 0.32, "4 5"), "g": (1.3, 0.95), "x": (0.8, 0.45)}
STY_LIGHT = {"e": (1.1, 0.85), "t": (0.65, 0.55), "c": (0.5, 0.22), "h": (0.5, 0.3, "4 5"), "g": (1.1, 0.6), "x": (0.7, 0.4)}

def dark(bg, top, side, halo=None):
    return dict(line="#e39f71", bg=bg, top=top, side=side, glow="#ff9a4d", glowcore="#ffe3c2",
                win0="#ffcf94", win1="#c9672e", winop=(0.78, 0.22), styles=STY_DARK, over=2.5, halo=halo, fillop=0.78)

IVORY = dict(line="#b0643c", bg="#efe9e1", top="#f4eee6", side="#e8dfd3", glow="#e39f71", glowcore="#f6c8a0",
             win0="#f3cfab", win1="#ead3bd", winop=(0.75, 0.35), styles=STY_LIGHT, over=2.5, halo=None)

def circle(c, r, plane="y", n=28):
    pts = []
    for i in range(n + 1):
        t = i / n * math.tau
        if plane == "y": pts.append((c[0] + math.cos(t) * r, c[1], c[2] + math.sin(t) * r))
        elif plane == "z": pts.append((c[0] + math.cos(t) * r, c[1] + math.sin(t) * r, c[2]))
    return pts

def rect_y(x0, z0, x1, z1, y):
    return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), (x0, y, z0)]

# ---------------------------------------------------------------- kitchen
def kitchen():
    S = Scene(cam=(4.1, 1.8, 4.3), target=(1.75, 1.05, 0.6))
    rnd = random.Random(7)
    for i in range(0, 8): S.line((i * 0.6, 0, 0.0), (i * 0.6, 0, 2.5), "c", "pre")
    for j in range(1, 5): S.line((0, 0, j * 0.6), (4.2, 0, j * 0.6), "c", "pre")
    # walls
    S.face([(0, 0, 0), (4.25, 0, 0), (4.25, 2.55, 0), (0, 2.55, 0)], fill="solid", edge="t", normal=(0, 0, 1))
    win = []
    z0, z1, y0, y1 = 1.15, 2.05, 1.08, 1.95
    for a, b in [((0, y0, z0), (0, y0, z1)), ((0, y1, z0), (0, y1, z1)), ((0, y0, z0), (0, y1, z0)), ((0, y0, z1), (0, y1, z1))]:
        win.append(("e", [a, b]))
    k = y0 + 0.06
    while k < y1 - 0.02:
        win.append(("t", [(0.001, k, z0 + 0.04), (0.001, k, z1 - 0.04)])); k += 0.075
    win.append(("t", [(0.001, y0 + 0.02, (z0 + z1) / 2), (0.001, y1 - 0.02, (z0 + z1) / 2)]))
    S.face([(0, 0, 2.6), (0, 0, 0), (0, 2.55, 0), (0, 2.55, 2.6)], fill="side", edge="t", normal=(1, 0, 0), lines=win)
    # backsplash with marble veins
    veins = []
    for v in range(7):
        x = rnd.uniform(0.7, 3.5); y = rnd.uniform(0.95, 1.4)
        pts = [(x, y, 0.004)]
        for s in range(5):
            x += rnd.uniform(0.05, 0.18); y += rnd.uniform(-0.06, 0.06)
            pts.append((min(x, 3.58), min(max(y, 0.92), 1.46), 0.004))
        veins.append(("x", pts))
    S.face([(0.64, 0.9, 0.003), (3.62, 0.9, 0.003), (3.62, 1.5, 0.003), (0.64, 1.5, 0.003)], fill="lit", edge=None, normal=(0, 0, 1), lines=veins, bias=0.6)
    # base run along the back wall
    front = []
    x = 0.64
    while x < 3.6:
        front.append(("t", [(x, 0.1, 0.601), (x, 0.86, 0.601)]))
        x += 0.594
    for xa, xb in [(0.64, 1.24), (2.42, 3.02)]:
        for yy in (0.62, 0.38):
            front.append(("t", [(xa, yy, 0.601), (xb, yy, 0.601)]))
    for xa in [0.64, 1.234, 1.828, 2.422, 3.016]:
        front.append(("e", [(xa + 0.2, 0.78, 0.602), (xa + 0.4, 0.78, 0.602)]))
    S.box(0.64, 0.1, 0, 3.6, 0.86, 0.6, details={"front": front})
    S.box(0.64, 0, 0, 3.6, 0.1, 0.55, fill="side", edge="t")
    # return run along the left wall
    rd = []
    z = 0.62
    while z < 2.4:
        rd.append(("t", [(0.621, 0.1, z), (0.621, 0.86, z)])); z += 0.59
    rd.append(("t", [(0.621, 0.62, 0.62), (0.621, 0.62, 1.21)]))
    rd.append(("t", [(0.621, 0.38, 0.62), (0.621, 0.38, 1.21)]))
    S.box(0, 0.1, 0.6, 0.62, 0.86, 2.4, details={"right": rd})
    S.box(0, 0, 0.6, 0.57, 0.1, 2.4, fill="side", edge="t")
    # tall unit at the right end
    td = [("t", [(3.9, 0.1, 0.641), (3.9, 2.3, 0.641)]), ("t", [(3.6, 1.45, 0.641), (4.2, 1.45, 0.641)]),
          ("e", [(3.85, 0.9, 0.642), (3.85, 1.2, 0.642)]), ("e", [(3.95, 0.9, 0.642), (3.95, 1.2, 0.642)])]
    S.box(3.6, 0.0, 0, 4.2, 2.3, 0.64, details={"front": td})
    # counters
    top_back = [("t", rect_y(1.85, 0.12, 2.55, 0.5, 0.902))]
    for cx, cz in [(2.0, 0.22), (2.38, 0.22), (2.0, 0.4), (2.38, 0.4)]:
        top_back.append(("t", circle((cx, 0.903, cz), 0.07)))
    S.box(0, 0.86, 0, 3.62, 0.9, 0.64, details={"top": top_back}, fills={"top": "litsoft"})
    sink = [("e", rect_y(0.1, 1.25, 0.52, 1.85, 0.902)), ("t", rect_y(0.15, 1.3, 0.47, 1.8, 0.902))]
    S.box(0, 0.86, 0.64, 0.66, 0.9, 2.44, details={"top": sink}, fills={"top": "litsoft"})
    S.poly([(0.06, 0.9, 1.55), (0.06, 1.2, 1.55), (0.1, 1.27, 1.55), (0.2, 1.29, 1.55), (0.3, 1.24, 1.55), (0.32, 1.12, 1.55)], "e")
    # wall cabinets, hood and the light under them
    wd = []
    x = 0.64
    while x < 3.6:
        wd.append(("t", [(x, 1.52, 0.361), (x, 2.3, 0.361)])); x += 0.594
    for xa in [0.64, 1.234, 2.422, 3.016]:
        wd.append(("e", [(xa + 0.15, 1.58, 0.362), (xa + 0.45, 1.58, 0.362)]))
    S.box(0.64, 1.52, 0, 3.6, 2.3, 0.36, details={"front": wd})
    S.box(1.88, 1.38, 0.02, 2.52, 1.52, 0.5, fill="side")
    S.line((0.66, 1.515, 0.33), (3.58, 1.515, 0.33), "g")
    S.line((1.92, 1.38, 0.48), (2.48, 1.38, 0.48), "g")
    # drafting
    for p in [(0.64, 2.3, 0.36), (3.6, 2.3, 0.36), (4.2, 2.3, 0.64), (0, 0.9, 2.44)]:
        S.line((p[0], p[1] + 0.35, p[2]), (p[0], -0.15, p[2]), "h")
    S.line((-0.25, 0, 0.3), (-0.25, 2.3, 0.3), "c"); S.line((-0.33, 0, 0.3), (-0.17, 0, 0.3), "c"); S.line((-0.33, 2.3, 0.3), (-0.17, 2.3, 0.3), "c")
    return S

# ---------------------------------------------------------------- villa (exterior)
def villa(cam, target, stone=True, trees=True):
    S = Scene(cam=cam, target=target)
    rnd = random.Random(11)
    S.line((-10, 0, 5.6), (10, 0, 5.6), "t", "pre")
    for i in range(1, 4):
        z = 5.6 + i * 0.45
        S.line((-9 + i * 1.5, 0, z), (9 - i * 1.5, 0, z), "c", "pre")
    S.box(-7.2, 0, -4.2, 7.2, 0.35, 4.2, fill="solid")
    for i, (z0, h) in enumerate([(4.2, 0.26), (4.6, 0.17), (5.0, 0.09)]):
        S.box(-1.7, 0, z0, 1.7, h, z0 + 0.4, fill="solid", edge="t")
    # ground floor glass
    gf = []
    for x in [-4.0 + i * 0.86 for i in range(9)]:
        gf.append(("e" if abs(x - round(x)) < 0.01 else "t", [(x, 0.35, 2.601), (x, 3.3, 2.601)]))
    gf.append(("t", [(-4.2, 2.85, 2.601), (3.4, 2.85, 2.601)]))
    S.box(-4.2, 0.35, -3.0, 3.4, 3.3, 2.6, fills={"front": "lit", "right": "lit", "left": "lit"}, details={"front": gf})
    # stone wall
    if stone:
        st = []
        y = 0.35
        row = 0
        while y < 3.25:
            st.append(("x", [(-5.6, y, 2.901), (-4.2, y, 2.901)]))
            x = -5.6 + (0.18 if row % 2 else 0.0)
            while x < -4.25:
                w = rnd.uniform(0.25, 0.45)
                st.append(("x", [(x, y, 2.901), (x, y + 0.22, 2.901)]))
                x += w
            y += 0.22; row += 1
        S.box(-5.6, 0.35, -3.2, -4.2, 3.3, 2.9, details={"front": st})
    # first-floor slab, upper box, roof
    S.box(-6.0, 3.3, -3.5, 5.3, 3.62, 3.7, fills={"top": "top"})
    up = []
    for x in [-3.0 + i * 0.95 for i in range(6)]:
        up.append(("e", [(x, 3.62, 3.001), (x, 6.3, 3.001)]))
    x = 2.2
    while x < 4.7:
        up.append(("e", [(x, 3.62, 3.002), (x, 6.3, 3.002)])); x += 0.16
    up.append(("t", [(-3.2, 5.9, 3.001), (2.2, 5.9, 3.001)]))
    S.box(-3.2, 3.62, -2.8, 4.7, 6.3, 3.0, fills={"front": "lit", "right": "solid"}, details={"front": up})
    S.box(-4.8, 6.3, -3.3, 6.3, 6.7, 3.8)
    S.box(4.85, 0.35, 3.25, 5.05, 3.3, 3.45, edge="t")
    # balcony rail on the slab's left front
    S.line((-5.9, 4.4, 3.68), (-3.25, 4.4, 3.68), "t")
    for i in range(10):
        x = -5.85 + i * 0.29
        S.line((x, 3.62, 3.68), (x, 4.4, 3.68), "c")
    # trees and shrubs
    if trees:
        S.tree((-8.6, 0, 3.0), 5.4, 3, "post", 1.1)
        S.tree((8.4, 0, 1.8), 4.6, 5, "pre", 1.0)
        for i, x in enumerate([-6.3, -5.0, 2.6, 4.3, 6.0]):
            S.tree((x, 0.35, 3.9), 1.1, 20 + i, "post", 0.7)
    # drafting
    for p in [(-4.8, 6.7, 3.8), (6.3, 6.7, 3.8), (-6.0, 3.62, 3.7), (5.3, 3.62, 3.7)]:
        S.line((p[0], p[1] + 1.2, p[2]), (p[0], -0.3, p[2]), "h")
    S.line((-8.5, 6.7, 3.8), (9.5, 6.7, 3.8), "h")
    S.line((-9.5, 0.35, 4.2), (10, 0.35, 4.2), "c")
    arc = [(1 + math.cos(t) * 7.5, 3 + math.sin(t) * 7.5, -3.6) for t in [i / 40 * math.pi for i in range(41)]]
    S.poly(arc, "c", "pre")
    return S

# ---------------------------------------------------------------- structure cutaway (FAQ)
def structure():
    S = Scene(cam=(-12.5, 9.6, 14.5), target=(0.2, 3.4, 0))
    for r in [(-6.5, -4.5, 6.5, 4.5), (-5.5, -3.8, -1.5, 0.5), (-1.5, -3.8, 2.5, 0.5), (2.5, -3.8, 5.5, 4.0), (-5.5, 0.5, 2.5, 4.0)]:
        S.poly(rect_y(r[0], r[1], r[2], r[3], 0), "c", "pre")
    xs, zs = [-4.5, 0, 4.5], [-3, 0, 3]
    for x in xs:
        for z in zs:
            S.box(x - 0.35, -0.3, z - 0.35, x + 0.35, 0.15, z + 0.35, edge="t")
            S.box(x - 0.12, 0.15, z - 0.12, x + 0.12, 7.0, z + 0.12, fill="side", edge="t")
    S.box(-5.2, 1.1, -3.6, 5.2, 1.35, 3.6, fills={"top": "top"})
    # floor 1: glass on the left bays, an open bay with the stair on the right
    g1 = []
    for x in [-4.5 + i * 0.75 for i in range(7)]:
        g1.append(("t", [(x, 1.35, 3.001), (x, 4.1, 3.001)]))
    S.face([(-4.5, 1.35, 3.0), (0.0, 1.35, 3.0), (0.0, 4.1, 3.0), (-4.5, 4.1, 3.0)], fill="lit", edge="t", normal=(0, 0, 1), lines=g1)
    S.face([(0.0, 1.35, -3.0), (4.5, 1.35, -3.0), (4.5, 4.1, -3.0), (0.0, 4.1, -3.0)], fill="litsoft", edge="t", normal=(0, 0, 1))
    for i in range(12):
        y = 1.35 + i * 0.23
        z = 2.2 - i * 0.34
        S.box(1.2, y, z - 0.34, 2.4, y + 0.23, z, edge="t")
    S.box(-3.8, 1.35, -2.2, -1.2, 1.8, -1.3, edge="t")
    S.box(-3.8, 1.8, -2.2, -1.2, 2.25, -1.95, edge="t")
    S.box(4.5, 1.35, -3.0, 4.52, 4.1, 3.0, fills={"right": "lit"}, edge="t")
    # floor 2
    S.box(-5.6, 4.1, -3.6, 5.0, 4.35, 4.0, fills={"top": "top"})
    g2 = []
    for x in [-4.5 + i * 0.9 for i in range(8)]:
        g2.append(("t", [(x, 4.35, 3.001), (x, 6.9, 3.001)]))
    x = 2.0
    while x < 4.5:
        g2.append(("e", [(x, 4.35, 3.002), (x, 6.9, 3.002)])); x += 0.16
    S.box(-4.5, 4.35, -3.0, 4.5, 6.9, 3.0, fills={"front": "lit", "right": "solid", "left": "lit"}, details={"front": g2})
    S.box(-4.6, 6.9, -3.1, 4.6, 7.0, 3.1, edge="t")
    S.line((-5.55, 5.3, 3.95), (-0.5, 5.3, 3.95), "t")
    for i in range(18):
        x = -5.5 + i * 0.29
        S.line((x, 4.35, 3.95), (x, 5.3, 3.95), "c")
    # roof slab, lifted
    roof = []
    for i in range(1, 24):
        x = -5.8 + i * 0.5
        roof.append(("c", [(x, 8.21, -3.9), (x, 8.21, 4.1)]))
    S.box(-5.8, 7.9, -3.9, 5.8, 8.2, 4.1, details={"top": roof}, fills={"top": "top"})
    for p in [(-5.8, 7.9, 4.1), (5.8, 7.9, 4.1), (-5.8, 7.9, -3.9), (5.8, 7.9, -3.9)]:
        S.line(p, (p[0] * 0.8, 7.0, p[2] * 0.75), "h")
    for x in xs:
        S.line((x, 7.0, 3), (x, 9.2, 3), "h")
    S.line((-8, 0, 3.6), (8, 0, 3.6), "c")
    arc = [(0 + math.cos(t) * 6.5, 4 + math.sin(t) * 6.5, -4) for t in [i / 40 * math.pi for i in range(41)]]
    S.poly(arc, "c", "pre")
    return S

# ---------------------------------------------------------------- living room (reviews)
def living():
    S = Scene(cam=(1.0, 1.7, 9.5), target=(0.6, 1.1, -3.0))
    rnd = random.Random(3)
    X0, X1, Z0, Z1, H = -3.6, 4.6, -5.6, -0.6, 2.9
    fl = []
    for i in range(int(X0), int(X1) + 1):
        fl.append(("c", [(i, 0.001, Z0), (i, 0.001, Z1)]))
    z = Z0
    while z < Z1:
        fl.append(("c", [(X0, 0.001, z), (X1, 0.001, z)])); z += 1.0
    fl.append(("t", rect_y(-3.2, -5.3, 2.2, -2.0, 0.002)))
    S.face([(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], fill="solid", edge=None, normal=(0, 1, 0), lines=fl)
    S.face([(X0, H, Z0), (X1, H, Z0), (X1, H, Z1), (X0, H, Z1)], fill="solid", edge=None, normal=(0, -1, 0),
           lines=[("t", [(X0 + 0.3, H - 0.001, Z0), (X0 + 0.3, H - 0.001, Z1)]), ("t", [(X0, H - 0.001, Z0 + 0.3), (X1, H - 0.001, Z0 + 0.3)])])
    bw = [("t", [(X0, 0.12, Z0 + 0.001), (X1, 0.12, Z0 + 0.001)]), ("t", rect_y(0, 0, 0, 0, 0)[:0] or [(0.6, 1.4, Z0 + 0.002), (2.6, 1.4, Z0 + 0.002)])]
    bw += [("t", [(0.6, 1.4, Z0 + 0.002), (0.6, 2.3, Z0 + 0.002)]), ("t", [(2.6, 1.4, Z0 + 0.002), (2.6, 2.3, Z0 + 0.002)]), ("t", [(0.6, 2.3, Z0 + 0.002), (2.6, 2.3, Z0 + 0.002)])]
    S.face([(X1, 0, Z0), (X0, 0, Z0), (X0, H, Z0), (X1, H, Z0)], fill="side", edge="t", normal=(0, 0, 1), lines=bw)
    sl = []
    z = Z0
    while z < Z1:
        sl.append(("t", [(X0 + 0.001, 0.12, z), (X0 + 0.001, H, z)])); z += 0.13
    S.face([(X0, 0, Z0), (X0, 0, Z1), (X0, H, Z1), (X0, H, Z0)], fill="side", edge="t", normal=(1, 0, 0), lines=sl)
    gl = []
    z = Z0
    while z < Z1:
        gl.append(("e", [(X1 - 0.001, 0, z), (X1 - 0.001, H, z)])); z += 1.4
    gl.append(("t", [(X1 - 0.001, 2.6, Z0), (X1 - 0.001, 2.6, Z1)]))
    S.face([(X1, 0, Z1), (X1, 0, Z0), (X1, H, Z0), (X1, H, Z1)], fill="none", edge="e", normal=(-1, 0, 0), lines=gl)
    for i, (z, h) in enumerate([(-5.4, 4.0), (-3.6, 3.4), (-1.8, 3.8)]):
        S.tree((X1 + 2.0 + (i % 2), 0, z), h, 40 + i, "pre", 1.0)
    S.line((X0 + 0.05, H - 0.04, Z0), (X0 + 0.05, H - 0.04, Z1), "g")
    # sofa
    S.box(-3.1, 0.0, -5.0, 1.0, 0.42, -4.1)
    S.box(-3.1, 0.42, -5.0, 1.0, 0.9, -4.72)
    S.box(-3.1, 0.0, -4.1, -2.0, 0.42, -2.6)
    S.box(-3.1, 0.42, -4.72, -2.85, 0.62, -2.6)
    S.box(0.8, 0.42, -4.72, 1.0, 0.62, -4.1)
    for x in [-2.6, -1.7, -0.8]:
        S.box(x, 0.42, -4.7, x + 0.75, 0.82, -4.52, edge="t")
    # table, vase and branches
    S.box(-0.6, 0.0, -3.3, 1.4, 0.36, -2.5, fills={"top": "litsoft"})
    S.poly(circle((0.3, 0.37, -2.9), 0.16), "t")
    S.poly([(0.14, 0.37, -2.9), (0.1, 0.5, -2.9), (0.2, 0.62, -2.9), (0.4, 0.62, -2.9), (0.5, 0.5, -2.9), (0.46, 0.37, -2.9)], "e")
    for k in range(9):
        a = rnd.uniform(-0.9, 0.9)
        L = rnd.uniform(0.35, 0.7)
        S.line((0.3, 0.62, -2.9), (0.3 + math.sin(a) * L, 0.62 + math.cos(a) * L, -2.9), "t")
    # armchair
    S.box(2.6, 0.0, -3.6, 3.5, 0.42, -2.7)
    S.box(3.3, 0.42, -3.6, 3.5, 1.0, -2.7)
    S.box(2.6, 0.42, -3.6, 3.3, 0.6, -3.45)
    S.box(2.6, 0.42, -2.85, 3.3, 0.6, -2.7)
    return S

# ---------------------------------------------------------------- stat-card details (ivory)
def canopy(variant):
    S = Scene(cam=(-4.0, 1.4, 6.5), target=(0.6, 1.2, 0))
    S.line((-1.2, 0, 1.6), (3.4, 0, 1.6), "t", "pre")
    S.box(-0.4, 2.2, -0.8, 3.0, 2.32, 1.3, fills={"top": "top"})
    S.box(-0.2, 0.0, -0.8, 2.6, 2.2, 0.7, fill="solid", details={"front": [("t", [(x, 0.0, 0.701), (x, 2.2, 0.701)]) for x in [0.2 + i * 0.16 for i in range(15)]]})
    if variant == 2:
        for i, (z0, h) in enumerate([(0.7, 0.18), (1.0, 0.09)]):
            S.box(0.2, 0, z0, 2.2, h, z0 + 0.3, edge="t")
    S.tree((2.9, 0, 1.2), 0.9, 60 + variant, "post", 0.7)
    return S

def contours(path, W=640, H=360, seed=4, color="#e39f71"):
    rnd = random.Random(seed)
    out = []
    for i in range(7):
        y = rnd.uniform(0.1, 0.9) * H
        pts = []
        for k in range(9):
            x = -20 + k * (W + 40) / 8
            y += rnd.uniform(-38, 38)
            pts.append((x, y))
        d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
        for a, b in zip(pts[:-1], pts[1:]):
            mx = (a[0] + b[0]) / 2
            d += f" C{mx:.0f} {a[1]:.0f} {mx:.0f} {b[1]:.0f} {b[0]:.0f} {b[1]:.0f}"
        out.append(f'<path d="{d}" stroke="{color}" stroke-width="0.8" opacity="{rnd.uniform(0.18, 0.32):.2f}"/>')
        for k in (2, 5):
            out.append(f'<circle cx="{pts[k][0]:.0f}" cy="{pts[k][1]:.0f}" r="2.6" fill="{color}" opacity="0.5"/>')
    open(path, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" fill="none" preserveAspectRatio="xMidYMid slice">' + "".join(out) + "</svg>")

if __name__ == "__main__":
    out = sys.argv[1]
    sizes = {}
    sizes["kitchen"] = kitchen().render(f"{out}/kitchen.svg", 1100, dark("#17110d", "#1f1712", "#120d0a", halo=("55%", "62%", "55%", 0.16)))
    sizes["villa-dusk"] = villa((-10.5, 2.4, 15.5), (0.4, 3.2, 0)).render(f"{out}/villa-dusk.svg", 1200, dark("#0d0d14", "#15141c", "#0a0a10", halo=("50%", "62%", "48%", 0.2)))
    sizes["villa-ivory"] = villa((9.5, 2.2, 16), (0.3, 3.4, 0)).render(f"{out}/villa-ivory.svg", 1100, IVORY)
    sizes["structure"] = structure().render(f"{out}/structure.svg", 1100, dark("#080d10", "#0f1519", "#060a0c", halo=("50%", "55%", "50%", 0.14)))
    sizes["living"] = living().render(f"{out}/living.svg", 1300, dark("#0e1529", "#141d36", "#0b1122", halo=("78%", "70%", "40%", 0.26)))
    sizes["canopy-1"] = canopy(1).render(f"{out}/canopy-1.svg", 320, IVORY)
    sizes["canopy-2"] = canopy(2).render(f"{out}/canopy-2.svg", 320, IVORY)
    contours(f"{out}/contours.svg")
    print(sizes)
