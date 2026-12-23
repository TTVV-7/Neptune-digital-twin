"""The best-known buildings of Europe's other big cities for City Drive (Barcelona, Amsterdam, Vienna, Berlin, Prague, Budapest...), one
file each, made as London's and Rome's are (scripts/blender/london.py, rome.py): from their outlines on the open map, their known
heights and what they're known to look like.

    ~/bl/bin/python scripts/blender/europe.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, perp, slated, spike, turret, upright  # noqa: E402,F401
from mason import TAU, Frame, Kit, around, mix  # noqa: E402,F401
from paris import SIDES, disc, facing, pinnacle, rail, rose, statue, temple_front  # noqa: E402,F401
from rome import cupola, flat, giant, horse, letters, person, window  # noqa: E402,F401
from vancouver import glass, wall  # noqa: E402,F401


def at_height(profile, y):
    """How wide a turned profile [ ( r, y ) ] is at a height."""
    for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
        if y <= y1:
            return mix(r0, r1, (y - y0) / max(1e-6, y1 - y0))
    return profile[-1][0]


# ------------------------------------------------------------------------ Barcelona: the Sagrada Familia
def lattice(k, stone, dark, x, z, profile, n=12, step=3.4, bar=0.42, sides=None):
    """One of Gaudi's belfries: a tall round tower, all slots between its uprights and its sloping louvres."""
    c = (x, 0, z)
    sides = sides or n
    k.turned(dark, [(r * 0.9, y) for r, y in profile], sides, c, angle=60)
    for i in range(n):
        a = TAU * (i + 0.5) / n
        pts = [(x + math.cos(a) * r, y, z + math.sin(a) * r) for r, y in profile]
        k.pipe(stone, pts, [max(0.16, r * bar * 0.34) for r, _ in profile], 4, caps=False, angle=20)
    y, top = profile[0][1] + step, profile[-1][1]
    while y < top - 0.8:
        r, q = at_height(profile, y), at_height(profile, y + 1.0)
        k.turned(stone, [(r * 0.9, y - 0.35), (r * 1.02, y), (q * 1.0, y + 0.95), (q * 0.9, y + 1.15)], sides, c, angle=20)
        y += step


def fruit(k, m, x, y, z, r, tall):
    """A heap of coloured mosaic fruit on a point."""
    k.turned(m, [(r * 0.5, 0), (r, tall * 0.3), (r * 0.8, tall * 0.65), (0.05, tall)], 7, (x, y, z), angle=70)


def sagrada_familia():
    # +x is north-east, the Nativity's side; -x the Passion's; +z the way the nave runs, to the Glory's.
    k = Kit()
    stone, old, pale = mat("sf_stone", 0xD3BE9C, 0.92), mat("sf_old", 0xA88B66, 0.95), mat("sf_pale", 0xE2D6BE, 0.9)
    dark, pane, trim = mat("sf_dark", 0x2C2620, 1.0), mat("sf_pane", 0x3D4F5C, 0.2, 0.3), mat("sf_trim", 0xEDE4D0, 0.85)
    red, gold, white, green = mat("sf_red", 0xB8402C, 0.4), mat("sf_gold", 0xE0B63C, 0.35), mat("sf_white", 0xF4F1E6, 0.3), mat("sf_green", 0x4E8A4C, 0.5)
    star = mat("sf_star", 0xFFFFFF, 0.2, 0.0, 0xFFF6D8, 1.4)
    rnd = random.Random(12)
    # The two sides' bell towers, four each.
    for x, towers, m in ((36.2, ((-15.6, 98), (-8.4, 107), (5.4, 107), (13.6, 98)), old), (-34.4, ((-14.6, 107), (-7.6, 112), (6.4, 112), (13.2, 107)), stone)):
        for z, h in towers:
            r, body = 3.5, h * 0.84
            shape = [(r, 26), (r, h * 0.36), (r * 0.96, h * 0.5), (r * 0.84, h * 0.64), (r * 0.62, h * 0.76), (r * 0.36, body)]
            k.turned(m, [(r * 1.12, 0), (r * 1.1, 14), (r * 1.02, 26)], 12, (x, 0, z), angle=40)
            lattice(k, m, dark, x, z, shape)
            # Its pinnacle, in broken glass and tile: a stalk, a mitre with its ring, white balls round the edge.
            y = body - 0.4
            k.turned(gold, [(r * 0.38, y), (r * 0.26, y + 3.2), (r * 0.3, y + 6), (r * 0.18, y + 8.4)], 8, (x, 0, z), angle=60)
            k.turned(red, [(r * 0.2, y + 7.6), (r * 0.5, y + 9.8), (r * 0.42, y + 12.6), (r * 0.12, h + 0.6)], 6, (x, 0, z), (1, 0.55), angle=25)
            for i in range(7):
                a = TAU * i / 7
                k.ball(white, 0.42, (x + math.cos(a) * r * 0.5, y + 10.4 + math.sin(a) * 2.9, z), segs=6, rings=4)
    # The middle's six towers: the four Evangelists', Mary's with its star, Jesus's with its cross.
    def great(x, z, r, y0, h, n, m, rows):
        shape = [(r, y0), (r * 0.98, mix(y0, h, 0.3)), (r * 0.82, mix(y0, h, 0.58)), (r * 0.5, mix(y0, h, 0.84)), (r * 0.27, h)]
        k.turned(m, shape, n, (x, 0, z), turn=math.pi / n, angle=20)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            k.pipe(trim, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in shape], [q * 0.07 for q, _ in shape], 4, caps=False)
            # (Its windows, all triangles, point up and point down by turns.)
            mid, half = TAU * i / n, math.tan(math.pi / n) * 0.62
            for j in range(rows):
                ya, yb = mix(y0, h, (j + 0.18) / rows), mix(y0, h, (j + 0.8) / rows)
                ra, rb = at_height(shape, ya) * math.cos(math.pi / n) + 0.09, at_height(shape, yb) * math.cos(math.pi / n) + 0.09
                Fa, Fb = around(mid, ra, 0, x, z), around(mid, rb, 0, x, z)
                if (i + j) % 2:
                    k.poly(dark, Fa(-half * ra, ya), Fa(half * ra, ya), Fb(0, yb))
                else:
                    k.poly(dark, Fa(0, ya), Fb(half * rb, yb), Fb(-half * rb, yb))
    for x, z in ((13.0, -12.4), (-8.6, 9.8), (-8.8, -12.8), (12.6, 9.8)):
        great(x, z, 4.4, 56, 121, 8, stone, 13)
        k.turned(white, [(1.2, 120.6), (2.0, 122.6), (1.5, 125.4), (0.5, 127)], 8, (x, 0, z))
        for e in (-1, 1):
            k.add(white, [(x, 123, z), (x + e * 3.9, 129.6, z + 0.8), (x + e * 2.6, 123.4, z), (x, 127.4, z)], [(0, 2, 1, 3)], 60)
        k.ball(white, 1.05, (x, 128.2, z), (1, 1.3, 1), 8, 6)
        k.pipe(gold, [(x, 129, z), (x, 135, z)], [0.5, 0.06], 5)
    great(1.5, -24.6, 6.0, 50, 126, 10, stone, 13)
    k.pipe(trim, [(1.5, 125, -24.6), (1.5, 131, -24.6)], [1.6, 0.5], 8)
    for i in range(12):
        # (The star: twelve points of glass, lit from inside.)
        d = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (0.6, 0.6, 0.5), (-0.6, 0.6, -0.5), (0.6, -0.6, -0.5), (-0.6, -0.6, 0.5), (0.5, 0.6, -0.6), (-0.5, 0.6, 0.6)][i]
        k.pipe(star, [(1.5 + d[0] * q, 134.4 + d[1] * q, -24.6 + d[2] * q) for q in (0.4, 3.7)], [1.1, 0.05], 4)
    great(1.8, -1.0, 8.0, 58, 156, 12, pale, 16)
    k.turned(white, [(2.1, 155.6), (2.9, 157), (1.7, 158.4)], 12, (1.8, 0, -1.0))
    k.turned(white, [(1.5, 158), (1.2, 162), (1.9, 164.2), (1.9, 167.2), (1.2, 169), (1.6, 172), (0.05, 172.6)], 8, (1.8, 0, -1.0), angle=25)
    for ax, az in SIDES:
        k.pipe(white, [(1.8 + ax * q, 165.7, -1.0 + az * q) for q in (0, 3.2, 5.0, 6.4)], [1.7, 1.2, 1.5, 1.7], 6, angle=25)
    # The church under them: the crossing's steep mass, the nave out to the Glory's side, the aisles, the round end.
    for y0, y1, a in ((0, 46, 21.5), (46, 60, 19.0)):
        ring = [(a * 0.96 * math.cos(TAU * (i + 0.5) / 16) * (1.0 if i % 2 else 0.94) + 1.8, a * math.sin(TAU * (i + 0.5) / 16) - 2) for i in range(16)]
        for p, q in zip(ring, ring[1:] + ring[:1]):
            F, half = wall(p, q, (1.8, -2), 0)
            k.poly(stone, F(-half, y0), F(half, y0), F(half, y1), F(-half, y1))
            if y0 > 40:
                gable(k, stone, F, 0, y1 - 0.2, half * 0.94, 7.5)
                light(k, pane, F, 0, y0 + 2, y1 - 3.6, half * 0.42, 0.14, pane, trim, 0.3)
    k.turned(stone, [(18.4, 59.6), (11, 66), (4, 72)], 16, (1.8, 0, -2), angle=20)
    for side in (-1, 1):
        # The nave's side: two rows of tall windows, each bay's gable with fruit on its points.
        for x, y0, y1, deep in ((1.0 + side * 21.6, 0, 30, 0), (1.0 + side * 13.4, 30, 48, 0)):
            F = facing(x, 34.5, side, 0)
            half, n = 18.5, 5
            k.poly(stone, F(-half, y0), F(half, y0), F(half, y1), F(-half, y1))
            bay = 2 * half / n
            for i in range(n):
                q = -half + (i + 0.5) * bay
                for j, (a, b) in enumerate(((y0 + 3, y0 + (y1 - y0) * 0.42), (y0 + (y1 - y0) * 0.52, y1 - 3.2))):
                    light(k, pane, F, q, a, b, bay * (0.27 if j else 0.31), 0.16, pane, trim, 0.34)
                    k.poly(pane, *disc(F, bay * 0.12, 0.2, q, b + 0.2, 10))
                gable(k, stone, F, q, y1 - 0.3, bay * 0.47, 6.2)
                k.poly(pane, *disc(F, 1.0, 0.1, q, y1 + 1.7, 12))
                x1, _, z1 = F(q, 0, -0.2)
                fruit(k, (red, gold, green, white, gold)[(i + (y0 > 0)) % 5], x1, y1 + 5.6, z1, 0.95, 3.4)
                upright(k, trim, F, q - bay / 2, y0, y1 + 2.0, 1.1, 0, 0.9)
                spike(k, trim, F, q - bay / 2, y1 + 1.6, 0.4, 1.0, 5.2)
    # (The aisles' roof, and the nave's.)
    k.poly(old, (-20.6, 30, 16), (22.6, 30, 16), (22.6, 30, 53), (-20.6, 30, 53))
    slated(k, old, -12.4, 14.4, 16, 53, 48, 55, 0, "z")
    F = facing(1.0, 53, 0, 1)
    k.poly(stone, F(-21.6, 0), F(21.6, 0), F(21.6, 30), F(13.4, 30), F(13.4, 48), F(0, 58), F(-13.4, 48), F(-13.4, 30), F(-21.6, 30))
    for s, w, y in ((0, 3.8, 24), (-15, 2.6, 16), (15, 2.6, 16)):
        k.arch(stone, F, s - w - 1.6, s + w + 1.6, 0, y + 7, s, w, y * 0.62, thick=2.4, n=10, hood=(1.0, 0.7), back=dark, rise=1.7)
    for s in (-8.6, 0, 8.6):
        light(k, pane, F, s, 33, 44, 1.9, 0.16, pane, trim, 0.4)
    # The end round the altar, its chapels with a spike to each.
    for i in range(9):
        a = math.pi + math.pi * (i + 0.5) / 9
        F = around(a, 19.4, 0, 1.6, -17)
        half = 19.4 * math.tan(math.pi / 18)
        k.poly(old, F(-half, 0), F(half, 0), F(half, 33), F(-half, 33))
        light(k, pane, F, 0, 5, 14, 1.4, 0.16, pane, trim, 0.3)
        light(k, pane, F, 0, 18, 29, 1.6, 0.16, pane, trim, 0.3)
        gable(k, old, F, 0, 32.6, half * 0.95, 7)
        upright(k, old, F, -half, 0, 35, 1.3, 0, 1.1)
        spike(k, old, F, -half, 34.6, 0.5, 1.3, 13)
        x1, _, z1 = F(-half, 0, 0.5)
        fruit(k, green, x1, 46, z1, 0.7, 2.6)
    k.turned(old, [(19.2, 33), (9, 43), (6.4, 52)], 18, (1.6, 0, -17), angle=20)
    # The Nativity: three caves of a door in stone that seems to drip, a cypress in green tile over the middle.
    F = facing(37.4, -1.2, 1, 0)
    k.poly(old, F(-17, 0, -3), F(17, 0, -3), F(17, 32, -3), F(9, 44, -3), F(0, 56, -3), F(-9, 44, -3), F(-17, 32, -3))
    for s, w, y in ((0, 3.6, 17), (-10.6, 2.6, 11), (10.6, 2.6, 11)):
        k.arch(old, F, s - w - 1.7, s + w + 1.7, 0, y + 7.5, s, w, y * 0.55, thick=3.2, n=12, hood=(0.9, 0.8), back=dark, rise=1.9)
        wide, foot, high = w + 1.9, y + 6.4, 26 if s == 0 else 15
        k.relief(old, F, s - wide, s + wide, foot, foot + high, 22, 26, lambda u, v, s=s, wide=wide, foot=foot, high=high: -3.0 if abs(u - s) > wide * (1 - (v - foot) / high) ** 0.7 else 0.6 + 1.2 * abs(math.sin(u * 2.1 + math.sin(v * 0.8) * 1.3) * math.cos(v * 0.9 + u)))
        for i in range(6):
            q = s + rnd.uniform(-1, 1) * w * 0.9
            statue(k, pale, F(q, y + 7 + i * 1.6, 1.6), 2.2, math.pi * 1.5)
    k.turned(green, [(0.5, 44), (2.4, 47), (2.0, 52), (0.1, 60)], 9, F(0, 0, 0.6), angle=60)
    for i in range(9):
        a, y = i * 2.4, 46.4 + i * 1.3
        k.ball(white, 0.34, F(math.cos(a) * 2.2 * (1 - i / 12), y, 0.6 + math.sin(a) * 2.2 * (1 - i / 12)), segs=6, rings=4)
    k.pipe(red, [F(-1.2, 60.6, 0.6), F(1.2, 60.6, 0.6)], 0.24, 5)
    # The Passion: a bare porch on six leaning legs like bones, a row of smaller ones over it.
    F = facing(-37.0, -0.8, -1, 0)
    k.poly(stone, F(-17, 0, -3), F(17, 0, -3), F(17, 34, -3), F(0, 44, -3), F(-17, 34, -3))
    for i in range(6):
        s = (i - 2.5) * 5.6
        k.pipe(pale, [F(s * 1.3, 0, 7.0), F(s * 1.14, 9, 5.6), F(s, 20.6 + 4.4 * (1 - abs(s) / 14), 3.4)], [1.25, 0.72, 1.3], 7)
    for d0, d1, y in ((-3, 6.4, 0), ):
        for e in (-1, 1):
            k.add(pale, [F(e * 18.5, 19, d0), F(0, 27.5, d0), F(0, 28.6, d1), F(e * 18.5, 20, d1), F(e * 18.5, 21, d0), F(0, 29.6, d0), F(0, 30.4, d1), F(e * 18.5, 21.8, d1)], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (0, 3, 7, 4)], 20)
    for i in range(18):
        s = (i - 8.5) * 1.9
        top = 30 + 10.5 * (1 - abs(s) / 17)
        k.pipe(pale, [F(s, 22 + 8.2 * (1 - abs(s) / 17), 2.6), F(s, top, 2.0)], [0.5, 0.34], 5)
    for e in (-1, 1):
        k.add(pale, [F(e * 18, 30.5, -1), F(0, 41.5, -1), F(0, 42.0, 3.4), F(e * 18, 31, 3.4), F(e * 18, 32.4, -1), F(0, 43.4, -1), F(0, 43.8, 3.4), F(e * 18, 32.6, 3.4)], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (0, 3, 7, 4)], 20)
    for s, w, y in ((0, 3.4, 13), (-10, 2.3, 8), (10, 2.3, 8)):
        k.arch(stone, F, s - w - 1, s + w + 1, 0, y + 6, s, w, y * 0.6, thick=2, n=8, hood=(0.7, 0.4), back=dark, rise=1.5)
        statue(k, pale, F(s + w + 1.6, 0, 2.6), 3.2, math.pi / 2)
    return k.node("sagrada-familia", 9.0, 0.5, 10)


# ------------------------------------------------------------------------ Barcelona: the Arc de Triomf
def arc_de_triomf():
    k = Kit()
    brick, stone, trim, red = mat("at_brick", 0xB0593A, 0.93), mat("at_stone", 0xD9C9AC, 0.9), mat("at_trim", 0xE8DCC4, 0.86), mat("at_red", 0x96432C, 0.93)
    crown = mat("at_crown", 0xC9A24A, 0.4, 0.4)
    for side in (-1, 1):
        F = facing(0, side * 5.2, 0, side)
        k.arch(brick, F, -8.4, 8.4, 0, 20.6, 0, 5.0, 10.4, thick=5.2, n=14, hood=(1.1, 0.5), inside=red)
        # (Courses of darker brick across it.)
        for i in range(7):
            for e in (-1, 1):
                k.box(red, (3.0, 0.5, 0.12), (e * 6.8, 2 + i * 2.6, 0.03), F)
        # The frieze: a crowd carved along it, shields over.
        k.poly(stone, F(-8.4, 20.6), F(8.4, 20.6), F(8.4, 24.6), F(-8.4, 24.6))
        k.relief(trim, F, -8.0, 8.0, 20.9, 24.0, 60, 8, lambda u, v: 0.1 + 0.55 * abs(math.sin(u * 2.4 + 0.6 * math.sin(v * 1.7))) ** 0.8 * min(1, (24.0 - v) * 1.6))
        k.cornice(trim, F, -8.4, 8.4, [(0, 24.4), (0.9, 24.8), (0.9, 25.4), (0, 25.6)])
        rail(k, trim, F, -8.0, 8.0, 25.6, 2.0, 0.2, 1.1)
        for i in range(7):
            k.turned(trim, [(0.7, 0), (0.7, 0.3), (0.05, 0.5)], 8, F((i - 3) * 2.2, 26.6, 0.35))
    for y in (24.6, ):
        k.poly(stone, (-8.4, y, -5.2), (8.4, y, -5.2), (8.4, y, 5.2), (-8.4, y, 5.2))
    for e in (-1, 1):
        # Its two piers: round corners to them, a crown on top.
        F = facing(e * 13.0, 0, e, 0)
        for (x, z, r) in ((e * 12.6, 4.4, 1.7), (e * 12.6, -4.4, 1.7), (e * 8.6, 4.8, 1.5), (e * 8.6, -4.8, 1.5)):
            k.turned(brick, [(r * 1.15, 0), (r * 1.15, 1.6), (r, 1.8), (r, 27.6)], 12, (x, 0, z), angle=40)
            for y in (6, 12.4, 18.8, 25):
                k.turned(trim, [(r, y), (r * 1.16, y + 0.2), (r * 1.16, y + 0.7), (r, y + 0.9)], 12, (x, 0, z), angle=30)
            k.turned(trim, [(r * 1.0, 27.4), (r * 1.3, 28), (r * 1.3, 28.5), (r * 0.8, 28.6)], 12, (x, 0, z), angle=30)
            for i in range(6):
                a = TAU * i / 6
                k.pipe(crown, [(x + math.cos(a) * r * 1.1, 28.5, z + math.sin(a) * r * 1.1), (x + math.cos(a) * r * 1.2, 29.6, z + math.sin(a) * r * 1.2), (x, 30.6, z)], 0.13, 4)
            k.ball(crown, 0.32, (x, 30.8, z), segs=7, rings=5)
        k.box(brick, (4.6, 27.2, 9.4), (e * 10.6, 0, 0))
        k.box(trim, (5.2, 0.9, 10.0), (e * 10.6, 24.6, 0))
        k.relief(stone, F, -3.4, 3.4, 8, 16, 18, 20, lambda u, v: 0.2 + 0.4 * abs(math.sin(u * 1.9) * math.cos(v * 0.8)))
        for side in (-1, 1):
            G = facing(e * 10.6, side * 4.75, 0, side)
            k.box(stone, (2.6, 7.6, 0.4), (0, 9, 0.1), G)
            k.relief(trim, G, -1.1, 1.1, 9.4, 16, 10, 18, lambda u, v: 0.34 + 0.3 * abs(math.sin(u * 2.4) * math.cos(v * 1.1)))
    return k.node("arc-de-triomf", 5.0, 0.5, 14)


# ------------------------------------------------------------------------ Barcelona: the Torre Glories
def torre_glories():
    k = Kit()
    r, h = 19.0, 144.4
    shape = [(r, 0), (r, 70)] + [(r * math.cos(t) ** 0.72 + 0.02, 70 + (h - 70) * math.sin(t)) for t in [math.pi / 2 * i / 12 for i in range(1, 13)]]
    reds = [mat("tg_red", 0x9C2F35, 0.35, 0.3), mat("tg_rust", 0xB65443, 0.35, 0.3), mat("tg_blue", 0x3C5F8E, 0.3, 0.35), mat("tg_grey", 0x8FA0AC, 0.25, 0.4), mat("tg_deep", 0x2D4470, 0.3, 0.35), mat("tg_pale", 0xBFCAD0, 0.2, 0.4)]
    dark, frame = mat("tg_dark", 0x27303A, 0.25, 0.4), mat("tg_frame", 0x9DA8B0, 0.4, 0.5)
    k.turned(dark, [(q * 0.985, y) for q, y in shape], 48, (0, 0, 0), angle=70)
    rnd = random.Random(4)
    n, rows = 60, 52
    for j in range(rows):
        y0, y1 = 2.0 + (h - 5) * j / rows, 2.0 + (h - 5) * (j + 0.86) / rows
        q0, q1 = at_height(shape, y0), at_height(shape, y1)
        if q1 < 1.5:
            break
        t = j / rows
        for i in range(n):
            if rnd.random() < 0.16:
                continue
            # (Red at its foot, blue the higher it goes.)
            m = reds[rnd.choice((0, 0, 1, 4) if t < 0.22 + rnd.random() * 0.2 else (2, 3, 4, 5) if t < 0.8 else (3, 5, 5))]
            a0, a1 = TAU * (i + 0.05) / n, TAU * (i + 0.95) / n
            k.add(m, [(math.cos(a0) * q0, y0, math.sin(a0) * q0), (math.cos(a1) * q0, y0, math.sin(a1) * q0), (math.cos(a1) * q1, y1, math.sin(a1) * q1), (math.cos(a0) * q1, y1, math.sin(a0) * q1)], [(0, 1, 2, 3)], 20)
    k.turned(frame, [(r * 1.12, 0), (r * 1.12, 0.6), (r, 0.7)], 48, (0, 0, 0))
    return k.node("torre-glories", 6.0, 0.7, 4)


# ------------------------------------------------------------------------ Berlin: the Brandenburg Gate
def brandenburg_gate():
    # +x is the west, the Tiergarten's side... the horses look east, into the city.
    k = Kit()
    stone, trim, roof = mat("stone", 0xCDBB97, 0.9), mat("carved", 0xDACBAA, 0.87), mat("bb_roof", 0x8E8A7C, 0.9)
    green, dark = mat("bb_copper", 0x5E8A76, 0.55, 0.35), mat("bb_dark", 0x4A4236, 1.0)
    # Six columns to a side, a wall between each pair of them: five ways through, the middle one the widest.
    lines = [-13.9, -8.35, -2.95, 2.95, 8.35, 13.9]
    for z in lines:
        k.box(stone, (9.0, 13.5, 1.1), (0, 0, z))
        for e in (-1, 1):
            F = facing(e * 4.9, z, e, 0)
            k.turned(trim, [(1.12, 0), (1.12, 0.35), (0.94, 0.5), (0.9, 0.8), (0.76, 12.4), (0.72, 12.6), (1.0, 13.1), (1.08, 13.5)], 18, F(0, 0, 0), angle=30)
            for i in range(9):
                a = TAU * i / 18 * 2
                k.pipe(stone, [F(math.sin(a) * 0.9, 0.9, math.cos(a) * 0.9), F(math.sin(a) * 0.77, 12.3, math.cos(a) * 0.77)], 0.05, 3, caps=False)
        for e in (-1, 1):
            G = facing(0, z + e * 0.56, 0, e)
            k.relief(trim, G, -3.6, 3.6, 7.2, 9.6, 20, 7, lambda u, v: 0.05 + 0.12 * abs(math.sin(u * 2.1) * math.cos(v * 1.3)))
    k.box(stone, (12.0, 3.0, 30.6), (0, 13.5, 0))
    k.box(dark, (9.6, 0.1, 29.2), (0, 13.45, 0))
    for ax, az in SIDES:
        half, out = (15.3, 6.0) if ax else (6.0, 15.3)
        F = facing(ax * out, az * out, ax, az)
        # The frieze: a carved square between every two sets of grooves.
        n = 15 if ax else 6
        for i in range(n + 1):
            q = mix(-half + 0.4, half - 0.4, i / n)
            k.box(trim, (0.72, 1.3, 0.2), (q, 14.9, 0.06), F)
            for e in (-1, 1):
                k.box(dark, (0.09, 1.1, 0.04), (q + e * 0.17, 14.95, 0.16), F)
        k.box(trim, (2 * half, 0.24, 0.3), (0, 14.55, 0.05), F)
        k.cornice(trim, F, -half - 0.8, half + 0.8, [(0, 16.3), (0.9, 16.6), (0.9, 17.1), (0, 17.2)])
    # The block over it, with the procession carved along its front, and steps up to the horses.
    k.box(stone, (9.6, 2.9, 23.4), (0, 17.1, 0))
    for e in (-1, 1):
        F = facing(e * 4.8, 0, e, 0)
        k.relief(trim, F, -6.4, 6.4, 17.4, 19.6, 60, 8, lambda u, v: 0.06 + 0.3 * abs(math.sin(u * 2.7 + 0.8 * math.sin(v * 2))) ** 0.8 * min(1, (19.6 - v) * 2))
        k.cornice(trim, F, -11.9, 11.9, [(0, 19.7), (0.5, 19.9), (0.5, 20.2), (0, 20.3)])
    k.box(trim, (7.4, 0.5, 9.0), (0, 20.2, 0))
    k.box(trim, (6.2, 0.5, 7.6), (0, 20.7, 0))
    # The quadriga: four horses abreast, and Victory with her wings and her staff.
    for i in range(4):
        horse(k, green, (-1.6, 21.2, (i - 1.5) * 1.35), 4.0, math.pi, rear=0.02 + 0.02 * (i % 2))
    for e in (-1, 1):
        F = facing(1.5, e * 1.0, 0, e)
        k.grid(green, [[F(r * math.cos(TAU * i / 14), 22.3 + r * math.sin(TAU * i / 14), d) for i in range(14)] for r, d in ((1.05, 0), (1.05, 0.14), (0.85, 0.14), (0.85, 0))], True, 25)
        for i in range(6):
            a = TAU * i / 6
            k.pipe(green, [F(0, 22.3, 0.07), F(math.cos(a) * 0.95, 22.3 + math.sin(a) * 0.95, 0.07)], 0.06, 3)
    k.turned(green, [(0.5, 21.9), (1.0, 22.4), (1.05, 23.3), (0.9, 23.3)], 12, (1.2, 0, 0), a0=math.pi * 0.5, a1=math.pi * 1.5, angle=50)
    statue(k, green, (1.6, 21.9, 0), 4.0, math.pi, True)
    k.pipe(green, [(0.6, 22.4, 0.9), (0.4, 27.4, 1.0)], 0.07, 5)
    k.grid(green, [[(0.42, 26.6 + 0.55 * math.sin(TAU * i / 12), 1.0 + 0.55 * math.cos(TAU * i / 12)), (0.36, 26.6 + 0.42 * math.sin(TAU * i / 12), 1.0 + 0.42 * math.cos(TAU * i / 12))] for i in range(13)], angle=60)
    k.add(green, [(0.4, 27.3, 1.0), (0.4, 27.9, 0.3), (0.4, 28.1, 1.0), (0.4, 27.9, 1.7)], [(0, 1, 2, 3)], 60)
    k.poly(roof, (-4.7, 20.05, -11.6), (4.7, 20.05, -11.6), (4.7, 20.05, 11.6), (-4.7, 20.05, 11.6))
    return k.node("brandenburg-gate", 4.0, 0.5, 16)


# ------------------------------------------------------------------------ Berlin: the TV Tower
def berlin_tv_tower():
    k = Kit()
    concrete, steel, pane = mat("tv_concrete", 0xC6C4BC, 0.85), mat("tv_steel", 0xC9D0D6, 0.22, 0.75), mat("tv_pane", 0x35424C, 0.15, 0.4)
    red, white, dark = mat("tv_red", 0xC03A30, 0.5), mat("tv_white", 0xEFEFEA, 0.5), mat("tv_dark", 0x5B6166, 0.5, 0.4)
    k.turned(concrete, [(16, 0), (11.5, 6), (8.8, 16), (7.6, 40), (6.6, 100), (5.6, 160), (4.9, 199)], 28, (0, 0, 0), angle=50)
    # The ball: facets of steel, each a little pyramid, two bands of windows round its middle.
    cy, r = 217.0, 16.0
    rings, n = 16, 32
    P = lambda i, j, q=1.0: (math.sin(math.pi * i / rings) * math.cos(TAU * j / n) * r * q, cy + math.cos(math.pi * i / rings) * r * q, math.sin(math.pi * i / rings) * math.sin(TAU * j / n) * r * q)  # noqa: E731
    for i in range(1, rings - 1):
        for j in range(n):
            a, b, c, d = P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)
            if i in (7, 9):
                k.add(pane, [a, b, c, d], [(0, 1, 2, 3)], 30)
            else:
                k.add(steel, [a, b, c, d, P(i + 0.5, j + 0.5, 1.035)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 10)
    for y, w in ((cy + 2.9, 16.0), (cy, 16.35), (cy - 3.1, 16.0)):
        k.turned(steel, [(w - 0.5, y - 0.35), (w + 0.15, y - 0.3), (w + 0.15, y + 0.3), (w - 0.5, y + 0.35)], 32, (0, 0, 0), angle=30)
    k.turned(dark, [(5.4, 199), (6.0, 203.5)], 24, (0, 0, 0))
    k.turned(concrete, [(6.4, 231.6), (5.4, 236), (5.4, 248), (3.4, 250)], 20, (0, 0, 0))
    for y in (238, 242, 246):
        k.turned(dark, [(5.4, y), (6.6, y + 0.2), (6.6, y + 0.7), (5.4, y + 0.9)], 20, (0, 0, 0))
    y, stripes = 250.0, 10
    for i in range(stripes):
        t0, t1 = i / stripes, (i + 1) / stripes
        k.turned(white if i % 2 else red, [(mix(2.6, 0.5, t0), mix(y, 368, t0)), (mix(2.6, 0.5, t1), mix(y, 368, t1))], 12, (0, 0, 0), angle=40)
    # The folded roofs at its foot, like wings.
    for i in range(8):
        a = TAU * i / 8
        c, s = math.cos(a), math.sin(a)
        Q = lambda u, y, v: (u * c - v * s, y, u * s + v * c)  # noqa: E731
        k.add(white, [Q(13, 4.4, -6), Q(13, 4.4, 6), Q(29, 7.6, 0), Q(15, 9.2, 0)], [(0, 2, 3), (1, 3, 2)], 20)
        k.add(pane, [Q(14, 0, -5), Q(14, 0, 5), Q(14, 4.4, 5), Q(14, 4.4, -5)], [(0, 1, 2, 3)], 20)
    return k.node("berlin-tv-tower", 6.0, 0.6, 6)


BUILD = {f.__name__.replace("_", "-"): f for f in (sagrada_familia, arc_de_triomf, torre_glories, brandenburg_gate, berlin_tv_tower)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
