"""The FortisBC Centre ( 1992 ) on West Georgia and Thurlow for City Drive: a tower of pale cut stone in a grid of two-storey windows, a many-sided prism
of dark glass let into each corner, a slanting glass skirt over the door at the street corner, a banded stone hall behind.
  python fortis.py OUT id [preview]    ( x 44.5 degrees from north: Georgia Street x minus, Thurlow Street z plus )
Its plan and heights are off the open map and the public lidar; its look is from a photo looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Even, Skin, beam, curtain, edge, gravel, lid, noise, np, parapet, picture, plain, rect, rgb, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

X0, X1, Z0, Z1 = -20.8, 18.5, -10.4, 29.8       # the four stone fronts
FOOT, ROWS, ROOF, CREST = 16.6, 10, 94.0, 101.2
TALL = (ROOF - FOOT) / ROWS
BAYS = (1.95, 4.15, 4.15, 3.2, 4.15, 4.15, 1.95)


def build(name):
    rnd = np.random.default_rng(92)
    t = 1 + 0.07 * noise((256, 256), 40, 40, rnd) + 0.04 * noise((256, 256), 4, 4, rnd)
    c = rgb(0xbdb9b2) * t[..., None]
    c[::64] = c[1::64] = rgb(0x99958f)
    cut = Skin(picture("fts_cut", np.clip(c, 0, 1), 0.7), 6.0)
    band = c.copy()
    band[96:128] = band[224:] = rgb(0x6f7074) * t[96:128, :, None]
    foot = Skin(picture("fts_foot", np.clip(band, 0, 1), 0.7), 8.0)
    jamb, lamp = Even(plain("fts_jamb", 0x9f9b95, 0.8), 4.0), Even(plain("fts_lamp", 0x3b3d40, 0.5), 4.0)
    glass = Skin(curtain("fts_glass", 0x53749c, 0x2f4664, 0x3a4450, 2, 4, bar_=0.03, blinds=0.1, blind=0x8296a8, vary=0.3, seed=9, gleam=0.5), 1.0)
    prism = Skin(curtain("fts_prism", 0x5f7f9f, 0x3a5470, 0x9fb0bd, 8, 6, bar_=0.045, blinds=0.04, vary=0.25, seed=10, gleam=0.5), 1.0)
    skirt = Skin(curtain("fts_skirt", 0x4f86c4, 0x2f5f9c, 0xb4c4cf, 3, 6, bar_=0.04, blinds=0.0, vary=0.12, seed=11, gleam=0.5), 1.0)
    top = Even(gravel("fts_roof"), 8.0)
    x0, x1, z0, z1 = X0 + 3.1, X1 - 3.1, Z0 + 3.3, Z1 - 3.3
    # The prism of glass inside, seen at the four corners.
    core = right([(x1, -3.8), (x1 - 0.4, z0 + 1.1), (x1 - 2.8, z0 + 0.1), (10.6, z0), (-12.9, z0), (-14.7, -6.5), (-16.8, -4), (x0, -1.8),
                  (x0, 21.8), (-17.1, 23.4), (-14.8, 25.8), (-13, z1), (10.6, z1), (12.6, 26.4), (15.1, 24), (x1, 21.9)])
    wrap(prism, core, core, FOOT - 4, CREST - 1.5, 9.0, 8 * 3.87, v=0)
    parapet(jamb, top, core, CREST - 1.5, 0.5, 0.4)
    attic = right([(12.6, -2.1), (12.6, 22), (11.1, 23.5), (-13, 23.4), (-14.7, 21.7), (-14.7, -2.1), (-12.9, -4.1), (11, -3.8)])
    wrap(prism, attic, attic, CREST - 1.5, 104.2, 9, 8 * 3.87, v=0)
    parapet(jamb, top, attic, 104.2, 0.4, 0.3)

    def front(a, b, deep):
        """A stone front, standing `deep` out from the glass: its grid of windows, its two raised shoulders."""
        F = edge(a, b)
        h = F.long / 2
        k = F.long / sum(BAYS)
        stops = [-h]
        for w in BAYS:
            stops.append(stops[-1] + w * k)
        p, g = 0.42, -0.4
        for i in range(8):
            s = stops[i]
            l, r = max(-h, s - p), min(h, s + p)
            high = CREST
            cut.poly(F(r, FOOT, 0), F(l, FOOT, 0), F(l, high, 0), F(r, high, 0))
        for i in range(7):
            l, r = max(-h, stops[i] - p) + (2 * p if i else p), stops[i + 1] - p
            rows = ROWS + (0 if i == 3 else 1)
            for j in range(rows):
                y0 = FOOT + j * TALL
                y1 = min(y0 + TALL, CREST) if j < ROWS else CREST
                w0, w1 = y0 + 0.95, y1 - 0.25
                cut.poly(F(r, y0, 0), F(l, y0, 0), F(l, w0, 0), F(r, w0, 0))
                cut.poly(F(r, w1, 0), F(l, w1, 0), F(l, y1, 0), F(r, y1, 0))
                jamb.poly(F(r, w0, 0), F(l, w0, 0), F(l, w0, g), F(r, w0, g))
                jamb.poly(F(r, w1, g), F(l, w1, g), F(l, w1, 0), F(r, w1, 0))
                jamb.poly(F(l, w0, 0), F(l, w1, 0), F(l, w1, g), F(l, w0, g))
                jamb.poly(F(r, w0, g), F(r, w1, g), F(r, w1, 0), F(r, w0, 0))
                n, u, v = len(glass.pts), int(rnd.integers(2)) / 2, 0
                du = 0.25 if i in (0, 6) else 0.5
                glass.pts += [F(r, w0, g), F(l, w0, g), F(l, w1, g), F(r, w1, g)]
                glass.at += [(u + du, v), (u, v), (u, v + 1), (u + du, v + 1)]
                glass.faces.append((n, n + 1, n + 2, n + 3))
            if i == 3:
                y = FOOT + ROWS * TALL
                cut.poly(F(r, y, 0), F(l, y, 0), F(l, y + 1, 0), F(r, y + 1, 0))
        # Its ends and back, its top, and a dark lamp on every pier.
        for s, e in ((-h, -1), (h, 1)):
            q = [F(s, FOOT, 0), F(s, FOOT, -deep), F(s, CREST, -deep), F(s, CREST, 0)]
            cut.poly(*(q if e > 0 else q[::-1]))
            for j in range(ROWS + 1):                         # ( a slim window in each cheek )
                y0 = FOOT + j * TALL
                y1 = min(y0 + TALL, CREST)
                q = [F(s + 0.05 * e, y0 + 0.95, -0.75), F(s + 0.05 * e, y0 + 0.95, -deep + 0.55), F(s + 0.05 * e, y1 - 0.25, -deep + 0.55), F(s + 0.05 * e, y1 - 0.25, -0.75)]
                n = len(glass.pts)
                glass.pts += q
                glass.at += [(0, 0), (0.25, 0), (0.25, 1), (0, 1)]
                glass.faces.append((n, n + 1, n + 2, n + 3) if e > 0 else (n + 3, n + 2, n + 1, n))
        for l, r in ((-h, stops[3] + p), (stops[4] - p, h)):
            cut.poly(F(r, CREST, 0), F(l, CREST, 0), F(l, CREST, -deep), F(r, CREST, -deep))
        for s, e in ((stops[3] + p, 1), (stops[4] - p, -1)):   # ( the notch between them )
            q = [F(s, CREST - 8, 0), F(s, CREST - 8, -deep), F(s, CREST, -deep), F(s, CREST, 0)]
            cut.poly(*(q if e > 0 else q[::-1]))
        y = FOOT + ROWS * TALL + 1
        cut.poly(F(stops[4], y, 0), F(stops[3], y, 0), F(stops[3], y, -deep), F(stops[4], y, -deep))
        for i in range(8):
            s = min(max(stops[i], -h + 0.5), h - 0.5)
            beam(lamp, F(s, CREST - 1.3, 0.3), F(s, CREST + 0.9, 0.3), 0.45)
            beam(lamp, F(s, FOOT - 0.6, 0.35), F(s, FOOT + 2.2, 0.35), 0.5)
    for a, b, d in (((X1, -1.6), (X1, 21.9), 3.1), ((10.6, Z1), (-13.0, Z1), 3.3), ((X0, 21.8), (X0, -1.8), 3.1), ((-12.9, Z0), (10.6, Z0), 3.3)):
        F = edge(a, b)
        mid = F(0, 0, 1)
        out_ = (mid[0] + 1.15) * (F(0, 0, 0)[0] + 1.15) + (mid[2] - 9.7) * (F(0, 0, 0)[2] - 9.7)
        inn = F(0, 0, -1)
        less = (inn[0] + 1.15) * (F(0, 0, 0)[0] + 1.15) + (inn[2] - 9.7) * (F(0, 0, 0)[2] - 9.7)
        front(*((a, b) if out_ > less else (b, a)), d)
    # The banded foot: under the tower, open at the street corner, and the long hall towards the harbour.
    base = right([(X1, -10.2), (X1, 21.9), (X1, Z1), (-10.5, Z1), (-10.5, 27.0), (-13.5, 24.5), (-17, 21.0), (-18.6, 20.5), (X0, 20.5), (X0, -10.2)])
    wrap(foot, base, base, -3, FOOT, 8, 8)
    lid(top, base, FOOT)
    hall = right(rect(X0, X1, -63.2, -10.2))
    wrap(foot, hall, hall, -3, FOOT, 8, 8)
    parapet(jamb, top, hall, FOOT, 0.8, 0.5)
    upper = right(rect(-14.5, 8.3, -54.8, -16.5))
    wrap(prism, upper, upper, FOOT, 19.6, 9, 31)
    lid(top, upper, 19.6)
    for a, b in (((X1, 21), (X1, -62)), ((X0, -62), (X0, 19)), ((-9, Z1), (17, Z1)), ((17.5, -63.2), (-19, -63.2))):
        F = edge(a, b)
        if (F(0, 0, 1)[0] - F(0, 0, 0)[0]) * (F(0, 0, 0)[0] + 1) * (abs(F(0, 0, 1)[2] - F(0, 0, 0)[2]) < 0.5) + (F(0, 0, 1)[2] - F(0, 0, 0)[2]) * (F(0, 0, 0)[2] + 16) * (abs(F(0, 0, 1)[0] - F(0, 0, 0)[0]) < 0.5) < 0:
            F = edge(b, a)
        m = round(F.long / 4.6)
        for i in range(m):
            s = -F.long / 2 + F.long * (i + 0.5) / m
            for y0, y1 in ((0.3, 5.2), (7.6, 14.2)):
                n = len(glass.pts)
                glass.pts += [F(s + 1.5, y0, 0.06), F(s - 1.5, y0, 0.06), F(s - 1.5, y1, 0.06), F(s + 1.5, y1, 0.06)]
                glass.at += [(0.5, 0), (0, 0), (0, 1), (0.5, 1)]
                glass.faces.append((n, n + 1, n + 2, n + 3))
        for y in (6.2, 15.4):
            cut.poly(F(F.long / 2, y, 0.3), F(-F.long / 2, y, 0.3), F(-F.long / 2, y + 0.7, 0.3), F(F.long / 2, y + 0.7, 0.3))
            jamb.poly(F(F.long / 2, y, 0), F(-F.long / 2, y, 0), F(-F.long / 2, y, 0.3), F(F.long / 2, y, 0.3))
            jamb.poly(F(F.long / 2, y + 0.7, 0.3), F(-F.long / 2, y + 0.7, 0.3), F(-F.long / 2, y + 0.7, 0), F(F.long / 2, y + 0.7, 0))
    # The skirt over the door, its flat brim, the doors set back under it.
    high = [(-13, z1 + 0.05), (-14.8, 25.85), (-17.15, 23.4), (x0 - 0.05, 21.8)]
    low = [(-11.5, 30.6), (-16.4, 30.2), (-21.2, 25.6), (-21.6, 20.6)]
    F = edge(high[0], high[1])
    wrap(skirt, low[::-1], high[::-1], 6.6, 21.5, 7.5, 15.0, False)
    wrap(skirt, low, high, 6.6, 21.5, 7.5, 15.0, False)
    brim = right(low + [(-15, 20.5), (-11, 24)])
    slab(lamp, brim, 5.9, 6.6)
    doors = [(-11, 27.6), (-14.2, 26.6), (-18, 22.9), (-18.8, 20.3)]
    wrap(prism, doors[::-1], doors[::-1], -3, 5.9, 9, 20, False)
    wrap(prism, doors, doors, -3, 5.9, 9, 20, False)
    for x, z in ((-16.2, 29.5), (-20.6, 25.3)):
        beam(cut, (x, -3, z), (x, 5.9, z), 0.7)
    o = join([s.solid("fts" + str(i)) for i, s in enumerate((cut, foot, jamb, lamp, glass, prism, skirt, top))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 48, -8), 175, ((315, -8), (135, 6), (225, 28)), 900)
        look(sys.argv[3] + "-low", (-12, 14, 20), 60, ((315, 2),), 900)
        look(sys.argv[3] + "-top", (0, 92, 10), 60, ((315, 14),), 900)
