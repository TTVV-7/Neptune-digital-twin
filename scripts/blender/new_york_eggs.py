"""The eight silver eggs of Newtown Creek, in Greenpoint: the city's largest water works, blue after dark. For City Drive: new-york.py makes it.
Metres, y up, +x along the row to the north, +z east; where each stands is the city's own (NYC Open Data, the curves of the building footprint between them),
the rest from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402

ROW, ASIDE, FOOT = 29.2, 19.3, 7.8    # from one to the next along the row, from its middle line to theirs, the height of the round walls they sit in
# An egg's side, [ how high over that wall, how far out ].
SIDE = ((0, 12.45), (3.3, 13.15), (5.8, 13.42), (8.2, 13.45), (10.3, 13.35), (12.3, 13.0), (14.4, 12.6), (16.4, 11.95), (18.5, 11.05), (20.5, 9.85), (22.3, 8.55), (23.9, 7.2), (25.4, 5.8), (26.7, 4.6), (27.6, 3.9))
LONG = [0.0]
for (h0, r0), (h1, r1) in zip(SIDE, SIDE[1:]):
    LONG.append(LONG[-1] + math.hypot(h1 - h0, r1 - r0))
DECK = 36.3


def side(t):
    """An egg's side, t of the way up it."""
    s = t * LONG[-1]
    for i in range(1, len(LONG)):
        if s <= LONG[i] + 1e-9:
            u = (s - LONG[i - 1]) / (LONG[i] - LONG[i - 1])
            return mix(SIDE[i - 1][0], SIDE[i][0], u), mix(SIDE[i - 1][1], SIDE[i][1], u)
    return SIDE[-1]


def newtown_creek_eggs():
    # Steel sheets in upright strips, a raised seam between each two, every sheet turned a little from the next so that the light breaks up on them;
    # under each a wall of violet tiles, on top a round glass room, and glass bridges from room to room; towers of green tiles stand between.
    k = Kit()
    steels = [mat("eg_steel_flood_blue", 0xB4B6B8, 0.34, 0.72), mat("eg_bright_flood_blue", 0xC9CACA, 0.27, 0.78), mat("eg_dull_flood_blue", 0x9FA2A5, 0.42, 0.66)]
    seam, ring, tank, bands = mat("eg_seam", 0x8D9092, 0.4, 0.6), mat("eg_ring", 0xC6C7C4, 0.6), mat("eg_tank", 0xA9ACAE, 0.36, 0.65), mat("eg_bands", 0x7F8385, 0.45, 0.55)
    violet, green, black = mat("eg_tile", 0x5A61A6, 0.35), mat("eg_tile2", 0x4C7738, 0.4), mat("eg_tile3", 0x2A2830, 0.4)
    pane, frame, floor, dark = mat("eg_pane", 0x5E8F8C, 0.12, 0.4), mat("eg_frame", 0x4A6A62, 0.5, 0.4), mat("eg_floor", 0x9A9D9B, 0.6, 0.3), mat("eg_under", 0x3A3F40, 0.7, 0.2)
    chase, roof, white, door, rail, glow = mat("eg_line", 0x9DA09D, 0.6, 0.3), mat("eg_roof", 0x8F8C86, 0.95), mat("eg_panel", 0xDAD9D2, 0.75), mat("eg_door", 0x8B8778, 0.5, 0.4), mat("eg_rail", 0xB9BBB9, 0.5, 0.5), mat("eg_door_beam_w", 0xFFE2B0, 0.4)
    rnd = random.Random(145)
    N, UP = 48, 9

    def egg(x, z, turn):
        k.turned(violet, [(12.5, y(-0.6)), (12.5, y(2.5)), (12.5, y(FOOT - 0.5))], 48, (x, 0, z), angle=30)
        k.turned(ring, [(12.5, y(FOOT - 0.5)), (12.85, y(FOOT - 0.45)), (12.85, y(FOOT - 0.05)), (12.3, y(FOOT + 0.02))], 48, (x, 0, z), angle=30)
        for i in range(N):
            a, c = turn + TAU * i / N, turn + TAU * (i + 1) / N
            cuts = [j / UP for j in range(UP + 1)] if i % 2 else [0] + [(j + 0.5) / UP for j in range(UP)] + [1]
            tint = rnd.random()
            for t0, t1 in zip(cuts, cuts[1:]):
                (h0, r0), (h1, r1) = side(t0), side(t1)
                k.poly(steels[int((tint * 0.6 + rnd.random() * 0.4) * 2.999)], *[(x + math.cos(q) * r, y(FOOT + h), z + math.sin(q) * r) for q, h, r in ((a, h0, r0), (c, h0, r0), (c, h1, r1), (a, h1, r1))])
            w = 0.055
            rows = []
            for h, r in SIDE:
                rows.append([(x + math.cos(a) * (r + p) - math.sin(a) * q, y(FOOT + h), z + math.sin(a) * (r + p) + math.cos(a) * q) for p, q in ((-0.03, -w * 1.3), (0.07, 0), (-0.03, w * 1.3))])
            k.grid(seam, rows[::2] + [rows[-1]] if len(rows) % 2 == 0 else rows[::2], angle=80)
        # The round glass room on top, out over the egg on steel brackets.
        at = (x, 0, z)
        k.turned(dark, [(3.7, y(FOOT + 27.3)), (3.6, y(DECK - 0.2)), (4.7, y(DECK + 0.1))], 24, at, angle=40)
        for i in range(12):
            q = TAU * i / 12
            k.pipe(floor, [(x + math.cos(q) * 3.6, y(DECK - 1.6), z + math.sin(q) * 3.6), (x + math.cos(q) * 4.7, y(DECK + 0.05), z + math.sin(q) * 4.7)], 0.1, 4, caps=False)
        k.turned(floor, [(4.7, y(DECK)), (4.9, y(DECK)), (4.9, y(DECK + 0.45)), (4.72, y(DECK + 0.45))], 24, at, angle=30)
        k.turned(pane, [(4.68, y(DECK + 0.45)), (4.68, y(DECK + 4.1))], 24, at, angle=30)
        k.turned(floor, [(4.7, y(DECK + 4.1)), (4.98, y(DECK + 4.1)), (4.98, y(DECK + 4.5)), (4.5, y(DECK + 4.75)), (0.01, y(DECK + 5.0))], 24, at, angle=30)
        for i in range(24):
            q = TAU * i / 24
            k.box(frame, (0.1, 3.65, 0.12), (x + math.cos(q) * 4.72, y(DECK + 0.45), z + math.sin(q) * 4.72))
        k.turned(frame, [(4.7, y(DECK + 1.5)), (4.78, y(DECK + 1.55)), (4.7, y(DECK + 1.6))], 24, at)
        for px, pz in ((1.6, 0.8), (-1.2, -1.4)):
            k.pipe(rail, [(x + px, y(DECK + 4.8), z + pz), (x + px, y(DECK + 6.5), z + pz)], 0.12, 6)
            k.ball(rail, 0.3, (x + px, y(DECK + 6.6), z + pz), (1, 0.7, 1), 8, 5)

    def bridge(x0, z0, x1, z1, bays):
        """A glass bridge in a green steel frame, from one room to the next."""
        long = math.hypot(x1 - x0, z1 - z0)
        u = ((x1 - x0) / long, (z1 - z0) / long)
        P = lambda s, v, d: (x0 + u[0] * s - u[1] * d, y(DECK + v), z0 + u[1] * s + u[0] * d)    # noqa: E731
        for v0, v1, half, m in ((-0.35, 0.3, 1.95, floor), (3.75, 4.15, 2.0, floor)):
            k.grid(m, [[P(s, v, d) for v, d in ((v0, -half), (v0, half), (v1, half), (v1, -half))] for s in (0, long / 2, long)], True, 20, True)
        for d in (-1.8, 1.8):
            k.grid(pane, [[P(s, v, d) for s in (0, long / 2, long)] for v in (0.3, 3.75)])
            for i in range(bays + 1):
                s = long * i / bays
                k.pipe(frame, [P(s, 0.3, d * 1.04), P(s, 3.75, d * 1.04)], 0.09, 4, caps=False)
                if i < bays:
                    e = long * (i + 1) / bays
                    k.pipe(frame, [P(s, 0.35, d * 1.05), P(e, 3.7, d * 1.05)] if i % 2 else [P(s, 3.7, d * 1.05), P(e, 0.35, d * 1.05)], 0.08, 4, caps=False)
            k.pipe(rail, [P(0, 5.1, d * 0.95), P(long, 5.1, d * 0.95)], 0.05, 4, caps=False)

    def tower(x, z, wide, deep, high, foot=-0.5):
        """A tower of green tiles, with a door."""
        rows = [[(x + a * wide / 2, y(v), z + c * deep / 2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for v in (foot, mix(foot, high, 0.3), mix(foot, high, 0.65), high)]
        k.grid(green, rows, True, 20)
        k.poly(roof, *[(p[0], p[1] - 0.25, p[2]) for p in rows[-1]])

    # ---- The low building of black tiles they stand round, a railing along its roof.
    for z in (-13.4, 13.4):
        k.grid(black, [[(x, y(v), z) for x in (-73, -58, -44, -29, -14, 0, 14, 29, 44, 58, 73)] for v in (-0.5, 3, FOOT - 0.1)])
        for v in (0.55, 1.1):
            k.pipe(rail, [(-73, y(FOOT + v), z * 0.985), (73, y(FOOT + v), z * 0.985)], 0.035, 4, caps=False)
        for i in range(37):
            k.box(rail, (0.05, 1.1, 0.05), (mix(-72.9, 72.9, i / 36), y(FOOT), z * 0.985))
    for x in (-73, 73):
        k.grid(black, [[(x, y(v), z) for z in (-13.4, -5, 5, 13.4)] for v in (-0.5, 3, FOOT - 0.1)])
    k.poly(roof, (-73, y(FOOT - 0.12), -13.4), (73, y(FOOT - 0.12), -13.4), (73, y(FOOT - 0.12), 13.4), (-73, y(FOOT - 0.12), 13.4))
    k.poly(door, (73.05, y(0), 2), (73.05, y(0), 5.6), (73.05, y(3.8), 5.6), (73.05, y(3.8), 2))

    # ---- The eggs, four and four, two silver tanks between them.
    for i in (-2, -1, 1, 2):
        for e in (-1, 1):
            egg(i * ROW, e * ASIDE, rnd.random())
    for e in (-1, 1):
        at = (0, 0, e * ASIDE)
        k.turned(violet, [(10.9, y(-0.6)), (10.9, y(3)), (10.9, y(FOOT))], 40, at, angle=30)
        k.turned(ring, [(10.9, y(FOOT)), (11.1, y(FOOT + 0.05)), (11.1, y(FOOT + 0.4)), (10.6, y(FOOT + 0.45))], 40, at, angle=30)
        k.turned(tank, [(10.6, y(FOOT + 0.4)), (10.6, y(14)), (10.6, y(20)), (10.6, y(26)), (10.6, y(32.4))], 48, at, angle=30)
        for v in range(10, 33, 2):
            k.turned(bands, [(10.6, y(v)), (10.72, y(v + 0.08)), (10.6, y(v + 0.16))], 40, at)
        for i in range(24):
            q = TAU * i / 24
            k.box(bands, (0.09, 24.2, 0.09), (math.cos(q) * 10.66, y(FOOT + 0.4), e * ASIDE + math.sin(q) * 10.66))
        k.turned(white, [(10.6, y(32.2)), (8, y(33.3)), (4, y(34.1)), (0.01, y(34.4))], 40, at, angle=50)
        for v in (33.0, 33.5):
            k.turned(rail, [(10.75, y(v)), (10.82, y(v + 0.05)), (10.75, y(v + 0.1))], 40, at)
        for i in range(24):
            q = TAU * i / 24
            k.box(rail, (0.07, 1.3, 0.07), (math.cos(q) * 10.75, y(32.3), e * ASIDE + math.sin(q) * 10.75))

    # ---- The bridges: across from egg to egg, along one side of each four, and out to the tall towers beside that.
    for i in (-2, -1, 1, 2):
        bridge(i * ROW, -ASIDE + 4.4, i * ROW, ASIDE - 4.4, 10)
        for e in (-1, 1):    # what carries them, ribbed steel out of the eggs' shoulders
            cx, cz = i * ROW, e * 7.4
            k.grid(chase, [[(cx + a, y(v), cz + c) for a, c in ((-1.7, -1.5), (1.7, -1.5), (1.7, 1.5), (-1.7, 1.5))] for v in (FOOT - 0.2, 17, 27, DECK - 0.3)], True, 20)
            for j in range(6):
                for a in (-1.72, 1.72):
                    k.box(bands, (0.05, DECK - FOOT - 0.4, 0.09), (cx + a, y(FOOT), cz - 1.25 + j * 0.5))
    for e, at in ((1, -1.5), (-1, 1.5)):
        x, z = at * ROW, e * ASIDE
        bridge(x - ROW / 2 + 4.4, z, x + ROW / 2 - 4.4, z, 8)
        bridge(x, z + e * 1.9, x, z + e * 9.6, 3)
        tower(x, z + e * 11.0, 4.6, 2.9, 41.0)
        tower(-x / 3, z + e * 9.4, 4.6, 2.9, 41.0)
        for c in (-6.2, 6.2):
            tower(x, c, 3.4, 3.4, 32.5, FOOT - 0.3)

    # ---- The white building before the first two, its delivery door and louvres.
    x0, x1, z0, z1 = -90.0, -73.0, -17.8, 19.4
    for v0, v1, m, out in ((-0.5, 1.0, dark, 0.04), (1.0, 8.6, white, 0.0)):
        k.grid(m, [[(px, y(v), pz) for px, pz in ((x1, z0 - out), (x0 - out, z0 - out), (x0 - out, mix(z0, z1, 0.33)), (x0 - out, mix(z0, z1, 0.66)), (x0 - out, z1 + out), (x1, z1 + out))] for v in (v0, mix(v0, v1, 0.5), v1)], angle=20)
    k.poly(roof, (x0, y(8.2), z0), (x1, y(8.2), z0), (x1, y(8.2), z1), (x0, y(8.2), z1))
    k.poly(white, (x1, y(7), z0), (x1, y(7), z1), (x1, y(8.6), z1), (x1, y(8.6), z0))
    for a, c, v0, v1, m in ((-13, -8.6, 0, 4.2, door), (6, 17.5, 4.4, 6.4, dark), (-4, -2.8, 0, 2.3, door)):
        k.poly(m, (x0 - 0.06, y(v0), a), (x0 - 0.06, y(v0), c), (x0 - 0.06, y(v1), c), (x0 - 0.06, y(v1), a))
    for v in (4.8, 5.2, 5.6, 6.0):
        k.box(rail, (0.1, 0.06, 11.4), (x0 - 0.1, y(v), 11.75))
    for px, pz, w, h in ((-84, -6, 2.2, 1.5), (-83, 3, 3, 1.2), (-86, 10, 1.6, 1.8), (-79, -11, 1.8, 1.1)):
        k.box(tank, (w, h, w * 1.3), (px, y(8.2), pz))
    for c in (-9, 9):
        tower(-74.6, c, 3.2, 3.2, 15.5, 7.8)
    # ( Its panels' joints, a row of small high windows, a coping, and pipes for the rain. )
    for i in range(1, 12):
        c = mix(z0, z1, i / 12)
        for v0, v1 in ((1.0, 4.35), (6.5, 8.6)) if 6 < c < 17.5 else ((4.3, 8.6),) if -13 < c < -8.6 else ((1.0, 8.6),):
            k.poly(bands, (x0 - 0.012, y(v0), c - 0.02), (x0 - 0.012, y(v0), c + 0.02), (x0 - 0.012, y(v1), c + 0.02), (x0 - 0.012, y(v1), c - 0.02))
    for c0, c1 in ((z0, -13), (-8.6, z1)):
        k.poly(bands, (x0 - 0.012, y(4.28), c0), (x0 - 0.012, y(4.28), c1), (x0 - 0.012, y(4.32), c1), (x0 - 0.012, y(4.32), c0))
    for i in range(4):
        c = -7.2 + i * 3.1
        k.poly(pane, (x0 - 0.05, y(5.4), c), (x0 - 0.05, y(5.4), c + 2.0), (x0 - 0.05, y(6.3), c + 2.0), (x0 - 0.05, y(6.3), c))
        k.box(tank, (0.12, 0.08, 2.2), (x0 - 0.06, y(5.32), c + 1.0))
    k.box(ring, (0.5, 0.22, z1 - z0 + 0.3), (x0 + 0.05, y(8.55), (z0 + z1) / 2))
    for c in (-15.4, 4.6):
        k.pipe(ring, [(x0 - 0.1, y(0.2), c), (x0 - 0.1, y(8.4), c)], 0.07, 5)
    # Doors in the round walls, a lamp over each.
    for i in (-2, -1, 1, 2):
        for e in (-1, 1):
            cx, cz = i * ROW, e * ASIDE
            k.box(door, (1.3, 2.7, 0.2), (cx + 2.5, y(0), cz + e * 12.3))
            k.box(glow, (0.5, 0.16, 0.24), (cx + 2.5, y(3.0), cz + e * 12.36))
    return k.node("newtown-creek-eggs", reach=7.0, floor=0.5, rays=12)
