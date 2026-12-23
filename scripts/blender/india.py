"""Mumbai's and Delhi's best-known buildings for City Drive, one file each, which stand wherever a place
is built round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped
buildings each takes the place of).

    ~/bl/bin/python scripts/blender/india.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402


def stone(name, tone, rough=0.92):
    return mat("in_" + name, tone, rough)


def marble():
    return stone("marble", 0xF1ECE2, 0.6)


def red():
    return stone("red", 0xA8523A)


def shadow():
    return mat("in_shadow", 0x2B2521, 0.95)


def gold():
    return mat("in_gold", 0xD2A544, 0.3, 0.7)


def pointed(s, half, y0, spring, rise, n=6):
    """The outline of a Mughal arch: straight up, then two flat curves that meet in a point."""
    top = math.radians(66)
    left = [(s - half * (math.cos(i / n * top) - math.cos(top)) / (1 - math.cos(top)), spring + rise * math.sin(i / n * top) / math.sin(top)) for i in range(n)]
    return [(s - half, y0)] + left + [(s, spring + rise)] + [(2 * s - a, b) for a, b in reversed(left)] + [(s + half, y0)]


def recess(k, m, back, F, s0, s1, y0, y1, s, half, spring, rise, deep=1.0, foot=None):
    """A wall from s0 to s1 with one pointed opening in it, closed at the back."""
    foot = y0 if foot is None else foot
    line = pointed(s, half, foot, spring, rise)
    head = line[1:-1]
    for a, b in ((s0, s - half), (s + half, s1)):
        if b - a > 1e-3:
            k.poly(m, F(a, y0), F(b, y0), F(b, y1), F(a, y1))
    if foot > y0 + 1e-3:
        k.poly(m, F(s - half, y0), F(s + half, y0), F(s + half, foot), F(s - half, foot))
    k.grid(m, [[F(a, b) for a, b in head], [F(a, y1) for a, b in head]])
    k.grid(m, [[F(a, b) for a, b in line], [F(a, b, -deep) for a, b in line]], angle=40)
    if back:
        k.poly(back, *[F(a, b, -deep) for a, b in line])


def niches(k, m, back, F, s0, s1, y0, y1, n, fill=0.62, deep=0.5, sill=0.1):
    """A row of n pointed niches or windows."""
    w = (s1 - s0) / n
    h = y1 - y0
    for i in range(n):
        a = s0 + i * w
        half = w * fill / 2
        rise = min(half * 1.05, h * 0.3)
        recess(k, m, back, F, a, a + w, y0, y1, a + w / 2, half, y0 + h * 0.88 - rise, rise, deep, y0 + h * sill)


def dome(k, m, at, r, high, bulge=1.09, neck=0.12, n=24, tip=None, spike=None):
    """A bulbous dome of radius r at its foot, `high` to its shoulder's end, and its finial."""
    x, y, z = at
    d = high * neck
    prof = [(r * 0.97, 0), (r * 0.97, d)]
    for i in range(11):
        t = i / 10
        w = math.cos(t * math.pi / 2) ** 0.82 if t < 1 else 0
        prof.append((max(0.03, r * (w * (1 + (bulge - 1) * math.sin(min(1, t * 3.2) * math.pi / 2) * 1.0))), d + (high - d) * (math.sin(t * math.pi / 2) * 0.86 + t ** 3 * 0.14)))
    k.turned(m, prof, n, (x, y, z), angle=50)
    if tip:
        e = spike or high * 0.32
        k.turned(tip, [(r * 0.17, high * 0.955), (r * 0.09, high * 1.0), (e * 0.1, high + e * 0.15), (e * 0.17, high + e * 0.32), (e * 0.05, high + e * 0.5), (e * 0.09, high + e * 0.62), (0.02, high + e)], 8, (x, y, z), angle=60)


def chhatri(k, m, top, at, r, h, n=8, tip=None, sides=5):
    """A little pavilion: a dome on posts, its eave wide."""
    x, y, z = at
    k.turned(m, [(r * 1.12, 0), (r * 1.12, h * 0.05), (0.01, h * 0.05)], n, at, turn=TAU / n / 2)
    for i in range(n):
        t = TAU * (i + 0.5) / n
        k.pipe(m, [(x + math.cos(t) * r * 0.92, y, z + math.sin(t) * r * 0.92), (x + math.cos(t) * r * 0.92, y + h * 0.58, z + math.sin(t) * r * 0.92)], r * 0.1, sides, caps=False)
    k.turned(m, [(0.01, h * 0.55), (r * 1.0, h * 0.55), (r * 1.42, h * 0.51), (r * 1.42, h * 0.54), (r * 1.04, h * 0.64), (r * 0.9, h * 0.66)], n, at, turn=TAU / n / 2)
    dome(k, top, (x, y + h * 0.64, z), r * 0.88, h * 0.36, n=12 if n > 4 else 10, tip=tip)


def battlements(k, m, F, s0, s1, y, w=1.0, h=1.0, d=0.35):
    n = max(1, round((s1 - s0) / (w * 1.35)))
    for i in range(n):
        s = mix(s0, s1, (i + 0.5) / n)
        a, b = s - w / 2, s + w / 2
        for o in (0, -d):
            k.poly(m, F(a, y, o), F(b, y, o), F(b, y + h * 0.55, o), F(s, y + h, o), F(a, y + h * 0.55, o))
        k.grid(m, [[F(p, q, o) for p, q in ((a, y), (a, y + h * 0.55), (s, y + h), (b, y + h * 0.55), (b, y))] for o in (0, -d)])


def solid(k, m, x0, x1, z0, z1, y0, y1, top=None):
    for ax, az in SIDES:
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        k.poly(m, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
    k.poly(top or m, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))


def flag(k, at, h=9):
    x, y, z = at
    k.pipe(mat("in_pole", 0xC9C9C4, 0.5), [(x, y, z), (x, y + h, z)], 0.1, 5)
    for i, tone in enumerate((0x2F8A3C, 0xF4F2EC, 0xE8862E)):
        k.box(mat("in_flag%d" % i, tone, 0.8), (3.2, 0.72, 0.05), (x + 1.7, y + h - 2.3 + i * 0.72, z))


# ------------------------------------------------------------------ Mumbai

def gateway():
    # 1924, yellow basalt: one great arch 26 m high to the sea, a hall each side behind three arches, four turrets.
    k = Kit()
    m, dark, trim = stone("basalt", 0xC2A578), shadow(), stone("basalt2", 0xCDB48A)
    a = 9.0
    for j in range(3):
        solid(k, trim, -14 + j * 0.8, 14 - j * 0.8, -26 + j * 0.8, 26 - j * 0.8, j * 0.35, (j + 1) * 0.35)
    y0 = 1.05
    for ax in (1, -1):
        F = facing(ax * a, 0, ax, 0, y0)
        k.arch(m, F, -10, 10, 0, 19.5, 0, 4.4, 9.4, None, 9.0, 14, (0.5, 0.25), rise=1.3)
        k.poly(trim, F(-6, 16.6, 0.2), F(6, 16.6, 0.2), F(6, 18.4, 0.2), F(-6, 18.4, 0.2))
        for sgn in (-1, 1):
            # Each side of the great arch: tall niches one over another.
            for y, h in ((1.6, 5.4), (8.4, 5.0)):
                k.poly(dark, *[F(s, q, 0.06) for s, q in pointed(sgn * 7.4, 1.05, y, y + h - 1.6, 1.3)])
                k.box(trim, (3.0, 0.3, 0.7), (sgn * 7.4, y - 0.35, 0.3), F)
                k.box(trim, (3.2, 0.25, 0.9), (sgn * 7.4, y + h + 0.3, 0.4), F)
            # The halls: three pointed arches, with a flat eave over them.
            G = facing(ax * 7.0, sgn * 16, ax, 0, y0)
            niches(k, m, None, G, -6, 6, 0, 8.6, 3, 0.66, 1.2, 0)
            k.poly(dark, G(-6, 0, -5), G(6, 0, -5), G(6, 8.4, -5), G(-6, 8.4, -5))
            k.box(trim, (12.8, 0.35, 2.0), (0, 8.9, 0.6), G)
            k.box(m, (12.2, 2.2, 0.6), (0, 9.2, -0.3), G)
            battlements(k, trim, G, -6, 6, 11.4, 0.9, 0.9)
        k.box(trim, (20.8, 0.5, 1.7), (0, 19.3, 0.5), F)
        k.box(m, (20.2, 1.5, 0.6), (0, 19.8, -0.3), F)
        battlements(k, trim, F, -8.4, 8.4, 21.3, 1.0, 1.2)
    for sgn in (-1, 1):
        F = facing(0, sgn * 10, 0, sgn, y0)
        k.poly(m, F(-a, 8), F(a, 8), F(a, 21), F(-a, 21))
        G = facing(0, sgn * 22, 0, sgn, y0)
        niches(k, m, dark, G, -7, 7, 0, 8.6, 3, 0.6, 1.2, 0)
        k.box(trim, (14.8, 0.35, 2.0), (0, 8.9, 0.6), G)
        k.box(m, (14, 2.2, 0.6), (0, 9.2, -0.3), G)
        z0, z1 = sorted((sgn * 10, sgn * 22))
        k.poly(m, (-7, y0 + 9.4, z0), (7, y0 + 9.4, z0), (7, y0 + 9.4, z1), (-7, y0 + 9.4, z1))
        # The low dome over each hall, and a turret at each corner of the middle.
        for ax in (-1, 1):
            k.turned(m, [(1.75, 0), (1.75, 21.6), (2.1, 21.9), (2.1, 22.4), (1.5, 22.6)], 8, (ax * (a - 0.6), y0, sgn * 9.4), turn=TAU / 16)
            chhatri(k, trim, trim, (ax * (a - 0.6), y0 + 22.4, sgn * 9.4), 1.35, 4.2, 8)
            k.turned(m, [(0.9, 0), (0.9, 12.4), (0.2, 13.8)], 8, (ax * 6.8, y0, sgn * 21.8), turn=TAU / 16)
    k.poly(m, (-a, y0 + 20.2, -10), (a, y0 + 20.2, -10), (a, y0 + 20.2, 10), (-a, y0 + 20.2, 10))
    return k.node("gateway-of-india", 6.0, 0.42, 14)


def bay_wall(k, m, trim, pane, F, s0, s1, floors, bay=3.6, deep=0.7, arches=True):
    """A Victorian front: floors [ ( y0, y1, pointed? ) ], each a row of arches under a string course."""
    n = max(1, round((s1 - s0) / bay))
    for y0, y1 in floors:
        niches(k, m, pane, F, s0, s1, y0, y1, n, 0.6, deep, 0.14)
        k.box(trim, (s1 - s0, 0.28, 0.5), ((s0 + s1) / 2, y1 - 0.2, 0.15), F)


def gable(k, m, trim, F, s, half, y, h):
    k.poly(m, F(s - half, y, 0.2), F(s + half, y, 0.2), F(s, y + h, 0.2))
    k.pipe(trim, [F(s - half - 0.2, y - 0.1, 0.25), F(s, y + h + 0.2, 0.25), F(s + half + 0.2, y - 0.1, 0.25)], 0.22, 4)


def hip(k, m, x0, x1, z0, z1, y0, y1, inset=None):
    """A hipped roof over a box."""
    w = min(x1 - x0, z1 - z0) / 2
    i = w * 0.98 if inset is None else inset
    a, b = ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), ((x0 + i, y1, z0 + i), (x1 - i, y1, z0 + i), (x1 - i, y1, z1 - i), (x0 + i, y1, z1 - i))
    k.grid(m, [list(a), list(b)], True, 20)
    k.poly(m, *b)


def wing(k, m, trim, pane, roof, x0, x1, z0, z1, floors, bay=3.8, rise=5.0, sides=(0, 1, 2, 3)):
    top = floors[-1][1]
    for i, (ax, az) in enumerate(SIDES):
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        if i in sides:
            bay_wall(k, m, trim, pane, F, -h, h, floors, bay)
        else:
            k.poly(m, F(-h, 0), F(h, 0), F(h, top), F(-h, top))
        k.box(trim, (2 * h + 1.0, 0.5, 0.9), (0, top, 0.1), F)
    hip(k, roof, x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, top + 0.45, top + rise)


def taj_palace():
    # 1903: a long front of bays and balconies to the harbour, the great red dome in the middle of it, a smaller one at each corner; the tower beside it.
    k = Kit()
    m, trim, tile, pane, dark = stone("tajgrey", 0xB9AFA0), stone("tajwhite", 0xE6DDCB), stone("tajred", 0xA6503A, 0.8), glass(0x4C5B62), shadow()
    floors = [(0, 5.2), (5.2, 9.6), (9.6, 13.8), (13.8, 17.8), (17.8, 21.6)]
    # (The harbour is along +z: heading 23, the front to the south-east.)
    wing(k, m, trim, pane, tile, -77, 7, 14, 36, floors, 3.6, 5.5)
    wing(k, m, trim, pane, tile, -77, -56, -38, 14, floors, 3.6, 5.5, (1, 2, 3))
    wing(k, m, trim, pane, tile, -14, 7, -10, 14, floors, 3.6, 5.5, (0, 3))
    for x in (-66, -52, -42, -28, -18, -4):
        # Bays with their balconies, each under its own little gable.
        k.box(trim, (3.8, 15.6, 1.8), (x, 5.2, 36.6))
        for y in (6.4, 10.6, 14.6, 18.2):
            G = facing(x, 37.5, 0, 1)
            k.poly(pane, *[G(s, q, 0.05) for s, q in pointed(0, 1.2, y, y + 1.6, 0.8)])
        k.box(tile, (4.4, 2.6, 2.4), (x, 20.8, 36.6), None, 0.25)
    k.turned(trim, [(8.4, 21), (8.4, 28.5), (9.0, 29.0), (9.0, 29.8)], 16, (-35, 0, 25))
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        G = facing(-35 + math.cos(t) * 8.35, 25 + math.sin(t) * 8.35, math.cos(t), math.sin(t))
        k.poly(dark, *[G(s, q, 0.05) for s, q in pointed(0, 0.9, 23.5, 26, 1.0)])
    dome(k, tile, (-35, 29.6, 25), 8.4, 11.5, 1.02, 0.05, 24)
    k.turned(trim, [(1.7, 40.4), (1.7, 43.6), (2.0, 43.8), (1.2, 45.4), (0.1, 47.5)], 8, (-35, 0, 25))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(trim, [(-35 + math.cos(t) * 8.45 * w, 29.6 + y, 25 + math.sin(t) * 8.45 * w) for w, y in ((1.02, 0.6), (0.97, 3.4), (0.8, 6.9), (0.5, 9.8), (0.2, 11.2))], 0.24, 4)
    for x, z in ((-74.5, 34), (4.5, 34), (-74.5, -35), (-59, -35)):
        k.turned(m, [(4.0, 0), (4.0, 22.6), (4.5, 23), (4.5, 23.8), (3.8, 24)], 12, (x, 0, z))
        for y in (1.5, 6.3, 10.6, 14.6, 18.6):
            for i in range(12):
                t = TAU * (i + 0.5) / 12
                G = facing(x + math.cos(t) * 3.9, z + math.sin(t) * 3.9, math.cos(t), math.sin(t))
                k.poly(pane, *[G(s, q, 0.06) for s, q in pointed(0, 0.55, y, y + 1.8, 0.6)])
        dome(k, tile, (x, 23.8, z), 3.9, 5.2, 1.05, 0.08, 14, trim, 2.6)
    # The Tower wing of 1973: twenty-one floors, each room's balcony an arch.
    top = 74
    for ax, az in SIDES:
        x0, x1, z0, z1 = 40, 70, -30, 30
        G = facing(55 + ax * 15, az * 30, ax, az)
        h = 30 if ax else 15
        n = 14 if ax else 7
        k.facade(stone("tajtower", 0xDCD3C2), pane, G, -h, h, 9, top, n, 18, (0.12, 0.17), 0.7)
        niches(k, trim, dark, G, -h, h, 0, 9, n, 0.7, 1.5, 0)
        niches(k, trim, None, G, -h, h, top, top + 5, n, 0.72, 1.0, 0.1)
    k.poly(trim, (40, top + 4.4, -30), (70, top + 4.4, -30), (70, top + 4.4, 30), (40, top + 4.4, 30))
    return k.node("taj-mahal-palace", 8.0, 0.45, 8)


def spire(k, m, trim, at, w, y0, floors, cap, pane, sides=4, crown=None):
    """A Gothic tower: storeys [ ( height, how much of w ) ] each with pointed openings, then a spire or a dome."""
    x, z = at
    y = y0
    turn = TAU / 8 if sides == 4 else TAU / 16
    for h, q in floors:
        r = w * q
        R = r / math.cos(math.pi / sides)
        k.turned(m, [(R, y), (R, y + h)], sides, (x, 0, z), turn=turn)
        k.turned(trim, [(R, y + h - 0.5), (R * 1.09, y + h - 0.3), (R * 1.09, y + h + 0.3), (R * 0.9, y + h + 0.35)], sides, (x, 0, z), turn=turn)
        for i in range(sides):
            t = turn + TAU * (i + 0.5) / sides
            G = facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t))
            side = r * math.tan(math.pi / sides)
            many = 2 if side > 2.6 else 1
            for j in range(many):
                s = (j - (many - 1) / 2) * side
                k.poly(pane, *[G(a, b, 0.05) for a, b in pointed(s, side * (0.3 if many == 2 else 0.45), y + h * 0.2, y + h * 0.62, h * 0.2)])
        y += h
    if cap == "spire":
        k.turned(crown or m, [(w * floors[-1][1] * 0.98, y), (w * 0.3, y + w * 2.0), (0.08, y + w * 3.4)], 8, (x, 0, z), turn=TAU / 16)
    return y


def pinnacle(k, m, x, y, z, r=0.5, h=3.4):
    k.turned(m, [(r, y), (r, y + h * 0.45), (r * 1.3, y + h * 0.5), (r * 0.8, y + h * 0.56), (0.03, y + h)], 6, (x, 0, z))


def csmt():
    # 1888, Victoria Terminus: two wings and the middle under its ribbed dome, with Progress on top; turrets at every corner.
    k = Kit()
    m, trim, roof, pane, dark = stone("vt", 0xC4A574), stone("vttrim", 0xE3D3B0), stone("vtroof", 0x7C4A38, 0.8), glass(0x3E4A4E), shadow()
    floors = [(0, 6.6), (6.6, 12.2), (12.2, 17.4)]
    # (Front to +x, along z: the middle set back between two wings that come forward to the street.)
    wing(k, m, trim, pane, roof, -12, 8, -52, 52, floors, 3.9, 6)
    for s in (-1, 1):
        z0, z1 = sorted((s * 30, s * 50))
        wing(k, m, trim, pane, roof, 8, 34, z0, z1, floors, 3.8, 6, (0, 1, 3))
        G = facing(34.5, s * 40, 1, 0)
        gable(k, m, trim, G, 0, 6.2, 17.8, 7.4)
        k.poly(pane, *[G(a, b, 0.3) for a, b in pointed(0, 1.4, 18.6, 21, 1.4)])
        for z in (z0 + 0.6, z1 - 0.6):
            y = spire(k, m, trim, (33.6, z), 1.6, 0, [(18.5, 1.0), (4.5, 0.95)], "dome", dark, 8)
            dome(k, trim, (33.6, y, z), 1.5, 2.8, 1.05, 0.1, 10, trim, 1.6)
        for z in (s * 14, s * 26):
            H = facing(8.5, z, 1, 0)
            gable(k, m, trim, H, 0, 4.0, 17.8, 5)
            y = spire(k, m, trim, (8, z - s * 5.6), 1.2, 0, [(18.5, 1.0), (3.6, 0.9)], "spire", dark, 8, trim)
    # The middle: an octagon of three floors under the drum and the dome.
    y = spire(k, m, trim, (4, 0), 10.5, 0, [(7.2, 1.0), (6.4, 1.0), (6.4, 1.0), (6.4, 0.82), (4.6, 0.76)], "dome", pane, 8)
    dome(k, trim, (4, y, 0), 8.2, 12.6, 1.02, 0.06, 24)
    for i in range(8):
        t = TAU * i / 8
        k.pipe(m, [(4 + math.cos(t) * 8.3 * w, y + v, math.sin(t) * 8.3 * w) for w, v in ((1.02, 0.6), (0.97, 3.7), (0.8, 7.6), (0.5, 10.8), (0.2, 12.4))], 0.34, 4)
        t += TAU / 16
        pinnacle(k, trim, 4 + math.cos(t) * 11.0, 20, math.sin(t) * 11.0, 0.8, 8.4)
    k.turned(trim, [(1.5, y + 12), (1.5, y + 14), (1.0, y + 14.4), (0.5, y + 15)], 8, (4, 0, 0))
    k.turned(trim, [(0.75, y + 15), (0.55, y + 17), (0.7, y + 18), (0.25, y + 18.7), (0.36, y + 19.2), (0.03, y + 19.6)], 8, (4, 0, 0))
    k.pipe(trim, [(4, y + 17.8, 0), (4.4, y + 20.4, 0.8)], 0.14, 4)
    # The way in: a porch of three arches, and the clock over it.
    F = facing(15.5, 0, 1, 0)
    niches(k, m, dark, F, -6, 6, 0, 7.4, 3, 0.68, 2.0, 0)
    for s in (-1, 1):
        k.poly(m, (15.5, 0, s * 6), (9, 0, s * 6), (9, 7.4, s * 6), (15.5, 7.4, s * 6))
    k.poly(trim, (15.7, 7.4, -6.2), (8, 7.4, -6.2), (8, 7.4, 6.2), (15.7, 7.4, 6.2))
    battlements(k, trim, F, -6, 6, 7.4, 0.9, 1.0)
    G = facing(14.7, 0, 1, 0)
    ring = [(math.cos(TAU * i / 20) * 1.5, 17.0 + math.sin(TAU * i / 20) * 1.5) for i in range(20)]
    k.poly(mat("in_clock", 0xF4F1E6, 0.5), *[G(a, b, 0.2) for a, b in ring])
    k.pipe(dark, [G(0, 17, 0.26), G(0, 18.1, 0.26)], 0.07, 4)
    k.pipe(dark, [G(0, 17, 0.26), G(0.7, 16.7, 0.26)], 0.07, 4)
    # The train sheds behind.
    for i in range(5):
        z = -40 + i * 20
        k.grid(stone("shed", 0x8E9498, 0.7), [[(x, 9 + 5 * math.sin(math.pi * j / 8), z - 10 + 20 * j / 8) for j in range(9)] for x in (-56, -12)], angle=40)
    for s in (-1, 1):
        solid(k, m, -56, -12, s * 50 - 0.5, s * 50 + 0.5, 0, 9.5)
    return k.node("csmt", 8.0, 0.45, 8)


def bmc():
    # 1893, the city's own building, facing the terminus: a corner tower 71 m high between two long wings.
    k = Kit()
    m, trim, roof, pane, dark = stone("bmc", 0xB59A74), stone("bmctrim", 0xDFCFAE), stone("bmcroof", 0x7A4636, 0.8), glass(0x3E4A4E), shadow()
    floors = [(0, 6.4), (6.4, 12), (12, 17.4), (17.4, 22.4)]
    # (Its corner is at +x: a wing back from there each side, 27 degrees off.)
    for s in (-1, 1):
        mark = k.mark()
        wing(k, m, trim, pane, roof, -70, -6, -8, 8, floors, 3.9, 6)
        for x in (-68, -38, -10):
            for z in (-8, 8):
                pinnacle(k, trim, x, 22.6, z, 0.9, 7)
        c, q = math.cos(s * 0.48), math.sin(s * 0.48)
        k.bent(mark, lambda x, y, z: (26 + x * c - z * q, y, x * q + z * c))
    F = facing(31.5, 0, 1, 0)
    y = spire(k, m, trim, (22, 0), 8.5, 0, [(6.4, 1.0), (5.6, 1.0), (5.4, 1.0), (6.0, 1.0), (7.5, 0.9), (7.5, 0.84), (6.0, 0.78)], "dome", pane, 4)
    dome(k, trim, (22, y, 0), 6.0, 11, 1.02, 0.08, 20, trim, 6)
    for a in (-1, 1):
        for b in (-1, 1):
            yy = spire(k, m, trim, (22 + a * 6.8, b * 6.8), 1.5, 22, [(15, 1.0), (4.5, 0.95)], "dome", dark, 8)
            dome(k, trim, (22 + a * 6.8, yy, b * 6.8), 1.45, 3, 1.05, 0.1, 10, trim, 1.6)
    recess(k, m, dark, F, -4.6, 4.6, 0, 11, 0, 2.7, 5.0, 3.0, 2.4)
    gable(k, m, trim, F, 0, 4.8, 11, 5)
    return k.node("bmc-building", 8.0, 0.45, 8)


def rajabai():
    # 1878, the university's clock tower, 85 m, after Big Ben; the library beside it.
    k = Kit()
    m, trim, roof, pane, dark = stone("raj", 0xC0A67E), stone("rajtrim", 0xE2D2B2), stone("rajroof", 0x7C4A38, 0.8), glass(0x3A464A), shadow()
    y = spire(k, m, trim, (0, 0), 5.0, 0, [(9, 1.05), (8.5, 1.0), (8.5, 1.0), (8.5, 0.98), (8.5, 0.96), (8.5, 0.96)], "none", dark, 4)
    for ax, az in SIDES:
        F = facing(ax * 4.86, az * 4.86, ax, az)
        ring = [(math.cos(TAU * i / 20) * 2.1, 47.2 + math.sin(TAU * i / 20) * 2.1) for i in range(20)]
        k.poly(mat("in_clock", 0xF4F1E6, 0.5), *[F(a, b, 0.2) for a, b in ring])
        k.pipe(dark, [F(0, 47.2, 0.26), F(0, 48.7, 0.26)], 0.08, 4)
        k.pipe(dark, [F(0, 47.2, 0.26), F(0.9, 46.8, 0.26)], 0.08, 4)
    y2 = spire(k, m, trim, (0, 0), 4.0, y, [(9.5, 1.0), (6.5, 0.8)], "spire", dark, 8, trim)
    for a in (-1, 1):
        for b in (-1, 1):
            pinnacle(k, trim, a * 4.4, y - 1, b * 4.4, 0.9, 9)
            pinnacle(k, trim, a * 2.6, y + 9.5, b * 2.6, 0.5, 6)
    # (The library: along its own street, its hall over an arcade.)
    wing(k, m, trim, pane, roof, -33, -5.2, -16, 31, [(0, 7), (7, 15.5)], 4.0, 8)
    for x in (-32.5, -5.7):
        for z in (-15.5, 30.5):
            yy = spire(k, m, trim, (x, z), 1.5, 0, [(16, 1.0), (5, 0.9)], "spire", dark, 8, trim)
    return k.node("rajabai-tower", 7.0, 0.45, 10)


def csmvs():
    # 1914, the museum: a long front of brown stone under a white dome modelled on Bijapur's.
    k = Kit()
    m, trim, white, pane, dark = stone("mus", 0x9C7F5E), stone("mustrim", 0xC9B08A), stone("musdome", 0xE9E4D8, 0.7), glass(0x3E4A4E), shadow()
    floors = [(0, 6), (6, 11.5), (11.5, 16)]
    wing(k, m, trim, pane, trim, -9, 9, -39, 39, floors, 4.2, 1.5)
    solid(k, m, -18, 23, -13, 13, 0, 17)
    F = facing(23.2, 0, 1, 0)
    recess(k, m, dark, F, -6.5, 6.5, 0, 18, 0, 3.7, 9, 4.2, 3.0)
    for s in (-1, 1):
        G = facing(23.2, s * 9.75, 1, 0)
        bay_wall(k, m, trim, pane, G, -3.25, 3.25, floors, 3.2)
        k.box(trim, (7, 0.5, 1.8), (0, 16, 0.6), G)
        chhatri(k, trim, white, (21.4, 17, s * 11.4), 1.8, 5.8, 8, trim)
        chhatri(k, trim, white, (6.8, 16.8, s * 36.6), 1.8, 5.4, 8, trim)
        chhatri(k, trim, white, (-6.8, 16.8, s * 36.6), 1.8, 5.4, 8, trim)
        k.pipe(trim, [(23.4, 0, s * 6.5), (23.4, 20, s * 6.5)], 0.7, 8)
        chhatri(k, trim, white, (23.2, 20, s * 6.5), 0.9, 3, 6, trim)
    k.box(trim, (13.6, 0.6, 1.8), (0, 18, 0.6), F)
    battlements(k, trim, F, -6, 6, 18.6, 1.1, 1.3)
    k.turned(trim, [(11.5, 17), (11.5, 21), (12.2, 21.4), (12.2, 22.2), (10.4, 22.4)], 16, (2, 0, 0))
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        G = facing(2 + math.cos(t) * 11.3, math.sin(t) * 11.3, math.cos(t), math.sin(t))
        k.poly(dark, *[G(a, b, 0.06) for a, b in pointed(0, 1.2, 17.6, 19.4, 1.1)])
        pinnacle(k, trim, 2 + math.cos(t) * 11.6, 22.2, math.sin(t) * 11.6, 0.4, 2.6)
    dome(k, white, (2, 22.2, 0), 10.2, 13.5, 1.07, 0.05, 28, trim, 4)
    return k.node("csmvs-museum", 7.0, 0.45, 10)


def antilia():
    # 173 m of house for one family: glass boxes and gardens stacked out of line with one another.
    k = Kit()
    m, pane, green, dark = stone("ant", 0xD9D8D3, 0.6), glass(0x7F96A0), stone("antgreen", 0x55763F), stone("antsteel", 0x7D8286, 0.5)
    y = 0
    for h, x0, x1, z0, z1, kind in ((30, -26, 28, -24, 26, "cars"), (14, -24, 26, -22, 24, "green"), (16, -28, 24, -20, 26, "glass"), (8, -20, 20, -18, 20, "gap"), (18, -24, 28, -24, 20, "glass"), (8, -18, 20, -16, 18, "gap"),
                                    (20, -28, 22, -20, 26, "glass"), (9, -18, 18, -16, 20, "green"), (22, -22, 26, -24, 20, "glass"), (8, -16, 18, -14, 16, "gap"), (14, -24, 20, -18, 22, "glass")):
        pts = oblong(x0, x1, z0, z1)
        if kind == "gap":
            for x in (x0 + 2, (x0 + x1) / 2, x1 - 2):
                for z in (z0 + 2, z1 - 2):
                    k.box(dark, (1.3, h, 1.3), (x, y, z))
            solid(k, pane, x0 + 6, x1 - 6, z0 + 6, z1 - 6, y, y + h)
        elif kind == "green":
            block(k, dark, green, pts, y, y + h, 4, 4.5, (0.05, 0.08), 0.6, None, 0)
            for i in range(9):
                for ax, az in SIDES:
                    F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
                    half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
                    k.ball(green, 1.7, F(mix(-half, half, (i + 0.5) / 9), y + h * (0.3 + 0.4 * (i % 2)), 0.3), segs=7, rings=5)
        else:
            block(k, m, pane, pts, y, y + h, 5.5 if kind == "cars" else 3.4, 5 if kind == "cars" else 4.2, (0.05, 0.14) if kind == "glass" else (0.08, 0.3), 0.4, None, 0)
        k.box(m, (x1 - x0 + 2, 0.7, z1 - z0 + 2), ((x0 + x1) / 2, y + h - 0.35, (z0 + z1) / 2))
        y += h
    for z in (-8, 0, 8):
        k.turned(m, [(4.4, y + 0.3), (4.4, y + 0.9), (0.01, y + 0.9)], 16, (-2, 0, z * 1.4))
    return k.node("antilia", 9.0, 0.45, 8)


def haji_ali():
    # The white mosque and tomb on its islet, reached by a causeway the tide covers.
    k = Kit()
    m, trim, dark = marble(), stone("hatrim", 0xDDD8CC), shadow()
    solid(k, stone("harock", 0xB9AE9A), -42, 42, -30, 30, -3, 1.2, stone("hafloor", 0xE4DED2))
    for (x0, x1, z0, z1, h, n) in ((-21, 21, -7, 6, 8.5, 11), (17, 33, 4, 18, 11, 4)):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az, 1.2)
            half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            niches(k, m, dark, F, -half, half, 0, h, max(3, round(half * 2 / 3.8)), 0.62, 0.9, 0)
            k.box(trim, (half * 2 + 1.6, 0.3, 1.4), (0, h, 0.3), F)
            battlements(k, m, F, -half, half, h + 0.3, 0.8, 1.0)
        k.poly(m, (x0, h + 1.2, z0), (x1, h + 1.2, z0), (x1, h + 1.2, z1), (x0, h + 1.2, z1))
    k.turned(m, [(5.6, 12.2), (5.6, 15), (6.1, 15.3), (6.1, 15.8)], 16, (25, 0, 11))
    dome(k, m, (25, 15.7, 11), 5.5, 8.2, 1.08, 0.08, 24, gold(), 3.4)
    for x in (-13, 0, 13):
        dome(k, m, (x, 9.7, -0.5), 3.2, 4.8, 1.08, 0.1, 16, gold(), 2)
    # The minaret, 26 m, and one each side of the gate.
    for x, z, r, h in ((-26, 6, 1.7, 22), (38, 24, 1.0, 11), (38, 14, 1.0, 11)):
        k.turned(m, [(r * 1.15, 1.2), (r, 1.8), (r * 0.85, h * 0.5), (r * 1.5, h * 0.52), (r * 1.5, h * 0.55), (r * 0.82, h * 0.56), (r * 0.74, h * 0.86), (r * 1.4, h * 0.88), (r * 1.4, h * 0.91)], 12, (x, 0, z))
        chhatri(k, m, m, (x, h * 0.91, z), r * 0.8, h * 0.2, 6, gold())
    G = facing(38, 19, 1, 0, 1.2)
    recess(k, m, None, G, -5, 5, 0, 8.4, 0, 2.6, 4, 2.4, 1.2)
    battlements(k, m, G, -5, 5, 8.4, 0.8, 1.0)
    for ax, az, half, far in ((1, 0, 30, 42), (-1, 0, 30, 42), (0, 1, 42, 30), (0, -1, 42, 30)):
        F = facing(ax * far, az * far, ax, az, 1.2)
        k.box(m, (half * 2, 1.1, 0.4), (0, 0, -0.3), F)
    return k.node("haji-ali", 6.0, 0.45, 10)


# ------------------------------------------------------------------ Delhi

def india_gate():
    # 1931, Lutyens: 42 m of pale sandstone on a red base, one arch through it, INDIA cut over it each way.
    k = Kit()
    m, trim, base, dark = stone("gate", 0xD9BE93), stone("gate2", 0xE4CDA6), stone("gatered", 0xB4694C), shadow()
    solid(k, base, -9.5, 9.5, -17, 17, 0, 1.2)
    # (Its wide faces along x: the road runs through it, heading 271.)
    for ax in (1, -1):
        F = facing(ax * 7, 0, ax, 0, 1.2)
        k.arch(m, F, -13.6, 13.6, 0, 29, 0, 4.6, 18.2, None, 7.0, 16, (0.6, 0.25))
        for s in (-1, 1):
            k.box(trim, (5.4, 1.4, 0.5), (s * 9.2, 17.3, 0.15), F)
            k.poly(trim, F(s * 9.2 - 2.2, 5, 0.06), F(s * 9.2 + 2.2, 5, 0.06), F(s * 9.2 + 2.2, 14, 0.06), F(s * 9.2 - 2.2, 14, 0.06))
        k.box(trim, (28.4, 0.8, 1.6), (0, 28.2, 0.3), F)
        k.box(m, (27.2, 5.2, 1.0), (0, 29, -0.5), F)
        # INDIA: strokes.
        for i, ch in enumerate("INDIA"):
            s = (2 - i) * 2.6
            lines = {"I": [[(0, 0), (0, 1)]], "N": [[(-0.5, 0), (-0.5, 1), (0.5, 0), (0.5, 1)]], "D": [[(-0.5, 0), (-0.5, 1), (0.2, 0.9), (0.5, 0.5), (0.2, 0.1), (-0.5, 0)]], "A": [[(-0.5, 0), (0, 1), (0.5, 0)], [(-0.3, 0.36), (0.3, 0.36)]]}[ch]
            for line in lines:
                k.pipe(dark, [F(s - a * 1.5, 30.2 + b * 2.4, 0.06) for a, b in line], 0.16, 4)
    for s in (-1, 1):
        F = facing(0, s * 13.6, 0, s, 1.2)
        k.arch(m, F, -7, 7, 0, 29, 0, 2.4, 11.4, None, 6.4, 12, (0.4, 0.2), dark)
        k.box(trim, (14.6, 0.8, 1.6), (0, 28.2, 0.3), F)
        k.box(m, (13.4, 5.2, 1.0), (0, 29, -0.5), F)
    for j, (a, b, h) in enumerate(((6.4, 12.6, 34.2), (5.4, 9.6, 36.0), (4.4, 6.6, 37.8), (3.4, 4.2, 39.4))):
        solid(k, m if j % 2 else trim, -a, a, -b, b, (29, 34.2, 36.0, 37.8)[j] + 1.2, h + 1.2)
    k.turned(trim, [(2.4, 40.4), (2.8, 41.4), (2.4, 41.6), (0.01, 41.2)], 16)
    # The flame under it, on its black plinth.
    k.box(mat("in_black", 0x1C1C1E, 0.3), (2.4, 1.2, 2.4), (0, 1.2, 0))
    return k.node("india-gate", 6.0, 0.42, 16)


def red_fort():
    # The Lahori Gate: the high arch between two half towers, a row of little domes over it, and the red wall either way.
    k = Kit()
    m, trim, white, dark = red(), stone("red2", 0xC0694C), marble(), shadow()
    F = facing(9, 0, 1, 0)
    recess(k, m, dark, F, -7, 7, 0, 21, 0, 3.6, 8.6, 4.2, 3.0)
    k.box(trim, (12.6, 0.3, 0.3), (0, 14.6, 0.1), F)
    for s in (-1, 1):
        k.box(trim, (0.4, 14.6, 0.3), (s * 5.4, 0, 0.1), F)
        # The half towers, eight-sided, three floors of niches.
        x, z = 7, s * 14
        k.turned(m, [(7.8, 0), (7.4, 23)], 8, (x, 0, z), turn=TAU / 16)
        for y in (3, 9.6, 16):
            for i in range(8):
                t = TAU * i / 8
                G = facing(x + math.cos(t) * 7.1, z + math.sin(t) * 7.1, math.cos(t), math.sin(t))
                k.poly(dark, *[G(a, b, 0.12) for a, b in pointed(0, 1.4, y, y + 2.6, 1.4)])
        k.turned(trim, [(7.4, 22), (8.2, 22.4), (8.2, 23), (7.4, 23.1), (0.01, 23.1)], 8, (x, 0, z), turn=TAU / 16)
        for i in range(8):
            t = TAU * i / 8
            battlements(k, m, facing(x + math.cos(t) * 7.1, z + math.sin(t) * 7.1, math.cos(t), math.sin(t)), -2.9, 2.9, 23, 1.1, 1.4)
        chhatri(k, trim, white, (x, 23.1, z), 3.3, 9.6, 8, gold())
        k.pipe(m, [F(s * 7, 0, 0.2), F(s * 7, 27, 0.2)], 0.65, 8)
        chhatri(k, trim, white, (9.2, 27, s * 7), 0.9, 3, 6)
        # The wall.
        G = facing(6, s * 39, 1, 0)
        k.poly(m, G(-19, 0), G(19, 0), G(19, 16), G(-19, 16))
        k.box(trim, (38, 0.5, 0.6), (0, 11.4, 0.1), G)
        battlements(k, m, G, -19, 19, 16, 1.5, 2.0, 0.8)
        k.poly(m, (6, 16, s * 20), (6, 16, s * 58), (2, 16, s * 58), (2, 16, s * 20))
        H = facing(2, s * 39, -1, 0)
        k.poly(m, H(-19, 0), H(19, 0), H(19, 16), H(-19, 16))
        k.poly(m, (6, 0, s * 58), (2, 0, s * 58), (2, 16, s * 58), (6, 16, s * 58))
    # Seven little marble domes in a row over the arch, between their arches.
    k.box(m, (3.4, 1.4, 13), (7, 21, 0))
    for i in range(7):
        z = (i - 3) * 1.7
        for x in (5.8, 8.4):
            k.box(trim, (0.3, 2.2, 0.3), (x, 22.4, z + 0.85))
        k.box(trim, (3.4, 0.35, 1.7), (7.1, 24.5, z))
        dome(k, white, (7.1, 24.8, z), 0.75, 1.5, 1.08, 0.1, 10, gold(), 0.9)
    solid(k, m, -10, 7, -21, 21, 0, 19)
    flag(k, (4, 23, 0), 14)
    return k.node("red-fort", 7.0, 0.42, 12)


def jama_masjid():
    # 1656: a red terrace thirty steps up, arcades round its court, the prayer hall under three striped domes between two minarets.
    k = Kit()
    m, trim, white, dark, black = red(), stone("red2", 0xC0694C), marble(), shadow(), stone("jblack", 0x3A3634)
    Y = 8.0
    solid(k, m, -58, 56, -57, 57, 0, Y, stone("jcourt", 0xB97B5E))
    # The arcades, one way in from the east and one from each side; the hall takes the west.
    for ax, az, far, half in ((1, 0, 53, 57), (0, 1, 54, 55), (0, -1, 54, 55)):
        for out in (1, -1):
            F = facing(ax * (far + (3 if out > 0 else -3)), az * (far + (3 if out > 0 else -3)), ax * out, az * out, Y)
            for a, b in ((-half, -11), (11, half)):
                niches(k, m, dark if out > 0 else None, F, a, b, 0, 6.6, 12, 0.72, 1.0, 0 if out < 0 else 0.1)
            k.box(trim, (half * 2, 0.35, 1.4), (0, 6.6, 0.4), F)
        G = facing(ax * far, az * far, ax, az, Y)
        k.box(dark, (half * 2 - 2, 6.4, 0.4), (0, 0, 0), G)
        k.box(m, (half * 2, 0.9, 6), (0, 6.6, 0), G)
        # The gate: three floors, a row of tiny domes, steps down to the street.
        for out in (1, -1):
            F = facing(ax * (far + 5 * out), az * (far + 5 * out), ax * out, az * out, Y)
            recess(k, m, dark, F, -6, 6, 0, 14, 0, 3.4, 5.6, 3.4, 3)
            for s in (-1, 1):
                H = facing(ax * (far + 5 * out) - az * out * s * 8.5, az * (far + 5 * out) + ax * out * s * 8.5, ax * out, az * out, Y)
                niches(k, m, dark, H, -2.5, 2.5, 0, 6.4, 1, 0.62, 0.8, 0.08)
                niches(k, m, dark, H, -2.5, 2.5, 6.4, 12.6, 1, 0.62, 0.8, 0.08)
            k.box(trim, (12.4, 0.4, 0.8), (0, 14, 0.2), F)
        for s in (-1, 1):
            H = facing(ax * far - az * s * 11, az * far + ax * s * 11, -az * s, ax * s, Y)
            k.poly(m, H(-5, 0), H(5, 0), H(5, 12.6), H(-5, 12.6))
            x, z = ax * far - az * s * 5.6, az * far + ax * s * 5.6
            chhatri(k, trim, white, (x + ax * 4, Y + 14.4, z + az * 4), 1.1, 3.6, 6)
        k.box(m, (22, 0.6, 10), (0, 12.6, 0), G)
        k.box(m, (12, 1.6, 10), (0, 12.8, 0), G)
        for i in range(9):
            dome(k, white, G((i - 4) * 1.15, 15.2, 4.4), 0.5, 1.0, 1.08, 0.1, 8)
        for j in range(12):
            k.box(trim, (30 + j * 1.0, Y * (12 - j) / 12, 1.0), (0, -Y, 5.5 + j * 1.0), G)
    # Corners of the court.
    for x, z in ((53, 54), (53, -54), (-54, 54), (-54, -54)):
        k.turned(m, [(4, Y), (4, Y + 8.4), (4.4, Y + 8.6), (0.01, Y + 8.8)], 12, (x, 0, z))
        chhatri(k, trim, white, (x, Y + 8.7, z), 3, 7, 12, gold())
    # The hall: eleven arches, the middle one far the highest.
    x0, x1 = -57, -30
    F = facing(x1, 0, 1, 0, Y)
    for s in (-1, 1):
        G = facing(x1, s * 19.5, 1, 0, Y)
        niches(k, m, dark, G, -12, 12, 0, 12, 5, 0.66, 2.4, 0)
        k.box(white, (24, 1.5, 0.12), (0, 10.6, 0.08), G)
        k.box(trim, (24.4, 0.4, 1.6), (0, 12, 0.5), G)
        battlements(k, trim, G, -12, 12, 12.4, 1.0, 1.2)
        k.pipe(m, [(x1 + 1, Y, s * 7), (x1 + 1, Y + 20.5, s * 7)], 0.7, 8)
        chhatri(k, white, white, (x1 + 1, Y + 20.5, s * 7), 0.9, 3, 6)
        # The minarets, forty metres, striped red and white, a gallery a third and two thirds up.
        x, z = x1 + 0.5, s * 34
        for i in range(24):
            t0, t1 = TAU * i / 24, TAU * (i + 1) / 24
            k.grid(white if i % 2 else m, [[(x + math.cos(t) * r, Y + y, z + math.sin(t) * r) for t in (t0, t1)] for r, y in ((2.7, 0), (2.3, 13), (1.95, 25), (1.7, 32))], angle=60)
        for y, r in ((13, 2.3), (25, 1.95), (32, 1.7)):
            k.turned(trim, [(r, y - 1), (r * 1.5, y), (r * 1.5, y + 0.9), (r * 1.4, y + 0.9), (r * 1.4, y + 0.1), (0.01, y + 0.1)], 12, (x, Y, z))
        chhatri(k, white, white, (x, Y + 32, z), 1.5, 6.4, 8, gold())
    recess(k, m, dark, F, -7.5, 7.5, 0, 20, 0, 4.4, 8.6, 5.2, 5)
    for s in (-1, 1):
        k.box(white, (0.5, 16, 0.14), (s * 5.8, 0, 0.08), F)
        k.poly(m, (x1, Y, s * 7.5), (x1 - 6, Y, s * 7.5), (x1 - 6, Y + 20, s * 7.5), (x1, Y + 20, s * 7.5))
    k.box(white, (12.1, 0.5, 0.14), (0, 16, 0.08), F)
    battlements(k, trim, F, -7, 7, 20, 1.0, 1.3)
    k.poly(m, (x1, Y + 20, -7.5), (x1 - 6, Y + 20, -7.5), (x1 - 6, Y + 20, 7.5), (x1, Y + 20, 7.5))
    k.poly(m, (x1 - 6, Y + 12, -7.5), (x1 - 6, Y + 12, 7.5), (x1 - 6, Y + 20, 7.5), (x1 - 6, Y + 20, -7.5))
    solid(k, m, x0, x1 - 2.6, -31.5, 31.5, 0, Y + 12.2)
    for z, r, h in ((0, 8.0, 14), (-19, 6.4, 11.4), (19, 6.4, 11.4)):
        y = Y + (15.6 if z == 0 else 13.8)
        x = -44
        k.turned(m, [(r * 1.04, Y + 12), (r * 1.04, y - 0.4), (r * 1.1, y), (r * 0.96, y + 0.1)], 24, (x, 0, z))
        dome(k, white, (x, y, z), r, h, 1.09, 0.06, 28, gold(), 3.6)
        for i in range(24):
            t = TAU * i / 24
            pts = []
            for j in range(6):
                q = j / 5 * 0.95
                w = math.cos(q * math.pi / 2) ** 0.82 * (1 + 0.09 * math.sin(min(1, q * 3.2) * math.pi / 2)) * 1.012
                pts.append((x + math.cos(t) * r * w, y + h * 0.06 + h * 0.94 * (math.sin(q * math.pi / 2) * 0.86 + q ** 3 * 0.14), z + math.sin(t) * r * w))
            k.pipe(black, pts, 0.13, 3, 0.04, False)
    return k.node("jama-masjid", 7.0, 0.45, 8)


def qutub_minar():
    # 1220: 72.5 m, five storeys, each a fluted drum smaller than the one under it with a balcony on honeycomb brackets.
    k = Kit()
    m, trim, white, dark = stone("qutub", 0xB5704E), stone("qutub2", 0xCB8E68), marble(), shadow()
    k.turned(trim, [(9.6, 0), (9.6, 0.5), (8.6, 0.5), (8.6, 1.0), (0.01, 1.0)], 24)
    y = 1.0
    for i, (h, r0, r1) in enumerate(((29, 7.16, 5.6), (15.4, 5.1, 4.4), (12.2, 4.0, 3.5), (6.7, 3.0, 2.8), (6.7, 2.5, 1.5))):
        n = 24
        # (Round flutes and sharp ones by turns, then only round, then only sharp, then plain marble.)
        def flute(j):
            t = j % 4
            if i == 0:
                return (0.0, 0.075, 0.09, 0.0)[t] if (j // 4) % 2 else (0.0, 0.03, 0.12, 0.03)[t]
            return ((0, 0.075, 0.09, 0.0), (0, 0.03, 0.12, 0.03), (0, 0, 0, 0), (0.0, 0.05, 0.06, 0.0))[i - 1][t]
        bands = (0, 0.16, 0.2, 0.36, 0.4, 0.58, 0.62, 0.8, 0.84, 0.97) if i < 3 else (0, 0.3, 0.42, 0.7, 0.82, 0.97)
        for a in range(len(bands)):
            t0, t1 = bands[a], bands[a + 1] if a + 1 < len(bands) else 1.0
            proud = 0.12 if a % 2 else 0
            rows = [[(math.cos(TAU * j / 96) * (mix(r0, r1, t) * (1 + flute(j)) + proud), y + h * t, math.sin(TAU * j / 96) * (mix(r0, r1, t) * (1 + flute(j)) + proud)) for j in range(96)] for t in (t0, t1)]
            k.grid((white if i > 2 and not a % 2 else trim if a % 2 else m), rows, True, 30)
        y += h
        if i < 4:
            k.turned(trim, [(r1, y - 2.0), (r1 * 1.12, y - 1.3), (r1 * 1.18, y - 1.2), (r1 * 1.36, y - 0.2), (r1 * 1.36, y + 0.9), (r1 * 1.31, y + 0.9), (r1 * 1.31, y), (0.01, y)], 24)
        else:
            k.turned(trim, [(1.6, y), (1.9, y + 0.2), (1.9, y + 0.8), (1.8, y + 0.8), (0.01, y + 0.4)], 16)
    F = facing(7.7, 0, 1, 0, 1.0)
    k.box(m, (4.4, 6.4, 1.2), (0, 0, 0), F)
    k.poly(dark, *[F(a, b, 0.66) for a, b in pointed(0, 1.0, 0, 3.0, 1.2)])
    return k.node("qutub-minar", 5.0, 0.42, 14)


def humayun():
    # 1570: the tomb the Taj came after: red and white on a wide arcaded terrace, a marble dome 47 m up.
    k = Kit()
    m, trim, white, dark = red(), stone("red2", 0xC0694C), marble(), shadow()
    P, half = 6.6, 47.5
    for ax, az in SIDES:
        F = facing(ax * half, az * half, ax, az)
        niches(k, m, dark, F, -half, half, 0, P, 17, 0.62, 2.0, 0)
        k.box(trim, (2 * half + 0.6, 0.4, 1.0), (0, P, 0.1), F)
        for j in range(8):
            k.box(trim, (6, P * (8 - j) / 8, 0.7), (0, 0, 0.35 + j * 0.7), F)
    k.poly(stone("hterrace", 0xB9795C), (-half, P + 0.2, -half), (half, P + 0.2, -half), (half, P + 0.2, half), (-half, P + 0.2, half))
    a, H = 23.5, 21.0
    for ax, az in SIDES:
        # Each side: the great arch set back between two wings, each two floors of smaller ones.
        F = facing(ax * (a - 3), az * (a - 3), ax, az, P)
        recess(k, m, white, F, -8, 8, 0, 24, 0, 5.2, 9.6, 6.0, 4)
        k.poly(dark, *[F(s, q, -3.9) for s, q in pointed(0, 2.2, 0, 5, 2.2)])
        k.poly(dark, *[F(s, q, -3.9) for s, q in pointed(0, 2.2, 8.4, 11.4, 2.0)])
        for y, w, d in ((17.4, 14.6, 0.1), (0, 0.5, 0.1)):
            k.box(white, (w if y else 0.5, 0.5 if y else 17.4, d), (0 if y else 6.6, y, 0.05), F)
        k.box(white, (0.5, 17.4, 0.1), (-6.6, 0, 0.05), F)
        k.box(trim, (16.4, 0.4, 0.8), (0, 24, 0.1), F)
        battlements(k, trim, F, -8, 8, 24.4, 0.9, 1.0)
        for s in (-1, 1):
            G = facing(ax * a - az * s * 15.75, az * a + ax * s * 15.75, ax, az, P)
            for y in (0, 9.6):
                recess(k, m, white, G, -7.75, 7.75, y, y + 9.6, 0, 2.7, y + 4.6, 3.0, 2)
                k.poly(dark, *[G(p, q, -1.9) for p, q in pointed(0, 1.2, y + 0.4, y + 3.6, 1.3)])
                for p in (-5.6, 5.6):
                    k.poly(dark, *[G(p + u, q, 0.05) for u, q in pointed(0, 1.1, y + 1.4, y + 4.4, 1.2)])
                k.box(white, (15.4, 0.35, 0.1), (0, y + 9.0, 0.05), G)
            k.box(trim, (15.9, 0.4, 1.0), (0, 19.2, 0.2), G)
            battlements(k, trim, G, -7.75, 7.75, 19.6, 0.9, 1.0)
            I = facing(ax * (a - 1.5) - az * s * 8, az * (a - 1.5) + ax * s * 8, az * s, -ax * s, P)
            k.poly(m, I(-1.5, 0), I(1.5, 0), I(1.5, 19.2), I(-1.5, 19.2))
            pinnacle(k, white, ax * (a - 3) - az * s * 8, P + 24.4, az * (a - 3) + ax * s * 8, 0.45, 4.6)
            chhatri(k, trim, white, (ax * 17 - az * s * 14, P + 19.4, az * 17 + ax * s * 14), 2.2, 6.8, 8, gold()) if ax else None
        chhatri(k, trim, white, (ax * 16.5, P + 24.2, az * 16.5), 1.8, 5.6, 8, gold())
    k.poly(m, (-a, P + 19.4, -a), (a, P + 19.4, -a), (a, P + 19.4, a), (-a, P + 19.4, a))
    solid(k, m, -a + 3, a - 3, -8, 8, P + 19, P + 24.1)
    solid(k, m, -8, 8, -a + 3, a - 3, P + 19, P + 24.1)
    k.turned(m, [(10.8, P + 19), (10.8, P + 27), (11.3, P + 27.3), (11.3, P + 28), (10.4, P + 28.2)], 24)
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        G = facing(math.cos(t) * 10.72, math.sin(t) * 10.72, math.cos(t), math.sin(t), P)
        k.poly(white, *[G(p, q, 0.08) for p, q in pointed(0, 1.4, 24.6, 25.6, 1.0)])
    dome(k, white, (0, P + 28, 0), 10.4, 14.6, 1.06, 0.05, 36, gold(), 6)
    return k.node("humayuns-tomb", 7.0, 0.45, 8)


def lotus():
    # 1986: twenty-seven petals of white concrete under marble, in three rings of nine, forty metres to their tips.
    k = Kit()
    m, pool, rim, dark = marble(), mat("in_pool", 0x4F8FA0, 0.1, 0.3), stone("lred", 0xB98C70), glass(0x5A7078)

    def petal(turn, foot, tip, wide, open_, thick=0.5, n=9, q=7):
        """One petal: foot ( out, up ) and tip ( out, up ), how wide at its middle, how far it bows outward."""
        rows = [[], []]
        for side in (0, 1):
            for i in range(n + 1):
                t = i / n
                r = mix(foot[0], tip[0], t) + open_ * math.sin(math.pi * t ** 0.8)
                y = foot[1] + (tip[1] - foot[1]) * t ** 0.92
                w = wide * (1 - t ** 2.6) ** 0.8 * (0.62 + 0.38 * math.sin(math.pi * min(1, t * 1.25 + 0.1) * 0.62))
                row = []
                for j in range(q + 1):
                    u = 2 * j / q - 1
                    # (Folded along its middle, its edges further in.)
                    bow = -abs(u) ** 1.5 * w * 0.42 - side * thick
                    x, z = r + bow, u * w
                    row.append((x * math.cos(turn) - z * math.sin(turn), y, x * math.sin(turn) + z * math.cos(turn)))
                rows[side].append(row)
        k.grid(m, rows[0], angle=28)
        k.grid(m, rows[1], angle=28)
        edge = [r[0] for r in rows[0]] + [r[-1] for r in reversed(rows[0])], [r[0] for r in rows[1]] + [r[-1] for r in reversed(rows[1])]
        k.grid(m, [list(edge[0]), list(edge[1])], angle=40)

    Y = 4.0
    k.turned(rim, [(36, 0), (34, Y), (0.01, Y)], 36)
    for i in range(9):
        t = TAU * i / 9
        # The inner nine, almost closed; the middle nine over the hall; the outer nine open over the ways in.
        petal(t, (13.5, Y), (2.6, Y + 34.5), 7.2, 5.4)
        petal(t + TAU / 18, (17.5, Y), (9.6, Y + 26.5), 7.8, 4.8)
        petal(t, (21.0, Y), (31.0, Y + 14.8), 7.4, 0.8)
        # Glass between, and a pool round each side.
        G = facing(math.cos(t + TAU / 18) * 20, math.sin(t + TAU / 18) * 20, math.cos(t + TAU / 18), math.sin(t + TAU / 18), Y)
        k.poly(dark, G(-6, 0), G(6, 0), G(4.5, 6), G(-4.5, 6))
        c, s = math.cos(t + TAU / 18), math.sin(t + TAU / 18)
        rows = []
        for r in (38, 55):
            rows.append([(c * r - s * r * 0.24 * u, 1.05, s * r + c * r * 0.24 * u) for u in (-1, -0.33, 0.33, 1)])
        k.grid(pool, rows)
        line = rows[0] + rows[1][::-1]
        k.pipe(rim, line + [line[0]], 0.7, 4)
    k.turned(dark, [(6, Y + 24), (3, Y + 30), (0.01, Y + 31.5)], 18)
    k.turned(rim, [(58, 0), (57, 0.6), (30, 0.6)], 36)
    return k.node("lotus-temple", 7.0, 0.5, 12)


def colonnade(k, m, dark, F, s0, s1, y0, y1, n, r=0.55, deep=3.0):
    """Columns before a shaded wall."""
    k.poly(dark, F(s0, y0, -deep), F(s1, y0, -deep), F(s1, y1, -deep), F(s0, y1, -deep))
    k.poly(m, F(s0, y0, -deep), F(s1, y0, -deep), F(s1, y0, 0), F(s0, y0, 0))
    for i in range(n + 1):
        k.column(m, F, mix(s0 + r, s1 - r, i / n), -r * 1.3, y0, y1, r, 8)


def lutyens(k, F, half, top, base, m, r, dark, pane, n, foot=5.0):
    """A long front of his: a red base, cream walls with tall windows, a deep shading ledge, a parapet."""
    k.poly(r, F(-half, 0), F(half, 0), F(half, foot), F(-half, foot))
    k.panels(m, lambda u, v, d: F(mix(-half, half, u), mix(foot, top, v), d), n, base, (0.32, 0.2), 0.5, pane)
    k.box(r, (2 * half + 3, 0.35, 2.4), (0, top - 1.8, 1.0), F)
    k.box(m, (2 * half, 1.6, 0.8), (0, top, -0.4), F)


def rashtrapati():
    # 1929, Lutyens: the President's house: a colonnade 100 m long and the great copper-dark dome, on its red base.
    k = Kit()
    m, r, dark, pane, lead = stone("lcream", 0xE0C79C), stone("lred2", 0xB26A4C), shadow(), glass(0x3E474A), stone("ldome", 0x6F6A62, 0.6)
    # (Front to +x, east; along z. From the outline: a middle 70 m wide between two wings.)
    for x0, x1, z0, z1, n in ((-75, 82, -45, 45, 20), (62, 97, -98, -45, 9), (62, 97, 45, 98, 9), (-97, -62, -98, -45, 9), (-97, -62, 45, 98, 9)):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            if ax > 0 and x1 == 82:
                k.poly(r, F(-half, 0), F(half, 0), F(half, 5), F(-half, 5))
                colonnade(k, m, dark, F, -half, half, 5, 17, 22, 0.85, 4)
                k.box(r, (2 * half + 3, 0.4, 3), (0, 17.6, 1.0), F)
                k.box(m, (2 * half, 3.6, 1.4), (0, 17, -0.7), F)
                k.box(m, (2 * half, 1.4, 0.8), (0, 20.6, -0.4), F)
                for j in range(10):
                    k.box(m, (46 + j * 0.6, 5 * (10 - j) / 10, 0.9), (0, 0, 0.45 + j * 0.9), F)
            else:
                lutyens(k, F, half, 19, 2, m, r, dark, pane, max(3, round(half / 2.6)))
        k.poly(m, (x0, 19.2, z0), (x1, 19.2, z0), (x1, 19.2, z1), (x0, 19.2, z1))
    X = 50
    solid(k, m, X - 16, X + 16, -16, 16, 19, 24)
    for a in (-1, 1):
        for b in (-1, 1):
            chhatri(k, r, m, (X + a * 13.6, 24, b * 13.6), 2.0, 6.5, 4)
            chhatri(k, r, m, (76, 20.6, b * 33) if a > 0 else (90, 19.4, b * 72), 2.6, 7.0, 4)
    k.turned(m, [(13.8, 24), (13.8, 27), (12.6, 27.3), (12.6, 30)], 32, (X, 0, 0))
    # (The drum: a railing's pattern after Sanchi's stupa, then the smooth dome.)
    for y in (30.0, 32.4, 34.8):
        k.turned(m, [(12.6, y), (13.0, y + 0.1), (13.0, y + 1.4), (12.6, y + 1.5)], 32, (X, 0, 0))
    k.turned(dark, [(12.3, 30), (12.3, 37)], 32, (X, 0, 0))
    for i in range(32):
        t = TAU * i / 32
        k.box(m, (0.5, 7, 0.5), (X + math.cos(t) * 12.6, 30, math.sin(t) * 12.6))
    k.turned(m, [(12.6, 37), (13.2, 37.2), (13.2, 38.4), (12.0, 38.6)], 32, (X, 0, 0))
    k.turned(lead, [(12.1 * math.cos(i / 10 * math.pi / 2) + 0.02, 38.6 + 13.6 * math.sin(i / 10 * math.pi / 2)) for i in range(11)], 32, (X, 0, 0), angle=60)
    flag(k, (X, 52, 0), 8)
    return k.node("rashtrapati-bhavan", 9.0, 0.45, 6)


def secretariat(name="north-block", way=1):
    # 1927, Baker: the North Block and its twin: two long floors of columns on a red wall, a tall dome in the middle, a tower toward the hill's foot.
    k = Kit()
    m, r, dark, pane, lead = stone("lcream", 0xE0C79C), stone("lred2", 0xB26A4C), shadow(), glass(0x3E474A), stone("sdome", 0xD5BD93)
    # (Front to +x, over the avenue; along z, the hill's foot at -z.)
    boxes = ((-24, 34, -166, 170, 60, 3), (34, 70, -78, -46, 6, 0), (34, 70, 52, 86, 6, 0), (-70, -24, -80, -40, 7, 0), (-70, -24, 52, 100, 8, 0), (30, 44, -14, 14, 0, 0))
    for x0, x1, z0, z1, n, _ in boxes:
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            half = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            if ax > 0 and n < 60:
                k.poly(r, F(-half, 0), F(half, 0), F(half, 6.5), F(-half, 6.5))
                colonnade(k, m, dark, F, -half, half, 6.5, 17.5, 6, 0.8, 3)
                k.box(r, (2 * half + 3, 0.4, 2.8), (0, 18, 1), F)
                k.box(m, (2 * half, 4.2, 1.2), (0, 17.5, -0.6), F)
            else:
                lutyens(k, F, half, 20.5, 3, m, r, dark, pane, max(3, round(half / 3.4)), 6.5)
        k.poly(m, (x0, 20.6, z0), (x1, 20.6, z0), (x1, 20.6, z1), (x0, 20.6, z1))
        if n in (6, 7, 8):
            for a in (x0 + 4, x1 - 4):
                for b in (z0 + 4, z1 - 4):
                    chhatri(k, m, m, (a, 21.6, b), 2.2, 7.4, 8)
    F = facing(44.2, 0, 1, 0)
    recess(k, m, dark, F, -9, 9, 6.5, 24, 0, 5, 14.5, 5, 6)
    k.poly(r, F(-9, 0), F(9, 0), F(9, 6.5), F(-9, 6.5))
    solid(k, m, 18, 44, -13, 13, 20, 26)
    X = 26
    k.turned(m, [(11, 26), (11, 29), (9.6, 29.4)], 24, (X, 0, 0))
    k.turned(dark, [(8.6, 29.4), (8.6, 41)], 24, (X, 0, 0))
    for i in range(16):
        t = TAU * i / 16
        k.column(m, lambda s, y, d: (X + s, y, d), math.cos(t) * 9.4, math.sin(t) * 9.4, 29.4, 41, 0.7, 6)
    k.turned(m, [(8.6, 41), (10.8, 41), (10.8, 42.4), (9.6, 42.6), (9.6, 44.6), (9.2, 44.8)], 24, (X, 0, 0))
    k.turned(lead, [(9.2 * math.cos(i / 10 * math.pi / 2) + 0.02, 44.8 + 11.4 * math.sin(i / 10 * math.pi / 2)) for i in range(11)], 24, (X, 0, 0), angle=60)
    k.turned(m, [(1.8, 55.4), (1.8, 58.6), (2.1, 58.8), (0.1, 61.6)], 8, (X, 0, 0))
    # The tower.
    solid(k, m, 6, 18, -150, -138, 20, 40)
    k.box(r, (15, 0.5, 15), (12, 38, -144))
    colon = facing(12, -144, 1, 0)
    for a in (-4.4, 4.4):
        for b in (-4.4, 4.4):
            k.box(m, (2.2, 7, 2.2), (12 + a, 40, -144 + b))
    k.box(m, (12, 1.2, 12), (12, 47, -144))
    dome(k, m, (12, 48.2, -144), 4.4, 6.4, 1.0, 0.15, 16, m, 2.6)
    k.bent({}, lambda x, y, z: (x, y, z * way))
    return k.node(name, 9.0, 0.45, 6)


def south_block():
    return secretariat("south-block", -1)


def parliament():
    # 1927, Baker and Lutyens: a ring 170 m across, 144 columns round its upper floor.
    k = Kit()
    m, r, dark, pane = stone("lcream", 0xE0C79C), stone("lred2", 0xB26A4C), shadow(), glass(0x3E474A)
    R, n = 84, 144
    k.turned(r, [(R + 1, 0), (R + 1, 5.6), (R, 5.8)], 72)
    k.turned(dark, [(R - 4.5, 5.8), (R - 4.5, 16.4)], 72)
    k.turned(m, [(R, 5.8), (R - 4.5, 5.8)], 72)
    for i in range(n):
        t = TAU * i / n
        c, s = math.cos(t), math.sin(t)
        k.pipe(m, [(c * (R - 0.8), 5.8, s * (R - 0.8)), (c * (R - 0.8), 16.4, s * (R - 0.8))], [0.62, 0.52], 6, caps=False)
    k.turned(m, [(R - 4.5, 16.4), (R + 0.2, 16.4), (R + 0.2, 17.8), (R + 2, 18), (R + 2, 18.4), (R, 18.6), (R, 21.4), (R - 0.8, 21.4), (R - 0.8, 19), (R - 26, 19), (R - 26, 6)], 72)
    for i in range(48):
        t = TAU * (i + 0.5) / 48
        G = facing(math.cos(t) * (R + 0.9), math.sin(t) * (R + 0.9), math.cos(t), math.sin(t))
        k.poly(pane, G(-0.9, 1.6, 0.1), G(0.9, 1.6, 0.1), G(0.9, 4.4, 0.1), G(-0.9, 4.4, 0.1))
    k.turned(m, [(20, 6), (20, 24), (20.8, 24.4), (20.8, 25.4), (19.4, 25.6)], 32)
    k.turned(m, [(19.4 * math.cos(i / 8 * math.pi / 2) + 0.02, 25.6 + 9 * math.sin(i / 8 * math.pi / 2)) for i in range(9)], 32, angle=60)
    for i in range(3):
        t = TAU * (i + 0.5) / 3
        mark = k.mark()
        solid(k, m, 18, 60, -15, 15, 0, 22)
        c, s = math.cos(t), math.sin(t)
        k.bent(mark, lambda x, y, z: (x * c - z * s, y, x * s + z * c))
    k.poly(stone("lgrass", 0x6F8A4C), *[(math.cos(TAU * i / 36) * (R - 26), 0.3, math.sin(TAU * i / 36) * (R - 26)) for i in range(36)])
    for i in range(12):
        # The ways in: a porch at each of twelve.
        t = TAU * i / 12
        G = facing(math.cos(t) * (R + 1), math.sin(t) * (R + 1), math.cos(t), math.sin(t))
        if i % 3 == 0:
            k.box(m, (12, 6.4, 7), (0, 0, 3.5), G)
            k.poly(dark, *[G(a, b, 7.06) for a, b in pointed(0, 2.6, 0, 3.4, 1.6)])
            for s in (-4.6, 4.6):
                chhatri(k, r, m, G(s, 6.4, 4.4), 1.0, 3.2, 4)
    return k.node("parliament-house", 9.0, 0.45, 6)


def akshardham():
    # 2005: pink sandstone and white marble carved all over, nine domes, 43 m high, on a plinth of elephants.
    k = Kit()
    m, white, dark, trim = stone("ak", 0xD79C7C), stone("akwhite", 0xF0E6DA, 0.7), stone("akdark", 0x6B4334), stone("ak2", 0xE4B090)

    def cross(q):
        pts = []
        for sx, sz, rev in ((1, 1, False), (-1, 1, True), (-1, -1, False), (1, -1, True)):
            run = [(36, 10), (27, 10), (27, 17), (20, 17), (20, 23), (12, 23), (12, 32)]
            run = [(sx * x * q, sz * z * q) for x, z in run]
            pts += run[::-1] if rev else run
        return pts

    for q, y0, y1, mm in ((1.06, 0, 1.0, trim), (1.02, 1.0, 5.2, m), (1.05, 5.2, 5.9, trim)):
        pts = cross(q)
        k.grid(mm, [[(x, y0, z) for x, z in pts], [(x, y1, z) for x, z in pts]], True, 20)
        k.poly(mm, *[(x, y1, z) for x, z in pts])
    # (A row of elephants round the plinth: a hump and a trunk each.)
    pts = cross(1.02)
    for i, p in enumerate(pts):
        w = pts[(i + 1) % len(pts)]
        long = math.dist(p, w)
        n = int(long / 2.6)
        out = ((w[1] - p[1]) / long, -(w[0] - p[0]) / long)
        for j in range(n):
            t = (j + 0.5) / n
            x, z = mix(p[0], w[0], t) + out[0] * 0.3, mix(p[1], w[1], t) + out[1] * 0.3
            k.ball(trim, 0.95, (x, 2.9, z), (1, 1.15, 1), 6, 4)
    pts = cross(0.9)
    for i, p in enumerate(pts):
        w = pts[(i + 1) % len(pts)]
        long = math.dist(p, w)
        out = ((w[1] - p[1]) / long, -(w[0] - p[0]) / long)
        F = facing((p[0] + w[0]) / 2, (p[1] + w[1]) / 2, *out, 5.9)
        n = max(1, round(long / 3.1))
        for j in range(n + 1):
            s = mix(-long / 2, long / 2, j / n)
            k.turned(trim, [(0.62, 0), (0.62, 0.8), (0.4, 1.1), (0.48, 3), (0.36, 3.2), (0.48, 6.4), (0.8, 7.4)], 8, F(s, 0, 0))
        for j in range(n):
            s = mix(-long / 2, long / 2, (j + 0.5) / n)
            k.poly(dark, *[F(s + a, b, -0.9) for a, b in pointed(0, long / n * 0.36, 0, 4.6, 1.5)])
        k.poly(m, F(-long / 2, 0, -1.0), F(long / 2, 0, -1.0), F(long / 2, 8, -1.0), F(-long / 2, 8, -1.0))
    for q, y0, y1, mm in ((0.95, 13.3, 14.0, trim), (0.9, 14.0, 16.0, m), (0.93, 16.0, 16.6, trim)):
        pts = cross(q)
        k.grid(mm, [[(x, y0, z) for x, z in pts], [(x, y1, z) for x, z in pts]], True, 20)
        k.poly(mm, *[(x, y1, z) for x, z in pts])
        k.poly(mm, *[(x, y0, z) for x, z in pts])

    def stepped(x, z, r, y, h, n=20):
        """A dome as a temple's hall has: rings of carved stone, each in from the last, and a jar on top."""
        prof = []
        for i in range(9):
            t = i / 9
            w = r * math.cos(t * math.pi / 2) ** 0.9
            prof += [(w, y + h * math.sin(t * math.pi / 2) * 0.94), (w * 1.03, y + h * math.sin(t * math.pi / 2) * 0.94 + h * 0.03)]
        k.turned(white if r > 6 else trim, prof + [(0.3, y + h)], n, (x, 0, z), angle=15)
        k.turned(gold(), [(r * 0.12, y + h * 0.95), (r * 0.18, y + h * 1.06), (r * 0.06, y + h * 1.14), (0.02, y + h * 1.3)], 8, (x, 0, z))

    k.turned(m, [(12.5, 16.4), (12.5, 21), (13.0, 21.4), (13.0, 22.2), (11.6, 22.4)], 24)
    for i in range(24):
        t = TAU * i / 24
        k.pipe(trim, [(math.cos(t) * 12.6, 16.6, math.sin(t) * 12.6), (math.cos(t) * 12.6, 21, math.sin(t) * 12.6)], 0.4, 5)
    stepped(0, 0, 11.6, 22.2, 13.5, 28)
    for x, z, r in ((25, 0, 6.4), (-25, 0, 6.4), (0, 21, 6.4), (0, -21, 6.4), (16.5, 13.5, 4.4), (-16.5, 13.5, 4.4), (16.5, -13.5, 4.4), (-16.5, -13.5, 4.4)):
        k.turned(m, [(r * 1.08, 16.4), (r * 1.08, 18.6), (r * 1.14, 19), (r, 19.3)], 16, (x, 0, z))
        stepped(x, z, r, 19.2, r * 1.15, 16)
    F = facing(38, 0, 1, 0)
    for j in range(8):
        k.box(trim, (13, 5.9 * (8 - j) / 8, 0.8), (0, 0, 0.4 + j * 0.8), F)
    return k.node("akshardham", 7.0, 0.45, 8)


NAMES = {"gateway": "gateway-of-india", "taj_palace": "taj-mahal-palace", "bmc": "bmc-building", "rajabai": "rajabai-tower", "csmvs": "csmvs-museum", "humayun": "humayuns-tomb", "lotus": "lotus-temple", "rashtrapati": "rashtrapati-bhavan", "secretariat": "north-block", "parliament": "parliament-house"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (gateway, taj_palace, csmt, bmc, rajabai, csmvs, antilia, haji_ali, india_gate, red_fort, jama_masjid, qutub_minar, humayun, lotus, rashtrapati, secretariat, south_block, parliament, akshardham)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
