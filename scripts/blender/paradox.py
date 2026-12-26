"""The Paradox ( 2016, Arthur Erickson's twisting tower on West Georgia Street ) for City Drive: three bowed faces of grey-green glass with a white line
at every floor, and between them three round corners of balconies, the whole of it turning 45 degrees from the street to its roof.
  python paradox.py OUT id [preview]    ( x 44.2 degrees from north: Georgia Street x plus )
Its plan and heights are off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glasstower import Skin, bar, curtain, edge, gravel, lid, np, parapet, plain, right, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

MID, LOW, TOP, N = (3.6, 21.0), 20.0, 186.6, 58
TALL = (TOP - LOW) / N
FIRST, LAST = -2.0, 43.0
# How far out the wall is, by degrees from a round corner's middle.
OUT = ((0, 17.7), (10, 17.1), (16, 16.3), (26, 14.8), (35, 13.9), (45, 13.3), (60, 13.0))
BALCONY = 16.0


def reach(k):
    return float(np.interp(abs(k), *zip(*OUT)))


def spot(turn, k, d=0.0):
    a, r = math.radians(turn + k), reach(k) + d
    return (MID[0] + math.cos(a) * r, MID[1] + math.sin(a) * r)


def build(name):
    glass = Skin(curtain("pdx_wall", 0x6f8b99, 0x3d5767, 0x7f919a, 4, 8, band=0xa9b7bc, deep=0.09, bar_=0.035, blinds=0.10, vary=0.12, seed=4), 1.0)
    dark = Skin(curtain("pdx_rooms", 0x4e5f68, 0x242d33, 0x6f7a7f, 4, 6, bar_=0.06, blinds=0.22, lamps=0.05, seed=9), 1.0)
    pale, rail, under = Skin(plain("pdx_pale", 0xd3d8d8, 0.45), 4.0), Skin(plain("pdx_rail", 0x93a8ad, 0.12), 3.0), Skin(plain("pdx_under", 0x777d7f, 0.8), 3.0)
    top, metal = Skin(gravel("pdx_roof"), 8.0), Skin(plain("pdx_metal", 0x9aa5a9, 0.4), 4.0)
    arc = [BALCONY + (120 - 2 * BALCONY) * i / 7 for i in range(8)]
    bow = [-BALCONY + 2 * BALCONY * i / 5 for i in range(6)]

    for f in range(N):
        y0, y1 = LOW + TALL * f, LOW + TALL * (f + 1)
        t0, t1 = (FIRST + (LAST - FIRST) * (f + e) / N for e in (0, 1))
        for side in (0, 120, 240):
            a, b = t0 + side, t1 + side
            wrap(glass, [spot(a, k) for k in arc], [spot(b, k) for k in arc], y0, y1, 11.0, 4 * TALL, False, side / 77, (f % 4) / 4)
            # The corner: rooms set back behind a deep balcony, its white edge and glass rail.
            back = [spot(a, k, -1.7) for k in bow]
            wrap(dark, back, [spot(b, k, -1.7) for k in bow], y0, y1, 9.0, 4 * TALL, False, (f * 7 % 5) / 6, (f % 4) / 4)
            lip = [spot(a, k, 0.5) for k in bow]
            wrap(pale, lip, lip, y0 - 0.14, y0 + 0.2, 4, 4, False)
            wrap(rail, [spot(a, k, 0.42) for k in bow], [spot(a, k, 0.42) for k in bow], y0 + 0.2, y0 + 1.2, 3, 3, False)
            for i in range(5):
                p, q, r, s = lip[i], lip[i + 1], back[i + 1], back[i]
                pale.poly((p[0], y0 + 0.2, p[1]), (s[0], y0 + 0.2, s[1]), (r[0], y0 + 0.2, r[1]), (q[0], y0 + 0.2, q[1]))
                under.poly((p[0], y0 - 0.14, p[1]), (q[0], y0 - 0.14, q[1]), (r[0], y0 - 0.14, r[1]), (s[0], y0 - 0.14, s[1]))
            # A white fin up each side of the balconies.
            for e in (-1, 1):
                k0, k1 = sorted((e * BALCONY, e * (BALCONY + 1.5)))
                for n0, n1, d0, d1 in ((k0, k1, 0.55, 0.55), (k0, k0, -1.7, 0.55), (k1, k1, 0.55, 0.0)):
                    wrap(pale, [spot(a, n0, d0), spot(a, n1, d1)], [spot(b, n0, d0), spot(b, n1, d1)], y0, y1, 4, 4, False)
    # Its roof: a white rim, a screen set in from it.
    ring = right([spot(LAST + side, k, 0.3 if abs(k) < 17 else 0.1) for side in (0, 120, 240) for k in bow + arc[1:-1]])
    parapet(pale, top, ring, TOP, 1.6, 0.5)
    lid(under, ring, TOP, False)
    small = [(MID[0] + (x - MID[0]) * 0.74, MID[1] + (z - MID[1]) * 0.74) for x, z in ring]
    wrap(metal, small, small, TOP, TOP + 3.6, 4, 4)
    lid(top, small, TOP + 3.6)

    # The hall at its foot, its roof rising toward the back: glass between pale frames, a canopy over the door on Georgia Street.
    x0, x1, z0, z1 = -19.4, 20.2, -23.4, 41.0
    roof = lambda x, z: 15.6 + (z1 - z) * 0.135 + (x + 0.0) * 0.09  # noqa: E731
    ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        h, n = F.long / 2, round(F.long / 6.5)
        ends = (roof(*a), roof(*b))
        for i in range(n):
            s0, s1 = -h + 2 * h * i / n, -h + 2 * h * (i + 1) / n
            e0, e1 = (ends[0] + (ends[1] - ends[0]) * (s + h) / (2 * h) for s in (s0, s1))
            k = len(glass.pts)
            glass.pts += [F(s0, 0, -0.3), F(s1, 0, -0.3), F(s1, e1, -0.3), F(s0, e0, -0.3)]
            glass.at += [(i * 0.5, 0), (i * 0.5 + 0.5, 0), (i * 0.5 + 0.5, e1 / 17), (i * 0.5, e0 / 17)]
            glass.faces.append((k + 3, k + 2, k + 1, k))
            bar(pale, F, s0, s0 + 0.55, -1, min(e0, e1) - 0.2, -0.3, 0.1, False)
        bar(pale, F, h - 0.55, h, -1, ends[1] - 0.2, -0.3, 0.1, False)
        bar(pale, F, -h, h, 4.6, 5.3, -0.3, 0.16)
        # ( The rim follows the roof's slope. )
        pale.poly(F(h, ends[1] - 1.4, 0.2), F(-h, ends[0] - 1.4, 0.2), F(-h, ends[0] + 0.8, 0.2), F(h, ends[1] + 0.8, 0.2))
        pale.poly(F(-h, ends[0] - 0.2, -0.4), F(h, ends[1] - 0.2, -0.4), F(h, ends[1] + 0.8, -0.4), F(-h, ends[0] + 0.8, -0.4))
        pale.poly(F(-h, ends[0] + 0.8, 0.2), F(-h, ends[0] + 0.8, -0.4), F(h, ends[1] + 0.8, -0.4), F(h, ends[1] + 0.8, 0.2))
        under.poly(F(-h, ends[0] - 1.4, 0.2), F(h, ends[1] - 1.4, 0.2), F(h, ends[1] - 1.4, -0.3), F(-h, ends[0] - 1.4, -0.3))
    lid(top, ring, 0, True, roof)
    F = edge((x1, z0), (x1, z1))
    bar(metal, F, 4.0, 22.0, 4.5, 5.0, 0.0, 4.2)

    # The first floors stand on a stem that goes down through the sloping roof.
    ring = right([spot(FIRST + side, k) for side in (0, 120, 240) for k in bow + arc[1:-1]])
    wrap(glass, ring, ring, 11, LOW, 11.0, 4 * TALL)
    lid(under, ring, LOW - 0.02, False)
    o = join([s.solid("pdx" + str(i)) for i, s in enumerate((glass, dark, pale, rail, under, top, metal))], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (2, 95, 10), 240, ((225, 6), (45, 8), (120, 35)), 900)
