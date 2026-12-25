"""Cleopatra's Needle: the Egyptian obelisk behind the museum in Central Park, thirty-five centuries old. For City Drive: new-york.py makes it.
Metres, y up, +x uptown, +z to the museum's side; the shaft's own measures (21.2 m tall, 2.36 m thick at its foot) with the rest from photos anyone may look at.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402

FOOT, TALL, THICK, THIN, CAP = 3.72, 19.35, 1.18, 0.76, 1.62    # where the shaft starts, up to its cap, half its thickness below and above, the cap


def arc(cx, cy, rx, ry, a0, a1, n):
    return [(cx + rx * math.cos(mix(a0, a1, i / n)), cy + ry * math.sin(mix(a0, a1, i / n))) for i in range(n + 1)]


ROUND = arc(0, 0, 1, 1, 0, TAU, 9)[:-1]
# The signs, each in a box from 0 to 1 both ways: [ how tall it is to its width, its lines, its hollows ].
SIGNS = {
    "bar": (0.16, [[(0.04, 0.5), (0.96, 0.5)]], []),
    "bars": (0.42, [[(0.04, 0.12), (0.96, 0.12)], [(0.04, 0.5), (0.96, 0.5)], [(0.04, 0.88), (0.96, 0.88)]], []),
    "water": (0.2, [[(i / 8, 0.15 if i % 2 else 0.85) for i in range(9)]], []),
    "mouth": (0.3, [arc(0.5, -0.35, 0.56, 1.3, 2.55, 0.59, 6), arc(0.5, 1.35, 0.56, 1.3, -2.55, -0.59, 6)], []),
    "eye": (0.42, [arc(0.5, -0.2, 0.56, 1.1, 2.55, 0.59, 6), arc(0.5, 1.2, 0.56, 1.1, -2.55, -0.59, 6)], [[(0.5 + 0.1 * a, 0.5 + 0.24 * b) for a, b in ROUND]]),
    "suns": (0.3, [], [[(0.22 + 0.17 * a, 0.5 + 0.45 * b) for a, b in ROUND], [(0.78 + 0.17 * a, 0.5 + 0.45 * b) for a, b in ROUND]]),
    "sun": (0.45, [], [[(0.5 + 0.2 * a, 0.5 + 0.42 * b) for a, b in ROUND]]),
    "loaf": (0.3, [[(0.1, 0.05), (0.9, 0.05)]], [arc(0.5, 0.2, 0.26, 0.7, 0, math.pi, 6)]),
    "ibis": (0.95, [[(0.0, 0.1), (0.3, 0.38), (0.62, 0.55), (0.72, 0.8), (0.62, 0.97), (0.36, 0.98)], [(0.3, 0.38), (0.55, 0.22), (0.72, 0.4), (0.74, 0.66)], [(0.5, 0.24), (0.5, 0.02), (0.64, 0.02)]], []),
    "hawk": (0.9, [[(0.98, 0.04), (0.6, 0.4), (0.28, 0.62), (0.2, 0.9), (0.4, 0.97), (0.5, 0.8), (0.8, 0.45)], [(0.4, 0.45), (0.38, 0.03), (0.2, 0.03)]], []),
    "ankh": (0.9, [[(0.5, 0.02), (0.5, 0.52)], [(0.2, 0.52), (0.8, 0.52)], [(0.5, 0.52), (0.33, 0.76), (0.5, 0.97), (0.67, 0.76), (0.5, 0.52)]], []),
    "reeds": (0.8, [[(0.25, 0.02), (0.25, 0.5), (0.14, 0.8), (0.3, 0.97), (0.34, 0.6), (0.25, 0.5)], [(0.72, 0.02), (0.72, 0.5), (0.61, 0.8), (0.77, 0.97), (0.81, 0.6), (0.72, 0.5)]], []),
    "house": (0.42, [[(0.3, 0.05), (0.08, 0.05), (0.08, 0.95), (0.92, 0.95), (0.92, 0.05), (0.7, 0.05)]], []),
    "sitting": (0.95, [[(0.2, 0.04), (0.85, 0.04), (0.82, 0.3), (0.5, 0.36), (0.42, 0.66), (0.56, 0.74)], [(0.5, 0.36), (0.24, 0.3), (0.2, 0.04)]], [[(0.5 + 0.12 * a, 0.86 + 0.11 * b) for a, b in ROUND]]),
    "viper": (0.32, [[(0.02, 0.2), (0.3, 0.1), (0.5, 0.4), (0.72, 0.2), (0.86, 0.75), (0.98, 0.9)]], []),
    "sceptre": (0.9, [[(0.3, 0.02), (0.3, 0.9), (0.12, 0.8)], [(0.3, 0.9), (0.46, 0.98)], [(0.75, 0.02), (0.75, 0.6)], [(0.58, 0.6), (0.92, 0.6), (0.92, 0.95), (0.58, 0.95), (0.58, 0.6)]], []),
    "teeth": (0.42, [[(0.05 + 0.15 * i, 0.05), (0.05 + 0.15 * i, 0.95)] for i in range(7)] + [[(0.02, 0.98), (0.98, 0.98)]], []),
}
OVAL = [(0.5 + 0.44 * (max(-0.72, min(0.72, math.cos(a))) / 0.72) * (1 if abs(math.sin(a)) < 0.93 else 0.75), 0.5 + 0.49 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a))) for a in [TAU * i / 16 for i in range(17)]]
OWNS = [   # A king's name in its oval ( he had two ), 1.75 as tall as it's wide.
    ([OVAL, [(0.24, 0.5), (0.76, 0.5)], [(0.24, 0.43), (0.76, 0.43)], [(0.3, 0.43), (0.3, 0.52)], [(0.42, 0.43), (0.42, 0.52)], [(0.55, 0.43), (0.55, 0.52)], [(0.68, 0.43), (0.68, 0.52)], [(0.3, 0.1), (0.36, 0.26), (0.5, 0.33), (0.64, 0.26), (0.7, 0.1)], [(0.5, 0.33), (0.5, 0.1)]], [[(0.5 + 0.17 * a, 0.77 + 0.1 * b) for a, b in ROUND], [(0.5 + 0.12 * a, 0.2 + 0.07 * b) for a, b in ROUND]]),
    ([OVAL, [(0.28, 0.32), (0.3, 0.55), (0.45, 0.62), (0.42, 0.42), (0.28, 0.32)], [(0.72, 0.3), (0.72, 0.62)], [(0.6, 0.5), (0.84, 0.5)], [(0.24, 0.14), (0.76, 0.14)], [(0.24, 0.21), (0.76, 0.21)]], [[(0.42 + 0.14 * a, 0.8 + 0.08 * b) for a, b in ROUND], [(0.36 + 0.13 * a, 0.27 + 0.05 * b) for a, b in ROUND]]),
]


def cleopatras_needle():
    k = Kit()
    rosy, cut, worn = mat("nd_granite", 0xBCA68F, 0.86), mat("nd_cut", 0x826E5A, 0.95), mat("nd_worn", 0xA08C77, 0.95)
    block, steps, bronze, rail = mat("nd_granite2", 0xAD9787, 0.85), mat("nd_marble", 0xDAD6CC, 0.7), mat("nd_bronze", 0x3A3B36, 0.5, 0.5), mat("nd_rail", 0x2F3A35, 0.5, 0.5)
    pale, brick, edge, green, tablet = mat("nd_stone", 0xC4C3BB, 0.8), mat("nd_brick", 0x8C6A62, 0.95), mat("nd_kerb", 0xB2B0A8, 0.9), mat("nd_bench", 0x24382B, 0.7), mat("nd_plate", 0x4C4335, 0.45, 0.6)
    rnd = random.Random(1881)

    # The terrace, eight-sided, of brick with a pale line round it and another out from each corner.
    R = 13.6
    for i in range(8):
        a, b = TAU * (i - 0.5) / 8, TAU * (i + 0.5) / 8
        for r0, r1, m in ((0, R - 1.5, brick), (R - 1.5, R - 0.9, edge), (R - 0.9, R - 0.3, brick), (R - 0.3, R, edge)):
            n = 4 if r1 - r0 > 2 else 1
            for j in range(n):
                p, q = mix(r0, r1, j / n), mix(r0, r1, (j + 1) / n)
                pts = [(math.cos(a) * p, y(0.06), math.sin(a) * p), (math.cos(b) * p, y(0.06), math.sin(b) * p), (math.cos(b) * q, y(0.06), math.sin(b) * q), (math.cos(a) * q, y(0.06), math.sin(a) * q)]
                k.poly(m, *(pts if p > 0.01 else pts[1:])[::-1])
        k.poly(edge, (math.cos(b) * R, y(-0.5), math.sin(b) * R), (math.cos(a) * R, y(-0.5), math.sin(a) * R), (math.cos(a) * R, y(0.06), math.sin(a) * R), (math.cos(b) * R, y(0.06), math.sin(b) * R))

    # Steps of white marble, then the pedestal, one block of granite.
    for half, v0, v1 in ((3.1, 0.06, 0.42), (2.72, 0.42, 0.8), (2.3, 0.8, 1.2), (1.98, 1.2, 1.55)):
        k.box(steps, (half * 2, v1 - v0, half * 2), (0, y(v0), 0))
    k.box(steps, (4.16, 0.12, 4.16), (0, y(1.43), 0))
    for v0, v1 in ((1.55, 2.3), (2.3, 3.0), (3.0, 3.62)):
        k.box(block, (3.16 - (v0 - 1.55) * 0.05, v1 - v0, 3.16 - (v0 - 1.55) * 0.05), (0, y(v0), 0), taper=0.992)

    # The shaft: square, its foot broken away at the corners, which bronze crabs hold up.
    def half(v):
        return mix(THICK, THIN, v / TALL)
    rows = []
    for v in (0, 0.18, 0.45, 0.8, 1.4) + tuple(1.4 + (TALL - 1.4) * i / 11 for i in range(1, 12)):
        h = half(v); c = h * max(0.03, (0.46 - 0.3 * v if v < 0.8 else 0.24 - 0.2 * (v - 0.8) / 0.6 if v < 1.4 else 0.03))
        ring = []
        for sx, sz, first in ((1, 1, 0), (-1, 1, 1), (-1, -1, 0), (1, -1, 1)):
            two = [(sx * h, sz * (h - c)), (sx * (h - c), sz * h)]
            ring += two[::-1] if first else two
        rows.append([(px, y(FOOT + v), pz) for px, pz in ring])
    k.grid(rosy, rows, closed=True, angle=24, caps=True)
    top = y(FOOT + TALL)
    k.box(rosy, (THIN * 2 + 0.05, 0.05, THIN * 2 + 0.05), (0, top, 0))
    for px, pz in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        nx, nz = -pz, px
        k.poly(rosy, (0, top + CAP, 0), (nx * THIN, top + 0.05, nz * THIN), (px * THIN, top + 0.05, pz * THIN))
    for px, pz in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        x0, z0, a = px * (THICK - 0.16), pz * (THICK - 0.16), math.atan2(pz, px)
        at = lambda r, q, v: (x0 + math.cos(a) * r - math.sin(a) * q, y(FOOT + v), z0 + math.sin(a) * r + math.cos(a) * q)  # noqa: E731
        k.ball(bronze, 0.2, at(0.06, 0, 0.04), (1.25, 0.62, 1.25), 8, 5)
        for s in (-1, 1):
            k.pipe(bronze, [at(0.08, s * 0.16, 0.05), at(0.24, s * 0.34, 0.1), at(0.44, s * 0.3, 0.1)], 0.055, 5)
            k.pipe(bronze, [at(0.36, s * 0.34, 0.1), at(0.56, s * 0.2, 0.15), at(0.62, s * 0.05, 0.1)], 0.07, 5, 0.012)
            k.pipe(bronze, [at(0.4, s * 0.26, 0.08), at(0.54, s * 0.14, 0.07)], 0.04, 4, 0.01)
            for q in (0.0, -0.14):
                k.pipe(bronze, [at(q, s * 0.18, 0.02), at(q - 0.05, s * 0.36, 0.06), at(q - 0.02, s * 0.46, -0.1)], 0.028, 3)

    # The signs, cut in three columns down each side: sharp to the east and north, worn off by the weather to the south and most of all to the west.
    order = ["bars", "mouth", "ibis", "suns", "bar", "ankh", "water", "loaf", "hawk", "eye", "reeds", "sun", "sitting", "water", "house", "viper", "sceptre", "teeth", "bar"]
    slope = math.atan2(THICK - THIN, TALL)
    for (ax, az), rough in (((0, 1), 0.0), ((1, 0), 0.04), ((-1, 0), 0.42), ((0, -1), 0.68)):
        def spot(s, v, d=0.006):
            h = half(v) + d
            return ax * h + az * s, y(FOOT + v), az * h - ax * s

        def line(pts, w, m):
            for (s0, v0), (s1, v1) in zip(pts, pts[1:]):
                l = math.hypot(s1 - s0, v1 - v0) or 1
                ns, nv, ts, tv = -(v1 - v0) / l * w, (s1 - s0) / l * w, (s1 - s0) / l * w * 0.7, (v1 - v0) / l * w * 0.7
                k.poly(m, spot(s0 - ts - ns, v0 - tv - nv), spot(s1 + ts - ns, v1 + tv - nv), spot(s1 + ts + ns, v1 + tv + nv), spot(s0 - ts + ns, v0 - tv + nv))

        def sign(lines, holes, s, v, w, h):
            # ( Low down everything's worn, more so on the weather's sides. )
            gone = rough + max(0, 0.75 - v / 5) * 0.8
            m = worn if rnd.random() < gone + 0.08 else cut
            for pts in lines:
                if rnd.random() > gone * 0.8:
                    line([(s + (a - 0.5) * w, v + b * h) for a, b in pts], 0.02 if m is cut else 0.014, m)
            for pts in holes:
                if rnd.random() > gone * 0.55:
                    k.poly(m, *[spot(s + (a - 0.5) * w, v + b * h, 0.007) for a, b in pts])

        v = TALL - 0.12
        for c in (-0.6, 0, 0.6):
            sign(SIGNS["ibis"][1], SIGNS["ibis"][2], c * half(v), v - 0.62, 0.42, 0.58)
        for c in (-0.62, 0, 0.62):
            v, i = TALL - 0.85, {-0.62: 0, 0: 7, 0.62: 0}[c]
            until = 0
            while v > 1.1:
                h0 = half(v); w = h0 * 0.48; s = c * h0
                until += 1
                if until % 10 == (4 if c else 9):
                    h = w * 1.75; own = OWNS[(until // 10 + (0 if c else 1)) % 2]
                    sign(own[0], own[1], s, v - h, w * 1.12, h)
                else:
                    tall, lines, holes = SIGNS[order[i % len(order)]]
                    i += 1; h = w * tall
                    sign(lines, holes, s, v - h, w, h)
                v -= h + 0.075
        # Lines down between the columns.
        for c in (-0.31, 0.31):
            for i in range(9):
                v0, v1 = mix(2.2, TALL - 0.8, i / 9), mix(2.2, TALL - 0.8, (i + 0.93) / 9)
                if rnd.random() > rough + (0.4 if i < 1 else 0):
                    line([(c * half(v0), v0), (c * half(v1), v1)], 0.007, worn)

    # The fence round it: pale posts with bronze bowls at the corners, scrolls of stone between them that hold two rails.
    S = 4.25
    for ax, az in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        F = Frame((ax * S, 0, az * S), (az, -ax), (ax, az))
        k.box(pale, (S * 2, 0.16, 0.5), (0, y(0.06), 0), F)
        k.box(pale, (0.62, 0.98, 0.62), (S, y(0.06), 0), F, taper=0.8)
        k.box(pale, (0.6, 0.1, 0.6), (S, y(1.04), 0), F)
        k.turned(bronze, [(0.16, y(1.14)), (0.24, y(1.2)), (0.4, y(1.3)), (0.42, y(1.38)), (0.3, y(1.42)), (0.12, y(1.5)), (0, y(1.52))], 12, F(S, 0, 0))
        for s in (-1.42, 1.42):
            k.box(pale, (0.2, 0.6, 0.34), (s, y(0.2), 0), F, taper=0.85)
            k.pipe(pale, [F(s - 0.1, y(0.86), 0), F(s + 0.1, y(0.86), 0)], 0.17, 10, caps=True)
        for v in (0.86, 0.45):
            k.pipe(rail, [F(-S + 0.25, y(v), 0), F(S - 0.25, y(v), 0)], 0.032, 5)
        # A bronze plate on the step tells what the signs say.
        k.box(tablet, (1.5, 0.07, 0.62), (0, y(0.62), -S + 3.16), F)

    # Benches round the terrace, but for where the paths come in.
    for i in (0, 1, 2, 4, 5, 7):
        a = TAU * i / 8
        F = Frame((math.cos(a) * (R * math.cos(math.pi / 8) - 0.75), 0, math.sin(a) * (R * math.cos(math.pi / 8) - 0.75)), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        for s0 in (-2.1, 2.1):
            for d in (-0.26, -0.13, 0.0):
                k.box(green, (3.6, 0.035, 0.1), (s0, y(0.49), d), F)
            for v in (0.62, 0.77, 0.92):
                k.box(green, (3.6, 0.1, 0.035), (s0, y(v), 0.14 + (v - 0.6) * 0.2), F)
            for s in (-1.7, -0.57, 0.57, 1.7):
                k.box(rail, (0.05, 0.44, 0.4), (s0 + s, y(0.06), -0.1), F)
                k.pipe(rail, [F(s0 + s, y(0.5), 0.1), F(s0 + s, y(1.02), 0.24)], 0.025, 3)
    return k.node("cleopatras-needle", 14)
