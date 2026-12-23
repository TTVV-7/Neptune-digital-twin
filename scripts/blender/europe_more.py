"""More of Europe's best-known buildings for City Drive: Vienna, Amsterdam, Prague, Budapest, Istanbul. See europe.py.

    ~/bl/bin/python scripts/blender/europe_more.py OUT_DIR [id ...]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402,F401
from europe import at_height  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, slated, spike, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import SIDES, disc, facing, rail, rose, statue, temple_front  # noqa: E402
from rome import cupola, flat, giant, person, window  # noqa: E402
from vancouver import wall  # noqa: E402


def chevrons(k, mats, P, long, high, half, amp, band):
    """A roof laid in zigzags of coloured tile: P( along, up ) a point on it."""
    n = max(2, round(long / half))
    w = long / n
    for i in range(n):
        o0, o1 = (0, amp) if i % 2 == 0 else (amp, 0)
        j = -math.ceil(amp / band)
        while j * band < high:
            pts = [(i * w, j * band + o0), ((i + 1) * w, j * band + o1), ((i + 1) * w, (j + 1) * band + o1), (i * w, (j + 1) * band + o0)]
            out = []
            for u, v in pts:
                q = (u, min(high, max(0.0, v)))
                if not out or q != out[-1]:
                    out.append(q)
            if out[0] == out[-1]:
                out.pop()
            if len(out) > 2 and max(v for _, v in out) - min(v for _, v in out) > 0.02:
                k.add(mats[j % len(mats)], [P(*q) for q in out], [tuple(range(len(out)))], 20)
            j += 1


def diamonds(k, mats, P, long, high, nu, nv):
    """A roof laid in lozenges of coloured tile."""
    for i in range(nu):
        for j in range(nv):
            q = [((i + a) * long / nu, (j + b) * high / nv) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            m = [((i + a) * long / nu, (j + b) * high / nv) for a, b in ((0.5, 0), (1, 0.5), (0.5, 1), (0, 0.5))]
            k.poly(mats[(i + j) % (len(mats) - 1) + 1], *[P(*p) for p in m])
            for a, b, c in ((q[0], m[0], m[3]), (q[1], m[1], m[0]), (q[2], m[2], m[1]), (q[3], m[3], m[2])):
                k.poly(mats[0], P(*a), P(*b), P(*c))


def lancet(k, stone, trim, dark, F, s, y0, y1, half, wide, deep=0.9, bars=1, hood=0.5):
    """A tall pointed window set into its stretch of wall ( `wide` across ), its tracery's bars in it."""
    spring = y1 - half * 1.7 - hood - 0.3
    k.arch(stone, F, s - wide / 2, s + wide / 2, y0, y1, s, half, spring, y0 + (y1 - y0) * 0.12, deep, 8, (hood, 0.22), dark, rise=1.6)
    for i in range(1, bars + 1):
        q = s - half + 2 * half * i / (bars + 1)
        k.box(trim, (half * 0.12, spring + half * 0.8 - y0 - (y1 - y0) * 0.12, 0.2), (q, y0 + (y1 - y0) * 0.12, -deep * 0.75), F)
    k.pipe(trim, [F(s + math.cos(TAU * i / 10) * half * 0.42, spring + half * 0.55 + math.sin(TAU * i / 10) * half * 0.42, -deep * 0.7) for i in range(11)], half * 0.07, 4, caps=False)


def spire(k, m, trim, x, z, r, y0, y1, n=8, ribs=True, crockets=0, turn=None, ball=None):
    """A steep spire, a line of leaves up each edge."""
    turn = math.pi / n if turn is None else turn
    k.turned(m, [(r, y0), (r * 0.5, mix(y0, y1, 0.5)), (r * 0.05, y1)], n, (x, 0, z), turn=turn, angle=20)
    if ribs:
        for i in range(n):
            a = turn + TAU * i / n
            k.pipe(trim, [(x + math.cos(a) * q, y, z + math.sin(a) * q) for q, y in ((r, y0), (r * 0.05, y1))], [r * 0.07, r * 0.03], 4, caps=False)
            for j in range(crockets):
                t = (j + 0.6) / (crockets + 0.6)
                q = mix(r, r * 0.05, t) + r * 0.09
                k.box(trim, (r * 0.13, r * 0.17, r * 0.13), (x + math.cos(a) * q, mix(y0, y1, t), z + math.sin(a) * q))
    if ball:
        k.ball(ball, r * 0.2, (x, y1 + r * 0.1, z), segs=8, rings=6)
        k.pipe(ball, [(x, y1, z), (x, y1 + r * 1.0, z)], r * 0.035, 4)


# ------------------------------------------------------------------------ Vienna: St Stephen's
def stephansdom():
    # +z is the way its altar lies; -x is its south side, where the great tower stands.
    k = Kit()
    stone, trim, dark, slate = mat("sd_stone", 0xA79E8C, 0.95), mat("sd_trim", 0xBDB4A0, 0.92), mat("sd_dark", 0x26262A, 0.35, 0.2), mat("sd_slate", 0x58604F, 0.9)
    old, gold, copper = mat("sd_old", 0x857C6C, 0.96), mat("sd_gold", 0xD8B24A, 0.35, 0.5), mat("sd_copper", 0x6FA08C, 0.6, 0.2)
    white, yellow, green, black, brown = mat("sd_white", 0xE6E2D0, 0.4), mat("sd_yellow", 0xD9B04C, 0.4), mat("sd_green", 0x4F7A55, 0.4), mat("sd_black", 0x2E3431, 0.4), mat("sd_brown", 0x8C6A3C, 0.4)
    # The nave: a wall of tall windows to each side, a row of steep gables over them, and the roof.
    eave, ridge = 24.0, 60.0
    for e in (-1, 1):
        F = facing(e * 18.4, -11.5, e, 0)
        n, half = 4, 27.5
        bay = 2 * half / n
        for i in range(n):
            s = -half + (i + 0.5) * bay
            for q in (-bay / 4, bay / 4):
                lancet(k, stone, trim, dark, F, s + q, 0, 21.4, bay * 0.13, bay / 2, 1.0, 2)
            k.poly(stone, F(s - bay / 2, 21.4), F(s + bay / 2, 21.4), F(s + bay / 2, eave), F(s - bay / 2, eave))
            # (Its gable, all tracery.)
            k.poly(stone, F(s - bay * 0.46, eave, 0.2), F(s + bay * 0.46, eave, 0.2), F(s, 37.5, 0.2))
            for a in (-1, 1):
                k.pipe(trim, [F(s + a * bay * 0.48, eave - 0.2, 0.4), F(s, 38, 0.4)], 0.36, 4)
                for j in range(5):
                    t = (j + 0.5) / 5
                    k.box(trim, (0.5, 0.8, 0.5), (s + a * bay * 0.48 * (1 - t), mix(eave, 38, t), 0.6), F)
            for j, (q, a, b) in enumerate(((-3.6, 25.2, 28.4), (-1.3, 25.2, 32.4), (1.3, 25.2, 32.4), (3.6, 25.2, 28.4))):
                light(k, dark, F, s + q, a, b, 0.62, 0.42, dark, trim, 0.22)
            k.poly(slate, F(s - bay * 0.46, eave, 0), F(s, 37.5, 0), F(s, 37.5, -10.4))
            k.poly(slate, F(s + bay * 0.46, eave, 0), F(s, 37.5, 0), F(s, 37.5, -10.4))
            spike(k, trim, F, s, 37.6, 0.2, 0.5, 4.2)
        for i in range(n + 1):
            s = -half + i * bay
            upright(k, stone, F, s, 0, 27, 1.7, 0, 1.9)
            spike(k, trim, F, s, 26.8, 0.9, 1.5, 9)
        rail(k, trim, F, -half, half, eave, 1.2, 0.5, 0.8)
        P = lambda u, v, e=e: (e * mix(18.6, 0.0, v), mix(eave, ridge, v), -39 + u)  # noqa: E731
        chevrons(k, [yellow, green, white, black, green, yellow, brown, black], lambda u, v, P=P: P(u, v / 40.4), 55, 40.4, 2.5, 4.2, 1.45)
    k.pipe(trim, [(0, ridge + 0.2, -39), (0, ridge + 0.2, 16)], 0.4, 4)
    for z in (-39, 16):
        k.poly(stone, (-18.6, eave, z), (18.6, eave, z), (0, ridge, z))
    # The choir: lower, its roof in lozenges with the black eagle on it.
    for e in (-1, 1):
        F = facing(e * 18.0, 27.5, e, 0)
        for i in range(3):
            lancet(k, stone, trim, dark, F, -11.5 + (i + 0.5) * 23 / 3, 0, 22, 1.5, 23 / 3, 1.0, 2)
            upright(k, stone, F, -11.5 + (i + 1) * 23 / 3, 0, 25, 1.4, 0, 1.8)
            spike(k, trim, F, -11.5 + (i + 1) * 23 / 3, 24.6, 0.9, 1.2, 7)
        ledge(k, trim, F, -11.5, 11.5, 22, 1.0, 0, 0.5)
        P = lambda u, v, e=e: (e * mix(18.2, 0.0, v), mix(23, 48, v), 16 + u)  # noqa: E731
        diamonds(k, [white, green, yellow, green], lambda u, v, P=P: P(u, v / 30.9), 23, 30.9, 13, 13)
        if e < 0:
            k.poly(black, *[tuple(q + o for q, o in zip(P(11.5 + a * 3.4, 0.5 + b * 0.16), (-0.3, 0.25, 0))) for a, b in ((-1.1, 1), (-1.5, 0.2), (-0.7, -0.3), (-0.4, -1), (0, -1.5), (0.4, -1), (0.7, -0.3), (1.5, 0.2), (1.1, 1), (0.4, 0.4), (0.35, 1.2), (0, 0.8), (-0.35, 1.2), (-0.4, 0.4))])
    for x, w, z0 in ((0, 7.0, 49), (-11.6, 5.8, 40), (11.6, 5.8, 40)):
        ring = [(x - w, z0), (x - w * 0.62, z0 + 4.4), (x, z0 + 6), (x + w * 0.62, z0 + 4.4), (x + w, z0)]
        ring = [(x - w, 38.8)] + ring + [(x + w, 38.8)]
        for p, q in zip(ring, ring[1:]):
            F, half = wall(p, q, (x, 38), 0)
            if half > 1.5:
                lancet(k, stone, trim, dark, F, 0, 0, 22, min(1.3, half * 0.5), 2 * half, 0.8, 1)
            else:
                k.poly(stone, F(-half, 0), F(half, 0), F(half, 22), F(-half, 22))
            upright(k, stone, F, half, 0, 24.5, 1.2, 0, 1.4)
            spike(k, trim, F, half, 24, 0.7, 1.1, 6)
        for p, q in zip(ring, ring[1:]):
            k.poly(green, (p[0], 22.4, p[1]), (q[0], 22.4, q[1]), (x, 47 if x == 0 else 40, 38.8 if x else 40))
    # The west front: the Giants' Door between the two Heathen Towers.
    F = facing(0, -53, 0, -1)
    k.arch(old, F, -22, 22, 0, 27, 0, 3.4, 6.6, thick=4.5, n=12, hood=(1.6, 0.4), back=dark)
    for i in range(5):
        r = 3.6 + i * 0.42
        k.pipe(trim, [F(-r, 0, 0.3 - i * 0.0)] + [F(-r * math.cos(math.pi * j / 10), 6.6 + r * math.sin(math.pi * j / 10), 0.32) for j in range(11)] + [F(r, 0, 0.3)], 0.13, 4)
    k.arch(old, facing(0, -55, 0, -1), -6.6, 6.6, 0, 14.6, 0, 4.4, 6.4, thick=2.0, n=12, hood=(0.7, 0.3), rise=1.35)
    for e in (-1, 1):
        k.poly(old, (e * 6.6, 0, -55), (e * 6.6, 0, -53), (e * 6.6, 14.6, -53), (e * 6.6, 14.6, -55))
        k.poly(old, (e * 22, 0, -53), (e * 22, 0, -39), (e * 22, 27, -39), (e * 22, 27, -53))
        k.poly(slate, (e * 22, 27, -53), (e * 22, 27, -39), (e * 14, 40, -39), (e * 14, 40, -53))
    k.poly(old, (-6.6, 14.6, -55), (6.6, 14.6, -55), (6.6, 15.2, -53), (-6.6, 15.2, -53))
    lancet(k, old, trim, dark, facing(0, -52.9, 0, -1), 0, 15.5, 33, 3.6, 9.0, 1.2, 3)
    k.poly(old, F(-5, 33, 0.1), F(5, 33, 0.1), F(0, 42, 0.1))
    for s in (-17.4, 17.4):
        rose(k, F, trim, dark, 2.2, 20, 0.0, 8, 20, s)
        light(k, dark, F, s, 4, 13, 1.2, 0.2, dark, trim, 0.3)
    k.poly(slate, (-14, 40, -53), (14, 40, -53), (14, 40, -39), (-14, 40, -39))
    for x in (-9.6, 9.6):
        z, r = -48.6, 4.1
        k.turned(old, [(r * 1.05, 24), (r * 1.05, 38), (r * 0.98, 38.4), (r * 0.98, 56)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for y in (38, 45, 52, 56):
            k.turned(trim, [(r, y - 0.2), (r * 1.1, y), (r * 1.1, y + 0.45), (r, y + 0.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, r * 0.98 * math.cos(math.pi / 8), 0, x, z)
            for a in (39.6, 46.4):
                light(k, dark, G, 0, a, a + 4.2, 0.62, 0.12, dark, trim, 0.2)
            gable(k, trim, G, 0, 55.8, 1.3, 2.6)
        spire(k, slate, trim, x, z, r * 0.98, 56.4, 66, 8, True, 5, ball=gold)
    # The great south tower: buttress upon buttress, each stage a little less, up to one long spire.
    cx, cz = -24.6, 4.6
    stages = [(0, 25, 6.7), (25, 45, 5.9), (45, 61, 5.1)]
    for j, (a, b, w) in enumerate(stages):
        for ax, az in SIDES:
            G = facing(cx + ax * w, cz + az * w, ax, az)
            if j == 0:
                k.arch(stone, G, -w, w, a, b, 0, w * 0.36, 7.5, thick=1.4, n=8, hood=(0.6, 0.4), back=dark, rise=1.6)
                light(k, dark, G, 0, 15, 22, 1.2, 0.2, dark, trim, 0.3)
            else:
                for q in (-w * 0.36, w * 0.36):
                    lancet(k, stone, trim, dark, G, q, a, b - 1.2, w * 0.21, w * 0.72, 1.2, 1)
                for q in (-w * 0.86, w * 0.86):
                    k.poly(stone, G(q - w * 0.14, a), G(q + w * 0.14, a), G(q + w * 0.14, b - 1.2), G(q - w * 0.14, b - 1.2))
                k.poly(stone, G(-w, b - 1.2), G(w, b - 1.2), G(w, b), G(-w, b))
                gable(k, trim, G, 0, b - 3.4, w * 0.62, 8.4, 0.9, 0.3)
            k.cornice(trim, G, -w, w, [(0, b - 0.8), (0.5, b - 0.4), (0.5, b + 0.2), (0, b + 0.4)])
            for e in (-1, 1):
                # (Two buttresses to a corner, a pinnacle where each steps back.)
                out = [2.6, 2.0, 1.4][j]
                upright(k, stone, G, e * w * 0.86, a, b + 1.5, 1.5, 0, out)
                for y in (mix(a, b, 0.5), b + 1.2):
                    spike(k, trim, G, e * w * 0.86, y, out * 0.72, 1.1, [9, 8.5, 8][j])
    r = 4.9
    k.turned(stone, [(r, 60.6), (r * 0.94, 76)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, r * 0.96 * math.cos(math.pi / 8), 0, cx, cz)
        light(k, dark, G, 0, 62.5, 73.5, 0.95, 0.24, dark, trim, 0.26)
        gable(k, trim, G, 0, 73, 1.75, 6.5, 0.4, 0.3)
        H = around(TAU * (i + 0.5) / 8, r * 1.06, 0, cx, cz)
        upright(k, stone, H, 0, 60, 77, 0.8, 0, 0.7)
        spike(k, trim, H, 0, 76.4, 0.3, 0.8, 9.5)
        spike(k, trim, around(TAU * (i + 0.5) / 8, r * 1.45, 0, cx, cz), 0, 61, 0, 1.0, 14)
    k.turned(trim, [(r * 0.94, 75.6), (r * 1.08, 76.1), (r * 1.08, 76.8), (r * 0.8, 77)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    spire(k, stone, trim, cx, cz, r * 0.82, 76.8, 132, 8, True, 17)
    for y, q in ((92, 3.5), (108, 2.5), (121, 1.7)):
        k.turned(trim, [(q * 0.75, y - 0.4), (q, y), (q, y + 0.5), (q * 0.7, y + 0.8)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            spike(k, trim, around(TAU * (i + 0.5) / 8, q * 0.94, 0, cx, cz), 0, y + 0.4, 0, 0.4, 3.6)
    k.turned(trim, [(0.3, 131), (0.9, 132.2), (0.4, 133.4), (0.2, 134)], 8, (cx, 0, cz))
    k.pipe(gold, [(cx, 133.6, cz), (cx, 137.6, cz)], 0.14, 5)
    k.box(gold, (0.2, 0.22, 2.0), (cx, 136, cz))
    # The north tower, never finished: a stump with a little green dome.
    cx, cz = 25.2, 4.6
    for j, (a, b, w) in enumerate(((0, 25, 6.7), (25, 44, 5.9), (44, 57, 5.3))):
        for ax, az in SIDES:
            G = facing(cx + ax * w, cz + az * w, ax, az)
            if j == 0:
                k.arch(stone, G, -w, w, a, b, 0, w * 0.36, 7.5, thick=1.4, n=8, hood=(0.6, 0.4), back=dark, rise=1.6)
            else:
                for q in (-w / 2, w / 2):
                    lancet(k, stone, trim, dark, G, q, a, b, w * 0.24, w, 1.2, 1)
            k.cornice(trim, G, -w, w, [(0, b - 0.8), (0.5, b - 0.4), (0.5, b + 0.2), (0, b + 0.4)])
            for e in (-1, 1):
                upright(k, stone, G, e * w * 0.86, a, b + 1, 1.5, 0, [2.6, 1.9, 1.3][j])
                spike(k, trim, G, e * w * 0.86, b + 0.8, [1.9, 1.4, 0.9][j], 1.1, 7)
    k.poly(old, *[(cx + a * 5.3, 57, cz + b * 5.3) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(stone, [(3.4, 57), (3.4, 60.4), (3.7, 60.8)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.turned(copper, [(3.7, 60.8), (3.5, 62.6), (2.6, 64.4), (1.3, 65.4), (1.1, 66.6), (1.3, 67), (0.8, 68), (0.1, 69)], 16, (cx, 0, cz))
    k.pipe(gold, [(cx, 68.6, cz), (cx, 71, cz)], 0.1, 4)
    return k.node("stephansdom", 7.0, 0.48, 10)


# ------------------------------------------------------------------------ Vienna: the Karlskirche
def karlskirche():
    # Its front looks along -z, over the pool.
    k = Kit()
    stone, trim, dark = mat("kk_stone", 0xDDD8CA, 0.9), mat("kk_trim", 0xEFEBDF, 0.86), mat("kk_dark", 0x33383C, 0.3, 0.2)
    copper, relief, gold = mat("kk_copper", 0x7FAE9B, 0.6, 0.15), mat("kk_relief", 0xE6E0D0, 0.88), mat("kk_gold", 0xD8B24A, 0.35, 0.5)
    F = facing(0, -24, 0, -1)
    k.poly(stone, F(-30, 0), F(30, 0), F(30, 16), F(-30, 16))
    k.box(stone, (24, 21, 14), (0, 0, -17))
    k.box(trim, (25.4, 1.0, 15.4), (0, 21, -17))
    # The porch: steps, six columns and a pediment.
    P = facing(0, -31.6, 0, -1)
    for i in range(8):
        k.box(trim, (23 - i * 0.25, 0.3, 3.4 - i * 0.38), (0, i * 0.3, 1.4 - i * 0.19), P)
    for i in range(6):
        giant(k, trim, P, -9.0 + i * 3.6, -0.8, 2.4, 14.6, 0.72, 14)
    for s in (-9, 9):
        for d in (-3.6, -6.6):
            giant(k, trim, P, s, d, 2.4, 14.6, 0.66, 10)
    k.box(trim, (20.4, 2.0, 8.6), (0, 14.6, -3.6), P)
    k.cornice(trim, P, -10.6, 10.6, [(0.7, 16.2), (1.5, 16.7), (1.5, 17.1), (0.7, 17.2)])
    temple_front(k, stone, trim, facing(0, -32.3, 0, -1), 10.4, 17.0, 4.2, 8, 0.7)
    for e in (-1, 1):
        k.poly(copper, (e * 11, 17.1, -33), (0, 22, -33), (0, 22, -24), (e * 11, 17.1, -24))
    for s, tall in ((0, 3.4), (-10.6, 2.6), (10.6, 2.6)):
        person(k, trim, P(s, 21.6 if s == 0 else 17.4, 0.4), tall, 8)
    k.poly(dark, F(-2, 2.4, 0.1), F(2, 2.4, 0.1), F(2, 9.4, 0.1), F(-2, 9.4, 0.1))
    k.box(stone, (22, 2.4, 9), (0, 0, -28))
    # The two great columns, a saint's life wound up each, an eagle at each corner on top.
    for e in (-1, 1):
        x, z = e * 17.6, -25.2
        k.box(stone, (7.2, 7.0, 7.2), (x, 0, z))
        k.box(trim, (8.0, 0.8, 8.0), (x, 7, z))
        k.turned(trim, [(3.2, 7.6), (3.2, 8.4), (2.8, 9), (2.6, 9.6)], 22, (x, 0, z))
        n, rows, turns, out = 30, 88, 8, []
        for i in range(rows + 1):
            t = i / rows
            row = []
            for j in range(n):
                a = TAU * j / n
                u = (t * turns - e * j / n) % 1.0
                edge = 0.16 if u < 0.1 or u > 0.93 else 0.14 * abs(math.sin(a * 11 + math.floor(t * turns - e * j / n) * 2.1) * math.sin(math.pi * (u - 0.1) / 0.83)) ** 0.7
                r = mix(2.35, 2.05, t) + edge
                row.append((x + math.cos(a) * r, mix(9.4, 35, t), z + math.sin(a) * r))
            out.append(row)
        k.grid(relief, out, True, 45)
        k.turned(trim, [(2.1, 34.8), (2.5, 35.8), (2.9, 36.8)], 22, (x, 0, z))
        k.box(trim, (6.4, 0.9, 6.4), (x, 36.8, z))
        for ax, az in SIDES:
            rail(k, gold, facing(x + ax * 2.9, z + az * 2.9, ax, az), -2.9, 2.9, 37.7, 1.1, 0, 0.7)
        for a in (-1, 1):
            for b in (-1, 1):
                k.ball(gold, 0.55, (x + a * 2.8, 39.4, z + b * 2.8), (1, 1.4, 1), 7, 5)
        k.turned(stone, [(1.7, 37.7), (1.7, 42), (2.1, 42.4)], 12, (x, 0, z))
        for i in range(4):
            light(k, dark, around(TAU * i / 4, 1.7, 0, x, z), 0, 38.8, 41.2, 0.55, 0.1, dark, trim, 0.16)
        k.turned(copper, [(2.1, 42.4), (1.9, 44), (1.1, 45.4), (0.4, 46.4), (0.3, 47.6), (0.05, 48.4)], 14, (x, 0, z))
        k.box(gold, (0.14, 2.0, 0.14), (x, 48, z))
        k.box(gold, (1.0, 0.14, 0.14), (x, 49.2, z))
        # The gate towers at the two ends: an arch to walk through, a curved roof with a lantern.
        x, z = e * 27, -19.8
        for ax, az in SIDES:
            G = facing(x + ax * 5.8, z + az * 4.4, ax, az)
            w = 4.4 if ax else 5.8
            if az:
                k.arch(stone, G, -w, w, 0, 17.5, 0, 2.3, 7.4, thick=4.4, n=10, hood=(0.5, 0.3))
            else:
                k.arch(stone, G, -w, w, 0, 17.5, 0, 1.5, 6.4, thick=1.0, n=8, hood=(0.5, 0.3), back=dark)
            for q in (-w + 0.7, w - 0.7):
                flat(k, trim, G, q, 0.6, 15.6, 1.0, 0.4)
            k.cornice(trim, G, -w - 0.4, w + 0.4, [(0, 15.4), (0.4, 15.9), (0.9, 16.8), (0.9, 17.4), (0, 17.6)])
            light(k, dark, G, 0, 11.4, 14, 0.9, 0.16, dark, trim, 0.24)
        for a, b, q, m in ((17.5, 21, 0.98, stone), (21, 24, 0.86, copper), (24, 27.5, 0.62, copper)):
            k.box(m, (11.6 * q, b - a, 8.8 * q), (x, a, z), None, 0.86 if m is stone else 0.72)
        k.box(trim, (3.4, 3.2, 3.2), (x, 27.4, z))
        k.turned(copper, [(2.6, 30.6), (2.2, 31.8), (0.8, 33), (0.5, 34), (0.05, 35.2)], 10, (x, 0, z))
    # The body, and the oval dome.
    for x, z, a, b, h in ((0, 0, 27, 16, 19), (0, 0, 15, 40, 19), (0, 23, 32, 17, 19)):
        k.box(stone, (a if a < 40 else a, h, b), (x, 0, z))
        k.box(trim, (a + 1.2, 0.9, b + 1.2), (x, h, z))
    k.box(stone, (39, 19, 14), (0, 0, 0))
    k.box(trim, (40, 0.9, 15), (0, 19, 0))
    for e in (-1, 1):
        G = facing(e * 19.5, 0, e, 0)
        window(k, trim, dark, G, 0, 5, 1.4, 6, 1)
        gable(k, trim, G, 0, 19.9, 6.6, 3.2)
        G = facing(e * 16, 23, e, 0)
        for q in (-5, 0, 5):
            window(k, trim, dark, G, q, 3, 0.9, 4, 0)
            window(k, trim, dark, G, q, 11, 0.9, 4, 1)
    a, b, y0, y1 = 13.2, 16.6, 19.5, 35.5
    k.turned(stone, [(1, y0), (1, y1)], 48, (0, 0, 1), (a, b), angle=50)
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        x, z = math.cos(t) * a, 1 + math.sin(t) * b
        nx, nz = math.cos(t) / a, math.sin(t) / b
        q = math.hypot(nx, nz)
        G = facing(x, z, nx / q, nz / q)
        if i % 2 == 0:
            window(k, trim, dark, G, 0, 24, 1.35, 6.2, 2, 0.05)
            light(k, dark, G, 0, 33.2, 34.6, 0.9, 0.2, dark, trim, 0.2)
        else:
            for s in (-0.9, 0.9):
                giant(k, trim, G, s, 0.7, 21.4, 32.6, 0.5, 8)
            k.box(trim, (3.6, 1.4, 1.9), (0, 32.6, 0.6), G)
    for y, o in ((20.4, 1.05), (33.4, 1.09), (35.4, 1.04)):
        k.turned(trim, [(1, y - 0.3), (o, y), (o, y + 0.6), (1, y + 0.8)], 48, (0, 0, 1), (a, b), angle=30)
    curve = [(math.cos(t) ** 0.86, 36 + 17.5 * math.sin(t)) for t in [math.pi / 2 * 0.88 * i / 9 for i in range(10)]]
    k.turned(copper, curve, 48, (0, 0, 1), (a, b))
    for i in range(16):
        t = TAU * i / 16
        k.pipe(trim, [(math.cos(t) * a * q, y + 0.1, 1 + math.sin(t) * b * q) for q, y in curve[::2]], 0.3, 4)
        if i % 2:
            continue
        t += TAU / 32
        q, y = curve[2]
        G = facing(math.cos(t) * a * q, 1 + math.sin(t) * b * q, math.cos(t), math.sin(t))
        k.turned(dark, [(0.02, 0.5), (0.9, 0.5)], 10, G(0, y, 0.2))
        k.box(trim, (1.9, 2.4, 1.0), (0, y - 0.6, 0.1), G)
        k.poly(dark, *disc(G, 0.65, 0.64, 0, y + 0.6, 10))
    k.turned(trim, [(3.3, 52), (3.3, 53.2), (2.5, 53.4), (2.5, 59), (3.0, 59.6), (3.0, 60.2)], 12, (0, 0, 1))
    for i in range(8):
        light(k, dark, around(TAU * i / 8, 2.46, 0, 0, 1), 0, 54.2, 58.2, 0.6, 0.12, dark, trim, 0.14)
    k.turned(copper, [(3.0, 60.2), (2.6, 62.4), (1.2, 64.2), (0.7, 65.4), (0.5, 67)], 14, (0, 0, 1))
    k.ball(gold, 0.8, (0, 67.6, 1), segs=10, rings=8)
    k.box(gold, (0.22, 3.4, 0.22), (0, 68.2, 1))
    k.box(gold, (1.7, 0.22, 0.22), (0, 70.2, 1))
    return k.node("karlskirche", 6.0, 0.55, 12)


# ------------------------------------------------------------------------ Amsterdam: the Westerkerk and its tower
def westerkerk():
    # +z is south: the tower stands at the church's... -z end here is the map's; its middle is the church's.
    k = Kit()
    brick, stone, slate = mat("wk_brick", 0x8A5A45, 0.94), mat("wk_stone", 0xD6CCB4, 0.88), mat("wk_slate", 0x4B5359, 0.75)
    pane, white, blue, gold, red = mat("wk_pane", 0x3B4A52, 0.25, 0.3), mat("wk_white", 0xEDEAE0, 0.7), mat("wk_blue", 0x3D5FA8, 0.45), mat("wk_gold", 0xE2B53E, 0.32, 0.45), mat("wk_red", 0xB03A34, 0.5)

    def tall(F, s, y0, y1, half):
        light(k, pane, F, s, y0, y1 - half, half, 0.16, pane, white, 0.18)
        k.poly(pane, *[F(s + half * math.cos(math.pi * i / 8), y1 - half + half * math.sin(math.pi * i / 8), 0.06) for i in range(9)])
        k.pipe(stone, [F(s + (half + 0.2) * math.cos(math.pi * i / 8), y1 - half + (half + 0.2) * math.sin(math.pi * i / 8), 0.1) for i in range(9)], 0.2, 4)
        for i in (-1, 0, 1):
            k.box(white, (0.1, y1 - y0 - half, 0.12), (s + i * half * 0.5, y0, 0.1), F)
        for i in range(1, 6):
            k.box(white, (2 * half, 0.09, 0.12), (s, mix(y0, y1 - half, i / 6), 0.1), F)

    # The church: a tall nave between lower aisles, two pairs of arms with gables.
    x0 = -5.0
    for e in (-1, 1):
        F = facing(x0 + e * 15.2, 4, e, 0)
        k.poly(brick, F(-24, 0), F(24, 0), F(24, 15), F(-24, 15))
        k.cornice(stone, F, -24, 24, [(0, 14.2), (0.5, 14.7), (0.5, 15.1), (0, 15.3)])
        G = facing(x0 + e * 7.2, 4, e, 0)
        k.poly(brick, G(-24, 15), G(24, 15), G(24, 25), G(-24, 25))
        k.cornice(stone, G, -24, 24, [(0, 24.2), (0.5, 24.7), (0.5, 25.1), (0, 25.3)])
        k.poly(slate, F(-24, 15.2, 0.3), F(24, 15.2, 0.3), G(24, 18.6, 0), G(-24, 18.6, 0))
        for s in (-19, 0, 19):
            tall(F, s if e > 0 else -s, 3, 12.6, 1.7)
            tall(G, s, 19.4, 23.6, 1.3)
        for z in (-3.5, 13.5):
            H = facing(x0 + e * 16.4, z, e, 0)
            k.poly(brick, H(-5, 0), H(5, 0), H(5, 25), H(3.2, 25.6), H(2.4, 29.6), H(0, 32.4), H(-2.4, 29.6), H(-3.2, 25.6), H(-5, 25))
            tall(H, 0, 4, 20, 2.5)
            for q in (-4.5, 4.5):
                k.box(stone, (0.7, 25, 0.24), (q, 0, 0.1), H)
                k.box(stone, (0.9, 1.6, 0.9), (q, 25, 0), H)
            for a, b in (((-3.2, 25.4), (-2.4, 29.6)), ((-2.4, 29.6), (0, 32.6)), ((0, 32.6), (2.4, 29.6)), ((2.4, 29.6), (3.2, 25.4))):
                k.pipe(stone, [H(a[0], a[1], 0.1), H(b[0], b[1], 0.1)], 0.28, 4)
            k.box(stone, (10.4, 0.6, 0.5), (0, 24.8, 0.15), H)
            for q in (-5, 5):
                k.poly(brick, H(q, 0), H(q, 0, -9.4), H(q, 25, -9.4), H(q, 25))
            for a in (-1, 1):
                k.poly(slate, H(a * 5.2, 25, -0.2), H(0, 32, -0.2), H(0, 32, -16.4), H(a * 5.2, 25, -16.4))
    slated(k, slate, x0 - 7.5, x0 + 7.5, -20, 28, 25.2, 34, 0, "z")
    for z, e in ((-20, -1), (28, 1)):
        F = facing(x0, z, 0, e)
        k.poly(brick, F(-15.2, 0), F(15.2, 0), F(15.2, 15), F(7.2, 18.6), F(7.2, 25), F(0, 34), F(-7.2, 25), F(-7.2, 18.6), F(-15.2, 15))
        for s in (-11, 0, 11):
            tall(F, s, 4, 12.6 if s else 21, 1.6 if s else 2.6)
        for a in (-1, 1):
            k.pipe(stone, [F(a * 7.4, 25, 0.1), F(0, 34.3, 0.1)], 0.3, 4)
    k.turned(white, [(1.2, 33), (1.2, 37), (1.5, 37.3)], 8, (x0, 0, 4))
    k.turned(slate, [(1.5, 37.3), (1.0, 38.6), (0.1, 41.5)], 8, (x0, 0, 4))
    # The tower, the city's tallest church tower: brick, then stone, then lead and wood, the emperor's crown on top.
    c = (0, 0, -26.0)
    cx, cz = 3.9 - 3.0, -26.0
    w = 5.4
    for ax, az in SIDES:
        F = facing(cx + ax * w, cz + az * w, ax, az)
        k.poly(brick, F(-w, 0), F(w, 0), F(w, 40), F(-w, 40))
        for e in (-1, 1):
            k.box(brick, (1.5, 38.8, 0.34), (e * (w - 0.75), 0, 0.15), F)
            for i in range(10):
                k.box(stone, (1.54, 0.32, 0.4), (e * (w - 0.75), 3.6 + i * 3.7, 0.15), F)
        for y in (12.5, 25.6):
            k.cornice(stone, F, -w - 0.2, w + 0.2, [(0, y), (0.5, y + 0.3), (0.5, y + 0.7), (0, y + 0.9)])
        tall(F, 0, 3, 10.6, 1.6)
        tall(F, 0, 15, 23.6, 1.6)
        # (The bells' floor, and the clock over it.)
        for s in (-1.7, 1.7):
            k.poly(pane, F(s - 1.1, 28, 0.05), F(s + 1.1, 28, 0.05), F(s + 1.1, 34, 0.05), F(s, 35.2, 0.05), F(s - 1.1, 34, 0.05))
            for i in range(5):
                k.box(white, (2.2, 0.2, 0.3), (s, 28.6 + i * 1.15, 0.12), F)
        k.box(stone, (1.0, 7.6, 0.3), (0, 27.6, 0.12), F)
        k.cornice(stone, F, -w - 0.3, w + 0.3, [(0, 38.8), (0.6, 39.2), (0.9, 40), (0.9, 40.5), (0, 40.7)])
        rail(k, stone, F, -w, w, 40.6, 1.2, 0.3, 0.8)
        w2 = 4.35
        G = facing(cx + ax * w2, cz + az * w2, ax, az)
        k.arch(stone, G, -w2, w2, 40.4, 52, 0, 1.5, 46.4, 42.4, 0.9, 10, (0.4, 0.2), pane)
        for e in (-1, 1):
            for q in (0.78, 0.52):
                flat(k, white, G, e * w2 * q, 41, 50.8, 0.7, 0.4)
        k.poly(blue, *disc(G, 1.55, 0.7, 0, 50.2, 24))
        k.grid(gold, [disc(G, q, d, 0, 50.2, 24) for q, d in ((1.75, 0), (1.75, 0.8), (1.5, 0.8), (1.5, 0.7))], True, 30)
        for i in range(12):
            a = TAU * i / 12
            k.box(gold, (0.12, 0.34, 0.06), (math.cos(a) * 1.25, 50.05 + math.sin(a) * 1.25, 0.72), G)
        k.pipe(gold, [G(0, 50.2, 0.78), G(0.5, 51.1, 0.78)], 0.06, 3)
        k.pipe(gold, [G(0, 50.2, 0.78), G(-0.7, 50.5, 0.78)], 0.07, 3)
        k.cornice(stone, G, -w2 - 0.2, w2 + 0.2, [(0, 51.6), (0.5, 51.9), (0.8, 52.4), (0.8, 52.8), (0, 53)])
        for e in (-1, 1):
            person(k, stone, G(e * w2 * 0.92, 52.8, -0.4), 2.4)
        # (The wooden stages: columns at the corners, open between them.)
        w3 = 3.2
        H = facing(cx + ax * w3, cz + az * w3, ax, az)
        k.arch(white, H, -w3, w3, 52.8, 63.4, 0, 1.6, 59, 54, 0.8, 10, (0.3, 0.15), pane)
        for e in (-1, 1):
            k.column(white, H, e * w3 * 0.86, 0.7, 53, 62.2, 0.36, 8)
        k.cornice(white, H, -w3 - 0.4, w3 + 0.4, [(0, 62.2), (0.9, 62.6), (1.1, 63.4), (1.1, 63.8), (0, 64)])
        w4 = 2.25
        J = facing(cx + ax * w4, cz + az * w4, ax, az)
        k.arch(white, J, -w4, w4, 63.8, 71.4, 0, 1.1, 68, 65, 0.6, 8, (0.24, 0.12), pane)
        for e in (-1, 1):
            k.column(white, J, e * w4 * 0.86, 0.5, 64, 70.6, 0.26, 7)
        k.cornice(white, J, -w4 - 0.3, w4 + 0.3, [(0, 70.6), (0.6, 71), (0.8, 71.6), (0.8, 72), (0, 72.1)])
    k.poly(slate, *[(cx + a * 5.4, 40.5, cz + b * 5.4) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    k.turned(blue, [(2.5, 72), (2.7, 73.6), (2.5, 75.4), (1.7, 77), (1.2, 77.8)], 16, (cx, 0, cz))
    k.turned(gold, [(2.55, 71.9), (2.85, 72.3), (2.7, 73), (2.4, 73.1)], 16, (cx, 0, cz), angle=20)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(gold, [(cx + math.cos(a) * q, y, cz + math.sin(a) * q) for q, y in ((2.7, 72.8), (2.85, 74), (2.5, 76), (1.0, 78.6))], 0.16, 4)
        k.ball(red if i % 2 else gold, 0.26, (cx + math.cos(a) * 2.9, 73.0, cz + math.sin(a) * 2.9), segs=6, rings=4)
        k.turned(gold, [(0.24, 72.8), (0.4, 73.4), (0.05, 74.4)], 5, (cx + math.cos(a + TAU / 16) * 2.7, 0, cz + math.sin(a + TAU / 16) * 2.7))
    k.ball(gold, 0.9, (cx, 79.2, cz), segs=12, rings=8)
    k.pipe(gold, [(cx, 79.8, cz), (cx, 84.6, cz)], 0.1, 5)
    k.box(gold, (0.12, 0.12, 1.3), (cx, 82, cz))
    k.add(gold, [(cx - 1.2, 83.8, cz), (cx + 1.0, 83.6, cz), (cx + 1.0, 84.4, cz)], [(0, 1, 2)], 60)
    return k.node("westerkerk", 5.0, 0.52, 12)


# ------------------------------------------------------------------------ Amsterdam: the Rijksmuseum
def rijksmuseum():
    # -x is its front to the canal, with the way through under it; +x looks on the square... (the map's own axes.)
    k = Kit()
    brick, stone, slate = mat("rm_brick", 0x9A4F3C, 0.93), mat("rm_stone", 0xDBCFB4, 0.88), mat("rm_slate", 0x4C5560, 0.7)
    pane, dark, gold = mat("rm_pane", 0x36444E, 0.22, 0.35), mat("rm_dark", 0x221E1C, 1.0), mat("rm_gold", 0xD8AE42, 0.35, 0.5)
    glassy = mat("rm_glass", 0x9FB4BC, 0.12, 0.3)

    def side(F, half, top, n, rows, s0=0.0, bands=True):
        """A length of its wall: brick with bands of pale stone, tall windows in pairs under round arches."""
        k.poly(brick, F(s0 - half, 0), F(s0 + half, 0), F(s0 + half, top), F(s0 - half, top))
        bay = 2 * half / n
        for i in range(n):
            s = s0 - half + (i + 0.5) * bay
            for y0, y1 in rows:
                for q in (-bay * 0.19, bay * 0.19):
                    light(k, pane, F, s + q, y0, y1, bay * 0.12, 0.2, pane, stone, bay * 0.045)
                k.pipe(stone, [F(s + math.cos(math.pi * j / 8) * bay * 0.4, y1 + 0.4 + math.sin(math.pi * j / 8) * bay * 0.22, 0.12) for j in range(9)], 0.17, 4)
            k.box(brick, (0.9, top, 0.5), (s - bay / 2, 0, 0.2), F)
        k.box(brick, (0.9, top, 0.5), (s0 + half, 0, 0.2), F)
        if bands:
            for y in [1.2] + [b + 2.4 for _, b in rows]:
                if y < top:
                    ledge(k, stone, F, s0 - half, s0 + half, y, 0.34, 0, 0.3)
            for i in range(int(top / 1.9)):
                ledge(k, stone, F, s0 - half, s0 + half, 2.2 + i * 1.9, 0.16, 0, 0.05)
        k.cornice(stone, F, s0 - half, s0 + half, [(0, top - 0.9), (0.6, top - 0.4), (0.6, top + 0.2), (0, top + 0.4)])

    def peak(x, z, wx, wz, y0, body, top, flats=0.0):
        """A tower's steep slate roof, a line of gilded iron along it."""
        k.box(brick, (2 * wx, body - y0, 2 * wz), (x, y0, z))
        for ax, az in SIDES:
            G = facing(x + ax * wx, z + az * wz, ax, az)
            w = wz if ax else wx
            for q in (-w * 0.45, w * 0.45):
                light(k, pane, G, q, body - 6.5, body - 2, w * 0.17, 0.2, pane, stone, 0.24)
            k.cornice(stone, G, -w - 0.2, w + 0.2, [(0, body - 0.8), (0.6, body - 0.2), (0.6, body + 0.3), (0, body + 0.4)])
            for e in (-1, 1):
                k.box(stone, (0.8, body - y0, 0.3), (e * (w - 0.4), y0, 0.1), G)
        k.box(slate, (2.1 * wx, top - body, 2.1 * wz), (x, body + 0.2, z), None, flats)
        for ax, az in SIDES:
            G = facing(x + ax * wx * 0.8, z + az * wz * 0.8, ax, az)
            k.box(stone, (1.5, 2.6, 1.2), (0, body + 1.6, 0), G)
            k.poly(pane, *[G(a, b, 0.62) for a, b in ((-0.45, body + 1.9), (0.45, body + 1.9), (0.45, body + 3.6), (-0.45, body + 3.6))])
            gable(k, slate, G, 0, body + 4.2, 0.95, 1.4, 0.62)
        a = max(wx, wz) * flats
        for e in (-1, 1):
            k.pipe(gold, [(x + e * wx * flats, top, z + e * wz * flats), (x + e * wx * flats, top + 3.4, z + e * wz * flats)], 0.12, 4)
            k.ball(gold, 0.34, (x + e * wx * flats, top + 1.4, z + e * wz * flats), segs=6, rings=4)
        if a > 0.6:
            for ax, az in SIDES:
                rail(k, gold, facing(x + ax * wx * flats, z + az * wz * flats, ax, az), -(wz if ax else wx) * flats, (wz if ax else wx) * flats, top + 0.1, 1.0, 0, 0.6)

    # The long front (+x) and its wings.
    rows = ((3.0, 8.4), (12.6, 19.4))
    for e in (-1, 1):
        side(facing(52, e * 35.5, 1, 0), 14.5, 23, 5, rows)
        side(facing(4.5 + 14.5, e * 62, 0, e), 15.5, 23, 5, rows)
        side(facing(-9, e * 62, 0, e), 13, 20, 4, ((3, 8), (11, 16)))
        side(facing(-6, e * 36, -1, 0), 14, 21, 5, ((3, 8), (12, 17.5)))
        side(facing(-29, e * 56, -1, 0), 6, 20, 2, ((3, 8), (11, 16)))
        slated(k, slate, 4, 52, e * 50 - 0.0 if e > 0 else -62, 62 if e > 0 else -50, 23.2, 30, 3, "x")
        slated(k, slate, 40, 52.5, 21 if e > 0 else -50, 50 if e > 0 else -21, 23.2, 31, 0, "z")
        slated(k, slate, -29, 4, 50 if e > 0 else -62, 62 if e > 0 else -50, 20.2, 27, 3, "x")
        slated(k, slate, -6, 5, 21 if e > 0 else -50, 50 if e > 0 else -21, 21.2, 29, 0, "z")
        # (The two courts, under glass.)
        z0, z1 = (21, 50) if e > 0 else (-50, -21)
        k.poly(glassy, (5, 24, z0), (40, 24, z0), (40, 27, (z0 + z1) / 2), (5, 27, (z0 + z1) / 2))
        k.poly(glassy, (5, 24, z1), (40, 24, z1), (40, 27, (z0 + z1) / 2), (5, 27, (z0 + z1) / 2))
        for i in range(9):
            x = 5 + 35 * i / 8
            for z in (z0, z1):
                k.pipe(stone, [(x, 24.1, z), (x, 27.1, (z0 + z1) / 2)], 0.12, 3, caps=False)
        peak(44.5, e * 58.5, 9.6, 8.6, 0, 26, 38, 0.32)
        for F, w in ((facing(54.1, e * 58.5, 1, 0), 8.6), (facing(44.5, e * 67.1, 0, e), 9.6)):
            side(F, w, 25.4, 3, rows)
        # The two towers beside the middle.
        peak(52, e * 15.5, 7.0, 5.6, 0, 37, 53, 0.28)
        side(facing(59, e * 15.5, 1, 0), 5.6, 30, 2, ((13, 19.4), (22.4, 27)))
        k.arch(brick, facing(59.3, e * 15.5, 1, 0), -5.6, 5.6, 0, 11, 0, 2.4, 5, thick=2.0, n=10, hood=(0.5, 0.25), back=dark)
        peak(-9, e * 65, 4, 3.6, 0, 27, 43, 0.12)
        peak(-8, e * 17.5, 3.8, 3.6, 0, 29, 43, 0.12)
    # The middle: four ways through under it, great windows and a gable over them.
    F = facing(58, 0, 1, 0)
    for i, s in enumerate((-7.4, -2.5, 2.5, 7.4)):
        k.arch(brick, F, s - 2.5, s + 2.5, 0, 9.4, s, 1.8 if i in (1, 2) else 1.6, 4.6, thick=12, n=10, hood=(0.4, 0.25), inside=stone)
    k.poly(brick, F(-10, 9.4), F(10, 9.4), F(10, 27), F(6.5, 27), F(0, 34), F(-6.5, 27), F(-10, 27))
    for s in (-6, 0, 6):
        light(k, pane, F, s, 12, 21, 1.9, 0.24, pane, stone, 0.4)
        k.poly(pane, *[F(s + 1.9 * math.cos(math.pi * j / 8), 21.4 + 1.9 * math.sin(math.pi * j / 8), 0.12) for j in range(9)])
        k.pipe(stone, [F(s + 2.3 * math.cos(math.pi * j / 8), 21.2 + 2.3 * math.sin(math.pi * j / 8), 0.15) for j in range(9)], 0.26, 4)
        for q in (-0.63, 0.63):
            k.box(stone, (0.16, 9.6, 0.2), (s + q, 12, 0.14), F)
    k.relief(stone, F, -9, 9, 9.8, 11.4, 40, 5, lambda u, v: 0.12 + 0.3 * abs(math.sin(u * 2.3 + math.sin(v * 2)))) 
    for e in (-1, 1):
        k.pipe(stone, [F(e * 7, 26.6, 0.2), F(0, 34.4, 0.2)], 0.45, 4)
    k.relief(gold, F, -3.4, 3.4, 26.4, 29.4, 18, 8, lambda u, v: 0.1 + 0.3 * abs(math.sin(u * 2.1) * math.cos(v)))
    statue(k, stone, F(0, 34.6, 0), 4.2, 0, True)
    slated(k, slate, 5, 57.6, -10, 10, 27, 33.8, 0, "x")
    G = facing(-11, 0, -1, 0)
    side(G, 14, 24, 5, ((12, 19),))
    for s in (-7.4, -2.5, 2.5, 7.4):
        k.arch(brick, facing(-11.4, 0, -1, 0), s - 2.5, s + 2.5, 0, 9.4, s, 1.7, 4.6, thick=8, n=10, hood=(0.4, 0.25), inside=stone, back=dark)
    slated(k, slate, -11, 5, -14, 14, 24.2, 32, 0, "z")
    k.box(brick, (12, 24, 28), (-4.5, 0, 0))
    return k.node("rijksmuseum", 7.0, 0.5, 10)


# ------------------------------------------------------------------------ Prague: the church before Tyn, the clock, the bridge's tower
def crown_spire(k, slate, trim, gold, x, z, w, y0, y1):
    """A Prague roof: a steep slate spire with four turrets at its foot and four more halfway up."""
    k.box(slate, (2 * w, (y1 - y0) * 0.55, 2 * w), (x, y0, z), None, 0.42)
    m = mix(y0, y1, 0.55)
    k.turned(slate, [(w * 0.58, m - 0.4), (w * 0.3, mix(m, y1, 0.5)), (0.12, y1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.55, (x, y1 + 0.3, z), segs=8, rings=6)
    k.pipe(gold, [(x, y1, z), (x, y1 + 3.6, z)], 0.09, 4)
    k.ball(gold, 0.28, (x, y1 + 2.2, z), segs=6, rings=4)
    for j, (r, y, tall, q) in enumerate(((w * 0.27, y0 + 0.4, (y1 - y0) * 0.46, 0.98), (w * 0.17, y0 + (y1 - y0) * 0.4, (y1 - y0) * 0.3, 0.62))):
        for a in range(4):
            t = TAU * (a + (0.5 if j == 0 else 0)) / 4
            u = w * q * (1.36 if j == 0 else 1)
            px, pz = x + math.cos(t) * u, z + math.sin(t) * u
            k.turned(slate, [(r * 0.4, y - r * 2.2), (r, y), (r, y + tall * 0.3)], 8, (px, 0, pz), angle=20)
            for i in range(4):
                light(k, trim, around(TAU * i / 4 + t, r * 0.93, 0, px, pz), 0, y + tall * 0.08, y + tall * 0.22, r * 0.2, 0.06, trim)
            k.turned(slate, [(r * 1.25, y + tall * 0.3), (r * 0.6, y + tall * 0.6), (0.05, y + tall)], 8, (px, 0, pz), angle=20)
            k.ball(gold, r * 0.24, (px, y + tall, pz), segs=6, rings=4)
            k.pipe(gold, [(px, y + tall, pz), (px, y + tall + r * 1.5, pz)], 0.05, 3)


def tyn_church():
    # -x looks west, over the houses at the edge of the Old Town Square.
    k = Kit()
    stone, trim, dark = mat("ty_stone", 0x8E8473, 0.95), mat("ty_trim", 0xA79C88, 0.92), mat("ty_dark", 0x211F1E, 0.5)
    slate, gold, tile = mat("ty_slate", 0x33373C, 0.7), mat("ty_gold", 0xE2B63E, 0.3, 0.5), mat("ty_tile", 0x9A5136, 0.92)
    wdark = mat("ty_louvre", 0x4A4038, 0.95)
    for z in (-12.4, 9.6):
        x, w = -23.4, 4.5
        for ax, az in SIDES:
            F = facing(x + ax * w, z + az * w, ax, az)
            k.poly(stone, F(-w, 0), F(w, 0), F(w, 52), F(-w, 52))
            for y in (16, 27, 38, 51):
                k.cornice(trim, F, -w - 0.1, w + 0.1, [(0, y), (0.3, y + 0.2), (0.3, y + 0.6), (0, y + 0.8)])
            for a, b, h in ((18.5, 25, 0.8), (29.5, 36, 0.9), (40.5, 48.8, 1.3)):
                light(k, dark, F, 0, a, b, h, 0.2, dark, trim, 0.32)
                k.poly(dark, F(-h, b, 0.08), F(h, b, 0.08), F(0, b + h * 1.5, 0.08))
                for e in (-1, 1):
                    k.pipe(trim, [F(e * (h + 0.16), b, 0.12), F(0, b + h * 1.75, 0.12)], 0.16, 4)
                k.box(trim, (0.16, b - a + h, 0.14), (0, a, 0.12), F)
            for e in (-1, 1):
                k.box(trim, (0.8, 51, 0.24), (e * (w - 0.4), 0, 0.1), F)
            rail(k, trim, F, -w - 0.3, w + 0.3, 52, 1.3, 0.4, 0.7)
        crown_spire(k, slate, wdark, gold, x, z, w, 53, 80)
    # The gable between them, the golden Virgin in it.
    F = facing(-26, -1.4, -1, 0)
    k.poly(stone, F(-6.5, 0), F(6.5, 0), F(6.5, 34), F(0, 48), F(-6.5, 34))
    k.arch(stone, facing(-26.2, -1.4, -1, 0), -6.4, 6.4, 14, 33.5, 0, 3.4, 25, 17, 1.0, 10, (0.6, 0.3), dark, rise=1.5)
    for i in range(1, 6):
        k.box(trim, (0.2, 12, 0.3), (-3.4 + i * 6.8 / 6, 17, -0.6), facing(-26.2, -1.4, -1, 0))
    for e in (-1, 1):
        k.pipe(trim, [F(e * 6.6, 33.8, 0.3), F(0, 48.4, 0.3)], 0.4, 4)
        for j in range(6):
            t = (j + 0.5) / 6
            spike(k, trim, F, e * 6.6 * (1 - t), mix(34, 48.2, t), 0.3, 0.45, 2.6)
    k.turned(gold, [(0.02, 38.4), (0.02, 38.41)], 8, F(0, 0, 0))
    k.poly(gold, *disc(F, 1.7, 0.34, 0, 40.6, 24))
    statue(k, gold, F(0, 38.6, 0.8), 3.6, math.pi)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(gold, [F(math.cos(a) * 1.6, 40.6 + math.sin(a) * 1.6, 0.4), F(math.cos(a) * 2.5, 40.6 + math.sin(a) * 2.5, 0.4)], [0.12, 0.02], 3)
    # The nave and aisles, all buttresses; the round end.
    for e in (-1, 1):
        z = -1.4 + e * 15.6
        G = facing(1, z, 0, e)
        for i in range(5):
            s = -20 + (i + 0.5) * 8
            lancet(k, stone, trim, dark, G, s, 0, 18, 1.5, 8, 0.9, 2)
            upright(k, stone, G, s + 4, 0, 19, 1.2, 0, 1.6)
            spike(k, trim, G, s + 4, 18.6, 0.8, 1.0, 5)
        H = facing(1, -1.4 + e * 6.6, 0, e)
        for i in range(5):
            lancet(k, stone, trim, dark, H, -20 + (i + 0.5) * 8, 20, 33, 1.3, 8, 0.7, 2)
        k.poly(tile, G(-20, 18, 0.4), G(20, 18, 0.4), H(20, 23.5, 0), H(-20, 23.5, 0))
        k.poly(tile, H(-20, 33, 0.5), H(22, 33, 0.5), (22, 46, -1.4), (-19, 46, -1.4)) if e > 0 else k.poly(tile, H(20, 33, 0.5), H(-22, 33, 0.5), (22, 46, -1.4), (-19, 46, -1.4))
    ring = [(21, -8), (26, -6), (28.4, -1.4), (26, 3.2), (21, 5.2)]
    for p, q in zip(ring, ring[1:]):
        G, half = wall(p, q, (20, -1.4), 0)
        lancet(k, stone, trim, dark, G, 0, 0, 31, 1.1, 2 * half, 0.7, 1)
        upright(k, stone, G, half, 0, 30, 1.0, 0, 1.4)
        k.poly(stone, G(-half, 31), G(half, 31), G(half, 33), G(-half, 33))
        k.poly(tile, G(-half, 33, 0.4), G(half, 33, 0.4), (21, 46, -1.4))
    for e in (-1, 1):
        k.box(stone, (5, 18, 8.6), (21, 0, -1.4 + e * 11.2))
    k.turned(slate, [(0.8, 45), (0.8, 49), (1.1, 49.2), (0.05, 55)], 8, (13, 0, -3))
    return k.node("tyn-church", 6.0, 0.48, 12)


def prague_clock():
    # The Old Town Hall's tower; +z is south, the clock's side.
    k = Kit()
    stone, trim, dark = mat("pc_stone", 0xB9A583, 0.94), mat("pc_trim", 0xD3C19E, 0.9), mat("pc_dark", 0x2A2522, 0.5)
    slate, gold, blue, iron = mat("pc_slate", 0x3B4046, 0.7), mat("pc_gold", 0xE4BA45, 0.3, 0.5), mat("pc_blue", 0x3F6FA8, 0.4), mat("pc_iron", 0x2F2D2C, 0.6)
    red, cream, black, brown = mat("pc_red", 0xB4553A, 0.5), mat("pc_cream", 0xE9DFC4, 0.7), mat("pc_black", 0x1E1C1F, 0.4), mat("pc_brown", 0x7C5A3A, 0.6)
    wx, wz = 5.7, 5.3
    for ax, az in SIDES:
        w = wz if ax else wx
        F = facing(ax * wx, az * wz, ax, az)
        k.poly(stone, F(-w, 0), F(w, 0), F(w, 44), F(-w, 44))
        for i in range(14):
            for e in (-1, 1):
                k.box(trim, (1.3 if i % 2 else 0.9, 1.3, 0.12), (e * (w - (0.65 if i % 2 else 0.45)), 1 + i * 3.0, 0.03), F)
        for y in (14.5, 27.5):
            k.cornice(trim, F, -w, w, [(0, y), (0.35, y + 0.2), (0.35, y + 0.6), (0, y + 0.8)])
        for y, h in ((17, 4.4), (30.5, 4.6)):
            for s in (-1.6, 1.6) if y > 20 else (0,):
                light(k, dark, F, s, y, y + h, 0.75, 0.2, dark, trim, 0.3)
                k.poly(dark, F(s - 0.75, y + h, 0.08), F(s + 0.75, y + h, 0.08), F(s, y + h + 1.1, 0.08))
        # (An ordinary clock high up, on every side.)
        k.poly(blue, *disc(F, 1.5, 0.3, 0, 40, 24))
        k.grid(gold, [disc(F, q, d, 0, 40, 24) for q, d in ((1.75, 0), (1.75, 0.42), (1.45, 0.42), (1.45, 0.3))], True, 30)
        k.pipe(gold, [F(0, 40, 0.36), F(0.4, 41, 0.36)], 0.06, 3)
        k.pipe(gold, [F(0, 40, 0.36), F(-0.6, 40.3, 0.36)], 0.07, 3)
        # The gallery near the top, on brackets, its lamps and its row of small arches.
        k.cornice(trim, F, -w - 0.5, w + 0.5, [(0, 42.6), (0.5, 43.2), (1.0, 43.8), (1.0, 44.4), (0, 44.5)])
        G = facing(ax * (wx + 0.7), az * (wz + 0.7), ax, az)
        rail(k, trim, G, -w - 0.7, w + 0.7, 44.4, 1.4, 0, 0.6)
        w2 = w - 0.9
        H = facing(ax * (wx - 0.9), az * (wz - 0.9), ax, az)
        n = 5
        for i in range(n):
            s = -w2 + (i + 0.5) * 2 * w2 / n
            k.arch(stone, H, s - w2 / n, s + w2 / n, 44, 50.6, s, w2 / n * 0.62, 47.6, 45.4, 0.8, 6, (0.16, 0.1), dark, rise=1.4)
        k.cornice(trim, H, -w2 - 0.2, w2 + 0.2, [(0, 50.2), (0.5, 50.6), (0.5, 51), (0, 51.1)])
    k.box(slate, (2 * wx - 1.0, 11, 2 * wz - 1.0), (0, 51, 0), None, 0.42)
    k.box(slate, (4.7, 1.0, 4.3), (0, 61.9, 0))
    k.box(slate, (4.0, 5.4, 3.6), (0, 62.8, 0), None, 0.05)
    k.ball(gold, 0.55, (0, 68.6, 0), segs=8, rings=6)
    k.pipe(gold, [(0, 68, 0), (0, 71.6, 0)], 0.09, 4)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * (wx - 1.0), b * (wz - 1.0)
            k.turned(slate, [(0.3, 48.6), (1.0, 50.8), (1.0, 53.4), (1.3, 53.5), (0.6, 56.6), (0.05, 60)], 8, (x, 0, z), angle=20)
            k.ball(gold, 0.24, (x, 60, z), segs=6, rings=4)
    # The famous clock: the sun and moon's dial, the months' under it, two little windows for the apostles over them.
    F = facing(-0.6, wz, 0, 1)
    k.box(stone, (4.8, 13.4, 1.0), (0, 0, 0.3), F)
    k.box(trim, (5.4, 0.6, 1.5), (0, 13.2, 0.4), F)
    for e in (-1, 1):
        upright(k, trim, F, e * 2.45, 0, 13.6, 0.5, 0.3, 1.25)
        spike(k, trim, F, e * 2.45, 13.6, 0.9, 0.5, 3.6)
        for y in (3.2, 8.2):
            statue(k, brown, F(e * 2.3, y, 1.4), 1.5, math.pi / 2)
    F = facing(-0.6, wz + 0.82, 0, 1)
    y = 8.6
    k.poly(blue, *disc(F, 1.95, 0.06, 0, y, 32))
    k.add(red, [F(math.cos(t) * r, y + math.sin(t) * r, 0.08) for r in (1.0, 1.9) for t in [math.pi * 1.05 + math.pi * 0.9 * i / 10 for i in range(11)]], [(i, i + 1, i + 12, i + 11) for i in range(10)], 30)
    k.poly(black, *disc(F, 0.95, 0.1, 0, y - 0.85, 20))
    k.poly(blue, *disc(F, 0.66, 0.12, 0, y + 0.1, 20))
    k.grid(black, [disc(F, r, 0.1, 0, y, 32) for r in (1.95, 2.28)], True, 30)
    k.grid(gold, [disc(F, r, d, 0, y, 32) for r, d in ((2.36, 0), (2.36, 0.3), (2.24, 0.3), (2.24, 0.1))], True, 30)
    k.grid(gold, [disc(F, r, d, 0.0, y + 0.5, 24) for r, d in ((1.24, 0.14), (1.24, 0.2), (1.06, 0.2), (1.06, 0.14))], True, 30)
    for i in range(24):
        a = TAU * i / 24
        k.box(gold, (0.09, 0.22, 0.04), (math.cos(a) * 2.1, y - 0.11 + math.sin(a) * 2.1, 0.12), F)
    k.pipe(gold, [F(-0.5, y - 0.9, 0.26), F(1.0, y + 1.75, 0.26)], 0.05, 4)
    k.ball(gold, 0.2, F(0.72, y + 1.25, 0.3), segs=8, rings=6)
    y = 3.7
    k.poly(gold, *disc(F, 1.75, 0.06, 0, y, 28))
    for i in range(12):
        a = TAU * i / 12
        k.poly(cream if i % 2 else blue, *disc(F, 0.36, 0.1, math.cos(a) * 1.3, y + math.sin(a) * 1.3, 10))
    k.poly(cream, *disc(F, 0.66, 0.12, 0, y, 18))
    k.poly(red, *disc(F, 0.4, 0.14, 0, y, 14))
    k.grid(iron, [disc(F, r, d, 0, y, 28) for r, d in ((1.98, 0), (1.98, 0.24), (1.74, 0.24), (1.74, 0.08))], True, 30)
    for e in (-1, 1):
        k.box(blue, (0.8, 1.2, 0.1), (e * 0.75, 11.5, 0.06), F)
        k.box(gold, (0.95, 0.1, 0.14), (e * 0.75, 12.7, 0.08), F)
    k.ball(gold, 0.26, F(0, 13.0, 0.5), (1, 1.3, 0.6), 7, 5)
    k.add(slate, [F(-2.9, 13.8, -0.8), F(2.9, 13.8, -0.8), F(2.9, 13.8, 0.7), F(-2.9, 13.8, 0.7), F(0, 17.4, -0.8)], [(3, 2, 4), (0, 3, 4), (2, 1, 4)], 20)
    return k.node("prague-clock", 4.0, 0.5, 14)


def charles_bridge_tower():
    # The way through runs along x, from the Old Town ( +x ) onto the bridge.
    k = Kit()
    stone, trim, dark = mat("cb_stone", 0x7E7464, 0.96), mat("cb_trim", 0x9C917D, 0.93), mat("cb_dark", 0x1F1D1C, 0.7)
    slate, gold, wood = mat("cb_slate", 0x2F3338, 0.7), mat("cb_gold", 0xDDB140, 0.32, 0.5), mat("cb_wood", 0x4A4038, 0.95)
    x, wx, wz = 1.3, 5.6, 5.4
    for ax in (-1, 1):
        F = facing(x + ax * wx, 0, ax, 0)
        k.arch(stone, F, -wz, wz, 0, 12.4, 0, 3.2, 4.6, thick=wx, n=12, hood=(0.7, 0.4), inside=trim, rise=1.45)
        k.poly(stone, F(-wz, 12.4), F(wz, 12.4), F(wz, 31), F(-wz, 31))
        k.pipe(trim, [F(-4.6, 11.4, 0.2), F(-2.6, 13.6, 0.2), F(0, 17.6, 0.2), F(2.6, 13.6, 0.2), F(4.6, 11.4, 0.2)], 0.3, 4)
        for s, y, tall in ((-1.7, 13.4, 2.3), (1.7, 13.4, 2.3), (0, 14.4, 2.6)):
            statue(k, trim, F(s, y, 0.7), tall, 0 if ax > 0 else math.pi)
        for i in range(8):
            k.box(gold if i % 3 == 0 else trim, (0.7, 0.8, 0.16), ((i - 3.5) * 1.15, 11.2 if abs(i - 3.5) > 2 else 12.6, 0.1), F)
        for s in (-2.6, 2.6):
            statue(k, trim, F(s, 21, 0.6), 2.2, 0 if ax > 0 else math.pi)
            gable(k, trim, F, s, 23.8, 0.9, 1.6, 0.5)
        light(k, dark, F, 0, 20.6, 25, 0.9, 0.24, dark, trim, 0.3)
    for az in (-1, 1):
        F = facing(x, az * wz, 0, az)
        k.poly(stone, F(-wx, 0), F(wx, 0), F(wx, 31), F(-wx, 31))
        for y in (13, 21):
            light(k, dark, F, 0, y, y + 3.6, 0.8, 0.2, dark, trim, 0.3)
    for ax, az in SIDES:
        w = wz if ax else wx
        F = facing(x + ax * wx, az * wz, ax, az)
        for y in (18.8, 26):
            k.cornice(trim, F, -w, w, [(0, y), (0.35, y + 0.2), (0.35, y + 0.6), (0, y + 0.8)])
        for e in (-1, 1):
            k.box(trim, (0.9, 30, 0.3), (e * (w - 0.45), 0, 0.1), F)
        k.cornice(trim, F, -w - 0.3, w + 0.3, [(0, 29.8), (0.6, 30.4), (0.9, 31), (0.9, 31.4), (0, 31.5)])
        # (Battlements.)
        for i in range(7):
            k.box(stone, (2 * w / 10, 1.7, 0.5), (-w + (i + 0.5) * 2 * w / 7, 31.2, 0.4), F)
        # (Each slope of the roof has its dormer.)
        G = facing(x + ax * wx * 0.66, az * wz * 0.66, ax, az)
        k.box(wood, (1.3, 2.2, 1.6), (0, 34.2, 0), G)
        gable(k, slate, G, 0, 36.4, 0.95, 1.6, 0.9, 0.1)
    k.box(slate, (2 * wx - 1.6, 11.5, 2 * wz - 1.6), (x, 31.4, 0), None, 0.4)
    k.box(slate, (4.0, 4.4, 1.3), (x, 42.8, 0), None, 0.4)
    for e in (-1, 1):
        k.pipe(gold, [(x + e * 0.8, 46.8, 0), (x + e * 0.8, 50, 0)], 0.08, 4)
        k.ball(gold, 0.36, (x + e * 0.8, 47.6, 0), segs=8, rings=6)
        for b in (-1, 1):
            px, pz = x + e * (wx - 0.6), b * (wz - 0.6)
            k.turned(slate, [(0.3, 27), (0.98, 30), (0.98, 34.6), (1.3, 34.7), (0.7, 38), (0.05, 43)], 8, (px, 0, pz), angle=20)
            for i in range(4):
                light(k, wood, around(TAU * i / 4, 0.92, 0, px, pz), 0, 32, 33.8, 0.2, 0.06, wood)
            k.ball(gold, 0.26, (px, 43, pz), segs=6, rings=4)
    # The stair's turret on its river side.
    k.turned(stone, [(1.7, 0), (1.7, 34)], 8, (-5.4, 0, -3.8), angle=20)
    k.turned(slate, [(2.0, 34), (0.9, 38), (0.05, 42)], 8, (-5.4, 0, -3.8), angle=20)
    return k.node("charles-bridge-tower", 5.0, 0.48, 14)


# ------------------------------------------------------------------------ Istanbul: the Galata Tower
def galata_tower():
    k = Kit()
    stone, trim, dark, lead = mat("gt_stone", 0xA9977B, 0.96), mat("gt_trim", 0xC0AE90, 0.93), mat("gt_dark", 0x2B2622, 0.6), mat("gt_lead", 0x5E6C78, 0.6, 0.25)
    gold = mat("gt_gold", 0xDDB140, 0.32, 0.5)
    r = 8.2
    rnd = random.Random(5)
    # (Rough courses: its rings stand a little in and out.)
    rows = []
    for i in range(44):
        y = i * 0.98
        rows.append([(math.cos(TAU * j / 48) * (r * mix(1.02, 0.985, i / 43) + rnd.uniform(-0.07, 0.07)), y, math.sin(TAU * j / 48) * (r * mix(1.02, 0.985, i / 43) + rnd.uniform(-0.07, 0.07))) for j in range(48)])
    k.grid(stone, rows, True, 25)
    for y, o in ((12.6, 0.3), (24, 0.26), (34, 0.26), (41.4, 0.45)):
        k.turned(trim, [(r * 0.99, y - 0.3), (r + o, y), (r + o, y + 0.5), (r * 0.99, y + 0.8)], 48, (0, 0, 0), angle=30)
    for i in range(12):
        F = around(TAU * (i + 0.5) / 12, r * 0.99, 0)
        for y, h, w in ((15.5, 2.0, 0.36), (28, 2.2, 0.4)):
            if (i + int(y)) % 2:
                light(k, dark, F, 0, y, y + h, w, 0.16, dark, trim, 0.22)
        k.arch(stone, F, -2.14, 2.14, 35, 41, 0, 0.95, 38, 35.8, 0.9, 8, (0.36, 0.14), dark)
        G = around(TAU * (i + 0.5) / 12, r * 0.93, 0)
        # The two floors at the top: big round-headed windows, then the balcony and the lookout's own.
        k.arch(stone, G, -2.05, 2.05, 41.8, 48.6, 0, 1.2, 45.4, 42.6, 0.8, 10, (0.3, 0.14), dark)
        k.box(trim, (0.14, 4, 0.14), (0, 42.6, -0.5), G)
    k.turned(trim, [(r * 0.9, 48.2), (r * 1.14, 49.2), (r * 1.14, 49.7), (r * 0.8, 49.8)], 48, (0, 0, 0), angle=30)
    n = 40
    for i in range(n):
        F = around(TAU * i / n, r * 1.11, 0)
        k.box(dark, (0.08, 1.3, 0.08), (0, 49.7, 0), F)
    k.grid(dark, [[(math.cos(TAU * j / 48) * q, y, math.sin(TAU * j / 48) * q) for j in range(48)] for q, y in ((r * 1.105, 50.96), (r * 1.12, 51.04), (r * 1.105, 51.1))], True)
    for i in range(16):
        F = around(TAU * (i + 0.5) / 16, r * 0.84, 0)
        k.arch(stone, F, -1.38, 1.38, 49.6, 53.4, 0, 0.7, 51.8, 49.8, 0.5, 6, (0.18, 0.1), dark)
    k.turned(trim, [(r * 0.84, 53), (r * 0.98, 53.4), (r * 0.98, 53.8), (r * 0.9, 53.9)], 48, (0, 0, 0), angle=30)
    k.turned(lead, [(r * 1.0, 53.8), (r * 0.62, 58), (r * 0.3, 62.4), (0.25, 66.4)], 32, (0, 0, 0), angle=30)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(lead, [(math.cos(a) * q, y, math.sin(a) * q) for q, y in ((r * 1.0, 53.9), (r * 0.62, 58.1), (r * 0.3, 62.5))], 0.08, 3, caps=False)
    k.pipe(gold, [(0, 66, 0), (0, 69.4, 0)], 0.1, 4)
    for y, q in ((66.8, 0.42), (67.8, 0.3)):
        k.ball(gold, q, (0, y, 0), segs=8, rings=6)
    F = around(0, r * 1.02, 0)
    k.arch(trim, F, -2.2, 2.2, 0, 8, 0, 1.2, 4.8, 2.0, 1.0, 10, (0.4, 0.2), dark)
    for i in range(7):
        k.box(trim, (4.4, 0.3, 4.2 - i * 0.55), (0, i * 0.29, 2.0 - i * 0.27), F)
    return k.node("galata-tower", 4.0, 0.55, 12)


BUILD = {f.__name__.replace("_", "-"): f for f in (stephansdom, karlskirche, westerkerk, rijksmuseum, tyn_church, prague_clock, charles_bridge_tower, galata_tower)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
