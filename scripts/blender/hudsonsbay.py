"""The old Hudson's Bay store for City Drive: the whole block at Georgia and Granville Streets, Vancouver, in cream terracotta (1913 to 1926):
four floors of wide windows between giant Corinthian columns, an attic of small ones, a cornice on blocks and a balustrade.
  python hudsonsbay.py OUT hudsons-bay-vancouver [preview]    ( x north-east up Granville, z south-east along Georgia; y 0 the corner of the two )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only. No name on it: the store has shut."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge, sheet  # noqa: E402
from grand import ashlar  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

V = np.array
W, N, IN, BACK, E, S = (-46.4, -47.2), (29.6, -47.2), (29.6, -0.7), (61.7, -0.7), (61.7, 31.3), (-46.4, 31.3)
FOOT, AWNING, MEZZ, BELT, COLUMNS, FRIEZE, ATTIC, CORNICE, TOP = -4.5, 4.3, 7.0, 8.5, 8.6, 23.7, 25.2, 28.5, 31.0
FLOORS = (9.3, 12.95, 16.6, 20.25)
CREAM, SHADE = 0xd8d1c0, 0xb5ad9b


def sash():
    """Four wide windows side by side, each a broad pane between two sashes: blinds, a lit ceiling, boxes."""
    H, M = 176, 1024
    rnd = np.random.default_rng(674)
    c = np.zeros((H, M, 3))
    y, x = np.mgrid[0:H, 0:256]
    for i in range(4):
        g = rgb(0x8d9ba3) + (rgb(0x2b3338) - rgb(0x8d9ba3)) * np.clip(y / 170, 0, 1)[..., None] ** 0.5
        g = g * (1 + 0.2 * noise((H, 256), 60, 40, rnd))[..., None]
        if i in (0, 2):
            drop = rnd.integers(40, 110)
            g = np.where((y < drop)[..., None], rgb(0xc5c6c0) * (0.8 + 0.1 * (y % 8 < 5))[..., None], g)
        if i == 1:
            g[:60] += rgb(0x6b5a40) * 0.35
        frame = (x < 7) | (x > 248) | (np.abs(x - 70) < 6) | (np.abs(x - 186) < 6) | (y < 7) | (y > 168) | (np.abs(y - 46) < 4)
        sides = ((x < 70) | (x > 186)) & (np.abs(y - 110) < 3)
        g[frame | sides] = rgb(0xd2cbba)
        g[(y > 6) & (y < 13)] *= 0.6
        c[:, 256 * i:256 * (i + 1)] = g
    return picture("hb_sash", np.clip(c, 0, 1), 0.25)


def shops():
    """Two bays at the street: display windows in black, and doors."""
    H, M = 200, 512
    rnd = np.random.default_rng(13)
    c = np.zeros((H, M, 3))
    y, x = np.mgrid[0:H, 0:256]
    for i in range(2):
        g = rgb(0x8a8478) + (rgb(0x39373a) - rgb(0x8a8478)) * np.clip(y / 190, 0, 1)[..., None]
        for _ in range(5):
            u, v, w = rnd.integers(20, 220), rnd.integers(80, 110), rnd.integers(8, 22)
            g[v:178, u:u + w] = rgb(int(rnd.choice([0xa35b46, 0x3f5d73, 0xc8b48a, 0x77806a, 0x282a30])))
        sky = rgb(0x9db0bb) * (0.8 + 0.3 * noise((H, 256), 60, 60, rnd))[..., None]
        g += (sky - g) * 0.22
        bars = (x < 8) | (x > 247) | (y < 8) | (np.abs(y - 52) < 4)
        bars |= (np.abs(x - 128) < 4) if i == 0 else ((np.abs(x - 64) < 4) | (np.abs(x - 128) < 5) | (np.abs(x - 192) < 4))
        g[bars] = rgb(0x1c1d20)
        if i == 0:
            g[y > 180] = rgb(0x6c6a68)
        c[:, 256 * i:256 * (i + 1)] = g
    return picture("hb_shops", np.clip(c, 0, 1), 0.3)


def ornament():
    """Terracotta in relief, top to bottom: a band of fluted panels, a column's flutes ( plain, then netted ), a panel with a cartouche."""
    M = 256
    rnd = np.random.default_rng(6)
    y, x = np.mgrid[0:M, 0:M]
    c = np.ones((M, M, 3)) * rgb(CREAM) * (1 + 0.05 * noise((M, M), 40, 40, rnd))[..., None]
    a = y < 64                                   # the spandrel: three framed panels of short flutes
    u = x % 86
    c[a & ((y < 4) | (y > 59))] *= 0.82
    edgeof = a & (y > 12) & (y < 52) & (u > 6) & (u < 80)
    c[edgeof & ((y < 16) | (y > 48) | (u < 10) | (u > 76))] *= 0.72
    c[edgeof & (y > 22) & (y < 42) & (u > 16) & (u < 70) & (u % 6 < 3)] *= 0.7
    b = (y >= 64) & (y < 160)                    # flutes
    c[b] *= (0.8 + 0.2 * np.cos(x / 16 * math.tau))[b][..., None]
    d = (y >= 160) & (y < 224)                   # a net of beads over them
    c[d] *= (0.82 + 0.16 * np.cos(x / 16 * math.tau) * np.cos(y / 16 * math.tau))[d][..., None]
    e = y >= 224                                 # leaves of a capital
    c[e] *= (0.72 + 0.28 * np.abs(np.sin(x / 32 * math.tau + (y > 240) * 1.57)) * (1 - ((y - 224) % 16) / 26))[e][..., None]
    return picture("hb_ornament", np.clip(c, 0, 1), 0.6)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(1913)
    blocks = ashlar(256, 256, 32, rnd, CREAM)
    clay = Skin(picture("hb_clay", np.clip(rgb(CREAM) + (blocks - rgb(CREAM)) * 0.35, 0, 1), 0.6), 3.6)    # ( glazed clay: smooth, its joints fine )
    glass, shop, rich = Skin(sash(), 1.0), Skin(shops(), 1.0), Skin(ornament(), 1.0)
    plain = Skin(picture("hb_side", np.clip(ashlar(128, 128, 16, rnd, 0xbdb5a5), 0, 1), 0.9), 7.0)
    roof = Skin(picture("hb_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x8d8b85) * (1 + 0.12 * noise((64, 64), 8, 8, rnd))[..., None], 0, 1), 0.95), 12.0)
    cream, dim, black, granite, steel = mat("hb_cream", CREAM, 0.7), mat("hb_trim", 0xcbc3b1, 0.75), mat("hb_black", 0x242529, 0.6), mat("hb_granite", 0x75726f, 0.8), mat("hb_steel", 0x9b9d9c, 0.6)
    louvre = mat("hb_louvre", 0x5b5850, 0.8)

    def own(m, q, uv):
        i = len(m.pts)
        m.pts += [tuple(p) for p in q]
        m.at += list(uv)
        m.faces.append((i, i + 1, i + 2, i + 3))

    def bar(m, F, a, b, y0, y1, d0, d1, ends=True):
        """A length of moulding: front, top and underside, its ends where they're seen. Past a corner it is cut on the slant, to meet the next front's."""
        put = m.poly if isinstance(m, Skin) else lambda *q: k.poly(m, *q)
        h, (sq0, sq1) = F.long / 2, F.square
        cut0, cut1 = a < -h - 1e-4 and not sq0, b > h + 1e-4 and not sq1
        ai, bi = -h - d0 if cut0 else a, h + d0 if cut1 else b
        put(F(b, y0, d1), F(a, y0, d1), F(a, y1, d1), F(b, y1, d1))
        put(F(b, y1, d1), F(a, y1, d1), F(ai, y1, d0), F(bi, y1, d0))
        put(F(a, y0, d1), F(b, y0, d1), F(bi, y0, d0), F(ai, y0, d0))
        if ends and not cut0:
            put(F(a, y0, d1), F(a, y0, d0), F(a, y1, d0), F(a, y1, d1))
        if ends and not cut1:
            put(F(b, y0, d0), F(b, y0, d1), F(b, y1, d1), F(b, y1, d0))

    def column(F, s):
        """Half out of the wall: a base, a netted foot, flutes, a leafy capital."""
        n, mid = 7, -0.05
        ring = lambda r, y: [F(s + r * math.cos(math.pi * i / n), y, mid + r * math.sin(math.pi * i / n)) for i in range(n + 1)]  # noqa: E731
        bar(cream, F, s - 0.72, s + 0.72, COLUMNS - 0.1, COLUMNS + 0.7, -0.3, 0.72)
        V0 = lambda p: 1 - p / 256  # noqa: E731
        for (r0, y0, p0), (r1, y1, p1) in zip(
                [(0.66, 9.3, 240), (0.6, 9.55, 222), (0.56, 12.6, 158), (0.5, 22.2, 66), (0.5, 22.3, 255), (0.72, 23.3, 226)],
                [(0.6, 9.55, 232), (0.56, 12.6, 162), (0.5, 22.2, 66), (0.5, 22.3, 64), (0.72, 23.3, 226), (0.76, 23.45, 226)]):
            A, B = ring(r0, y0), ring(r1, y1)
            for i in range(n):
                u0, u1 = i / n * 0.6875, (i + 1) / n * 0.6875
                own(rich, (A[i], A[i + 1], B[i + 1], B[i]), ((u0, V0(p0)), (u1, V0(p0)), (u1, V0(p1)), (u0, V0(p1))))
        bar(cream, F, s - 0.8, s + 0.8, 23.45, FRIEZE + 0.02, -0.3, 0.78)

    def front(a, b, n, doors, louvres, canopies):
        F = edge(V(a), V(b))
        F.square = (a in (N, E), b in (N, E))
        h = F.long / 2
        j = F.long / n
        half = 0.72                               # ( of a pier, behind its column )
        # The street: piers on granite, display windows, tiles over the awning.
        for i in range(n):
            s0, s1 = -h + j * i, -h + j * (i + 1)
            l, r = s0 + half, s1 - half
            own(shop, (F(r, -0.0, -0.45), F(l, -0.0, -0.45), F(l, AWNING, -0.45), F(r, AWNING, -0.45)), [(u / 2 + (0.5 if i in doors else 0), v) for u, v in ((1, 0), (0, 0), (0, 1), (1, 1))])
            k.poly(granite, F(r, FOOT, -0.3), F(l, FOOT, -0.3), F(l, 0.0, -0.3), F(r, 0.0, -0.3))
            k.poly(granite, F(r, 0.0, -0.3), F(l, 0.0, -0.3), F(l, 0.0, -0.45), F(r, 0.0, -0.45))
            for e, turn in ((l, 1), (r, -1)):
                clay.poly(*[F(e, 0.0, 0), F(e, 0.0, -0.45), F(e, MEZZ, -0.45), F(e, MEZZ, 0)][::turn])
            clay.poly(F(r, AWNING, -0.22), F(l, AWNING, -0.22), F(l, MEZZ, -0.22), F(r, MEZZ, -0.22))
            bar(dim, F, l, r, AWNING - 0.1, AWNING + 0.25, -0.45, 0.02, False)
            if i in louvres:
                for q in range(6):
                    bar(louvre, F, l + 0.5, r - 0.5, 5.1 + q * 0.27, 5.25 + q * 0.27, -0.22, -0.12, False)
                k.poly(black, F(r - 0.5, 5.0, -0.2), F(l + 0.5, 5.0, -0.2), F(l + 0.5, 6.75, -0.2), F(r - 0.5, 6.75, -0.2))
        for i in range(n + 1):
            s = -h + j * i
            l, r = max(-h, s - half), min(h, s + half)
            clay.poly(F(r, 1.3, 0), F(l, 1.3, 0), F(l, MEZZ, 0), F(r, MEZZ, 0))
            bar(granite, F, l - 0.05 if i else l - 0.07, r + 0.05 if i < n else r + 0.07, FOOT, 1.3, -0.3, 0.07)
            m = (l + r) / 2
            own(rich, (F(m + 0.45, 5.0, 0.03), F(m - 0.45, 5.0, 0.03), F(m - 0.45, 6.6, 0.03), F(m + 0.45, 6.6, 0.03)), ((0.3, 0.77), (0.04, 0.77), (0.04, 0.985), (0.3, 0.985)))
        # The belt over it.
        for y0, y1, d in ((MEZZ, MEZZ + 0.35, 0.1), (MEZZ + 0.35, BELT - 0.35, 0.16), (BELT - 0.35, BELT, 0.5)):
            bar(cream if d != 0.16 else clay, F, -h - d, h + d, y0, y1, -0.4, d)
        k.poly(dim, F(h, BELT, 0.5), F(-h, BELT, 0.5), F(-h, BELT + 0.12, -0.35), F(h, BELT + 0.12, -0.35))
        # Four floors of windows and what's between them.
        for i in range(n):
            s0, s1 = -h + j * i, -h + j * (i + 1)
            l, r = s0 + half, s1 - half
            if i == 0:
                l = s0 + 1.25
            if i == n - 1:
                r = s1 - 1.25
            for q, y in enumerate(FLOORS):
                hi = y + 2.55
                low = BELT if q == 0 else FLOORS[q - 1] + 2.55
                own(rich, (F(r, low, -0.12), F(l, low, -0.12), F(l, y - 0.1, -0.12), F(r, y - 0.1, -0.12)), ((1, 0.752), (0, 0.752), (0, 1), (1, 1)))
                bar(cream, F, l, r, y - 0.16, y, -0.5, 0.04, False)
                if i in louvres and q < 4:
                    k.poly(black, F(r, y, -0.4), F(l, y, -0.4), F(l, hi, -0.4), F(r, hi, -0.4))
                    for v in range(8):
                        bar(louvre, F, l, r, y + 0.1 + v * 0.31, y + 0.25 + v * 0.31, -0.4, -0.28, False)
                    for e in ((2 * l + r) / 3, (l + 2 * r) / 3):
                        bar(cream, F, e - 0.16, e + 0.16, y, hi, -0.4, -0.2)
                else:
                    t = int(rnd.integers(4))
                    sheet(glass, F, l, r, y, hi, -0.48, t / 4 + 0.002, (t + 1) / 4 - 0.002, 0.004, 0.996)
                for e, turn in ((l, 1), (r, -1)):
                    k.poly(dim, *[F(e, y, 0), F(e, y, -0.48), F(e, hi, -0.48), F(e, hi, 0)][::turn])
                k.poly(dim, F(l, hi, -0.12), F(r, hi, -0.12), F(r, hi, -0.48), F(l, hi, -0.48))
            k.poly(cream, F(r, FLOORS[3] + 2.55, -0.1), F(l, FLOORS[3] + 2.55, -0.1), F(l, FRIEZE, -0.1), F(r, FRIEZE, -0.1))
        for i in range(n + 1):
            s = -h + j * i
            corner = i in (0, n)
            l, r = (s, s + 1.25) if i == 0 else (s - 1.25, s) if i == n else (s - half, s + half)
            clay.poly(F(r, BELT, 0), F(l, BELT, 0), F(l, FRIEZE, 0), F(r, FRIEZE, 0))
            if corner:                            # ( a broad square pier at each corner, with a base and a head )
                for y0, y1, d in ((COLUMNS, 9.3, 0.32), (9.3, 22.2, 0.2), (22.2, 23.3, 0.26), (23.3, FRIEZE, 0.42)):
                    e0, e1 = (s - d, s + 1.25 + d * 0.3) if i == 0 else (s - 1.25 - d * 0.3, s + d)
                    bar(clay if d == 0.2 else cream, F, e0, e1, y0, y1, -0.1, d)
            else:
                column(F, s)
        # The entablature, the attic and its small windows, the cornice on its blocks.
        for y0, y1, d in ((FRIEZE, FRIEZE + 0.45, 0.5), (FRIEZE + 0.45, ATTIC - 0.45, 0.42), (ATTIC - 0.45, ATTIC - 0.2, 0.7), (ATTIC - 0.2, ATTIC, 0.95)):
            bar(cream, F, -h - d, h + d, y0, y1, -0.3, d)
        for i in range(n):
            s0, s1 = -h + j * i, -h + j * (i + 1)
            l, r = s0 + 0.95, s1 - 0.95
            t = int(rnd.integers(4))
            sheet(glass, F, l, r, ATTIC + 0.5, ATTIC + 2.6, -0.2, t / 4 + 0.002, (t + 1) / 4 - 0.002, 0.004, 0.996)
            for e in ((2 * l + r) / 3, (l + 2 * r) / 3):
                bar(cream, F, e - 0.24, e + 0.24, ATTIC + 0.5, ATTIC + 2.6, -0.2, 0.0)
            bar(cream, F, l, r, ATTIC, ATTIC + 0.5, -0.2, 0.05, False)
            bar(cream, F, l, r, ATTIC + 2.6, CORNICE, -0.2, 0.02, False)
        for i in range(n + 1):
            s = -h + j * i
            l, r = max(-h, s - 0.95), min(h, s + 0.95)
            clay.poly(F(r, ATTIC, 0), F(l, ATTIC, 0), F(l, CORNICE, 0), F(r, CORNICE, 0))
            m = s + (0.55 if i == 0 else -0.55 if i == n else 0)
            bar(dim, F, m - 0.42, m + 0.42, ATTIC + 0.45, ATTIC + 2.7, -0.05, 0.1)
            bar(cream, F, m - 0.24, m + 0.24, ATTIC + 0.75, ATTIC + 2.4, 0.1, 0.17)
        bar(cream, F, -h - 0.15, h + 0.15, CORNICE, CORNICE + 0.3, -0.3, 0.15)
        for i in range(round(F.long / 0.8)):
            s = -h + 0.4 + i * (F.long - 0.8) / (round(F.long / 0.8) - 1)
            bar(dim, F, s - 0.17, s + 0.17, CORNICE + 0.3, CORNICE + 0.62, 0.0, 0.85)
        bar(cream, F, -h - 0.12, h + 0.12, CORNICE + 0.3, CORNICE + 0.62, -0.3, 0.12)
        for y0, y1, d in ((CORNICE + 0.62, CORNICE + 0.85, 1.05), (CORNICE + 0.85, CORNICE + 1.2, 1.3)):
            bar(cream, F, -h - d, h + d, y0, y1, -0.5, d)
        # The balustrade: posts over the columns, a rail, balusters.
        bar(cream, F, -h - 0.3, h + 0.3, CORNICE + 1.2, CORNICE + 1.45, -0.2, 0.3)
        bar(cream, F, -h - 0.25, h + 0.25, TOP - 0.22, TOP, -0.1, 0.25)
        for i in range(n + 1):
            s = -h + j * i
            c = s + (0.4 if i == 0 else -0.4 if i == n else 0)
            k.box(cream, (0.95, TOP + 0.15 - CORNICE - 1.2, 0.6), (c, CORNICE + 1.2, 0.05), F)
            if i < n:
                for q in range(9):
                    m = s + j * (q + 1) / 10
                    k.box(cream, (0.17, TOP - 0.22 - CORNICE - 1.45, 0.17), (m, CORNICE + 1.45, 0.08), F, 0.75)
        # Awnings: flat plates hung on rods.
        for a_, b_, deep, fancy in canopies:
            l, r = -h + j * a_ + 0.2, -h + j * b_ - 0.2
            k.box(steel if not fancy else black, (r - l, 0.35 if not fancy else 0.75, deep), ((l + r) / 2, AWNING - 0.15, deep / 2), F)
            for i in range(math.ceil(a_), math.floor(b_) + 1):
                s = min(max(-h + j * i, l + 0.2), r - 0.2)
                k.pipe(black, [F(s, AWNING + 0.1, deep - 0.25), F(s, MEZZ + 0.1, 0.1)], 0.035, 4)
            if fancy:
                for i in range(round((r - l) / 0.55)):
                    s = l + 0.28 + i * 0.55
                    k.poly(black, F(s + 0.26, AWNING + 0.6, deep), F(s - 0.26, AWNING + 0.6, deep), F(s, AWNING + 1.1, deep))
                    k.poly(black, F(s - 0.26, AWNING + 0.6, deep), F(s + 0.26, AWNING + 0.6, deep), F(s, AWNING + 1.1, deep - 0.02))

    # edge(a, b) has its outside on the left going from a to b.
    test = edge(V(S), V(W))(0, 0, 1)
    flip = test[0] > S[0]
    go = lambda a, b: (b, a) if flip else (a, b)  # noqa: E731
    front(*go(S, W), 12, (3, 8), (2, 10), ((0.0, 3.0, 2.6, False), (3.0, 5.0, 3.6, True), (5.0, 7.0, 2.6, False), (7.6, 9.4, 3.6, True), (9.4, 12.0, 2.6, False)))
    front(*go(W, N), 12, (4, 7), (), ((0.0, 3.2, 2.6, False), (3.4, 5.6, 3.6, True), (6.6, 9.6, 2.6, False)))
    front(*go(E, S), 17, (5, 11), (1, 7), ((4.5, 6.5, 3.2, True), (8.0, 13.0, 2.4, False)))
    for a, b in ((N, IN), (IN, BACK), (BACK, E)):
        F = edge(*map(V, go(a, b)))
        F.square = (True, True)
        h = F.long / 2
        plain.poly(F(h, FOOT), F(-h, FOOT), F(-h, CORNICE + 1.2), F(h, CORNICE + 1.2))
        bar(dim, F, -h, h, CORNICE + 1.2, CORNICE + 1.5, -0.3, 0.05)
        for i in range(int(F.long // 7)):
            for y in FLOORS:
                c, t = -h + 5 + i * 7, int(rnd.integers(4))
                if rnd.random() < 0.6:
                    sheet(glass, F, c - 1.6, c + 1.6, y, y + 2.2, 0.03, t / 4 + 0.002, (t + 1) / 4 - 0.002, 0.004, 0.996)
    y = CORNICE + 1.2
    for ring in ((W, N, IN, (-46.4, -0.7)), ((-46.4, -0.7), BACK, E, S)):
        up = [(x, y, z) for x, z in ring]
        a, b, c = (V(p) for p in up[:3])
        roof.poly(*(up if np.cross(b - a, c - a)[1] > 0 else up[::-1]))
    # What's on the roof: lift houses, plant, the long skylit hump down the middle.
    for x, z, w, l, t in ((4, -14, 38, 11, 4.6), (28, 14, 26, 9, 5.0), (-10, 12, 12, 8, 4.4), (-28, -30, 7, 7, 3.4), (46, 20, 10, 7, 3.2), (-30, 8, 9, 5, 2.2)):
        k.box(mat("hb_plant", 0xb0aca2, 0.85), (w, t, l), (x, y, z))
        k.box(steel, (w + 0.4, 0.2, l + 0.4), (x, y + t, z))
    for x, z in ((-36, -16), (-20, -36), (12, 24), (20, -36), (-4, 24), (52, 8)):
        k.box(steel, (3.2, 1.5, 2.2), (x, y, z))

    skins = [s.solid("hb" + str(i)) for i, s in enumerate((clay, glass, shop, rich, plain, roof)) if s.pts]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.5, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], *(((-46, 14, -30), 34, ((222, 2), (300, 4)), 900) if len(sys.argv) > 4 else ((0, 12, 0), 105, ((222, 4), (262, 12), (30, 40)), 900)))
