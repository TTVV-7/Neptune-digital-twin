"""Across the Hudson for City Drive (new-york.py makes them): the football stadium in New Jersey's Meadowlands, and Hoboken's rail and ferry
terminal. Metres, y up, +x along the entry's heading, +z to the right of that; from the open map's outlines and photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ballparks import G, Park  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, clamp, mix  # noqa: E402
from new_york_harbor import words, y  # noqa: E402

YARD = 0.9144


class Bowl(Park):
    """A stadium round its own middle: its outside wall and the edge of its field by angle."""

    def __init__(self, k):
        self.k, self.c = k, (0.0, 0.0)

    def outer(self, a):
        # Its ends are one great circle's, its long sides a flatter one's; the corners eased.
        s = abs(math.sin(a))
        end, side = 141.0, -273 * s + math.sqrt((273 * s) ** 2 + 75240)
        return -math.log(math.exp(-end * 0.22) + math.exp(-side * 0.22)) / 0.22

    def inner(self, a):
        return (abs(math.cos(a) / 66.5) ** 2.3 + abs(math.sin(a) / 43.5) ** 2.3) ** (-1 / 2.3)

    def frame(self, a, r):
        """A wall across the way out at an angle, facing the field; for whoever looks at it from there, s runs to the right."""
        x, _, z = self.spot(a, r, 0)
        return Frame((x, 0, z), (-math.sin(a), math.cos(a)), (-math.cos(a), -math.sin(a)))


    def wall(self, a, d=0.0):
        """The outside wall itself at an angle, d in front of it; s to the right of whoever stands before it."""
        (x0, _, z0), (x1, _, z1) = (self.spot(a + e, self.outer(a + e), 0) for e in (0.06, -0.06))
        long = math.hypot(x1 - x0, z1 - z0)
        t = ((x1 - x0) / long, (z1 - z0) / long)
        x, _, z = self.spot(a, self.outer(a), 0)
        return Frame((x - t[1] * d, 0, z + t[0] * d), t, (-t[1], t[0]))


def meadowlands_stadium():
    # The stadium of 2010 beside the turnpike: a drum of silver louvres 280 m long with the light coming out between them after dark, four corners cut open on
    # their stairs, three decks of grey seats and a big screen at each corner. Its field is open at both ends to whoever drives in.
    k = Kit()
    P = Bowl(k)
    silver, dark, glow = mat("mj_louvre", 0xC4C8CA, 0.4, 0.25), mat("mj_dark", 0x23282D, 0.35, 0.3), mat("mj_back_beam_a", 0x4E565C, 0.7, 0.1)
    stone, floor, seat = mat("mj_stone", 0x8D8C88, 0.88), mat("mj_concrete", 0xA9A8A2, 0.9), mat("mj_seat", 0x565B62, 0.75)
    rimmed = mat("mj_rim", 0xD5D7D6, 0.6)
    steel, white, room = mat("mj_steel", 0x7C858B, 0.5, 0.4), mat("mj_white", 0xE9EAE8, 0.6), mat("mj_room_door_beam_w", 0x8A7F68, 0.3, 0.1)
    lamp, board = mat("mj_lamp_beam_w", 0xF4F1E2, 0.4), mat("mj_board", 0x14181C, 0.5)
    blue, green, red = mat("mj_blue", 0x1F3F94, 0.7), mat("mj_green", 0x1D6B46, 0.7), mat("mj_red", 0xB8272F, 0.7)
    screen = mat("mj_screen", 0x2B59B8, 0.3, 0.0, 0x2B59B8, 0.7)
    text = mat("mj_text", 0xF5F7FA, 0.3, 0.0, 0xF5F7FA, 0.8)
    out, inn = P.outer, P.inner
    deep = lambda a: out(a) - 10 - inn(a)  # noqa: E731
    at = lambda f, o=0.0: (lambda a: inn(a) + deep(a) * f + o)  # noqa: E731
    rim = lambda o: (lambda a: out(a) - o)  # noqa: E731
    GATES, HALF = [math.radians(14), math.radians(194)], math.radians(3.9)
    CORNERS = [math.radians(d) for d in (46.5, 133.5, 226.5, 313.5)]
    round_ = P.angles(0, TAU, 4)
    arcs = [P.angles(GATES[0] + HALF, GATES[1] - HALF, 4), P.angles(GATES[1] + HALF, GATES[0] + TAU - HALF, 4)]

    # ---- The outside. A storey of stone piers and glass, a ledge, and the louvres in front of a wall that's lit.
    for t in arcs:
        P.ring(dark, t, [(rim(1.6), G - 1.5), (rim(1.6), G + 7.2)])
        for a in t[1:-1]:
            F = P.wall(a, -0.7)
            k.box(stone, (2.1, 8.6, 1.9), (0, G - 1.4, 0), F)
            k.box(room, (6.0, 3.4, 0.2), (-4.7, G + 0.1, -0.7), F)
            k.box(steel, (6.4, 0.5, 1.6), (-4.7, G + 3.7, -0.2), F)
    P.ring(stone, round_, [(rim(1.8), G + 6.9), (rim(-0.9), G + 6.9), (rim(-0.9), G + 7.7), (rim(1.8), G + 7.7)])
    P.ring(floor, round_, [(at(0.42), G + 7.4), (rim(1.8), G + 7.4)])
    P.ring(floor, round_, [(rim(1.8), G + 7.0), (at(0.42), G + 7.0)])
    LOW, HIGH, OPEN = 8.4, 38.6, math.radians(7.5)
    CUT = (10.0, 27.5)
    walls = [P.angles(a + OPEN, b - OPEN, 4) for a, b in zip(CORNERS, CORNERS[1:] + [CORNERS[0] + TAU])]
    P.ring(glow, round_, [(rim(1.7), G + CUT[1]), (rim(1.7), G + HIGH)])
    for t in walls:
        P.ring(glow, t, [(rim(1.7), G + 7.6), (rim(1.7), G + CUT[1])])
    n = 23
    for i in range(n):
        h = mix(LOW, HIGH, i / (n - 1))
        for t in (walls if CUT[0] - 0.8 < h < CUT[1] else [round_]):
            P.ring(silver, t, [(rim(1.2), G + h + 0.18), (rim(0.0), G + h - 0.12), (rim(0.05), G + h - 0.5), (rim(1.2), G + h - 0.28)], 40)
    # The open corners: glass and lit floors, a white stair climbing across each, a banner either side.
    for q, a in enumerate(CORNERS):
        t = P.angles(a - OPEN, a + OPEN, 3)
        P.ring(room, t, [(rim(4.6), G + 7.6), (rim(4.6), G + CUT[1])])
        for h in (10.0, 14.4, 18.8, 23.2, 27.5):
            P.ring(steel, t, [(rim(4.6), G + h), (rim(0.6), G + h), (rim(0.6), G + h + 0.5), (rim(4.6), G + h + 0.5)])
        for e in (-1, 1):
            b = a + e * OPEN
            k.poly(steel, *[P.spot(b, out(b) - o, G + h) for o, h in ((0, CUT[0]), (4.6, CUT[0]), (4.6, CUT[1]), (0, CUT[1]))])
            F = P.wall(b + e * 0.03, 0.2)
            k.box((blue, green, red, blue)[q] if e < 0 else (green, blue, blue, red)[q], (5.2, 17.0, 0.25), (0, G + 9.6, 0), F)
            k.box(white, (5.2, 0.8, 0.3), (0, G + 12.2, 0), F)
        O = P.wall(a, -0.5)
        for i in range(4):
            e, lo = (1 if i % 2 else -1), 10.3 + i * 4.3
            s0, s1 = e * 12.5, -e * 12.5
            for d in (-1.4, -3.0):
                k.poly(white, *[O(s, G + h, d) for s, h in ((s0, lo), (s1, lo + 4.0), (s1, lo + 5.3), (s0, lo + 1.3))])
                k.poly(white, *[O(s, G + h, d) for s, h in ((s0, lo + 1.3), (s1, lo + 5.3), (s1, lo + 4.0), (s0, lo))])
    # The rim: a wall set back over the louvres, brackets of steel leaning out over it, the ring of lights they hold.
    P.ring(rimmed, round_, [(rim(1.0), G + HIGH), (rim(1.0), G + HIGH + 0.5), (rim(3.4), G + HIGH + 0.5), (rim(4.2), G + 45.2), (rim(4.8), G + 45.6), (at(1.0, 0.4), G + 45.6), (at(1.0, 0.4), G + 43.0)])
    for i, a in enumerate(round_[:-1]):
        if i % 2:
            continue
        r, e = out(a), at(1.0, -7.0)(a)
        k.pipe(steel, [P.spot(a, r - 0.9, G + HIGH - 5), P.spot(a, r - 0.4, G + HIGH + 4.5), P.spot(a, r - 4.0, G + 49.6), P.spot(a, e, G + 49.0)], 0.34, 5)
        k.pipe(steel, [P.spot(a, r - 5.0, G + 45.4), P.spot(a, r - 0.5, G + HIGH + 4.4)], 0.22, 4)
        k.pipe(steel, [P.spot(a, r - 9.0, G + 45.4), P.spot(a, e, G + 49.0)], 0.2, 4)
        F = P.frame(a, e - 0.4)
        k.box(board, (7.6, 1.8, 0.4), (0, G + 48.0, -0.3), F)
        for j in range(6):
            k.box(lamp, (0.86, 1.2, 0.08), (mix(-3.2, 3.2, j / 5), G + 48.3, 0.2 - 0.12), F)
    P.ring(steel, round_, [(at(1.0, -7.4), G + 48.8), (at(1.0, -6.2), G + 48.8), (at(1.0, -6.2), G + 49.4), (at(1.0, -7.4), G + 49.4)])

    # ---- Inside: three decks, the suites' lit glass between them, a ribbon of screen along the middle one.
    for t in arcs:
        P.tier(t, at(0, 1.2), at(0.46), G + 1.5, G + 13.0, 10, seat, floor, 0.4, 0.7, 2, blue)
        # (The way in's own walls, on from the seats' ends.)
        for a in (t[0], t[-1]):
            k.poly(floor, *[P.spot(a, r, G + h) for r, h in ((inn(a), -0.4), (out(a) - 1.0, -0.4), (out(a) - 1.0, 7.2), (at(0.2)(a), 7.2), (inn(a), 1.9))])
    P.ring(floor, round_, [(at(0.46), G + 13.0), (at(0.52), G + 13.0)])
    P.ring(room, round_, [(at(0.52), G + 13.0), (at(0.52), G + 16.0)])
    P.tier(round_, at(0.42), at(0.62), G + 16.2, G + 21.8, 5, seat, floor, 1.0, 0.9, 2, screen)
    P.ring(room, round_, [(at(0.62), G + 21.8), (at(0.62), G + 26.4)])
    P.ring(floor, round_, [(at(0.62), G + 26.4), (at(0.55), G + 26.0)])
    GAP = math.radians(9.5)
    for a, b in zip(CORNERS, CORNERS[1:] + [CORNERS[0] + TAU]):
        P.tier(P.angles(a + GAP, b - GAP, 4), at(0.55), at(1.0, 0.4), G + 26.4, G + 44.0, 12, seat, floor, 1.0, 1.2, 2)
    for q, a in enumerate(CORNERS):
        t = P.angles(a - GAP, a + GAP, 3.2)
        P.ring(floor, t, [(at(0.62), G + 26.4), (at(1.0, 0.4), G + 26.4)])
        P.ring(steel, t, [(at(1.0, 0.4), G + 26.4), (at(1.0, 0.4), G + 45.6)])
        F = P.frame(a, at(0.56)(a))
        k.box(board, (36.0, 12.4, 1.4), (0, G + 29.4, -0.8), F)
        k.poly(screen, *[F(s, G + h, 0.0) for s, h in ((-17.4, 30.0), (17.4, 30.0), (17.4, 41.2), (-17.4, 41.2))])
        words(k, text, F, ("NEW YORK", "NEW JERSEY")[q % 2], 0, 33.4, 4.4, 0.08)
        for h in (31.0, 39.6):
            k.poly(text, *[F(s, G + v, 0.06) for s, v in ((-15.6, h), (15.6, h), (15.6, h + 0.5), (-15.6, h + 0.5))])
        for s in (-13, 0, 13):
            k.box(steel, (0.9, 3.4, 0.9), (s, G + 26.2, -1.0), F)

    # ---- The field: 120 yards by 53 and a third, mown in stripes, and all its lines.
    y = G + 0.12
    turf = [mat("mj_turf_%d" % i, c, 0.95) for i, c in enumerate((0x3F7C35, 0x4B8B3F))]
    chalk, post = mat("mj_chalk", 0xF3F4F0, 0.9), mat("mj_post", 0xE9C62E, 0.5)

    def lay(m, x0, z0, x1, z1, up):
        k.poly(m, (x0, y + up, z0), (x0, y + up, z1), (x1, y + up, z1), (x1, y + up, z0))
    P.ring(floor, round_, [(rim(1.7), y - 0.06), (inn, y - 0.06)])
    P.ring(turf[0], round_, [(inn, y), (lambda a: 0.01, y)])
    W = 53.333 * YARD / 2
    for i in range(20):
        lay(turf[i % 2], (i * 5 - 50) * YARD, -W, (i * 5 - 45) * YARD, W, 0.03)
    for e, m in ((-1, blue), (1, green)):
        a, b = sorted((e * 50 * YARD, e * 60 * YARD))
        lay(m, a, -W, b, W, 0.03)
        name = "NEW YORK" if e < 0 else "NEW JERSEY"
        flat_ = lambda s, h, d=0.0, e=e: (e * 55 * YARD + e * (h - G - 2.4), y + 0.07, s * e)  # noqa: E731
        words(k, chalk, flat_, name, 0, 0.0, 4.8, 0.0)
        # The goal, on one bent post behind the line.
        g = e * 60 * YARD
        k.pipe(post, [(g + e * 2.2, y, 0), (g + e * 2.2, y + 1.6, 0), (g + e * 1.4, y + 2.8, 0), (g, y + 3.05, 0)], 0.17, 8)
        k.pipe(post, [(g, y + 3.05, -2.82), (g, y + 3.05, 2.82)], 0.1, 6)
        for s in (-2.82, 2.82):
            k.pipe(post, [(g, y + 3.0, s), (g, y + 13.7, s)], 0.07, 6)
    for i in range(21):
        x = (i * 5 - 50) * YARD
        lay(chalk, x - 0.11, -W, x + 0.11, W, 0.06)
    for i in range(1, 100):
        if i % 5:
            for z in (-W + 0.5, -2.82, 2.82, W - 0.5):
                lay(chalk, (i - 50) * YARD - 0.06, z - 0.32, (i - 50) * YARD + 0.06, z + 0.32, 0.06)
    edge = 60 * YARD
    for z0, z1 in ((-W - 1.8, -W), (W, W + 1.8)):
        lay(chalk, -edge - 1.8, z0, edge + 1.8, z1, 0.05)
    for x0, x1 in ((-edge - 1.8, -edge), (edge, edge + 1.8)):
        lay(chalk, x0, -W, x1, W, 0.05)
    # (Its numbers: bars, seven to a figure.)
    BARS = {0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd"}
    for i in range(1, 10):
        tens = min(i, 10 - i)
        for e in (-1, 1):
            for j, d in ((-1, tens), (1, 0)):
                cx, cz = (i * 10 - 50) * YARD + e * j * 0.95, e * (W - 9.2)
                for bar in BARS[d]:
                    u0, v0, u1, v1 = {"a": (-0.55, 1.55, 0.55, 1.85), "d": (-0.55, 0, 0.55, 0.3), "g": (-0.55, 0.78, 0.55, 1.08), "f": (-0.55, 0.93, -0.25, 1.85), "b": (0.25, 0.93, 0.55, 1.85), "e": (-0.55, 0, -0.25, 0.93), "c": (0.25, 0, 0.55, 0.93)}[bar]
                    a, b = sorted((cx + e * u0, cx + e * u1))
                    c, f = sorted((cz - e * v0, cz - e * v1))
                    lay(chalk, a, c, b, f, 0.07)
    return k.node("meadowlands-stadium", 14.0, 0.5, 10, True, True)


def run(p, q):
    """A straight wall from p to q ( x, z ), seen from the side where p is on the left: its frame, s from 0 at p, and how long it is."""
    dx, dz = q[0] - p[0], q[1] - p[1]
    long = math.hypot(dx, dz)
    return Frame((p[0], 0, p[1]), (dx / long, dz / long), (-dz / long, dx / long)), long


def prism(k, m, roof, ring, y0, y1, skip=(), lip=0.5):
    """A plain block on a ring of corners ( as `run` goes round it ), with a low edge round its roof."""
    for i, p in enumerate(ring):
        q = ring[(i + 1) % len(ring)]
        F, long = run(p, q)
        if i not in skip:
            k.poly(m, F(0, y0), F(long, y0), F(long, y1 + lip), F(0, y1 + lip))
        k.poly(m, F(0, y1 + lip, -0.3), F(long, y1 + lip, -0.3), F(long, y1, -0.3), F(0, y1, -0.3))
        k.poly(m, F(0, y1 + lip), F(long, y1 + lip), F(long, y1 + lip, -0.3), F(0, y1 + lip, -0.3))
    k.poly(roof, *[(x, y1, z) for x, z in ring])


def beam(k, m, F, a, b, high, d0, d1):
    """A sloping bar along a wall from a to b ( s, y ), `high` tall, from d0 out to d1."""
    (s0, y0), (s1, y1) = a, b
    k.poly(m, F(s0, y0, d1), F(s1, y1, d1), F(s1, y1 + high, d1), F(s0, y0 + high, d1))
    k.poly(m, F(s0, y0 + high, d1), F(s1, y1 + high, d1), F(s1, y1 + high, d0), F(s0, y0 + high, d0))
    k.poly(m, F(s0, y0, d0), F(s1, y1, d0), F(s1, y1, d1), F(s0, y0, d1))
    k.poly(m, F(s0, y0, d0), F(s0, y0, d1), F(s0, y0 + high, d1), F(s0, y0 + high, d0))
    k.poly(m, F(s1, y1, d1), F(s1, y1, d0), F(s1, y1 + high, d0), F(s1, y1 + high, d1))


def pyramid(k, m, x, z, y, r, high, turn=0.0):
    at = [(x + r * 1.414 * math.cos(turn + TAU * (i + 0.5) / 4), y, z + r * 1.414 * math.sin(turn + TAU * (i + 0.5) / 4)) for i in range(4)]
    for i in range(4):
        k.poly(m, at[(i + 1) % 4], at[i], (x, y + high, z))


def hoboken_terminal():
    # The rail and ferry terminal of 1907 over the Hudson, all in copper gone green: six great arches the ferries come in under, five gabled windows on
    # the land side, a waiting room, a clock tower 69 m tall and the low roofs over eighteen tracks. x is east here, z south, from a spot in its middle.
    k = Kit()
    green, pale, dark = mat("hb_copper", 0x5C9E88, 0.7), mat("hb_verdigris", 0x86BBA4, 0.72), mat("hb_bronze", 0x3F4239, 0.6, 0.15)
    ribs, brick, roof = mat("hb_ribs", 0x5E6A5A, 0.6, 0.1), mat("hb_brick", 0x633A31, 0.88), mat("hb_roof", 0x4B5050, 0.92)
    glass, red, pane = mat("hb_glass_beam_w", 0x6E6A55, 0.25, 0.1), mat("hb_sash", 0x7A2F2A, 0.6), mat("hb_pane", 0x27323A, 0.2, 0.2)
    tan, stone, dim = mat("hb_tan", 0xB9A98C, 0.9), mat("hb_stone", 0xA6A296, 0.9), mat("hb_inside", 0x1C1E1C, 0.95)
    shaft, trim = mat("hb_shaft", 0x665249, 0.75), mat("hb_shafttrim", 0x806A5D, 0.75)
    gold, neon = mat("hb_gold", 0xE3B352, 0.4, 0.2, 0xE3A83C, 0.5), mat("hb_neon", 0xE8402E, 0.4, 0.0, 0xFF3A22, 0.9)
    clock, hand = mat("hb_clock_beam_w", 0xF4EBCF, 0.5), mat("hb_hand", 0x17181A, 0.6)
    white, wood = mat("hb_canvas", 0xE9EAE6, 0.75), mat("hb_piles", 0x4A3D31, 0.95)
    bulb = mat("hb_bulb_beam_w", 0xFFE3A6, 0.4)
    L0, L1 = (4.2, -34.8), (54.8, -119.8)
    R = [(55.2, 29.1), (79.1, -15.1), (98.1, -57.6), (113.8, -102.6)]

    # ---- The river front: three stretches of two arches, a turret where they meet.
    TOP = 11.6
    for i in range(3):
        F, long = run(R[i], R[i + 1])
        half = 9.6
        for j in range(2):
            s0, s1 = long * j / 2, long * (j + 1) / 2
            m = (s0 + s1) / 2
            k.arch(dark, F, s0, s1, y(-4.0), y(TOP), m, half, y(2.6), y(-4.0), 2.2, 18, (0.9, 0.35), None, True, None, 0.56)
            # (The lattice of its arch, a row of bulbs over it.)
            for q in range(19):
                a = math.pi * (q + 0.5) / 19
                k.ball(bulb, 0.1, F(m - (half + 1.25) * math.cos(a), y(2.6) + (half * 0.56 + 1.25) * math.sin(a), 0.1), (1, 1, 1), 5, 3)
            for e in (-1, 1):
                for q in range(3):
                    s = m + e * (half - 0.4 - q * 1.5)
                    top = y(2.6) + half * 0.56 * math.sqrt(max(0.0, 1 - ((s - m) / half) ** 2))
                    k.box(ribs, (0.35, y(TOP - 0.6) - top - 0.95, 0.3), (s, top + 0.95, 0.1), F)
            # A boat's covered landing under it: a white canvas vault on a barge between piles.
            if i * 2 + j != 5:
                rows = [[F(m + 3.6 * math.cos(math.pi * u / 8), y(2.4) + 2.4 * math.sin(math.pi * u / 8), d) for d in (-17, 5.5)] for u in range(9)]
                k.grid(white, rows)
                k.grid(white, [r[::-1] for r in rows])
                k.box(stone, (8.4, 3.4, 23.0), (m, y(-3.4), -5.5), F)
                for d in (-10, -3, 5):
                    for e in (-1, 1):
                        k.pipe(ribs, [F(m + e * 3.6, y(0), d), F(m + e * 3.6, y(2.5), d)], 0.09, 4)
                for e in (-1, 1):
                    for q in range(3):
                        k.pipe(wood, [F(m + e * (5.1 + q * 0.75), y(-4), 6.4 + (q % 2) * 0.6), F(m + e * (5.1 + q * 0.75), y(2.2), 6.4 + (q % 2) * 0.6)], 0.32, 6)
        for s in (0, long / 2, long):
            wide = 2.6 if s in (0, long) else 2.0
            k.box(green, (wide, TOP + 4.0, 0.9), (s, y(-4), 0.35), F)
            for h in (2.4, 5.6, 8.6):
                k.box(pale, (wide - 0.9, 1.9, 0.16), (s, y(h), 0.86), F)
        k.cornice(green, F, -0.4, long + 0.4, [(0, y(TOP - 2.3)), (0.5, y(TOP - 2.0)), (0.5, y(TOP - 1.7)), (0.25, y(TOP - 1.6)), (0.25, y(TOP - 0.5)), (0.9, y(TOP - 0.2)), (0.9, y(TOP + 0.3)), (-2.2, y(TOP + 0.3))])
        for q in range(round(long / 1.5)):
            k.ball(bulb, 0.1, F((q + 0.5) * 1.5, y(TOP - 1.0), 0.32), (1, 1, 1), 5, 3)
        for q in range(round(long / 2.4) + 1):
            k.pipe(ribs, [F(q * 2.4, y(TOP + 0.3), -0.4), F(q * 2.4, y(TOP + 1.3), -0.4)], 0.06, 4, None, False)
        k.pipe(ribs, [F(0, y(TOP + 1.3), -0.4), F(long, y(TOP + 1.3), -0.4)], 0.07, 4)
        if i == 1:
            words(k, neon, F, "HOBOKEN", long / 2, TOP + 1.2, 4.6, 0.25, 0.42)
            for h in (1.6, 3.4, 5.4):
                k.pipe(ribs, [F(3, y(TOP + h), 0.05), F(long - 3, y(TOP + h), 0.05)], 0.08, 4)
            for q in range(12):
                s = mix(4, long - 4, q / 11)
                k.pipe(ribs, [F(s, y(TOP + 0.3), 0.05), F(s, y(TOP + 5.6), 0.05)], 0.08, 4)
                k.pipe(ribs, [F(s, y(TOP + 0.3), -3.0), F(s, y(TOP + 4.6), 0.0)], 0.07, 4)
    for i, (x, z) in enumerate(R):
        k.box(green, (3.4, 3.0, 3.4), (x, y(TOP + 0.2), z))
        k.box(pale, (4.0, 0.4, 4.0), (x, y(TOP + 3.2), z))
        if i in (1, 2):
            k.turned(green, [(1.35, y(TOP + 3.6)), (1.35, y(TOP + 5.2)), (1.7, y(TOP + 5.3)), (1.55, y(TOP + 5.7)), (1.1, y(TOP + 6.6)), (0.35, y(TOP + 7.2)), (0.3, y(TOP + 7.8)), (0.0, y(TOP + 8.0))], 12, (x, 0, z))
            k.pipe(ribs, [(x, y(TOP + 7.8), z), (x, y(TOP + 14.5), z)], 0.09, 5, 0.04)
        else:
            k.turned(green, [(1.2, y(TOP + 3.6)), (0.9, y(TOP + 4.1)), (1.5, y(TOP + 5.0)), (1.6, y(TOP + 5.6)), (0.0, y(TOP + 6.0))], 10, (x, 0, z))
    # Its slips are open right through to a lit wall; the roof over them with its white skylights, and the hall standing out of it.
    inner = [(mix(p[0], q[0], 0.42), mix(p[1], q[1], 0.42)) for p, q in zip(R, [(4.2 + 24, -34.8 + 22), (21, -63), (38, -91), L1])]
    for p, q in zip(inner, inner[1:]):
        F, long = run(p, q)
        k.facade(dim, glass, F, 0, long, y(0), y(6.2), 10, 1, (0.16, 0.22), 0.3)
        k.poly(dim, F(0, y(6.2)), F(long, y(6.2)), F(long, y(TOP)), F(0, y(TOP)))
        k.poly(stone, F(0, y(0)), F(0, y(0), 6), F(long, y(0), 6), F(long, y(0)))
        k.poly(stone, F(0, y(0), 6), F(0, y(-4), 6), F(long, y(-4), 6), F(long, y(0), 6))
    ring = [L0] + R + [L1]
    k.poly(roof, *[(x, y(TOP + 0.2), z) for x, z in ring])
    k.poly(dim, *[(x, y(TOP - 0.4), z) for x, z in ring[::-1]])
    for t in (0.1, 0.28, 0.44, 0.6, 0.76, 0.92):
        i = min(2, int(t * 3))
        f = t * 3 - i
        x, z = mix(R[i][0], R[i + 1][0], f), mix(R[i][1], R[i + 1][1], f)
        pyramid(k, white, x - 11, z - 5, y(TOP + 0.25), 2.6, 1.9, 0.54)
    F, long = run(R[3], L1)
    k.poly(tan, F(0, y(-4)), F(long, y(-4)), F(long, y(TOP + 0.3)), F(0, y(TOP + 0.3)))
    k.cornice(tan, F, 0, long, [(0, y(TOP - 0.6)), (0.35, y(TOP - 0.4)), (0.35, y(TOP + 0.4)), (-0.4, y(TOP + 0.4))])
    for q in range(8):
        k.box(pane, (1.9, 2.4, 0.12), (6 + q * 7.2, y(2.2), 0.0), F)
        k.box(stone, (2.3, 0.25, 0.3), (6 + q * 7.2, y(1.9), 0.05), F)

    # ---- The land side: a porch the whole way, and over it five gables with an arched window in each.
    F, long = run(L1, L0)
    n, W = 5, long / 5
    k.poly(brick, F(0, y(-1)), F(long, y(-1)), F(long, y(5.2)), F(0, y(5.2)))
    for q in range(20):
        s = (q + 0.5) * long / 20
        k.box(green, (3.3, 3.7, 0.2), (s, y(0), 0.02), F)
        k.box(glass if q % 3 else pane, (2.8, 2.9, 0.1), (s, y(0.5), 0.12), F)
        for e in (-0.47, 0.47):
            k.box(red, (0.12, 2.9, 0.1), (s + e, y(0.5), 0.2), F)
    k.cornice(green, F, -0.4, long + 0.4, [(0, y(4.5)), (5.4, y(4.2)), (5.6, y(4.25)), (5.6, y(4.7)), (0, y(5.4))])
    for q in range(16):
        s = 0.8 + q * (long - 1.6) / 15
        k.pipe(dark, [F(s, y(-1), 5.0), F(s, y(4.3), 5.0)], 0.14, 6)
        for e in (-1, 1):
            k.pipe(dark, [F(s, y(3.0), 5.0), F(s + e * 1.2, y(4.25), 5.0)], 0.07, 4)
    for j in range(n):
        s0, s1, m = j * W, (j + 1) * W, (j + 0.5) * W
        half = 6.6
        k.arch(green, F, s0, s1, y(5.0), y(10.2), m, half, y(6.6), y(5.6), 0.7, 16, (0.55, 0.28), glass, False, pale, 0.5)
        k.poly(green, F(s0, y(10.2)), F(s1, y(10.2)), F(m, y(14.4)))
        for e in (-1, 1):
            a, b = (m + e * W / 2, 10.0), (m, 14.35)
            if e > 0:
                a, b = b, a
            beam(k, pale, F, (a[0], y(a[1])), (b[0], y(b[1])), 0.75, -1.4, 0.95)
            beam(k, green, F, (a[0], y(a[1] - 0.8)), (b[0], y(b[1] - 0.8)), 0.8, 0.0, 0.45)
            for q in range(1, 5):
                t = q / 5.2
                k.box(pale, (0.4, 0.45, 0.8), (m + e * W / 2 * (1 - t), y(mix(9.6, 13.9, t)), 0.35), F)
        # (Its bars, the fan of ironwork in its head.)
        for q in range(-6, 7):
            s = m + q * 0.98
            top = y(6.6) + half * 0.5 * math.sqrt(max(0.0, 1 - (q * 0.98 / half) ** 2))
            k.box(red, (0.34 if q % 3 == 0 else 0.12, top - y(5.6), 0.14), (s, y(5.6), -0.6), F)
        k.box(red, (2 * half, 0.2, 0.16), (m, y(7.1), -0.6), F)
        rows = [[F(m + (r * math.cos(math.pi * u / 14)), y(8.2) + (r - 3.2) * math.sin(math.pi * u / 14) * 0.9 + 0.35 * math.sin(math.pi * u / 14), -0.5) for u in range(15)] for r in (3.2, 3.6)]
        k.grid(pale, rows[::-1])
        k.ball(pale, 0.7, F(m, y(12.4), 0.1), (1, 1, 0.4), 10, 6)
        for q in range(8):
            a = TAU * q / 8
            k.box(pale, (0.16, 0.5, 0.12), (m + math.cos(a) * 1.05, y(12.15) + math.sin(a) * 0.85, 0.05), F)
    for j in range(n + 1):
        s = clamp(j * W, 0.7, long - 0.7)
        k.box(green, (2.0, 6.6, 1.5), (s, y(5.2), 0.5), F)
        k.box(pale, (1.1, 3.9, 0.2), (s, y(6.0), 1.3), F)
        k.box(pale, (2.5, 0.4, 2.0), (s, y(11.8), 0.5), F)
        k.box(green, (1.7, 1.5, 1.4), (s, y(12.2), 0.5), F)
        k.box(pale, (2.2, 0.35, 1.8), (s, y(13.7), 0.5), F)
        k.ball(green, 0.75, F(s, y(14.3), 0.5), (1, 0.8, 1), 8, 5)
    # The hall's own upper wall behind the gables, in ribbed copper, and its row of skylights.
    B0, B1 = F(0.0, 0, -8.5), F(long, 0, -8.5)
    C0, C1 = F(0.0, 0, -25.0), F(long, 0, -25.0)
    prism(k, green, roof, [(p[0], p[2]) for p in (B0, B1, C1, C0)], y(TOP), y(16.0), (), 0.35)
    G2, _ = run((B0[0], B0[2]), (B1[0], B1[2]))
    for q in range(66):
        k.box(pale, (0.18, 4.2, 0.14), (0.75 + q * long / 66, y(TOP + 0.1), 0.05), G2)
    for q in range(7):
        x, _, z = F((q + 0.5) * long / 7, 0, -16.7)
        pyramid(k, pale, x, z, y(16.05), 2.9, 2.0, 2.1)
    k.poly(roof, F(0, y(TOP + 0.25), 0), F(long, y(TOP + 0.25), 0), F(long, y(TOP + 0.25), -8.5), F(0, y(TOP + 0.25), -8.5))

    # ---- The waiting room: its copper front to the square, the brick hall behind, the lower wings toward the tracks and the river.
    prism(k, green, roof, [(-22.5, -34.8), (-22.5, 48.6), (14.4, 48.1), (14.4, 38.6), (26.4, 39.1), (25.5, 44.6), (34.8, 49.9), (47.9, 25), (55.2, 29.1), (4.2, -34.8)], y(-4), y(8.4), (8, 9))
    for p, q, c in (((-22.5, 48.6), (14.4, 48.1), 9), ((25.5, 44.6), (34.8, 49.9), 3), ((34.8, 49.9), (47.9, 25), 7), ((14.4, 38.6), (26.4, 39.1), 3), ((47.9, 25), (55.2, 29.1), 2)):
        E, w = run(p, q)
        for h, tall in ((0.7, 3.2), (5.0, 2.4)):
            for i in range(c):
                s = (i + 0.5) * w / c
                k.box(pane, (w / c * 0.62, tall, 0.12), (s, y(h), 0.02), E)
                k.box(pale, (w / c * 0.72, 0.22, 0.3), (s, y(h + tall), 0.08), E)
                k.box(pale, (0.12, tall, 0.12), (s, y(h), 0.1), E)
        k.cornice(pale, E, -0.2, w + 0.2, [(0, y(4.2)), (0.3, y(4.3)), (0.3, y(4.6)), (0, y(4.7))], False)
        k.cornice(pale, E, -0.3, w + 0.3, [(0, y(7.9)), (0.55, y(8.2)), (0.55, y(8.7)), (-0.3, y(9.0))], False)
    k.box(green, (7.0, 2.6, 7.0), (36.5, y(8.4), 37.6))
    k.turned(green, [(4.4, y(11.0)), (4.0, y(11.6)), (2.6, y(13.0)), (0.9, y(13.8)), (0.7, y(14.8)), (0.0, y(15.4))], 12, (36.5, 0, 37.6))
    k.pipe(ribs, [(36.5, y(15.2), 37.6), (36.5, y(21), 37.6)], 0.08, 4)
    F, long = run((4.2, -34.8), (-22.5, -34.8))
    k.poly(green, F(0, y(-1), 0.02), F(long, y(-1), 0.02), F(long, y(12.6), 0.02), F(0, y(12.6), 0.02))
    for p, q in (((4.2, -21), (4.2, -34.8)), ((-22.5, -34.8), (-22.5, -21)), ((-22.5, -21), (4.2, -21))):
        E, w = run(p, q)
        k.poly(green, E(0, y(8)), E(w, y(8)), E(w, y(12.6)), E(0, y(12.6)))
    k.poly(roof, (-22.5, y(12.0), -34.8), (-22.5, y(12.0), -21), (4.2, y(12.0), -21), (4.2, y(12.0), -34.8))
    for q in range(3):
        s = long * (q + 0.5) / 3
        k.box(glass, (4.3, 5.2, 0.12), (s, y(5.4), 0.05), F)
        k.box(pale, (5.1, 0.4, 0.5), (s, y(10.6), 0.2), F)
        for e in range(-2, 3):
            k.box(red, (0.14, 5.2, 0.1), (s + e * 0.86, y(5.4), 0.13), F)
        for h in (7.1, 8.8):
            k.box(red, (4.3, 0.14, 0.1), (s, y(h), 0.13), F)
        k.box(glass, (4.3, 3.2, 0.1), (s, y(0.2), 0.08), F)
        for e in (-1.4, 0, 1.4):
            k.box(red, (0.2, 3.2, 0.1), (s + e, y(0.2), 0.16), F)
    for s in (0.9, long / 3 - 1.1, long / 3 + 1.1, long * 2 / 3 - 1.1, long * 2 / 3 + 1.1, long - 0.9):
        k.box(pale, (1.15, 6.0, 0.7), (s, y(5.0), 0.3), F)
        k.box(green, (1.5, 0.6, 1.0), (s, y(11.0), 0.35), F)
    k.cornice(green, F, -0.5, long + 0.5, [(0, y(11.0)), (0.6, y(11.1)), (0.6, y(12.3)), (1.3, y(12.6)), (1.3, y(13.0)), (-0.4, y(13.2)), (-0.4, y(12.0))])
    words(k, gold, F, "HOBOKEN", long / 2, 11.35, 0.8, 0.64, 0.3)
    k.box(green, (9.4, 1.7, 0.9), (long / 2, y(13.1), -0.1), F)
    k.arch(green, F, long / 2 - 3.6, long / 2 + 3.6, y(14.6), y(17.2), long / 2, 1.2, y(15.3), y(14.8), 0.5, 10, (0.3, 0.15), pale)
    for e in (-1, 1):
        k.ball(green, 0.8, F(long / 2 + e * 4.1, y(15.3), -0.1), (1, 1, 1), 8, 6)
        k.pipe(ribs, [F(long / 2 + e * 11.5, y(13), -0.3), F(long / 2 + e * 11.5, y(19.5), -0.3)], 0.07, 4)
    k.cornice(green, F, -3.6, long + 5.4, [(0, y(4.5)), (5.4, y(4.2)), (5.6, y(4.25)), (5.6, y(4.7)), (0, y(5.4))])
    for q in range(6):
        k.pipe(dark, [F(q * long / 5, y(-1), 5.0), F(q * long / 5, y(4.3), 5.0)], 0.14, 6)
    # (The brick hall: gables to the river and the tracks, a long skylight on its ridge.)
    X0, X1, Z0, Z1 = -22.5, 7.3, -21.0, 9.8
    ZM = (Z0 + Z1) / 2
    for p, q, gable in (((X1, Z0), (X0, Z0), 0), ((X0, Z0), (X0, Z1), 1), ((X0, Z1), (X1, Z1), 0), ((X1, Z1), (X1, Z0), 1)):
        E, w = run(p, q)
        k.poly(brick, *[E(s, y(h)) for s, h in ((0, 7), (w, 7), (w, 14.6), *(((w / 2, 19.0),) if gable else ()), (0, 14.6))])
        for i in range(5):
            s = (i + 0.5) * w / 5
            if i == 2:
                k.arch(brick, E, s - 3.2, s + 3.2, y(8.6), y(14.2), s, 1.9, y(11.6), y(9.0), 0.35, 12, (0.5, 0.2), pane)
                k.box(green, (0.14, 4.2, 0.1), (s, y(9.0), -0.2), E)
            else:
                k.box(pane, (2.4, 3.4, 0.12), (s, y(9.4), 0.02), E)
                k.box(green, (2.8, 0.3, 0.3), (s, y(12.8), 0.1), E)
                k.box(green, (0.12, 3.4, 0.1), (s, y(9.4), 0.1), E)
        if gable:
            for a, b in (((-0.6, 14.4), (w / 2, 19.0)), ((w / 2, 19.0), (w + 0.6, 14.4))):
                beam(k, green, E, (a[0], y(a[1])), (b[0], y(b[1])), 0.55, -0.5, 0.7)
        k.cornice(green, E, -0.6, w + 0.6, [(0, y(13.9)), (0.7, y(14.2)), (0.7, y(14.7)), (0, y(14.8))])
    for z in (Z0 - 0.7, Z1 + 0.7):
        a, b = (X0 - 0.6, y(14.75), z), (X1 + 0.6, y(14.75), z)
        c, d = (X1 + 0.6, y(19.45), ZM), (X0 - 0.6, y(19.45), ZM)
        k.poly(green, *((a, d, c, b) if z < ZM else (a, b, c, d)))
    k.box(pale, (13.0, 1.3, 5.0), ((X0 + X1) / 2, y(18.3), ZM))
    k.box(pane, (12.4, 0.2, 4.4), ((X0 + X1) / 2, y(19.6), ZM))
    # The offices over the tracks' end.
    prism(k, tan, roof, [(-42, -66), (-42, -34.8), (-22.5, -34.8), (-22.5, -66)], y(-1), y(11.8))
    for p, q, c in (((-22.5, -66), (-42, -66), 6), ((-42, -66), (-42, -34.8), 9), ((-22.5, -34.8), (-22.5, -66), 9)):
        E, w = run(p, q)
        for h in (0.8, 4.6, 8.2):
            for i in range(c):
                k.box(pane, (1.7, 2.1, 0.12), ((i + 0.5) * w / c, y(h), 0.02), E)
                k.box(stone, (2.1, 0.22, 0.24), ((i + 0.5) * w / c, y(h - 0.22), 0.06), E)

    # ---- The clock tower.
    cx, cz, w = 12.6, -13.0, 4.2
    for ax, az in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        at_ = lambda r, ax=ax, az=az: Frame((cx + ax * r, 0, cz + az * r), (az, -ax), (ax, az))  # noqa: E731
        E = at_(w)
        k.poly(shaft, E(-w, y(0)), E(w, y(0)), E(w, y(42.0)), E(-w, y(42.0)))
        for e in (-1, 1):
            k.box(trim, (1.15, 33.5, 0.45), (e * (w - 0.55), y(8.4), 0.12), E)
        for s in (-2.05, 0, 2.05):
            for q in range(14):
                k.box(pane, (1.05, 1.5, 0.1), (s, y(9.4 + q * 2.2), 0.04), E)
                k.box(trim, (1.35, 0.4, 0.22), (s, y(10.95 + q * 2.2), 0.06), E)
        for s in (-1.05, 1.05):
            k.box(trim, (0.5, 31.5, 0.3), (s, y(8.8), 0.08), E)
        for q, c in enumerate("HOBOKEN"):
            words(k, gold, at_(w + 0.32), c, 0, 35.6 - q * 2.9, 1.7)
        # Where its clock is, a little wider: a face in a square of its own between corner posts.
        r = w + 0.35
        E = at_(r)
        k.poly(shaft, E(-r, y(42.0)), E(r, y(42.0)), E(r, y(50.0)), E(-r, y(50.0)))
        k.cornice(trim, E, -r - 0.6, r + 0.6, [(-0.4, y(41.2)), (0.55, y(41.9)), (0.55, y(42.5)), (0, y(42.7))], False)
        k.cornice(trim, E, -r - 0.9, r + 0.9, [(0, y(48.9)), (0.9, y(49.6)), (0.9, y(50.3)), (-2.0, y(50.9))], False)
        for e in (-1, 1):
            k.box(trim, (1.3, 6.4, 0.5), (e * (r - 0.6), y(42.6), 0.2), E)
            k.ball(trim, 0.5, E(e * (r - 0.4), y(51.0), 0.2), (1, 1.5, 1), 8, 6)
        disc = [E(1.95 * math.cos(TAU * i / 28), y(45.9) + 1.95 * math.sin(TAU * i / 28), 0.3) for i in range(28)]
        k.poly(clock, *disc)
        k.grid(trim, [[E(rr * math.cos(TAU * i / 28), y(45.9) + rr * math.sin(TAU * i / 28), d) for i in range(28)] for rr, d in ((1.9, 0.32), (1.95, 0.6), (2.35, 0.6), (2.4, 0.0))], True, 30)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(hand, [E(1.45 * math.sin(a), y(45.9) + 1.45 * math.cos(a), 0.34), E(1.75 * math.sin(a), y(45.9) + 1.75 * math.cos(a), 0.34)], 0.06 if i % 3 else 0.1, 4)
        for a, long_, thick in ((math.radians(305), 1.0, 0.1), (math.radians(60), 1.5, 0.07)):
            k.pipe(hand, [E(0, y(45.9), 0.38), E(long_ * math.sin(a), y(45.9) + long_ * math.cos(a), 0.38)], thick, 4)
        # The belfry, open on every side, and its roof's eave.
        r = 3.25
        E = at_(r)
        for s in (-1.45, 1.45):
            k.arch(shaft, E, s - 1.45, s + 1.45, y(50.6), y(56.2), s, 0.85, y(54.2), y(51.6), 0.7, 8, (0.22, 0.12), None, True)
        k.cornice(trim, E, -r - 0.9, r + 0.9, [(0, y(55.7)), (0.8, y(56.3)), (0.8, y(56.8)), (0, y(56.9))], False)
        k.poly(shaft, E(-r - 0.75, y(56.8), 0.75), E(r + 0.75, y(56.8), 0.75), (cx, y(64.2), cz))
        k.poly(trim, E(-0.9, y(57.9), -0.05), E(0.9, y(57.9), -0.05), E(0, y(60.0), -1.0))
    k.box(shaft, (7.6, 0.3, 7.6), (cx, y(50.4), cz))
    k.box(dim, (6.2, 0.3, 6.2), (cx, y(56.0), cz))
    k.box(bulb, (1.0, 0.5, 1.0), (cx, y(50.75), cz))
    k.pipe(trim, [(cx, y(63.6), cz), (cx, y(69.0), cz)], 0.13, 6, 0.05)
    k.ball(trim, 0.4, (cx, y(64.4), cz), (1, 1, 1), 8, 6)

    # ---- The low roofs over the tracks: thirteen vaults with a slot along each for the engines' smoke, on rows of iron columns.
    W0, W1, N0, S0, n = -221.0, -22.5, -53.4, 51.6, 13
    bay = (S0 - N0) / n
    concrete, bed, rail = mat("hb_platform", 0xB2AEA3, 0.92), mat("hb_bed", 0x5B5750, 0.95), mat("hb_rail", 0x8B8D8F, 0.4, 0.6)
    yellow, coach, band = mat("hb_edge", 0xD9B23A, 0.8), mat("hb_coach", 0xB9BEC0, 0.35, 0.45), mat("hb_coachglass", 0x1E252B, 0.2, 0.2)
    k.poly(bed, (W0, y(0.02), N0), (W0, y(0.02), S0), (W1, y(0.02), S0), (W1, y(0.02), N0))
    for i in range(n):
        z0, z1 = N0 + i * bay, N0 + (i + 1) * bay
        zm = (z0 + z1) / 2
        half = [(z0, 4.9), (z0 + 1.2, 5.25), (zm - 1.6, 5.75), (zm - 0.75, 5.8), (zm - 0.75, 6.5), (zm - 0.95, 6.5), (zm - 0.95, 6.02), (zm - 1.7, 5.98), (z0 + 1.2, 5.5), (z0, 5.15)]
        for e in (1, -1):
            line = [(z if e > 0 else 2 * zm - z, h) for z, h in half]
            m = [[(x, y(h), z) for z, h in line] for x in (W0, W1)]
            k.grid(concrete, m if e > 0 else m[::-1], False, 25)
            k.poly(green, *[(W0, y(h), z) for z, h in (line if e > 0 else line[::-1])])
        for q in range(12):
            x = mix(W0 + 9, W1 - 9, q / 11)
            for e in (-1, 1):
                k.box(pane, (11.0, 0.1, 1.5), (x, y(5.62 + 0.05), zm + e * 2.05))
        for e in (-1, 1):
            k.box(rail, (W1 - W0 - 6, 0.17, 0.09), ((W0 + W1) / 2 - 3, y(0.05), zm + e * 0.72))
    for i in range(n + 1):
        z = N0 + i * bay
        for x0, x1 in ((W0 + 2, W1),):
            k.box(concrete, (x1 - x0, 1.05, bay - 3.5), ((x0 + x1) / 2, y(0), z))
            for e in (-1, 1):
                k.box(yellow, (x1 - x0, 0.05, 0.55), ((x0 + x1) / 2, y(1.04), z + e * ((bay - 3.5) / 2 - 0.28)))
        for q in range(22):
            x = W0 + 4 + q * 9.05
            k.pipe(green, [(x, y(1.0), z), (x, y(4.95), z)], 0.17, 5, None, False)
            if i in (0, n) or q in (0, 1, 2):
                for e in (-1, 1):
                    k.pipe(green, [(x, y(3.7), z), (x + e * 1.4, y(4.9), z)], 0.08, 4, None, False)
    k.cornice(green, Frame((W0, 0, 0), (0, 1), (-1, 0)), N0, S0, [(0, y(4.7)), (0.25, y(4.8)), (0.25, y(5.4)), (0, y(5.5))])
    for i, first, cars in ((1, 0.3, 5), (3, 2.0, 5), (4, -1.0, 6), (7, 1.0, 5), (9, 0.0, 6), (11, 2.4, 4)):
        z = N0 + (i + 0.5) * bay
        for q in range(cars):
            x = W1 - 18 - first * 3 - q * 26.2
            k.box(coach, (25.4, 3.0, 2.95), (x, y(1.0), z))
            k.box(coach, (25.0, 0.45, 2.3), (x, y(4.0), z))
            k.box(band, (22.6, 0.95, 3.0), (x, y(2.4), z))
            k.box(band, (24.6, 0.8, 2.3), (x, y(0.25), z))
    return k.node("hoboken-terminal", 10.0, 0.5, 10, True, True)
