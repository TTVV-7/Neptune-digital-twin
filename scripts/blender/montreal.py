"""Montreal's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=montreal bl/bin/python scripts/blender/montreal.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, portico, rail, statue, tone  # noqa: E402
from north import laid  # noqa: E402
from towers import banded, ccw, cut, fins, out_of, oval, prism, rounded, walls  # noqa: E402

QUEBEC = (0x2A5CAA, 0xF4F4F0, 0x2A5CAA)


def pointed(half, spring, top, n=6):
    """A Gothic arch's outline from its left foot over to its right: ( s, y )."""
    left = [(-half * math.cos(t * math.pi / 2) ** 0.8, mix(spring, top, math.sin(t * math.pi / 2) ** 0.9)) for t in (i / n for i in range(n + 1))]
    return left + [(-s, y) for s, y in left[-2::-1]]


def lancet(k, trim, back, F, s, y0, spring, top, half, d=0.06, bar=0.16, mullion=True):
    """A pointed window laid on a wall, its stone edge and its mullion."""
    line = [(-half, y0)] + pointed(half, spring, top) + [(half, y0)]
    k.poly(back, *[F(s + a, b, d) for a, b in line])
    k.pipe(trim, [F(s + a, b, d + 0.05) for a, b in line], bar, 4)
    if mullion:
        k.pipe(trim, [F(s, y0, d + 0.05), F(s, top, d + 0.05)], bar * 0.6, 4)


def gable(k, m, box, y0, y1, ends=None, along="x"):
    """A pitched roof on an oblong, its ridge along x or z."""
    x0, x1, z0, z1 = box
    if along == "x":
        m0, m1 = (x0, y1, (z0 + z1) / 2), (x1, y1, (z0 + z1) / 2)
        k.poly(m, (x0, y0, z0), (x1, y0, z0), m1, m0)
        k.poly(m, (x1, y0, z1), (x0, y0, z1), m0, m1)
        k.poly(ends or m, (x1, y0, z0), (x1, y0, z1), m1)
        k.poly(ends or m, (x0, y0, z1), (x0, y0, z0), m0)
    else:
        m0, m1 = ((x0 + x1) / 2, y1, z0), ((x0 + x1) / 2, y1, z1)
        k.poly(m, (x1, y0, z0), (x1, y0, z1), m1, m0)
        k.poly(m, (x0, y0, z1), (x0, y0, z0), m0, m1)
        k.poly(ends or m, (x1, y0, z1), (x0, y0, z1), m1)
        k.poly(ends or m, (x0, y0, z0), (x1, y0, z0), m0)


def dial(k, F, s, y, r, d=0.1, face=0xF6F2E4):
    k.poly(tone("dial_%06x" % face, face, 0.6), *disc(F, r, d + 0.1, s, y, 18))
    k.grid(tone("clk_rim", 0x3A3A36, 0.6), [disc(F, q, d + e, s, y, 18) for q, e in ((r * 1.14, 0), (r * 1.14, 0.22), (r * 0.96, 0.22))], True, 25)
    for a, q in ((1.1, 0.8), (2.4, 0.55)):
        k.pipe(tone("clk_hand", 0x3A3A36 if face != 0x23262A else 0xE9E4D4, 0.6), [F(s, y, d + 0.18), F(s + math.cos(a) * r * q, y + math.sin(a) * r * q, d + 0.18)], r * 0.05, 4)


def pinnacle(k, m, at, r, h):
    x, y, z = at
    k.turned(m, [(r, y), (r, y + h * 0.4), (r * 1.3, y + h * 0.42), (r * 0.9, y + h * 0.5), (0.04, y + h)], 6, (x, 0, z), angle=20)


def dormer(k, m, pane, roof, F, s, y, w, h, deep=2.6):
    """A window standing out of a steep roof under its own little gable."""
    k.box(m, (w, h, deep), (s, y, -deep / 2 + 0.3), F)
    k.poly(pane, F(s - w * 0.3, y + h * 0.12, 0.36), F(s + w * 0.3, y + h * 0.12, 0.36), F(s + w * 0.3, y + h * 0.85, 0.36), F(s - w * 0.3, y + h * 0.85, 0.36))
    k.poly(m, F(s - w * 0.62, y + h, 0.4), F(s + w * 0.62, y + h, 0.4), F(s, y + h * 1.4, 0.4))
    for e in (-1, 1):
        k.poly(roof, F(s + e * w * 0.62, y + h, 0.4), F(s, y + h * 1.4, 0.4), F(s, y + h * 1.4, -deep), F(s + e * w * 0.62, y + h, -deep))


def notre_dame():
    # Notre-Dame Basilica, 1829: grey stone, three tall pointed porches between two square towers of 66 m, buttresses down a long plain nave.
    k = Kit()
    stone, trim, dark, pane, roof = tone("nd_stone", 0xA9A79C), tone("nd_trim", 0xC2BFB2), tone("nd_dark", 0x4B4A46), glass(0x37424E), tone("nd_roof", 0x7E8B86, 0.75)
    mid = 2.6
    # The nave, its gable roof, the lean aisles.
    mass(k, stone, trim, pane, (-50, 44, mid - 19.5, mid + 19.5), [(0, 21, "blank")], 6, roof=roof, crown=0.8)
    gable(k, roof, (-50, 44, mid - 19.5, mid + 19.5), 21.6, 33, stone)
    for e in (-1, 1):
        F = facing(-3, mid + e * 19.5, 0, e)
        for i in range(12):
            s = -44 + i * 8
            k.box(trim, (1.3, 19, 1.8), (s - 4, 0, 0.9), F, 0.7)
            if i < 11:
                lancet(k, trim, pane, F, s, 3.2, 6, 8.6, 1.3)
                lancet(k, trim, pane, F, s, 11, 15, 18.6, 1.4)
    F = facing(-50, mid, -1, 0)
    lancet(k, trim, pane, F, 0, 9, 17, 24, 4.2, bar=0.3)
    # The sacristy behind.
    mass(k, stone, trim, pane, (-55, -50, mid - 12, mid + 14), [(0, 6, "sq"), (6, 12, "sq")], 4.4, 0.4, 0.4, roof)
    # The towers.
    for e in (-1, 1):
        z = mid + e * 14.6
        w = 6.2
        for ax, az in SIDES:
            T = facing(47.6 + ax * w, z + az * w, ax, az)
            k.poly(stone, T(-w, 0), T(w, 0), T(w, 60), T(-w, 60))
            for q in (-1, 1):
                k.box(trim, (1.6, 61, 1.0), (q * (w - 0.8), 0, 0.3), T)
            for y in (13, 25.4, 34.5, 47, 58.6):
                ledge(k, trim, T, -w - 0.3, w + 0.3, y, 0.7, 0.9)
            lancet(k, trim, pane, T, 0, 3.4, 8, 11.4, 1.5)
            lancet(k, trim, pane, T, 0, 15.5, 20, 23.6, 1.6)
            for q in (-1.7, 1.7):
                lancet(k, trim, dark, T, q, 27, 30.6, 33.2, 1.0)
            for q in (-2, 2):
                lancet(k, trim, dark, T, q, 36.4, 42, 45.6, 1.25)
            lancet(k, trim, dark, T, 0, 49, 53.6, 57.4, 2.3, bar=0.26)
            for q in range(5):
                k.box(trim, (1.5, 1.7, 0.7), (-w + 1.2 + q * (2 * w - 2.4) / 4, 60.6, 0), T)
            k.box(trim, (2 * w + 1, 1.4, 0.7), (0, 59.4, 0), T)
        k.poly(roof, *[(47.6 + a * w, 60.2, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        for a in (-1, 1):
            for b in (-1, 1):
                k.turned(trim, [(1.0, 57), (1.0, 62.6), (1.3, 63), (0.9, 63.6), (0.1, 66)], 8, (47.6 + a * w, 0, z + b * w), angle=20)
    # Between them: the three porches, three saints in their niches, the arcade over, battlements.
    F = facing(52.6, mid, 1, 0)
    k.poly(stone, F(-8.6, 25), F(8.6, 25), F(8.6, 38), F(-8.6, 38))
    for i in (-1, 0, 1):
        s = i * 5.7
        line = pointed(2.05, 14.5, 21.4, 8)
        out = [(s - 2.85, 0), (s - 2.05, 0)] + [(s + a, b) for a, b in line] + [(s + 2.05, 0), (s + 2.85, 0), (s + 2.85, 25), (s - 2.85, 25)]
        n = len(line)
        for j in range(n - 1):
            a, b = line[j], line[j + 1]
            k.poly(stone, F(s + a[0], a[1]), F(s + b[0], b[1]), F(s + b[0], 25), F(s + a[0], 25))
            k.poly(trim, F(s + a[0], a[1]), F(s + b[0], b[1]), F(s + b[0], b[1], -5), F(s + a[0], a[1], -5))
        for q in (-1, 1):
            k.poly(stone, F(s + min(q * 2.05, q * 2.85), 0), F(s + max(q * 2.05, q * 2.85), 0), F(s + max(q * 2.05, q * 2.85), 25), F(s + min(q * 2.05, q * 2.85), 25))
            k.poly(trim, F(s + q * 2.05, 0), F(s + q * 2.05, 0, -5), F(s + q * 2.05, 14.5, -5), F(s + q * 2.05, 14.5))
        k.pipe(trim, [F(s + a, b, 0.1) for a, b in [(-2.05, 0)] + line + [(2.05, 0)]], 0.3, 5)
        k.poly(dark, F(s - 2.05, 0, -5), F(s + 2.05, 0, -5), F(s + 2.05, 25, -5), F(s - 2.05, 25, -5))
        k.box(tone("nd_door", 0x6A4A30), (2.6, 5, 0.2), (s, 0.6, -4.9), F)
        lancet(k, trim, pane, F, s, 8, 13, 17, 1.4, d=-4.8)
        lancet(k, trim, dark, F, s, 27.4, 32.4, 35.6, 1.3)
        statue(k, tone("nd_saint", 0xD2CFC4), F(s, 27.6, 0.4), 4.2, math.atan2(0, 1))
    ledge(k, trim, F, -8.6, 8.6, 25, 0.7, 0.6)
    ledge(k, trim, F, -8.6, 8.6, 37, 0.8, 0.8)
    for i in range(8):
        k.box(trim, (1.2, 1.8, 0.7), (-7.7 + i * 2.2, 38, -0.2), F)
    k.poly(roof, F(-8.6, 38), F(8.6, 38), F(8.6, 38, -9), F(-8.6, 38, -9))
    k.box(trim, (19, 0.5, 4), (0, 0, 1.4), F)
    return k.node("notre-dame-montreal", 8.0, 0.45, 12)


def city_hall():
    # City Hall, 1878 and 1926: Second Empire, grey stone and tall columns under steep green copper, a clock turret in the middle.
    k = Kit()
    stone, trim, pane, copper, dark = tone("mc_stone", 0xB9B6AB), tone("mc_trim", 0xCFCBBF), glass(0x3B444C), tone("mc_copper", 0x6E9482, 0.75), tone("mc_dark", 0x4E6A60, 0.8)
    rows = [(0, 4.2, "arch"), (4.2, 11.6, "arch"), (11.6, 17.2, "sq")]

    def steep(box, y0, y1, inset, per=5.2, deep=True):
        x0, x1, z0, z1 = box
        hipped(k, copper, box, y0, y1, inset, dark)
        k.pipe(trim, [(x0 + inset, y1, z0 + inset), (x1 - inset, y1, z0 + inset), (x1 - inset, y1, z1 - inset), (x0 + inset, y1, z1 - inset), (x0 + inset, y1, z0 + inset)], 0.25, 4)
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            n = max(1, round((2 * h - 3) / per))
            for i in range(n):
                dormer(k, trim, pane, copper, lambda s, y, d=0.0, F=F: F(s, y, d - 0.7), -h + 1.5 + (i + 0.5) * (2 * h - 3) / n, y0 + 0.7, 2.3, 2.9)

    mass(k, stone, trim, pane, (-17, 18, -34, 34), rows, 4.6, 0.46, 0.6, None, 1.4, (4.4, 16.6, 0.42))
    steep((-17, 18, -34, 34), 18.2, 25.5, 3.6)
    for e in (-1, 1):
        z = sorted((e * 24, e * 35.4))
        mass(k, stone, trim, pane, (-19, 20.6, *z), rows, 4.0, 0.46, 0.6, None, 1.4, (4.4, 16.6, 0.45))
        steep((-19, 20.6, *z), 18.2, 28, 3.0, 4.6)
    # The middle, its porch and balcony.
    mass(k, stone, trim, pane, (10, 24, -8.5, 8.5), rows + [(17.2, 21, "sq")], 4.25, 0.46, 0.6, None, 1.4, (4.4, 16.6, 0.5))
    steep((10.5, 23.5, -8, 8), 22, 31, 3.4, 5)
    F = facing(24, 0, 1, 0)
    k.box(trim, (13, 0.6, 3.4), (0, 4.6, 1.7), F)
    rail(k, trim, F, -6.4, 6.4, 5.2, 1.0, d=0.8, step=3.2)
    for s in (-5.8, -2, 2, 5.8):
        k.column(trim, F, s, 2.8, 0, 4.6, 0.42, 10)
        k.column(trim, F, s, 0.7, 5.2, 16.8, 0.5, 10)
    for i in range(5):
        k.box(trim, (12 + i * 1.0, 0.3 * (5 - i) / 2, 0.5), (0, 0, 3.6 + i * 0.5), F)
    # The turret.
    x = 13
    k.box(stone, (7.4, 5.5, 7.4), (x, 29.5, 0))
    for ax, az in SIDES:
        T = facing(x + ax * 3.7, az * 3.7, ax, az)
        dial(k, T, 0, 33, 1.5)
        k.arch(trim, T, -3.7, 3.7, 35, 42, 0, 1.5, 38.6, 35.4, 0.8, 8, (0.35, 0.3), None)
        for e in (-1, 1):
            k.column(trim, T, e * 2.6, 0.35, 35.2, 41.4, 0.32, 8)
        ledge(k, trim, T, -4.4, 4.4, 34.6, 0.6, 0.8)
        ledge(k, trim, T, -4.4, 4.4, 41.6, 0.7, 0.8)
    k.turned(copper, [(5.0, 42.3), (4.3, 43.6), (3.0, 45), (2.2, 47), (2.0, 48), (2.0, 50.4), (2.4, 50.7), (1.4, 52), (0.5, 53.2), (0.12, 54), (0.08, 60)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    flagpole(k, (x, 58, 0), 6, QUEBEC, True)
    return k.node("city-hall-montreal", 7.0, 0.45, 12)


def bonsecours():
    # Bonsecours Market, 1847: a hundred and sixty metres of grey stone along rue Saint-Paul, a Greek porch and a silver dome in the middle.
    k = Kit()
    stone, trim, pane, tin, roof = tone("bm_stone", 0xB4B1A6), tone("bm_trim", 0xD3CFC2), glass(0x3C464E), tone("bm_tin", 0xC5CCD0, 0.42, 0.45), tone("bm_roof", 0x9AA3A6, 0.6)
    rows = [(-3, 0, "blank"), (0, 4.6, "door"), (4.6, 9.8, "sq")]
    for e in (-1, 1):
        a, b = sorted((e * 11, e * 64))
        mass(k, stone, trim, pane, (-10, 9, a, b), rows, 4.4, 0.42, 0.45, None, 0.9)
        hipped(k, roof, (-10.8, 9.8, a - 0.8, b + 0.8), 10.4, 14, 6)
        a, b = sorted((e * 63, e * 82))
        mass(k, stone, trim, pane, (-12, 11, a, b), rows, 4.4, 0.42, 0.45, None, 0.9, (0.3, 9.6, 0.4))
        hipped(k, roof, (-12.8, 11.8, a - 0.8, b + 0.8), 10.4, 14.8, 6)
        for z in (24, 44):
            k.box(stone, (2, 4.4, 1.6), (0, 11.4, e * z))
    mass(k, stone, trim, pane, (-13, 12, -11, 11), rows + [(9.8, 14, "sq")], 4.4, 0.42, 0.45, tin, 1.2)
    for q in (1, -1):
        F = facing(12 if q > 0 else -13, 0, q, 0)
        portico(k, trim, F, 9.6, 4.4, 1.0, 11.4, 6, 0.62, 1.7, 5, 3.4, trim)
    # The drum and the dome.
    k.box(stone, (17, 4.6, 17), (-0.5, 14.4, 0))
    drum(k, stone, trim, pane, (-0.5, 0), 7.6, 19, 25.4, 12)
    cupola(k, tin, (-0.5, 0), 7.9, 26, 8.2, 16, tone("bm_seam", 0xAEB6BA, 0.5, 0.4), 4.6, tin, 32)
    flagpole(k, (-0.5, 38, 0), 5, QUEBEC, True)
    return k.node("bonsecours-market", 7.0, 0.45, 12)


def chapel():
    # Notre-Dame-de-Bon-Secours, the sailors' church: a grey gable with a copper steeple between two turrets; behind, the Virgin with her arms out to the port.
    k = Kit()
    stone, trim, pane, copper, roof = tone("bs_stone", 0xA8A498), tone("bs_trim", 0xD0CBBD), glass(0x3C464E), tone("bs_copper", 0x5FA08C, 0.7), tone("bs_roof", 0x868C8C, 0.7)
    z0, z1, m = -12, 8.6, -1.7
    mass(k, stone, trim, pane, (-18, 18, z0, z1), [(0, 11, "blank")], 5, crown=0.6)
    gable(k, roof, (-18, 18, z0 - 0.4, z1 + 0.4), 11.5, 19, stone)
    for e in (-1, 1):
        F = facing(0, m + e * 10.3, 0, e)
        for i in range(6):
            laid(k, trim, F, -16.2 + i * 5.6, -12.2 + i * 5.6, 2.4, 9.4, -14.2 + i * 5.6, 1.1, 7, 3.2, 0.4, 8, (0.2, 0.15), pane)
    F = facing(18, m, 1, 0)
    k.poly(stone, F(-10.6, 0, 0.3), F(10.6, 0, 0.3), F(10.6, 12, 0.3), F(0, 20, 0.3), F(-10.6, 12, 0.3))
    for s, half, y1 in ((0, 1.6, 6.4), (-6.4, 1.1, 5), (6.4, 1.1, 5)):
        laid(k, trim, F, s - half - 0.8, s + half + 0.8, 0, y1 + 0.9, s, half, y1 - half, 0.1, 0.7, 8, (0.3, 0.25), tone("bs_door", 0x4F6B4A), lift=-0.3)
    for s in (-5, 0, 5):
        laid(k, trim, F, s - 1.9, s + 1.9, 8, 13.4, s, 1.1, 11.4, 8.6, 0.6, 8, (0.25, 0.2), pane, lift=-0.3)
    k.poly(pane, *disc(F, 1.2, 0.45, 0, 16, 14))
    k.grid(trim, [disc(F, r, d, 0, 16, 14) for r, d in ((1.5, 0.3), (1.5, 0.6), (1.2, 0.6))], True, 25)
    for e in (-1, 1):
        for q in (-1, 1):
            k.pipe(trim, [F(0, 20.4, 0.4), F(q * 11, 12, 0.4)], 0.3, 4)
        x, _, z = F(e * 9.4, 0, -1.4)
        k.box(stone, (3.6, 15, 3.6), (x, 0, z))
        k.box(trim, (4.2, 0.5, 4.2), (x, 15, z))
        k.turned(copper, [(1.7, 15.5), (1.7, 18.5), (2.1, 18.7), (1.5, 20), (0.6, 22), (0.1, 25)], 8, (x, 0, z), angle=20)
    x = 15
    k.box(stone, (5, 8, 5), (x, 14.5, m))
    k.box(trim, (5.8, 0.6, 5.8), (x, 22.5, m))
    k.turned(copper, [(2.3, 23), (2.3, 27.4), (2.9, 27.8), (2.0, 29), (1.4, 30), (1.4, 32.4), (1.8, 32.7), (0.9, 35), (0.1, 41)], 8, (x, 0, m), angle=20)
    # The lookout behind and the statue on it.
    mass(k, stone, trim, pane, (-20, -10, -8, 5), [(0, 11, "blank"), (11, 20, "arch")], 4.4, 0.42, 0.45, roof, 1.0)
    k.turned(copper, [(3.0, 20.6), (3.0, 23), (3.4, 23.4), (2.2, 24.6), (1.3, 25)], 12, (-15, 0, m), angle=20)
    statue(k, tone("bs_virgin", 0x7FB09E, 0.65), (-15, 25, m), 9, math.atan2(0, -1))
    for e in (-1, 1):
        k.pipe(tone("bs_virgin", 0x7FB09E, 0.65), [(-15, 31.4, m + e * 0.7), (-15.6, 31.0, m + e * 2.6), (-15.9, 31.4, m + e * 3.2)], [0.5, 0.34, 0.16], 6)
    return k.node("bon-secours-chapel", 6.0, 0.45, 12)


def stadium():
    # The Olympic Stadium, 1976: thirty-four concrete ribs round an oval, and a tower of 165 m leaning over it on cables. x away from the tower.
    k = Kit()
    shell, rib, pane, roof, cable, dark = tone("os_shell", 0xD9D6CC), tone("os_rib", 0xE6E3DA), glass(0x3A4650), tone("os_roof", 0xEDEEEA, 0.6), tone("os_cable", 0xB9BCBC, 0.5, 0.3), tone("os_dark", 0x5A5852)
    A, B = 148, 129
    n = 34

    def ring(q, y, c=0.0, m=72):
        return [(c + math.cos(TAU * i / m) * A * q, y, math.sin(TAU * i / m) * B * q) for i in range(m)]
    # The bowl: stands behind glass at the foot, the great ring sloping up and in over them.
    k.grid(pane, [ring(0.93, 0), ring(0.93, 7)], True, 40)
    k.grid(dark, [ring(0.93, 7), ring(0.985, 9)], True, 40)
    k.grid(shell, [ring(0.985, 9), ring(1.0, 13), ring(0.985, 19), ring(0.93, 29), ring(0.83, 39), ring(0.70, 46.5), ring(0.58, 50)], True, 60)
    # Rows of long lights in the shell.
    for q0, y0, q1, y1 in ((0.958, 25.4, 0.944, 27.8), (0.872, 36.0, 0.85, 38.0)):
        k.grid(pane, [[(x * 1.004, y + 0.15, z * 1.004) for x, y, z in ring(q, h)] for q, h in ((q0, y0), (q1, y1))], True, 40)
    for i in range(n):
        t = TAU * (i + 0.5) / n
        c, s = math.cos(t), math.sin(t)
        if c < -0.93:
            continue
        line = [(1.05, 0), (1.0, 8), (1.012, 14), (0.995, 20), (0.94, 30), (0.84, 40), (0.71, 47.4), (0.58, 51)]
        k.pipe(rib, [(c * A * q, y, s * B * q) for q, y in line], [2.3, 1.7, 1.6, 1.5, 1.35, 1.2, 1.1, 1.0], 6, angle=40)
    k.grid(rib, [ring(0.60, 50), ring(0.60, 53), ring(0.55, 53.5), ring(0.55, 50.5)], True, 25)
    # The cloth roof, sagging between the cables' ends.
    k.grid(roof, [ring(0.56, 52), ring(0.42, 55), ring(0.24, 57), ring(0.02, 58)], True, 60, caps=True)
    # The tower: three-sided, its foot spread wide, curving up over the bowl; windows down its back.
    def spine(t):
        x = -214 + 62 * t + 96 * t ** 2.1
        y = 165 * math.sin(t * math.pi / 2) ** 0.92
        return x, y
    rows = []
    m = 18
    for j in range(m + 1):
        t = j / m
        x, y = spine(t)
        wide = mix(37, 15.5, min(1, t * 1.5) ** 0.7) + (6 if t > 0.86 else 0) * (t - 0.86) / 0.14
        thick = mix(46, 15, min(1, t * 1.25) ** 0.6)
        rows.append([(x + thick * 0.55, y - thick * 0.1, 0), (x + thick * 0.2, y, wide * 0.62), (x - thick * 0.45, y + 1, wide), (x - thick * 0.5, y + 1.6, wide * 0.5), (x - thick * 0.5, y + 1.6, -wide * 0.5), (x - thick * 0.45, y + 1, -wide), (x + thick * 0.2, y, -wide * 0.62)])
    rows[0] = [(x, 0 if i else 0, z) for i, (x, y, z) in enumerate(rows[0])]
    k.grid(shell, rows, True, 40, caps=True)
    for j in range(5, m - 1):
        a, b = rows[j], rows[j + 1]
        for u0, u1 in ((0.08, 0.46), (0.54, 0.92)):
            p = [tuple(mix(mix(a[3][i], a[4][i], u), mix(b[3][i], b[4][i], u), v) + (-0.25 if i == 0 else 0.25 if i == 1 else 0) for i in range(3)) for u, v in ((u0, 0.1), (u1, 0.1), (u1, 0.8), (u0, 0.8))]
            k.poly(pane, *p)
    # The lookout at the top and the cables down to the roof.
    x, y = spine(1.0)
    k.box(shell, (26, 7, 37), (x + 2, y - 3, 0))
    k.box(pane, (26.6, 2.6, 37.6), (x + 2, y - 0.4, 0))
    for i in range(13):
        for e in (-1, 1):
            u = (i + 0.5) / 13
            t = math.pi * u
            q = 0.44 if i % 2 else 0.26
            k.pipe(cable, [(x + 10 - u * 14, y - 3, e * 9), (-math.cos(t) * A * q, 55.4 if i % 2 else 57, e * math.sin(t) * B * q)], 0.22, 3, caps=False)
    return k.node("olympic-stadium-montreal", 10.0, 0.45, 10, broad=True)


def ico(n):
    """The points and edges of a sphere split from twenty triangles, each side in n."""
    g = (1 + 5 ** 0.5) / 2
    V = [(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)]
    T = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    seen = {}
    for a, b, c in T:
        at = {}
        for i in range(n + 1):
            for j in range(n + 1 - i):
                p = [(V[a][q] * (n - i - j) + V[b][q] * i + V[c][q] * j) / n for q in range(3)]
                r = math.hypot(*p)
                at[i, j] = tuple(round(v / r, 5) for v in p)
        for (i, j), p in at.items():
            for d in ((1, 0), (0, 1), (-1, 1)):
                q = at.get((i + d[0], j + d[1]))
                if q:
                    seen[tuple(sorted((p, q)))] = 1
    return list(seen)


def biosphere():
    # The Biosphere, 1967: Fuller's dome of steel tubes, 76 m across, the museum's platforms standing inside it.
    k = Kit()
    steel, floor, pane, leg = tone("bi_steel", 0xC9CFD2, 0.45, 0.3), tone("bi_floor", 0xE3E3DE), glass(0x4A5C68), tone("bi_leg", 0x8D9498, 0.6, 0.2)
    R, cy = 38, 23.5
    for a, b in ico(9):
        p, q = ((v[0] * R, v[1] * R + cy, v[2] * R) for v in (a, b))
        if max(p[1], q[1]) > 0.4:
            k.pipe(steel, [p, q], 0.17, 3, caps=False)
    # An inner net, a little finer to the eye: hexagons' worth of short bars.
    for a, b in ico(6):
        p, q = ((v[0] * (R - 1.4), v[1] * (R - 1.4) + cy, v[2] * (R - 1.4)) for v in (a, b))
        if max(p[1], q[1]) > 0.4:
            k.pipe(steel, [p, q], 0.09, 3, caps=False)
    for x, z, w, d, y0, y1 in ((-4, -8, 26, 17, 5, 9), (6, 9, 30, 13, 9, 13), (-6, 2, 17, 26, 14, 18), (3, -5, 14, 14, 22, 26)):
        k.box(floor, (w, 0.9, d), (x, y0, z))
        k.box(pane, (w - 2, y1 - y0 - 1.6, d - 2), (x, y0 + 0.9, z))
        k.box(floor, (w, 0.8, d), (x, y1 - 0.7, z))
        for a in (-1, 1):
            for b in (-1, 1):
                k.pipe(leg, [(x + a * (w / 2 - 2), 0, z + b * (d / 2 - 2)), (x + a * (w / 2 - 2), y0, z + b * (d / 2 - 2))], 0.5, 6)
    k.box(floor, (5, 27, 5), (-1, 0, 0))
    k.box(tone("bi_pave", 0xB9B4A8), (12, 0.3, 9), (36, 0, 0))
    return k.node("biosphere-montreal", 6.0, 0.5, 8, broad=True)


def oratory():
    # Saint Joseph's Oratory, 1924 to 1967: granite on the mountain's side, a Corinthian porch over long stairs, a copper dome 97 m up.
    k = Kit()
    stone, trim, pane, copper, roof, pave = tone("or_stone", 0xB5B2A9), tone("or_trim", 0xCBC8BE), glass(0x3A444C), tone("or_copper", 0x6FA394, 0.72), tone("or_roof", 0x7F9A90, 0.8), tone("or_pave", 0xBDB8AC)
    deep = [(-10, 0, "blank"), (0, 9, "sq"), (9, 26, "arch")]
    # The nave and the choir, the arms, the wide foot under the drum.
    mass(k, stone, trim, pane, (-52, 74, -14, 14), deep, 7, 0.36, 0.7, roof, 1.6, (0.4, 25, 0.6))
    gable(k, roof, (-52, 74, -14.6, 14.6), 27, 33, stone)
    mass(k, stone, trim, pane, (14, 56, -34, 33), deep, 7, 0.36, 0.7, roof, 1.6, (0.4, 25, 0.6))
    gable(k, roof, (22, 48, -34, 33), 27, 33, stone, "z")
    k.turned(stone, [(16, -10), (16, 24), (17, 24.6), (17, 26), (0.1, 32)], 20, (-64, 0, -2), angle=25)
    mass(k, stone, trim, pane, (15, 55, -21, 19), [(26, 37, "blank")], 7, roof=roof, crown=1.4)
    # The drum: tall lights between paired columns; the dome, ribbed, and its lantern and cross.
    drum(k, stone, trim, pane, (35, -1), 17.6, 37, 51, 16)
    k.turned(trim, [(18.8, 51.6), (18.0, 53.4), (17.2, 54)], 32, (35, 0, -1), angle=25)
    cupola(k, copper, (35, -1), 17.4, 54, 21, 16, tone("or_rib", 0x86B4A6, 0.7), 9, copper, 40, 1.0, 0.44)
    gold = tone("or_cross", 0xD9C89A, 0.5, 0.3)
    k.box(gold, (0.35, 5, 0.35), (35, 83.4, -1))
    k.box(gold, (0.35, 0.35, 2.8), (35, 86.4, -1))
    # The porch.
    F = facing(74, 0, 1, 0)
    k.box(stone, (30, 14, 9), (0, -10, 4.5), F)
    for i in range(6):
        k.column(trim, F, -11.8 + i * 4.72, 7.0, 4, 21, 0.95, 14)
    k.box(trim, (28, 3, 9), (0, 21, 4.4), F)
    k.box(trim, (29.4, 0.6, 10), (0, 24, 4.8), F)
    k.poly(stone, F(-14, 24.6, 9), F(14, 24.6, 9), F(0, 31.4, 9))
    gable(k, roof, (74, 83.6, -14.6, 14.6), 24.6, 32.2, trim)
    for s in (-7, 0, 7):
        laid(k, trim, F, s - 2.6, s + 2.6, 4, 15, s, 1.5, 11, 4.1, 0.8, 8, (0.35, 0.25), tone("or_door", 0x4A3B30))
    # Stairs in flights down the hill, terraces and their rails.
    x, y = 83.0, 4.0
    for f in range(4):
        for i in range(10):
            y -= 0.34
            k.box(trim if i % 2 else pave, (0.62, y + 26, 22 + f * 3), (x + 0.31, -26, 0))
            x += 0.62
        k.box(pave, (4.4, y + 26, 26 + f * 3), (x + 2.2, -26, 0))
        for e in (-1, 1):
            k.box(stone, (10.6, 4.6 + 20, 1.2), (x - 1.0, y - 20.6, e * (12.4 + f * 1.5)))
        x += 4.4
    return k.node("saint-josephs-oratory", 9.0, 0.45, 12, broad=True)


HABITAT = [(-80, 1), (-102, 0), (-113, 17), (-131, 15), (-141, 11), (-143, -5), (-133, -15), (-121, -26), (-109, -31), (-109, -43), (-98, -45), (-79, -44), (-79, -29), (-64, -17), (-50, -10), (-43, -1), (-25, -10), (-13, -20), (4, -35), (29, -40), (44, -28), (60, -16), (80, -10), (98, -26), (120, -20), (140, -8), (138, 8), (112, 10), (96, 16), (70, 4), (40, 4), (0, 2), (-43, 3)]


def habitat():
    # Habitat 67: concrete boxes, each somebody's home and the next one's garden, heaped in three hills eleven storeys high.
    k = Kit()
    rnd = random.Random(67)
    faces = [tone("hb_%d" % i, c) for i, c in enumerate((0xC4B7A1, 0xBBAE98, 0xCDC1AC))]
    pane, rim, green, core = glass(0x3B4650), tone("hb_rim", 0xD6CBB6), tone("hb_green", 0x6F8F4C), tone("hb_core", 0xA99D89)
    W, D, H = 11.4, 5.4, 3.15
    peaks = [(-98, -14, 40), (-4, -14, 42), (92, -6, 40)]
    n = 0
    for level in range(11):
        for px, pz, reach in peaks:
            r = reach * (1 - (level / 11.6) ** 1.15)
            for i in range(-5, 6):
                for j in range(-6, 7):
                    x, z = px + i * W * 0.82 + (level % 2) * W * 0.41, pz + j * D * 1.42 + (level // 2 % 2) * D * 0.7
                    if math.hypot((x - px) / 1.18, (z - pz) / 0.92) > r + rnd.uniform(-5, 3) or rnd.random() < 0.16 or z > 22 - level * 1.1:
                        continue
                    # (Those buried in the heap aren't made.)
                    if level < 9 and math.hypot((x - px) / 1.18, (z - pz) / 0.92) < r - 14:
                        continue
                    turn = (i + j + level) % 2
                    w, d = (W, D) if turn else (D, W)
                    y = level * H
                    m = faces[rnd.randrange(3)]
                    k.box(m, (w, H, d), (x, y, z))
                    n += 1
                    for ax, az in SIDES:
                        half = (d if ax else w) / 2
                        F = facing(x + ax * w / 2, z + az * d / 2, ax, az)
                        long = half > 4
                        if rnd.random() < 0.72:
                            s = rnd.uniform(-half * 0.45, half * 0.45) if long else 0
                            q = 1.5 if long else half * 0.62
                            k.poly(pane, F(s - q, y + 0.7, 0.04), F(s + q, y + 0.7, 0.04), F(s + q, y + 2.5, 0.04), F(s - q, y + 2.5, 0.04))
                            for v in (2.5,):
                                k.box(rim, (2 * q + 0.3, 0.16, 0.3), (s, y + v, 0.08), F)
                    # Its roof is a garden: a parapet, something green.
                    if rnd.random() < 0.5:
                        k.box(rim, (w, 0.75, 0.2), (x, y + H, z + d / 2 - 0.1))
                        k.box(rim, (0.2, 0.75, d), (x + w / 2 - 0.1, y + H, z))
                    if rnd.random() < 0.22:
                        k.ball(green, 0.8, (x + rnd.uniform(-1, 1), y + H + 0.5, z), (1.3, 0.8, 1.0), 7, 5)
    # The lifts' towers and the covered streets in the air.
    for px, pz, _ in peaks:
        k.box(core, (6, 38, 6), (px, 0, pz + 2))
    for a, b in zip(peaks, peaks[1:]):
        for y in (12.6, 25):
            k.box(rim, (b[0] - a[0] - 30, 0.5, 3), ((a[0] + b[0]) / 2, y, -9))
            k.box(pane, (b[0] - a[0] - 30, 2.2, 2.4), ((a[0] + b[0]) / 2, y + 0.5, -9))
        for i in range(4):
            x = mix(a[0] + 20, b[0] - 20, (i + 0.5) / 4)
            k.box(core, (1.6, 25, 3), (x, 0, -9))
    return k.node("habitat-67", 5.0, 0.45, 10, broad=True)


def place_ville_marie():
    # Place Ville Marie, 1962: a cross of aluminium and glass 188 m high.
    k = Kit()
    skin, pane, dark, base = tone("pv_skin", 0xC3C8CA, 0.5, 0.25), glass(0x4A5A66), tone("pv_dark", 0x4A5054, 0.6), tone("pv_base", 0xCFC9BC)
    plan = ccw([(10, -43), (13, -12), (43, -12), (43, 12), (13, 12), (11, 43), (-11, 43), (-13, 12), (-43, 12), (-43, -12), (-13, -12), (-11, -43)])
    prism(k, dark, out_of(plan, -1.6), 0, 14)
    for F, h in walls(plan):
        n = max(1, round(2 * h / 7))
        for i in range(n + 1):
            k.box(skin, (1.0, 14, 1.0), (-h + 2 * h * i / n, 0, -0.6), F)
    for y0, y1 in ((14, 66), (70, 124), (128, 174)):
        banded(k, skin, pane, plan, y0, y1, 4.0, 0.36, 0.22)
        fins(k, skin, plan, y0, y1, 6.4, 0.3, 0.5)
    for y in (66, 124):
        prism(k, dark, out_of(plan, -0.5), y, y + 4)
    prism(k, dark, out_of(plan, -0.5), 174, 180)
    prism(k, skin, plan, 180, 182.4)
    k.box(dark, (24, 6, 24), (0, 182.4, 0))
    # The bank halls in the corners of the cross and the plaza's edge.
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(pane, (28, 7, 28), (a * 29, 0, b * 29))
            k.box(skin, (30, 1.4, 30), (a * 29, 7, b * 29))
    return k.node("place-ville-marie", 9.0, 0.45, 10, broad=True)


def sun_life():
    # The Sun Life Building, 1931: white granite, colonnades round its foot and again under each step, 122 m.
    k = Kit()
    stone, trim, pane, roof = tone("sl_stone", 0xCFCCC2), tone("sl_trim", 0xE0DDD4), glass(0x46525C), tone("sl_roof", 0xA9A69C)
    mass(k, stone, trim, pane, (-63, 63, -32, 31), [(0, 5, "blank"), (5, 11.5, "door"), (11.5, 17, "sq"), (17, 22.5, "sq"), (22.5, 28, "sq")], 5.25, 0.5, 0.6, roof, 1.6, lintels=False)
    for ax, az in SIDES:
        F = facing(ax * 63, -0.5 + az * 31.5, ax, az)
        h = 31.5 if ax else 63
        n = 9 if ax else 19
        for i in range(n):
            s = (i - (n - 1) / 2) * 5.25
            if abs(s) < h - 6:
                k.column(trim, F, s, 1.3, 5.4, 26, 0.85, 9)
        k.box(trim, (2 * h - 10, 2, 2.6), (0, 26, 1.2), F)
        k.box(stone, (2 * h - 10, 5.2, 2.8), (0, 0, 1.3), F)
    mass(k, stone, trim, pane, (-47, 47, -28.5, 27.5), [(28, 33, "sq"), (33, 38, "sq"), (38, 43, "sq")], 4.6, 0.5, 0.5, roof, 1.2, lintels=False)
    mass(k, stone, trim, pane, (-38, 38, -27, 25), [(43 + i * 4.23, 43 + (i + 1) * 4.23, "sq") for i in range(13)], 4.3, 0.5, 0.45, roof, 1.5, (43, 97, 0.35), lintels=False)
    mass(k, stone, trim, pane, (-29, 29, -20, 19), [(98, 103, "sq"), (103, 111, "sq")], 4.4, 0.5, 0.5, roof, 1.5, lintels=False)
    for ax, az in SIDES:
        F = facing(ax * 29, -0.5 + az * 19.5, ax, az)
        h = 19.5 if ax else 29
        n = 7 if ax else 11
        for i in range(n):
            k.column(trim, F, (i - (n - 1) / 2) * 4.7, 0.9, 98.6, 110, 0.7, 8)
        k.box(trim, (2 * h - 2, 1.6, 2), (0, 110, 0.9), F)
    mass(k, stone, trim, pane, (-20, 20, -11, 10), [(112, 118, "sq")], 4.4, 0.5, 0.5, roof, 1.2, lintels=False)
    F = facing(63, 0, 1, 0)
    k.box(tone("sl_door", 0x7A6440, 0.5, 0.4), (4, 7, 0.4), (0, 5.4, 0.2), F)
    for i in range(6):
        k.box(trim, (16 + i, 5 * (6 - i) / 7, 0.55), (0, 0, 2.9 + i * 0.5), F)
    flagpole(k, (0, 119, 0), 11, QUEBEC, True)
    return k.node("sun-life-building", 8.0, 0.45, 12)


def windsor_station():
    # Windsor Station, 1889: rough grey limestone, round arches down the street, steep dormers, a square tower at the corner.
    k = Kit()
    stone, trim, pane, slate = tone("ws_stone", 0x9C968A), tone("ws_trim", 0xB5AFA2), glass(0x3A434B), tone("ws_slate", 0x55595C)
    rows = [(0, 6.2, "arch"), (6.2, 11, "arch"), (11, 14.8, "sq"), (14.8, 18.6, "sq")]
    for box in ((-72, 71, 25, 49), (-72, -52, 0, 25), (53, 79, -49, 28)):
        mass(k, stone, trim, pane, box, rows, 5.2, 0.54, 0.8, None, 1.2)
        hipped(k, slate, (box[0] - 0.6, box[1] + 0.6, box[2] - 0.6, box[3] + 0.6), 19.4, 26, 6.5)
    mass(k, stone, trim, pane, (-52, 53, 0, 25), [(0, 8, "sq")], 7, 0.6, 0.5, slate, 0.8)
    F = facing(0, 49, 0, 1)
    for i in range(11):
        dormer(k, trim, pane, slate, lambda s, y, d=0.0: F(s, y, d - 1.8), -62 + i * 12.4, 20, 3, 3.6, 4)
    # The great entrance under its gable.
    k.poly(stone, F(-9, 0, 1.6), F(9, 0, 1.6), F(9, 11, 1.6), F(0, 17, 1.6), F(-9, 11, 1.6))
    G = lambda s, y, d=0.0: F(s, y, d + 1.7)  # noqa: E731
    laid(k, trim, G, -6.4, 6.4, 0, 8.8, 0, 4.6, 2.6, 0.1, 0.5, 14, (0.8, 0.4), tone("ws_dark", 0x2F2E2C), lift=0.1)
    # The tower on the corner.
    x, z = 72, 42
    for i, (ax, az) in enumerate(SIDES):
        T = facing(x + ax * 8.2, z + az * 8.2, ax, az)
        front(k, stone, trim, pane, T, -8.2, 8.2, [(0, 7, "arch"), (7, 13, "arch"), (13, 18.6, "sq"), (18.6, 24, "sq"), (24, 29.4, "sq"), (29.4, 37, "arch")], 4.1, 0.48, 0.7, (0, 37, 0.4))
        k.cornice(trim, T, -9, 9, [(0, 36.6), (0.8, 37), (0.8, 37.6), (0, 38), (0, 39)], False)
        dormer(k, trim, pane, slate, T, 0, 38.4, 3.4, 4, 4)
    hipped(k, slate, (x - 8.6, x + 8.6, z - 8.6, z + 8.6), 38, 50, 8.2)
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(stone, [(1.4, 30), (1.7, 32), (1.7, 40), (0.1, 46)], 10, (x + a * 8.2, 0, z + b * 8.2), angle=20)
    return k.node("windsor-station", 7.0, 0.45, 12)


def clock_tower():
    # The Clock Tower in the Old Port, 1922: white concrete, 45 m, to the sailors lost in the Great War; a curtain wall with a smaller tower beside it.
    k = Kit()
    white, trim, dark, roof = tone("ct_white", 0xE9E5D9), tone("ct_trim", 0xF4F1E8), tone("ct_dark", 0x54584F), tone("ct_roof", 0x9FB0A6, 0.7)
    z = -9
    w = 3.4
    k.box(trim, (9, 2.4, 9), (0, 0, z))
    for ax, az in SIDES:
        T = facing(ax * w, z + az * w, ax, az)
        k.poly(white, T(-w, 2.4), T(w, 2.4), T(w, 33.6), T(-w, 33.6))
        for e in (-1, 1):
            k.box(trim, (1.1, 31, 0.4), (e * (w - 0.5), 2.4, 0.1), T)
        for y in (6, 11.4, 16.8, 22.2):
            k.box(dark, (0.8, 2.6, 0.08), (0, y, 0), T)
        dial(k, T, 0, 29.4, 2.3)
        ledge(k, trim, T, -w - 0.7, w + 0.7, 25.6, 0.5, 0.6)
        ledge(k, trim, T, -w - 1.0, w + 1.0, 33.4, 0.8, 1.0)
        S = facing(ax * 2.7, z + az * 2.7, ax, az)
        k.arch(white, S, -2.7, 2.7, 34.2, 40, 0, 1.1, 37.4, 34.8, 0.6, 8, (0.25, 0.2), dark)
        ledge(k, trim, S, -3.1, 3.1, 39.8, 0.5, 0.5)
    for a in (-1, 1):
        for b in (-1, 1):
            pinnacle(k, trim, (a * 3.3, 34.2, z + b * 3.3), 0.42, 3.2)
    k.turned(white, [(2.2, 40.2), (2.2, 42.4), (2.6, 42.6), (1.9, 43.4)], 8, (0, 0, z), turn=TAU / 16, angle=20)
    k.turned(roof, [(2.1, 43.3), (1.5, 44.8), (0.3, 45.8), (0.06, 48)], 8, (0, 0, z), turn=TAU / 16, angle=20)
    # The wall that hides the sheds, and its own little tower.
    k.box(white, (1.6, 8.6, 14), (0, 0, 1.6))
    k.box(trim, (2.2, 0.6, 14), (0, 8.6, 1.6))
    for q in (-1, 1):
        F = facing(q * 0.8, 1.6, q, 0)
        for i in range(3):
            k.arch(trim, F, -6 + i * 4, -2 + i * 4, 0.6, 7.4, -4 + i * 4, 1.2, 5, 1.2, 0.3, 8, (0.2, 0.15), white)
    k.box(white, (4.6, 14, 4.6), (0, 0, 10.6))
    k.box(trim, (5.4, 0.7, 5.4), (0, 14, 10.6))
    k.box(white, (3.4, 2.2, 3.4), (0, 14.7, 10.6))
    for a in (-1, 1):
        for b in (-1, 1):
            pinnacle(k, trim, (a * 2.1, 14.7, 10.6 + b * 2.1), 0.4, 2.8)
    return k.node("clock-tower-montreal", 5.0, 0.5, 14)


def gauchetiere():
    # 1000 De La Gauchetière, 1992: pink stone and blue glass, round corners at its foot, a copper gable on top, 205 m.
    k = Kit()
    stone, pane, copper, dark = tone("gg_stone", 0xB9AFA6), glass(0x51718A), tone("gg_copper", 0x6FA092, 0.7), tone("gg_dark", 0x4C4F52)
    X, Z = 24, 21
    plan = ccw([(X, -Z + 5), (X, Z - 5), (X - 5, Z - 5), (X - 5, Z), (-X + 5, Z), (-X + 5, Z - 5), (-X, Z - 5), (-X, -Z + 5), (-X + 5, -Z + 5), (-X + 5, -Z), (X - 5, -Z), (X - 5, -Z + 5)])
    # The foot: a glazed hall with a round pavilion at each corner under a copper cap.
    mass(k, stone, stone, pane, (-46, 47, -37, 37), [(0, 6, "door"), (6, 12, "sq"), (12, 18, "sq")], 6.2, 0.66, 0.5, tone("gg_deck", 0x9A958C), 1.4)
    for a in (-1, 1):
        for b in (-1, 1):
            at = (0.5 + a * 43, b * 36)
            drum(k, stone, stone, pane, at, 8, 0, 21, 10)
            cupola(k, copper, at, 8.2, 21.6, 4.6, 0, None, 2.4, copper, 24)
    banded(k, stone, pane, plan, 19, 176, 3.95, 0.34, 0.2)
    for ax, az in SIDES:
        h = (Z - 5) if ax else (X - 5)
        F = facing(ax * X, az * Z, ax, az)
        for s in (-h * 0.62, 0, h * 0.62) if ax else (-h * 0.66, -h * 0.22, h * 0.22, h * 0.66):
            k.box(stone, (1.4, 157, 0.7), (s, 19, 0.2), F)
        k.box(pane, (h * 0.5, 130, 0.5), (0, 34, 0.1), F)
    inner = [(x * 0.86, z * 0.86) for x, z in plan]
    banded(k, stone, pane, inner, 176, 188, 4, 0.34, 0.2)
    # The roof: gables to all four sides, green, a spine of stone between.
    x, z = X * 0.88, Z * 0.88
    for ax, az in SIDES:
        F = facing(ax * x, az * z, ax, az)
        h, d = (z, x) if ax else (x, z)
        k.poly(pane, F(-h * 0.8, 188), F(h * 0.8, 188), F(0, 203))
        for e in (-1, 1):
            k.add(copper, [F(e * h * 0.95, 186.6, 0.6), F(0, 204.6, 0.6), F(0, 204.6, -d), F(e * h * 0.95, 186.6, -d)], [(0, 1, 2, 3)])
            k.pipe(stone, [F(e * h * 0.95, 186.6, 0.6), F(0, 204.6, 0.6)], 0.6, 4)
    k.pipe(copper, [(0, 204, 0), (0, 212, 0)], [0.5, 0.1], 6)
    return k.node("mille-de-la-gauchetiere", 8.0, 0.45, 12)


def aldred():
    # The Aldred Building, 1931: limestone stepping back floor after floor over Place d'Armes, 97 m.
    k = Kit()
    stone, trim, pane, metal = tone("al_stone", 0xC6BCA6), tone("al_trim", 0xDAD2BF), glass(0x46525A), tone("al_metal", 0x9FA8A6, 0.5, 0.4)

    def block_(box, y0, y1, floor=3.7, crown=1.4):
        x0, x1, z0, z1 = box
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            n = max(2, round(2 * h / 3.1))
            m = max(1, round((y1 - y0) / floor))
            k.panels(stone, lambda u, v, d, F=F, h=h: F(mix(-h, h, u), mix(y0, y1, v), d), n, m, (0.24, 0.22), 0.45, pane)
            for i in range(n + 1):
                k.box(trim, (0.55, y1 - y0 + crown, 0.6), (mix(-h, h, i / n), y0, 0.1), F)
            k.box(metal, (2 * h, 0.5, 0.5), (0, y1 + 0.1, 0.05), F)
        k.poly(metal, (x0, y1 + 0.2, z0), (x1, y1 + 0.2, z0), (x1, y1 + 0.2, z1), (x0, y1 + 0.2, z1))
    k.box(trim, (52, 5.6, 26), (0, 0, 0))
    F = facing(26, 0, 1, 0)
    for s in (-7, 0, 7):
        k.box(pane, (4, 4.4, 0.3), (s, 0.4, 0.1), F)
    block_((-25.5, 25.5, -12.6, 12.6), 5.6, 46)
    block_((-20, 24, -11.4, 12), 46, 60)
    block_((-9, 20, -9.4, 11), 60, 74)
    block_((-6, 17, -7.4, 9.4), 74, 84)
    block_((-3, 14, -5.4, 7.6), 84, 91)
    block_((0, 11, -3, 5), 91, 96)
    k.pipe(metal, [(5.5, 96, 1), (5.5, 106, 1)], [0.35, 0.06], 6)
    return k.node("aldred-building", 6.0, 0.45, 12)


def bank_of_montreal():
    # The Bank of Montreal's head office, 1847: a Corinthian porch of six columns, a carved pediment and a low green dome behind.
    k = Kit()
    stone, trim, pane, copper, roof = tone("bk_stone", 0xB3AEA1), tone("bk_trim", 0xC8C3B6), glass(0x3B444C), tone("bk_copper", 0x7AA596, 0.72), tone("bk_roof", 0x8D8C85)
    # (Its front is -x to its outline's box: the square's side.)
    mass(k, stone, trim, pane, (-14, 11, -16, 15.6), [(0, 1.6, "blank"), (1.6, 7.6, "arch"), (7.6, 13, "sq")], 4.5, 0.42, 0.6, roof, 1.5, (1.6, 12.6, 0.4))
    F = facing(-14, -0.2, -1, 0)
    portico(k, trim, F, 10.4, 5.0, 1.6, 12.4, 6, 0.72, 2.0, 6, 4.2, trim)
    k.box(stone, (20.4, 3.2, 20.4), (-1, 14, 1.6))
    drum(k, stone, trim, pane, (-1, 1.6), 10.4, 17, 21.6, 16)
    cupola(k, copper, (-1, 1.6), 10.4, 22.2, 7.6, 20, tone("bk_rib", 0x8FB6A8, 0.7), 3.2, copper, 36)
    return k.node("bank-of-montreal", 6.0, 0.45, 12)


def christ_church():
    # Christ Church Cathedral, 1859: honey and grey Gothic, a tall spire over the crossing, buttresses and pointed lights.
    k = Kit()
    stone, trim, pane, slate, spire = tone("cc_stone", 0xB7AE9A), tone("cc_trim", 0xD9CDB0), glass(0x37424E), tone("cc_slate", 0x5E6668), tone("cc_spire", 0x8FA49A, 0.7)
    x0, x1 = -28, 29
    k.poly(stone, *[(x, 11, z) for x, z in ((x0, -5.5), (x1, -5.5), (x1, 5.5), (x0, 5.5))])
    for e in (-1, 1):
        # The aisle, its lean-to roof, the clerestory over it.
        F = facing((x0 + x1) / 2, e * 11, 0, e)
        h = (x1 - x0) / 2
        k.poly(stone, F(-h, 0), F(h, 0), F(h, 7), F(-h, 7))
        k.poly(slate, F(-h, 7), F(h, 7), F(h, 10.4, -5.5), F(-h, 10.4, -5.5))
        k.poly(stone, F(-h, 10.4, -5.5), F(h, 10.4, -5.5), F(h, 15, -5.5), F(-h, 15, -5.5))
        for i in range(8):
            s = -h + (i + 0.5) * 2 * h / 8
            lancet(k, trim, pane, F, s, 2, 4.4, 6.2, 1.1)
            lancet(k, trim, pane, F, s, 11, 12.8, 14.4, 0.9, d=-5.4)
            k.box(trim, (0.8, 7.4, 1.6), (s - h / 8, 0, 0.7), F, 0.6)
            pinnacle(k, trim, F(s - h / 8, 7.2, 0.6), 0.35, 2.4)
    for x, ax in ((x0, -1), (x1, 1)):
        F = facing(x, 0, ax, 0)
        k.poly(stone, F(-11, 0), F(11, 0), F(11, 7), F(5.5, 10.4), F(5.5, 15), F(0, 23), F(-5.5, 15), F(-5.5, 10.4), F(-11, 7))
        lancet(k, trim, pane, F, 0, 7.4, 13, 17.6, 2.8, bar=0.24)
        for q in (-8.2, 8.2):
            lancet(k, trim, pane, F, q, 2.4, 4.8, 6.6, 1.1)
        for q in (-5.8, 5.8):
            k.box(trim, (1.2, 15.6, 1.3), (q, 0, 0.4), F)
            pinnacle(k, trim, F(q, 15.6, 0.4), 0.6, 5)
    F = facing(x1, 0, 1, 0)
    for s, half in ((0, 1.7), (-3.9, 1.2), (3.9, 1.2)):
        k.box(stone, (2 * half + 1.4, 4.4, 2.6), (s, 0, 1.2), F)
        k.poly(trim, F(s - half - 0.8, 4.4, 2.6), F(s + half + 0.8, 4.4, 2.6), F(s, 4.4 + half * 1.9, 2.6))
        for e in (-1, 1):
            k.poly(slate, F(s + e * (half + 0.8), 4.4, 2.7), F(s, 4.4 + half * 1.9, 2.7), F(s, 4.4 + half * 1.9, 0), F(s + e * (half + 0.8), 4.4, 0))
        lancet(k, trim, tone("cc_door", 0x7A3328), F, s, 0.2, 2.4, 4.2, half * 0.8, d=2.6)
    gable(k, slate, (x0, x1, -6, 6), 15, 23.4, stone)
    # The arms and the tower between them.
    for e in (-1, 1):
        z = sorted((0, e * 16))
        mass(k, stone, trim, pane, (-14.6, -5.4, *z), [(0, 14.6, "blank")], 4, crown=0)
        gable(k, slate, (-15, -5, *z), 14.6, 22, stone, "z")
        lancet(k, trim, pane, facing(-10, e * 16, 0, e), 0, 5, 11, 15.6, 2.4, bar=0.22)
    for ax, az in SIDES:
        T = facing(-10 + ax * 4.8, az * 4.8, ax, az)
        k.poly(stone, T(-4.8, 14), T(4.8, 14), T(4.8, 35), T(-4.8, 35))
        for q in (-1.9, 1.9):
            lancet(k, trim, tone("cc_dark", 0x45423C), T, q, 24, 29, 32.4, 1.1)
        for e in (-1, 1):
            k.box(trim, (1.2, 22, 0.6), (e * 4.3, 14, 0.1), T)
        ledge(k, trim, T, -5.2, 5.2, 34.4, 0.7, 0.6)
        k.box(trim, (9.6, 1.3, 0.5), (0, 35, 0), T)
    for a in (-1, 1):
        for b in (-1, 1):
            pinnacle(k, trim, (-10 + a * 4.7, 35, b * 4.7), 0.8, 8)
    k.turned(spire, [(4.6, 35.4), (2.6, 50), (2.75, 50.4), (0.12, 69)], 8, (-10, 0, 0), turn=TAU / 16, angle=20)
    k.pipe(spire, [(-10, 69, 0), (-10, 72, 0)], 0.08, 4)
    return k.node("christ-church-montreal", 6.0, 0.45, 12)


def marie_reine():
    # Mary, Queen of the World, 1894: St Peter's at a third of the size; grey stone, a green dome 77 m up, thirteen patron saints along its front.
    k = Kit()
    stone, trim, pane, copper, roof, bronze = tone("mr_stone", 0xB7B2A5), tone("mr_trim", 0xCBC6B9), glass(0x3A434B), tone("mr_copper", 0x5F9C88, 0.7), tone("mr_roof", 0x7F938A, 0.8), tone("mr_bronze", 0x6FA592, 0.65)
    rows = [(0, 4.4, "sq"), (4.4, 15.6, "arch"), (15.6, 20, "sq")]
    # (Its front looks along +x: outline turned a quarter from the map's box.)
    mass(k, stone, trim, pane, (-58, 48, -16, 16), [(0, 5, "sq"), (5, 18, "arch")], 6, 0.4, 0.6, roof, 1.4, (0.3, 17.6, 0.45))
    gable(k, roof, (-58, 48, -16.4, 16.4), 19, 25, stone)
    mass(k, stone, trim, pane, (-26, 8, -28, 28), [(0, 5, "sq"), (5, 18, "arch")], 6, 0.4, 0.6, roof, 1.4, (0.3, 17.6, 0.45))
    gable(k, roof, (-22, 4, -28, 28), 19, 25, stone, "z")
    for e in (-1, 1):
        k.turned(stone, [(9, 0), (9, 18), (9.8, 18.4), (9.8, 19.4), (0.1, 24)], 18, (-9, 0, e * 26), angle=25)
    k.turned(stone, [(11, 0), (11, 18), (11.8, 18.4), (11.8, 19.4), (0.1, 25)], 18, (-57, 0, 0), angle=25)
    # The front: giant flat columns, the porch in the middle, the saints on top.
    mass(k, stone, trim, pane, (46, 57, -27, 26.4), rows, 5.3, 0.4, 0.7, roof, 2.2, (0.4, 15.4, 0.62))
    F = facing(57, -0.3, 1, 0)
    for s in (-7.2, -3.4, 3.4, 7.2):
        k.column(trim, F, s, 1.2, 0.8, 15.4, 0.95, 14)
    k.box(trim, (18, 4.4, 3), (0, 15.6, 1.4), F)
    k.poly(stone, F(-9.4, 20, 3), F(9.4, 20, 3), F(0, 24.4, 3))
    for e in (-1, 1):
        k.poly(trim, F(e * 9.8, 20, 3.2), F(0, 24.9, 3.2), F(0, 24.9, -2), F(e * 9.8, 20, -2))
    for s in (-5.3, 0, 5.3):
        laid(k, trim, F, s - 1.9, s + 1.9, 0.6, 9, s, 1.2, 6.4, 0.7, 0.6, 8, (0.3, 0.2), tone("mr_door", 0x4A3B30))
    for i in range(5):
        k.box(trim, (30 + i, 0.18 * (5 - i), 0.5), (0, 0, 2.8 + i * 0.5), F)
    k.box(trim, (54.6, 1.4, 1.6), (0, 21.6, -0.8), F)
    for i in range(13):
        s = (i - 6) * 4.2
        statue(k, bronze, F(s, 24.8 if abs(s) < 3 else 23, 0.2 if abs(s) > 9 else 1.4), 3.8, math.atan2(0, 1))
    # The dome on its drum, the two small ones before it.
    k.box(stone, (30, 8, 30), (-9, 18, 0))
    k.box(trim, (31.4, 0.8, 31.4), (-9, 25.6, 0))
    drum(k, stone, trim, pane, (-9, 0), 12.4, 26.4, 38.4, 16)
    k.turned(trim, [(13.4, 39), (12.6, 40.6), (12.2, 41)], 32, (-9, 0, 0), angle=25)
    cupola(k, copper, (-9, 0), 12.3, 41, 19, 16, tone("mr_rib", 0x79B09C, 0.7), 12, copper, 40, 1.0, 0.42)
    k.pipe(bronze, [(-9, 72, 0), (-9, 77, 0)], 0.12, 4)
    k.pipe(bronze, [(-9, 75.4, -1), (-9, 75.4, 1)], 0.12, 4)
    for e in (-1, 1):
        drum(k, stone, trim, pane, (9, e * 17.6), 4.4, 19, 26, 8)
        cupola(k, copper, (9, e * 17.6), 4.5, 26.6, 7, 8, tone("mr_rib", 0x79B09C, 0.7), 4.4, copper, 24)
    return k.node("mary-queen-of-the-world", 8.0, 0.45, 12)


def royal_bank():
    # 360 rue Saint-Jacques, 1928: a palace of four storeys, a tower on it, a green roof cut like a gem, 121 m.
    k = Kit()
    stone, trim, pane, copper = tone("rb_stone", 0xBDB4A2), tone("rb_trim", 0xD2CAB9), glass(0x444F58), tone("rb_copper", 0x7E9F92, 0.75)
    mass(k, stone, trim, pane, (-26, 26, -26, 26), [(0, 2, "blank"), (2, 14, "arch"), (14, 19, "sq"), (19, 24, "sq")], 5.2, 0.5, 0.7, trim, 1.8, (2, 13.6, 0.5))
    mass(k, stone, trim, pane, (-18, 20, -19, 17), [(24 + i * 3.83, 24 + (i + 1) * 3.83, "sq") for i in range(15)], 3.8, 0.46, 0.4, trim, 1.4, (24, 80, 0.3))
    mass(k, stone, trim, pane, (-14.5, 16.5, -15.5, 13.5), [(81.5, 87, "sq"), (87, 95, "arch")], 3.9, 0.46, 0.5, trim, 1.6)
    hipped(k, copper, (-13.6, 15.6, -14.6, 12.6), 96.4, 111, 11)
    mass(k, stone, trim, pane, (-3, 5, -5, 3), [(110, 116, "arch")], 2.7, 0.5, 0.3, None, 0.8)
    hipped(k, copper, (-3.4, 5.4, -5.4, 3.4), 116.6, 121, 4)
    F = facing(26, 0, 1, 0)
    k.box(tone("rb_door", 0x7A6440, 0.5, 0.4), (4.4, 8, 0.4), (0, 0.4, 0.2), F)
    return k.node("royal-bank-montreal", 7.0, 0.45, 12)


def atwater():
    # Atwater Market, 1933: long halls of buff brick with a stepped Art Deco clock tower at the end.
    k = Kit()
    brick, trim, pane, awn, roof = tone("aw_brick", 0xC2A075), tone("aw_trim", 0xDCCBA6), glass(0x424B50), tone("aw_awn", 0x8A2F2A), tone("aw_roof", 0x8C877C)
    mass(k, brick, trim, pane, (-65, 52, -18.6, 17.6), [(0, 5, "door"), (5, 11, "sq")], 5.4, 0.6, 0.4, roof, 1.6, (0, 12.4, 0.5))
    mass(k, brick, trim, pane, (-60, 48, -10, 9), [(11, 16.4, "sq")], 5.4, 0.6, 0.4, roof, 1.2, (11, 17, 0.4))
    for e in (-1, 1):
        F = facing(-6, -0.5 + e * 18.1, 0, e)
        k.add(awn, [F(-56, 4.6, 0), F(56, 4.6, 0), F(56, 3.4, 4), F(-56, 3.4, 4), F(56, 3.0, 4), F(-56, 3.0, 4)], [(0, 1, 2, 3), (3, 2, 4, 5)], 20)
        for i in range(15):
            k.pipe(trim, [F(-56 + i * 8, 0, 3.8), F(-56 + i * 8, 3.4, 3.8)], 0.1, 4)
        for i in range(14):
            for j, c in enumerate((0xD9482F, 0xE8A33A, 0x6E9B45)):
                k.box(tone("aw_veg%d" % j, c), (1.7, 0.5, 1.2), (-53.6 + i * 8 + j * 1.9, 0.8, 2.6), F)
            k.box(tone("aw_crate", 0x9A7B52), (6, 0.8, 1.4), (-51.7 + i * 8, 0, 2.6), F)
    mass(k, brick, trim, pane, (48, 65, -14, 13), [(0, 5.4, "door"), (5.4, 11, "sq"), (11, 17, "sq")], 4.6, 0.5, 0.45, roof, 1.8, (0, 18, 0.6))
    x, z = 55, -0.5
    for w, y0, y1 in ((6.6, 17, 33), (5.6, 33, 38), (4.4, 38, 42), (3.0, 42, 45)):
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            k.poly(brick, T(-w, y0), T(w, y0), T(w, y1), T(-w, y1))
            for i in range(4):
                k.box(trim, (0.8, y1 - y0 + 0.9, 0.5), (mix(-w + 0.4, w - 0.4, i / 3), y0, 0.1), T)
            if y0 == 17:
                for q in (-1, 0, 1):
                    k.box(pane, (1.5, 9, 0.12), (q * w * 0.62, 18.6, 0), T)
                dial(k, T, 0, 30, 1.9, 0.3)
        k.poly(trim, *[(x + a * w, y1, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    k.pipe(trim, [(x, 45, z), (x, 52, z)], [0.3, 0.06], 5)
    return k.node("atwater-market", 6.0, 0.45, 12)


def mount_royal_cross():
    # The cross on the mountain, 1924: 31 m of riveted steel lattice with lamps along its edges.
    k = Kit()
    steel, lamp, base = tone("mx_steel", 0xB9BEC0, 0.5, 0.4), tone("mx_lamp", 0xF6F1DC, 0.4), tone("mx_base", 0xA9A498)
    w = 1.5
    k.box(base, (7, 1.2, 7), (0, -0.6, 0))

    def lattice(a, b, along):
        n = max(1, round(math.dist(a, b) / 2.6))
        other = [(p, q) for p in (-w, w) for q in (-w, w)]
        at = (lambda t, p, q: (p, mix(a[1], b[1], t), q)) if along == "y" else (lambda t, p, q: (p, a[1] + q, mix(a[2], b[2], t)))
        for p, q in other:
            k.pipe(steel, [at(0, p, q), at(1, p, q)], 0.14, 4)
        for i in range(n):
            u, v = i / n, (i + 1) / n
            for (p, q), (r, s) in (((-w, -w), (w, -w)), ((w, -w), (w, w)), ((w, w), (-w, w)), ((-w, w), (-w, -w))):
                k.pipe(steel, [at(u, p, q), at(v, r, s)], 0.07, 3, caps=False)
                k.pipe(steel, [at(v, p, q), at(u, r, s)], 0.07, 3, caps=False)
                k.pipe(steel, [at(v, p, q), at(v, r, s)], 0.08, 3, caps=False)
            for p in (-w - 0.1, w + 0.1):
                for q in (-w, w):
                    k.ball(lamp, 0.2, at((u + v) / 2, p, q), segs=6, rings=4)
    lattice((0, 0.4, 0), (0, 31, 0), "y")
    for e in (-1, 1):
        lattice((0, 22.6, e * w), (0, 22.6, e * 5.6), "z")
    return k.node("mount-royal-cross", 3.0, 0.5, 10)


BUILD = {
    "notre-dame-montreal": notre_dame, "city-hall-montreal": city_hall, "bonsecours-market": bonsecours, "bon-secours-chapel": chapel, "olympic-stadium-montreal": stadium,
    "biosphere-montreal": biosphere, "saint-josephs-oratory": oratory, "habitat-67": habitat, "place-ville-marie": place_ville_marie, "sun-life-building": sun_life,
    "windsor-station": windsor_station, "clock-tower-montreal": clock_tower, "mille-de-la-gauchetiere": gauchetiere, "aldred-building": aldred, "bank-of-montreal": bank_of_montreal,
    "christ-church-montreal": christ_church, "mary-queen-of-the-world": marie_reine, "royal-bank-montreal": royal_bank, "atwater-market": atwater, "mount-royal-cross": mount_royal_cross,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])
