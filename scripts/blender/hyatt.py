"""The Hyatt Regency in Vancouver ( 1973, 655 Burrard Street ), and the shops of the Royal Centre behind it: four sides alike, turned about the
middle like a pinwheel, each a blank wall of pale concrete, a corner cut off for a stack of balconies, and a wall of windows between ledges. Its plan
is from OpenStreetMap and its heights from the public lidar; the photos were only looked at. python hyatt.py OUT id [preview]. x runs north-east
along Burrard Street, whose side is +z; y 0 is its sidewalk by the door."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from brickwork import bar, edge  # noqa: E402
from glasstower import Even, Skin, curtain, gravel, lid, out, parapet, plain, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

DX, DZ = 2.0, 66.0                                  # the plan's own corner to the model's middle
FLOOR, FIRST, FLOORS, TOP, SHOPS = 2.76, 17.9, 29, 105.0, 22.8
SIDES = [
    [(-22.0, -49.7), (-22.0, -38.2), (-18.8, -35.4), (-18.8, -13.3)],
    [(-18.8, -13.3), (-6.0, -13.3), (-3.5, -16.0), (17.7, -16.3)],
    [(17.7, -16.3), (17.5, -27.7), (14.5, -30.8), (15.0, -52.6)],
    [(15.0, -52.6), (2.8, -52.8), (0.2, -50.4), (-22.0, -49.7)],
]
MALL = [(-17.2, -117.4), (16.2, -117.2), (15.0, -52.6), (-17.0, -52.6)]


def concrete(name, tone, floors=5):
    """Poured concrete: a joint every `floors` storeys, fainter ones between, and the rain's streaks. 14 m of it."""
    rnd = np.random.default_rng(5)
    y, x = np.mgrid[0:256, 0:256]
    t = 1 + 0.035 * noise((256, 256), 30, 30, rnd) + 0.045 * noise((256, 256), 90, 5, rnd)
    t[(y % 256) < 3] *= 0.78
    t[(y % 51) < 1] *= 0.93
    t[(x % 128) < 1] *= 0.94
    return picture(name, np.clip(rgb(tone) * t[..., None], 0, 1), 0.85)


def build(name):
    wall = Skin(concrete("hy_wall", 0xc6c1b6), 1.0)
    glass = Skin(curtain("hy_glass", 0x5b6470, 0x363c46, 0x2f3236, 4, 6, None, 0.1, 0.035, 0.45, 0x8d857a, 0.05, 0.2, None, 0.2, 9), 1.0)
    crown = Skin(curtain("hy_crown", 0x64868a, 0x3f5c62, 0x8d9290, 1, 6, None, 0.1, 0.03, 0.0, 0xb9bcb8, 0.0, 0.1, None, 0.12, 4), 1.0)
    front = Skin(curtain("hy_front", 0x56666c, 0x2a3338, 0x25292c, 1, 6, None, 0.1, 0.03, 0.0, 0x9aa3a6, 0.2, 0.14, 0.7, 0.12, 7), 1.0)
    ledge = Even(plain("hy_ledge", 0xcfcabf, 0.8), 6.0)
    dark = Even(plain("hy_dark", 0x34363a, 0.7), 6.0)
    frost = Even(plain("hy_frost", 0xd3dcdc, 0.35), 6.0)
    top = Even(gravel("hy_roof", 0x9b9a94), 6.0)
    move = lambda ring: [(x + DX, z + DZ) for x, z in ring]  # noqa: E731
    sides = [move(s) for s in SIDES]
    whole = [p for s in sides for p in s[:-1]]
    turned = right(whole) != whole                  # ( the helpers want the outside on the left )
    last = FIRST + FLOORS * FLOOR

    def side(a, b):
        return edge(b, a) if turned else edge(a, b)

    def panel(skin, F, s0, s1, y0, y1, d, bay, tall):
        k = len(skin.pts)
        skin.pts += [F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d)]
        u, v = (s1 - s0) / bay, (y1 - y0) / tall
        skin.at += [(0, 0), (u, 0), (u, v), (0, v)]
        skin.faces.append((k + 3, k + 2, k + 1, k))

    for a, b, c, d in sides:
        # the blank wall, from the sidewalk to the top
        F = side(a, b)
        panel(wall, F, -F.long / 2, F.long / 2, -3, TOP, 0, 14, 14)

        # the windows: glass set back between ledges, a pier at their far end
        F = side(c, d)
        h = F.long / 2
        far = -1 if turned else 1                   # ( which way along it the pier is )
        s0, s1 = (-h + 1.7, h) if turned else (-h, h - 1.7)
        back = -0.55
        panel(glass, F, s0, s1, FIRST, last, back, 6 * 1.9, 4 * FLOOR)
        panel(crown, F, s0, s1, last, last + 3.0, back + 0.2, 6 * 1.9, 3.0)
        for i in range(FLOORS + 1):
            y = FIRST + i * FLOOR
            bar(ledge, F, s0, s1, y - 0.55, y + 0.35, back, 0.0, False)
        panel(wall, F, -h, h, last + 3.0, TOP, 0, 14, 14)
        ledge.poly(F(s1, last + 3.0, back), F(s0, last + 3.0, back), F(s0, last + 3.0, 0), F(s1, last + 3.0, 0))
        p0, p1 = sorted((far * h, far * (h - 1.7)))
        panel(wall, F, p0, p1, -3, last + 3.0, 0, 14, 14)
        e = far * (h - 1.7)
        quad = (F(e, -3, 0), F(e, -3, back), F(e, last + 3.0, back), F(e, last + 3.0, 0))
        ledge.poly(*(quad if far < 0 else quad[::-1]))
        # below them: a tall floor behind fins, a canopy, the shopfronts
        panel(front, F, s0, s1, 7.4, FIRST - 0.55, back - 0.4, 11, 10)
        panel(front, F, s0, s1, -3, 6.2, back - 0.8, 11, 9.2)
        bar(ledge, F, s0, s1, 6.0, 7.4, back - 0.8, 1.3)
        n = round((s1 - s0) / 3.7)
        for i in range(1, n):
            s = s0 + (s1 - s0) * i / n
            bar(ledge, F, s - 0.22, s + 0.22, 7.4, FIRST - 0.55, back - 0.4, -0.1, False)
            if i % 2 == 0:
                bar(ledge, F, s - 0.35, s + 0.35, -3, 6.0, back - 0.8, 0.0, False)

        # the corner cut off between them: a balcony to each floor, its front bent, and dark behind
        ux, uz = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
        reach = (c[0] - b[0]) * ux + (c[1] - b[1]) * uz
        m = (b[0] + ux * reach * 0.62, b[1] + uz * reach * 0.62)
        inner = (c[0] - ux * reach * 0.35 + (c[0] - b[0] - ux * reach) * 0.55, c[1] - uz * reach * 0.35 + (c[1] - b[1] - uz * reach) * 0.55)
        for p, q in ((b, inner), (inner, (c[0] + (c[0] - b[0] - ux * reach) * 0.2, c[1] + (c[1] - b[1] - uz * reach) * 0.2))):
            G = side(p, q)
            dark.poly(G(G.long / 2, 0), G(-G.long / 2, 0), G(-G.long / 2, last), G(G.long / 2, last))
        plan = right([b, m, c, inner])
        for i in range(FLOORS):
            y = FIRST + i * FLOOR
            slab(ledge, plan, y - 0.3, y - 0.05)
            for p, q in ((b, m), (m, c)):
                G = side(p, q)
                bar(ledge, G, -G.long / 2, G.long / 2, y - 0.3, y + 1.0, -0.16, 0.0, False)
                ledge.poly(G(-G.long / 2, y - 0.05, -0.16), G(G.long / 2, y - 0.05, -0.16), G(G.long / 2, y + 1.0, -0.16), G(-G.long / 2, y + 1.0, -0.16))
        lid(ledge, plan, last + 0.6, False)
        for p, q in ((b, m), (m, c)):
            G = side(p, q)
            panel(wall, G, -G.long / 2, G.long / 2, last + 0.6, TOP, 0, 14, 14)
            panel(wall, G, -G.long / 2, G.long / 2, -3, FIRST - 0.9, 0, 14, 14)
        lid(ledge, plan, FIRST - 0.9)

    # the roof behind its parapet, the lifts' house on it, and the masts' little panels at two corners
    ring = []
    for a, b, c, d in sides:
        r = (c[0] - b[0]) * (b[0] - a[0]) / math.dist(a, b) + (c[1] - b[1]) * (b[1] - a[1]) / math.dist(a, b)
        ring += [a, b, (b[0] + (b[0] - a[0]) / math.dist(a, b) * r * 0.62, b[1] + (b[1] - a[1]) / math.dist(a, b) * r * 0.62), c]
    ring = right(ring)
    small = out(ring, -0.5)
    lid(top, small, TOP - 1.3)
    for (a, b), (c, d) in zip(zip(ring, ring[1:] + ring[:1]), zip(small, small[1:] + small[:1])):
        ledge.poly((a[0], TOP, a[1]), (c[0], TOP, c[1]), (d[0], TOP, d[1]), (b[0], TOP, b[1]))
        ledge.poly((c[0], TOP - 1.3, c[1]), (d[0], TOP - 1.3, d[1]), (d[0], TOP, d[1]), (c[0], TOP, c[1]))
    house = right(move([(-8.5, -40), (4.6, -40), (4.6, -26.4), (-8.5, -26.4)]))
    wrap(wall, house, house, TOP - 1.3, TOP + 3.6, 14, 14)
    lid(top, house, TOP + 3.6)
    for (x, z), (ux, uz) in (((-21.7, -48.8), (0, 1)), ((17.2, -17.0), (-1, 0))):
        for i in range(5):
            px, pz = x + DX + ux * i * 1.5, z + DZ + uz * i * 1.5
            slab(frost, [(px - 0.12, pz - 0.12), (px + 0.12, pz - 0.12), (px + 0.12, pz + 0.12), (px - 0.12, pz + 0.12)], TOP, TOP + 2.0)

    # the shops behind: a plain block, glass at its foot and a strip of it under the roof
    mall = right(move(MALL))
    for a, b in zip(mall, mall[1:] + mall[:1]):
        F = edge(a, b)
        h = F.long / 2
        if abs((a[1] + b[1]) / 2 - (DZ - 52.6)) < 0.5:      # ( the side against the tower, seen over nothing )
            continue
        panel(front, F, -h, h, -3, 5.6, -0.5, 11, 8.6)
        bar(ledge, F, -h, h, 5.6, 6.8, -0.5, 1.0)
        panel(wall, F, -h, h, 6.8, 16.4, 0, 14, 14)
        panel(front, F, -h, h, 16.4, 19.2, -0.4, 11, 4)
        panel(wall, F, -h, h, 19.2, SHOPS + 1.0, 0, 14, 14)
        for i in range(round(F.long / 8) + 1):
            s = min(h - 0.4, max(-h + 0.4, -h + i * F.long / round(F.long / 8)))
            bar(ledge, F, s - 0.4, s + 0.4, -3, SHOPS, -0.5, 0.25, False)
    parapet(ledge, top, mall, SHOPS, 1.0)
    for x0, x1, z0, z1, t in ((-11, 2, -108, -99, 2.6), (5, 12, -92, -78, 2.0), (-12, -5, -80, -70, 3.0)):
        r = right(move([(x0, z0), (x1, z0), (x1, z1), (x0, z1)]))
        wrap(dark, r, r, SHOPS, SHOPS + t, 6, 6)
        lid(top, r, SHOPS + t)

    # on the Georgia Street side, the glass hall between it and the bank: a white sloping roof on ribs
    x0, x1, z0, z1 = -28.6 + DX, -18.9 + DX, -48 + DZ, -18.5 + DZ
    for i in range(10):
        a, b = z0 + (z1 - z0) * i / 10, z0 + (z1 - z0) * (i + 1) / 10
        frost.poly((x1, 10.6, b - 0.12), (x1, 10.6, a + 0.12), (x0, 7.2, a + 0.12), (x0, 7.2, b - 0.12))
        slab(dark, [(x0, b - 0.12), (x1, b - 0.12), (x1, b + 0.12), (x0, b + 0.12)], 7.0, 7.15)
    for p, q in (((x0, z1), (x1, z1)), ((x0, z0), (x0, z1)), ((x1, z0), (x0, z0))):
        F = edge(p, q)
        mid, off = F(0, 0, 0), F(0, 0, 1)
        if (off[0] - (x0 + x1) / 2) ** 2 + (off[2] - (z0 + z1) / 2) ** 2 < (mid[0] - (x0 + x1) / 2) ** 2 + (mid[2] - (z0 + z1) / 2) ** 2:
            F = edge(q, p)
        panel(front, F, -F.long / 2, F.long / 2, -1, 7.2, 0, 11, 8.2)
        bar(ledge, F, -F.long / 2, F.long / 2, 6.9, 7.5, -0.1, 0.2, False)
    dark.poly((x0, 7.2, z1), (x1, 7.2, z1), (x1, 10.6, z1))
    dark.poly((x1, 7.2, z0), (x0, 7.2, z0), (x1, 10.6, z0))
    o = join([s.solid("hy" + str(i)) for i, s in enumerate((wall, glass, crown, front, ledge, dark, frost, top))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 52, 20), 190, ((250, 4), (20, 4), (130, 25)), 900)
        look(sys.argv[3] + "-low", (-14, 14, 36), 62, ((250, 6), (340, 8)), 900)
        look(sys.argv[3] + "-top", (0, 100, 33), 60, ((250, -5), (30, 30)), 900)
