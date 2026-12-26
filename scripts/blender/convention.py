"""The Vancouver Convention Centre's west building for City Drive: six acres of meadow for a roof, tilted and folded in five sheets like
the hills across the water, over walls of clear glass with timber behind them, on a promenade that stands in the harbour.
  python convention.py OUT convention-centre [preview]    ( x 113 degrees from north, along the water; y 0 the water )
Every roof sheet's slope, edge and height is off the public lidar, its walls off OpenStreetMap; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import tessellate_polygon  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

THICK = 2.0                                                    # a roof sheet's edge


def line(pts):
    return lambda v: float(np.interp(v, [p[0] for p in pts], [p[1] for p in pts]))


RISE = line([(-83, 33.6), (-42, 35.7), (-5, 39.3), (38, 41.6)])
west = lambda x, z: 41.9 + 0.1502 * x  # noqa: E731
main = lambda x, z: RISE(z) + 0.003 * x  # noqa: E731
south = lambda x, z: min(35.05 - 0.0229 * x - 0.0054 * z, 42.26 + 0.1561 * x)  # noqa: E731
east = lambda x, z: 33.2 + 0.0445 * x - 0.0759 * z  # noqa: E731
RAMP = line([(-41, 35.5), (18, 26.0), (40, 26.3), (52, 33.5)])
ramp = lambda x, z: RAMP(x)  # noqa: E731
VALLEY = line([(-67.5, 31.8), (-38, 33.4), (10, 33.4), (25, 27.8)])
valley = lambda x, z: VALLEY(z)  # noqa: E731
QUAY = line([(-95, 9.35), (-35, 9.6), (0, 11.0), (21, 12.0), (42, 13.1), (56, 13.4)])


def meadow(name, seed, green, straw):
    """Grass and wild flowers gone half to straw, in clumps; 30 m to the tile."""
    N = 1024
    rnd = np.random.default_rng(seed)
    dry = np.clip(0.5 + 0.9 * noise((N, N), 170, 120, rnd) + 0.5 * noise((N, N), 34, 28, rnd) + 0.5 * noise((N, N), 7, 7, rnd), 0, 1)
    c = rgb(green) + (rgb(straw) - rgb(green)) * dry[..., None]
    c *= (1 + 0.22 * noise((N, N), 5, 4, rnd) + 0.16 * noise((N, N), 18, 14, rnd) + 0.10 * rnd.uniform(-1, 1, (N, N)))[..., None]
    c += (rgb(0x4d5a2c) - c) * np.clip(noise((N, N), 26, 22, rnd) * 1.6 - 0.9, 0, 0.6)[..., None]
    return picture(name, np.clip(c, 0, 1), 1.0)


def curtain(name, seed, wood, tall=2.4):
    """Clear glass in thin steel, 1.6 m by 2.4: the sky and the hills in it, floors and walls of timber blocks behind it; 19.2 m to the tile."""
    N = 1024
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    m = N / 19.2
    pane = rnd.uniform(-1, 1, (8, 12))[(y / m / tall).astype(int) % 8, (x / m / 1.6).astype(int) % 12]
    c = np.ones((N, N, 3)) * rgb(0x46585a) * (1 + 0.09 * pane + 0.12 * noise((N, N), 260, 200, rnd))[..., None]
    level = (N - 1 - y) / m % 4.8                              # how far up a floor this is
    room = rnd.uniform(0, 1, (4, 6))[(y / m / 4.8).astype(int) % 4, (x / m / 3.2).astype(int) % 6]
    c *= (0.86 + 0.32 * np.clip(level / 4.8, 0, 1))[..., None]                         # darker toward each floor, the ceiling's light above
    back = (room < wood) & (level > 0.5) & (level < 3.9)
    grain = 1 + 0.10 * np.sin(x / m * 40)
    c[back] += ((rgb(0x8d6a45) * grain[..., None] - c) * 0.55)[back]                   # a timber wall behind
    blind = (room > 0.86) & (level > 2.4)
    c[blind] += ((rgb(0xa9b8b2) - c) * 0.45)[blind]
    c += (rgb(0xa8c0bd) - c) * (0.34 * np.clip(noise((N, N), 170, 120, rnd), 0, 1))[..., None]
    c[level < 0.36] = rgb(0xa7ada9) * 0.92                     # a floor's edge
    c[((x / m) % 1.6 < 0.07) | (np.abs((y / m) % tall) < 0.055)] = rgb(0x4b5557)
    return picture(name, np.clip(c, 0, 1), 0.22)


def slats():
    """Boards on edge under the roof, dark between them; 4.8 m to the tile."""
    N = 256
    rnd = np.random.default_rng(11)
    y, x = np.mgrid[0:N, 0:N]
    u = (y * 16 % N) / N
    c = rgb(0x8a5530) * (1 + 0.16 * rnd.uniform(-1, 1, 16)[y * 16 // N] + 0.06 * noise((N, N), 3, 60, rnd))[..., None]
    c[u < 0.42] = rgb(0x3b2415)
    return picture("cv_slats", np.clip(c, 0, 1), 0.8)


def cast(name, base, seed):
    N = 512
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N]
    c = rgb(base) * (1 + 0.04 * noise((N, N), 80, 80, rnd) + 0.025 * noise((N, N), 5, 5, rnd))[..., None]
    c += (rgb(0x6e6c64) - c) * (0.35 * np.clip(noise((N, N), 190, 22, rnd), 0, 1))[..., None]
    c[(y % 256 < 3) | (x % 256 < 3)] *= 0.84
    return picture(name, np.clip(c, 0, 1), 0.9)


def build(name):
    k = Painted()
    grass = {q: Skin(meadow("cv_meadow" + q, s, a, b), 30.0) for q, s, a, b in (("a", 1, 0x6f7d3c, 0x9f9558), ("b", 2, 0x66783a, 0x938d50))}
    glass, clear = Skin(curtain("cv_glass", 4, 0.28), 19.2), Skin(curtain("cv_clear", 5, 0.0), 19.2)
    base, deck = Skin(cast("cv_cast", 0xaeaaa0, 6), 6.0), Skin(cast("cv_deck", 0xa39f95, 7), 6.0)
    edge, under, gravel = mat("cv_edge", 0xc9cdcc, 0.5, 0.2), mat("cv_under", 0xa9a498, 0.85), mat("cv_gravel", 0x8f8d86, 0.95)
    boards, trim, pane = Skin(slats(), 4.8), mat("cv_trim", 0x8b8c88, 0.55, 0.2), mat("cv_pane", 0x7f9a93, 0.25, 0.1)
    steel, rail, dark = mat("cv_steel", 0x9aa1a3, 0.45, 0.3), mat("cv_rail", 0x555c5e, 0.5, 0.3), mat("cv_dark", 0x2f3433, 0.95)

    def face(m, out, *q):
        """A flat face that looks the way `out` does, however its corners run."""
        P = [np.array(p, float) for p in q]
        n = np.cross(P[1] - P[0], P[2] - P[0])
        if np.linalg.norm(n) < 1e-6:
            n = np.cross(P[2] - P[0], P[-1] - P[0])
        k.poly(m, *(q if n @ np.array(out, float) > 0 else q[::-1]))

    def spread(m, at, rings, down=0.0, up=True):
        """A sheet over a plan ( its outline, then its holes ), `at` its height."""
        rows = [[Vector((x, 0, z)) for x, z in r] for r in rings]
        flat = [p for r in rows for p in r]
        for tri in tessellate_polygon(rows):
            q = [(flat[i].x, at(flat[i].x, flat[i].z) - down, flat[i].z) for i in tri]
            if abs((q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[2][0] - q[0][0]) * (q[1][2] - q[0][2])) > 0.02:
                face(m, (0, 1 if up else -1, 0), *q)

    def upright(m, a, b, low, high, out):
        """An upright strip along a to b between two heights ( each a function of the spot, or a number )."""
        h = lambda f, p: f(*p) if callable(f) else f  # noqa: E731
        q = [(a[0], h(low, a), a[1]), (b[0], h(low, b), b[1]), (b[0], h(high, b), b[1]), (a[0], h(high, a), a[1])]
        q = [p for i, p in enumerate(q) if math.dist(p, q[i - 1]) > 0.02]
        if len(q) > 2:
            face(m, (out[0], 0, out[1]), *q)

    def outward(a, b, mid):
        n = (b[1] - a[1], a[0] - b[0])
        return n if (a[0] - mid[0]) * n[0] + (a[1] - mid[1]) * n[1] > 0 else (-n[0], -n[1])

    def cut(a, b, step):
        n = max(1, round(math.dist(a, b) / step))
        return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]

    # ---- the sheets of the roof: a meadow on top, a deep pale edge, boards beneath
    A, B, C, D = (-53.5, -75.5), (15.5, -82.0), (18.0, 30.0), (-57.0, 38.0)
    I, H, G = (-105.0, 48.0), (-57.5, 64.3), (-41.5, 72.0)
    E0, E1, E2, E3 = (38.0, -84.5), (108.0, -101.0), (73.5, 37.0), (40.0, 31.0)
    F = (69.0, 72.0)
    NOTCH_W = [(-76.7, 41.0), (-59.0, 51.0), (-60.0, 57.5), (-80.0, 48.6)]
    SLOT = [(81.7, -38.3), (88.0, -36.7), (79.2, -8.3), (75.8, -9.2)]
    R0, R1, R2, R3 = (-41.5, 57.0), (18.0, 56.5), (40.0, 56.5), (52.0, 57.0)
    S0, S1, S2, S3 = (-41.5, 72.0), (18.0, 72.0), (40.0, 72.0), (52.0, 72.0)
    spread(grass["a"], west, [[A, I, H, (-57.3, 51), D], NOTCH_W])
    zs = [-42.0, -5.0]
    left, right = (lambda z: A[0] + (D[0] - A[0]) * (z - A[1]) / (D[1] - A[1])), (lambda z: B[0] + (C[0] - B[0]) * (z - B[1]) / (C[1] - B[1]))
    rows = [(A, B)] + [((left(z), z), (right(z), z)) for z in zs] + [(D, C)]
    for (a, b), (c, d) in zip(rows, rows[1:]):
        spread(grass["b"], main, [[a, b, d, c]])
    crease = (-42.0, 34.5)
    spread(grass["a"], south, [[D, crease, R0, G, H]])
    spread(grass["a"], south, [[crease, C, E3, E2, F, S3, R3, R2, R1, R0]])
    for a, b, c, d in ((R0, R1, S1, S0), (R1, R2, S2, S1), (R2, R3, S3, S2)):
        spread(grass["b"], ramp, [[a, b, c, d]])
    spread(grass["b"], east, [[E0, E1, E2, E3], SLOT])
    V = [(16.0, -67.5), (38.4, -67.5), (39.8, 10.0), (17.6, 10.0)]
    spread(gravel, valley, [V[:2] + [(39.0, -38.0), (16.6, -38.0)]])
    spread(gravel, valley, [[(16.6, -38.0), (39.0, -38.0), *V[2:]]])
    spread(clear, valley, [[(17.6, 10.0), (39.8, 10.0), (40.0, 25.0), (17.9, 25.0)]])
    spread(gravel, lambda x, z: 25.4, [[(15.8, -78.5), (38.2, -78.5), (38.4, -67.5), (16.0, -67.5)]])
    # what each looks down on, where one stands over another
    lip = lambda f: (lambda x, z: f(x, z) - THICK)  # noqa: E731
    for m, a, b, low, high, out in (
            (0, (A[0], A[1]), rows[1][0], west, main, (-1, 0)), (0, rows[1][0], rows[2][0], west, main, (-1, 0)), (0, rows[2][0], D, west, main, (-1, 0)),
            (0, D, crease, south, main, (0, 1)), (0, crease, C, south, main, (0, 1)),
            (0, (16.0, -67.5), rows[1][1], valley, main, (1, 0)), (0, rows[1][1], rows[2][1], valley, main, (1, 0)), (0, rows[2][1], (17.6, 10.0), valley, main, (1, 0)), (0, (17.6, 10.0), (17.9, 25.0), valley, main, (1, 0)), (0, (17.9, 25.0), C, 27.8, main, (1, 0)),
            (0, (15.6, -78.5), (16.0, -67.5), 25.4, main, (1, 0)), (0, (38.2, -78.5), (38.4, -67.5), 25.4, east, (-1, 0)),
            (0, (38.4, -67.5), (39.0, -38.0), valley, east, (-1, 0)), (0, (39.0, -38.0), (39.8, 10.0), valley, east, (-1, 0)), (0, (39.8, 10.0), (40.0, 25.0), valley, east, (-1, 0)), (0, (40.0, 25.0), E3, 27.8, east, (-1, 0)),
            (0, (17.9, 25.0), (40.0, 25.0), 27.0, 27.9, (0, -1)), (0, C, E3, 27.0, south, (0, -1)), (0, (16.0, -67.5), (38.4, -67.5), 25.4, valley, (0, -1)),
            (0, R0, R1, ramp, south, (0, 1)), (0, R1, R2, ramp, south, (0, 1)), (0, R2, R3, ramp, south, (0, 1))):
        top = high(*a) if callable(high) else high
        foot = low(*a) if callable(low) else low
        if max(top - foot, (high(*b) if callable(high) else high) - (low(*b) if callable(low) else low)) < THICK + 0.4:
            upright(edge, a, b, low, high, out)
            continue
        brow = lambda x, z, f=high, g=low: max(f(x, z) - THICK, g(x, z) if callable(g) else g) if callable(f) else f  # noqa: E731
        upright(clear, a, b, low, brow, out)
        n = (out[0] * 0.25, out[1] * 0.25)
        upright(edge, (a[0] + n[0], a[1] + n[1]), (b[0] + n[0], b[1] + n[1]), brow, high, out)
    spread(gravel, lambda x, z: 27.0, [[(17.9, 25.0), (40.0, 25.0), E3, C]])
    for ring, at, floor in ((NOTCH_W, west, lambda x, z: 17.83 - 0.1335 * x), (SLOT, east, lambda x, z: 40.9 - 0.0464 * x + 0.12 * z)):
        mid = np.mean(ring, 0)
        spread(gravel, floor, [ring])
        for a, b in zip(ring, ring[1:] + ring[:1]):
            o = outward(a, b, mid)
            upright(clear, a, b, floor, at, (-o[0], -o[1]))
    # the edges all round, and the boards under them where they stand out past the walls
    RIM = [(A, B, main), (E0, E1, east), (E1, E2, east), (E2, F, south), (F, S3, south), (S3, S2, ramp), (S2, S1, ramp), (S1, S0, ramp), (S0, H, south), (H, I, west), (I, A, west)]
    for a, b, at in RIM:
        o = outward(a, b, (0, 0))
        upright(trim, a, b, lip(at), lambda x, z, f=at: f(x, z) - 0.8, o)
        n = np.array(o, float) / np.linalg.norm(o) * 0.35
        q = [(p[0] + n[0], p[1] + n[1]) for p in (a, b)]
        upright(edge, *q, lambda x, z, f=at, n=n: f(x - n[0], z - n[1]) - 0.95, lambda x, z, f=at, n=n: f(x - n[0], z - n[1]) + 0.12, o)
        for up, h in ((1, 0.12), (-1, -0.95)):
            face(edge, (0, up, 0), *[(x, at(*w) + h, z) for (x, z), w in ((a, a), (b, b), (q[1], b), (q[0], a))])
    upright(edge, E0, (38.2, -78.5), lip(east), east, (-1, 0))
    upright(edge, B, (15.8, -78.5), lip(main), main, (1, 0))
    upright(edge, (15.8, -78.5), (38.2, -78.5), 24.6, 25.4, (0, -1))

    # ---- the walls: glass from the promenade or the street up to the sheets
    W = dict(nw=(-51.5, -68.0), n1=(15.8, -70.0), n2=(16.0, -67.0), n3=(38.3, -67.0), n4=(38.4, -72.0), ne=(98.4, -75.5), se=(71.8, 36.5), s0=(67.8, 70.6), s1=(-40.6, 70.6), w1=(-56.6, 63.0), w0=(-100.5, 47.0))
    WALLS = [("ne", "se", east), ("se", "s0", south), ("s1", "w1", south), ("w1", "w0", west), ("w0", "nw", west)]
    foot = dict(nw=8.6, n1=9.0, n2=9.0, n3=9.0, n4=9.0, ne=9.3, se=13.0, s0=13.6, s1=14.6, w1=14.9, w0=16.2)

    def wall(a, b, fa, fb, at):
        o = outward(a, b, (0, 0))
        n = np.array(o, float) / np.linalg.norm(o)
        put = lambda p, d: (p[0] + n[0] * d, p[1] + n[1] * d)  # noqa: E731
        f = lambda x, z: fa + (fb - fa) * min(1, math.dist((x, z), a) / max(math.dist(a, b), 0.01))  # noqa: E731
        upright(glass, a, b, f, lip(at), o)
        upright(base, put(a, 0.25), put(b, 0.25), -4.0, lambda x, z: f(x, z) + 0.7, o)
        ledge = [put(a, 0), put(b, 0), put(b, 0.25), put(a, 0.25)]
        face(base, (0, 1, 0), *[(p[0], f(*q) + 0.7, p[1]) for p, q in zip(ledge, (a, b, b, a))])
        # slim steel posts that stand before the glass
        for p in cut(a, b, 4.8)[1:-1] if a != W["ne"] else ():
            q = put(p, 0.30)
            s = (-n[1] * 0.09, n[0] * 0.09)
            top, low = at(*p) - THICK, f(*p) + 0.7
            l, r = (q[0] - s[0], q[1] - s[1]), (q[0] + s[0], q[1] + s[1])
            upright(steel, l, r, low, top, n)
            upright(steel, l, put((p[0] - s[0], p[1] - s[1]), 0), low, top, (-s[0], -s[1]))
            upright(steel, r, put((p[0] + s[0], p[1] + s[1]), 0), low, top, s)

    for a, b, at in WALLS:
        wall(W[a], W[b], foot[a], foot[b], at)
    # ---- the harbour front: a ground floor set back behind leaning columns, two floors of glass that lean out over them, and at the
    # taller end one more floor set back under the roof
    LOW, HIGH = 17.6, 32.3
    def band(ring, y0, y1, m=trim, lid=True):
        for a, b in zip(ring, ring[1:]):
            upright(m, a, b, y0, y1, outward(a, b, (20, 0)))
        if lid:
            for up, y in ((1, y1), (-1, y0)):
                spread(m, lambda x, z, y=y: y, [ring], up=up > 0)

    def lean(m, a, b, y0, c, d, y1):
        """Glass that leans out: from a to b at its foot, c to d at its head."""
        n = max(1, round(math.dist(a, b) / 9.6))
        mix = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)  # noqa: E731
        f = lambda p, y: (p[0], y(*p) if callable(y) else y, p[1])  # noqa: E731
        for i in range(n):
            s, t = i / n, (i + 1) / n
            face(m, (0, 0, -1), f(mix(a, b, s), y0), f(mix(a, b, t), y0), f(mix(c, d, t), y1), f(mix(c, d, s), y1))

    def column(a, y0, b, y1, r=0.42):
        k.pipe(steel, [(a[0], y0, a[1]), (b[0], y1, b[1])], r, 10)

    dip = lambda a, b, x: a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])  # noqa: E731
    # the taller end
    e0, e1, h0, h1 = (38.4, -69.5), (99.6, -80.5), (38.4, -73.5), (101.0, -85.0)
    ground = [(38.4, -62.0), (96.0, -70.5)]
    upright(glass, *ground, 9.0, LOW, (0, -1))
    upright(glass, (38.4, -69.5), (38.4, -62.0), 9.0, LOW, (-1, 0))
    upright(glass, ground[1], W["ne"], 9.0, LOW, (0, -1))
    band([(38.0, -60.0), (38.0, -70.0), (100.2, -81.2), (98.0, -60.0)], LOW - 0.2, LOW + 1.2)
    lean(glass, e0, e1, LOW + 1.2, h0, h1, HIGH)
    face(glass, (-1, 0, 0), (38.4, LOW + 1.2, -60), (38.4, LOW + 1.2, -69.5), (38.4, HIGH, -73.5), (38.4, HIGH, -60))
    face(glass, (1, 0, 0), (99.6, LOW + 1.2, -80.5), (98.4, LOW + 1.2, -75.5), (98.4, HIGH, -75.5), (101.0, HIGH, -85.0))
    band([(38.0, -60.0), (38.0, -74.0), (101.6, -85.8), (97.0, -60.0)], HIGH, HIGH + 1.4)
    top = [(38.4, -66.0), (98.0, -76.0)]
    upright(clear, *top, HIGH + 1.4, lip(east), (0, -1))
    upright(clear, (38.4, -78.0), (38.4, -66.0), HIGH + 1.4, lip(east), (-1, 0))
    for i in range(8):
        x = 41.5 + 8.05 * i
        z0, z1, z2 = dip(*ground, x) - 4.0, dip(e0, e1, x) - 0.2, dip(h0, h1, x) + 0.6
        column((x, z0), 9.2, (x, z1 + 0.9), LOW)
        column((x, z2 + 0.4), HIGH + 1.2, (x + 0.5, z2 - 3.6), lip(east)(x, z2 - 3.6) + 0.3)
    # the long side: the bands run on, round columns before it, a stair up inside its glass
    a, b = W["ne"], W["se"]
    n = np.array(outward(a, b, (0, 0)), float)
    n /= np.linalg.norm(n)
    along = lambda t, d=0.0: (a[0] + (b[0] - a[0]) * t + n[0] * d, a[1] + (b[1] - a[1]) * t + n[1] * d)  # noqa: E731
    for t1, y in ((0.86, LOW - 0.2), (0.72, HIGH)):
        q = [along(0, 0.55), along(t1, 0.55)]
        upright(trim, *q, y, y + 1.4, n)
        for up, h in ((1, y + 1.4), (-1, y)):
            face(trim, (0, up, 0), *[(p[0], h, p[1]) for p in (along(0), along(t1), q[1], q[0])])
    for i in range(14):
        t = 0.02 + 0.074 * i
        p = along(t, 1.15)
        column(p, QUAY(p[1]) - 0.3, along(t, 1.15), east(*along(t)) - THICK + 0.2, 0.38)
    for path in (((0.03, 24.6), (0.17, 24.6), (0.27, 18.9)), ((0.20, 31.6), (0.32, 25.0), (0.46, 25.0))):
        for (t0, y0), (t1, y1) in zip(path, path[1:]):
            q = [along(t0, 0.12), along(t1, 0.12)]
            face(pane, (n[0], 0, n[1]), (q[0][0], y0, q[0][1]), (q[1][0], y1, q[1][1]), (q[1][0], y1 + 1.0, q[1][1]), (q[0][0], y0 + 1.0, q[0][1]))
            face(trim, (n[0], 0, n[1]), (q[0][0], y0 - 0.6, q[0][1]), (q[1][0], y1 - 0.6, q[1][1]), (q[1][0], y1, q[1][1]), (q[0][0], y0, q[0][1]))
    # the lower end
    e0, e1, h0, h1 = (-51.0, -67.0), (15.6, -72.0), (-52.0, -71.5), (15.6, -77.0)
    ground = [(-51.0, -60.5), (15.6, -65.0)]
    upright(glass, *ground, 8.6, LOW, (0, -1))
    upright(glass, (-51.0, -68.0), ground[0], 8.6, LOW, (-1, 0))
    band([(-50.0, -58.0), (-51.4, -67.6), (16.0, -72.6), (16.0, -58.0)], LOW - 0.2, LOW + 1.2)
    lean(glass, e0, e1, LOW + 1.2, h0, h1, lip(main))
    face(glass, (1, 0, 0), (15.6, LOW + 1.2, -66), (15.6, LOW + 1.2, -72.0), (15.6, lip(main)(15.6, -77.0), -77.0), (15.6, lip(main)(15.6, -66), -66))
    face(glass, (-1, 0, 0), (-51.5, LOW + 1.2, -66), (-51.0, LOW + 1.2, -67.0), (-52.0, lip(west)(-52.0, -71.5), -71.5), (-52.5, lip(west)(-52.5, -66), -66))
    for i in range(9):
        x = -47.5 + 7.6 * i
        column((x, dip(*ground, x) - 3.0), 9.0, (x, dip(e0, e1, x) + 0.4), LOW)
    # between the two, the way in from the quay
    upright(glass, (15.8, -65.0), (38.3, -65.0), 9.0, 24.4, (0, -1))
    for y in (LOW - 0.2,):
        band([(15.8, -64.0), (15.8, -66.0), (38.3, -66.0), (38.3, -64.0)], y, y + 1.4)
    foot["nw"], W["nw"] = 8.8, (-51.2, -67.0)
    xs = [67.8, 52.0, 40.0, 18.0, -40.6]
    for x0, x1, at in zip(xs, xs[1:], (south, ramp, ramp, ramp)):
        fx = lambda x: 14.6 - (x + 40.6) / 108.4  # noqa: E731
        wall((x0, 70.6), (x1, 70.6), fx(x0), fx(x1), at)
    # boards under the roof where it stands out past the walls
    for q, at in (([A, B, (15.6, -66.0), (-51.0, -66.0)], main), ([E0, E1, W["ne"], (38.4, -65.8)], east), ([E1, E2, W["se"], W["ne"]], east), ([E2, F, W["s0"], W["se"]], south), ([A, W["nw"], W["w0"], I], west), ([I, W["w0"], W["w1"], H], west), ([H, W["w1"], W["s1"], G], south),
                  ([F, S3, (52.0, 70.6), W["s0"]], south), ([S3, S2, (40.0, 70.6), (52.0, 70.6)], ramp), ([S2, S1, (18.0, 70.6), (40.0, 70.6)], ramp), ([S1, S0, W["s1"], (18.0, 70.6)], ramp), ([(15.8, -78.5), (38.2, -78.5), W["n3"], W["n2"]], lambda x, z: 25.4)):
        spread(boards, at, [q], THICK, up=False)

    # ---- the promenade: a deck on piles in the harbour, round the water sides
    OUT = [(-97.0, -89.5), (-81.0, -89.0), (-53.0, -85.0), (26.0, -86.0), (94.0, -91.0), (123.0, -95.0), (121.5, -70.0), (111.5, -22.0), (104.5, 11.0), (100.5, 40.0)]
    IN = [(-93.0, -67.0), (-75.0, -64.0), (-50.0, -58.0), (16.0, -62.0), (38.4, -60.0), (95.0, -68.0), (95.0, -60.0), (84.0, -20.0), (76.0, 10.0), (70.0, 38.0)]
    quay = lambda x, z: QUAY(z)  # noqa: E731
    for i in range(len(OUT) - 1):
        for t in ([OUT[i], OUT[i + 1], IN[i + 1]], [OUT[i], IN[i + 1], IN[i]]):
            spread(deck, quay, [t])
        a, b = OUT[i], OUT[i + 1]
        o = outward(a, b, (0, -20))
        n = np.array(o, float) / np.linalg.norm(o)
        inn = lambda p, d: (p[0] - n[0] * d, p[1] - n[1] * d)  # noqa: E731
        soffit = lambda x, z: QUAY(z) - 1.2  # noqa: E731
        upright(trim, a, b, soffit, quay, n)
        # below it a wall of concrete out of the water, a dark open floor over that ( glass at the west end ), stout piers between
        upright(dark, inn(a, 0.3), inn(b, 0.3), -5.0, 1.5, n)
        face(dark, (0, 1, 0), *[(p[0], 1.5, p[1]) for p in (inn(a, 0.3), inn(b, 0.3), inn(b, 0.5), inn(a, 0.5))])
        upright(base, inn(a, 0.5), inn(b, 0.5), 1.4, 4.3, n)
        face(base, (0, 1, 0), *[(p[0], 4.3, p[1]) for p in (inn(a, 0.5), inn(b, 0.5), inn(b, 3.2), inn(a, 3.2))])
        face(under, (0, -1, 0), *[(p[0], QUAY(p[1]) - 1.2, p[1]) for p in (a, b, inn(b, 3.2), inn(a, 3.2))])
        upright(clear if i < 2 else dark, inn(a, 0.9 if i < 2 else 3.2), inn(b, 0.9 if i < 2 else 3.2), 4.3, soffit, n)
        for p in cut(a, b, 7.6)[:-1]:
            q, h = inn(p, 1.3), QUAY(p[1]) - 1.2
            k.box(under, (1.0, h - 4.3 - 1.5, 1.0), (q[0], 4.3, q[1]))
            k.box(under, (1.0, 1.5, 1.0), (q[0], h - 1.5, q[1]), taper=1.7)
        # its rail leans out a little
        g = lambda p, h: (p[0] - n[0] * (0.35 - h * 0.25), QUAY(p[1]) + h, p[1] - n[1] * (0.35 - h * 0.25))  # noqa: E731
        for h in (1.1, 0.75, 0.4):
            k.pipe(rail, [g(a, h), g(b, h)], 0.05 if h > 1 else 0.02, 4)
        for p in cut(a, b, 3.0):
            k.pipe(rail, [g(p, 0), g(p, 1.1)], 0.045, 4)

    skins = [s.solid(s.m.name) for s in (*grass.values(), glass, clear, base, deck, boards) if s.pts]
    o = join(skins + [k.node("cv-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (30, 20, -20), 190, [(170, 10), (205, 8), (140, 14), (300, 50)], 900)
