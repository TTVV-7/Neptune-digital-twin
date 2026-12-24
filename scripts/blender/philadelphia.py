"""Philadelphia's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=philadelphia bl/bin/python scripts/blender/philadelphia.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, cupola, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mix, portico, rail, statue, tone  # noqa: E402
from montreal import dial, dormer, gable, lancet, pinnacle  # noqa: E402
from north import laid, stars_and_stripes  # noqa: E402
from towers import banded, ccw, fins, out_of, prism, walls  # noqa: E402


def quoins(k, m, box, y0, y1, w=1.0):
    """Stone down a block's corners."""
    x0, x1, z0, z1 = box
    for x in (x0, x1):
        for z in (z0, z1):
            k.box(m, (w * 1.5, y1 - y0, w * 1.5), (x, y0, z))


def city_hall():
    # City Hall, 1901: Second Empire marble round a court, slate mansards, and a tower of 167 m with William Penn in bronze on top.
    k = Kit()
    stone, trim, pane, slate, iron, bronze = tone("pc_stone", 0xCBC3B2), tone("pc_trim", 0xDDD6C6), glass(0x3A424A), tone("pc_slate", 0x5B6570), tone("pc_iron", 0xC9CCC6, 0.6, 0.2), tone("pc_bronze", 0x5D6B5C, 0.6, 0.3)
    rows = [(0, 7, "arch"), (7, 15.5, "sq"), (15.5, 24, "sq")]

    def roof(box, y0, y1, inset, per=7.4, big=1.0):
        hipped(k, slate, box, y0, y1, inset, iron)
        x0, x1, z0, z1 = box
        k.pipe(trim, [(x0 + inset, y1, z0 + inset), (x1 - inset, y1, z0 + inset), (x1 - inset, y1, z1 - inset), (x0 + inset, y1, z1 - inset), (x0 + inset, y1, z0 + inset)], 0.35, 4)
        for ax, az in SIDES:
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            n = max(1, round((2 * h - 5) / per))
            for i in range(n):
                dormer(k, trim, pane, slate, lambda s, y, d=0.0, F=F: F(s, y, d - 0.9), -h + 2.5 + (i + 0.5) * (2 * h - 5) / n, y0 + 0.8, 3 * big, 4 * big, 3.4)

    # Four wings round the court.
    for box in ((38, 59, -60, 60), (-61, -40, -60, 60), (-41, 39, 36, 59), (-41, 39, -60, -37)):
        mass(k, stone, trim, pane, box, rows, 6.2, 0.42, 0.7, None, 1.6, (7.4, 23.6, 0.55), lintels=False)
        roof(box, 25, 33, 4.4)
    # Corners, and the pavilions in the middle of each side with their great arches.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = (57 if a > 0 else -58), b * 57
            box = (x - 8, x + 8, z - 8, z + 8)
            mass(k, stone, trim, pane, box, rows + [(24, 29, "sq")], 5.2, 0.42, 0.7, None, 1.6, (7.4, 28.6, 0.6), lintels=False)
            roof(box, 30, 41, 3.6, 6.5, 1.1)
    for ax, az, x, z in ((-1, 0, -60, 0), (0, 1, -2, 57), (0, -1, -2, -57), (1, 0, 58, 0)):
        w, d = 13.4, 11
        box = (x - d, x + d, z - w, z + w) if ax else (x - w, x + w, z - d, z + d)
        mass(k, stone, trim, pane, box, rows + [(24, 32, "sq")], 5.4, 0.42, 0.8, None, 1.8, (7.4, 31.6, 0.65), lintels=False)
        roof(box, 33.6, 47, 4.4, 6, 1.3)
        F = facing(x + ax * d, z + az * d, ax, az)
        k.box(stone, (12, 14, 1.4), (0, 0, 0.6), F)
        laid(k, trim, lambda s, y, q=0.0, F=F: F(s, y, q + 1.4), -5, 5, 0, 12.4, 0, 3, 7, 0.05, 1.2, 10, (0.6, 0.4), tone("pc_dark", 0x2C2B2A), lift=0.1)
        for s in (-7.6, -5.4, 5.4, 7.6):
            k.column(trim, F, s, 1.9, 7.6, 23, 0.7, 7)
            k.column(trim, F, s, 1.7, 24.4, 31.4, 0.5, 6)
        k.box(trim, (18, 1.4, 2.8), (0, 23, 1.2), F)
        k.poly(trim, F(-9.4, 34, 1.6), F(9.4, 34, 1.6), F(0, 39, 1.6))
        k.box(trim, (18.8, 0.8, 2.4), (0, 33.2, 0.6), F)
        statue(k, tone("pc_figure", 0xD6D0C2), F(0, 38.6, 1.2), 3.6, math.atan2(az, ax))
    # The tower: 27 m square, set back floor by floor, clocks on every side, iron above the stone.
    x = 36
    for w, y0, y1 in ((13.4, 0, 45), (12, 45, 70), (11, 70, 88), (10.4, 88, 103)):
        for ax, az in SIDES:
            T = facing(x + ax * w, az * w, ax, az)
            k.poly(stone, T(-w, y0), T(w, y0), T(w, y1), T(-w, y1))
            for e in (-1, 1):
                k.box(trim, (2.6, y1 - y0, 0.9), (e * (w - 1.3), y0, 0.3), T)
            if y0 >= 45:
                for s in (-w * 0.36, w * 0.36):
                    laid(k, trim, T, s - w * 0.34, s + w * 0.34, y0 + 2, y1 - 1.6, s, w * 0.2, y1 - 3.4 - w * 0.2, y0 + 3.4, 0.9, 5, (0.45, 0.3), pane)
                for s in (-w * 0.72, 0, w * 0.72):
                    k.column(trim, T, s, 0.8, y0 + 2, y1 - 1.8, 0.55, 6)
            ledge(k, trim, T, -w - 1, w + 1, y1 - 1.2, 1.3, 1.5)
        k.poly(trim, *[(x + a * w, y1, b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    for ax, az in SIDES:
        T = facing(x + ax * 9, az * 9, ax, az)
        k.poly(iron, T(-7, 103), T(7, 103), T(7, 119), T(-7, 119))
        dial(k, T, 0, 110, 4.1, 0.2, 0xF3E9B8)
        ledge(k, iron, T, -7.6, 7.6, 118, 1.2, 1.2)
        k.poly(iron, T(-6, 119.2, 0.4), T(6, 119.2, 0.4), T(0, 124.6, 0.4))
        # The groups on the corners.
        u = facing(x + (ax - az) * 8, (az + ax) * 8, ax, az)
        k.box(iron, (3.4, 16, 3.4), (0, 103, -0.6), u)
        statue(k, bronze, u(0, 119.4, -0.4), 7.4, math.atan2(az + ax, ax - az))
    for ax, az in SIDES:
        t = math.atan2(az, ax) + TAU / 8
        a, b = facing(x + ax * 9, az * 9, ax, az), None
        k.poly(iron, a(7, 103), (x + (ax - az) * 8.2, 103, (az + ax) * 8.2), (x + (ax - az) * 8.2, 119, (az + ax) * 8.2), a(7, 119))
        k.poly(iron, (x + (ax + az) * 8.2, 103, (az - ax) * 8.2), a(-7, 103), a(-7, 119), (x + (ax + az) * 8.2, 119, (az - ax) * 8.2))
        del t, b
    k.turned(iron, [(9.4, 119), (8.6, 123), (6.8, 129), (5.6, 134), (5.0, 137), (5.6, 137.4), (5.6, 138.6), (3.6, 139), (3.4, 143.6), (4.2, 144), (4.2, 145), (2.6, 146.4), (1.9, 151), (2.4, 151.6), (2.4, 153), (1.2, 155.6)], 16, (x, 0, 0), angle=25)
    statue(k, bronze, (x, 155.4, 0), 11.4, math.atan2(-0.7, 0.7))
    return k.node("city-hall-philadelphia", 9.0, 0.45, 10, broad=True)


def independence():
    # Independence Hall, 1753: red brick and white wood, its steeple on the garden side, low arcades out to a wing on each hand.
    k = Kit()
    brick, white, pane, roof, copper = tone("ih_brick", 0xA35A43), tone("ih_white", 0xEFEAE0), glass(0x46525C), tone("ih_roof", 0x6A6A66), tone("ih_copper", 0x8B9A92, 0.7)

    def windows(F, half, ys, n, h=2.6, w=1.4):
        for y in ys:
            for i in range(n):
                s = mix(-half, half, (i + 0.5) / n)
                k.box(white, (w + 0.4, h + 0.4, 0.16), (s, y - 0.2, 0.02), F)
                k.poly(pane, *[F(s + a * w / 2, y + b * h, 0.13) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))])
                k.box(white, (0.09, h, 0.05), (s, y, 0.13), F)
                k.box(white, (w, 0.09, 0.05), (s, y + h / 2, 0.13), F)
    # The hall. (+x is the garden side, where the tower stands; the square and the street are at -x.)
    x0, x1 = -11.5, 2.6
    mass(k, brick, white, pane, (x0, x1, -16, 16), [(0, 11.4, "blank")], 4, roof=roof, crown=0.6)
    hipped(k, roof, (x0 + 0.4, x1 - 0.4, -15.6, 15.6), 11.9, 15.4, 5.4)
    rail(k, white, facing(x0 + 4.4, 0, -1, 0), -9.6, 9.6, 14.8, 1.2, d=0.4, step=1.6)
    rail(k, white, facing(x1 - 4.4, 0, 1, 0), -9.6, 9.6, 14.8, 1.2, d=0.4, step=1.6)
    for z in (-16, 16):
        k.box(brick, (12, 14.4, 1.0), (-4.5, 0, z * 0.985))
        for x in (-9, 0):
            k.box(brick, (2.6, 17.6, 1.4), (x, 0, z * 0.985))
            k.box(white, (3.0, 0.4, 1.8), (x, 17.2, z * 0.985))
    F = facing(x0, 0, -1, 0)
    windows(F, 15.4, (1.9, 7.4), 9)
    for y in (6.0, 11.0):
        ledge(k, white, F, -16, 16, y, 0.35, 0.35)
    k.box(white, (2.6, 4.6, 0.4), (0, 0.4, 0.1), F)
    k.box(tone("ih_door", 0xE4DED0), (1.7, 3.6, 0.2), (0, 0.4, 0.3), F)
    k.box(white, (5, 0.5, 2.4), (0, 0, 1.2), F)
    k.poly(white, F(-1.8, 5, 0.6), F(1.8, 5, 0.6), F(0, 6.2, 0.6))
    F = facing(x1, 0, 1, 0)
    for e in (-1, 1):
        G = lambda s, y, d=0.0, F=F, e=e: F(s + e * 10.8, y, d)  # noqa: E731
        windows(G, 5, (1.9, 7.4), 3)
    ledge(k, white, F, -16, 16, 6.0, 0.35, 0.35)
    # The steeple.
    x = 7.3
    for w, y0, y1, m in ((4.9, 0, 21, brick), (4.1, 21, 27.6, white), (3.1, 27.6, 29.6, white)):
        for ax, az in SIDES:
            T = facing(x + ax * w, az * w, ax, az)
            k.poly(m, T(-w, y0), T(w, y0), T(w, y1), T(-w, y1))
            ledge(k, white, T, -w - 0.4, w + 0.4, y1 - 0.4, 0.5, 0.6)
            if m is brick:
                for y in (6, 12.6, 16.8):
                    ledge(k, white, T, -w - 0.15, w + 0.15, y, 0.4, 0.35)
                windows(T, 3.6, (8,), 2)
                windows(T, 1, (13.4,), 1, 2.4, 1.5)
                k.poly(white, T(-2.4, 16, 0.1), T(2.4, 16, 0.1), T(0, 17.4, 0.4))
            elif y0 == 21:
                dial(k, T, 0, 24.4, 1.35, 0.1, 0xE9ECE4)
                for e in (-1, 1):
                    k.box(white, (0.7, 6.4, 0.3), (e * (w - 0.5), 21, 0.1), T)
        k.poly(white, *[(x + a * w, y1, b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    T = facing(x + 4.9, 0, 1, 0)
    laid(k, white, T, -2, 2, 0.2, 5.6, 0, 1.2, 3.6, 0.3, 0.3, 8, (0.35, 0.25), tone("ih_dark", 0x3B3630))
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(white, [(0.35, 21), (0.35, 22.4), (0.5, 22.8), (0.1, 24)], 6, (x + a * 4.6, 0, b * 4.6))
    k.turned(white, [(2.7, 29.6), (2.7, 30.4)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        k.pipe(white, [(x + math.cos(t) * 2.3, 30.4, math.sin(t) * 2.3), (x + math.cos(t) * 2.3, 34.2, math.sin(t) * 2.3)], 0.26, 6)
    k.turned(tone("ih_bell", 0x6A5A3A, 0.5, 0.5), [(0.9, 31.4), (0.7, 32.2), (0.5, 33.2), (0.05, 33.5)], 12, (x, 0, 0))
    k.turned(white, [(2.7, 34.2), (2.9, 34.8), (2.5, 35.1)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    k.turned(copper, [(2.5, 35.1), (2.2, 36.4), (1.4, 37.6), (1.0, 38), (1.0, 39.6), (1.2, 39.8), (0.7, 40.8), (0.25, 43), (0.06, 49)], 12, (x, 0, 0), angle=30)
    k.ball(tone("ih_gold", 0xD2A640, 0.35, 0.8), 0.4, (x, 46, 0), segs=8, rings=6)
    # The arcades and the two wings.
    for e in (-1, 1):
        for q in (0, 1):
            H = facing(-6 if q else -9.6, e * 21, 1 if q else -1, 0)
            for i in range(3):
                s = -4.4 + i * 4.4
                k.arch(brick, H, s - 2.2, s + 2.2, 0, 4.6, s, 1.5, 2.4, 0.02, 0.5, 8, (0.25, 0.15), None)
        k.poly(roof, (-10, 4.6, e * 16), (-5.6, 4.6, e * 16), (-5.6, 4.6, e * 27), (-10, 4.6, e * 27))
        z = sorted((e * 26.6, e * 41.5))
        mass(k, brick, white, pane, (-12, -2.4, *z), [(0, 6.2, "blank")], 4, crown=0.4)
        hipped(k, roof, (-12.4, -2, z[0] - 0.4, z[1] + 0.4), 6.5, 10, 4.6)
        for ax, az in SIDES:
            H = facing(-7.2 + ax * 4.8, sum(z) / 2 + az * 7.45, ax, az)
            windows(H, 6.6 if ax else 4, (0.9, 3.7), 5 if ax else 2, 1.8, 1.1)
    return k.node("independence-hall", 5.0, 0.45, 14)


def art_museum():
    # The Museum of Art, 1928: golden stone temples round a court on a hill, green-blue tiles, and the seventy-two steps everyone runs up.
    k = Kit()
    stone, trim, pane, roof, paint = tone("pm_stone", 0xD2AE72), tone("pm_trim", 0xE0C48F), glass(0x3E5266), tone("pm_roof", 0x5E9A9A, 0.7), tone("pm_paint", 0x4A7FA0)
    rows = [(0, 6, "sq"), (6, 13.6, "sq"), (13.6, 19, "sq")]
    for box in ((-39, -8, -86, 86), (-10, 38, 54, 81), (-10, 38, -81, -54)):
        mass(k, stone, trim, pane, box, rows, 6.4, 0.34, 0.6, roof, 1.6)
    # The temples: the big one at the court's back, one at each wing's end, one on the river side.
    for x, z, d, w, n, deep, top in ((-8, 0, 1, 19, 8, 12, 21), (38, 67, 1, 19, 6, 11, 19), (38, -67, 1, 19, 6, 11, 19), (-39, 0, -1, 19, 8, 13, 21)):
        body = sorted((x, x + d * 18))
        mass(k, stone, trim, pane, (*body, z - w, z + w), [(0, top + 2.4, "blank")], 6, crown=0)
        F = facing(x + d * 18, z, d, 0)
        portico(k, trim, F, w, deep, 3.0, top - 3, n, 1.15, 2.6, 8, 6.4, stone)
        ridge = sorted((x - d * 2, x + d * (18 + deep + 0.4)))
        gable(k, roof, (*ridge, z - w - 0.8, z + w + 0.8), top + 0.2, top + 6.9, paint)
        for s in range(3 if n == 6 else 5):
            u = (s - (1 if n == 6 else 2)) * 5
            k.box(pane, (2.8, 10, 0.2), (u, 4.4, 0.1), F)
            for y in (6.4, 8.8, 11.2):
                k.box(trim, (2.8, 0.2, 0.16), (u, y, 0.26), F)
        for s in (-w, 0, w):
            px, py, pz = F(s * 1.02, top + (6.6 if s == 0 else 0.4), deep)
            k.turned(tone("pm_griffin", 0x7FB0A0, 0.6), [(0.9, py), (1.2, py + 0.8), (0.5, py + 1.8), (0.1, py + 3)], 6, (px, 0, pz))
    # The court and the steps down to the oval.
    pave = tone("pm_pave", 0xC9BC9C)
    k.box(pave, (70, 9, 100), (28, -8.8, 0))
    x, y = 62, 0.2
    for f in range(4):
        for i in range(9):
            y -= 0.24
            k.box(trim if i % 2 else pave, (0.72, y + 14, 46 + f * 3), (x + 0.36, -14, 0))
            x += 0.72
        k.box(pave, (3.4, y + 14, 48 + f * 3), (x + 1.7, -14, 0))
        for e in (-1, 1):
            k.box(stone, (9.9, 3 + 14, 2.4), (x - 1.5, y - 13.4 - 0.6 + 1.4, e * (25.4 + f * 1.5)))
        x += 3.4
    for e in (-1, 1):
        stars_and_stripes(k, (46, 0, e * 30), 26)
    # The fountain in the court.
    k.turned(stone, [(7, 0), (7, 0.9), (6.4, 0.9), (6.4, 0.4), (0.1, 0.4)], 20, (30, 0, 0))
    k.turned(tone("pm_water", 0x8FB6C4, 0.2), [(6.4, 0.6), (0.1, 0.62)], 20, (30, 0, 0))
    return k.node("art-museum-philadelphia", 10.0, 0.45, 10, broad=True)


def thirtieth():
    # 30th Street Station, 1933: a limestone block over a great hall, a porch of six columns 22 m high at each end.
    k = Kit()
    stone, trim, pane, roof = tone("ts_stone", 0xCFC2A6), tone("ts_trim", 0xDFD4BC), glass(0x47525A), tone("ts_roof", 0xA59F92)
    # (Its porches face the river, +x, and 30th Street, -x.)
    mass(k, stone, trim, pane, (-14, 80, -97, 97), [(0, 7, "sq"), (7, 14, "sq"), (14, 19, "sq")], 7, 0.44, 0.7, roof, 1.6)
    mass(k, stone, trim, pane, (-34, 101, -23, 21), [(0, 31, "blank")], 7, roof=roof, crown=2)
    for e in (-1, 1):
        F = facing(33, -1 + e * 22, 0, e)
        for i in range(12):
            s = (i - 5.5) * 7.4
            k.box(trim, (4.2, 11.6, 0.3), (s, 18.4, 0), F)
            k.box(pane, (3.4, 11, 0.4), (s, 18.7, 0), F)
            for q in (-0.9, 0.9):
                k.box(trim, (0.2, 11, 0.12), (s + q, 18.7, 0.4), F)
    for d, x in ((1, 101), (-1, -34)):
        F = facing(x, -1, d, 0)
        k.box(trim, (46, 1.2, 9), (0, 0, 4), F)
        for i in range(6):
            k.column(trim, F, (i - 2.5) * 6.2, 5.8, 1.2, 23, 1.25, 14)
        for e in (-1, 1):
            k.box(stone, (5.4, 30, 8), (e * 19.6, 0, 3.6), F)
        k.box(stone, (44.6, 7, 8.6), (0, 23, 3.8), F)
        ledge(k, trim, F, -22.4, 22.4, 29.4, 1.0, 9.2)
        for i in range(5):
            k.box(pane, (4, 16, 0.3), ((i - 2) * 6.2, 2.4, 0.1), F)
            for y in (7, 11, 15):
                k.box(trim, (4, 0.3, 0.2), ((i - 2) * 6.2, y, 0.35), F)
    hipped(k, roof, (-32, 99, -21, 19), 32, 35.6, 18)
    stars_and_stripes(k, (92, 33, -1), 12)
    return k.node("thirtieth-street-station", 9.0, 0.45, 10, broad=True)


def masonic():
    # The Masonic Temple, 1873: grey granite Norman, a carved round-arched porch, one great tower at the corner and turrets at the rest.
    k = Kit()
    stone, trim, pane, roof, dark = tone("mt_stone", 0xC0B49B), tone("mt_trim", 0xD3C9B2), glass(0x38414A), tone("mt_roof", 0x8D9490), tone("mt_dark", 0x33302C)
    rows = [(0, 9, "arch"), (9, 19, "arch"), (19, 26, "arch")]
    mass(k, stone, trim, pane, (-36, 35, -21, 21), rows, 5.2, 0.4, 0.8, None, 1.8, (0, 25.6, 0.5))
    hipped(k, roof, (-35.4, 34.4, -20.4, 20.4), 26.4, 31, 7)
    # Gables along the walls, a little battlement of arches under the eaves.
    for ax, az in SIDES:
        F = facing(-0.5 + ax * 35.5, az * 21, ax, az)
        h = 21 if ax else 35.5
        for s in ((0,) if ax else (-20, 0, 20)):
            w = 6.4
            k.poly(stone, F(s - w, 24, 0.6), F(s + w, 24, 0.6), F(s + w, 28, 0.6), F(s, 35, 0.6), F(s - w, 28, 0.6))
            for e in (-1, 1):
                k.pipe(trim, [F(s, 35.4, 0.6), F(s + e * (w + 0.4), 28, 0.6)], 0.35, 4)
                pinnacle(k, trim, F(s + e * w, 27, 0.6), 0.6, 5)
                k.poly(roof, F(s, 35, 0.5), F(s + e * w, 28, 0.5), F(s + e * w, 28, -6), F(s, 35, -6))
            laid(k, trim, lambda a, b, d=0.0, F=F: F(a, b, d + 0.6), s - 3, s + 3, 25, 32, s, 1.6, 29, 26, 0.5, 8, (0.4, 0.3), pane)
        for i in range(round(2 * h / 1.6)):
            k.box(trim, (0.7, 0.9, 0.5), (-h + 0.8 + i * 1.6, 25, 0.3), F)
    # The porch: ring inside ring, each cut with zigzags.
    F = facing(35, 3, 1, 0)
    k.poly(stone, F(-8, 0, 3), F(8, 0, 3), F(8, 11, 3), F(0, 16, 3), F(-8, 11, 3))
    for e in (-1, 1):
        k.poly(stone, F(e * 8, 0, 3), F(e * 8, 0, 0), F(e * 8, 11, 0), F(e * 8, 11, 3))
        k.poly(roof, F(e * 8, 11, 3), F(0, 16, 3), F(0, 16, 0), F(e * 8, 11, 0))
    for j, r in enumerate((6, 5.2, 4.4, 3.6)):
        pts = [F(-r, 0, 3.2 - j * 0.1)] + [F(-math.cos(math.pi * i / 14) * r, 5 + math.sin(math.pi * i / 14) * r + (0.18 if i % 2 else 0), 3.2 - j * 0.1) for i in range(15)] + [F(r, 0, 3.2 - j * 0.1)]
        k.pipe(trim if j % 2 else stone, pts, 0.42, 5)
    k.poly(dark, F(-3.4, 0, 3.1), F(3.4, 0, 3.1), *[F(math.cos(math.pi * i / 10) * 3.4, 5 + math.sin(math.pi * i / 10) * 3.4, 3.1) for i in range(11)])
    laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.3), -6, 6, 13, 25, 0, 4, 18.6, 14, 1.0, 12, (0.8, 0.5), pane, lift=0.3)
    # The tower, 76 m, and the turrets.
    x, z = 31, -17
    for w, y0, y1 in ((6.4, 0, 30), (5.9, 30, 50), (5.6, 50, 64)):
        for ax, az in SIDES:
            T = facing(x + ax * w, z + az * w, ax, az)
            k.poly(stone, T(-w, y0), T(w, y0), T(w, y1), T(-w, y1))
            for s in ((-2.4, 2.4) if y0 < 50 else (0,)):
                half = 1.1 if y0 < 50 else 2.6
                for y in ((y0 + 2, y0 + 11.5) if y0 < 50 else (y0 + 1,)):
                    laid(k, trim, T, s - half - 0.9, s + half + 0.9, y, y + (8 if y0 < 50 else 12), s, half, y + (5.4 if y0 < 50 else 8), y + 1, 0.6, 8, (0.4, 0.3), dark if y0 >= 50 else pane)
            ledge(k, trim, T, -w - 0.6, w + 0.6, y1 - 0.8, 1, 0.9)
        k.poly(roof, *[(x + a * w, y1, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    for a in (-1, 1):
        for b in (-1, 1):
            k.turned(trim, [(1.6, 26), (1.6, 64), (2.0, 65), (2.0, 68), (1.4, 68.6), (1.2, 71), (0.1, 76)], 8, (x + a * 6, 0, z + b * 6), angle=20)
    for px, pz, top in ((33, 19, 40), (-34, 19, 38), (-34, -19, 38)):
        k.turned(stone, [(3, 0), (3, 27), (3.5, 28), (3.5, 30), (2.7, 30.6), (2.7, top - 6), (3.2, top - 5.4), (0.1, top + 3)], 8, (px, 0, pz), angle=20)
    return k.node("masonic-temple-philadelphia", 7.0, 0.45, 12)


def christ_church():
    # Christ Church, 1744 and 1754: Georgian brick, a great arched window, urns along the eaves, and a white steeple of 60 m.
    k = Kit()
    brick, white, pane, roof = tone("ch_brick", 0x99523D), tone("ch_white", 0xEDE8DC), glass(0x44505A), tone("ch_roof", 0x7D8A84, 0.8)
    mass(k, brick, white, pane, (-17.5, 9, -9.8, 9.8), [(0, 6.4, "arch"), (6.4, 13, "arch")], 4.4, 0.4, 0.4, None, 0.9, (0, 12.8, 0.3))
    gable(k, roof, (-17.5, 9, -7, 7), 13.4, 18, brick)
    for e in (-1, 1):
        F = facing(-4.2, e * 9.8, 0, e)
        rail(k, white, F, -13, 13, 13.4, 1.0, d=-0.2, step=1.6)
        for i in range(7):
            k.turned(white, [(0.4, 14.4), (0.55, 15.2), (0.25, 15.8), (0.3, 16.2), (0.05, 17.2)], 6, F(-13 + i * 26 / 6, 0, -0.2))
    F = facing(-17.5, 0, -1, 0)
    laid(k, white, F, -4, 4, 2, 13, 0, 2.6, 8.6, 2.6, 0.6, 10, (0.6, 0.4), pane)
    for s in (-1.3, 0, 1.3):
        k.box(white, (0.18, 8, 0.15), (s, 2.8, -0.5), F)
    x, w = 13.6, 4.7
    for ax, az in SIDES:
        T = facing(x + ax * w, az * w, ax, az)
        k.poly(brick, T(-w, 0), T(w, 0), T(w, 27), T(-w, 27))
        for y, h in ((1, 6), (9, 5.4), (17, 5.4)):
            laid(k, white, T, -1.9, 1.9, y, y + h, 0, 1.1, y + h - 2, y + 0.5, 0.35, 8, (0.35, 0.25), pane)
        for y in (7.8, 15.6, 26):
            ledge(k, white, T, -w - 0.3, w + 0.3, y, 0.5, 0.45)
        rail(k, white, T, -w + 0.2, w - 0.2, 27, 1.1, d=0, step=1.8)
        S = facing(x + ax * 3.4, az * 3.4, ax, az)
        k.poly(white, S(-3.4, 27), S(3.4, 27), S(3.4, 32), S(-3.4, 32))
        dial(k, S, 0, 29.6, 1.1, 0.05, 0xE4E0D2)
        ledge(k, white, S, -3.9, 3.9, 31.6, 0.6, 0.6)
    k.turned(white, [(3, 32), (3, 33)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * i / 8
        T = facing(x + math.cos(t) * 2.7, math.sin(t) * 2.7, math.cos(t), math.sin(t))
        k.arch(white, T, -1.13, 1.13, 33, 39.4, 0, 0.66, 37, 33.6, 0.35, 8, (0.18, 0.12), tone("ch_dark", 0x3C3A36))
    k.turned(white, [(3.0, 39.3), (3.3, 39.8), (3.3, 40.2), (2.5, 40.8), (2.3, 42), (2.3, 43), (2.6, 43.3), (1.5, 44.6), (1.3, 46), (0.08, 58)], 8, (x, 0, 0), turn=TAU / 16, angle=20)
    k.pipe(tone("ch_gold", 0xD2A640, 0.35, 0.8), [(x, 57.6, 0), (x, 61, 0)], 0.1, 4)
    k.ball(tone("ch_gold", 0xD2A640, 0.35, 0.8), 0.4, (x, 59, 0), segs=8, rings=6)
    return k.node("christ-church-philadelphia", 5.0, 0.45, 14)


def second_bank():
    # The Second Bank of the United States, 1824: the Parthenon in Pennsylvania marble, eight Doric columns at each end.
    k = Kit()
    stone, trim, pane, roof = tone("sb_stone", 0xD9D7D0), tone("sb_trim", 0xE8E6DF), glass(0x4A545C), tone("sb_roof", 0x9BA0A0)
    k.box(stone, (50, 2.4, 27), (0, 0, 0))
    mass(k, stone, trim, pane, (-19, 19, -13, 13), [(2.4, 7, "sq"), (7, 11.6, "sq")], 4.6, 0.32, 0.5, roof, 0.4)
    for d in (-1, 1):
        F = facing(d * 25, 0, d, 0)
        for i in range(8):
            k.column(trim, F, (i - 3.5) * 3.5, -1.4, 2.4, 11.6, 0.85, 14)
        for i in range(7):
            k.box(trim, (26 + i * 0.3, 2.4 * (7 - i) / 8, 0.45), (0, 0, 0.2 + i * 0.45), F)
        k.box(tone("sb_door", 0x5A4A3A), (2.6, 5.4, 0.2), (0, 2.4, -5.9), F)
    k.box(stone, (50.4, 1.9, 27), (0, 11.6, 0))
    for e in (-1, 1):
        F = facing(0, e * 13.5, 0, e)
        for i in range(25):
            k.box(trim, (0.8, 1.1, 0.2), (-24 + i * 2, 12.1, 0), F)
    for d in (-1, 1):
        F = facing(d * 25.2, 0, d, 0)
        for i in range(13):
            k.box(trim, (0.8, 1.1, 0.2), (-12 + i * 2, 12.1, 0), F)
    gable(k, roof, (-25.8, 25.8, -14.1, 14.1), 13.5, 18.4, stone)
    k.box(trim, (51.8, 0.4, 28.2), (0, 13.3, 0))
    return k.node("second-bank-philadelphia", 5.0, 0.45, 14)


def first_bank():
    # The First Bank of the United States, 1797: a marble porch of six Corinthian columns on a brick block, an eagle in its pediment.
    k = Kit()
    stone, trim, brick, pane, roof = tone("fb_stone", 0xD6D2C6), tone("fb_trim", 0xE6E2D6), tone("fb_brick", 0x9C5A45), glass(0x46505A), tone("fb_roof", 0x8B8E8C)
    mass(k, brick, trim, pane, (-13, 8.4, -14, 14), [(0, 1.4, "blank"), (1.4, 6.6, "sq"), (6.6, 12, "sq"), (12, 14.4, "sq")], 4.6, 0.34, 0.3, roof, 1.2)
    F = facing(8.4, 0, 1, 0)
    front(k, stone, trim, pane, lambda s, y, d=0.0: F(s, y, d + 0.5), -14, 14, [(0, 1.4, "blank"), (1.4, 6.6, "sq"), (6.6, 12, "sq"), (12, 14.4, "blank")], 5.6, 0.32, 0.4, (1.4, 13.6, 0.45))
    portico(k, trim, F, 7.6, 4.2, 1.4, 11.8, 6, 0.6, 1.8, 7, 3.6, trim)
    for z in (-12.6, -5, 5, 12.6):
        k.box(brick, (1.8, 4.6, 1.4), (-11.4, 14, z))
    rail(k, trim, F, -14, -8, 15.6, 1.0, d=0.2, step=1.6)
    rail(k, trim, F, 8, 14, 15.6, 1.0, d=0.2, step=1.6)
    return k.node("first-bank-philadelphia", 5.0, 0.45, 14)


def liberty(one):
    # One and Two Liberty Place, 1987 and 1990: blue glass with stone corners, gables stepping up on all four sides; the first ends in a spire.
    k = Kit()
    glassy, stone, rib = tone("lp_glass" if one else "lp2_glass", 0x4F7FA8 if one else 0x46749C, 0.18, 0.35), tone("lp_stone", 0xA9ABA9, 0.7), tone("lp_rib", 0xC3D0D8, 0.35, 0.5)
    H, a = (196, 20) if one else (190, 18.4)
    q = 5.4
    plan = ccw([(a, -a + q), (a, a - q), (a - q, a - q), (a - q, a), (-a + q, a), (-a + q, a - q), (-a, a - q), (-a, -a + q), (-a + q, -a + q), (-a + q, -a), (a - q, -a), (a - q, -a + q)])
    k.box(stone, (49, 16, 50) if one else (46, 14, 46), (0, 0, 0))
    k.box(glassy, (49.4, 9, 50.4) if one else (46.4, 8, 46.4), (0, 2, 0))
    banded(k, stone, glassy, plan, 14, H, 4.0, 0.22, 0.12)
    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        w = a - q
        # The glass bay down each face, folded out to an edge.
        k.poly(glassy, F(-w * 0.62, 16, 0.15), F(0, 16, 1.6), F(0, H - 6, 1.6), F(-w * 0.62, H - 6, 0.15))
        k.poly(glassy, F(0, 16, 1.6), F(w * 0.62, 16, 0.15), F(w * 0.62, H - 6, 0.15), F(0, H - 6, 1.6))
        for i in range(12):
            y = mix(18, H - 8, i / 11)
            k.pipe(rib, [F(-w * 0.62, y, 0.2), F(0, y, 1.7), F(w * 0.62, y, 0.2)], 0.12, 3, caps=False)
        k.pipe(rib, [F(0, 16, 1.65), F(0, H - 6, 1.65)], 0.18, 4)
        # Gable within gable, each higher and further in.
        steps = [(1.0, 0, 13), (0.82, 5.4, 25), (0.62, 9.6, 36), (0.42, 13.4, 46)] if one else [(1.0, 0, 11), (0.84, 4.6, 21), (0.66, 8.4, 30)]
        for j, (s, back, up) in enumerate(steps):
            y0 = H + (0 if j == 0 else steps[j - 1][2] - 8)
            W, y1 = w * s, H + up
            G = lambda u, y, d=0.0, F=F, back=back: F(u, y, d - back)  # noqa: E731
            k.poly(glassy, G(-W, y0), G(W, y0), G(W, y0 + 2), G(0, y1), G(-W, y0 + 2))
            for e in (-1, 1):
                k.poly(glassy, G(e * W, y0 + 2), G(0, y1), G(0, y1, -a + back), G(e * W, y0 + 2, -a + back))
                k.pipe(rib, [G(e * W, y0 + 2, 0.1), G(0, y1, 0.1)], 0.5, 4)
                k.poly(stone, G(e * W, y0), G(e * W, y0, -5), G(e * W, y0 + 2, -5), G(e * W, y0 + 2))
            for t in (0.3, 0.6):
                yy = mix(y0 + 2, y1, t)
                k.pipe(rib, [G(-W * (1 - t), yy, 0.1), G(W * (1 - t), yy, 0.1)], 0.16, 3, caps=False)
    if one:
        k.turned(rib, [(3.2, H + 40), (2.0, H + 50), (1.4, H + 58), (0.9, H + 62), (0.8, H + 74), (0.4, H + 76), (0.3, H + 90), (0.05, H + 92)], 8, (0, 0, 0), angle=25)
    else:
        k.box(glassy, (9, 32, 9), (0, H, 0))
        k.turned(rib, [(4.6, H + 32), (0.2, H + 60 - 22)], 4, (0, 0, 0), turn=TAU / 8, angle=20)
    return k.node("one-liberty-place" if one else "two-liberty-place", 8.0, 0.5, 8, broad=True)


def comcast_center():
    # The Comcast Center, 2008: a plain obelisk of silver-blue glass, its corners cut away near the top, 297 m; a glass hall at its foot.
    k = Kit()
    glassy, dark, rib, clear = tone("cm_glass", 0x9DB7C6, 0.16, 0.4), tone("cm_dark", 0x23282D, 0.4), tone("cm_rib", 0xC9D6DC, 0.35, 0.4), glass(0x6E8FA0)
    outer = [(-27, -30), (22, -30), (22, 13), (-27, 13)]
    inner = [(-24.6, -28), (1.6, -28), (1.6, 11), (-24.6, 11)]
    plan = ccw(outer)
    wide = lambda y: [(x * mix(1, 0.93, y / 296), (z + 8.5) * mix(1, 0.93, y / 296) - 8.5) for x, z in plan]  # noqa: E731
    banded(k, rib, glassy, wide, 8, 268, 5.2, 0.08, 0.08)
    prism(k, clear, out_of(plan, -1), 0, 8)
    core = ccw(inner)
    banded(k, rib, glassy, lambda y: [(x + 1, z) for x, z in core], 268, 296, 5.6, 0.08, 0.08, top=dark)
    k.poly(rib, *[(x, 268.1, z) for x, z in wide(268)])
    # The notch near the top on the two long faces.
    for d, x in ((1, 2.7), (-1, -23.7)):
        F = facing(x, -8.5, d, 0)
        k.box(dark, (23, 13, 0.4), (0, 276, 0), F)
    fins(k, rib, wide, 8, 268, 9, 0.16, 0.16, 4)
    # The winter garden and the plaza steps.
    k.box(clear, (28, 34, 20), (-10, 0, 25))
    for i in range(6):
        k.box(rib, (28.4, 0.35, 20.4), (-10, 5.4 + i * 5.6, 25))
    for i in range(7):
        for z in (15, 35.2):
            k.box(rib, (0.35, 34, 0.35), (-24 + i * 4.66, 0, z))
    return k.node("comcast-center", 8.0, 0.55, 8, broad=True)


def comcast_tech():
    # The Comcast Technology Center, 2018: glass and steel boxes climbing to a slim lit blade at 341 m.
    k = Kit()
    glassy, rib, lit, stone = tone("ct2_glass", 0x6F8FA6, 0.16, 0.4), tone("ct2_rib", 0xC6D0D6, 0.35, 0.5), tone("ct2_lit", 0xEFF3F2, 0.35), tone("ct2_stone", 0xA9ACAB, 0.6)
    for (x0, x1, z0, z1), y1, f in (((-24, 25, -58, 57), 26, 5.2), ((-23, 24, -30, 50), 150, 4.6), ((-12, 11, -30, 50), 277, 4.6), ((9, 24, -29, 36), 214, 4.6), ((-24, -10, -30, 34), 182, 4.6)):
        plan = ccw([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        banded(k, rib, glassy, plan, 0, y1, f, 0.14, 0.1, top=stone, lip=1.4)
        fins(k, rib, plan, 0, y1, 7.5, 0.24, 0.24)
    # Braces across the long faces.
    for d, x in ((1, 24.4), (-1, -24.4)):
        F = facing(x, 3, d, 0)
        for i in range(3):
            y = 30 + i * 40
            k.pipe(rib, [F(-31, y, 0.3), F(0, y + 38, 0.3), F(31, y, 0.3)], 0.5, 4)
    k.box(stone, (9, 341 - 30, 11), (-2.5, 0, 52.6))
    k.box(lit, (6.6, 62, 9), (-2.5, 279, 52.6))
    for i in range(14):
        k.box(rib, (7, 0.4, 9.4), (-2.5, 281 + i * 4.4, 52.6))
    return k.node("comcast-technology-center", 8.0, 0.55, 8, broad=True)


def eastern_state():
    # Eastern State Penitentiary, 1829: a castle's wall 9 m high round eleven acres, a gatehouse with towers, cell blocks out from the middle like spokes.
    k = Kit()
    stone, trim, roof, dark, pane = tone("es_stone", 0x8F8676), tone("es_trim", 0xA59B88), tone("es_roof", 0x6A6863), tone("es_dark", 0x2E2C29), glass(0x3D444A)
    # (Its square, 200 m a side, stands at 45 degrees to the outline's box: heading 181.25 makes the front +x.)
    R = 100
    for ax, az in SIDES:
        F = facing(ax * R, az * R, ax, az)
        k.box(stone, (2 * R, 9.4, 3), (0, 0, -1.5), F, 1)
        k.box(trim, (2 * R, 0.7, 3.6), (0, 9.2, -1.5), F)
        for i in range(16):
            k.box(trim, (1.6, 9, 1), (-R + 6 + i * 12.5, 0, 0.3), F, 0.8)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * R, b * R
            k.box(stone, (9, 14, 9), (x, 0, z))
            k.box(trim, (10.2, 0.9, 10.2), (x, 13, z))
            for ax, az in SIDES:
                T = facing(x + ax * 4.8, z + az * 4.8, ax, az)
                for i in range(4):
                    k.box(trim, (1.5, 1.6, 0.9), (-3.8 + i * 2.54, 14, -0.4), T)
                k.box(dark, (0.7, 4, 0.2), (0, 6, 0), T)
    F = facing(R, 0, 1, 0)
    # The gatehouse.
    k.box(stone, (62, 13, 14), (0, 0, -5), F)
    for i in range(24):
        k.box(trim, (1.5, 1.6, 0.9), (-30 + i * 2.6, 13, 1.7), F)
    k.box(trim, (62.6, 0.8, 14.8), (0, 12.2, -5), F)
    for s in (-24, -16, 16, 24):
        lancet(k, trim, dark, lambda a, b, d=0.0: F(a, b, d + 2), s, 4, 7.4, 9.4, 1.0)
    for e in (-1, 1):
        k.box(stone, (8, 19, 9), (e * 9.4, 0, 0.4), F)
        k.box(trim, (9.2, 0.9, 10.2), (e * 9.4, 18, 0.4), F)
        for i in range(4):
            k.box(trim, (1.4, 1.7, 0.9), (e * 9.4 - 3.6 + i * 2.4, 19, 5.1), F)
        lancet(k, trim, dark, lambda a, b, d=0.0: F(a, b, d + 4.9), e * 9.4, 7, 11.4, 14, 1.0)
        k.box(stone, (8, 16, 8), (e * 31, 0, -1), F)
        for i in range(4):
            k.box(trim, (1.4, 1.6, 0.9), (e * 31 - 3.4 + i * 2.27, 16, 2.6), F)
    k.box(stone, (12, 15, 5), (0, 0, 1), F)
    lancet(k, trim, dark, lambda a, b, d=0.0: F(a, b, d + 3.6), 0, 0.1, 5, 8.6, 3, bar=0.4, mullion=False)
    x, y, z = F(0, 0, -7)
    k.turned(stone, [(4.4, 12), (4.4, 23), (5, 23.6), (5, 25.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
    # The hub and its spokes.
    k.turned(stone, [(11, 0), (11, 10), (11.8, 10.4), (6, 14), (4, 14.4), (4, 21), (4.6, 21.4), (0.1, 24)], 8, (0, 0, 0), angle=20)
    for i in range(8):
        t = TAU * (i + 0.5) / 8
        c, s = math.cos(t), math.sin(t)
        L = 82 if i % 2 else 78
        for q in range(1):
            G = facing(c * (11 + L) * 0.985, s * (11 + L) * 0.985, c, s)
            w = 7.4
            k.poly(stone, G(-w, 0), G(w, 0), G(w, 6.4), G(0, 10.4), G(-w, 6.4))
            for e in (-1, 1):
                k.poly(stone, G(e * w, 0), G(e * w, 0, -L), G(e * w, 6.4, -L), G(e * w, 6.4))
                k.poly(roof, G(e * w, 6.4), G(0, 10.4), G(0, 10.4, -L), G(e * w, 6.4, -L))
                for j in range(9):
                    k.add(pane, [G(e * w * 0.55, 8.4, -6 - j * 8), G(e * w * 0.25, 9.6, -6 - j * 8), G(e * w * 0.25, 9.6, -9 - j * 8), G(e * w * 0.55, 8.4, -9 - j * 8)], [(0, 1, 2, 3)])
    return k.node("eastern-state-penitentiary", 8.0, 0.45, 10, broad=True)


def cathedral():
    # The Cathedral Basilica of Saints Peter and Paul, 1864: brown sandstone Palladian, four tall columns, a green copper dome 64 m up.
    k = Kit()
    stone, trim, copper, roof, door = tone("sp_stone", 0x8F5F4C), tone("sp_trim", 0xA87A64), tone("sp_copper", 0x5F9A8A, 0.7), tone("sp_roof", 0x6D7A74), tone("sp_door", 0x3C4A58)
    pane = glass(0x39424A)
    x0, x1 = -36, 36
    mass(k, stone, trim, pane, (x0, x1, -9, 9), [(0, 24, "blank")], 6, crown=0.8)
    gable(k, roof, (x0, x1, -9.8, 9.8), 24.6, 31, stone)
    mass(k, stone, trim, pane, (x0 + 4, x1 - 6, -19, 19), [(0, 13, "blank")], 6, roof=roof, crown=1)
    mass(k, stone, trim, pane, (-17, 3, -21, 21), [(0, 22, "blank")], 6, crown=0.8)
    gable(k, roof, (-16.6, 2.6, -21, 21), 22.6, 28, stone, "z")
    for e in (-1, 1):
        for x in (14, 22, -24):
            k.turned(stone, [(4.6, 0), (4.6, 11), (5.1, 11.4), (0.1, 14)], 14, (x, 0, e * 18), angle=25)
    F = facing(x1, 0, 1, 0)
    mass(k, stone, trim, pane, (27, 36.6, -21, 21), [(0, 13, "blank")], 6, roof=roof, crown=1)
    k.box(stone, (22, 25, 3), (0, 0, 0.6), F)
    for s in (-8, -3.6, 3.6, 8):
        k.column(trim, F, s, 3.1, 1.6, 20, 1.15, 14)
    k.box(trim, (22, 3.6, 5.4), (0, 20.4, 1.8), F)
    k.poly(stone, F(-11.4, 24, 4.4), F(11.4, 24, 4.4), F(0, 30.4, 4.4))
    for e in (-1, 1):
        k.add(trim, [F(e * 12, 23.6, 4.8), F(0, 31, 4.8), F(0, 31, -3), F(e * 12, 23.6, -3), F(e * 12, 24.5, 4.8), F(0, 31.9, 4.8), F(0, 31.9, -3), F(e * 12, 24.5, -3)], [(0, 1, 5, 4), (4, 5, 6, 7), (0, 1, 2, 3)], 20)
    k.box(door, (3.6, 9, 0.3), (0, 1.6, 2.1), F)
    k.arch(trim, lambda s, y, d=0.0: F(s, y, d + 2.1), -2.6, 2.6, 12, 19, 0, 1.7, 15.4, 12.6, 0.4, 8, (0.35, 0.25), pane)
    for e in (-1, 1):
        for s, y in ((e * 15.6, 4),):
            laid(k, trim, lambda a, b, d=0.0: F(a, b, d + 0.6), s - 1.8, s + 1.8, y, y + 7, s, 1.2, y + 4.8, y + 0.4, 0.8, 8, (0.35, 0.25), tone("sp_niche", 0x6F4A3C), lift=0.6)
            statue(k, tone("sp_bronze", 0x4F5F5A, 0.6, 0.2), F(s, y + 0.6, 0.6), 3.2, math.atan2(0, 1))
    for i in range(8):
        k.box(trim, (24 + i * 0.6, 1.6 * (8 - i) / 9, 0.5), (0, 0, 4.4 + i * 0.5), F)
    # The dome.
    k.box(stone, (25, 5, 25), (-7, 24, 0))
    drum(k, stone, trim, pane, (-7, 0), 11, 29, 38, 16)
    cupola(k, copper, (-7, 0), 11, 38.8, 13.4, 16, tone("sp_rib", 0x79AE9E, 0.7), 9.4, copper, 36)
    gold = tone("sp_gold", 0xD2A640, 0.35, 0.8)
    k.box(gold, (0.25, 3.4, 0.25), (-7, 61, 0))
    k.box(gold, (0.25, 0.25, 1.9), (-7, 63, 0))
    return k.node("cathedral-peter-and-paul", 7.0, 0.45, 12)


def psfs():
    # The PSFS Building, 1932: America's first modern skyscraper; grey and black slabs in a T, a curved black granite foot, a sign's great frame on top.
    k = Kit()
    stone, black, pane, red = tone("pf_stone", 0xC3BBAA), tone("pf_black", 0x2C2D30, 0.35, 0.1), glass(0x4B5963), tone("pf_red", 0xC9302A, 0.5)
    # (The slab's end is the front, over Market Street, at +x.)
    foot = ccw([(47, 14), (47, -13)] + [(47 - 5 + 5 * math.cos(t), -13 - 5 * math.sin(t)) for t in (math.pi / 12 * i for i in range(1, 7))] + [(7, -19), (7, 20), (41, 20), (47, 14)])
    prism(k, black, foot, 0, 33)
    for y0, y1 in ((4, 9), (13, 18), (22, 26)):
        F = facing(47, 0, 1, 0)
        k.grid(pane, [[(x, y, z) for x, z in out_of(foot, 0.12)] for y in (y0, y1)], True, 25)
        del F
    k.box(stone, (44, 28, 38), (-24, 0, 0))
    slab = ccw([(6, -7), (47, -7), (47, 6), (6, 6)])
    banded(k, stone, pane, slab, 33, 139, 3.55, 0.42, 0.25, top=stone, lip=1.2)
    for e, z in ((-1, -7), (1, 6)):
        F = facing(26, z, 0, e)
        for i in range(7):
            k.box(stone, (1.1, 106, 0.7), (-20 + i * 6.7, 33, 0.2), F)
    k.box(black, (13, 150, 41), (0, 0, 0.5))
    for i in range(12):
        for z in (-20.2, 21.2):
            k.box(pane, (8, 1.4, 0.3), (0, 36 + i * 9, z))
    # The sign's frame on the roof ( its letters left off: a bank's name ).
    k.box(black, (3, 9, 26), (8, 140, 0))
    for d, x in ((1, 9.6), (-1, 6.4)):
        F = facing(x, 0, d, 0)
        k.pipe(red, [F(-12, 141, 0.1), F(12, 141, 0.1), F(12, 148, 0.1), F(-12, 148, 0.1), F(-12, 141, 0.1)], 0.3, 4)
    return k.node("psfs-building", 7.0, 0.45, 10)


def boathouses():
    # Boathouse Row: ten Victorian rowing clubs along the Schuylkill, gables and turrets, their doors open to the water and lamps on every edge.
    k = Kit()
    slate, white, lamp, pane, dark = tone("br_slate", 0x5E5F63), tone("br_white", 0xEAE4D6), tone("br_lamp", 0xFFF3CC, 0.4), glass(0x3E4850), tone("br_dark", 0x35302C)
    # Along z, the river at +x, a dock before each.
    looks = [(0x9C6B4C, 16, 9, 1), (0x8D4A3B, 13, 8, 0), (0xC9B48E, 18, 9, 2), (0x7F7A70, 15, 8.4, 1), (0xA3573F, 20, 9.4, 2), (0xD6C9AE, 14, 8, 0), (0x8B7A62, 18, 9, 1), (0x93513E, 15, 8.6, 2), (0xB59A78, 17, 9, 0), (0x7A6A5A, 16, 9.4, 1)]
    z = -112
    for n, (c, w, h, kind) in enumerate(looks):
        m = tone("br_wall%d" % n, c)
        a, b = z, z + w
        x0, x1 = -12, 11
        k.box(m, (x1 - x0, h * 0.62, w), ((x0 + x1) / 2, 0, (a + b) / 2))
        wall = h * 0.62
        gable(k, slate, (x0 - 0.6, x1 + 0.6, a - 0.5, b + 0.5), wall, wall + w * 0.42, white if n % 2 else m)
        for d, x in ((1, x1), (-1, x0)):
            F = facing(x, (a + b) / 2, d, 0)
            ends = 0.65
            for i in range(-1, 2):
                k.box(dark if d > 0 else pane, (w * 0.2, wall * (0.62 if d > 0 else 0.4), 0.16), (i * w * 0.29, 0.1 if d > 0 else 1.2, 0), F)
            k.box(pane, (w * 0.26, 2, 0.16), (0, wall + 0.9, ends), F)
            for e in (-1, 1):
                k.pipe(white, [F(0, wall + w * 0.42 + 0.1, ends), F(e * (w / 2 + 0.5), wall, ends)], 0.22, 4)
                for j in range(8):
                    t = (j + 0.5) / 8
                    k.ball(lamp, 0.16, F(e * (w / 2 + 0.5) * t, mix(wall + w * 0.42 + 0.3, wall + 0.3, t), ends + 0.2), segs=5, rings=3)
            # Half-timber or a balcony.
            if kind:
                for i in range(5):
                    s = (i - 2) * w * 0.16
                    k.box(white if not n % 2 else dark, (0.22, w * 0.42 * (1 - abs(s) / (w / 2)) * 0.92, 0.12), (s, wall, ends), F)
            if d > 0:
                k.box(white, (w * 0.9, 0.3, 2), (0, wall * 0.72, 1), F)
                rail(k, white, F, -w * 0.45, w * 0.45, wall * 0.72 + 0.3, 1, d=1.9, step=1.4)
        if kind == 2:
            k.turned(m, [(2.3, 0), (2.3, wall + 3.4), (2.8, wall + 3.7)], 12, (x1 - 2, 0, a + 1.6), angle=25)
            k.turned(slate, [(2.9, wall + 3.6), (0.1, wall + 9)], 12, (x1 - 2, 0, a + 1.6), angle=25)
        if kind == 1:
            zz = (a + b) / 2
            gable(k, slate, (-6, 4, a - 0.8, b + 0.8), wall + 0.6, wall + w * 0.36, m, "z")
            k.box(m, (1.2, 4, 1.2), (-8, wall + w * 0.2, zz + 2))
        k.box(tone("br_dock", 0x9B8B74), (14, 0.35, w * 0.8), (19, 0.05, (a + b) / 2))
        z = b + 6
    return k.node("boathouse-row", 5.0, 0.45, 10)


def academy():
    # The Pennsylvania Academy of the Fine Arts, 1876: Furness's red brick and brown stone, a pointed window over twin doors, a mansard.
    k = Kit()
    brick, stone, pale, pane, slate = tone("af_brick", 0x9A4A3A), tone("af_stone", 0x8E6E56), tone("af_pale", 0xCDBB9C), glass(0x39424A), tone("af_slate", 0x5A5F66)
    mass(k, brick, stone, pane, (-39, 38, -15.4, 15.4), [(0, 6, "sq"), (6, 13.6, "blank")], 5, 0.3, 0.4, slate, 1.2)
    for e in (-1, 1):
        F = facing(0, e * 15.4, 0, e)
        for y in (6, 8.4, 11):
            ledge(k, pale, F, -39, 38, y, 0.4, 0.2)
        for i in range(12):
            laid(k, stone, F, -36 + i * 6, -31 + i * 6, 7, 13, -33.5 + i * 6, 1.6, 10.4, 7.6, 0.4, 8, (0.35, 0.25), tone("af_blind", 0xB08A6A))
    F = facing(38, 0, 1, 0)
    # The three parts of its front.
    for s, w, top in ((0, 5.4, 22), (-10.6, 4.8, 17), (10.6, 4.8, 17)):
        G = lambda a, b, d=0.0, s=s: F(s + a, b, d + (2.4 if s == 0 else 1.2))  # noqa: E731
        k.box(brick, (2 * w, top, 5), (s, 0, -2.5 + (2.4 if s == 0 else 1.2)), F)
        k.box(stone, (2 * w + 0.1, 3.4, 5.2), (s, 0, -2.5 + (2.4 if s == 0 else 1.2)), F)
        for y in (3.4, 7, top - 2.4):
            ledge(k, pale, G, -w, w, y, 0.5, 0.4)
        ledge(k, stone, G, -w - 0.5, w + 0.5, top - 0.8, 1.0, 0.9)
        x, _, z = F(s, 0, -2.5 + (2.4 if s == 0 else 1.2))
        hipped(k, slate, (x - 2.6, x + 2.6, z - w, z + w), top + 0.2, top + (6 if s == 0 else 4.4), 1.4, pale)
        if s == 0:
            lancet(k, pale, pane, G, 0, 8, 13, 18, 3.4, 0.3, 0.45)
            for q in (-1.9, 1.9):
                lancet(k, pale, tone("af_door", 0x3A2A22), G, q, 0.6, 3.6, 5.8, 1.35, 0.3, 0.3, False)
            for q in (-3.9, 0, 3.9):
                k.column(pale, G, q, 0.6, 0.6, 4.2, 0.32, 8)
        else:
            k.box(pale, (6.6, 2.6, 0.3), (0, 11, 0.1), G)
            k.relief(stone, G, -3.2, 3.2, 11.1, 13.5, 18, 5, lambda a, b: 0.4 + 0.25 * abs(math.sin(a * 2.4) * math.cos(a + b)))
            for q in (-2.4, 0, 2.4):
                lancet(k, pale, pane, G, q, 3.9, 5.6, 6.6, 0.8, 0.2, 0.2)
    stars_and_stripes(k, (37, 26, 0), 8)
    return k.node("academy-of-fine-arts", 6.0, 0.45, 12)


def carpenters():
    # Carpenters' Hall, 1774: a cross of red brick with a white cupola, where the first Congress met.
    k = Kit()
    brick, white, pane, roof, green = tone("cp_brick", 0x9E5742), tone("cp_white", 0xEEE9DD), glass(0x46525C), tone("cp_roof", 0x6E6C67), tone("cp_green", 0x46584A)
    for box, along in (((-8.4, 8.4, -4.2, 4.2), "x"), ((-4.2, 4.2, -8, 8), "z")):
        x0, x1, z0, z1 = box
        k.box(brick, (x1 - x0, 8.6, z1 - z0), (0, 0, 0))
        gable(k, roof, (x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4), 8.6, 12, white)
    for ax, az in SIDES:
        F = facing(ax * 8.4, az * 8, ax, az)
        for y, h in ((1.2, 2.6), (5.4, 2.2)):
            for s in (-2.6, 0, 2.6):
                if y < 2 and s == 0 and ax:
                    k.box(white, (2.4, 4, 0.4), (0, 0.3, 0.1), F)
                    k.box(green, (1.5, 3, 0.2), (0, 0.3, 0.4), F)
                    k.poly(white, F(-1.6, 4.3, 0.5), F(1.6, 4.3, 0.5), F(0, 5.2, 0.5))
                    continue
                laid(k, white, F, s - 0.95, s + 0.95, y, y + h + 0.5, s, 0.6, y + h - 0.6, y + 0.1, 0.12, 6, None, pane) if y > 5 else k.box(pane, (1.3, h, 0.1), (s, y, 0), F)
                if y < 2:
                    for e in (-1, 1):
                        k.box(green, (0.5, h, 0.12), (s + e * 0.95, y, 0), F)
                    k.box(white, (1.5, 0.2, 0.18), (s, y + h, 0), F)
        ledge(k, white, F, -4.2, 4.2, 4.6, 0.3, 0.2)
        ledge(k, white, F, -4.4, 4.4, 8.3, 0.4, 0.4)
        for i in range(4):
            if ax:
                k.box(white, (3.4 + i * 0.4, 0.3 * (4 - i) / 4, 0.35), (0, 0, 0.3 + i * 0.35), F)
    k.turned(white, [(2.1, 10.6), (2.1, 13), (2.4, 13.2), (1.7, 13.6), (1.7, 16.4), (2.1, 16.7)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    for i in range(8):
        t = TAU * i / 8
        k.box(pane, (0.8, 1.9, 0.1), (0, 14.1, 0), facing(math.cos(t) * 1.58, math.sin(t) * 1.58, math.cos(t), math.sin(t)))
    k.turned(roof, [(2.0, 16.7), (1.7, 17.6), (0.9, 18.6), (0.3, 19.2), (0.05, 22)], 12, (0, 0, 0), angle=40)
    return k.node("carpenters-hall", 4.0, 0.45, 16)


def headhouse():
    # The Reading Terminal's head house, 1893: pink brick and white terracotta, a two-storey arcade over Market Street.
    k = Kit()
    brick, trim, pane, roof = tone("rh_brick", 0xC08F7A), tone("rh_trim", 0xE9E1D2), glass(0x424C55), tone("rh_roof", 0x8D8980)
    rows = [(0, 7, "door"), (7, 13.4, "arch"), (13.4, 18.6, "sq"), (18.6, 23.6, "sq"), (23.6, 28.6, "sq"), (28.6, 33.6, "sq"), (33.6, 40, "arch")]
    mass(k, brick, trim, pane, (-17, 17, -41, 41), rows, 5.4, 0.54, 0.7, roof, 2.2, (13.4, 39.6, 0.4), lintels=False)
    F = facing(17, 0, 1, 0)
    for s, w in ((0, 9), (-36, 5), (36, 5)):
        for e in (-1, 1):
            k.box(brick, (0.4, 42.2, 0.9), (s + e * (w - 0.2), 0, 0.45), F)
        k.box(brick, (2 * w, 3.4, 1.0), (s, 40 if s == 0 else 38.8, 0.4), F)
        G = lambda a, b, d=0.0, s=s: F(s + a, b, d + 0.9)  # noqa: E731
        front(k, brick, trim, pane, G, -w, w, rows, 4.6, 0.54, 0.5, (7, 39.6, 0.45))
        ledge(k, trim, G, -w - 0.6, w + 0.6, 40.6, 1.0, 1.0)
    rail(k, trim, F, -41, 41, 42.2, 1.3, d=0.4, step=2.2)
    for i in range(9):
        k.turned(trim, [(0.5, 43.4), (0.8, 44.4), (0.3, 45.2), (0.05, 46.6)], 6, F((i - 4) * 10, 0, 0.4))
    return k.node("reading-terminal-headhouse", 6.0, 0.45, 12)


def waterworks():
    # The Fairmount Water Works, 1815: little white temples and pavilions along the river under the museum.
    k = Kit()
    wall, white, roof, pane = tone("ww_wall", 0xE2D9C4), tone("ww_white", 0xF1ECDF), tone("ww_roof", 0x7E8C94, 0.7), glass(0x4A5660)
    pave = tone("ww_pave", 0xB9B09C)
    k.box(pave, (30, 0.6, 96), (0, 0, 0))
    mass(k, wall, white, pane, (-10, 6, 28, 46), [(0.6, 6.4, "arch")], 4.4, 0.42, 0.3, None, 0.5)
    hipped(k, roof, (-10.6, 6.6, 27.4, 46.6), 6.8, 10, 6)
    F = facing(6, 37, 1, 0)
    portico(k, white, F, 6, 3, 0.6, 6, 4, 0.42, 1, 2, 2.4, white)
    for z in (-38, 4):
        k.box(wall, (12, 5, 11), (0, 0.6, z))
        T = facing(6, z, 1, 0)
        portico(k, white, T, 5, 3.2, 0.6, 5.4, 4, 0.38, 0.9, 2, 2.2, white)
        gable(k, roof, (-6.6, 9.2, z - 6, z + 6), 6.6, 9.2, white)
    for z in (-24, -10, 17):
        for i in range(8):
            t = TAU * i / 8
            k.pipe(white, [(math.cos(t) * 3, 0.6, z + math.sin(t) * 3), (math.cos(t) * 3, 4.4, z + math.sin(t) * 3)], 0.26, 6)
        k.turned(white, [(3.4, 4.4), (3.5, 5), (3.2, 5.1)], 16, (0, 0, z), angle=25)
        k.turned(roof, [(3.7, 5), (2.6, 6.2), (1, 7), (0.4, 7.2), (0.3, 8), (0.05, 8.6)], 16, (0, 0, z), angle=40)
    rail(k, white, facing(14.6, 0, 1, 0), -47, 47, 0.6, 1.1, d=0, step=1.7)
    return k.node("fairmount-water-works", 5.0, 0.45, 12)


BUILD = {
    "city-hall-philadelphia": city_hall, "independence-hall": independence, "art-museum-philadelphia": art_museum, "thirtieth-street-station": thirtieth, "masonic-temple-philadelphia": masonic,
    "christ-church-philadelphia": christ_church, "second-bank-philadelphia": second_bank, "first-bank-philadelphia": first_bank, "one-liberty-place": lambda: liberty(True), "two-liberty-place": lambda: liberty(False),
    "comcast-center": comcast_center, "comcast-technology-center": comcast_tech, "eastern-state-penitentiary": eastern_state, "cathedral-peter-and-paul": cathedral, "psfs-building": psfs, "boathouse-row": boathouses,
    "academy-of-fine-arts": academy, "carpenters-hall": carpenters, "reading-terminal-headhouse": headhouse, "fairmount-water-works": waterworks,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])
