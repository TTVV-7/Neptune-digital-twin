"""Harlem's theatre on 125th Street for City Drive (new-york.py makes it): the cream terracotta front of 1914 with its marquee, the tall upright sign
and the scaffold on the roof that holds that. The building behind the front is the city's own. (The signs say only HARLEM and what's on.)
Metres, y up, +x out over the street, +z to the west along it; from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import Frame, Kit, mix  # noqa: E402
from new_york_harbor import SIGN, letter  # noqa: E402
from new_york_midtown import flat, y  # noqa: E402
from new_york_neon import Path, block  # noqa: E402


def word(k, face, side, tube, F, text, s, v, high, gap, deep=0.14, r=0.035):
    """Sign letters in a row on a front, s: their middle."""
    long = sum(SIGN[c][0] for c in text) * high + gap * (len(text) - 1)
    at = s - long / 2
    for c in text:
        G = lambda a, b, d, at=at: F(at + a, b, d + deep / 2)  # noqa: E731
        at += letter(k, face, side, tube, G, c, v, high, deep, r) + gap


def harlem_theater():
    k = Kit()
    stone, trim, dark = mat("ht_stone", 0xDDD2BA, 0.7), mat("ht_trim", 0xE6DCC6, 0.65), mat("ht_dark", 0x26231F, 0.7)
    pane, frame, room = mat("ht_pane", 0x7FA3A3, 0.08, 0.35), mat("ht_frame", 0xC9BE9F, 0.6), mat("ht_room_door_beam_w", 0x9A6B3A, 0.25)
    gold, edge, red = mat("ht_gold", 0xD9B25A, 0.5, 0.1), mat("ht_edge", 0xEADFC4, 0.6), mat("ht_red", 0xB2261B, 0.45)
    tube, blue, lamp = mat("ht_tube_beam_w", 0xFF3B26, 0.35), mat("ht_blue_beam_w", 0x2A55FF, 0.35), mat("ht_lamp_beam_w", 0xFFC978, 0.4)
    screen, ink, steel = mat("ht_screen_beam_w", 0xE9EDF0, 0.5), mat("ht_ink", 0x15161A, 0.7), mat("ht_steel", 0xB8BCC0, 0.35, 0.6)
    iron, orange, soffit = mat("ht_iron", 0x23262B, 0.6, 0.4), mat("ht_orange", 0xE08A2E, 0.6), mat("ht_soffit", 0x8E8A80, 0.7)
    F = Frame((0, 0, 0), (0, -1), (1, 0))                           # (s: to the right as you look at it from the street.)
    HALF, WALL, BAND, UP, TOP, HEAD = 7.65, 0.32, 4.6, 5.45, 12.05, 13.75
    posts = [mix(-7.1, 7.1, i / 4) for i in range(5)]

    # ---- The wall, its five fluted pilasters and two rows of tall windows between them.
    k.box(stone, (HALF * 2, HEAD, WALL), (0, y(0), WALL / 2), F)
    for s0, s1 in zip(posts, posts[1:]):
        m, w = (s0 + s1) / 2, 1.24
        for v0, v1 in ((5.95, 7.75), (8.95, 11.65)):
            flat(k, pane, F, m - w, m + w, v0, v1, WALL + 0.02)
            for q in (-w, 0, w):
                k.box(frame, (0.13, v1 - v0, 0.16), (m + q, y(v0), WALL + 0.08), F)
            for v in (v0, v1 - 0.12, v0 + (v1 - v0) * 0.68):
                k.box(frame, (w * 2 + 0.13, 0.12, 0.16), (m, y(v), WALL + 0.08), F)
            k.box(trim, (w * 2 + 0.6, 0.16, 0.34), (m, y(v0 - 0.18), WALL + 0.17), F)
        k.box(trim, (w * 2 + 0.3, 0.72, 0.1), (m, y(7.98), WALL + 0.05), F)
        k.box(stone, (w * 2 - 0.1, 0.5, 0.06), (m, y(8.09), WALL + 0.12), F)
        ring = [(m + 0.24 * math.cos(a), 8.34 + 0.24 * math.sin(a)) for a in (math.tau * i / 14 for i in range(14))]
        k.grid(trim, [[F(s, y(v), d) for s, v in ring] for d in (WALL + 0.1, WALL + 0.24)], True, 40)
        k.poly(trim, *[F(s, y(v), WALL + 0.24) for s, v in ring])
    for s in posts:
        d = WALL + 0.16
        k.box(trim, (1.0, 0.5, 0.52), (s, y(UP), WALL + 0.26), F)
        k.box(stone, (0.84, TOP - UP - 1.0, 0.32), (s, y(UP + 0.45), d), F)
        for i in range(5):                                          # (Its flutes: the ridges between them.)
            k.box(trim, (0.075, TOP - UP - 1.4, 0.06), (s + (i - 2) * 0.17, y(UP + 0.6), WALL + 0.34), F)
        k.box(trim, (0.9, 0.12, 0.42), (s, y(TOP - 0.68), WALL + 0.21), F)
        for e in (-1, 1):                                           # (The scrolls of its head.)
            k.pipe(trim, [F(s + e * 0.4, y(TOP - 0.34), WALL + 0.05), F(s + e * 0.4, y(TOP - 0.34), WALL + 0.52)], 0.19, 9)
        k.box(trim, (0.76, 0.36, 0.44), (s, y(TOP - 0.52), WALL + 0.22), F)
        k.box(trim, (1.12, 0.14, 0.62), (s, y(TOP - 0.14), WALL + 0.31), F)

    # ---- The band under them, and over them the frieze, the cornice on its brackets and the balustrade.
    for v, h, d in ((BAND, 0.3, 0.42), (BAND + 0.3, 0.38, 0.3), (BAND + 0.68, 0.17, 0.62)):
        k.box(trim if d > 0.4 else stone, (HALF * 2, h, d), (0, y(v), WALL + d / 2), F)
    k.box(trim, (HALF * 2, 0.26, 0.42), (0, y(TOP), WALL + 0.21), F)
    k.box(stone, (HALF * 2, 0.72, 0.34), (0, y(TOP + 0.26), WALL + 0.17), F)
    k.box(trim, (HALF * 2 + 0.2, 0.16, 0.6), (0, y(TOP + 0.96), WALL + 0.3), F)
    for i in range(24):
        k.box(trim, (0.24, 0.26, 0.84), (mix(-HALF + 0.25, HALF - 0.25, i / 23), y(TOP + 1.12), WALL + 0.42), F)
    k.box(trim, (HALF * 2 + 0.5, 0.2, 1.12), (0, y(TOP + 1.38), WALL + 0.5), F)
    k.box(trim, (HALF * 2 + 0.6, 0.14, 1.26), (0, y(TOP + 1.58), WALL + 0.55), F)
    r0 = HEAD + 0.02
    k.box(trim, (HALF * 2, 0.16, 0.36), (0, y(r0), WALL + 0.1), F)
    k.box(trim, (HALF * 2, 0.18, 0.4), (0, y(r0 + 0.92), WALL + 0.1), F)
    for s in posts:
        k.box(trim, (0.9, 1.16, 0.46), (s, y(r0), WALL + 0.1), F)
    for s0, s1 in zip(posts, posts[1:]):
        for i in range(8):
            s = mix(s0 + 0.62, s1 - 0.62, i / 7)
            k.pipe(trim, [F(s, y(r0 + 0.14), WALL + 0.1), F(s, y(r0 + 0.45), WALL + 0.1), F(s, y(r0 + 0.94), WALL + 0.1)], [0.05, 0.11, 0.05], 6)

    # ---- The street floor: doors in a row under the marquee, cases for posters, a shop at the right.
    flat(k, dark, F, -HALF + 0.5, 3.4, 0, BAND, WALL + 0.02)
    for i in range(8):
        s = mix(-5.9, 2.0, i / 7)
        flat(k, room, F, s - 0.44, s + 0.44, 0.12, 2.35, WALL + 0.05)
        k.box(steel, (0.1, 2.5, 0.12), (s - 0.52, y(0), WALL + 0.08), F)
        k.box(steel, (0.04, 0.9, 0.05), (s + 0.3, y(0.75), WALL + 0.12), F)
        flat(k, room, F, s - 0.46, s + 0.46, 2.6, 3.5, WALL + 0.05)
    k.box(steel, (8.8, 0.14, 0.14), (-1.95, y(2.42), WALL + 0.08), F)
    for s in (-6.85, 2.95):
        k.box(steel, (0.86, 2.0, 0.12), (s, y(0.9), WALL + 0.1), F)
        flat(k, screen, F, s - 0.34, s + 0.34, 1.02, 2.78, WALL + 0.17)
        for v, m in ((1.2, red), (1.75, ink), (2.2, gold)):
            flat(k, m, F, s - 0.26, s + 0.26, v, v + 0.4, WALL + 0.18)
    for s, w in ((-7.4, 0.5), (3.72, 0.62), (7.32, 0.66)):
        k.box(trim, (w, BAND, 0.4), (s, y(0), WALL + 0.2), F)
        k.box(stone, (w + 0.16, 0.6, 0.5), (s, y(0), WALL + 0.25), F)
    flat(k, room, F, 4.05, 6.98, 0.5, 2.95, WALL + 0.05)
    k.box(dark, (2.95, 0.5, 0.2), (5.5, y(0), WALL + 0.1), F)
    for q in (4.05, 5.5, 6.98):
        k.box(steel, (0.09, 2.5, 0.12), (q, y(0.5), WALL + 0.08), F)
    k.box(orange, (3.0, 1.35, 0.14), (5.5, y(3.05), WALL + 0.1), F)

    # ---- The marquee: a blunt wedge over the sidewalk, a lit board on each side, blue tubes along its edges and lamps underneath.
    A, N, D, R = (-7.35, 0.4), (-2.6, 4.9), (3.7, 0.4), 0.9
    u, w = [((q[0] - p[0]) / math.dist(p, q), (q[1] - p[1]) / math.dist(p, q)) for p, q in ((A, N), (N, D))]
    bend = math.acos(u[0] * w[0] + u[1] * w[1])
    back = R * math.tan(bend / 2)
    p = (N[0] - u[0] * back, N[1] - u[1] * back)
    c = (p[0] + u[1] * R, p[1] - u[0] * R)
    a0 = math.atan2(p[1] - c[1], p[0] - c[0])
    nose = [(c[0] + R * math.cos(a0 - bend * i / 8), c[1] + R * math.sin(a0 - bend * i / 8)) for i in range(9)]
    plan = [A, *nose, D]
    rim = Path([(d, -s) for s, d in plan][::-1])
    LOW, HIGH = 4.35, 6.75
    rim.section(k, steel, [(-0.1, y(LOW)), (0.06, y(LOW)), (0.06, y(LOW + 0.34)), (-0.02, y(LOW + 0.36)), (-0.02, y(HIGH - 0.32)), (0.06, y(HIGH - 0.3)), (0.06, y(HIGH)), (-0.3, y(HIGH + 0.02))])
    for v in (LOW + 0.1, LOW + 0.24, HIGH - 0.2, HIGH - 0.08):
        rim.section(k, blue, [(0.05, y(v - 0.035)), (0.12, y(v - 0.025)), (0.12, y(v + 0.025)), (0.05, y(v + 0.035))])
    for m, v in ((iron, HIGH), (soffit, LOW + 0.01)):
        k.poly(m, *[F(s, y(v), d) for s, d in plan])
    read = lambda s, h, d: rim(rim.long - s, h, d)  # noqa: E731
    left, right = math.dist(A, p), math.dist(nose[-1], D)
    for s0, s1, lines in ((0.75, left - 0.12, ("TONIGHT", "LIVE MUSIC")), (rim.long - right + 0.12, rim.long - 0.8, ("TONIGHT AT EIGHT", "LIVE MUSIC"))):
        k.poly(screen, read(s0, y(LOW + 0.46), 0.0), read(s1, y(LOW + 0.46), 0.0), read(s1, y(HIGH - 0.42), 0.0), read(s0, y(HIGH - 0.42), 0.0))
        for i, text in enumerate(lines):
            wide = min(0.36, (s1 - s0 - 0.5) / (len(text) * 1.42))
            block(k, ink, read, text, (s0 + s1) / 2, y(HIGH - 1.06 - i * 0.72), 0.48, wide, 0.045, 0.02, 1.42, 4)
    # (Its lamps: along the edge, and across the ceiling.)
    n = round(rim.long / 0.3)
    for i in range(n):
        q = rim(rim.long * (i + 0.5) / n, y(LOW - 0.03), -0.16)
        k.poly(lamp, *[(q[0] + a * 0.07, q[1], q[2] + b * 0.07) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i in range(14):
        for j in range(5):
            s, d = -6.6 + i * 0.72, 0.9 + j * 0.72
            if d < min(0.4 + (s - A[0]) * u[1] / u[0], 0.4 + (D[0] - s) * -w[1] / w[0]) - 0.5:
                k.poly(lamp, *[F(s + a * 0.08, y(LOW - 0.02), d + b * 0.08) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    # Over each side by the nose, a gold board with rounded shoulders and the word in red.
    for at in (left - 2.35, rim.long - right + 2.35):
        half, h, r = 2.3, 1.2, 0.42
        out = [(-half, 0), (half, 0)] + [(half - r + r * math.cos(a), h - r + r * math.sin(a)) for a in (math.pi / 2 * i / 5 for i in range(6))] + [(-half + r - r * math.sin(a), h - r + r * math.cos(a)) for a in (math.pi / 2 * i / 5 for i in range(6))]
        for d, m in ((-0.08, gold), (-0.34, gold)):
            k.poly(m, *[read(at + s, y(HIGH + v), d) for s, v in out])
        k.grid(edge, [[read(at + s, y(HIGH + v), d) for s, v in out] for d in (-0.34, -0.06)], True, 30)
        word(k, red, red, tube, lambda s, v, d, at=at: read(at + s, v, d - 0.08), "HARLEM", 0, HIGH + 0.18, 0.84, 0.1)

    # ---- The upright sign over the second pilaster, seen from far down the street, and the scaffold on the roof it hangs from.
    S, IN, OUT, V0, V1, T = posts[1], 1.35, 3.3, 10.4, 21.2, 0.24
    k.box(edge, (T * 2, V1 - V0, OUT - IN), (S, y(V0), (IN + OUT) / 2), F)
    for e in (-1, 1):
        # (e 1: its side toward the east, where the front's own right is.)
        out = (0, -e)
        G = Frame(F(S + e * T, 0, OUT if e > 0 else IN), (out[1], 0), out)
        flat(k, gold, G, 0.09, OUT - IN - 0.09, V0 + 0.09, V1 - 0.09, 0.012)
        for i, ch in enumerate("HARLEM"):
            high = 1.42
            wide = SIGN[ch][0] * high
            letter(k, red, red, tube, lambda a, b, d, G=G, wide=wide: G((OUT - IN - wide) / 2 + a, b, d + 0.1), ch, V1 - 0.24 - high - i * 1.75, high, 0.18, 0.05)
    for v in (11.2, 13.4):
        k.box(iron, (0.12, 0.14, IN), (S, y(v), IN / 2), F)
    lo, hi = HEAD - 0.4, 20.2
    legs = [(s, d) for s in (S - 3.1, S - 0.35) for d in (-4.6, -0.7)]
    for s, d in legs:
        k.box(iron, (0.13, hi - lo, 0.13), (s, y(lo), d), F)
    levels = [mix(lo + 0.3, hi, i / 3) for i in range(4)]
    for (a, b) in ((0, 1), (0, 2), (1, 3), (2, 3)):
        (s0, d0), (s1, d1) = legs[a], legs[b]
        for v in levels:
            k.pipe(iron, [F(s0, y(v), d0), F(s1, y(v), d1)], 0.055, 4)
        for v0, v1 in zip(levels, levels[1:]):
            k.pipe(iron, [F(s0, y(v0), d0), F(s1, y(v1), d1)], 0.045, 4)
            k.pipe(iron, [F(s1, y(v0), d1), F(s0, y(v1), d0)], 0.045, 4)
    for v in levels[1:]:
        k.box(iron, (0.11, 0.13, IN + 0.75), (S - 0.12, y(v), (IN - 0.7) / 2), F)
        k.pipe(iron, [F(S - 3.1, y(v), -0.7), F(S - 0.1, y(v), IN)], 0.045, 4)
    for v, s in ((19.8, 2.6), (15.2, 1.6)):                         # (Wires to the cornice either side.)
        k.pipe(iron, [F(S + T, y(v), OUT - 0.4), F(S + s + 1.0, y(HEAD + 0.6), 0.5)], 0.018, 3)
        k.pipe(iron, [F(S - T, y(v), OUT - 0.4), F(S - s, y(HEAD + 0.6), 0.5)], 0.018, 3)
    return k.node("harlem-theater", 6.0, 0.45, 14, broad=True)
