"""Brooklyn's Central Library on Grand Army Plaza (1941), shaped like an open book, with its bronze and gold doorway. For City Drive: new-york.py makes it.
Metres, y up, +x along the entry's heading (out of the door, over the plaza), +z to the right of that; from photos anyone may look at.
"""
import math
import os
import random
import sys

from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_harbor import words  # noqa: E402
from new_york_midtown import flat, y  # noqa: E402

# The front is hollow, like a book's open pages: an arc of this radius about a point out on the plaza.
R, CX, HALF, ARC = 38.2, 50.3, 23.2, 24.93


def bend(s, v, d=0.0):
    """The front: s along it to the right as you face it, d out of it."""
    a = s / R
    return CX - (R - d) * math.cos(a), v, -(R - d) * math.sin(a)


def skin(k, m, F, s0, s1, levels, d=0.0, step=2.4):
    """A plain piece of wall, in as many upright strips as the curve needs; a row of points at every level, so what stands on it shades only its foot."""
    n = max(1, round((s1 - s0) / step))
    k.grid(m, [[F(mix(s0, s1, i / n), y(v), d) for i in range(n + 1)] for v in levels], angle=30)


def slot(k, m, F, a, b, foot, head, deep):
    """The four sides of a hole in a wall."""
    for s in (a, b):
        k.poly(m, F(s, y(foot), 0), F(s, y(head), 0), F(s, y(head), -deep), F(s, y(foot), -deep))
    for v in (foot, head):
        k.poly(m, F(a, y(v), 0), F(b, y(v), 0), F(b, y(v), -deep), F(a, y(v), -deep))


def oval(cx, cy, rx, ry, turn=0.0, n=9):
    c, s = math.cos(turn), math.sin(turn)
    return [(cx + rx * math.cos(TAU * i / n) * c - ry * math.sin(TAU * i / n) * s, cy + rx * math.cos(TAU * i / n) * s + ry * math.sin(TAU * i / n) * c) for i in range(n)]


def bar(a, b, w0, w1=None):
    """A limb from a to b with round ends, w0 and w1 wide there."""
    w1 = w0 if w1 is None else w1
    turn = math.atan2(b[1] - a[1], b[0] - a[0])
    return [(p[0] + w / 2 * math.cos(turn + q), p[1] + w / 2 * math.sin(turn + q)) for p, w, qs in ((b, w1, (-1.57, -0.8, 0, 0.8, 1.57)), (a, w0, (1.57, 2.34, 3.14, 3.94, 4.71))) for q in qs]


def star(cx, cy, r, points=8):
    return [[(cx, cy), (cx + r * 0.3 * math.cos(TAU * (i - 0.5) / points), cy + r * 0.3 * math.sin(TAU * (i - 0.5) / points)), (cx + r * math.cos(TAU * i / points), cy + r * math.sin(TAU * i / points)), (cx + r * 0.3 * math.cos(TAU * (i + 0.5) / points), cy + r * 0.3 * math.sin(TAU * (i + 0.5) / points))] for i in range(points)]


# People and things cut out of gold leaf, one unit tall: every piece a flat ring. Our own, after no figure in particular.
def reader():
    return [oval(0, 0.92, 0.06, 0.075), bar((0, 0.84), (0.0, 0.5), 0.2, 0.15), bar((0, 0.5), (0.0, 0.02), 0.17, 0.3), bar((0.08, 0.8), (0.2, 0.66), 0.06), bar((0.2, 0.66), (0.26, 0.75), 0.05), [(0.2, 0.72), (0.36, 0.76), (0.36, 0.88), (0.2, 0.84)], bar((-0.08, 0.8), (-0.13, 0.55), 0.06)]


def walker(lean=0.0):
    return [oval(lean, 0.92, 0.06, 0.075), bar((lean, 0.85), (0.0, 0.5), 0.22, 0.15), bar((0.03, 0.52), (0.13, 0.27), 0.1, 0.08), bar((0.13, 0.27), (0.09, 0.02), 0.08, 0.05), bar((-0.03, 0.52), (-0.09, 0.27), 0.1, 0.08), bar((-0.09, 0.27), (-0.2, 0.04), 0.08, 0.05), bar((lean + 0.09, 0.8), (0.22, 0.6), 0.06), bar((0.22, 0.6), (0.33, 0.7), 0.05), bar((lean - 0.09, 0.8), (-0.21, 0.62), 0.06), bar((-0.21, 0.62), (-0.17, 0.45), 0.05), bar((0.33, 0.25), (0.33, 1.0), 0.02)]


def dancer():
    return [oval(0.02, 0.9, 0.055, 0.07), bar((0.02, 0.83), (-0.02, 0.52), 0.18, 0.13), bar((-0.02, 0.54), (0.17, 0.44), 0.1, 0.08), bar((0.17, 0.44), (0.08, 0.24), 0.08, 0.05), bar((-0.03, 0.53), (-0.07, 0.27), 0.1, 0.08), bar((-0.07, 0.27), (-0.1, 0.0), 0.08, 0.04), bar((0.09, 0.79), (0.24, 0.93), 0.05), bar((-0.05, 0.79), (-0.2, 0.92), 0.05), bar((-0.2, 0.92), (-0.12, 1.04), 0.045)]


def sitter():
    return [oval(0.0, 0.68, 0.075, 0.09), bar((0, 0.58), (-0.05, 0.24), 0.27, 0.22), bar((-0.03, 0.26), (0.22, 0.28), 0.14, 0.11), bar((0.22, 0.29), (0.2, 0.02), 0.11, 0.08), bar((-0.08, 0.24), (-0.16, 0.05), 0.13, 0.1), bar((-0.16, 0.05), (0.03, 0.04), 0.1, 0.07), bar((0.1, 0.52), (0.24, 0.36), 0.08), bar((-0.12, 0.52), (-0.2, 0.32), 0.08)]


def deer():
    return [oval(0, 0.42, 0.24, 0.12, 0.08), bar((0.17, 0.46), (0.31, 0.74), 0.11, 0.07), oval(0.36, 0.77, 0.08, 0.045, -0.35), bar((0.33, 0.8), (0.28, 0.98), 0.025), bar((0.33, 0.8), (0.4, 0.99), 0.025), bar((0.17, 0.37), (0.2, 0.02), 0.06, 0.035), bar((0.12, 0.36), (0.3, 0.16), 0.055, 0.035), bar((-0.17, 0.38), (-0.12, 0.02), 0.07, 0.035), bar((-0.2, 0.4), (-0.3, 0.05), 0.07, 0.035), bar((-0.23, 0.47), (-0.3, 0.52), 0.05, 0.02)]


def bird():
    return [oval(0, 0.5, 0.2, 0.09, 0.3), oval(0.21, 0.61, 0.07, 0.06), bar((0.26, 0.61), (0.36, 0.58), 0.04, 0.01), bar((-0.03, 0.55), (-0.13, 0.95), 0.2, 0.05), bar((-0.17, 0.44), (-0.38, 0.34), 0.08, 0.14)]


def tree():
    return [bar((0, 0), (0.03, 0.5), 0.05, 0.03), bar((0.02, 0.35), (0.2, 0.62), 0.035, 0.02), bar((0.02, 0.45), (-0.16, 0.7), 0.035, 0.02), bar((0.03, 0.5), (0.05, 0.85), 0.03, 0.015), oval(0.22, 0.68, 0.08, 0.05, 0.5, 6), oval(-0.18, 0.76, 0.08, 0.05, -0.5, 6), oval(0.05, 0.92, 0.09, 0.055, 0.2, 6), oval(-0.05, 0.62, 0.06, 0.035, 0.7, 6), oval(0.13, 0.5, 0.06, 0.035, -0.4, 6)]


def ship():
    return [[(-0.42, 0.24), (-0.3, 0.02), (0.3, 0.02), (0.44, 0.26)], bar((0, 0.2), (0, 0.98), 0.03), [(-0.27, 0.36), (0.03, 0.3), (0.24, 0.4), (0.27, 0.62), (0.17, 0.86), (-0.17, 0.86)], [(0, 0.9), (0.2, 0.94), (0, 0.98)]]


def whale():
    return [oval(-0.05, 0.42, 0.4, 0.17, 0.0, 14), bar((0.28, 0.42), (0.43, 0.62), 0.16, 0.06), [(0.4, 0.58), (0.32, 0.78), (0.44, 0.68), (0.56, 0.76), (0.48, 0.56)], bar((-0.45, 0.12), (0.4, 0.12), 0.06), bar((-0.4, 0.02), (0.35, 0.02), 0.05)]


def cat():
    return [oval(-0.05, 0.34, 0.26, 0.13, 0.15), oval(0.24, 0.6, 0.1, 0.09), bar((0.13, 0.42), (0.22, 0.56), 0.17, 0.12), [(0.17, 0.66), (0.16, 0.77), (0.23, 0.69)], [(0.26, 0.69), (0.33, 0.77), (0.32, 0.65)], bar((0.12, 0.3), (0.18, 0.02), 0.07, 0.06), bar((-0.2, 0.28), (-0.14, 0.02), 0.1, 0.06), bar((-0.28, 0.32), (-0.42, 0.5), 0.05), bar((-0.42, 0.5), (-0.32, 0.68), 0.05, 0.03), bar((-0.34, 0.02), (0.34, 0.02), 0.04)]


def hare():
    return [oval(-0.06, 0.28, 0.22, 0.19, 0.3), oval(0.17, 0.55, 0.1, 0.08), bar((0.1, 0.4), (0.15, 0.52), 0.16, 0.1), bar((0.13, 0.6), (0.02, 0.92), 0.06, 0.04), bar((0.18, 0.61), (0.16, 0.95), 0.05, 0.04), bar((0.1, 0.3), (0.26, 0.2), 0.07, 0.05), bar((-0.14, 0.12), (0.16, 0.04), 0.1, 0.06), bar((-0.35, 0.0), (0.35, 0.0), 0.05)]


def brooklyn_library():
    # Brooklyn's Central Library: bare limestone in a hollow curve like an open book, a taller middle and two lower sides, each with one tall slit of
    # glass; and in the middle a doorway fifteen metres high, between two round pillars covered in gold leaf figures, over a bronze screen of
    # fifteen little gilded ones; broad granite steps with two lamps before it, and two long wings of tall piers along the avenues.
    k = Kit()
    stone, coping, rear = mat("bl_stone", 0xBDB09C, 0.9), mat("bl_trim", 0xB3A794, 0.88), mat("bl_back", 0xA99E8C, 0.92)
    granite, tread, pillar = mat("bl_granite", 0x9C9A94, 0.88), mat("bl_tread", 0xB2AFA7, 0.9), mat("bl_pillar", 0xB4B3AE, 0.7)
    bronze, glass, pane = mat("bl_bronze", 0x5C5348, 0.5, 0.4), mat("bl_pane", 0x44545F, 0.1, 0.55), mat("bl_dark", 0x26323B, 0.12, 0.5)
    gold, cut, roof = mat("bl_gold", 0xE8B23E, 0.3, 0.55), mat("bl_cut", 0x5B5348, 0.95), mat("bl_roof", 0x6F6C66, 0.95)
    lamp, soil, hedge, pot = mat("bl_lamp_beam_w", 0xFFEFD0, 0.4), mat("bl_soil", 0x4E4334, 1.0), mat("bl_hedge", 0x47603A, 1.0), mat("bl_pot", 0xB9AF9C, 0.9)
    steel, metal = mat("bl_rail", 0x9AA0A2, 0.35, 0.6), mat("bl_post", 0x3B4743, 0.55, 0.4)
    T, TOP, WING, MID, LOW = 1.95, 25.0, 19.4, 16.4, -2.2
    GAP, HEAD, SILL = 5.35, T + 15.2, 16.6
    rnd = random.Random(1941)

    # ---- The curved front: the middle, with the doorway cut from it, and the two lower sides, each with its slit.
    F = bend
    UP = (T + 0.02, T + 2.2, T + 7, T + 12, HEAD, WING - 0.35, TOP - 2, TOP - 0.34)
    skin(k, stone, F, -MID, -GAP, UP)
    skin(k, stone, F, GAP, MID, UP)
    skin(k, stone, F, -GAP, GAP, (HEAD, HEAD + 2, WING - 0.35, TOP - 2, TOP - 0.34), 0.0, 1.0)
    for e in (-1, 1):
        a, b = sorted((e * 18.9, e * 21.1))
        s0, s1 = sorted((e * MID, e * ARC))
        skin(k, stone, F, s0, a, (0, *UP[:6]))
        skin(k, stone, F, b, s1, (0, *UP[:6]))
        skin(k, stone, F, a, b, (0, T + 0.02, T + 2.0), 0.0, 1.1)
        skin(k, stone, F, a, b, (T + 14.2, HEAD + 0.5, WING - 0.34), 0.0, 1.1)
        slot(k, coping, F, a, b, T + 2.0, T + 14.2, 0.9)
        flat(k, pane, F, a, b, T + 2.0, T + 14.2, -0.85)
        for i in range(1, 9):
            k.box(bronze, (2.2, 0.09 if i % 3 else 0.42, 0.1), ((a + b) / 2, y(mix(T + 2.0, T + 14.2, i / 9)), -0.8), F)
        k.box(bronze, (0.08, 12.2, 0.12), ((a + b) / 2, y(T + 2.0), -0.8), F)
    for s0, s1, v in ((-ARC - 0.1, -MID, WING), (-MID - 0.1, MID + 0.1, TOP), (MID, ARC + 0.1, WING)):
        n = 8
        k.grid(coping, [[F(mix(s0, s1, i / n), y(v + b), d) for i in range(n + 1)] for d, b in ((0.0, -0.32), (0.16, -0.3), (0.16, 0.12), (-0.7, 0.12), (-0.7, -1.0))], angle=30)

    # ---- The taller middle runs back over the reading rooms; a plant room with a chimney behind.
    P0, P1 = F(MID, 0, 0), F(-MID, 0, 0)
    BACK = -27.0
    for (ax, az), (bx, bz) in (((P0[0], P0[2]), (BACK, P0[2] - 1.0)), ((BACK, P0[2] - 1.0), (BACK, P1[2] + 1.0)), ((BACK, P1[2] + 1.0), (P1[0], P1[2]))):
        k.poly(stone, (ax, y(WING - 1), az), (bx, y(WING - 1), bz), (bx, y(TOP), bz), (ax, y(TOP), az))
        k.box(coping, (math.dist((ax, az), (bx, bz)) + 0.3, 0.42, 0.7), (0, y(TOP - 0.3), 0), Frame(((ax + bx) / 2, 0, (az + bz) / 2), ((bx - ax) / math.dist((ax, az), (bx, bz)), (bz - az) / math.dist((ax, az), (bx, bz))), ((bz - az) / math.dist((ax, az), (bx, bz)), -(bx - ax) / math.dist((ax, az), (bx, bz)))))
    top = [F(mix(-MID, MID, i / 10), 0, -0.6) for i in range(11)]
    k.poly(roof, *[(x, y(TOP - 0.6), z) for x, _, z in top], (BACK, y(TOP - 0.6), P0[2] - 1), (BACK, y(TOP - 0.6), P1[2] + 1))
    k.box(stone, (13, 4.6, 17), (-13, y(TOP - 0.6), -4))
    k.box(coping, (13.4, 0.4, 17.4), (-13, y(TOP + 3.9), -4))
    k.box(stone, (5, 2.4, 6), (-13, y(TOP + 4.2), -6))
    k.pipe(steel, [(-13, y(TOP + 6.5), -6), (-13, y(TOP + 10.2), -6)], 0.75, 10)

    # ---- The doorway: its deep sides, gold stars in its ceiling, and the two pillars.
    IN = 3.1
    slot(k, coping, F, -GAP, GAP, T, HEAD, IN)
    for s in (-1.75, 0, 1.75):
        c = F(s, y(HEAD - 0.12), -1.6)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(gold, [c, (c[0] + 0.3 * math.cos(a), c[1] + 0.02, c[2] + 0.3 * math.sin(a))], 0.05, 4, 0.01)
        k.ball(lamp, 0.11, c, segs=8, rings=5)
    k.box(gold, (2 * GAP + 0.1, 0.13, 0.1), (0, y(HEAD), 0.02), F)
    PR = 0.94
    for e in (-1, 1):
        c = F(e * (GAP - PR - 0.02), 0, -PR - 0.12)
        k.turned(pillar, [(PR, y(T)), (PR, y(HEAD - 0.35)), (PR - 0.12, y(HEAD - 0.12)), (PR - 0.5, y(HEAD))], 28, (c[0], 0, c[2]))
        for i in range(30):    # a fluted foot
            a = TAU * i / 30
            if math.cos(a) > -0.35:
                p = (c[0] + math.cos(a) * (PR + 0.012), c[2] + math.sin(a) * (PR + 0.012))
                k.box(gold, (0.07, 0.42, 0.03), (0, y(T + 0.25), 0), Frame((p[0], 0, p[1]), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a))))
        k.turned(gold, [(PR + 0.02, y(T + 0.72)), (PR + 0.03, y(T + 0.76)), (PR + 0.02, y(T + 0.8))], 28, (c[0], 0, c[2]))

        def leaf(ring, a0, foot, size, flip=1, d=0.022):
            """One cut-out on the round of the pillar: its middle at the angle a0 from the plaza, to the right."""
            pts = []
            for q, h in ring:
                a = -(a0 + flip * q * size / PR)
                pts.append((c[0] + math.cos(a) * (PR + d), y(foot + h * size), c[2] + math.sin(a) * (PR + d)))
            k.poly(gold, *pts)
        rows = (T + 1.1, T + 3.75, T + 6.4, T + 9.05, T + 11.7)
        cast = [(reader, walker, tree), (dancer, deer, walker), (sitter, reader, bird), (walker, tree, dancer), (reader, sitter, deer)]
        if e > 0:
            cast = [(deer, dancer, reader), (walker, sitter, tree), (reader, walker, deer), (bird, reader, sitter), (dancer, walker, reader)]
        for j, foot in enumerate(rows):
            for i, kind in enumerate(cast[j]):
                a0 = (-0.95, 0.08, 1.05)[i] - e * 0.12 + (0.18 if j % 2 else -0.12)
                size = {tree: 1.7, deer: 1.45, bird: 1.1, sitter: 2.1}.get(kind, 2.2) * rnd.uniform(0.95, 1.06)
                for ring in kind():
                    leaf(ring, a0, foot + (0.5 if kind is bird else 0) + (0.22 if i == 1 else 0), size, -1 if (i + j) % 2 else 1)
            for a0 in (-0.42, 0.62, 1.7, -1.6):
                if (j + int(a0 * 10)) % 3:
                    for ring in star(0, 0, 0.5, 6):
                        leaf(ring, a0, foot + rnd.uniform(1.75, 2.25), rnd.uniform(0.28, 0.5), 1, 0.02)
                else:
                    for ring in bird():
                        leaf(ring, a0, foot + rnd.uniform(1.4, 1.9), 0.62, rnd.choice((-1, 1)), 0.02)
        for ring in (star(0, 0, 0.5, 10) if e < 0 else [oval(-0.16, 0.05, 0.36, 0.42, 0, 12)]):
            leaf(ring, -0.05, T + 14.35, 0.8)
        if e > 0:    # the moon: a round of gold with a round of stone over it
            k.poly(pillar, *[(c[0] + math.cos(-(-0.05 + q * 0.8 / PR)) * (PR + 0.034), y(T + 14.35 + h * 0.8), c[2] + math.sin(-(-0.05 + q * 0.8 / PR)) * (PR + 0.034)) for q, h in oval(0.02, 0.1, 0.32, 0.36, 0, 12)])

    # ---- The bronze screen: three tall panels of squares between fluted posts, a gilded figure in every square; doors under, glass and owls over.
    D = -IN
    G = lambda s, v, d: F(s, v, D + d)    # noqa: E731
    skin(k, bronze, G, -GAP, GAP, (T, HEAD))
    W, STEP, FOOT, CELL = 1.62, 2.2, T + 2.45, 1.7
    things = ((reader, cat, walker), (whale, dancer, deer), (sitter, hare, walker), (deer, reader, bird), (walker, ship, dancer))
    for i, s in enumerate((-STEP, 0, STEP)):
        flat(k, pane, G, s - W / 2, s + W / 2, FOOT, FOOT + 5 * CELL, 0.03)
        flat(k, glass, G, s - W / 2, s + W / 2, FOOT + 5 * CELL + 0.25, HEAD - 1.75, 0.03)
        k.box(bronze, (0.07, 2.2, 0.08), (s, y(FOOT + 5 * CELL + 0.3), 0.06), G)
        # Two doors, their glass and push plates.
        for e in (-1, 1):
            flat(k, glass, G, s + e * W / 4 - 0.27, s + e * W / 4 + 0.27, T + 0.35, T + 1.85, 0.05)
            k.box(steel, (0.05, 0.5, 0.05), (s + e * 0.09, y(T + 0.8), 0.07), G)
        k.box(bronze, (W + 0.1, 0.36, 0.16), (s, y(T + 2.02), 0.05), G)
        k.box(gold, (W - 0.2, 0.05, 0.03), (s, y(T + 2.17), 0.14), G)
        for e in (-1, 1):
            k.box(bronze, (0.09, 5 * CELL, 0.12), (s + e * (W / 2 - 0.05), y(FOOT), 0.06), G)
            k.box(bronze, (0.035, 5 * CELL, 0.08), (s + e * (W / 2 - 0.17), y(FOOT), 0.06), G)
        for j in range(5):
            v = FOOT + CELL * j
            for b in (0.03, 0.21):
                k.box(bronze, (W, 0.045, 0.1), (s, y(v + b), 0.06), G)
            for q in range(-3, 4):
                k.box(bronze, (0.04, 0.16, 0.08), (s + q * 0.22, y(v + 0.05), 0.06), G)
            k.box(bronze, (0.3, 0.52, 0.12), (s, y(v - 0.14), 0.07), G)
            # The square's own frame, and who stands in it.
            m, half = v + 0.98, 0.5
            for e in (-1, 1):
                k.box(bronze, (0.07, 2 * half + 0.07, 0.16), (s + e * half, y(m - half), 0.08), G)
                k.box(bronze, (2 * half + 0.07, 0.07, 0.16), (s, y(m + e * half), 0.08), G)
                k.box(bronze, (0.2, 0.06, 0.08), (s + e * (half + 0.12), y(m), 0.06), G)
            kind = things[4 - j][i]
            size = 0.88
            for n, ring in enumerate(kind()):
                pts = ring if sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, ring[1:] + ring[:1])) > 0 else ring[::-1]
                mx, my = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
                deep = 0.17 + 0.012 * (n % 3)
                outer = [G(s + a * size, y(m - half + 0.07 + b * size), 0.09) for a, b in pts]
                inner = [G(s + (mx + (a - mx) * 0.72) * size, y(m - half + 0.07 + (my + (b - my) * 0.8) * size), deep) for a, b in pts]
                k.grid(gold, [outer, inner], True, 60)
                k.poly(gold, *inner)
    for s in (-1.5 * STEP, -0.5 * STEP, 0.5 * STEP, 1.5 * STEP):
        for q, r in ((-0.17, 0.05), (0, 0.08), (0.17, 0.05)):
            k.pipe(bronze, [G(s + q, y(T), 0.12), G(s + q, y(HEAD - 1.7), 0.12)], r, 6)
    for s in (-0.5 * STEP, 0.5 * STEP):    # the owls
        v = FOOT + 5 * CELL + 0.12
        a = G(s, y(v), 0.3)
        k.ball(gold, 0.24, (a[0], a[1] + 0.36, a[2]), (0.8, 1.35, 1), 10, 7)
        k.ball(gold, 0.19, (a[0], a[1] + 0.8, a[2]), (0.9, 0.95, 1.15), 10, 6)
        for e in (-1, 1):
            k.poly(gold, *[G(s + e * p, y(v + q), 0.26 + 0.1 * p) for p, q in ((0.1, 0.5), (0.42, 0.95), (0.55, 0.9), (0.5, 0.4), (0.2, 0.1))])
            k.poly(gold, *[G(s + e * p, y(v + q), 0.4) for p, q in ((0.03, 0.95), (0.17, 1.12), (0.17, 0.9))])
    k.box(bronze, (2 * GAP, 0.24, 0.3), (0, y(HEAD - 1.75), 0.05), G)
    words(k, cut, F, "BROOKLYN PUBLIC LIBRARY", 0, HEAD + 0.62, 0.66, 0.03, 0.13)

    # ---- The steps: two flights with a landing between, bowed out a little, and granite walls either side of them.
    WIDE = 13.0
    N = 10

    def edge(x):
        return [(x - z * z / 130, z) for z in (mix(-WIDE, WIDE, i / N) for i in range(N + 1))]
    lines = [(19.4 + 0.36 * i, T - 0.1625 * i) for i in range(7)] + [(26.4 + 0.36 * i, T - 0.1625 * (6 + i)) for i in range(1, 7)]
    door = [F(mix(-14.2, 14.2, i / N), 0, -0.2) for i in range(N + 1)][::-1]
    was = [(x, z) for x, _, z in door]
    for i, (x, v) in enumerate(lines):
        now = edge(x)
        k.grid(tread, [[(a, y(v), b) for a, b in was], [(a, y(v), b) for a, b in now]], angle=20)
        k.grid(granite, [[(a, y(v), b) for a, b in now], [(a, y(v - 0.1625) if i < len(lines) - 1 else y(-1.0), b) for a, b in now]], angle=20)
        was = now
    FAR = lines[-1][0]
    for e in (-1, 1):
        # A block for the lamp, a lower wall down beside the steps, a bed of hedges behind them.
        z0 = e * WIDE
        k.box(granite, (6.2, T + 2.2, 2.6), (17.0, y(-1.0), z0 + e * 1.3))
        k.box(tread, (6.4, 0.16, 2.8), (17.0, y(T + 1.2), z0 + e * 1.3))
        k.box(granite, (6.0, T + 0.6, 0.7), (23.1, y(-0.4), z0 + e * 0.35))
        k.box(granite, (6.4, 1.7, 0.7), (29.3, y(-0.6), z0 + e * 0.35))
        k.box(tread, (6.0, 0.12, 0.8), (23.1, y(T + 0.2), z0 + e * 0.35))
        k.box(tread, (6.5, 0.12, 0.8), (29.3, y(1.1), z0 + e * 0.35))
        x1 = 32.4
        far = e * 25.0
        k.box(granite, (0.5, 1.7, abs(far - z0)), (x1, y(-0.8), (far + z0) / 2))
        k.box(granite, (x1 - 19.5, 1.7, 0.5), ((x1 + 19.5) / 2, y(-0.8), far))
        k.poly(soil, (18.0, y(0.7), z0), (x1, y(0.7), z0), (x1, y(0.7), far), (18.0, y(0.7), far))
        for i in range(4):
            x = 21.6 + i * 2.9
            rows = []
            for a in range(9):
                v = a / 8
                rows.append([(x + 0.85 * math.cos(t) * (1 + 0.1 * math.sin(5 * v + i)), y(0.7 + (0.75 + 0.14 * math.sin(v * 19 + i * 2)) * math.sin(t)), z0 + e * mix(1.2, 11.2, v)) for t in (0, 0.5, 1.1, math.pi / 2, 2.05, 2.65, math.pi)])
            k.grid(hedge, rows, angle=70)
            for r in (rows[0], rows[-1]):
                k.poly(hedge, *r)
        # The lamp: a bronze post on its stone, five lights standing up on it.
        x, z, v = 17.6, z0 + e * 1.3, T + 1.36
        k.turned(metal, [(0.62, y(v)), (0.62, y(v + 0.25)), (0.36, y(v + 0.5)), (0.24, y(v + 1.0)), (0.2, y(v + 3.6)), (0.3, y(v + 3.75)), (0.12, y(v + 3.9))], 12, (x, 0, z))
        for a in range(5):
            p, q = (0, 0) if a == 4 else (0.72 * math.cos(TAU * a / 4 + 0.785), 0.72 * math.sin(TAU * a / 4 + 0.785))
            up = 0.35 if a == 4 else 0
            if a < 4:
                k.pipe(metal, [(x, y(v + 3.6), z), (x + p, y(v + 3.7), z + q)], 0.05, 5)
            k.turned(metal, [(0.02, y(v + 3.62 + up)), (0.15, y(v + 3.72 + up)), (0.15, y(v + 3.8 + up))], 8, (x + p, 0, z + q))
            k.turned(lamp, [(0.13, y(v + 3.8 + up)), (0.15, y(v + 4.45 + up))], 8, (x + p, 0, z + q))
            k.turned(metal, [(0.17, y(v + 4.45 + up)), (0.13, y(v + 4.56 + up)), (0.02, y(v + 4.68 + up))], 8, (x + p, 0, z + q))
        # Clipped cones in stone pots by the door, rails down the steps.
        for x, z, v in ((18.2, e * 9.6, T), (23.8, e * 11.2, T - 0.975)):
            k.turned(pot, [(0.3, y(v)), (0.62, y(v + 0.7)), (0.66, y(v + 0.78)), (0.5, y(v + 0.78))], 14, (x, 0, z))
            k.turned(hedge, [(0.5, y(v + 0.75)), (0.62, y(v + 1.0)), (0.36, y(v + 1.9)), (0.03, y(v + 2.7))], 10, (x, 0, z), angle=80)
        for z in (e * 4.2, e * 9.0):
            for a, b, h0, h1 in ((19.0, 22.0, T, T - 0.975), (26.0, 29.2, T - 0.975, 0)):
                a, b = a - z * z / 130, b - z * z / 130
                k.pipe(steel, [(a, y(h0), z), (a, y(h0 + 0.95), z), (b, y(h1 + 0.95), z), (b, y(h1), z)], 0.03, 5)

    # ---- The two wings along the avenues: tall windows between piers, sixteen on Flatbush Avenue and twelve on Eastern Parkway.
    for a, b, n in (((20.0, -HALF), (-62.9, -67.4), 16), ((-43.0, 57.4), (20.0, HALF), 12)):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        out = (u[1], -u[0])
        if out[1] * a[1] < 0:
            out = (-out[0], -out[1])
        V = Frame((a[0], 0, a[1]), u, out)
        near = 3.6
        first = near if a[0] > 0 else 2.2
        step = (long - near - 2.2) / n
        flat(k, stone, V, 0, long, SILL, WING)
        flat(k, stone, V, 0, long, LOW, 2.3)
        k.box(coping, (long, 0.42, 0.7), (long / 2, y(WING - 0.3), -0.2), V)
        k.box(coping, (long, 0.3, 0.16), (long / 2, y(2.1), 0.0), V)
        flat(k, stone, V, 0, first, 2.3, SILL)
        flat(k, stone, V, first + n * step, long, 2.3, SILL)
        flat(k, pane, V, first, first + n * step, 2.3, SILL, -1.15)
        for i in range(n):
            s = first + step * i
            w = step * 0.27
            for q0, q1 in ((s, s + w), (s + step - w, s + step)):
                flat(k, stone, V, q0, q1, 2.3, SILL)
            slot(k, coping, V, s + w, s + step - w, 2.3, SILL, 1.15)
            m, half = s + step / 2, step / 2 - w
            for v, h in ((6.4, 0.9), (11.2, 0.9), (4.4, 0.09), (9.1, 0.09), (13.9, 0.09)):
                k.box(bronze, (2 * half, h, 0.12), (m, y(v), -1.08), V)
            for q in (-half / 3, half / 3):
                k.box(bronze, (0.08, SILL - 2.3, 0.12), (m + q, y(2.3), -1.05), V)

    # ---- Its back, toward the hill and the botanic garden: plain walls, a few rows of windows, the roof over all of it.
    BACKS = [(-62.9, -67.4), (-69.4, -69.1), (-76.8, -66.5), (-80.2, -60.0), (-79.9, -53.1), (-70.1, -25.5), (-47.3, -32.8), (-47.4, -41.3), (-27.2, -30.1), (-36.2, -23.2), (-46.9, -19.0), (-49.5, 1.1), (-47.1, 17.3), (-32.0, 22.0), (-27.0, 30.7), (-41.7, 38.6), (-50.8, 43.0), (-43.0, 57.4)]
    for i, (a, b) in enumerate(zip(BACKS, BACKS[1:])):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        V = Frame((a[0], 0, a[1]), u, (-u[1], u[0]))
        flat(k, rear, V, 0, long, LOW, WING - 0.4)
        n = int(long // 4.4)
        if i > 3 and n:
            for q in range(n):
                s = long * (q + 0.5) / n
                for v in (4.4, 9.2, 14.0):
                    k.box(pane, (1.9, 2.5, 0.12), (s, y(v), 0.0), V)
                    k.box(coping, (2.2, 0.16, 0.3), (s, y(v - 0.16), 0.0), V)
    ring = [(20.0, -HALF)] + BACKS + [(20.0, HALF)] + [(x, z) for x, _, z in (F(mix(-ARC, ARC, i / 10), 0, -0.5) for i in range(1, 10))]
    tris = tessellate_polygon([[Vector((x, z, 0)) for x, z in ring]])
    k.add(roof, [(x, y(WING - 0.7), z) for x, z in ring], [tuple(t) for t in tris], 20)
    return k.node("brooklyn-library", reach=8.0, floor=0.5, rays=16)
