"""Cathedral Place for City Drive: the limestone tower of 1991 on Georgia Street, stepping back in green glass corners to a copper pyramid
with an open lattice at its foot and its top, an answer to the hotel's roof across the road.
  python cathedralplace.py OUT cathedral-place [preview]    ( x north-east, z south-east to Hornby Street; y 0 the street )
Its plan and steps are off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, rect, sheet  # noqa: E402
from grand import ashlar, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT, FLOOR = -5.0, 3.78


def panes():
    """Eight windows, each a wide light and a narrow one, in green glass with sky and rooms in it; under them a sheet of plain glass wall."""
    H, W = 512, 1024
    rnd = np.random.default_rng(21)
    c = np.zeros((H, W, 3))
    for i in range(8):
        a = c[0:200, 128 * i:128 * (i + 1)]
        y, x = np.mgrid[0:200, 0:128]
        t = np.clip(y / 200 + rnd.uniform(-0.2, 0.2), 0, 1)[..., None]
        g = rgb((0x55908b, 0x437c7a, 0x2f6264, 0x629a92)[i % 4]) * (1 - t) + rgb(0x1d4346) * t
        g = g * (1 + 0.25 * noise((200, 128), 50, 14, rnd))[..., None]
        if i in (2, 5):
            g = np.where((y < 90)[..., None], g * 0.5 + rgb(0xb8cbbd) * 0.45, g)
        a[:] = g
        a[(x < 5) | (x > 122) | (np.abs(x - 42) < 3) | (y < 6) | (y > 193) | (np.abs(y - 160) < 2)] = rgb(0x2b5a5c)
        a[(y < 14) | (x < 9)] *= 0.55
    y, x = np.mgrid[0:300, 0:W]
    t = (y / 300)[..., None]
    cell = rnd.uniform(-1, 1, (3, 16))[(y // 100), (x // 64)]
    g = (rgb(0x4a8580) * (1 - 0.4 * t) + rgb(0x1b4448) * 0.4 * t) * (1 + 0.42 * cell + 0.16 * noise((300, W), 60, 30, rnd))[..., None]
    g[(x % 64 < 6) | (np.abs(y % 100 - 40) < 3)] = rgb(0x1d4649)
    g[y % 100 < 20] = rgb(0x24494c)
    g[(y % 100 >= 8) & (y % 100 < 12)] = rgb(0x7fa8a3)
    c[200:212] = rgb(0x2b5a5c)
    c[212:512] = g
    return picture("cpl_panes", np.clip(c, 0, 1), 0.2)


def build(name):
    k = Painted()
    rnd = np.random.default_rng(23)
    stone = Skin(picture("cpl_ash", np.clip(ashlar(512, 512, 51, rnd, 0xece6db), 0, 1), 0.84), 6.0)
    trim = Skin(picture("cpl_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xeee8dd) * (1 + 0.06 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.8), 4.0)
    green = Skin(copper("cpl_copper", 0xa6d3c6, 0x90c3b4, 9), 4.6)
    pane = Skin(panes(), 1.0)
    top = Skin(picture("cpl_top", np.clip(np.ones((64, 64, 3)) * rgb(0xaaa59c) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    steel, frame = mat("cpl_steel", 0xc9d8d4, 0.5), mat("cpl_frame", 0x3d7376, 0.4)
    clear, dark = mat("cpl_clear", 0x7fa9a8, 0.25), mat("cpl_dark", 0x33393a, 0.7)
    sign = mat("cpl_sign", 0x1f7d66, 0.6)

    def window(F, s, y, d=0.0, w=2.75, h=2.3):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 8 + 0.003, (i + 1) / 8 - 0.003, 1 - 0.386, 0.996)

    def glazed(F, s0, s1, y0, y1, d=0.02):
        """Glass wall: whole floors of it."""
        n = max(1, round((s1 - s0) / 1.3))
        u = int(rnd.integers(0, 17 - n)) / 16
        y = y0
        while y < y1 - 0.1:
            z = min(y1, y + FLOOR * 3)
            sheet(pane, F, s0, s1, y, z, d, u, u + n / 16, 0.584 * (1 - (z - y) / (FLOOR * 3)), 0.584)
            y = z

    def plume(F, s, y, d, tall_=2.3):
        """The carved finial on the head of a pier."""
        p = F(s, 0, d)
        k.turned(mat_trim, [(0.42, y - 1.6), (0.5, y - 0.2), (0.34, y), (0.5, y + tall_ * 0.35), (0.3, y + tall_ * 0.6), (0.34, y + tall_ * 0.75), (0, y + tall_)], 6, (p[0], 0, p[2]))

    def lace(F, s0, s1, y, d=0.12):
        """A strip of open scrollwork over a window's head."""
        n = max(2, round((s1 - s0) / 0.62))
        bar(trim, F, s0, s1, y - 0.1, y + 0.12, d - 0.3, d + 0.06)
        for i in range(n):
            s = s0 + (s1 - s0) * (i + 0.5) / n
            c = F(s, y + 0.5, d - 0.1)
            a, b = F(s - 0.2, y + 0.1, d - 0.1), F(s + 0.24, y + 0.75, d - 0.1)
            k.pipe(mat_trim, [a, (c[0], c[1] + 0.35, c[2]), b, c], 0.085, 4)

    mat_trim = mat("cpl_carved", 0xe9e2d6, 0.8)

    def stepped(x0, x1, z0, z1, cuts):
        """A plan with its corners cut in steps: cuts = [ ( in from the end, in from the side ), .. ] going round a corner."""
        def corner(x, z, sx, sz, swap):
            pts = [(x + sx * a, z + sz * b) for a, b in cuts]
            return pts[::-1] if swap else pts
        return corner(x0, z0, 1, 1, False) + corner(x1, z0, -1, 1, True) + corner(x1, z1, -1, -1, False) + corner(x0, z1, 1, -1, True)

    # Each step of the tower: its box, how its corners are cut ( from the end wall round to the long one ), its foot and head.
    a, b = 2.9, 2.9
    tiers = [
        ((-23.2, 27.4, -20.0, 13.6), 1, FOOT, 57.6),
        ((-23.1, 27.3, -19.9, 13.5), 2, 57.0, 70.4),
        ((-19.6, 23.8, -19.8, 13.4), 2, 70.0, 88.2),
        ((-14.6, 18.6, -17.4, 10.8), 1, 88.0, 92.6),
    ]
    for t, ((x0, x1, z0, z1), cut, y0, y1) in enumerate(tiers):
        steps = []
        for i in range(cut):
            steps += [(a * i, b * (cut - i)), (a * (i + 1), b * (cut - i))]
        steps.append((a * cut, 0.0))
        ring = stepped(x0, x1, z0, z1, steps)
        massed(stone, ring, y0, y1, False)
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        for (px, pz), (qx, qz) in zip(ring, ring[1:] + ring[:1]):
            top.poly((qx, y1 - 0.5, qz), (px, y1 - 0.5, pz), (cx, y1 - 0.5, cz))
        for j, ((px, pz), (qx, qz)) in enumerate(zip(ring, ring[1:] + ring[:1])):
            F = edge((px, pz), (qx, qz))
            h = F.long / 2
            wide = F.long > 8
            if wide:
                cols = max(3, round(F.long / 4.1))
                step = F.long / cols
                y = y1 - (2.6 if t < 3 else 2.2)
                while y > max(y0, 7) + 0.6:
                    for i in range(cols):
                        s = -h + step * (i + 0.5)
                        if t == 3 and abs(s) < 4.5 or t == 2 and y > 76 and abs(s) < 2.2 and abs(px - qx) < 0.1:
                            continue
                        window(F, s, y)
                    y -= FLOOR
                for i in range(cols + 1):                      # piers between, standing a little proud
                    s = -h + step * i
                    s = min(max(s, -h + 0.4), h - 0.4)
                    bar(trim, F, s - 0.4, s + 0.4, max(y0, 0.2), y1 + 0.3, 0, 0.2, False)
                    if t < 3 and (i % 2 == 0 or i == cols):
                        plume(F, s, y1 + 0.3, 0.0)
                if t < 3:
                    for i in range(cols):
                        lace(F, -h + step * i + 0.7, -h + step * (i + 1) - 0.7, y1 + 0.1)
                else:
                    for i in range(cols):                      # the top storey ends in steps
                        s = -h + step * (i + 0.5)
                        q = 1.6 * max(0, 1 - abs(abs(s) - 7) / 6)
                        bar(stone, F, s - step / 2, s + step / 2, y1 - 0.4, y1 + q, -0.9, 0.02)
            else:
                bar(trim, F, -h, h, y1 - 0.2, y1 + 0.35, -0.4, 0.1)
        # The green glass corners: a square bay standing in each notch, as high as its own step.
        for sx, sz, cx_, cz_ in ((1, 1, x0, z0), (-1, 1, x1, z0), (-1, -1, x1, z1), (1, -1, x0, z1)):
            for i in range(cut):
                gx0, gz0 = cx_ + sx * a * i, cz_ + sz * b * (cut - 1 - i)
                lo, hi = sorted((gx0 + sx * 0.45, gx0 + sx * (a + 0.1)))
                lo2, hi2 = sorted((gz0 + sz * 0.45, gz0 + sz * (b + 0.1)))
                r = rect(lo, hi, lo2, hi2)
                y2 = y1 - 1.6 - (0 if t else 0.4)
                for p, q in zip(r, r[1:] + r[:1]):
                    G = edge(p, q)
                    glazed(G, -G.long / 2, G.long / 2, max(y0, 4.0), y2, 0.0)
                    bar(frame_skin, G, -G.long / 2 - 0.06, G.long / 2 + 0.06, y2 - 0.25, y2 + 0.15, -0.1, 0.08)
                k.poly(clear, *[(x, y2 + 0.1, z) for x, z in reversed(r)])
                stone.poly(*[(x, max(y0, 4.0), z) for x, z in r]) if t else None
    # The foot: a taller storey with glass between stone.
    ring = rect(27.0, 30.0, -19.6, 13.6)
    massed(stone, ring, FOOT, 10.4, True, 0.4, top)
    F = edge(ring[1], ring[2])
    for i in range(8):
        s = -F.long / 2 + F.long * (i + 0.5) / 8
        glazed(F, s - 1.5, s + 1.5, 0.6, 4.4, 0.03)
        window(F, s, 7.2)
    x0, x1, z0, z1 = tiers[0][0]
    for p, q in (((x0 + a, z0), (x1 - a, z0)), ((x1 - a, z1), (x0 + a, z1)), ((x0, z1 - b), (x0, z0 + b))):
        F = edge(p, q)
        h, cols = F.long / 2, max(3, round(F.long / 4.1))
        for i in range(cols):
            s = -h + F.long * (i + 0.5) / cols
            glazed(F, s - 1.5, s + 1.5, 0.4, 5.0, 0.04)
        bar(trim, F, -h, h, 5.5, 6.2, 0, 0.45)
        G = F
        bar(frame_skin, G, -4.2, 4.2, 4.4, 4.75, 0, 2.6)       # a glass canopy at each door

    # A tall blade of glass up the middle of each front, breaking through to the roof.
    X0, X1, Z0, Z1 = -14.6, 18.6, -17.4, 10.8
    for p, q, low, high_, wide, out in (((-19.6, 13.6), (-19.6, -20.0), 76.0, 95.0, 1.7, 0.9), ((23.8, -20.0), (23.8, 13.6), 76.0, 95.0, 1.7, 0.9),
                                        ((X1, Z1), (X0, Z1), 87.0, 96.4, 3.4, 2.9), ((X0, Z0), (X1, Z0), 87.0, 96.4, 3.4, 2.9)):
        F = edge(p, q)
        deep = -4.5 if wide < 2 else -5.0
        ring = [F(-wide, 0, deep), F(wide, 0, deep), F(wide, 0, out - 0.7), F(0, 0, out + 0.5), F(-wide, 0, out - 0.7)]
        ring = [(v[0], v[2]) for v in ring]
        for (px, pz), (qx, qz) in ((ring[1], ring[2]), (ring[2], ring[3]), (ring[3], ring[4]), (ring[4], ring[0])):
            G = edge((qx, qz), (px, pz))
            glazed(G, -G.long / 2, G.long / 2, low, high_ - 1.2, 0.0)
        peak = [F(0, high_ + 0.8, deep), F(0, high_ + 0.8, out - 0.2)]
        cap = [F(-wide, high_ - 1.2, deep), F(-wide, high_ - 1.2, out - 0.7), F(0, high_ - 1.2, out + 0.5), F(wide, high_ - 1.2, out - 0.7), F(wide, high_ - 1.2, deep)]
        for tri in ((cap[1], cap[2], peak[1]), (cap[2], cap[3], peak[1]), (cap[0], cap[1], peak[1], peak[0]), (cap[3], cap[4], peak[0], peak[1])):
            k.poly(clear, *tri[::-1])
            k.poly(clear, *tri)
            k.pipe(steel, [tri[0], tri[1]], 0.07, 4)
        for v in cap[1:4]:
            k.pipe(steel, [v, peak[1]], 0.08, 4)
        if wide < 2:                                           # its foot drawn to a point over a carved balcony
            tip = F(0, low - 2.0, -0.2)
            for u, v in ((cap[1], cap[2]), (cap[2], cap[3])):
                k.poly(frame, (u[0], low, u[2]), (v[0], low, v[2]), tip)
            lace(F, -1.9, 1.9, low - 3.4, 0.6)
            bar(trim, F, -2.0, 2.0, low - 4.2, low - 3.5, 0, 0.6)
    for F in (edge((X1, 10.8), (X0, 10.8)),):                  # its name, a green board
        for q in (-11.8, 11.8):
            k.box(sign, (5.0, 0.9, 0.1), (q, 90.4, 0.32), F)

    # The roof: a pyramid with a short ridge. Copper in the middle, open steel below, glass and steel above.
    B, R = (-12.4, 15.4, -14.2, 6.6), (-3.8, 6.4, -3.8)
    lo, hi = 94.2, 117.0
    massed(stone, rect(-9.5, 12.5, -11.5, 3.9), 90, 97.5, False)

    def at(corner, y):
        t = (y - lo) / (hi - lo)
        x = B[0] if corner in (0, 3) else B[1]
        z = B[2] if corner in (0, 1) else B[3]
        rx = R[0] if corner in (0, 3) else R[1]
        return (x + (rx - x) * t, y, z + (R[2] - z) * t)

    def between(p, q, f):
        return tuple(u + (v - u) * f for u, v in zip(p, q))

    for c in range(4):
        d = (c + 1) % 4
        green.poly(at(d, 97.4), at(c, 97.4), at(c, 109.6), at(d, 109.6))
        green.poly(at(c, 97.4), at(d, 97.4), at(d, 109.5), at(c, 109.5))
        k.poly(clear, at(d, 110.0), at(c, 110.0), at(c, hi - 0.05), at(d, hi - 0.05)) if c in (0, 2) else None
        long_ = math.dist(at(c, lo), at(d, lo))
        n = round(long_ / 2.0)
        for y in (lo, 95.8, 97.4):
            k.pipe(steel, [at(c, y), at(d, y)], 0.14, 4)
        for i in range(n + 1):
            k.pipe(steel, [between(at(c, lo), at(d, lo), i / n), between(at(c, 97.4), at(d, 97.4), i / n)], 0.1, 4)
        for y in (101.4, 105.5):
            k.pipe(steel, [at(c, y), at(d, y)], 0.06, 4)
        for y in (109.7, 111.5, 113.3, 115.1):
            k.pipe(steel, [at(c, y), at(d, y)], 0.1, 4)
        n = 8 if c in (0, 2) else 6
        for i in range(1, n):
            k.pipe(steel, [between(at(c, 109.7), at(d, 109.7), i / n), between(at(c, hi), at(d, hi), i / n)], 0.08, 4)
        k.pipe(steel, [at(c, lo), at(c, hi)], 0.24, 5)
    k.pipe(steel, [at(0, hi), at(1, hi)], 0.3, 6)
    for c in (0, 1):
        p = at(c, hi)
        k.pipe(steel, [p, (p[0], hi + 8.5, p[2])], 0.13, 5, 0.03)

    skins = [skin.solid("cpl" + str(i)) for i, skin in enumerate((stone, trim, green, pane, top, frame_skin))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    frame_skin = Skin(picture("cpl_bars", np.ones((16, 16, 3)) * rgb(0x3d7376), 0.4), 4.0)
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (2, 62, -3), 150, ((205, 0), (240, 12), (45, 8), (300, 25)), 760)
