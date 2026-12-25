"""Orthographic drafting sheets: a ground-floor plan and a front elevation of one house,
in the same copper linework as the perspective scenes (scenes.py).

Both are drawn on one structural grid, so they read as two sheets of the same set.
Nothing carries a figure, a letter or a word: grid bubbles are empty and dimension lines
have ticks only. Transparent ground, so a sheet sits on any section.

    python3 plans.py ../../public/art
"""
import math, random, sys

LINE = "#e39f71"
# weight, opacity[, dash]. Same vocabulary as scenes.py, plus "a" for grid axes.
STY = {
    "e": (1.15, 0.92),            # outline
    "t": (0.7, 0.62),             # detail
    "x": (0.8, 0.52),             # fittings
    "c": (0.5, 0.3),              # hatch, tiles, balusters
    "h": (0.55, 0.4, "4 5"),      # hidden, above the cut
    "a": (0.5, 0.42, "18 4 2 4"), # grid axis: long dash, dot
    "d": (0.55, 0.55),            # dimension and extension lines
}
T = 0.23  # wall thickness in metres


def fmt(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


class Sheet:
    def __init__(self, scale, x0, y0, x1, y1):
        self.s, self.x0, self.y0, self.x1, self.y1 = scale, x0, y0, x1, y1
        self.W, self.H = round((x1 - x0) * scale), round((y1 - y0) * scale)
        self.layers = {}   # layer -> cls -> [path data]
        self.walls = []    # world rects
        self.solids = []   # world rects, filled (columns)
        self.raw = []

    def X(self, p):
        return ((p[0] - self.x0) * self.s, (self.y1 - p[1]) * self.s)

    def poly(self, pts, cls="t", close=False, layer=1):
        d = "M" + " L".join(f"{fmt(x)} {fmt(y)}" for x, y in map(self.X, pts)) + ("Z" if close else "")
        self.layers.setdefault(layer, {}).setdefault(cls, []).append(d)

    def line(self, a, b, cls="t", layer=1):
        self.poly([a, b], cls, layer=layer)

    def rect(self, x0, y0, x1, y1, cls="t", layer=1):
        self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cls, close=True, layer=layer)

    def arc(self, c, r, a0, a1, cls="c", layer=1, n=18):
        self.poly([(c[0] + math.cos(a0 + (a1 - a0) * i / n) * r, c[1] + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)], cls, layer=layer)

    def circle(self, c, r, cls="t", layer=1):
        self.arc(c, r, 0, math.tau, cls, layer, n=28)

    def grid(self, x0, y0, x1, y1, step, cls="c", layer=0):
        x = x0 + step
        while x < x1 - 0.01:
            self.line((x, y0), (x, y1), cls, layer); x += step
        y = y0 + step
        while y < y1 - 0.01:
            self.line((x0, y), (x1, y), cls, layer); y += step

    # ---- drafting marks
    def tick(self, p, cls="e", size=0.17, layer=3):
        """The 45 degree slash where a dimension line meets an extension line."""
        self.line((p[0] - size, p[1] - size), (p[0] + size, p[1] + size), cls, layer)

    def dim_h(self, y, xs, ext_from, layer=3):
        self.line((xs[0] - 0.3, y), (xs[-1] + 0.3, y), "d", layer)
        for x in xs:
            self.line((x, ext_from), (x, y - 0.3 if y < ext_from else y + 0.3), "d", layer)
            self.tick((x, y), layer=layer)

    def dim_v(self, x, ys, ext_from, layer=3):
        self.line((x, ys[0] - 0.3), (x, ys[-1] + 0.3), "d", layer)
        for y in ys:
            self.line((ext_from, y), (x + 0.3 if x > ext_from else x - 0.3, y), "d", layer)
            self.tick((x, y), layer=layer)

    def axis(self, a, b, bubble=0.34, layer=3):
        """A grid axis with an empty bubble at its far end."""
        self.line(a, b, "a", layer)
        dx, dy = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dy)
        self.circle((b[0] + dx / l * bubble, b[1] + dy / l * bubble), bubble, "t", layer)

    # ---- walls (plan)
    def wall(self, a, b, openings=()):
        """An axis-aligned wall on its centreline, a to b, cut by openings given as
        (from, to, kind, ...) in metres along it. Kinds: "door", hinge "a" or "b", swing 1
        (left of travel) or -1; "window"; "open"."""
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        n = (-d[1], d[0])
        at = lambda u, v=0.0: (a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v)
        cuts = sorted(openings, key=lambda o: o[0])
        u = -T / 2
        for o in list(cuts) + [(L + T / 2, None)]:
            p, q = at(u, -T / 2), at(o[0], T / 2)
            if o[0] - u > 0.01:
                self.walls.append((min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])))
            if o[1] is None:
                break
            u = o[1]
            kind = o[2]
            if kind == "window":
                for v in (-T / 2, 0, T / 2):
                    self.line(at(o[0], v), at(o[1], v), "t", 2)
            elif kind == "door":
                hinge, swing = o[3], o[4]
                w = o[1] - o[0]
                h = at(o[0] if hinge == "a" else o[1], swing * T / 2)
                tip = (h[0] + n[0] * swing * w, h[1] + n[1] * swing * w)
                self.line(h, tip, "e", 2)
                a0 = math.atan2(tip[1] - h[1], tip[0] - h[0])
                other = at(o[1] if hinge == "a" else o[0], swing * T / 2)
                a1 = math.atan2(other[1] - h[1], other[0] - h[0])
                while a1 - a0 > math.pi: a1 -= math.tau
                while a1 - a0 < -math.pi: a1 += math.tau
                self.arc(h, w, a0, a1, "c", 2)
            elif kind == "open":
                # The beam over a wide opening, dashed because it is above the cut.
                for v in (-T / 2, T / 2):
                    self.line(at(o[0], v), at(o[1], v), "h", 2)

    def column(self, x, y, size=0.3):
        self.solids.append((x - size / 2, y - size / 2, x + size / 2, y + size / 2))

    # ---- output
    def render(self, path):
        out = []
        def emit(layer):
            for cls, ds in self.layers.get(layer, {}).items():
                st = STY[cls]
                dash = f' stroke-dasharray="{st[2]}"' if len(st) > 2 else ""
                # Hairlines keep their weight however small the sheet is shown.
                out.append(f'<path d="{"".join(ds)}" stroke="{LINE}" stroke-width="{st[0]}" opacity="{st[1]}"{dash} vector-effect="non-scaling-stroke"/>')
        def box(r, inset=0.0):
            (ax, ay), (bx, by) = self.X((r[0], r[3])), self.X((r[2], r[1]))
            return f'<rect x="{fmt(ax + inset)}" y="{fmt(ay + inset)}" width="{fmt(bx - ax - 2 * inset)}" height="{fmt(by - ay - 2 * inset)}"/>'
        emit(0)
        emit(1)
        defs = ""
        if self.walls:
            # The outline of all the walls taken together: every wall in white, then every
            # wall again in black and a hair smaller. What is left is one continuous line
            # around the lot, open where two walls meet and closed at each door jamb.
            defs = ('<defs><mask id="w" maskUnits="userSpaceOnUse" x="0" y="0" width="%d" height="%d"><g fill="#fff">%s</g><g fill="#000">%s</g></mask></defs>'
                    % (self.W, self.H, "".join(box(r) for r in self.walls), "".join(box(r, 1.7) for r in self.walls)))
            out.append(f'<g fill="{LINE}" opacity="0.1">{"".join(box(r) for r in self.walls)}</g>')
            out.append(f'<rect width="{self.W}" height="{self.H}" fill="{LINE}" opacity="0.92" mask="url(#w)"/>')
        if self.solids:
            out.append(f'<g fill="{LINE}" opacity="0.78">{"".join(box(r) for r in self.solids)}</g>')
        emit(2)
        emit(3)
        out += self.raw
        open(path, "w").write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.W} {self.H}" width="{self.W}" height="{self.H}" fill="none" '
            f'stroke-linecap="round" stroke-linejoin="round">{defs}{"".join(out)}</svg>')
        return self.W, self.H


# The structural grid both sheets share (metres).
GX = [0, 4.2, 8.0, 10.4, 13.8]
GY = [0, 1.8, 5.8, 10]


def canopy(S, c, r, seed, layer=0):
    """A tree seen from above: two loose rings and a few boughs."""
    rnd = random.Random(seed)
    for k, rr in enumerate((r, r * 0.62)):
        pts = []
        for i in range(61):
            t = i / 60 * math.tau
            w = rr * (1 + 0.07 * math.sin(t * (5 + k) + seed) + 0.03 * math.sin(t * 11 + seed))
            pts.append((c[0] + math.cos(t) * w, c[1] + math.sin(t) * w))
        pts[-1] = pts[0]
        S.poly(pts, "c", layer=layer)
    for i in range(6):
        t = i / 6 * math.tau + rnd.uniform(-0.3, 0.3)
        S.line(c, (c[0] + math.cos(t) * r * 0.55, c[1] + math.sin(t) * r * 0.55), "c", layer)


# ---------------------------------------------------------------- ground-floor plan
def plan():
    S = Sheet(60, -3.2, -3.3, 16.5, 13.1)
    # floors: tiles in the wet rooms and under the two open roofs
    S.grid(2.5 + T / 2, 8.3 + T / 2, 4.2 - T / 2, 10 - T / 2, 0.3)
    S.grid(10.4 + T / 2, 5.8 + T / 2, 13.8 - T / 2, 10 - T / 2, 0.6)
    S.grid(4.2, 0, 8.0, 1.8 - T / 2, 0.6)
    # outside walls
    S.wall((0, 1.8), (0, 10), [(1.2, 2.6, "window"), (5.4, 6.8, "window")])
    S.wall((0, 10), (13.8, 10), [(2.95, 3.65, "window"), (5.2, 7.0, "window"), (8.6, 9.8, "window"), (11.2, 12.8, "window")])
    S.wall((13.8, 5.8), (13.8, 10), [(0.7, 1.5, "door", "b", 1), (2.2, 3.4, "window")])
    S.wall((10.4, 5.8), (13.8, 5.8), [(1.0, 2.4, "window")])
    S.wall((10.4, 1.8), (10.4, 5.8), [(1.2, 2.8, "window")])
    S.wall((0, 1.8), (10.4, 1.8), [(1.3, 2.9, "window"), (5.5, 6.7, "door", "a", 1), (8.5, 9.9, "window")])
    # inside walls
    S.wall((4.2, 1.8), (4.2, 10), [(2.8, 3.7, "door", "b", 1), (4.3, 5.2, "door", "a", 1)])
    S.wall((0, 5.8), (4.2, 5.8))
    S.wall((4.2, 5.8), (10.4, 5.8), [(0.8, 3.2, "open")])
    S.wall((8.0, 7.0), (8.0, 10))
    S.wall((10.4, 5.8), (10.4, 10), [(0.15, 1.05, "door", "a", -1)])
    S.wall((2.5, 8.3), (2.5, 10))
    S.wall((2.5, 8.3), (4.2, 8.3), [(0.3, 1.0, "door", "a", 1)])
    # columns on the grid: every crossing that carries a wall, and the two open roofs
    for x, y in [(0, 1.8), (4.2, 1.8), (8.0, 1.8), (10.4, 1.8), (0, 5.8), (4.2, 5.8), (8.0, 5.8), (10.4, 5.8), (13.8, 5.8),
                 (0, 10), (4.2, 10), (8.0, 10), (10.4, 10), (13.8, 10), (13.8, 1.8), (4.2, 0), (8.0, 0)]:
        S.column(x, y)
    # sit-out: its floor edge and the steps down to the garden
    S.poly([(4.2, 1.8 - T / 2), (4.2, 0), (8.0, 0), (8.0, 1.8 - T / 2)], "t")
    for i in range(1, 4):
        S.line((5.1, -0.3 * i), (7.1, -0.3 * i), "t")
    S.line((5.1, 0), (5.1, -0.9), "t"); S.line((7.1, 0), (7.1, -0.9), "t")
    # car porch: the roof over it, dashed, and the car it is sized for
    S.poly([(10.4 + T / 2, 1.8), (13.8, 1.8), (13.8, 5.8 - T / 2)], "h")
    S.line((10.4, 1.8), (13.8, 5.8), "h", 0); S.line((13.8, 1.8), (10.4, 5.8), "h", 0)
    # stair: two flights and a landing. Past the break line the treads are above the cut.
    for i in range(9):
        y = 7.0 + i * 0.25
        S.line((8.0 + T / 2, y), (9.15, y), "t")
        S.line((9.25, y), (10.4 - T / 2, y), "t" if y > 8.05 else "h")
    S.line((9.15, 7.0), (9.15, 9.0), "t"); S.line((9.25, 7.0), (9.25, 9.0), "t")
    S.poly([(9.2, 8.2), (9.55, 8.02), (9.65, 8.32), (9.95, 8.1), (10.4 - T / 2, 7.9)], "e")
    S.poly([(8.63, 7.15), (8.63, 9.45), (9.8, 9.45), (9.8, 8.45)], "x", layer=2)
    S.poly([(9.68, 8.68), (9.8, 8.45), (9.92, 8.68)], "x", layer=2)
    S.circle((8.63, 7.15), 0.05, "x", 2)
    # bedrooms: beds, pillows, wardrobes
    for y0 in (2.7, 6.3):
        S.rect(T / 2 + 0.05, y0, 2.25, y0 + 1.8, "x")
        S.rect(T / 2 + 0.15, y0 + 0.15, 0.75, y0 + 0.8, "c"); S.rect(T / 2 + 0.15, y0 + 1.0, 0.75, y0 + 1.65, "c")
        S.line((1.25, y0), (1.25, y0 + 1.8), "c")
    S.rect(0.35, 5.8 - T / 2 - 0.6, 2.7, 5.8 - T / 2, "x"); S.line((0.35, 5.8 - T / 2 - 0.6), (2.7, 5.8 - T / 2), "c"); S.line((1.52, 5.8 - T / 2 - 0.6), (1.52, 5.8 - T / 2), "c")
    S.rect(2.5 - T / 2 - 0.6, 8.5, 2.5 - T / 2, 10 - T / 2 - 0.05, "x"); S.line((2.5 - T / 2 - 0.6, 8.5), (2.5 - T / 2, 10 - T / 2 - 0.05), "c")
    # bathroom: basin and closet
    S.rect(3.55, 9.45, 4.05, 9.85, "x"); S.circle((3.8, 9.63), 0.12, "c")
    S.rect(2.72, 9.6, 3.12, 9.85, "x"); S.arc((2.92, 9.6), 0.2, math.pi, math.tau, "x")
    # living room: sofa, two chairs, table, rug, and the unit on the west wall
    S.rect(7.0, 2.35, 9.35, 4.85, "h", 0)
    S.rect(9.45, 2.5, 10.4 - T / 2 - 0.05, 4.7, "x"); S.line((9.75, 2.5), (9.75, 4.7), "c")
    for y0 in (2.6, 3.85):
        S.rect(6.45, y0, 7.2, y0 + 0.75, "x"); S.line((6.65, y0), (6.65, y0 + 0.75), "c")
    S.rect(7.75, 3.2, 8.75, 3.95, "x")
    S.rect(4.2 + T / 2, 2.3, 4.2 + T / 2 + 0.4, 4.2, "x")
    # dining: table and six chairs
    S.rect(5.2, 7.4, 7.0, 8.5, "x")
    for x0 in (5.35, 5.9, 6.45):
        S.rect(x0, 8.58, x0 + 0.42, 8.98, "c"); S.rect(x0, 6.92, x0 + 0.42, 7.32, "c")
    # kitchen: an L of counter with the sink under the window and the hob on the return
    S.poly([(10.4 + T / 2, 9.28), (13.08, 9.28), (13.08, 7.6), (13.8 - T / 2, 7.6)], "x")
    S.rect(11.55, 9.38, 12.35, 9.8, "x"); S.rect(11.62, 9.44, 12.28, 9.74, "c")
    S.rect(13.18, 7.85, 13.62, 8.75, "x")
    for cy in (8.08, 8.52):
        S.circle((13.4, cy), 0.13, "c")
    # the garden: two trees and the path up to the steps
    canopy(S, (1.75, -0.3), 1.2, 3)
    canopy(S, (9.3, -0.3), 0.85, 8)
    S.line((5.6, -0.9), (5.6, -1.3), "c", 0); S.line((6.6, -0.9), (6.6, -1.3), "c", 0)
    # the grid: axes with empty bubbles above and to the left
    for x in GX:
        S.axis((x, -1.35), (x, 11.5))
    for y in GY:
        S.axis((14.75, y), (-1.5, y))
    # dimension chains below and to the right: bays, then the whole
    S.dim_h(-1.85, GX, -1.45)
    S.dim_h(-2.5, [GX[0], GX[-1]], -1.45)
    S.dim_v(15.0, GY, 14.6)
    S.dim_v(15.65, [GY[0], GY[-1]], 14.6)
    return S


# ---------------------------------------------------------------- front elevation
def tree_elevation(S, base, h, seed, spread=1.0, layer=0):
    """The same loose leaf loops as the perspective drawings (draw.py)."""
    rnd = random.Random(seed)
    x0, y0 = base
    S.poly([(x0, y0), (x0 + rnd.uniform(-0.04, 0.04) * h, y0 + h * 0.45)], "t", layer=layer)
    for k in range(3):
        a = rnd.uniform(-1.1, 1.1)
        S.line((x0, y0 + h * 0.4), (x0 + math.sin(a) * h * 0.25, y0 + h * 0.4 + math.cos(a) * h * 0.22), "c", layer)
    for i in range(int(26 * spread) + 10):
        a = rnd.uniform(0, math.tau)
        r = rnd.uniform(0.15, 0.55) * h * spread * 0.55
        cx, cy = x0 + math.cos(a) * r * 1.2, y0 + h * 0.68 + math.sin(a) * r * 0.8
        rr = rnd.uniform(0.05, 0.11) * h
        pts = []
        for k in range(25):
            t = k / 24 * math.tau
            rk = rr * (1 + 0.14 * math.sin(t * 3 + i))
            pts.append((cx + math.cos(t) * rk, cy + math.sin(t) * rk * 0.8))
        pts[-1] = pts[0]
        S.poly(pts, "c", layer=layer)


def elevation():
    S = Sheet(52, -4.0, -2.2, 17.0, 10.4)
    G, P, F1, R = 0.0, 0.45, 3.6, 6.78  # ground, plinth, first floor, roof
    rnd = random.Random(11)
    # a tree beside the house, then the ground with its earth hatch
    tree_elevation(S, (-1.9, G), 5.2, 3, 0.8)
    S.line((-3.6, G), (16.6, G), "e", 2)
    x = -3.4
    while x < 16.5:
        S.line((x, G), (x - 0.22, G - 0.22), "c", 2); x += 0.33
    # the kitchen wing and the stair head stand further back: lighter lines
    S.rect(10.4, P, 13.8, 3.45, "t", 0)
    S.rect(11.4, 1.35, 12.8, 2.75, "c", 0); S.line((12.1, 1.35), (12.1, 2.75), "c", 0)
    S.rect(8.0, R, 10.4, 8.9, "t", 0); S.rect(7.7, 8.9, 10.7, 9.05, "t", 0)
    # car porch: one column and a slab
    S.rect(13.65, G, 13.95, 3.0, "e")
    S.rect(10.4, 3.0, 14.35, 3.2, "e")
    # plinth, ground floor, slab band, first floor, roof slab, parapet
    S.rect(-0.12, G, 10.52, P, "t")
    S.poly([(0, P), (0, 3.45)], "e"); S.poly([(10.4, P), (10.4, 3.45)], "e")
    S.rect(-0.3, 3.45, 10.7, F1, "e")
    S.poly([(0, F1), (0, 6.6)], "e"); S.poly([(10.4, F1), (10.4, 6.6)], "e")
    S.rect(-0.55, 6.6, 10.95, R, "e")
    S.poly([(0, R), (0, 7.4), (3.3, 7.4)], "t"); S.poly([(4.2, 7.4), (8.0, 7.4)], "t")
    # the stone pier beside the sit-out, in staggered courses, rising past the parapet
    S.rect(3.3, P, 4.2, 7.75, "e")
    y, row = P, 0
    while y < 7.7:
        S.line((3.3, y), (4.2, y), "c")
        x = 3.3 + (0.2 if row % 2 else 0.42)
        while x < 4.15:
            S.line((x, y), (x, min(y + 0.24, 7.75)), "c"); x += rnd.uniform(0.3, 0.46)
        y += 0.24; row += 1
    # sit-out: steps, a column, the canopy, and the balcony rail over it
    for i, h in enumerate((0.3, 0.15)):
        S.rect(5.1 - 0.3 * i, G, 7.1 + 0.3 * i, h, "t")
    S.rect(7.85, P, 8.15, 3.0, "e")
    S.rect(4.2, 3.0, 8.45, 3.2, "e")
    S.line((4.2, 4.6), (8.15, 4.6), "e"); S.line((4.2, 4.5), (8.15, 4.5), "t")
    x = 4.35
    while x < 8.1:
        S.line((x, F1), (x, 4.5), "c"); x += 0.15
    # openings: a window, the door and a window below; a window, the balcony door and a window above
    def window(x0, y0, x1, y1, panes):
        S.rect(x0, y0, x1, y1, "e")
        S.rect(x0 + 0.07, y0 + 0.07, x1 - 0.07, y1 - 0.07, "t")
        for i in range(1, panes):
            xx = x0 + (x1 - x0) * i / panes
            S.line((xx, y0 + 0.07), (xx, y1 - 0.07), "t")
        S.line((x0 - 0.12, y0), (x1 + 0.12, y0), "t")
        S.rect(x0 - 0.25, y1 + 0.12, x1 + 0.25, y1 + 0.22, "t")
    window(1.3, 1.35, 2.9, 2.75, 3)
    window(8.5, 1.35, 9.9, 2.75, 3)
    window(1.3, 4.5, 2.9, 5.9, 3)
    window(8.5, 4.5, 9.9, 5.9, 3)
    S.rect(5.5, P, 6.7, 2.75, "e")
    S.rect(5.62, P + 0.12, 6.58, 2.63, "t"); S.line((5.62, 1.55), (6.58, 1.55), "t")
    S.circle((6.45, 1.5), 0.04, "t")
    S.rect(4.9, F1, 7.3, 5.9, "e")
    for xx in (5.7, 6.5):
        S.line((xx, 4.6), (xx, 5.9), "t")
    # timber fins on the first floor, left of the pier
    x = 0.25
    while x < 1.0:
        S.line((x, F1 + 0.15), (x, 6.45), "t"); x += 0.16
    # levels: an axis through each floor line, with an empty marker on the left
    for y in (G, P, F1, R, 9.05):
        S.line((-3.6, y), (16.0, y), "a", 3)
        S.poly([(-3.25, y + 0.3), (-2.95, y + 0.3), (-3.1, y)], "t", close=True, layer=3)
    # the same grid as the plan, bubbles below
    for x in GX:
        S.axis((x, 9.6), (x, -1.0))
    # heights, ticked off on the right
    S.dim_v(15.2, [G, P, F1, R], 14.6)
    S.dim_v(15.85, [G, 9.05], 14.6)
    return S


if __name__ == "__main__":
    out = sys.argv[1]
    print({"plan": plan().render(f"{out}/plan.svg"), "elevation": elevation().render(f"{out}/elevation.svg")})
