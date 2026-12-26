"""Surrey's City Centre Library for City Drive: a boat of bare concrete, its walls leaning out as they rise, one long side bent in along the street,
great leaf-shaped windows cut through it and folded round its corners, a green glass rail all the way round the top.
  python surreylib.py OUT surrey-library [preview]    ( x east, z south, metres; y 0 is 82 m over the sea )
Its plan is off OpenStreetMap, its heights off the public lidar; where its windows are is off photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.geometry import delaunay_2d_cdt, tessellate_polygon  # noqa: E402
from painted import blur, look, noise, picture, rgb  # noqa: E402

V = np.array
# Its four corners at the top, then the bend of the street side ( its outside on the left going round ).
PROW, NE, SE, SW = (-27.2, -40.6), (17.2, -16.6), (27.2, 41.2), (-13.3, 40.1)
BEND = [(-12.6, 30.0), (-12.7, 20.0), (-13.2, 11.0), (-14.8, 2.5), (-17.1, -8.0), (-19.9, -20.0), (-23.4, -31.0)]
TOP = [PROW, NE, SE, SW] + BEND
HIGH = [16.7, 17.1, 16.6, 15.8] + [15.8] * 4 + [16.0, 16.2, 16.5]
# The same at the ground: the prow leans out furthest, the street side hardly.
FOOT = [(-20.4, -33.6), (15.6, -14.0), (23.6, 38.0), (-12.8, 39.0), (-12.0, 29.6), (-12.0, 20.0), (-12.4, 11.4), (-13.7, 3.2), (-15.4, -6.4), (-17.0, -16.0), (-18.8, -25.0)]
LOW, DEEP, TALL = -1.2, 0.75, 16.0


def concrete():
    """8 m of wall as poured: lifts, slanting joints between the boards, the marks of the ties, and years of rain."""
    N = 768
    rnd = np.random.default_rng(4)
    y, x = np.mgrid[0:N, 0:N] / N
    t = 1 + 0.07 * noise((N, N), 150, 190, rnd) + 0.05 * noise((N, N), 40, 60, rnd) + 0.025 * noise((N, N), 3, 3, rnd) + 0.05 * noise((N, N), 260, 14, rnd)
    c = rgb(0xaca295) * t[..., None] * (1 + 0.03 * noise((N, N), 90, 90, rnd)[..., None] * V((1, 0, -1.4)))
    lean = (x + 0.35 * y) % 1
    lift = np.minimum(y % 0.333, 0.333 - y % 0.333)
    seam = np.minimum(lean % 0.5, 0.5 - lean % 0.5)
    c *= (1 - 0.3 * np.exp(-(lift / 0.0022) ** 2) - 0.22 * np.exp(-(seam / 0.0018) ** 2))[..., None]
    a, b = (lean % 0.25) - 0.125, (y % 0.1665) - 0.083
    c *= (1 - 0.35 * np.exp(-((a / 0.004) ** 2 + (b / 0.004) ** 2)))[..., None]
    return picture("sl_wall", c, 0.92)


def glazing():
    """8 m of green glass between slanting green bars, a floor's edge and lamps behind."""
    N = 768
    rnd = np.random.default_rng(9)
    y, x = np.mgrid[0:N, 0:N] / N
    lean = (x + 0.42 * y) % 1
    pane = (lean * 6).astype(int)
    row = (y * 3).astype(int)
    tone = rnd.uniform(0.72, 1.25, (3, 6))[row, pane]
    g = rgb(0x1f3f3f) + (rgb(0x6fa39c) - rgb(0x1f3f3f)) * np.clip(1.1 - (y * 3 % 1) * 1.2, 0, 1)[..., None] ** 1.5
    g = g * (tone * (1 + 0.16 * noise((N, N), 120, 60, rnd)))[..., None]
    lamp = np.exp(-(((y * 3 % 1) - 0.42) / 0.035) ** 2) * (np.abs((lean * 6) % 1 - 0.5) < 0.33) * (rnd.random((3, 6)) < 0.4)[row, pane]
    g += (rgb(0xe8dfa0) - g) * 0.6 * lamp[..., None]
    q = np.abs((lean * 6) % 1 - 0.5)
    g[q > 0.465] = rgb(0x5fa394)
    g[q > 0.488] = rgb(0x2f5f57)
    r = np.abs((y * 3) % 1 - 0.5)
    g[r > 0.475] = rgb(0x5a9c8e)
    g[r > 0.492] = rgb(0x315f58)
    return picture("sl_glazing", g, 0.18)


def plain(name, tone, rough, metal=0.0, rows=0):
    rnd = np.random.default_rng(len(name))
    N = 256
    y, x = np.mgrid[0:N, 0:N] / N
    t = 1 + 0.07 * noise((N, N), 30, 30, rnd) + 0.03 * noise((N, N), 3, 3, rnd)
    if rows:
        t[(x * rows % 1) < 0.05] *= 0.6
    return picture(name, rgb(tone) * t[..., None], rough, metal)


def leaf(*pts):
    """A window's outline: each corner ( along 0 to 1, up, how much of its sides a curve takes )."""
    P = [V(p[:2], float) for p in pts]
    out = []
    for i, p in enumerate(pts):
        r = p[2] if len(p) > 2 else 0
        a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]
        if not r:
            out.append(tuple(b))
            continue
        s, e = b + (a - b) * r, b + (c - b) * r
        for q in np.linspace(0, 1, 9):
            out.append(tuple(s * (1 - q) ** 2 + b * 2 * q * (1 - q) + e * q ** 2))
    return out


R = 0.48
# The plaza side, from the prow; the park side, from the plaza; the south side, from the park; the street side, from the south.
WINDOWS = {
    "plaza": [
        leaf((0.0, 10.3), (0.326, 10.3), (0.14, 3.2, 0.42), (0.0, 3.2)),
        leaf((0.0, 2.4), (0.13, 2.4), (0.03, 0.4, 0.4), (0.0, 0.4)),
        leaf((0.34, 2.5), (0.21, 2.5, R), (0.12, 0.5), (0.26, 0.5)),
        leaf((1.0, 14.5), (0.86, 14.5, R), (0.80, 7.6), (1.0, 7.6)),
        leaf((0.91, 14.5), (0.67, 14.5, R), (0.60, 7.6), (0.79, 7.6, 0.2)),
        leaf((1.0, 6.5), (0.76, 6.5, R), (0.66, 0.3), (1.0, 0.3)),
        leaf((0.77, 6.5), (0.54, 6.5, R), (0.45, 0.3), (0.62, 0.3, 0.2)),
    ],
    "park": [
        leaf((0.0, 14.5), (0.17, 14.5), (0.24, 7.6, 0.4), (0.0, 7.6)),
        leaf((0.20, 14.3, 0.35), (0.39, 14.3), (0.45, 8.0, 0.4), (0.27, 8.0)),
        leaf((0.42, 13.8, 0.4), (0.58, 13.8), (0.63, 9.0, 0.4), (0.49, 9.0)),
        leaf((0.62, 13.2, 0.45), (0.74, 13.2), (0.78, 10.2, 0.45), (0.67, 10.2)),
        leaf((0.0, 6.5), (0.21, 6.5), (0.28, 0.3, 0.4), (0.0, 0.3)),
        leaf((0.24, 6.3, 0.35), (0.40, 6.3), (0.46, 0.6, 0.4), (0.31, 0.6)),
        leaf((0.45, 5.6, 0.4), (0.57, 5.6), (0.62, 1.4, 0.4), (0.51, 1.4)),
        leaf((0.84, 10.2), (1.0, 10.2), (1.0, 3.8), (0.93, 3.8, 0.4)),
        leaf((0.90, 2.8), (1.0, 2.8), (1.0, 0.5), (0.95, 0.5, 0.4)),
    ],
    "south": [
        leaf((1.0, 14.4), (0.955, 14.4, 0.0), (0.90, 11.5), (1.0, 11.5)),
        leaf((0.89, 14.4), (0.70, 14.4, R), (0.68, 11.5), (0.82, 11.5)),
        leaf((1.0, 10.5), (0.86, 10.5, 0.4), (0.80, 3.6), (1.0, 3.6)),
        leaf((1.0, 2.7), (0.90, 2.7, R), (0.76, 0.4), (1.0, 0.4)),
        leaf((0.0, 10.2), (0.24, 10.2), (0.14, 3.8, 0.4), (0.0, 3.8)),
        leaf((0.0, 2.8), (0.13, 2.8), (0.05, 0.5, 0.4), (0.0, 0.5)),
    ],
    "street": [
        leaf((0.0, 14.4), (0.16, 14.4), (0.12, 11.5, R), (0.0, 11.5)),
        leaf((0.165, 14.3, R), (0.325, 14.3), (0.30, 11.6), (0.17, 11.6)),
        leaf((0.335, 14.0, R), (0.49, 14.0), (0.46, 11.8), (0.335, 11.8)),
        leaf((0.515, 13.6, R), (0.63, 13.6), (0.61, 11.9), (0.51, 11.9)),
        leaf((0.0, 10.5), (0.135, 10.5), (0.045, 3.6, R), (0.0, 3.6)),
        leaf((0.0, 2.7), (0.055, 2.7), (0.01, 0.4, R), (0.0, 0.4)),
        leaf((0.10, 4.2, R), (0.30, 4.2, 0.12), (0.30, 0.45), (0.10, 0.45)),
        leaf((0.335, 4.2, R), (0.46, 4.2, 0.12), (0.46, 0.45), (0.335, 0.45)),
        leaf((0.80, 10.3), (1.0, 10.3), (1.0, 3.2), (0.88, 3.2, 0.3)),
        leaf((0.87, 2.4), (1.0, 2.4), (1.0, 0.4), (0.93, 0.4, 0.3)),
    ],
}
SIDES = {"plaza": [0, 1], "park": [1, 2], "south": [2, 3], "street": [3, 4, 5, 6, 7, 8, 9, 10, 0]}


def inward(ring, d):
    """The plan drawn in by d m, its corners kept square to both sides."""
    out = []
    for i in range(len(ring)):
        a, b, c = V(ring[i - 1]), V(ring[i]), V(ring[(i + 1) % len(ring)])
        t0, t1 = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b)
        n0, n1 = V((-t0[1], t0[0])), V((-t1[1], t1[0]))
        m = n0 + n1
        out.append(tuple(b + m * d / (1 + n0 @ n1)))
    return out


def within(p, poly):
    odd = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > p[1]) != (by > p[1]) and p[0] < (bx - ax) * (p[1] - ay) / (by - ay) + ax:
            odd = not odd
    return odd


def build(name):
    wall, glass = Skin(concrete(), 8.0), Skin(glazing(), 8.0)
    trim, roof, lid = Skin(plain("sl_trim", 0x3f8375, 0.4, 0.1), 3.0), Skin(plain("sl_roof", 0x9a9b98, 0.95), 9.0), Skin(plain("sl_lid", 0x767c80, 0.6, 0.1, 3), 4.0)
    rail = Skin(plain("sl_rail", 0x4f8f80, 0.2, 0.0, 2), 3.2)
    rings = [(TOP, FOOT), (inward(TOP, DEEP), inward(FOOT, DEEP))]

    def fill(skin, at, loop, bounds, holes, ups, skew=0.0):
        """An outline ( along m, up ) made of triangles, less its holes, and laid on the wall by at()."""
        verts, edges = [], []
        for ring in [loop] + holes:
            i = len(verts)
            verts += ring
            edges += [(i + q, i + (q + 1) % len(ring)) for q in range(len(ring))]
        lo, hi = min(p[1] for p in loop) - 1, max(p[1] for p in loop) + 1
        for s in bounds:
            edges.append((len(verts), len(verts) + 1))
            verts += [(s, lo), (s, hi)]
        pts, _, tris, *_ = delaunay_2d_cdt([Vector(p) for p in verts], edges, [], 0, 1e-4)
        base = len(skin.pts)
        skin.pts += [at(p[0], p[1]) for p in pts]
        skin.at += [(p[0] / skin.size + skew, p[1] / skin.size) for p in pts]
        for f in tris:
            c = sum((pts[i] for i in f), Vector((0, 0))) / 3
            if within(c, loop) and not any(within(c, h) for h in holes):
                a, b, d = (pts[i] for i in f)
                turn = (b - a).cross(d - a)
                skin.faces.append(tuple(base + i for i in (f if turn < 0 else f[::-1])))

    for side, (name_, run) in enumerate(SIDES.items()):
        seg = [math.dist(TOP[a], TOP[b]) for a, b in zip(run, run[1:])]
        mark = np.concatenate([[0], np.cumsum(seg)])
        L = float(mark[-1])

        def at(s, y, ring=0):
            tops, foots = rings[ring]
            i = min(max(int(np.searchsorted(mark, s, "right")) - 1, 0), len(seg) - 1)
            f = (s - mark[i]) / seg[i]
            mix = lambda r: V(r[run[i]]) * (1 - f) + V(r[run[i + 1]]) * f  # noqa: E731
            high = HIGH[run[i]] * (1 - f) + HIGH[run[i + 1]] * f
            q = y / TALL
            x, z = mix(foots) * (1 - q) + mix(tops) * q
            return (float(x), float(y * high / TALL if y > 0 else y), float(z))

        holes = [[(min(max(s, 0), 1) * L, y) for s, y in w] for w in WINDOWS[name_]]
        bends = [float(m) for m in mark[1:-1]]
        fill(wall, at, [(0, LOW), (L, LOW), (L, TALL), (0, TALL)], bends, [list(h) for h in holes], [], side * 0.37)
        for h in holes:
            fill(glass, lambda s, y: at(s, y, 1), h, [b for b in bends if min(p[0] for p in h) < b < max(p[0] for p in h)], [], [], side * 0.21)
            mid = V(h).mean(0)
            for a, b in zip(h, h[1:] + h[:1]):
                if a[0] == b[0] and (a[0] < 0.01 or a[0] > L - 0.01):
                    continue                                        # ( Folded round a corner: the glass runs on. )
                n = max(1, sum(a[0] < q < b[0] or b[0] < q < a[0] for q in bends) + 1)
                for i in range(n):
                    p, q = V(a) + (V(b) - V(a)) * i / n, V(a) + (V(b) - V(a)) * (i + 1) / n
                    e = q - p
                    cross = e[0] * (mid[1] - p[1]) - e[1] * (mid[0] - p[0])
                    if cross < 0:
                        p, q = q, p
                    wall.poly(at(*q), at(*p), at(*p, 1), at(*q, 1))
                    # A thin green bead where the glass meets the wall.
                    A, B, C, D = V(at(*q, 1)), V(at(*p, 1)), V(at(*p)), V(at(*q))
                    m = V((*mid, 0))[:2]
                    inn = lambda w, k: V(at(*(w + (m - w) * k / max(1e-3, np.linalg.norm(m - w))), 1))  # noqa: E731
                    lift = lambda w, base: base + (V(at(*w)) - V(at(*w, 1))) * 0.12  # noqa: E731
                    trim.poly(lift(q, A), lift(p, B), lift(p, inn(p, 0.16)), lift(q, inn(q, 0.16)))
        # A post on the corner where a window folds round it.
        if name_ in ("plaza", "park", "south", "street"):
            for h in holes:
                ys = [p[1] for p in h if p[0] < 0.01]
                if len(ys) > 1:
                    lo, hi = at(0, min(ys), 1), at(0, max(ys), 1)
                    for k in range(4):
                        a0, a1 = k * math.pi / 2, (k + 1) * math.pi / 2
                        o = lambda p, a: (p[0] + 0.16 * math.cos(a), p[1], p[2] + 0.16 * math.sin(a))  # noqa: E731
                        trim.poly(o(lo, a1), o(lo, a0), o(hi, a0), o(hi, a1))

        # Shades of slatted green glass over the big window by the street corner.
        if name_ in ("south", "street"):
            for y, s0, s1 in ((10.3, 0.0, 0.135), (9.4, 0.0, 0.12), (6.6, 0.0, 0.085)):
                if name_ == "south":
                    s0, s1 = 1 - s1 * 0.95, 1.0
                for d0, d1 in ((0.15, 0.5), (0.6, 0.95)):
                    P = []
                    for s, d in ((s0, d0), (s1, d0), (s1, d1), (s0, d1)):
                        a, b = V(at(s * L, y)), V(at(s * L, y, 1))
                        P.append(a + (a - b) * d / DEEP)
                    up = V((0, 0.07, 0))
                    trim.poly(P[3] + up, P[2] + up, P[1] + up, P[0] + up)
                    trim.poly(*P)
                    trim.poly(P[2], P[3], P[3] + up, P[2] + up)

    # The wall's thickness at the top, the green rail on it, and the roof within.
    n = len(TOP)
    into = inward(TOP, 0.8)
    a0, a1, b0, b1 = inward(TOP, 0.18), inward(TOP, -0.12), inward(TOP, 0.34), inward(TOP, 0.06)
    P = lambda r, i, y: (r[i % n][0], HIGH[i % n] + y, r[i % n][1])  # noqa: E731
    for i in range(n):
        wall.poly(P(TOP, i + 1, 0), P(TOP, i, 0), P(into, i, 0), P(into, i + 1, 0))
        wall.poly(P(into, i, 0), P(into, i + 1, 0), P(into, i + 1, -0.9), P(into, i, -0.9))
        long = math.dist(TOP[i], TOP[(i + 1) % n])
        for r0, r1, turn in ((a0, a1, 1), (b0, b1, -1)):
            f = len(rail.pts)
            rail.pts += [P(r0, i, 0), P(r0, i + 1, 0), P(r1, i + 1, 1.15), P(r1, i, 1.15)]
            rail.at += [(0, 0), (long / 3.2, 0), (long / 3.2, 0.36), (0, 0.36)]
            rail.faces.append((f + 3, f + 2, f + 1, f) if turn > 0 else (f, f + 1, f + 2, f + 3))
        trim.poly(P(a1, i + 1, 1.16), P(a1, i, 1.16), P(b1, i, 1.16), P(b1, i + 1, 1.16))
    pts = [Vector((p[0], p[1], 0)) for p in into]
    for t in tessellate_polygon([pts]):
        T = [(into[i][0], HIGH[i] - 0.75, into[i][1]) for i in t]
        nrm = np.cross(V(T[1]) - V(T[0]), V(T[2]) - V(T[0]))
        roof.poly(*(T if nrm[1] > 0 else T[::-1]))
    # The swell of the roof over the hall in the middle, a long skylight along its crown.
    rim = [(-6.5, -6.0), (4.0, -8.5), (13.5, 2.0), (14.5, 33.0), (5.0, 37.0), (-5.5, 33.0), (-7.5, 14.0)]
    crown = [(-3.0, 1.0), (3.5, -1.0), (9.5, 5.0), (10.0, 28.0), (5.0, 31.5), (-2.0, 28.0), (-3.6, 14.0)]
    for (a, b), (c, d) in zip(zip(rim, rim[1:] + rim[:1]), zip(crown, crown[1:] + crown[:1])):
        lid.poly((b[0], 15.2, b[1]), (a[0], 15.2, a[1]), (a[0], 17.6, a[1]), (b[0], 17.6, b[1]))
        lid.poly((b[0], 17.6, b[1]), (a[0], 17.6, a[1]), (c[0], 19.3, c[1]), (d[0], 19.3, d[1]))
    lid.poly(*[(x, 19.3, z) for x, z in crown[::-1]])
    glass.poly(*[(x * 0.62 + 1.2, 19.42, z * 0.8 + 2.8) for x, z in crown[::-1]])
    o = join([s.solid("sl-%d" % i) for i, s in enumerate((wall, glass, trim, roof, lid, rail))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 7, 0), 62, ((205, 4), (20, 5), (100, 12), (300, 6), (200, 40)), 900)
