"""Perspective line-drawing generator: boxes and polylines in 3D -> SVG with hidden-line
removal by painter's algorithm (opaque face fills in the section's ground colour)."""
import math, random

def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def dot(a, b): return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
def cross(a, b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def norm(a):
    l = math.sqrt(dot(a, a)); return (a[0]/l, a[1]/l, a[2]/l)

class Scene:
    def __init__(self, cam, target, f=1.0):
        self.C = cam
        fw = norm(sub(target, cam))
        rt = norm(cross(fw, (0, 1, 0)))
        up = cross(rt, fw)
        self.fw, self.rt, self.up, self.f = fw, rt, up, f
        self.faces, self.pre, self.post, self.blobs = [], [], [], []

    def proj(self, p):
        d = sub(p, self.C)
        z = dot(d, self.fw)
        return (self.f * dot(d, self.rt) / z, -self.f * dot(d, self.up) / z, z)

    def visible(self, pts, normal):
        c = tuple(sum(p[i] for p in pts) / len(pts) for i in range(3))
        return dot(normal, sub(self.C, c)) > 1e-6

    # ---- primitives
    def face(self, pts, fill="solid", lines=(), edge="e", normal=None, cull=True, bias=0.0):
        if normal is None:
            normal = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])))
        if cull and not self.visible(pts, normal):
            return
        self.faces.append(dict(pts=pts, fill=fill, lines=list(lines), edge=edge, bias=bias))

    def box(self, x0, y0, z0, x1, y1, z1, fill="solid", edge="e", details=None, fills=None, cull=True):
        details = details or {}
        fills = fills or {}
        P = lambda x, y, z: (x, y, z)
        F = {
            "front": ([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], (0, 0, 1)),
            "back": ([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], (0, 0, -1)),
            "left": ([P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], (-1, 0, 0)),
            "right": ([P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], (1, 0, 0)),
            "top": ([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], (0, 1, 0)),
            "bottom": ([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], (0, -1, 0)),
        }
        for name, (pts, n) in F.items():
            f = fills.get(name, "top" if name == "top" and fill == "solid" else fill)
            self.face(pts, fill=f, lines=details.get(name, ()), edge=edge, normal=n, cull=cull)

    def line(self, a, b, cls="t", layer="post"):
        (self.pre if layer == "pre" else self.post).append((cls, [a, b]))

    def poly(self, pts, cls="t", layer="post"):
        (self.pre if layer == "pre" else self.post).append((cls, list(pts)))

    def tree(self, base, h, seed, layer="pre", spread=1.0):
        self.blobs.append(dict(base=base, h=h, seed=seed, layer=layer, spread=spread))

    # ---- render
    def render(self, path, W, theme, pad=24, mask_bottom=False):
        L, BG, GLOW = theme["line"], theme["bg"], theme["glow"]
        items = []
        for f in self.faces:
            pp = [self.proj(p) for p in f["pts"]]
            depth = sum(p[2] for p in pp) / len(pp) - f.get("bias", 0.0)
            items.append((depth, f, pp))
        items.sort(key=lambda t: -t[0])
        allp = [p for _, _, pp in items for p in pp]
        for cls, pts in self.pre + self.post:
            allp += [self.proj(p) for p in pts]
        xs = [p[0] for p in allp]; ys = [p[1] for p in allp]
        minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
        s = (W - 2 * pad) / (maxx - minx)
        H = int((maxy - miny) * s + 2 * pad)
        X = lambda p: ((p[0] - minx) * s + pad, (p[1] - miny) * s + pad)
        fmt = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")

        def seg_path(pts, over=0.0):
            q = [X(self.proj(p)) if len(p) == 3 and not isinstance(p, tuple) else X(self.proj(p)) for p in pts]
            if over and len(q) == 2:
                (ax, ay), (bx, by) = q
                dx, dy = bx - ax, by - ay
                l = math.hypot(dx, dy) or 1
                ux, uy = dx / l * over, dy / l * over
                q = [(ax - ux, ay - uy), (bx + ux, by + uy)]
            return "M" + " L".join(f"{fmt(x)} {fmt(y)}" for x, y in q)

        STY = theme["styles"]
        out = []
        def emit_lines(lines, layer_name):
            by = {}
            for cls, pts in lines:
                by.setdefault(cls, []).append(seg_path(pts, over=theme.get("over", 0) if cls == "e" else 0))
            for cls, ds in by.items():
                st = STY[cls]
                if cls == "g":
                    out.append(f'<path d="{"".join(ds)}" stroke="{GLOW}" stroke-width="{st[0]*4}" opacity="{st[1]*0.45}" filter="url(#b)"/>')
                    out.append(f'<path d="{"".join(ds)}" stroke="{theme["glowcore"]}" stroke-width="{st[0]}" opacity="{st[1]}"/>')
                else:
                    dash = f' stroke-dasharray="{st[2]}"' if len(st) > 2 else ""
                    out.append(f'<path d="{"".join(ds)}" stroke="{L}" stroke-width="{st[0]}" opacity="{st[1]}"{dash}/>')

        def emit_tree(b):
            rnd = random.Random(b["seed"])
            bx, by, bz = self.proj(b["base"])
            tx, ty, _ = self.proj((b["base"][0], b["base"][1] + b["h"], b["base"][2]))
            (x0, y0), (x1, y1) = X((bx, by, bz)), X((tx, ty, 0))
            hpx = abs(y0 - y1)
            d = [f"M{fmt(x0)} {fmt(y0)} L{fmt(x0 + rnd.uniform(-2, 2))} {fmt(y0 - hpx * 0.45)}"]
            leaves = []
            for i in range(int(26 * b["spread"]) + 10):
                a = rnd.uniform(0, math.tau)
                r = rnd.uniform(0.15, 0.55) * hpx * b["spread"] * 0.55
                cx = x0 + math.cos(a) * r * 1.2
                cy = y0 - hpx * 0.68 + math.sin(a) * r * 0.8
                rr = rnd.uniform(0.05, 0.11) * hpx
                pts = []
                for k in range(6):
                    t = k / 6 * math.tau + rnd.uniform(-0.25, 0.25)
                    rk = rr * rnd.uniform(0.65, 1.1)
                    pts.append((cx + math.cos(t) * rk, cy + math.sin(t) * rk * 0.8))
                mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                m0 = mid(pts[-1], pts[0])
                d_leaf = f"M{fmt(m0[0])} {fmt(m0[1])}"
                for i in range(len(pts)):
                    m = mid(pts[i], pts[(i + 1) % len(pts)])
                    d_leaf += f" Q{fmt(pts[i][0])} {fmt(pts[i][1])} {fmt(m[0])} {fmt(m[1])}"
                leaves.append(d_leaf)
            for k in range(3):
                a = rnd.uniform(-1.1, 1.1)
                d.append(f"M{fmt(x0)} {fmt(y0 - hpx * 0.4)} L{fmt(x0 + math.sin(a) * hpx * 0.25)} {fmt(y0 - hpx * 0.4 - math.cos(a) * hpx * 0.22)}")
            out.append(f'<path d="{"".join(d)}" stroke="{L}" stroke-width="0.8" opacity="0.6"/>')
            out.append(f'<path d="{"".join(leaves)}" stroke="{L}" stroke-width="0.55" opacity="0.42"/>')

        for b in self.blobs:
            if b["layer"] == "pre": emit_tree(b)
        emit_lines(self.pre, "pre")
        for depth, f, pp in items:
            pts = " ".join(f"{fmt(X(p)[0])},{fmt(X(p)[1])}" for p in pp)
            fill = f["fill"]
            if fill == "none":
                pass
            elif fill == "lit":
                out.append(f'<polygon points="{pts}" fill="url(#w)"/>')
            elif fill == "litsoft":
                out.append(f'<polygon points="{pts}" fill="url(#w)" opacity="0.45"/>')
            elif fill == "top":
                out.append(f'<polygon points="{pts}" fill="{theme["top"]}" fill-opacity="{theme.get("fillop", 1)}"/>')
            elif fill == "side":
                out.append(f'<polygon points="{pts}" fill="{theme["side"]}" fill-opacity="{theme.get("fillop", 1)}"/>')
            else:
                out.append(f'<polygon points="{pts}" fill="{BG}" fill-opacity="{theme.get("fillop", 1)}"/>')
            if f["edge"]:
                q = [X(p) for p in pp] + [X(pp[0])]
                ds = []
                for i in range(len(pp)):
                    (ax, ay), (bx, by) = q[i], q[i + 1]
                    o = theme.get("over", 0) if f["edge"] == "e" else 0
                    dx, dy = bx - ax, by - ay
                    l = math.hypot(dx, dy) or 1
                    ux, uy = dx / l * o, dy / l * o
                    ds.append(f"M{fmt(ax - ux)} {fmt(ay - uy)} L{fmt(bx + ux)} {fmt(by + uy)}")
                st = STY[f["edge"]]
                out.append(f'<path d="{"".join(ds)}" stroke="{L}" stroke-width="{st[0]}" opacity="{st[1]}"/>')
            if f["lines"]:
                emit_lines(f["lines"], "face")
        for b in self.blobs:
            if b["layer"] == "post": emit_tree(b)
        emit_lines(self.post, "post")

        defs = (
            f'<defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="{theme["win0"]}" stop-opacity="{theme["winop"][0]}"/>'
            f'<stop offset="1" stop-color="{theme["win1"]}" stop-opacity="{theme["winop"][1]}"/></linearGradient>'
            f'<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>'
        )
        halo = ""
        if theme.get("halo"):
            hx, hy, hr, hop = theme["halo"]
            halo = (f'<radialGradient id="h" cx="{hx}" cy="{hy}" r="{hr}"><stop offset="0" stop-color="{GLOW}" stop-opacity="{hop}"/>'
                    f'<stop offset="1" stop-color="{GLOW}" stop-opacity="0"/></radialGradient>')
            defs = defs.replace("</defs>", halo + "</defs>")
            halo = f'<rect width="{W}" height="{H}" fill="url(#h)"/>'
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" fill="none" '
               f'stroke-linecap="round" stroke-linejoin="round">{defs}{halo}' + "".join(out) + "</svg>")
        open(path, "w").write(svg)
        return W, H
