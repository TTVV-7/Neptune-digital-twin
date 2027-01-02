"""The Hotel Europe for City Drive: Gastown's wedge of 1909 where Powell and Alexander Streets meet, six floors of ochre brick round a narrow
curved nose, grey columns between its bent windows, a deep tin cornice on brackets, and granite pillars under a dark shopfront with a balcony on it.
  python hoteleurope.py OUT hotel-europe [preview]    ( x east, z south of its middle, heading 90; y 0 the brick square at its nose )
Its outline is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge, sheet  # noqa: E402
from grand import bricks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

V = np.array
SE, SW, NW, NE = V((22.6, 8.2)), V((-21.2, 7.2)), V((-19.9, 1.4)), V((22.0, -9.0))
TIP, FOOT, SHOP, BAND, EAVES, TOP = -23.4, -1.6, 4.8, 18.5, 19.4, 21.4
SILLS = (5.35, 7.8, 10.7, 13.6, 16.5)
STEPS = 16


def plan():
    """Where the walls go: the two long sides and the round of the nose between, as ( spot, the way out )."""
    s, n = (SW - SE) / np.linalg.norm(SW - SE), (NE - NW) / np.linalg.norm(NE - NW)
    so, no = V((s[1], -s[0])), V((n[1], -n[0]))
    lo, hi = 1.5, 5.0
    for _ in range(40):                       # the round that touches both sides and comes to the tip
        r = (lo + hi) / 2
        m = V([so, no])
        c = np.linalg.solve(m, V([so @ SE - r, no @ NE - r]))
        if c[0] - r < TIP:
            lo = r
        else:
            hi = r
    a0, a1 = math.atan2(so[1], so[0]), math.atan2(no[1], no[0]) % math.tau
    return c, r, a0, a1, so, no


C, R, A0, A1, SO, NO = plan()
MIDDLE = (A0 + A1) / 2
RING = [(SE, SO)] + [(C + R * V((math.cos(a), math.sin(a))), V((math.cos(a), math.sin(a)))) for a in np.linspace(A0, A1, STEPS + 1)] + [(NE, NO)]


def sash():
    """Two pictures side by side: a tall sash window, and a wide one; grey frames, curtains half drawn."""
    H, W = 256, 512
    rnd = np.random.default_rng(43)
    c = np.zeros((H, W, 3))
    y, x = np.mgrid[0:H, 0:128]
    for i in range(4):
        g = rgb(0x8497a3) + (rgb(0x222a30) - rgb(0x8497a3)) * np.clip(y / 240, 0, 1)[..., None] ** 0.6
        g = g * (1 + 0.16 * noise((H, 128), 50, 30, rnd))[..., None]
        if i != 2:
            folds = 0.86 + 0.14 * np.cos(x / 128 * math.tau * 9)
            drawn = (np.abs(x - 64) > rnd.uniform(0, 34)) if i % 2 else y < rnd.uniform(90, 250)
            g = np.where(drawn[..., None], rgb(0xcfd0cc) * folds[..., None] * 0.85, g)
        g[(x < 9) | (x > 118) | (y < 9) | (np.abs(y - 118) < 5) | (y > 246)] = rgb(0x6d7377)
        g[(y < 14) | (x < 5)] *= 0.5
        c[:, 128 * i:128 * (i + 1)] = g
    return picture("he_sash", np.clip(c, 0, 1), 0.25)


def shops():
    """A bay of the shopfront: small panes above, tall glass below in black frames, a grey foot."""
    M = 256
    rnd = np.random.default_rng(12)
    y, x = np.mgrid[0:M, 0:M]
    g = rgb(0x5c6e78) + (rgb(0x1b2226) - rgb(0x5c6e78)) * np.clip(y / 200, 0, 1)[..., None]
    g = g * (1 + 0.25 * noise((M, M), 60, 40, rnd))[..., None]
    for k in range(7):
        u, v, w, h = rnd.integers(10, 220), rnd.integers(110, 180), rnd.integers(10, 30), rnd.integers(14, 40)
        g[v:v + h, u:u + w] = rgb(int(rnd.choice([0xb58a55, 0x8f5347, 0x6d8a78, 0xc9bb98]))) * 0.7
    g[(x < 8) | (x > 247) | (np.abs(x - 128) < 5) | (np.abs(y - 58) < 5) | (y < 8)] = rgb(0x1d1f22)
    g[(y < 56) & (x % 32 < 3)] = rgb(0x1d1f22)
    g[y > 212] = rgb(0x8e8d8a)
    g[(y > 210) & (y < 216)] = rgb(0x55534f)
    return picture("he_shops", np.clip(g, 0, 1), 0.3)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(9)
    brick = Skin(picture("he_brick", np.clip(bricks(512, 512, 8, rnd, 0xb98b4e, 0x94744a), 0, 1), 0.7), 4.2)
    red = Skin(picture("he_red", np.clip(bricks(256, 256, 8, rnd, 0x955f42, 0x7c5a44), 0, 1), 0.85), 2.4)
    pane, shop = Skin(sash(), 1.0), Skin(shops(), 1.0)
    top = Skin(picture("he_roof", np.clip(np.ones((64, 64, 3)) * rgb(0x77756f) * (1 + 0.1 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    stone, tin, black, rock, leaf = mat("he_stone", 0xb5b1a5, 0.85), mat("he_tin", 0x8b8f8f, 0.55), mat("he_black", 0x24262a, 0.6), mat("he_granite", 0x8d8a85, 0.8), mat("he_leaf", 0x5c7a3c, 0.9)
    bloom = mat("he_bloom", 0xc9503f, 0.8)

    at = lambda p, y, d=0.0: (p[0][0] + p[1][0] * d, y, p[0][1] + p[1][1] * d)  # noqa: E731
    nose = lambda deg, y, d=0.0: (C[0] + (R + d) * math.cos(MIDDLE + math.radians(deg)), y, C[1] + (R + d) * math.sin(MIDDLE + math.radians(deg)))  # noqa: E731

    def put(m, *q):
        m.poly(*q) if isinstance(m, Skin) else k.poly(m, *q)

    def run(m, profile, ring=RING, cap=True):
        """A moulding all along the walls: ( how far out, how high ) from its foot up and over."""
        for (d0, y0), (d1, y1) in zip(profile, profile[1:]):
            for p, q in zip(ring, ring[1:]):
                put(m, at(q, y0, d0), at(p, y0, d0), at(p, y1, d1), at(q, y1, d1))
        if cap:
            for p, turn in ((ring[0], 1), (ring[-1], -1)):
                q = [at(p, y, d) for d, y in profile]
                put(m, *(q if turn < 0 else q[::-1]))

    def bent(m, a0, a1, y0, y1, d, n=6, uv=None):
        """A stretch of the nose between two turns ( degrees from its middle ), d out of it."""
        for i in range(n):
            a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
            q = (nose(b, y0, d), nose(a, y0, d), nose(a, y1, d), nose(b, y1, d))
            if uv is None:
                put(m, *q)
                continue
            j, (u0, u1) = len(m.pts), uv
            ua, ub = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
            m.pts += list(q)
            m.at += [(ub, 0.004), (ua, 0.004), (ua, 0.996), (ub, 0.996)]
            m.faces.append((j, j + 1, j + 2, j + 3))

    sides = [edge(SE, RING[1][0]), edge(RING[-2][0], NE)]
    wide, HALF = 0.98, 66.0

    # The brick, a hole cut for each pair of windows on the long sides and for the three bent ones of the nose.
    for which, F in enumerate(sides):
        h, n = F.long / 2, 8
        bay = F.long / n
        cols = sorted((-h + bay * (i + 0.5) + q * (0.86 if i not in (0, n - 1) else 0.82)) for i in range(n) for q in (-1, 1))
        levels = [SHOP - 0.6] + [v for s in SILLS for v in (s, s + 1.9)] + [BAND]
        for lo, hi in zip(levels[0::2], levels[1::2]):
            brick.poly(F(h, lo), F(-h, lo), F(-h, hi), F(h, hi))
        for s in SILLS:
            cuts = [-h] + [v for c in cols for v in (c - wide / 2, c + wide / 2)] + [h]
            for a, b in zip(cuts[0::2], cuts[1::2]):
                brick.poly(F(b, s), F(a, s), F(a, s + 1.9), F(b, s + 1.9))
            for c in cols:
                u, v = c - wide / 2, c + wide / 2
                i = int(rnd.integers(4))
                sheet(pane, F, u, v, s, s + 1.9, -0.2, i / 4 + 0.003, (i + 1) / 4 - 0.003, 0.004, 0.996)
                brick.poly(F(u, s, 0), F(u, s, -0.2), F(u, s + 1.9, -0.2), F(u, s + 1.9, 0))
                brick.poly(F(v, s, -0.2), F(v, s, 0), F(v, s + 1.9, 0), F(v, s + 1.9, -0.2))
                brick.poly(F(u, s + 1.9, 0), F(u, s + 1.9, -0.2), F(v, s + 1.9, -0.2), F(v, s + 1.9, 0))
                for y0, y1, d in ((s - 0.14, s + 0.02, 0.1),):
                    a, b = u - 0.1, v + 0.1
                    k.poly(stone, F(b, y0, d), F(a, y0, d), F(a, y1, d), F(b, y1, d))
                    k.poly(stone, F(b, y1, d), F(a, y1, d), F(a, y1, -0.2), F(b, y1, -0.2))
                    k.poly(stone, F(a, y0, d), F(b, y0, d), F(b, y0, 0), F(a, y0, 0))
    for lo, hi in zip([SHOP - 0.6] + [s + 1.95 for s in SILLS], [s - 0.05 for s in SILLS] + [BAND]):
        bent(brick, -math.degrees(A1 - A0) / 2, math.degrees(A1 - A0) / 2, lo, hi, 0.0, 14)
    edgewise = math.degrees(A1 - A0) / 2
    for s in SILLS:
        lo, hi = s - 0.05, s + 1.95
        for q in (-1, 1):
            a, b = sorted((q * HALF, q * edgewise))
            bent(brick, a, b, lo, hi, 0.0, 2)
            j = [nose(q * HALF, lo), nose(q * HALF, lo, -0.35), nose(q * HALF, hi, -0.35), nose(q * HALF, hi)]
            brick.poly(*(j if q < 0 else j[::-1]))
        for a, b, u in ((-HALF, -25, 0), (-25, 25, 1), (25, HALF, 2 if s > 6 else 0)):
            bent(pane, a, b, lo, hi, -0.3, 4, (u / 4 + 0.003, (u + 1) / 4 - 0.003) if b - a < 45 else (0.253, 0.497))
        # The sill and the head of them, and two columns with scrolls.
        for y0, y1, d in ((s - 0.22, s + 0.02, 0.14), (s + 1.88, s + 2.0, 0.05)):
            bent(stone, -HALF - 5, HALF + 5, y0, y1, d, 10)
            for i in range(10):
                a, b = (-HALF - 5) + (2 * HALF + 10) * i / 10, (-HALF - 5) + (2 * HALF + 10) * (i + 1) / 10
                k.poly(stone, nose(b, y1, d), nose(a, y1, d), nose(a, y1, -0.32), nose(b, y1, -0.32))
                k.poly(stone, nose(a, y0, d), nose(b, y0, d), nose(b, y0, -0.32), nose(a, y0, -0.32))
        for a in (-25, 25):
            x, _, z = nose(a, 0, -0.14)
            k.turned(stone, [(0.19, s), (0.15, s + 0.12), (0.13, s + 1.6), (0.17, s + 1.66), (0.17, s + 1.9)], 9, (x, 0, z), angle=50)
            for q in (-4.2, 4.2):
                k.ball(stone, 0.1, nose(a + q, s + 1.76, 0.0), (1, 1, 1), 6, 4)

    # Redder brick at the top, and the cornice: brackets under it all the way along.
    run(red, [(0.0, BAND), (0.0, EAVES)], cap=False)
    run(stone, [(0.0, BAND - 0.06), (0.07, BAND - 0.06), (0.07, BAND + 0.1), (0.0, BAND + 0.1)])
    run(tin, [(0.0, EAVES - 0.25), (0.14, EAVES - 0.2), (0.14, EAVES + 0.05), (0.3, EAVES + 0.1), (0.3, EAVES + 0.55), (1.3, EAVES + 0.6), (1.3, EAVES + 0.85), (1.42, EAVES + 0.95), (1.5, EAVES + 1.15), (1.72, EAVES + 1.45), (1.76, EAVES + 1.85), (1.66, TOP), (-0.3, TOP), (-0.3, TOP - 0.5)])
    def bracket(f):
        w = 0.15
        side = [(0.28, EAVES + 0.12), (0.62, EAVES + 0.2), (1.1, EAVES + 0.42), (1.16, EAVES + 0.61), (0.28, EAVES + 0.61)]
        for e, turn in ((-w, 1), (w, -1)):
            q = [f(e, y, d) for d, y in side]
            k.poly(tin, *(q[::turn]))
        for (d0, y0), (d1, y1) in zip(side[:3], side[1:4]):
            k.poly(tin, f(w, y0, d0), f(-w, y0, d0), f(-w, y1, d1), f(w, y1, d1))
    for F in sides:
        n = round(F.long / 0.95)
        for i in range(n):
            s = -F.long / 2 + F.long * (i + 0.5) / n
            bracket(lambda e, y, d, s=s, F=F: F(s + e, y, d))
    for i in range(-4, 5):
        a = i * 2 * edgewise / 9.4
        bracket(lambda e, y, d, a=a: nose(a + math.degrees(e / (R + d)), y, d))

    # The roof, its low wall behind, the stair's house and a few chimneys.
    flat = [at(p, TOP - 0.5, -0.3) for p in RING]
    for i in range(1, len(flat) - 1):
        top.poly(flat[0], flat[i + 1], flat[i])
    B = edge(NE, SE)
    h = B.long / 2
    for m, d in ((brick, 0.0), (brick, -0.3)):
        q = (B(h, FOOT, d), B(-h, FOOT, d), B(-h, TOP, d), B(h, TOP, d))
        m.poly(*(q if d == 0 else q[::-1]))
    k.poly(stone, B(h, TOP, 0), B(-h, TOP, 0), B(-h, TOP, -0.3), B(h, TOP, -0.3))
    k.box(red, (9.0, 2.9, 5.6), (9.2, TOP - 0.5, 0.2))
    k.box(tin, (9.4, 0.15, 6.0), (9.2, TOP + 2.4, 0.2))
    for x, z in ((-8, 4), (17, 5), (16, -4)):
        k.box(red, (0.9, 1.6, 0.9), (x, TOP - 0.5, z))
        k.box(stone, (1.1, 0.14, 1.1), (x, TOP + 1.1, z))

    # The street: granite piers with shop windows between, a dark band and its own cornice over them.
    for F in sides:
        h, n = F.long / 2, 14
        w = F.long / n
        for i in range(n):
            s = -h + w * (i + 0.5)
            sheet(shop, F, s - w / 2, s + w / 2, FOOT + 1.2, 3.5, -0.12, 0.0, 1.0, 0.0, 1.0)
            k.poly(rock, F(s + w / 2, FOOT, 0.02), F(s - w / 2, FOOT, 0.02), F(s - w / 2, 0.1, 0.02), F(s + w / 2, 0.1, 0.02))
            k.poly(rock, F(s + w / 2, 0.1, 0.02), F(s - w / 2, 0.1, 0.02), F(s - w / 2, 0.1, -0.12), F(s + w / 2, 0.1, -0.12))
            for lo, hi, half, d in ((FOOT, 3.3, 0.24, 0.16), (3.3, 3.55, 0.3, 0.22), (FOOT, 0.35, 0.3, 0.22)):
                c = s - w / 2 if i else s - w / 2 + half
                k.add(rock, [F(c + a, y, b) for y in (lo, hi) for a, b in ((-half, -0.12), (half, -0.12), (half, d), (-half, d))], [(4, 5, 1, 0)[::-1], (5, 6, 2, 1)[::-1], (6, 7, 3, 2)[::-1], (7, 4, 0, 3)[::-1], (4, 5, 6, 7)[::-1]], 20)
    bent(black, -edgewise, edgewise, FOOT, 3.6, -0.75, 10)
    bent(rock, -edgewise, edgewise, FOOT, 0.12, 0.3, 10)
    for i in range(10):
        a, b = -edgewise + 2 * edgewise * i / 10, -edgewise + 2 * edgewise * (i + 1) / 10
        k.poly(rock, nose(b, 0.12, 0.3), nose(a, 0.12, 0.3), nose(a, 0.12, -0.75), nose(b, 0.12, -0.75))
    for a in (-78, -52, -27, 27, 52, 78):
        x, _, z = nose(a, 0, -0.12)
        k.turned(rock, [(0.0, 0.1), (0.42, 0.1), (0.42, 0.35), (0.34, 0.45), (0.3, 3.05), (0.42, 3.2), (0.42, 3.5)], 12, (x, 0, z), angle=50)
    for q in (-0.56, 0.56):                    # the double door under the nose
        o = V(nose(0, 1.55, -0.68))
        t = V((-math.sin(MIDDLE), 0, math.cos(MIDDLE)))
        e = V((math.cos(MIDDLE), 0, math.sin(MIDDLE)))
        c = [o + t * (q + a) + e * 0.05 + V((0, b, 0)) for a, b in ((0.5, -1.4), (-0.5, -1.4), (-0.5, 1.3), (0.5, 1.3))]
        k.poly(black, *[tuple(p) for p in c])
    run(black, [(-0.75, 3.5), (0.3, 3.5), (0.3, 4.15), (0.42, 4.2), (0.42, 4.3), (0.85, 4.55), (0.9, 4.8), (0.0, 4.85)])
    for F in sides:
        n = round(F.long / 0.7)
        for i in range(n):
            s = -F.long / 2 + F.long * (i + 0.5) / n
            k.add(black, [F(s + a, y, d) for a in (-0.09, 0.09) for y, d in ((4.16, 0.28), (4.16, 0.45), (4.5, 0.78), (4.5, 0.28))], [(0, 1, 2, 3)[::-1], (4, 5, 6, 7), (1, 5, 6, 2)[::-1]], 20)
    # The balcony on it, squared off round the nose: an iron rail, and pots of flowers.
    rail = [(-edgewise - 1, 1.1)] + [(a, 1.25) for a in (-62, -38, -13, 13, 38, 62)] + [(edgewise + 1, 1.1)]
    for (a, d), (b, e) in zip(rail, rail[1:]):
        k.poly(black, nose(b, 4.9, e), nose(a, 4.9, d), nose(a, 4.9, 0), nose(b, 4.9, 0))
        k.poly(black, nose(a, 4.55, d), nose(b, 4.55, e), nose(b, 4.3, 0.3), nose(a, 4.3, 0.3))
        k.poly(black, nose(b, 4.55, e), nose(a, 4.55, d), nose(a, 4.9, d), nose(b, 4.9, e))
        for y in (5.05, 5.85):
            k.pipe(black, [nose(a, y, d - 0.08), nose(b, y, e - 0.08)], 0.03, 4)
        n = 7
        for i in range(n):
            p = V(nose(a, 4.9, d - 0.08)) * (1 - i / n) + V(nose(b, 4.9, e - 0.08)) * (i / n)
            k.pipe(black, [tuple(p), tuple(p + V((0, 0.95, 0)))], 0.014 if i else 0.035, 3)
    for a in (-50, -26, 0, 26, 50):
        x, y, z = nose(a, 5.15, 0.95)
        k.ball(leaf, 0.28, (x, y + 0.1, z), (1.3, 0.9, 1.3), 7, 5)
        k.ball(bloom if a % 4 else stone, 0.16, (x, y + 0.32, z), (1.6, 0.7, 1.6), 6, 4)

    skins = [s.solid("he" + str(i)) for i, s in enumerate((brick, red, pane, shop, top)) if s.pts]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.5, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-8, 10, 0), 46, ((262, 2), (300, 12), (235, 25)), 900)
