import zlib, struct, random, math, sys
def png(path, w, h, rows, mode=4):  # mode 4 = grey+alpha
    raw = b"".join(b"\x00" + bytes(r) for r in rows)
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, mode, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    open(path, "wb").write(data)
out = sys.argv[1]
r = random.Random(1)
# 1. Grain: fine noise, light and dark specks, very low alpha. Tiles seamlessly (independent pixels).
N = 180
rows = []
for y in range(N):
    row = []
    for x in range(N):
        v = r.random()
        if v < 0.5: row += [255, int(r.random() * 10)]
        else: row += [0, int(r.random() * 12)]
    rows.append(row)
png(f"{out}/grain.png", N, N, rows)
# 2. Plaster: soft mottling from tiled value noise at three scales (seamless by wrapping the lattice).
M = 256
def lattice(n, seed):
    rr = random.Random(seed); return [[rr.random() for _ in range(n)] for _ in range(n)]
L = [(lattice(4, 2), 4, 0.55), (lattice(8, 3), 8, 0.3), (lattice(32, 4), 32, 0.15)]
def sample(g, n, x, y):
    fx, fy = x / M * n, y / M * n
    x0, y0 = int(fx) % n, int(fy) % n
    x1, y1 = (x0 + 1) % n, (y0 + 1) % n
    tx, ty = fx - int(fx), fy - int(fy)
    sx, sy = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a = g[y0][x0] + (g[y0][x1] - g[y0][x0]) * sx
    b = g[y1][x0] + (g[y1][x1] - g[y1][x0]) * sx
    return a + (b - a) * sy
rows = []
for y in range(M):
    row = []
    for x in range(M):
        v = sum(sample(g, n, x, y) * w for g, n, w in L)
        d = v - 0.5
        row += [255 if d > 0 else 0, int(min(1, abs(d) * 2.0) * 11)]
    rows.append(row)
png(f"{out}/plaster.png", M, M, rows)
