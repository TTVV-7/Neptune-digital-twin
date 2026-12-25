"""Two German castles for City Drive: Hohenzollern on its hilltop and Eltz on its rock.
  python castles_de.py OUT id...    ( one id a run; x east, z south, metres; heading 90 in icon-places.js ) Shapes from OpenStreetMap; photos looked at only."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def spire(k, m, x, z, r, y, h, sides=8, finial=None):
    """A slate cone with a little flare at its foot and a rod on top."""
    k.turned(m, [(r * 1.22, 0.0), (r * 0.92, h * 0.12), (r * 0.5, h * 0.48), (0.08, h)], sides, (x, y, z))
    if finial:
        k.pipe(finial, [(x, y + h - 0.2, z), (x, y + h + max(1.0, h * 0.16), z)], 0.12, 4)


def round_tower(k, p, x, z, r, y0, y1, tall=0.0, wall="stone", teeth=True, rows=3, sides=14):
    """A round (or many-sided) tower: shaft, a corbelled ring, then a spire or battlements."""
    k.turned(p[wall], [(r * 1.08, y0), (r, y0 + (y1 - y0) * 0.18), (r, y1 - 1.2), (r * 1.14, y1 - 0.5), (r * 1.14, y1)], sides, (x, 0.0, z))
    for row in range(rows):
        y = y1 - 3.6 - row * 4.6
        if y < 1.0:
            break
        for i in range(max(4, int(r * 1.6))):
            a = TAU * i / max(4, int(r * 1.6)) + row * 0.4
            k.pipe(p["glass"], [(x + math.cos(a) * (r - 0.05), y, z + math.sin(a) * (r - 0.05)), (x + math.cos(a) * (r + 0.06), y, z + math.sin(a) * (r + 0.06))], 0.42, 4)
    if teeth:
        n = max(8, int(TAU * r / 1.5))
        for i in range(n):
            a = TAU * i / n
            k.box(p["pale"], (0.62, 0.9, 0.62), (x + math.cos(a) * r * 1.06, y1, z + math.sin(a) * r * 1.06))
    if tall:
        spire(k, p["slate"], x, z, r * (0.82 if teeth else 1.0), y1 + (0.3 if teeth else 0.0), tall, sides, p["iron"])


def block(k, p, x, z, long, deep, turn, y0, eave, rise, wall="stone", gables=(True, True), rows=4, dormers=True, frame=False, crenel=False, seed=1):
    """A house: walls, rows of windows with pale surrounds, a steep slate roof with its ridge along `long`, dormers, stepped-in gables."""
    mark = k.mark()
    rnd = random.Random(seed)
    half, w = long / 2, deep / 2
    k.box(p[wall], (long, eave - y0, deep), (0, y0, 0))
    k.box(p["pale"], (long + 0.5, 0.35, deep + 0.5), (0, eave - 0.35, 0))
    n = max(1, int(long / 3.4))
    for row in range(rows):
        y = eave - 3.0 - row * 3.7
        if y < 1.4:
            break
        for i in range(n):
            cx = -half + long * (i + 0.5) / n
            for side in (-1, 1):
                k.box(p["pale"], (1.3, 2.1, 0.16), (cx, y - 0.15, side * (w + 0.02)))
                k.box(p["shutter" if frame and rnd.random() < 0.3 else "glass"], (0.9, 1.7, 0.2), (cx, y + 0.05, side * (w + 0.04)))
        m = max(1, int(deep / 4.0))
        for i in range(m):
            cz = -w + deep * (i + 0.5) / m
            for side in (-1, 1):
                k.box(p["pale"], (0.16, 2.1, 1.2), (side * (half + 0.02), y - 0.15, cz))
                k.box(p["glass"], (0.2, 1.7, 0.85), (side * (half + 0.04), y + 0.05, cz))
    if frame:                                                                                 # a half-timbered top storey standing out over the stone
        h = 3.4
        k.box(p["plaster"], (long + 0.7, h, deep + 0.7), (0, eave, 0))
        for side in (-1, 1):
            zz = side * (w + 0.37)
            for y in (eave, eave + h - 0.25, eave + 1.55):
                k.box(p["timber"], (long + 0.75, 0.22, 0.12), (0, y, zz))
            i = -half
            flip = 1
            while i <= half:
                k.box(p["timber"], (0.2, h, 0.12), (i, eave, zz))
                if i + 1.7 <= half:
                    k.pipe(p["timber"], [(i + 0.2, eave + (0.1 if flip > 0 else 1.5), zz), (i + 1.5, eave + (1.5 if flip > 0 else 0.1), zz)], 0.09, 4)
                    k.box(p["glass"], (0.7, 1.1, 0.16), (i + 0.85, eave + 1.85, zz))
                i += 1.7
                flip = -flip
        eave += h
        half += 0.35
        w += 0.35
    top = eave + rise
    for side in (-1, 1):
        k.poly(p["slate"], (-half - 0.3, eave, side * (w + 0.45)), (half + 0.3, eave, side * (w + 0.45)), (half - (0 if gables[1] else w * 0.8), top, 0), (-half + (0 if gables[0] else w * 0.8), top, 0))
    for end, gable in zip((-1, 1), gables):
        tip = (end * (half - (0 if gable else w * 0.8)), top, 0)
        k.poly(p["plaster" if frame and gable else wall if gable else "slate"], (end * half, eave, -w), (end * half, eave, w), tip)
        if gable:
            k.pipe(p["iron"], [(tip[0], top, 0), (tip[0], top + 1.4, 0)], 0.1, 4)
    k.pipe(p["ridge"], [(-half + (0 if gables[0] else w * 0.8), top, 0), (half - (0 if gables[1] else w * 0.8), top, 0)], 0.16, 4)
    if dormers:
        m = max(1, int(long / 6.0))
        for i in range(m):
            cx = -half + long * (i + 0.5) / m + rnd.uniform(-0.6, 0.6)
            for side in (-1, 1):
                zz = side * w * 0.62
                y = eave + rise * 0.3
                k.box(p["pale" if not frame else "plaster"], (1.3, 1.5, 1.3), (cx, y, zz))
                k.box(p["glass"], (0.7, 0.9, 0.1), (cx, y + 0.3, zz + side * 0.66))
                spire(k, p["slate"], cx, zz, 0.95, y + 1.5, 1.9, 4)
    if crenel:
        for side in (-1, 1):
            i = -half + 0.6
            while i < half:
                k.box(p["pale"], (0.8, 0.9, 0.4), (i, eave, side * (w + 0.1)))
                i += 1.7
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    k.bent(mark, lambda a, y, b: (x + a * c - b * s, y, z + a * s + b * c))


def turret(k, p, x, z, r, y0, y1, tall, wall="stone"):
    """A little corbelled tower on a corner, its foot drawn to a point."""
    k.turned(p[wall], [(0.15, y0 - r * 1.8), (r, y0), (r, y1), (r * 1.12, y1 + 0.3)], 8, (x, 0.0, z))
    for y in (y1 - 2.0, y1 - 5.2):
        if y > y0:
            for a in range(4):
                an = TAU * a / 4 + 0.4
                k.box(p["glass"], (0.45, 1.1, 0.45), (x + math.cos(an) * r * 0.93, y, z + math.sin(an) * r * 0.93))
    spire(k, p["slate"], x, z, r, y1 + 0.3, tall, 8, p["iron"])


def rampart(k, p, ring, foot, top, thick=1.6, wall="rough"):
    """A curtain wall round a ring of ( x, z ), its foot far enough down to meet the slope, battlements on top."""
    for i, a in enumerate(ring):
        b = ring[(i + 1) % len(ring)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dz)
        ux, uz = dx / L, dz / L
        F = lambda s, y, d=0.0, a=a, ux=ux, uz=uz: (a[0] + ux * s + uz * d, y, a[1] + uz * s - ux * d)
        k.box(p[wall], (L + thick * 0.6, top - foot, thick), (L / 2, foot, 0), F)
        k.box(p["pale"], (L + thick * 0.6, 0.3, thick + 0.35), (L / 2, top - 0.3, 0), F)
        s = 0.8
        while s < L - 0.4:
            k.box(p[wall], (1.0, 1.0, thick * 0.7), (s, top, 0), F)
            s += 2.1
        s = 6.0
        while s < L - 4:                                                                       # buttresses
            for side in (-1, 1):
                k.box(p[wall], (1.6, (top - foot) * 0.72, thick + 1.4), (s, foot, side * 0.2), F)
            s += 13.0


def paints(pre, stone, rough, pale, slate):
    return {"stone": mat(pre + "stone", stone, 0.93), "rough": mat(pre + "rough", rough, 0.97), "pale": mat(pre + "pale", pale, 0.9), "slate": mat(pre + "slate", slate, 0.62, 0.15),
            "ridge": mat(pre + "ridge", 0x394149, 0.6, 0.2), "glass": mat(pre + "glass", 0x252B33, 0.3, 0.3), "iron": mat(pre + "iron", 0x2D2F31, 0.5, 0.6),
            "plaster": mat(pre + "plaster", 0xE7E0CD, 0.9), "timber": mat(pre + "timber", 0x6B2F24, 0.85), "shutter": mat(pre + "shutter", 0xA2372C, 0.8), "rock": mat(pre + "rock", 0x6A645A, 0.98)}


def hohenzollern():
    k = Kit()
    p = paints("hz_", 0xA98F6E, 0x8C7860, 0xC9B798, 0x47535F)
    ring = [(-58, -58), (-45, -72), (-25, -84), (-12, -82), (-2, -73), (58, -53), (72, -37), (80, -22), (70, -12), (72, -5), (68, 3), (50, -1), (44, 2), (36, -1), (26, -5), (10, -13),
            (-14, -22), (-22, -27), (-36, -34), (-47, -32), (-52, -37), (-55, -46), (-51, -55)]
    rampart(k, p, ring, -17.0, 6.0, 2.2)
    for x, z, r in ((-45, -72, 4.2), (-57, -58, 3.6), (58, -53, 4.6), (80, -22, 4.0), (68, 3, 4.0), (-36, -34, 3.6), (-2, -73, 3.4), (26, -5, 3.0)):
        round_tower(k, p, x, z, r, -17.0, 8.4, 0.0, "rough", rows=1)
    # the palace along the north side, the Protestant chapel's apse at its east end
    block(k, p, 1.5, -64.0, 44, 15, 17.5, -3, 20, 11, gables=(True, True), rows=5, seed=2)
    block(k, p, -14, -60.5, 12, 19, 17.5, -3, 22, 10, rows=5, seed=3)
    block(k, p, 29.5, -54.0, 14, 9, 19.0, -3, 13, 9, gables=(True, False), rows=2, dormers=False, seed=4)
    spire(k, p["slate"], 36.0, -51.8, 4.4, 13, 9, 8, p["iron"])
    block(k, p, -33, -60, 20, 14, -22, -3, 15, 8, rows=3, seed=5)
    block(k, p, -40, -48, 13, 11, 82, -3, 13, 7, rows=3, seed=6)
    # the south wing and the Catholic chapel
    block(k, p, -32, -39.5, 30, 10, 21.0, -3, 14, 8, rows=3, seed=7)
    block(k, p, -9, -31.5, 18, 8, 22.0, -3, 10, 8, gables=(True, False), rows=2, dormers=False, seed=8)
    block(k, p, 10, -23, 9, 7, 114.0, -3, 9, 6, rows=2, dormers=False, seed=9)
    block(k, p, 58, -34, 17, 7, 110.0, -3, 8, 6, rows=1, seed=10)
    block(k, p, 80, -13, 11, 7, 25.0, -3, 8, 6, rows=1, dormers=False, seed=11)
    # the four great towers on the west and the slender ones along the palace
    round_tower(k, p, -23, -77.5, 4.8, -3, 30, 19, rows=5)
    round_tower(k, p, -44, -66.5, 5.0, -3, 24, 11, rows=4)
    round_tower(k, p, -47.5, -44.0, 4.8, -3, 27, 16, rows=5)
    round_tower(k, p, -39, -55, 3.2, -3, 36, 17, rows=6, sides=8)
    round_tower(k, p, -5.5, -57.5, 3.1, -3, 31, 16, rows=6, sides=8)
    round_tower(k, p, 20, -63, 3.0, -3, 28, 15, rows=5, sides=8)
    round_tower(k, p, 14.5, -48.5, 2.3, -3, 26, 12, rows=4, sides=8)
    block(k, p, 3, -52.5, 8, 7, 17.5, -3, 24, 9, rows=5, dormers=False, seed=12)
    for x, z, y, s in ((-20, -59.5, 17, 8), (6, -71, 17, 9), (-12, -71.5, 19, 8), (22, -49, 14, 8), (-30, -52, 12, 7), (-22, -34, 11, 6), (-41, -36.5, 11, 7), (27, -60, 16, 7), (-3, -28.5, 8, 5)):
        turret(k, p, x, z, 1.5, y - 4, y + 4, s)
    spire(k, p["slate"], 1.5, -64.0, 2.2, 30.5, 9, 6, p["iron"])
    # the yard and the eagle gate
    k.box(p["rough"], (50, 7.0, 24), (-4, -6.8, -47))
    block(k, p, 48, -6, 9, 9, 0.0, -12, 9, 8, rows=2, dormers=False, seed=13)
    k.box(p["iron"], (0.3, 4.6, 3.6), (52.6, 0.0, -6))
    k.pipe(p["iron"], [(-23, 49, -77.5), (-23, 58, -77.5)], 0.14, 4)
    k.box(p["plaster"], (3.2, 1.9, 0.1), (-21.2, 56, -77.5))
    return k.node("hohenzollern-castle", 3.0, ground=False)


def eltz():
    k = Kit()
    start = k.mark()
    p = paints("el_", 0xA08C70, 0x85796A, 0xC4B89E, 0x3F4A57)
    # the rock it grows out of
    rnd = random.Random(11)
    ring = [(-24, -30), (-13, -44), (1, -40), (-2, -28), (15, -22), (28, -16), (24, 8), (22, 44), (8, 62), (-12, 58), (-24, 40), (-20, 24), (-23, -4)]
    fine = []
    for i, a in enumerate(ring):
        b = ring[(i + 1) % len(ring)]
        steps = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 6))
        fine += [(a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps) for j in range(steps)]
    rows = []
    for y, out in ((-1.0, -0.4), (-4.0, 1.0), (-8.0, 2.5), (-13.0, 5.0), (-19.0, 9.0)):
        row = []
        for x, z in fine:
            r = math.hypot(x, z - 8)
            f = out + (0 if out < 0 else rnd.uniform(-1.6, 1.6))
            row.append((x + x / r * f, y + (rnd.uniform(-1.4, 1.4) if out > 0 else 0), z + (z - 8) / r * f))
        rows.append(row)
    for i in range(len(rows) - 1):
        for j in range(len(fine)):
            q = (j + 1) % len(fine)
            k.add(p["rock" if rnd.random() < 0.8 else "rough"], [rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]], [(0, 1, 2), (0, 2, 3)], 20)
    k.box(p["rough"], (33, 1.0, 74), (-1, -1.0, 9))
    # the ring of tall houses round the little yard: ( x, z, long, deep, turn, eave, roof, half-timbered )
    houses = [(-11.5, -8, 20, 9, 100, 25, 9, True), (-13, 13, 18, 9, 102, 21, 10, False), (-11, 33, 19, 10, 70, 24, 9, True), (0, 44, 14, 10, 14, 19, 8, False),
              (11.5, 32, 18, 9, 112, 26, 10, True), (13.5, 12, 22, 9, 84, 22, 10, False), (7.5, -7, 17, 9, 62, 27, 9, True), (-2, -17, 14, 9, 8, 23, 10, False)]
    for i, (x, z, long, deep, turn, eave, rise, frame) in enumerate(houses):
        block(k, p, x, z, long, deep, turn, 0, eave, rise, gables=(i % 3 != 1, i % 3 != 2), rows=6, frame=frame, seed=20 + i)
    round_tower(k, p, -15, 2, 3.6, 0, 31, 13, teeth=False, rows=6, sides=8)
    round_tower(k, p, 15, 24, 3.2, 0, 33, 12, teeth=False, rows=6, sides=8)
    round_tower(k, p, 1, -18, 3.4, 0, 30, 14, teeth=False, rows=5, sides=8)
    for x, z, y, s in ((-17, -13, 26, 8), (-6, -16, 25, 9), (-17, 22, 23, 7), (-15, 40, 25, 8), (-5, 49, 18, 7), (6, 50, 19, 6), (16, 38, 27, 9), (19, 4, 22, 8), (13, -10, 28, 9), (3, -8, 30, 8),
                       (-6, 6, 26, 7), (6, 20, 28, 8), (-4, 38, 29, 7), (9, 2, 27, 6)):
        turret(k, p, x, z, 1.55, y - 6, y + 2, s, "plaster" if (x + z) % 3 == 0 else "stone")
    # the north gatehouse and the house along the east side
    block(k, p, -6, -38, 13, 10, 104, -2, 10, 7, rows=2, seed=40)
    block(k, p, -10, -28, 9, 8, 116, -2, 8, 5, rows=1, dormers=False, seed=41)
    round_tower(k, p, -1, -28, 2.4, -6, 13, 7, teeth=False, rows=2, sides=8)
    k.box(p["iron"], (3.0, 3.6, 0.3), (-4.5, 0.0, -44.6))
    block(k, p, 17.5, -4, 13, 7.5, 60, -5, 11, 6, rows=2, frame=True, seed=42)
    block(k, p, 22.5, -15, 11, 7, 58, -5, 8, 5, rows=1, dormers=False, seed=43)
    block(k, p, 6, 56, 14, 7, -40, -8, 7, 5, rows=1, seed=44)
    rampart(k, p, ring, -2.0, 1.2, 1.2)
    k.bent(start, lambda x, y, z: (x, y + 11.0, z))                                          # the height map has the crag nearly flat
    return k.node("eltz-castle", 3.0, ground=False)


MAKE = {"hohenzollern-castle": hohenzollern, "eltz-castle": eltz}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        o = MAKE[name]()
        export(os.path.join(out, name + ".glb"), [o])
        print(name, len(o.data.polygons), "faces")
