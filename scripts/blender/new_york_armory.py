"""Kingsbridge Armory in the Bronx, a red castle a block long, for City Drive: new-york.py makes it.
Metres, y up, +x to the street its gate is on, +z to the right of that; where its walls run is the city's own (NYC Open Data, its footprint and roof),
the rest from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402


def facing(p, q):
    """The wall from p to q ( x, z ), what's outside on the right as you walk it: its frame, s from its middle, and how long it is."""
    long = math.hypot(q[0] - p[0], q[1] - p[1])
    ux, uz = (q[0] - p[0]) / long, (q[1] - p[1]) / long
    return Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), (ux, uz), (-uz, ux)), long


def kingsbridge_armory():
    # Walls with a corbelled parapet and battlements all round, little round turrets hung on them, two tall towers at the gate and two with bells of copper
    # further out; over it all the drill hall's roof, ninety metres from side to side.
    k = Kit()
    brick, dark_brick = mat("kb_brick", 0xA9604C, 0.9), mat("kb_brick2", 0x955040, 0.9)
    roof, ribs, copper, flash = mat("kb_roof", 0x68756C, 0.75, 0.1), mat("kb_seam", 0x86A294, 0.7, 0.15), mat("kb_copper", 0x93B3A3, 0.7, 0.15), mat("kb_flash", 0xBCC7C4, 0.55, 0.3)
    pane, frame, white, stone, bronze, tar = mat("kb_pane", 0x39454C, 0.2, 0.4), mat("kb_sash", 0x4C5A54, 0.7), mat("kb_white", 0xE3E2DA, 0.7), mat("kb_stone", 0xAD7C68, 0.85), mat("kb_bronze", 0x35463F, 0.55, 0.4), mat("kb_tar", 0x55534F, 0.95)
    black, lamp = mat("kb_slit", 0x17181A, 0.9), mat("kb_door_beam_w", 0xFFE0AC, 0.4)
    rnd = random.Random(29)

    def light(F, s, v0, v1, wide, arched=True):
        """A window: its glass, a round head, a sill, a middle bar."""
        n, h = 6, wide / 2
        top = [(s + h * math.cos(math.pi * i / n), v1 - h + h * math.sin(math.pi * i / n)) for i in range(n + 1)] if arched else [(s + h, v1), (s - h, v1)]
        k.poly(pane, *[F(a, y(v), 0.03) for a, v in [(s - h, v0), (s + h, v0)] + top])
        k.box(stone, (wide + 0.4, 0.22, 0.24), (s, y(v0 - 0.22), 0.06), F)
        k.box(frame, (0.08, v1 - v0 - 0.05, 0.08), (s, y(v0), 0.03), F)
        k.box(frame, (wide, 0.08, 0.08), (s, y(mix(v0, v1, 0.5)), 0.03), F)
        if arched:
            k.grid(dark_brick, [[F(s + (h + r) * math.cos(math.pi * i / n), y(v1 - h + (h + r) * math.sin(math.pi * i / n)), d) for i in range(n + 1)] for r, d in ((0, 0.02), (0.02, 0.08), (0.24, 0.08), (0.26, 0.0))], angle=30)

    def battlements(F, s0, s1, top, out=0.3, each=0.95):
        """The parapet: it stands out on corbels, with low battlements along it."""
        k.cornice(dark_brick, F, s0 - out, s1 + out, [(0, y(top - 1.75)), (out, y(top - 1.6)), (out, y(top - 0.35)), (out + 0.08, y(top - 0.3)), (out + 0.08, y(top - 0.1)), (-0.45, y(top - 0.1)), (-0.45, y(top - 1.4))])
        n = max(2, round((s1 - s0) / each))
        for i in range(n):
            k.box(dark_brick, (0.36, 0.62, out), (mix(s0, s1, (i + 0.5) / n), y(top - 2.3), out / 2), F)
        n = max(1, round((s1 - s0) / 3.3))
        for i in range(n):
            k.box(dark_brick, (1.7, 0.5, 0.5), (mix(s0, s1, (i + 0.5) / n), y(top - 0.1), out - 0.2), F)

    def wall(p, q, top, lights=(), low=(), slits=(), parapet=True):
        # (From p to q with what's outside on the left; the windows' places are from p.)
        F, long = facing(q, p)
        lights, low, slits = [[long - s for s in l] for l in (lights, low, slits)]
        n = max(1, round(long / 6))
        k.grid(brick, [[F(mix(-long / 2, long / 2, i / n), y(v), 0) for i in range(n + 1)] for v in (-0.8, 1.6, 6, top - 2.6, top - 0.2)], angle=20)
        k.cornice(stone, F, -long / 2, long / 2, [(0, y(1.5)), (0.22, y(1.6)), (0.22, y(1.8)), (0, y(2.1))])
        for s in lights:
            light(F, s - long / 2, top - 5.3, top - 3.3, 1.05)
        for s in low:
            light(F, s - long / 2, 3.0, 6.0, 1.15, False)
        for s in slits:
            k.box(black, (0.24, 1.7, 0.06), (s - long / 2, y(top - 7.6), 0.0), F)
        if parapet:
            battlements(F, -long / 2, long / 2, top)
        return F, long

    def turret(x, z, top, a, r=1.25):
        """A little round turret hung on a wall or a corner, its foot run out in steps, facing the angle a."""
        at = (x, 0, z)
        k.turned(brick, [(0.12, y(top - 8.2)), (0.45, y(top - 7.6)), (0.5, y(top - 7.3)), (0.8, y(top - 6.9)), (0.86, y(top - 6.6)), (r, y(top - 6.1)), (r, y(top - 3.6)), (r, y(top - 1.6))], 14, at, angle=40)
        k.turned(dark_brick, [(r, y(top - 1.7)), (r + 0.3, y(top - 1.3)), (r + 0.3, y(top + 0.1)), (r - 0.05, y(top + 0.1)), (r - 0.05, y(top - 0.4)), (0.02, y(top - 0.4))], 14, at, angle=40)
        for i in range(6):
            q = TAU * i / 6 + a
            k.box(dark_brick, (0.7, 0.55, 0.36), (0, y(top + 0.1), 0), Frame((x + math.cos(q) * (r + 0.1), 0, z + math.sin(q) * (r + 0.1)), (math.sin(q), -math.cos(q)), (math.cos(q), math.sin(q))))
        for q in (a - 0.7, a, a + 0.7):
            k.box(black, (0.18, 1.5, 0.08), (0, y(top - 4.6), 0), Frame((x + math.cos(q) * r, 0, z + math.sin(q) * r), (math.sin(q), -math.cos(q)), (math.cos(q), math.sin(q))))

    def ring_of(m, x, z, r, n, size, v, a0=0.0, a1=TAU):
        for i in range(n):
            q = mix(a0, a1, (i + 0.5) / n)
            k.box(m, size, (0, y(v), 0), Frame((x + math.cos(q) * r, 0, z + math.sin(q) * r), (math.sin(q), -math.cos(q)), (math.cos(q), math.sin(q))))

    def on_drum(x, z, r, q):
        return Frame((x + math.cos(q) * r, 0, z + math.sin(q) * r), (math.sin(q), -math.cos(q)), (math.cos(q), math.sin(q)))

    def cone(x, z, r0, v0, r1, v1, m=copper, n=16):
        """A cone of copper sheets, a seam up each."""
        k.turned(m, [(r0, y(v0)), (mix(r0, r1, 0.5), y(mix(v0, v1, 0.5))), (r1, y(v1))], n, (x, 0, z), angle=20)
        for i in range(n):
            q = TAU * i / n
            k.pipe(ribs, [(x + math.cos(q) * r0, y(v0), z + math.sin(q) * r0), (x + math.cos(q) * r1, y(v1), z + math.sin(q) * r1)], 0.05, 3, caps=False)

    # ---- The two towers at the gate, forty metres to their points.
    for x, z in ((0.0, -8.3), (0.2, 10.3)):
        at = (x, 0, z)
        k.turned(brick, [(5.55, y(-0.8)), (5.5, y(1.6)), (5.3, y(2.2)), (5.3, y(8)), (5.3, y(15)), (5.3, y(22.4))], 36, at, angle=30)
        k.turned(stone, [(5.32, y(8.6)), (5.45, y(8.7)), (5.45, y(9.2)), (5.32, y(9.3))], 36, at, angle=30)
        k.turned(dark_brick, [(5.3, y(23.0)), (5.75, y(23.3)), (5.75, y(25.5)), (5.85, y(25.6)), (5.85, y(25.9)), (5.6, y(25.95))], 36, at, angle=30)
        ring_of(dark_brick, x, z, 5.45, 32, (0.5, 1.0, 0.5), 22.3)
        k.turned(flash, [(5.9, y(25.9)), (5.2, y(27.5)), (5.0, y(27.6))], 36, at, angle=30)
        k.turned(brick, [(5.05, y(27.4)), (5.05, y(29.6)), (5.05, y(31.0))], 36, at, angle=30)
        k.turned(dark_brick, [(5.05, y(28.0)), (5.2, y(28.05)), (5.2, y(28.35)), (5.05, y(28.4))], 36, at, angle=30)
        k.turned(dark_brick, [(5.05, y(30.9)), (5.3, y(31.1)), (5.3, y(32.7)), (4.9, y(32.7)), (4.9, y(32.2)), (0.02, y(32.2))], 36, at, angle=30)
        ring_of(black, x, z, 5.06, 8, (0.6, 0.75, 0.1), 29.2)
        ring_of(black, x, z, 5.76, 10, (0.5, 0.6, 0.1), 24.3)
        cone(x, z, 3.7, 32.2, 0.05, 39.3)
        k.ball(copper, 0.18, (x, y(39.4), z), segs=8, rings=5)
        for q, v in ((0.5, 17.5), (-0.5, 17.5), (0.0, 12.5), (0.95, 13.0), (-0.95, 13.0), (0.55, 4.6), (-0.55, 4.6)):
            F = on_drum(x, z, 5.31, q)
            if v < 6:
                light(F, 0, v - 1.0, v + 1.0, 1.0)
            else:
                k.box(black, (0.26, 1.9, 0.08), (0, y(v), 0), F)
        for q in (-0.34, -0.2, -0.06):
            k.box(black, (0.34, 1.6, 0.08), (0, y(9.9), 0), on_drum(x, z, 5.31, q + 0.2))

    # ---- The gate between them: steps up from the street, two lamps, a deep round-headed door.
    F = Frame((-4.0, 0, 1.0), (0, -1), (1, 0))
    k.arch(brick, F, -4.3, 4.3, y(-0.6), y(13.2), 0, 1.85, y(5.9), foot=y(2.6), thick=1.5, n=10, back=bronze)
    for r, d in ((1.9, 0.12), (2.3, 0.24)):
        k.grid(stone, [[F((r + a) * math.cos(math.pi * i / 12), y(5.9) + (r + a) * math.sin(math.pi * i / 12), b) for i in range(13)] for a, b in ((0, 0), (0, d), (0.36, d), (0.36, 0))], angle=30)
    battlements(F, -4.0, 4.0, 14.2)
    k.box(stone, (4.4, 1.5, 0.2), (0, y(9.4), 0.05), F)
    for s in (-1.3, 0, 1.3):
        k.ball(stone, 0.42, F(s, y(10.15), 0.18), (0.4, 1, 1.15), 10, 6)
    for i in range(6):
        k.box(frame, (0.1, 4.6, 0.12), (mix(-1.6, 1.6, i / 5), y(2.7), -1.3), F)
    n = 16
    for i in range(n):
        d = mix(0.2, 11.0, i / n)
        k.box(stone, (4.2, 2.6 * (1 - i / n) + 0.6, 11.0 / n + 0.02), (0, y(-0.6), d + 5.5 / n), F)
    for e in (-1, 1):
        k.grid(brick, [[F(e * 2.75 + a, y(v), d) for a, d in ((-0.62, 0), (0.62, 0), (0.62, 11.4), (-0.62, 11.4))] for v in (-0.6, 1.5, 3.3)], True, 20, True)
        k.box(stone, (1.5, 0.25, 11.7), (e * 2.75, y(3.3), 5.7), F)
        for d in (1.0, 10.6):
            k.turned(bronze, [(0.42, y(3.55)), (0.42, y(3.8)), (0.2, y(4.0)), (0.14, y(5.4)), (0.3, y(5.6)), (0.34, y(5.7))], 10, F(e * 2.75, 0, d), angle=40)
            k.turned(lamp, [(0.26, y(5.72)), (0.36, y(6.3)), (0.24, y(6.75))], 8, F(e * 2.75, 0, d), angle=40)
            k.turned(bronze, [(0.4, y(6.72)), (0.26, y(6.95)), (0.03, y(7.4))], 8, F(e * 2.75, 0, d), angle=40)

    # ---- The front between the gate's towers and the copper bells: seven windows over seven, two turrets, a taller block behind.
    LIGHTS = (3.2, 6.2, 9.2, 12.2, 15.2, 18.2, 21.2)
    for e in (-1, 1):
        # (Places along it from the gate, on either side.)
        def run(p, q, top, lights=(), low=(), slits=(), parapet=True):
            long = math.hypot(q[0] - p[0], q[1] - p[1])
            turn = (lambda l: [long - s for s in l]) if e < 0 else (lambda l: l)
            return wall(p, q, top, turn(lights), turn(low), turn(slits), parapet) if e > 0 else wall(q, p, top, turn(lights), turn(low), turn(slits), parapet)
        g, z1, z2, z3 = (13.4, 40.5, 50.5, 56.5) if e > 0 else (-11.4, -38.5, -47.8, -54.5)
        run((-4.6, g), (-4.6, z1), 13.0, LIGHTS, (4.7, 10.7, 16.7), (24.5,))
        run((-3.9, z1), (-3.9, z2), 14.0, (3.4, 6.6), (5,), ())
        for z in (z1, z2):
            turret(-3.7, z, 14.4, 0.0)
        run((-3.9, z2), (-9.0, z3), 11.6, (3.8,), (), (), True)
        # The taller block behind.
        z4, z5 = z1 + e * 1.5, z3
        ring = [(-6.6, z4), (-6.6, z5), (-17.5, z5), (-17.5, z4)]
        for i in range(4):
            p, q = ring[i], ring[(i + 1) % 4]
            if e > 0:
                wall(p, q, 18.4, (3.2, 5.4, 7.6) if i in (0,) else (3.4, 6.4))
            else:
                wall(q, p, 18.4, (3.2, 5.4, 7.6) if i in (0,) else (3.4, 6.4))
        k.poly(tar, *[(p[0], y(17.2), p[1]) for p in ring])
        k.poly(tar, (-4.8, y(11.9), 0), (-18.2, y(11.9), 0), (-18.2, y(11.9), z3), (-9.0, y(10.6), z3), (-4.8, y(11.9), z2))
        # The bell.
        x, z = -12.9, e * 61.4 + 1.0
        at = (x, 0, z)
        k.turned(brick, [(4.5, y(-0.8)), (4.45, y(1.6)), (4.2, y(2.2)), (4.2, y(7)), (4.2, y(13.2))], 32, at, angle=30)
        k.turned(dark_brick, [(4.2, y(13.9)), (4.5, y(14.1)), (4.5, y(15.2)), (4.6, y(15.3)), (4.6, y(15.6)), (4.42, y(15.7))], 32, at, angle=30)
        ring_of(dark_brick, x, z, 4.32, 26, (0.4, 0.75, 0.4), 13.4)
        k.turned(brick, [(4.42, y(15.6)), (4.42, y(18.2))], 32, at, angle=30)
        k.turned(dark_brick, [(4.42, y(18.1)), (4.75, y(18.4)), (4.75, y(18.8)), (4.6, y(18.9))], 32, at, angle=30)
        ring_of(dark_brick, x, z, 4.55, 28, (0.3, 0.4, 0.3), 17.9)
        cone(x, z, 4.95, 18.75, 1.45, 25.4, copper, 20)
        for q in (-1.2, -0.4, 0.4, 1.2):
            light(on_drum(x, z, 4.21, q), 0, 9.7, 11.9, 1.0)
            light(on_drum(x, z, 4.43, q + 0.4), 0, 16.0, 17.6, 0.75, False)
        for q in (-0.8, 0.1, 0.9):
            k.box(black, (0.22, 1.6, 0.08), (0, y(6.0), 0), on_drum(x, z, 4.21, q))
        if e > 0:    # one lost its lantern to a vent
            k.turned(flash, [(1.6, y(25.3)), (1.6, y(26.6)), (1.85, y(26.7)), (1.85, y(27.0)), (1.2, y(27.2)), (1.15, y(29.6)), (1.4, y(29.8)), (1.35, y(30.0)), (0.02, y(30.2))], 16, at, angle=35)
        else:
            k.turned(white, [(1.65, y(25.3)), (1.65, y(25.8)), (1.3, y(26.0)), (1.25, y(26.8)), (1.4, y(26.9)), (1.4, y(27.0)), (0.6, y(27.05))], 8, at, angle=30)
            ring_of(white, x, z, 1.18, 8, (0.28, 2.1, 0.28), 27.0)
            k.turned(black, [(0.9, y(27.0)), (0.9, y(29.0))], 8, at, angle=30)
            k.turned(white, [(1.2, y(28.9)), (1.45, y(29.1)), (1.5, y(29.4)), (1.45, y(29.5))], 8, at, angle=30)
            k.turned(flash, [(1.55, y(29.4)), (0.7, y(30.9)), (0.12, y(32.2)), (0.1, y(33.2)), (0.02, y(33.4))], 8, at, angle=30)

    # ---- The drill hall's own walls: the rest of the front, the two ends, the back.
    X0, X1, Z0, Z1, TOP = -18.2, -108.0, -88.4, 91.4, 16.8
    side = lambda l: tuple(2.6 + 2.55 * i for i in range(l) if i % 4 != 3)    # noqa: E731
    wall((X0, Z0), (X0, -64.4), TOP, tuple(24 - s for s in (2.6, 5.2, 7.8, 13.2, 15.8, 18.4)), (), (10.5, 21))
    wall((X0, 66.0), (X0, Z1), TOP, (2.6, 5.2, 7.8, 13.2, 15.8, 18.4), (), (10.5, 21))
    for z in (-74.9, -86.9, 76.5, 89.9):
        turret(X0 + 0.2, z, TOP + 0.4, 0.0)
    wall((X0, -64.4), (X0, 66.0), 15.6, parapet=False)
    for p, q, e in (((X1, Z0), (X0, Z0), -1), ((X0, Z1), (X1, Z1), 1)):
        F, long = wall(p, q, TOP, tuple(3.0 + 3.0 * i for i in range(29) if i % 6 != 5), tuple(6.0 + 6.0 * i for i in range(14)), ())
        for i in range(6):
            s = mix(-long / 2 + 1.4, long / 2 - 1.4, i / 5)
            turret(*[F(s, 0, 0.2)[j] for j in (0, 2)], TOP + 0.4, e * math.pi / 2)
    F, long = wall((X1, Z1), (X1, Z0), TOP, tuple(4.0 + 4.5 * i for i in range(39) if i % 5 != 4), tuple(6.2 + 9 * i for i in range(19)), ())
    for i in range(1, 8):
        turret(X1 - 0.2, mix(Z1, Z0, i / 8), TOP + 0.4, math.pi)

    # ---- Its roof, in ribbed sheets on an arch, a long lantern along the ridge, glass in both ends.
    MID, HALF, FOOT, RISE = (X0 + X1) / 2, (X0 - X1) / 2 - 0.9, 15.4, 17.6
    up = lambda u: FOOT + RISE * max(0.0, 1 - abs(u) ** 2.15) ** 0.66    # noqa: E731
    U = [-1, -0.985, -0.95, -0.89, -0.8, -0.69, -0.56, -0.42, -0.27, -0.12, 0, 0.12, 0.27, 0.42, 0.56, 0.69, 0.8, 0.89, 0.95, 0.985, 1]
    ZS = [mix(Z0 + 1.6, Z1 - 1.6, i / 10) for i in range(11)]
    k.grid(roof, [[(MID + HALF * u, y(up(u)), z) for u in U] for z in ZS], angle=40)
    for i in range(21):
        z = mix(Z0 + 1.7, Z1 - 1.7, i / 20)
        for w in (-0.55, 0.55) if 0 < i < 20 else (0,):
            for a, b in ((0, 10), (10, 20)):
                rows = []
                for u in U[a:b + 1]:
                    x, v = MID + HALF * u, up(u)
                    rows.append([(x, y(v - 0.05), z + w - 0.2), (x, y(v + 0.32), z + w - 0.17), (x, y(v + 0.32), z + w + 0.17), (x, y(v - 0.05), z + w + 0.2)])
                k.grid(ribs, rows, angle=30)
    for a, b, m in ((up(0.05) - 0.4, 34.0, frame), (34.0, 35.4, pane), (35.4, 35.8, frame)):
        for e in (-1, 1):
            k.grid(m, [[(MID + e * 2.6, y(v), z) for z in ZS] for v in (a, b)])
        for z in (ZS[0], ZS[-1]):
            k.poly(m, (MID - 2.6, y(a), z), (MID + 2.6, y(a), z), (MID + 2.6, y(b), z), (MID - 2.6, y(b), z))
    k.grid(roof, [[(MID + a, y(v), z) for a, v in ((-3.0, 35.7), (0, 36.5), (3.0, 35.7))] for z in ZS], angle=10)
    for i in range(61):
        z = mix(ZS[0], ZS[-1], i / 60)
        for e in (-1, 1):
            k.box(frame, (0.1, 1.5, 0.14), (MID + e * 2.62, y(34.0), z))
            if i % 2 == 0:
                k.box(copper, (0.08, 1.15, 0.08), (MID + e * 2.9, y(35.7), z))
    for e, z in ((-1, ZS[0]), (1, ZS[-1])):
        k.poly(pane, *[(MID + HALF * u, y(up(u) - 0.1), z - e * 0.25) for u in U], (MID + HALF, y(FOOT - 2), z - e * 0.25), (MID - HALF, y(FOOT - 2), z - e * 0.25))
        for u in [i / 12 for i in range(-11, 12)]:
            k.box(copper, (0.22, up(u) - FOOT + 1, 0.3), (MID + HALF * u, y(FOOT - 1), z - e * 0.1))
        for v in (19, 22.5, 26, 29.5):
            u = next((q / 200 for q in range(200) if up(q / 200) < v), 1)
            k.box(copper, (HALF * 2 * u, 0.2, 0.3), (MID, y(v), z - e * 0.1))
        k.grid(copper, [[(MID + HALF * u * (1 + r), y(FOOT + (up(u) - FOOT) * (1 + r)), z + e * d) for u in U] for r, d in ((0.012, 0.35), (0.012, -0.5))], angle=40)
        k.grid(copper, [[(MID + HALF * u * (1 + r), y(FOOT + (up(u) - FOOT) * (1 + r)), z + e * 0.35) for u in U] for r in (0.012, -0.035)], angle=40)
    # The gutter behind the walls.
    k.poly(tar, (X0, y(15.3), Z0), (X1, y(15.3), Z0), (X1, y(15.3), Z1), (X0, y(15.3), Z1))
    # The low wing at the back.
    ring = [(X1, -88.0), (-120.0, -88.0), (-120.0, -79.0), (X1, -79.0)]
    for i in range(3):
        wall(ring[i + 1], ring[i], 7.5)
    k.poly(tar, *[(p[0], y(6.6), p[1]) for p in ring])
    return k.node("kingsbridge-armory", reach=6.0, floor=0.45, rays=10)
