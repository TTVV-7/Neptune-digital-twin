"""The science museum in Queens: its Great Hall of the World's Fair of 1964 and the two real space rockets beside it. For City Drive: new-york.py makes it.
Metres, y up, +x north, +z east; the outline is the city's own (NYC Open Data, building footprints), the rest from photos anyone may look at.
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

# The museum's outline, [ x, z ], from the north wing's tip round by the east.
RING = ((61.3, 6.3), (42.9, 13.9), (44.7, 21.4), (27.6, 27.5), (29.9, 29.2), (33.6, 31.5), (36.3, 34.1), (37.8, 38.0), (37.4, 43.0), (35.4, 48.0), (32.0, 50.8), (26.8, 53.4), (20.8, 54.4), (15.9, 53.1), (11.1, 50.3), (9.0, 47.2), (-4.5, 52.8), (-23.8, 60.8), (-45.1, 69.7),
        (-52.8, 72.9), (-59.6, 67.6), (-77.2, 53.8), (-83.4, 52.7), (-76.4, 2.2), (-79.1, -0.7), (-80.4, -5.1), (-79.6, -9.4), (-75.5, -13.4), (-73.3, -19.7), (-66.7, -22.4), (-53.8, -27.8), (-47.5, -23.4), (-42.5, -26.7), (-37.4, -26.2), (-33.1, -22.2), (-29.7, -22.4), (-28.6, -18.0),
        (-25.2, -14.3), (-26.2, -10.8), (-28.5, -7.9), (-29.2, -6.9), (-25.2, -3.8), (-7.1, 8.1), (-2.6, 14.0), (54.9, -10.1))


def around(cx, cz, r, a0):
    """A round thing's side as a wall: s to the right as you face it from the angle a0, d out."""
    return lambda s, v, d=0.0: (cx + (r + d) * math.cos(a0 - s / r), v, cz + (r + d) * math.sin(a0 - s / r))


def legs(k, m, cx, cz, n, foot, top, high, wide, turn=0.4):
    """Steel legs leaning in under what they hold up."""
    for i in range(n):
        a = turn + TAU * i / n
        c, s = math.cos(a), math.sin(a)
        rows = []
        for r, v, w in ((foot, -0.3, wide * 1.25), (top, high, wide * 0.75)):
            rows.append([(cx + (r + p) * c - q * s, y(v), cz + (r + p) * s + q * c) for p, q in ((-w * 0.55, -w * 0.4), (w * 0.55, -w * 0.4), (w * 0.55, w * 0.4), (-w * 0.55, w * 0.4))])
        k.grid(m, rows, True, 20, True)


def down(k, m, F, text, top, high, step):
    """A word written down a rocket's side, a letter under the other."""
    v = top
    for c in text:
        if c != " ":
            words(k, m, F, c, 0, v - high, high, 0.05)
        v -= step if c != " " else step * 0.75


def hall_of_science():
    # An Atlas with a Mercury capsule under its red escape tower, and a taller Titan with a Gemini capsule, both real and made for the first American
    # flights with people; an engine as big as a car on legs between them. Behind, the hall of 1964: one wall of concrete squares full
    # of blue glass, waving round without a corner, 27 metres high on a terrace; a round entrance, and a wing of pale ribbed panels.
    k = Kit()
    silver, dull, black, white = mat("hs_silver", 0xCDD3D8, 0.22, 0.75), mat("hs_dull", 0xA9ACAB, 0.45, 0.55), mat("hs_black", 0x17191B, 0.6), mat("hs_white", 0xE9EAE6, 0.5)
    red, leg, seam, ink = mat("hs_red", 0xC9302A, 0.55), mat("hs_leg", 0x5D6468, 0.6, 0.3), mat("hs_seam", 0x9EA3A5, 0.5, 0.4), mat("hs_ink", 0x202326, 0.7)
    concrete, blue, terrace = mat("hs_concrete", 0x9C8768, 0.92), mat("hs_blue_door_beam_w", 0x24407F, 0.15, 0.2), mat("hs_base", 0xAFA99D, 0.92)
    slit, panel, rib = mat("hs_slit", 0x1B1D22, 0.4, 0.3), mat("hs_panel", 0xD5D8D4, 0.55), mat("hs_line", 0xB2B7B6, 0.6)
    pane, frame, drum = mat("hs_pane", 0x4E6E72, 0.1, 0.5), mat("hs_frame", 0x9AA0A2, 0.4, 0.5), mat("hs_wall", 0xB49E83, 0.9)
    roof, under, dome, brick = mat("hs_roof", 0x8D8B85, 0.95), mat("hs_under", 0x33363A, 0.8), mat("hs_dome", 0xBFC6CA, 0.3, 0.6), mat("hs_paving", 0x9B8672, 0.95)
    rnd = random.Random(1964)

    # ---- The Atlas: polished steel, wider at the foot, where the two engines it dropped on the way sit in their own fairings.
    AX, AZ = 31.0, -38.0
    at = (AX, 0, AZ)
    legs(k, leg, AX, AZ, 4, 2.7, 2.0, 4.9, 0.85, 0.78)
    k.turned(dull, [(1.75, y(3.7)), (2.02, y(3.75)), (1.93, y(4.6)), (1.72, y(6.1))], 28, at)
    k.turned(dull, [(1.72, y(6.1)), (1.6, y(6.15)), (1.6, y(7.7)), (1.66, y(7.75)), (1.55, y(7.85))], 40, at)
    k.turned(silver, [(1.55, y(7.85)), (1.55, y(10.6)), (1.55, y(14.4)), (1.55, y(18.0)), (0.98, y(21.4))], 32, at)
    for v in (9.4, 11.2, 13.0, 14.8, 16.5, 18.0):
        k.turned(seam, [(1.553, y(v)), (1.57, y(v + 0.03)), (1.553, y(v + 0.06))], 32, at)
    for i in range(28):
        a = TAU * i / 28
        k.pipe(dull, [(AX + 1.62 * math.cos(a), y(6.2), AZ + 1.62 * math.sin(a)), (AX + 1.62 * math.cos(a), y(7.7), AZ + 1.62 * math.sin(a))], 0.045, 4, caps=False)
    for e in (-1, 1):    # the fairings, and a long pipe up one side
        c, s = math.cos(1.9), math.sin(1.9)
        p = lambda r, v: (AX + e * c * r, y(v), AZ + e * s * r)    # noqa: E731
        k.pipe(dull, [p(1.62, 10.9), p(1.72, 10.2), p(1.8, 8.8), p(1.86, 6.6), p(2.2, 4.4), p(2.35, 3.45)], [0.06, 0.36, 0.52, 0.56, 0.95, 1.25], 16)
        k.turned(slit, [(0.4, y(3.5)), (0.62, y(2.95)), (0.85, y(2.35)), (0.78, y(2.4)), (0.4, y(3.3))], 16, (p(2.3, 0)[0], 0, p(2.3, 0)[2]))
    k.pipe(silver, [(AX + 1.62 * math.cos(0.4), y(8), AZ + 1.62 * math.sin(0.4)), (AX + 1.62 * math.cos(0.4), y(17.9), AZ + 1.62 * math.sin(0.4))], 0.1, 6)
    k.turned(slit, [(0.35, y(3.8)), (0.5, y(3.1)), (0.7, y(2.5)), (0.62, y(2.55))], 16, at)
    # The capsule: a black ring, the ribbed cone, its neck; and the red tower that would have pulled it away.
    k.turned(black, [(0.98, y(21.4)), (1.02, y(21.45)), (1.02, y(22.6)), (0.96, y(22.75)), (0.42, y(24.7)), (0.42, y(25.35)), (0.3, y(25.5)), (0.3, y(25.75)), (0.0, y(25.8))], 24, at)
    T0, T1 = 25.45, 27.3
    three = [TAU * i / 3 + 0.5 for i in range(3)]
    foot, head = [[(AX + r * math.cos(a), y(v), AZ + r * math.sin(a)) for a in three] for r, v in ((0.36, T0), (0.2, T1))]
    for i in range(3):
        k.pipe(red, [foot[i], head[i]], 0.035, 4)
        for j in range(4):
            a, b = j / 4, (j + 1) / 4
            p, q = [tuple(mix(u, w, a if n == 0 else b) for u, w in zip(foot[(i + (j + n) % 2) % 3], head[(i + (j + n) % 2) % 3])) for n in (0, 1)]
            k.pipe(red, [p, q], 0.024, 4)
    k.turned(red, [(0.1, y(T1 - 0.1)), (0.2, y(T1)), (0.2, y(28.75)), (0.08, y(29.0)), (0, y(29.05))], 12, at)
    for a in three:
        k.pipe(black, [(AX + 0.16 * math.cos(a), y(T1 + 0.25), AZ + 0.16 * math.sin(a)), (AX + 0.36 * math.cos(a), y(T1 - 0.1), AZ + 0.36 * math.sin(a))], [0.05, 0.13], 8)
    for a in (-0.15, 2.6, 4.4):
        F = around(AX, AZ, 1.55, a)
        down(k, ink, F, "UNITED STATES", 17.7, 0.6, 0.68)

    # ---- The Titan: the same width all the way up, white, with black squares where its two stages meet and round its foot.
    TX, TZ = 57.0, -33.0
    at, R = (TX, 0, TZ), 1.525
    legs(k, leg, TX, TZ, 4, 2.6, 1.75, 5.2, 0.95, 0.3)
    k.turned(white, [(1.35, y(4.0)), (R, y(4.05)), (R, y(12)), (R, y(20)), (R, y(27.3)), (1.16, y(29.2)), (1.1, y(29.22))], 32, at)
    k.turned(under, [(1.4, y(4.02)), (0.3, y(3.5)), (0.0, y(3.5))], 20, at)
    for e in (-1, 1):
        k.turned(slit, [(0.2, y(3.9)), (0.3, y(3.2)), (0.55, y(2.4)), (0.66, y(1.7)), (0.58, y(1.75))], 14, (TX + 0.6 * e, 0, TZ + 0.3 * e))
    def patch(a0, a1, v0, v1, m=black, d=0.012):
        n = max(1, round((a1 - a0) / 0.2))
        k.grid(m, [[(TX + (R + d) * math.cos(mix(a0, a1, i / n)), y(v), TZ + (R + d) * math.sin(mix(a0, a1, i / n))) for i in range(n + 1)] for v in (v0, v1)], angle=60)
    for i in range(4):
        a = TAU * i / 4
        patch(a, a + TAU / 8, 20.95, 23.3)
        patch(a + TAU / 8, a + TAU / 4, 20.2, 20.9)
        patch(a, a + TAU / 8 - 0.12, 5.2, 10.6)
    patch(0, TAU, 9.4, 10.62)
    k.turned(black, [(R + 0.01, y(20.9)), (R + 0.02, y(20.93)), (R + 0.01, y(20.97))], 32, at)
    k.turned(black, [(R + 0.01, y(23.28)), (R + 0.02, y(23.32)), (R + 0.01, y(23.36))], 32, at)
    for i in range(24):
        a = TAU * i / 24
        o = around(TX, TZ, R, a)
        k.poly(black, *[o(0.085 * math.cos(q), y(19.85 + 0.085 * math.sin(q)), 0.02) for q in (0, 1.05, 2.1, 3.14, 4.19, 5.24)])
    for v in (25.0, 25.5, 26.3, 26.7, 27.3, 17.2, 14.6, 12.2):
        k.turned(seam, [(R + 0.002, y(v)), (R + 0.025, y(v + 0.035)), (R + 0.002, y(v + 0.07))], 32, at)
    for i in range(26):    # the ribbed ring under the capsule
        a = TAU * i / 26
        k.pipe(white, [(TX + 1.53 * math.cos(a), y(27.35), TZ + 1.53 * math.sin(a)), (TX + 1.17 * math.cos(a), y(29.15), TZ + 1.17 * math.sin(a))], 0.035, 3, caps=False)
    k.turned(black, [(1.14, y(29.2)), (1.14, y(29.35)), (0.52, y(31.6)), (0.47, y(32.5)), (0.34, y(32.6))], 24, at)
    k.turned(seam, [(0.34, y(32.6)), (0.26, y(32.82)), (0, y(32.9))], 12, at)
    for a in (0.95, 2.52, 4.1, 5.67):
        k.pipe(white, [(TX + (R + 0.06) * math.cos(a), y(5), TZ + (R + 0.06) * math.sin(a)), (TX + (R + 0.06) * math.cos(a), y(19.4), TZ + (R + 0.06) * math.sin(a))], 0.09, 6)
        down(k, ink, around(TX, TZ, R, a - 0.42), "UNITED STATES", 19.4, 0.58, 0.67)

    # ---- The engine on its three legs: a bell with hoops round it, a fat ring where it narrows, pumps and pipes on top.
    EX, EZ = 45.0, -29.0
    at = (EX, 0, EZ)
    legs(k, leg, EX, EZ, 3, 1.75, 1.35, 2.7, 0.4, 0.2)
    bell = [(1.72, 2.55), (1.68, 3.1), (1.6, 3.6), (1.5, 4.1), (1.38, 4.6), (1.2, 5.1), (0.95, 5.7), (0.72, 6.2), (0.62, 6.7)]
    k.turned(dull, [(1.6, y(2.6))] + [(r, y(v)) for r, v in bell] + [(0.62, y(7.3)), (0.3, y(7.5)), (0, y(7.5))], 28, at)
    for r, v in bell[:4]:
        k.turned(dull, [(r, y(v - 0.07)), (r + 0.09, y(v)), (r, y(v + 0.07))], 28, at)
    k.pipe(dull, [(EX + 1.42 * math.cos(TAU * i / 24), y(4.75), EZ + 1.42 * math.sin(TAU * i / 24)) for i in range(25)], 0.26, 8, caps=False)
    for a, b in ((0.6, 1.0), (3.4, 0.8)):
        c, s = math.cos(a), math.sin(a)
        k.pipe(dull, [(EX + 0.4 * c, y(7.2), EZ + 0.4 * s), (EX + 1.1 * c, y(7.6), EZ + 1.1 * s), (EX + 1.35 * c, y(7.0), EZ + 1.35 * s), (EX + 1.3 * c, y(5.0), EZ + 1.3 * s)], [0.18, 0.22, 0.36 * b, 0.28], 10)
    k.pipe(dull, [(EX - 1.3, y(7.75), EZ - 0.3), (EX + 1.2, y(8.0), EZ + 0.4)], 0.2, 8)
    k.box(brick, (50, 0.3, 30), (44, y(-0.24), -36))

    # ---- The low museum: a terrace round the hall, the rounds of its front, and what of its walls is glass.
    LOW, HIGH = -5.0, 5.6
    for i, (a, b) in enumerate(zip(RING, RING[1:] + RING[:1])):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        V = Frame((a[0], 0, a[1]), u, (u[1], -u[0]))
        if i in (0, len(RING) - 2, len(RING) - 1):    # (under the north wing: its dark foot)
            flat(k, under, V, 0, long, LOW, 3.5, -0.6)
            continue
        flat(k, terrace, V, 0, long, LOW, HIGH)
        if long > 14 and i > 3:
            n = int(long // 3.4)
            for q in range(n):
                k.box(pane, (2.5, 2.0, 0.14), (long * (q + 0.5) / n, y(2.2), 0.0), V)
        k.box(rib, (long, 0.4, 0.5), (long / 2, y(HIGH - 0.2), 0), V)
    tris = tessellate_polygon([[Vector((a, b, 0)) for a, b in RING]])
    k.add(roof, [(a, y(HIGH - 0.02), b) for a, b in RING], [tuple(t) for t in tris], 20)
    # (The rail round the terrace.)
    for a, b in zip(RING[16:27], RING[17:28]):
        k.pipe(leg, [(a[0], y(HIGH + 1.05), a[1]), (b[0], y(HIGH + 1.05), b[1])], 0.035, 4)
        n = max(1, int(math.dist(a, b) // 1.6))
        for q in range(n):
            t = q / n
            k.box(leg, (0.05, 1.05, 0.05), (mix(a[0], b[0], t), y(HIGH), mix(a[1], b[1], t)))

    # The round entrance: a drum of pale brick with rows of glass, its name, a ring of steel standing over its roof.
    CX, CZ, DR = -70.2, -5.2, 10.3
    k.turned(drum, [(DR, y(-4)), (DR, y(3)), (DR, y(6)), (DR, y(9.4)), (DR + 0.15, y(9.45)), (DR + 0.15, y(9.8)), (DR - 0.4, y(9.8)), (0, y(9.8))], 44, (CX, 0, CZ))
    for v in (1.2, 4.3):
        for i in range(26):
            F = around(CX, CZ, DR, TAU * i / 26)
            k.box(pane, (2.0, 1.7, 0.16), (0, y(v), 0.0), F)
    k.turned(frame, [(DR, y(10.7)), (DR + 0.1, y(10.7)), (DR + 0.1, y(11.0)), (DR - 1.2, y(11.0)), (DR - 1.2, y(10.8))], 44, (CX, 0, CZ))
    for i in range(22):
        a = TAU * i / 22
        k.box(frame, (0.14, 1.0, 0.14), (CX + (DR - 0.3) * math.cos(a), y(9.8), CZ + (DR - 0.3) * math.sin(a)))
    words(k, white, around(CX, CZ, DR, 3.98), "NEW YORK HALL OF SCIENCE", 0, 7.0, 0.95, 0.12, 0.2)
    k.box(frame, (3.4, 0.25, 5.0), (0, y(3.4), 1.6), around(CX, CZ, DR, 3.98))
    k.turned(dome, [(6.3, y(5.4)), (5.9, y(7.0)), (4.6, y(8.5)), (2.5, y(9.5)), (0, y(9.9))], 28, (-40.8, 0, -20.4))
    k.turned(terrace, [(13.4, y(-5)), (13.4, y(8.6)), (13.0, y(8.9)), (12.6, y(8.6)), (0, y(8.6))], 40, (24.0, 0, 41.0))
    for i in range(30):
        k.box(pane, (1.9, 2.2, 0.14), (0, y(5.6), 0), around(24.0, 41.0, 13.4, TAU * i / 30))

    # The north wing: a long box of pale ribbed panels up on a dark foot, its end all glass and leaning out.
    A, B2, C, D2 = (61.3, 6.3), (54.9, -10.1), (-3.0, 14.2), (6.0, 34.0)
    V0, V1 = 3.4, 11.0
    for a, b in ((A, D2), (C, B2)):
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        V = Frame((a[0], 0, a[1]), u, (-u[1], u[0]))
        flat(k, panel, V, 0, long, V0, V1, 0.6)
        k.poly(under, V(0, y(V0), 0.6), V(long, y(V0), 0.6), V(long, y(V0), -4), V(0, y(V0), -4))
        n = int(long // 1.25)
        for q in range(n + 1):
            k.box(rib, (0.07, V1 - V0, 0.08), (long * q / n, y(V0), 0.62), V)
        for v in (V0, 5.3, 7.2, 9.1, V1 - 0.12):
            k.box(rib, (long, 0.12, 0.12), (long / 2, y(v), 0.62), V)
        k.box(frame, (long, 0.4, 0.5), (long / 2, y(V1), 0.45), V)
    k.poly(roof, *[(p[0], y(V1 + 0.1), p[1]) for p in (A, D2, C, B2)])
    long = math.dist(A, B2)
    u = ((B2[0] - A[0]) / long, (B2[1] - A[1]) / long)
    N = Frame((A[0], 0, A[1]), u, (-u[1], u[0]))
    lean = 1 if N(0, 0, 1)[0] > A[0] else -1
    out = lambda v: lean * mix(0.2, 3.6, (v - V0) / (V1 - V0))    # noqa: E731
    P = lambda s, v, d=0.0: N(s, y(v), out(v) + lean * d)    # noqa: E731
    k.poly(pane, P(0.8, V0 + 0.5), P(long - 0.8, V0 + 0.5), P(long - 0.8, V1 - 0.4), P(0.8, V1 - 0.4))
    k.poly(under, P(-0.5, V0), P(long + 0.5, V0), N(long + 0.5, y(V0), -lean * 3), N(-0.5, y(V0), -lean * 3))
    k.poly(frame, P(-0.6, V1 + 0.3), P(long + 0.6, V1 + 0.3), N(long + 0.6, y(V1 + 0.3), -lean * 2), N(-0.6, y(V1 + 0.3), -lean * 2))
    for s0, s1 in ((-0.6, 0.8), (long - 0.8, long + 0.6)):
        k.poly(frame, P(s0, V0, 0.05), P(s1, V0, 0.05), P(s1, V1 + 0.3, 0.05), P(s0, V1 + 0.3, 0.05))
    for s in (-0.6, long + 0.6):
        k.poly(panel, P(s, V0), P(s, V1 + 0.3), N(s, y(V1 + 0.3), -lean * 0.8), N(s, y(V0), -lean * 0.8))
    for v0, v1 in ((V0, V0 + 0.5), (V1 - 0.4, V1 + 0.3)):
        k.poly(frame, P(0, v0, 0.05), P(long, v0, 0.05), P(long, v1, 0.05), P(0, v1, 0.05))
    for i in range(1, 8):
        s = mix(0.8, long - 0.8, i / 8)
        k.pipe(frame, [P(s, V0 + 0.4, 0.05), P(s, V1 - 0.3, 0.05)], 0.06, 4, caps=False)
    for v in (5.6, 7.6, 9.2):
        k.pipe(frame, [P(0.8, v, 0.05), P(long - 0.8, v, 0.05)], 0.05, 4, caps=False)

    # ---- The Great Hall: one wall waving round, of concrete squares a metre wide, blue glass in every one.
    GX, GZ, FOOT, TOP = -53.0, 22.0, HIGH, 32.4

    def plan(a):
        r = 16.4 + 1.9 * math.cos(7 * a) + 0.9 * math.cos(2 * a - 0.6)
        return GX + r * math.cos(a) * 0.93, GZ + r * math.sin(a) * 1.08
    fine = [plan(TAU * i / 1400) for i in range(1401)]
    run = [0.0]
    for p, q in zip(fine, fine[1:]):
        run.append(run[-1] + math.dist(p, q))
    cells = round(run[-1] / 1.0)
    pts, j = [], 0
    for i in range(cells + 1):
        want = run[-1] * i / cells
        while j < 1399 and run[j + 1] < want:
            j += 1
        t = (want - run[j]) / max(1e-6, run[j + 1] - run[j])
        pts.append((mix(fine[j][0], fine[j + 1][0], t), mix(fine[j][1], fine[j + 1][1], t)))
    # (A gap in it, to the west, closed with dark glass; the wall's end stands out past it like a fin.)
    gap = min(range(cells), key=lambda i: math.dist(pts[i], (GX - 2, GZ - 19)))
    rowsN = 26
    step = (TOP - FOOT) / rowsN
    solid = [i for i in range(cells) if not gap <= i < gap + 4]
    levels = [y(mix(FOOT, TOP, t)) for t in (0, 0.03, 0.15, 0.5, 0.98, 1)]
    first, last = gap + 4, gap + cells
    k.grid(concrete, [[(pts[i % cells][0], v, pts[i % cells][1]) for i in range(first, last + 1)] for v in levels], angle=50)
    k.grid(slit, [[(mix(pts[i][0], GX, 0.12), v, mix(pts[i][1], GZ, 0.12)) for i in range(gap, gap + 5)] for v in (levels[0], levels[-1] - 1.2)], angle=50)
    # The wall is thick at the top and at the gap's two sides.
    inner = lambda p, t=0.05: (mix(p[0], GX, t), mix(p[1], GZ, t))    # noqa: E731
    k.grid(concrete, [[(q[0], levels[-1], q[1]) for q in (pts[i % cells] for i in range(first, last + 1))], [(q[0], levels[-1], q[1]) for q in (inner(pts[i % cells]) for i in range(first, last + 1))]], angle=30)
    for i in (gap, gap + 4):
        a, b = pts[i], inner(pts[i], 0.14)
        k.poly(concrete, (a[0], levels[0], a[1]), (a[0], levels[-1], a[1]), (b[0], levels[-1], b[1]), (b[0], levels[0], b[1]))
    k.poly(roof, *[(q[0], levels[-1] - 0.9, q[1]) for q in (inner(pts[i], 0.03) for i in range(0, cells, 2))])
    for i in solid:
        a, b = pts[i], pts[(i + 1) % cells]
        long = math.dist(a, b)
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        o = (u[1], -u[0])
        if (a[0] - GX) * o[0] + (a[1] - GZ) * o[1] < 0:
            o = (-o[0], -o[1])
        for j in range(rowsN):
            v = FOOT + step * (j + 0.5)
            s = long / 2
            w = 0.31
            t = rnd.uniform(-0.3, 0.3)
            shape = [(w * math.cos(t + q) * rnd.uniform(0.8, 1.2), w * math.sin(t + q) * rnd.uniform(0.8, 1.2)) for q in (0, 1.57, 3.14, 4.71)]
            k.poly(blue, *[(a[0] + u[0] * (s + p) + o[0] * 0.03, y(v + q), a[1] + u[1] * (s + p) + o[1] * 0.03) for p, q in shape])
    return k.node("hall-of-science", reach=6.0, floor=0.5, rays=14)
