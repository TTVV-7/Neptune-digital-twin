"""Arthur Erickson's MacMillan Bloedel Building ( 1968 ), Vancouver, for City Drive: two slabs of raw concrete slid past each other, every window a deep square
hole, the walls growing thinner floor by floor from a massive foot to a thin edge at the top, standing in a sunken court with pools.
  python macblo.py OUT id [preview]    ( x 44.4 degrees from north: Georgia Street z minus, Thurlow Street x minus )
Its plan and heights are OpenStreetMap's and the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, bar, beam, clump, curtain, edge, gravel, leaves, lid, noise, np, out, parapet, picture, plain, rect, rgb, slab, wrap  # noqa: E402,F401
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FLOOR, N, FOOT = 3.66, 27, 5.0


def build(name):
    rnd = np.random.default_rng(68)
    t = 1 + 0.10 * noise((256, 256), 40, 24, rnd) + 0.06 * noise((256, 256), 3, 3, rnd)
    stain = np.clip(noise((256, 256), 90, 8, rnd), 0, 1) * 0.12
    conc = Skin(picture("mcb_cast", np.clip(rgb(0xa39f95) * (t - stain)[..., None], 0, 1), 0.95), 9.0)
    glass = Skin(curtain("mcb_glass", 0x59666d, 0x20272b, 0x3c4144, 4, 4, bar_=0.02, blinds=0.15, blind=0xb9b4a4, vary=0.3, seed=68, gleam=0.45), 1.0)
    soffit, top, water = Even(plain("mcb_shade", 0x77746c, 0.95), 4.0), Even(gravel("mcb_roof"), 8.0), Even(plain("mcb_pool", 0x3f5558, 0.15), 6.0)
    steel, clear = Even(plain("mcb_steel", 0xb9bcbc, 0.4), 4.0), Skin(curtain("mcb_clear", 0x9fb1b2, 0x55686b, 0x4a5254, 1, 4, bar_=0.04, blinds=0, lamps=0.3, vary=0.15, seed=69), 1.0)

    def grid(F, bays, y0, floors, doors=False):
        """A wall of square holes. Its piers and beams lean back as they rise, and thin."""
        h, step = F.long / 2, F.long / bays
        deep = lambda y: 1.75 - 1.35 * (y - y0) / (floors * FLOOR)  # noqa: E731
        pier = lambda y: 0.5 - 0.2 * (y - y0) / (floors * FLOOR)  # noqa: E731      ( half a pier's width )
        for k in range(floors):
            lo, hi = y0 + k * FLOOR, y0 + (k + 1) * FLOOR
            a, w = deep((lo + hi) / 2), pier((lo + hi) / 2)
            y1, y2 = lo + 0.5, hi - 0.42
            g = -0.15                                          # ( the glass, near the wall's inner face )
            conc.poly(F(h, lo, a), F(-h, lo, a), F(-h, y1, a), F(h, y1, a))
            conc.poly(F(h, y2, a), F(-h, y2, a), F(-h, hi, a), F(h, hi, a))
            soffit.poly(F(-h, y2, a), F(h, y2, a), F(h, y2, g), F(-h, y2, g))
            conc.poly(F(h, y1, a), F(-h, y1, a), F(-h, y1, g), F(h, y1, g))
            for i in range(bays + 1):
                s = -h + step * i
                l, r = (s - w if i else -h), (s + w if i < bays else h)
                conc.poly(F(r, y1, a), F(l, y1, a), F(l, y2, a), F(r, y2, a))
                if i:
                    conc.poly(F(l, y1, a), F(l, y1, g), F(l, y2, g), F(l, y2, a))
                if i < bays:
                    conc.poly(F(r, y1, g), F(r, y1, a), F(r, y2, a), F(r, y2, g))
                    n = len(glass.pts)
                    u, v = int(rnd.integers(4)) / 4, int(rnd.integers(4)) / 4
                    b = s + step - w if i < bays - 1 else h - w
                    glass.pts += [F(r, y1, g), F(b, y1, g), F(b, y2, g), F(r, y2, g)]
                    glass.at += [(u, v), (u + 0.25, v), (u + 0.25, v + 0.25), (u, v + 0.25)]
                    glass.faces.append((n + 3, n + 2, n + 1, n))
        return deep

    roof = FOOT + N * FLOOR
    for box, bays in ((rect(-41.2, -30.4, -8.0, 40.2), (4, 16)), (rect(-19.6, -8.9, -19.8, 21.2), (4, 14))):
        for i in range(4):
            a, b = box[i], box[(i + 1) % 4]
            F = edge(a, b)
            deep = grid(F, bays[i % 2], FOOT, N)
            # ( corners: the wall runs on by its own depth, so two of them meet )
            for k in range(N):
                lo, hi = FOOT + k * FLOOR, FOOT + (k + 1) * FLOOR
                d = deep((lo + hi) / 2)
                h = F.long / 2
                for q in (-1, 1):
                    s0, s1 = sorted((q * h, q * (h + d)))
                    conc.poly(F(s1, lo, d), F(s0, lo, d), F(s0, hi, d), F(s1, hi, d))
                    groove = q * (h + 0.1)                     # ( a groove up the corner )
                    soffit.poly(F(groove + 0.09, lo, d + 0.012), F(groove - 0.09, lo, d + 0.012), F(groove - 0.09, hi, d + 0.012), F(groove + 0.09, hi, d + 0.012))
            # The foot: massive piers, glass doors behind, a slanted hood over each.
            step = F.long / bays[i % 2]
            for j in range(bays[i % 2] + 1):
                s = -F.long / 2 + step * j
                bar(conc, F, s - 0.75, s + 0.75, -3, FOOT, -1.2, 1.8, False)
            m = F.long / 2 + 1.75
            conc.poly(F(m, FOOT - 0.9, 1.78), F(-m, FOOT - 0.9, 1.78), F(-m, FOOT, 1.78), F(m, FOOT, 1.78))
            soffit.poly(F(-m, FOOT - 0.9, 1.78), F(m, FOOT - 0.9, 1.78), F(m, FOOT - 0.9, -1.2), F(-m, FOOT - 0.9, -1.2))
        small = out(box, -1.2)
        wrap(clear, small, small, -3, FOOT, 11, 8, v=0)
        parapet(conc, top, out(box, 0.4), roof, 1.0, 0.4)
    # Lifts between the slabs, plain board-marked concrete, standing over both.
    core = rect(-30.4, -19.6, -6.4, 19.8)
    wrap(conc, core, core, -3, roof + 4.6, 9, 9)
    parapet(conc, top, core, roof + 4.6, 0.7)
    # The court: its floor and pools, and the low hall to the north-east with its own row of piers and a garden roof.
    hall = rect(-6.6, 28.6, -19.0, 21.0)
    ivy, dim, bark = Skin(leaves("mcb_ivy", 0x4d6a30), 2.6), Even(plain("mcb_pine", 0x35502f, 0.95), 1.0), Even(plain("mcb_bark", 0x4d4035, 0.95), 1.0)
    wrap(ivy, hall, hall, -3, 7.0, 2.6, 2.6)
    slab(conc, out(hall, 0.12), 6.9, 7.25)
    parapet(conc, top, hall, 7.2, 0.5)
    for i in range(3):                                        # ( the ivy bulges, and hangs over the edge )
        F = edge(hall[i], hall[(i + 1) % 4])
        for j in range(int(F.long / 1.5)):
            clump(ivy, rnd, *F(-F.long / 2 + 1.5 * j + rnd.uniform(0, 1), rnd.uniform(0.4, 7.2) if j % 2 else 7.0, 0.05), rnd.uniform(0.7, 1.2), 0.9, 6, 3)
    for x, z, t in ((-2, -15, 7), (4, -16, 5.5), (10.5, -14.5, 6.5), (17, -16, 5), (24, -15.5, 7.5), (25.5, -7, 6), (25, 2, 5.5), (25.5, 11, 7), (24.5, 17.5, 6), (14, 17.5, 5), (5, 17, 6.5), (-1.5, 17.5, 5.5)):
        beam(bark, (x, 7, z), (x, 7 + t * 0.6, z), 0.22)
        for j in range(5):
            clump(dim, rnd, x + rnd.uniform(-0.9, 0.9), 7 + t * (0.4 + 0.15 * j), z + rnd.uniform(-0.9, 0.9), 2.3 - 0.36 * j, 0.7, 6, 3)
    slab(conc, rect(-19.0, -9.5, -28.0, -21.5), -2, 0.12, False)
    F = edge((-19.6, -19.8), (-8.9, -19.8))
    bar(steel, F, -6.4, 6.4, 2.35, 2.6, 1.8, 2.0)
    for x0, x1, z0, z1 in ((-29.5, -20.5, -20.0, -9.5), (-7.8, 6.0, -26.5, -20.8), (-42.0, -20.8, -27.5, -21.0)):
        water.poly((x0, 0.14, z0), (x0, 0.14, z1), (x1, 0.14, z1), (x1, 0.14, z0))
        for a, b in zip(rect(x0, x1, z0, z1), rect(x0, x1, z0, z1)[1:] + rect(x0, x1, z0, z1)[:1]):
            G = edge(a, b)
            bar(conc, G, -G.long / 2 - 0.3, G.long / 2 + 0.3, -2, 0.55, 0, 0.45, False)
            conc.poly(G(-G.long / 2, 0.55, 0), G(G.long / 2, 0.55, 0), G(G.long / 2, 0, 0), G(-G.long / 2, 0, 0))
    o = join([s.solid("mcb" + str(i)) for i, s in enumerate((conc, glass, soffit, top, water, steel, clear, ivy, dim, bark))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-14, 48, 4), 170, ((180, 0), (150, 6), (300, 8), (45, 28)), 900)
        look(sys.argv[3] + "-low", (-10, 26, -4), 110, ((172, 4), (60, 4)), 900)
