"""The Richmond Olympic Oval (2008) by the Fraser River, for City Drive: a long hall under one arched roof that ripples from bay to
bay, each ripple running out over the river side as a canopy of wood on two leaning posts; glass between concrete feet.
  python oval.py OUT richmond-oval [preview]    ( x east, z south, metres; heading 90 in icon-places.js )
The outline and every canopy's place are OpenStreetMap's, heights measured from photos looked at only; pictures painted here."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look, noise, picture, rgb, solid, together  # noqa: E402

CU, CV, C = 0.982, -0.1887, (3.0, 18.0)
BAY, FIRST, N = 14.3, -91.2, 14
HALF = 51.7                                                                        # from the middle to each long wall
EAVE, CROWN = 11.0, 21.4
W0, W1 = FIRST - BAY / 2, FIRST + BAY * (N - 0.5)
DOORS = (8, 9, 10)                                                                 # the bays over the way in, on the south


def at(a, y, s):
    """a along the hall ( eastward ), s across it ( southward )."""
    return (C[0] + CU * a - CV * s, y, C[1] + CV * a + CU * s)


def arch(s):
    return EAVE + (CROWN - EAVE) * (1 - min(1.0, abs(s) / HALF) ** 2) + 0.075 * max(0.0, abs(s) - HALF)


def ripple(v, s):
    """v metres from its bay's middle: each bay a shallow barrel, flat in the gap between two."""
    t = min(1.0, abs(v) / 5.55)
    return (0.55 + 0.95 * min(1.0, abs(s) / HALF) ** 3) * (1 - t * t)


def bulge(s, east):
    k = 1 - (s / HALF) ** 2
    return W1 + 6.4 * k if east else W0 - 7.2 * k


def glazing(river):
    """One bay from the middle of a foot to the middle of the next: 14.3 m wide, 12.8 m high."""
    PX = 44
    W, H = int(BAY * PX), int(12.8 * PX)
    rnd = np.random.default_rng(2010 + river)
    X = np.abs((np.arange(W) + 0.5) / PX - BAY / 2)[None] * np.ones((H, 1))
    Xs = ((np.arange(W) + 0.5) / PX - BAY / 2)[None] * np.ones((H, 1))
    Y = 12.8 - ((np.arange(H) + 0.5) / PX)[:, None] * np.ones((1, W))
    up = np.clip((Y - 4) / 8, 0, 1)[..., None]
    c = rgb(0x22303a) * (1 - up) + rgb(0x51697a) * up
    c = c * (1 + 0.22 * noise((H, W), 70, 110, rnd) + 0.08 * noise((H, W), 14, 40, rnd))[..., None]
    if river:
        m = (Y < 2.3)
        c[m] = (rgb(0x23468f) * (1 + 0.15 * noise((H, W), 10, 60, rnd))[..., None])[m]
    else:
        m = (Y < 4.4) & (Y > 0.3)
        c[m] = (c * 0.8 + rgb(0x8a7a5c) * 0.14)[m]
    for i in range(6):                                                             # lamps inside
        x, y = rnd.uniform(-5, 5), rnd.uniform(6, 9)
        c[(np.abs(Xs - x) < 0.14) & (np.abs(Y - y) < 0.06)] = rgb(0xf4ead0)
    white, steel = rgb(0xc9ced1), rgb(0x9aa2a7)
    lean = 1 - 0.022 * (Y - 5)                                                       # the upper ones fan a little
    low, high = Y < 4.5, Y > 5.1
    c[low & (np.abs((Xs / 1.12) % 1 - 0.5) > 0.465)] = white
    c[low & (np.abs(Y - 2.35) < 0.045)] = white
    c[high & (np.abs((Xs / lean / 1.12) % 1 - 0.5) > 0.468)] = white
    c[(Y < 0.3)] = rgb(0x8d8d88)
    v = X > (6.75 - (Y - 5.1) * 0.29)                                                # the window in the fork over each foot
    f = v & high
    c[f & ((np.abs((Y / 1.2) % 1 - 0.5) > 0.46) | (np.abs(((BAY / 2 - X) / 0.95) % 1 - 0.5) > 0.465))] = white
    c[~low & ~high] = steel * 1.05
    return picture("ov_glazing_river" if river else "ov_glazing_road", np.clip(c, 0, 1), 0.22, 0.1)


def endwall():
    """The whole of an end, 104 m wide and 22 m high: glass at its foot, a white sill, one great pane of blue frosted glass, glass
    in bands to each side of it, grey louvres above under the pale rim of the arch."""
    W, H = 1280, 288
    rnd = np.random.default_rng(66)
    S = np.abs((np.arange(W) + 0.5) / W * 104 - 52)[None] * np.ones((H, 1))
    Y = 22 - ((np.arange(H) + 0.5) / H * 22)[:, None] * np.ones((1, W))
    top = EAVE + (CROWN - EAVE) * (1 - np.clip(S / HALF, 0, 1) ** 2)
    n = noise((H, W), 40, 60, rnd)
    c = np.ones((H, W, 3)) * rgb(0x74797b) * (1 + 0.03 * n)[..., None]
    c *= (1 - 0.24 * (Y % 0.42 < 0.14))[..., None]                                   # louvres
    c[S % 12 < 0.10] *= 0.7
    bands = (Y > 5.7) & (Y < 5.7 + 0.86 * (top - 5.7) - 2.2) & (S > 27)
    g = rgb(0x33434c) * (1 + 0.25 * n)[..., None]
    g[(Y % 0.95 < 0.10)] = rgb(0xb6c0c2)
    g[(S % 3.1 < 0.12)] = rgb(0x8d989b)
    c[bands] = g[bands]
    pane = (Y > 5.6) & (Y < 16.2 - 0.0012 * S ** 2) & (S < 28.5 + 0.42 * (Y - 5.6))
    t = np.clip((Y - 6) / 10, 0, 1)[..., None]
    b = (rgb(0x8a9490) * (1 - t) + rgb(0x74a8c4) * t) * (1 + 0.10 * n + 0.04 * noise((H, W), 60, 2, rnd))[..., None]
    b *= (1 - 0.10 * (S % 1.0 < 0.09))[..., None]
    b[np.abs(Y - 10.4) < 0.07] *= 0.8
    c[pane] = b[pane]
    low = Y < 4.5
    g = rgb(0x3a4040) * (1 + 0.3 * n)[..., None] + rgb(0x6b5a40) * (0.25 * np.clip(noise((H, W), 9, 30, rnd), 0, 1))[..., None]
    g[S % 1.6 < 0.10] = rgb(0xaab0b0)
    c[low] = g[low]
    c[(Y >= 4.5) & (Y < 5.6)] = rgb(0xc3c6c8)
    c[(Y > top - 1.5)] = rgb(0xb4b5b4)
    c[np.abs(Y - top + 1.5) < 0.09] = rgb(0x55595b)
    return picture("ov_endwall", np.clip(c, 0, 1), 0.4)


def membrane():
    """The roof: pale sheets with their seams, streaked by rain. 12 m."""
    N_ = 512
    rnd = np.random.default_rng(12)
    y, x = np.mgrid[0:N_, 0:N_]
    c = np.ones((N_, N_, 3)) * rgb(0xc4c8c8) * (1 + 0.05 * noise((N_, N_), 90, 20, rnd) + 0.03 * noise((N_, N_), 4, 4, rnd))[..., None]
    c *= (1 - 0.10 * (x % (N_ // 6) < 3))[..., None]
    return picture("ov_membrane", c, 0.7)


def slats():
    """The wood wave: thin boards on edge with dark between, gaps here and there. 3 m."""
    N_ = 512
    rnd = np.random.default_rng(31)
    y, x = np.mgrid[0:N_, 0:N_]
    n = 14
    row = x * n // N_
    c = np.ones((N_, N_, 3)) * rgb(0xc08048) * (1 + 0.13 * rnd.uniform(-1, 1, n)[row] + 0.10 * noise((N_, N_), 60, 3, rnd))[..., None]
    gap = (x * n % N_) > N_ * 0.70
    hole = (np.sin((y / N_ + rnd.uniform(0, 1, n)[row]) * math.tau * 2) > 0.72)
    c[gap] = rgb(0x3b2415)
    c[hole & ~gap] *= 0.55
    return picture("ov_woodwave", c, 0.75)


def panes():
    """Plain glass between thin bars, 11 m to the picture."""
    rnd = np.random.default_rng(67)
    y, x = np.mgrid[0:256, 0:256]
    c = np.ones((256, 256, 3)) * rgb(0x3a4d5a) * (1 + 0.2 * noise((256, 256), 30, 30, rnd))[..., None]
    c[(x % 32 < 2) | (y % 64 < 2)] = rgb(0xc3c9cc)
    return picture("ov_panes", c, 0.25, 0.1)


def concrete():
    N_ = 256
    rnd = np.random.default_rng(3)
    c = np.ones((N_, N_, 3)) * rgb(0x9b9a93) * (1 + 0.07 * noise((N_, N_), 40, 15, rnd) + 0.05 * noise((N_, N_), 2, 2, rnd))[..., None]
    y = np.mgrid[0:N_, 0:N_][0]
    c *= (1 - 0.12 * (y % 85 < 2))[..., None]
    return picture("ov_concrete", c, 0.9)


def build(name):
    k = Painted()
    roof, wood, foot = Skin(membrane(), 12.0), Skin(slats(), 3.0), Skin(concrete(), 4.0)
    ends = ([], [], [])
    steel, trim, pole = mat("ov_steel", 0xaeb5b6, 0.5, 0.2), mat("ov_trim", 0x9fb0ac, 0.6), mat("ov_glulam", 0xa65c36, 0.6)
    clear, dark = mat("ov_skylight", 0xd5dfdd, 0.25), mat("ov_dark", 0x4a453e, 0.9)
    walls = {}
    side = Skin(panes(), 11.0)

    def quad(skin, p, q, r, s):
        (skin.poly if isinstance(skin, Skin) else lambda *v: k.poly(skin, *v))(p, q, r, s)

    def bar(m, a, b, w, h):
        """A squared beam from a to b ( in the hall's frame ), w along the hall and h deep."""
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        side = np.cross(d, (0, 1, 0)) if abs(d[1]) < 0.98 else np.array((1.0, 0, 0))
        side = side / np.linalg.norm(side)
        up = np.cross(side, d)
        ring = [side * x * w / 2 + up * y * h / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        A, B = [at(*(a + r)) for r in ring], [at(*(b + r)) for r in ring]
        for i in range(4):
            j = (i + 1) % 4
            k.poly(m, A[i], A[j], B[j], B[i])
        k.poly(m, *A[::-1])
        k.poly(m, *B)

    # ---- the roof: bay by bay, a barrel each, and the end strips out over the bowed ends
    top = lambda a, v, s: at(a, arch(s) + ripple(v, s) + 0.45, s)  # noqa: E731
    cut = [-HALF - 0.2, -43, -31, -16, 0, 16, 31, 43, HALF + 0.2]
    for i in range(N):
        c = FIRST + BAY * i
        vs = [-BAY / 2, -5.55, -3.7, -1.85, 0, 1.85, 3.7, 5.55, BAY / 2]
        for v0, v1 in zip(vs, vs[1:]):
            for s0, s1 in zip(cut, cut[1:]):
                roof.poly(top(c + v0, v0, s1), top(c + v1, v1, s1), top(c + v1, v1, s0), top(c + v0, v0, s0))
    ring = {}
    for east in (True, False):
        e, w = (1, W1) if east else (-1, W0)
        for s0, s1 in zip(cut, cut[1:]):
            q = [top(w, 9, s) for s in (s0, s1)] + [top(bulge(max(-HALF, min(HALF, s)), east) + e * 1.6, 9, s) for s in (s1, s0)]
            roof.poly(*(q if not east else q[::-1]))
            a, b = q[3], q[2]
            low = [(p[0], p[1] - 1.1, p[2]) for p in (a, b)]
            quad(trim, *((low[1], low[0], a, b) if east else (low[0], low[1], b, a)))
            quad(wood, *([low[0], low[1]] + [at(bulge(max(-HALF, min(HALF, s)), east), arch(s) - 0.65, s) for s in (s1, s0)])[::1 if east else -1])
        # the curved glass below it, on a concrete foot
        m = 16
        ss = [-HALF + 2 * HALF * j / m for j in range(m + 1)]
        for s0, s1 in zip(ss, ss[1:]):
            a0, a1 = bulge(s0, east), bulge(s1, east)
            q = [(a0, 0.0, s0), (a1, 0.0, s1), (a1, arch(s1), s1), (a0, arch(s0), s0)]
            i = len(ends[0])
            ends[0].extend(at(x, y + (0.4 if y else -0.5), v) for x, y, v in q)
            ends[1].extend((0.5 + (v if not east else -v) / 104, y / 22) for x, y, v in q)
            ends[2].append((i + 1, i, i + 3, i + 2) if east else (i, i + 1, i + 2, i + 3))
            o = 0.35 if east else -0.35
            bar(trim, (a0 + o, arch(s0) - 0.5, s0), (a1 + o, arch(s1) - 0.5, s1), 0.9, 1.5)
            if abs(s0 + s1) < 58:
                bar(trim, (a0 + o * 2, 5.05, s0), (a1 + o * 2, 5.05, s1), 1.3, 1.0)
        for v in (-1, 1):                                                            # the two concrete legs at each corner
            for (s0, y0, w0), (s1, y1, w1) in (((HALF + 2.0, -0.6, 2.3), (HALF - 5.2, 12.6, 2.4)), ((HALF - 13.8, -0.6, 1.0), (HALF - 7.0, 12.4, 2.0))):
                x0, x1 = bulge(min(s0, HALF), east), bulge(s1, east)
                ring = lambda x, y, v0, w, east=east, v=v: [at(x + (0.75 if east else -0.75) * p, y, v * (v0 + w * r)) for p, r in ((1.6, -1), (1.6, 1), (-0.6, 1), (-0.6, -1))]  # noqa: E731
                A, B = ring(x0, y0, s0, w0), ring(x1, y1, s1, w1)
                for i in range(4):
                    j = (i + 1) % 4
                    q = [A[i], A[j], B[j], B[i]]
                    foot.poly(*(q if (v > 0) != east else q[::-1]))
                foot.poly(*(B if (v > 0) != east else B[::-1]))

    # ---- a canopy: its ripple carried out from the wall, wood beneath, a beam along each side on a leaning post
    def canopy(c, e, s0, s1, wide=5.55, tip=4.35, posts=True, foot_s=None):
        """e: -1 on the river side, 1 on the road's; from |s| s0 out to s1."""
        M, n = 10, 3
        ends = [s0 + (s1 - s0) * j / n for j in range(n + 1)]
        half = [wide + (tip - wide) * (j / n) for j in range(n + 1)]
        P = lambda j, u, drop: at(c + half[j] * u, arch(ends[j]) + 1.5 * (1 - u * u) + 0.45 - drop, e * ends[j])  # noqa: E731
        us = [2 * i / M - 1 for i in range(M + 1)]
        for j in range(n):
            for u0, u1 in zip(us, us[1:]):
                q = [P(j, u0, 0), P(j, u1, 0), P(j + 1, u1, 0), P(j + 1, u0, 0)]
                roof.poly(*(q if e > 0 else q[::-1])[::-1 if False else 1])
        teeth = 7                                                                    # the underside: ridges and valleys running out
        zs = [2 * i / (2 * teeth) - 1 for i in range(2 * teeth + 1)]
        for j in range(n):
            for i, (u0, u1) in enumerate(zip(zs, zs[1:])):
                d0, d1 = (0.55, 1.05) if i % 2 == 0 else (1.05, 0.55)
                q = [P(j, u0, d0), P(j, u1, d1), P(j + 1, u1, d1), P(j + 1, u0, d0)]
                wood.poly(*(q[::-1] if e > 0 else q))
        for i, (u0, u1) in enumerate(zip(zs, zs[1:])):                               # its front edge
            d0, d1 = (0.55, 1.05) if i % 2 == 0 else (1.05, 0.55)
            q = [P(n, u0, 0.5), P(n, u1, 0.5), P(n, u1, -0.04), P(n, u0, -0.04)]
            k.poly(trim, *(q if e > 0 else q[::-1]))
            q = [P(n, u0, d0), P(n, u1, d1), P(n, u1, 0.5), P(n, u0, 0.5)]
            wood.poly(*(q if e > 0 else q[::-1]))
        for u in (-1, 1):
            for j in range(n):
                q = [P(j, u, 0.62), P(j + 1, u, 0.62), P(j + 1, u, -0.04), P(j, u, -0.04)]
                k.poly(trim, *(q if (u > 0) == (e < 0) else q[::-1]))
            y0, y1 = arch(ends[0]) - 0.35, arch(ends[-1]) - 0.35
            x0, x1 = c + u * (wide - 1.0), c + u * (tip - 0.55)
            bar(steel, (x0, y0, e * s0), (x1, y1, e * (s1 - 0.5)), 0.30, 0.42)
            if posts:
                out = s0 + (s1 - s0) * 0.72
                hx = c + u * (wide + (tip - wide) * 0.72 - 0.75)
                a, b = np.array((hx, arch(out) - 0.75, e * out)), np.array((c + u * (BAY / 2 - 0.62), 2.0, e * ((foot_s or s0) + 2.25)))
                pts = [a + (b - a) * t for t in (0.03, 0.2, 0.5, 0.8, 0.96)]
                k.pipe(pole, [at(*p) for p in pts], [0.20, 0.29, 0.34, 0.29, 0.20], 8)
                k.pipe(steel, [at(*a), at(*pts[0])], [0.10, 0.19], 6)
                k.pipe(steel, [at(*pts[-1]), at(*b)], [0.19, 0.10], 6)

    def feet(a, e, s, big=1.0):
        """A concrete foot under a joint, its face raking back, and the steel fork that rises from it."""
        q = lambda w, y, d: [(a - w, y, e * (s + d)), (a + w, y, e * (s + d))]  # noqa: E731
        low, high = q(1.75 * big, -0.6, 2.9 * big) + q(1.75 * big, -0.6, -0.2)[::-1], q(1.05, 4.75, 0.75) + q(1.05, 4.75, -0.2)[::-1]
        L, H = [at(*p) for p in low], [at(*p) for p in high]
        for i in range(4):
            j = (i + 1) % 4
            v = [L[i], L[j], H[j], H[i]]
            foot.poly(*(v if e > 0 else v[::-1]))
        foot.poly(*(H if e > 0 else H[::-1]))
        for u in (-1, 1):
            bar(steel, (a + u * 0.45, 4.6, e * (s + 0.32)), (a + u * 2.05, arch(HALF) + 0.25, e * (s + 0.32)), 0.36, 0.40)

    def bay(c, e, s, key):
        """One bay of the long wall, wearing its picture."""
        pts, uv, faces = walls.setdefault(key, ([], [], []))
        us = [-BAY / 2, -5.55, -3.7, -1.85, 0, 1.85, 3.7, 5.55, BAY / 2]
        for v0, v1 in zip(us, us[1:]):
            q = [(v0, -0.4), (v1, -0.4), (v1, arch(HALF) + ripple(v1, HALF) + 0.2), (v0, arch(HALF) + ripple(v0, HALF) + 0.2)]
            i = len(pts)
            pts.extend(at(c + v, y, e * s) for v, y in q)
            uv.extend((0.5 + v / BAY, max(0.0, y) / 12.8) for v, y in q)
            faces.append((i, i + 1, i + 2, i + 3) if e > 0 else (i + 1, i, i + 3, i + 2))
        bar(steel, (c - BAY / 2 + 1.0, 4.8, e * (s + 0.12)), (c + BAY / 2 - 1.0, 4.8, e * (s + 0.12)), 0.35, 0.55)

    def skylight(a, e, s0, s1):
        y0, y1 = arch(s0) + 0.42, arch(s1) + 0.42
        w = 1.45
        q = [(a - w, y0, e * s0), (a + w, y0, e * s0), (a + w, y1, e * s1), (a - w, y1, e * s1)]
        k.poly(clear, *[at(*p) for p in (q if e < 0 else q[::-1])])
        k.poly(clear, *[at(p[0], p[1] - 0.06, p[2]) for p in (q if e > 0 else q[::-1])])
        for t in (0, 0.33, 0.67, 1):
            s, y = s0 + (s1 - s0) * t, y0 + (y1 - y0) * t
            bar(steel, (a - w, y, e * s), (a + w, y, e * s), 0.14, 0.14)
        for u in (-1, 0, 1):
            bar(steel, (a + u * w, y0, e * s0), (a + u * w, y1, e * s1), 0.14, 0.14)

    for i in range(N):
        c = FIRST + BAY * i
        bay(c, -1, HALF, "river")
        canopy(c, -1, HALF + 0.2, HALF + 7.9)
        if i in DOORS:
            canopy(c, 1, HALF + 0.2, HALF + 19.6, foot_s=HALF + 11.4)
        else:
            bay(c, 1, HALF, "road")
            canopy(c, 1, HALF + 0.2, HALF + 2.9, tip=5.2, posts=False)
    for i in range(N + 1):
        a = FIRST + BAY * (i - 0.5)
        feet(a, -1, HALF)
        if 0 < i < N:
            skylight(a, -1, HALF + 0.9, HALF + 4.9)
        if not (DOORS[0] < i <= DOORS[-1]):
            feet(a, 1, HALF, 0.8)
    # ---- the way in: a tall glass hall standing out under three long canopies
    x0, x1, s1 = FIRST + BAY * (DOORS[0] - 0.5) + 0.4, FIRST + BAY * (DOORS[-1] + 0.5) - 0.4, HALF + 11.4
    ledge = lambda s: arch(s) - 0.35  # noqa: E731
    for i in DOORS:
        c = FIRST + BAY * i
        bay(c, 1, s1 - 0.01, "road")
    for x, e in ((x0, -1), (x1, 1)):
        q = [at(x, 0, HALF), at(x, 0, s1), at(x, ledge(s1), s1), at(x, ledge(HALF), HALF)]
        side.poly(*(q if e < 0 else q[::-1]))
        for j in range(5):
            s = HALF + (s1 - HALF) * j / 4
            bar(steel, (x + e * 0.1, 0, s), (x + e * 0.1, ledge(s), s), 0.2, 0.2)
    for i in range(DOORS[0], DOORS[-1] + 2):
        a = FIRST + BAY * (i - 0.5)
        for u in ((-1, 1) if DOORS[0] < i <= DOORS[-1] else ((1,) if i == DOORS[0] else (-1,))):
            k.box(steel, (0.8, 2.2, 0.8), at(a + u * 0.62, -0.2, s1 + 2.25))
        if DOORS[0] < i <= DOORS[-1]:
            skylight(a, 1, HALF + 1.0, s1 + 3.5)
    mid = FIRST + BAY * DOORS[1]
    bar(steel, (mid - 4, 3.0, s1 + 1.2), (mid + 4, 3.0, s1 + 1.2), 2.6, 0.3)
    for u in (-2.4, -0.8, 0.8, 2.4):
        bar(steel, (mid + u, 0, s1 + 0.08), (mid + u, 2.8, s1 + 0.08), 0.12, 0.12)

    parts = [roof.solid("roof"), wood.solid("wood"), foot.solid("feet"), side.solid("panes"), solid("ends", ends[0], ends[2], endwall(), lambda _: np.array(ends[1]), 20)]
    for key, (pts, uv, faces) in walls.items():
        parts.append(solid("bays-" + key, pts, faces, glazing(key == "river"), lambda _, uv=uv: np.array(uv), 20))
    parts.append(k.node("ov-kit", 0.01, 1.0, 1, ground=False))
    return together(name, parts, 7.0, 0.45, 24)


if __name__ == "__main__":
    out, name = sys.argv[1:3]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (20, 6, 0), 90, [(140, 14)], 900)
        look("/tmp/sf/prev/" + name + "-b", (15, 7, -40), 26, [(222, 0)], 900)
        look("/tmp/sf/prev/" + name + "-c", (108, 9, 0), 50, [(70, 3)], 900)
