"""The tops and the front doors of New York's great towers for City Drive (new-york.py makes them): their shafts are light shapes
(scripts/new-york/shapes), and these stand on them (metres, y up, +x uptown, +z to the right of that; from photos anyone may look at).
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_corners import Walls, course  # noqa: E402
from new_york_midtown import entablature, flat, y  # noqa: E402
from new_york_waterside import flown  # noqa: E402
from paris import disc  # noqa: E402
import sculpt  # noqa: E402

g = GROUND
FLOOR = 3.7


def bays(k, W, s0, s1, v0, v1, stone, pane, plate, steel, wide=3.2, deep=0.4, crest=0.0):
    """A stretch of a tower's wall: piers of stone from bottom to top, and between them windows over plates of metal, floor by floor."""
    n = max(1, round((s1 - s0) / wide))
    step, floors = (s1 - s0) / n, max(1, round((v1 - v0) / FLOOR))
    high = (v1 - v0) / floors
    half = step * 0.2
    for i in range(n + 1):
        a, b = max(s0, s0 + i * step - half), min(s1 - 1e-6, s0 + i * step + half)
        top = v1 + (crest if 0 < i < n else crest * 0.6)
        k.poly(stone, W(a, y(v0), 0), W(b, y(v0), 0), W(b, y(top), 0), W(a, y(top), 0))
        for s in (a, b):
            if s0 + 1e-3 < s < s1 - 1e-3:
                k.poly(stone, W(s, y(v0), 0), W(s, y(v0), -deep), W(s, y(top), -deep), W(s, y(top), 0))
        if crest:
            k.poly(stone, W(a, y(top), 0), W(b, y(top), 0), W(b, y(top), -0.9), W(a, y(top), -0.9))
    for i in range(n):
        a, b = s0 + i * step + half, s0 + (i + 1) * step - half
        for j in range(floors):
            f = v0 + j * high
            k.poly(plate, *[W(s, y(v), -deep * 0.75) for s, v in ((a, f), (b, f), (b, f + high * 0.42), (a, f + high * 0.42))])
            k.poly(pane, *[W(s, y(v), -deep) for s, v in ((a, f + high * 0.42), (b, f + high * 0.42), (b, f + high), (a, f + high))])
        m = (a + b) / 2
        k.box(steel, (0.16, v1 - v0 + crest * 0.5, 0.2), (m, y(v0), -deep + 0.12), W)
        if crest:
            k.poly(stone, *[W(s, y(v), -deep * 0.7) for s, v in ((a, v1), (b, v1), (b, v1 + crest * 0.45), (m, v1 + crest * 0.8), (a, v1 + crest * 0.45))])


def empire_state():
    # The Empire State Building from its 72nd floor: the wings of the tower's four corners stopping short of its middle, the open deck,
    # and the mast, winged in steel, that airships were to tie up to; its floodlights change with the days of the year (tower-lights.js).
    # And on Fifth Avenue the tall doorway between its stone eagles.
    k = Kit()
    wing, middle = mat("es_beam_a", 0xD9CDB8, 0.85), mat("es_beam_b", 0xD9CDB8, 0.85)
    stone, trim = mat("es_stone", 0xD9CDB8, 0.88), mat("es_trim", 0xE2D8C5, 0.85)
    pane, plate, steel = mat("es_pane", 0x39434B, 0.16, 0.5), mat("es_plate", 0x767C80, 0.45, 0.4), mat("es_steel", 0xB9C0C4, 0.32, 0.65)
    mast, glass, dark = mat("es_beam_c", 0xBCC4C8, 0.35), mat("es_beam_d", 0xC9D6DC, 0.2), mat("es_iron", 0x4C5256, 0.55, 0.4)
    C = -2.65

    def ringed(quarter):
        """A ring alike on all four sides, from its corners in the +x +z quarter (from the x side round to the z side)."""
        back = quarter[::-1]
        r = [(-x, -z) for x, z in quarter] + [(x, -z) for x, z in back] + [(x, z) for x, z in quarter] + [(-x, z) for x, z in back]
        out = []
        for x, z in r:
            if not out or math.dist(out[-1], (C + x, z)) > 1e-6:
                out.append((C + x, z))
        return out if math.dist(out[0], out[-1]) > 1e-6 else out[:-1]

    def tier(quarter, v0, v1, look, crest=1.5, lid=-0.9):
        W = Walls(ringed(quarter))
        for i in range(len(W.ring)):
            a, b = W.at[i], W.at[i + 1]
            p, q = W.ring[i], W.ring[(i + 1) % len(W.ring)]
            m = look((p[0] + q[0]) / 2 - C, (p[1] + q[1]) / 2)
            if b - a < 3.6:
                k.poly(m, W(a, y(v0), 0), W(b - 1e-6, y(v0), 0), W(b - 1e-6, y(v1 + crest * 0.6), 0), W(a, y(v1 + crest * 0.6), 0))
            else:
                bays(k, W, a, b, v0, v1, m, pane, plate, steel, crest=crest)
        k.poly(stone, *[W(s, y(v1 + 0.1), lid) for s in W.at[:-1]])
        return W

    # Up to the 81st floor: a wing at each corner, the middle of the long sides set back between them.
    tier([(14.4, 11.1), (18.6, 11.1), (18.6, 25.8)], 251.6, 288.6, lambda x, z: middle if abs(z) < 11 and abs(x) < 15 else wing, 1.8)
    # To the 86th: its corners cut off, its middle rising past the wings.
    tier([(14.4, 20.2), (12.1, 22.5)], 288.6, 310.8, lambda x, z: middle if abs(x) > 14 else wing, 2.2)
    tier([(13.3, 19.6), (11.3, 21.6)], 310.8, 321.4, lambda x, z: middle if abs(x) > 13 else wing, 2.6, -1.4)
    # The open deck, its fence curled in at the top, and the room in the middle of it.
    deck = Walls(ringed([(12.6, 18.9), (10.6, 20.9)]))
    for v in (322.6, 323.4, 324.2):
        course(k, steel, deck, deck.at[:-1], [(0, y(v)), (0.06, y(v + 0.05)), (0, y(v + 0.1))])
    for i in range(72):
        s = deck.long * i / 72
        p, q = deck(s, y(321.4), 0), deck(s, y(325.0), -0.5)
        k.pipe(steel, [p, (p[0], y(324.2), p[2]), q], 0.05, 4)
    room = Walls(ringed([(9.4, 11.5), (7.4, 13.5)]))
    for i in range(8):
        a, b = room.at[i], room.at[i + 1]
        if b - a > 4:
            bays(k, room, a, b, 321.4, 327.4, trim, pane, plate, steel, 2.4)
        else:
            k.poly(trim, room(a, y(321.4)), room(b - 1e-6, y(321.4)), room(b - 1e-6, y(327.4)), room(a, y(327.4)))
    course(k, mast, room, room.at[:-1], [(0, y(327.2)), (0.5, y(327.5)), (0.55, y(328.1)), (-0.8, y(328.3)), (-0.8, y(330.0)), (-0.3, y(330.2)), (-0.35, y(330.8)), (-2.0, y(331.2)), (-2.0, y(332.4)), (-3.4, y(332.8))])
    k.poly(steel, *[room(s, y(332.8), -3.4) for s in room.at[:-1]])

    # The mast: a drum of glass, a tall lit strip on each side of it, and on the diagonals four wings in steps, ribbed like feathers.
    k.turned(plate, [(4.3, y(332)), (4.3, y(368))], 24, (C, 0, 0), angle=30)
    for i in range(4):
        a = TAU * i / 4
        u, w = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        F = Frame((C, 0, 0), w, u)
        for s0, s1 in ((-1.35, -0.12), (0.12, 1.35)):
            for j in range(9):
                v = 333.4 + j * 3.7
                k.poly(glass, *[F(s, y(q), 4.5) for s, q in ((s0, v), (s1, v), (s1, v + 3.3), (s0, v + 3.3))])
        for s in (-1.6, 0.0, 1.6):
            k.box(mast, (0.3, 35.2, 0.7), (s, y(332.8), 4.4), F)
        for j in range(10):
            k.box(steel, (3.2, 0.34, 0.5), (0, y(332.9 + j * 3.7), 4.35), F)
        b = a + TAU / 8
        u, w = (math.cos(b), math.sin(b)), (-math.sin(b), math.cos(b))
        F = Frame((C, 0, 0), w, u)
        for s, reach, top in ((-1.15, 0.86, 0.90), (0.0, 1.0, 1.0), (1.15, 0.86, 0.90), (-0.58, 0.93, 0.96), (0.58, 0.93, 0.96)):
            out = [(9.4, 332.0), (9.0, 338.0), (8.3, 344.6), (7.2, 345.4), (6.9, 352.0), (6.4, 357.8), (5.6, 358.4), (5.3, 364.0), (4.9, 367.6)]
            pts = [(4.0 + (d - 4.0) * reach, 332.0 + (v - 332.0) * top) for d, v in out]
            for e in (-1, 1):
                k.poly(mast, *[F(s + e * 0.19, y(v), d) for d, v in [(3.6, 332.0)] + pts + [(3.6, pts[-1][1])]])
            k.grid(mast, [[F(s - 0.19, y(v), d), F(s + 0.19, y(v), d)] for d, v in pts], angle=20)
    # The 101st and 102nd floors and the dome over them.
    k.turned(mast, [(4.6, y(367.2)), (5.0, y(368.4)), (6.1, y(369.6)), (6.3, y(370.0)), (6.3, y(370.9)), (6.0, y(371.1)), (6.0, y(371.5)), (5.2, y(371.6))], 32, (C, 0, 0), angle=30)
    k.turned(glass, [(5.0, y(371.6)), (5.0, y(374.2))], 32, (C, 0, 0), angle=30)
    for i in range(16):
        a = TAU * i / 16
        k.box(steel, (0.2, 2.7, 0.24), (C + math.cos(a) * 5.05, y(371.6), math.sin(a) * 5.05))
    k.turned(mast, [(5.1, y(374.1)), (5.8, y(374.3)), (5.8, y(374.9)), (5.2, y(375.2)), (5.0, y(376.6)), (4.4, y(377.0)), (4.2, y(378.4)), (3.4, y(378.8)), (3.1, y(380.4)), (1.7, y(381.4))], 32, (C, 0, 0), angle=30)
    # The antenna, in drums and rings of its own, up to a needle.
    for v0, v1, r in ((381, 388, 1.3), (388, 392, 2.1), (392, 397, 1.2), (397, 408, 1.6), (408, 421, 0.85), (421, 434, 0.5), (434, 443.2, 0.22)):
        k.turned(mast if r > 1.25 else dark, [(r, y(v0)), (r, y(v1))], 12, (C, 0, 0), angle=30)
        k.turned(steel, [(r, y(v1 - 0.3)), (r + 0.45, y(v1 - 0.2)), (r + 0.45, y(v1)), (r * 0.6, y(v1 + 0.1))], 12, (C, 0, 0), angle=30)
    for v in (399.2, 401.6, 404.0, 406.2, 411, 414, 417):
        r = 1.6 if v < 408 else 0.85
        for i in range(4):
            a = TAU * i / 4 + 0.4
            k.box(steel, (0.7, 1.5, 0.7), (C + math.cos(a) * (r + 0.3), y(v), math.sin(a) * (r + 0.3)))

    # ---- Fifth Avenue's doorway: four tall lights between stone piers, a stone eagle with folded wings on each of the outer two.
    F = Frame((0, 0, 64.6), (-1, 0), (0, 1))
    lit = mat("es_foyer", 0x6E5636, 0.35, 0.1, 0xFFC878, 0.22)
    for s in (-7.4, 7.4):
        k.box(trim, (2.2, 15.6, 1.7), (s, y(-1.0), 0.75), F)
        k.box(trim, (2.6, 0.7, 2.1), (s, y(14.6), 0.85), F)
        k.box(stone, (2.5, 1.9, 2.0), (s, y(-1.0), 0.8), F)
        # The eagle: breast, folded wings in ribs, a flat head turned in.
        e = 1 if s < 0 else -1
        k.box(trim, (1.3, 2.9, 1.2), (s, y(15.3), 0.95), F, 0.8)
        for q in (-1, 1):
            for j in range(4):
                k.box(trim, (0.24, 3.3 - j * 0.5, 0.5), (s + q * (0.72 + j * 0.2), y(15.3), 0.9 - j * 0.12), F, 0.9)
        k.box(trim, (0.8, 0.8, 0.9), (s + e * 0.12, y(18.1), 1.1), F, 0.85)
        k.box(trim, (0.75, 0.26, 0.4), (s + e * 0.7, y(18.35), 1.15), F, 0.6)
    for s in (-3.15, 0.0, 3.15):
        k.box(trim, (0.75, 14.9, 1.0), (s, y(-1.0), 0.5), F)
    for i in range(4):
        m = (i - 1.5) * 3.15
        w = 1.2 if i in (1, 2) else 1.45
        m += 0.12 * (i - 1.5)
        k.poly(pane, *[F(m + a, y(v), 0.12) for a, v in ((-w, 3.4), (w, 3.4), (w, 13.2), (-w, 13.2))])
        for a in (-w, -w / 3, w / 3, w):
            k.box(steel, (0.1, 9.9, 0.16), (m + a, y(3.3), 0.2), F)
        for j in range(8):
            k.box(steel, (2 * w, 0.09, 0.14), (m, y(3.4 + j * 1.4), 0.2), F)
        # Its doors, bright steel round dark glass, a light behind them.
        k.poly(lit, *[F(m + a, y(v), 0.05) for a, v in ((-w, 0), (w, 0), (w, 3.0), (-w, 3.0))])
        k.box(steel, (2 * w, 0.5, 0.5), (m, y(2.9), 0.35), F)
        for a in (-w, 0, w):
            k.box(steel, (0.16, 2.9, 0.2), (m + a, y(0), 0.2), F)
        for a in (-w / 2, w / 2):
            k.box(steel, (0.07, 2.9, 0.12), (m + a, y(0), 0.16), F)
            for b in (-0.14, 0.14):
                k.box(plate, (0.05, 0.9, 0.1), (m + a + b, y(0.75), 0.2), F)
        k.box(steel, (2 * w, 0.25, 0.2), (m, y(0), 0.2), F)
        k.box(steel, (2 * w, 0.12, 0.24), (m, y(1.15), 0.22), F)
    k.box(trim, (13.2, 3.2, 0.9), (0, y(13.6), 0.45), F)
    for j in range(3):
        k.box(trim, (13.6 - j * 0.5, 0.35, 1.2 - j * 0.15), (0, y(16.7 + j * 0.35), 0.5), F)
    return k.node("empire-state", 6.0, 0.55, 12, broad=True)


def eagle(k, steel, dark, at, turn, size=1.0):
    """One of the steel eagles of the 61st floor, looking out along its turn: ribs back from the head to the wall, a hooked beak."""
    c, s = math.cos(turn), math.sin(turn)

    def P(d, v, w):
        return (at[0] + (d * c - w * s) * size, at[1] + v * size, at[2] + (d * s + w * c) * size)
    # Sections from the wall out: how far, the foot, the top, half as wide at the foot and at the top.
    cut = [(-0.8, -1.5, 1.1, 1.5, 1.2), (0.6, -1.0, 1.05, 1.35, 1.05), (1.9, -0.5, 1.0, 1.1, 0.85), (2.0, -0.62, 1.16, 1.22, 0.95), (2.35, -0.6, 1.16, 1.2, 0.92), (2.45, -0.42, 1.0, 1.0, 0.8),
           (3.2, -0.35, 1.02, 0.85, 0.7), (3.9, -0.3, 0.86, 0.62, 0.5), (4.35, -0.45, 0.5, 0.34, 0.28), (4.5, -0.75, 0.0, 0.14, 0.12)]
    rows = [[P(d, lo, -a), P(d, mix(lo, hi, 0.55), -a * 1.08), P(d, hi, -b * 0.75), P(d, hi + 0.12, 0), P(d, hi, b * 0.75), P(d, mix(lo, hi, 0.55), a * 1.08), P(d, lo, a), P(d, lo - 0.1, 0)] for d, lo, hi, a, b in cut]
    k.grid(steel, rows, True, 25, True)
    for e in (-1, 1):
        # Feathers swept back along each side, and an eye.
        for j in range(4):
            v = -0.75 + j * 0.42
            k.grid(steel, [[P(-0.7, v - 0.25, e * 1.55), P(2.0, v + 0.22, e * 1.2)], [P(-0.7, v + 0.02, e * 1.72), P(2.0, v + 0.36, e * 1.32)], [P(-0.7, v + 0.1, e * 1.5), P(2.0, v + 0.42, e * 1.15)]], angle=20)
        k.poly(dark, P(3.0, 0.42, e * 0.93), P(3.55, 0.45, e * 0.78), P(3.5, 0.72, e * 0.72), P(3.05, 0.78, e * 0.84))


def chrysler():
    # The Chrysler Building from its 61st floor: eight steel eagles, a white brick bay on each side round at the top, and the crown,
    # six steel arches each way, each behind the last and higher, ribbed like a sunburst and full of three-cornered windows, up to the
    # needle. At the 31st, winged caps from a car's radiator. On Lexington Avenue the way in, a tall black portal round lit glass.
    k = Kit()
    steel, rib = mat("cy_steel", 0xC9D0D4, 0.26, 0.75), mat("cy_rib", 0xAEB6BB, 0.3, 0.7)
    brick, grey, pane = mat("cy_brick", 0xE2DED4, 0.8), mat("cy_wall", 0x9A9C9B, 0.85), mat("cy_pane", 0x37414A, 0.16, 0.5)
    lamp, dark = mat("cy_beam_w", 0x4A4F52, 0.3), mat("cy_iron", 0x25282B, 0.6, 0.3)
    X, Z = 5.2, 3.75
    sides = [Frame((X, 0, Z), (0, 1), (1, 0)), Frame((X, 0, Z), (-1, 0), (0, 1)), Frame((X, 0, Z), (0, -1), (-1, 0)), Frame((X, 0, Z), (1, 0), (0, -1))]

    # The block under the crown, its corners in bands of grey, and the brick bay on each side with three strips of windows.
    for F in sides:
        for e in (-1, 1):
            a, b = sorted((e * 6.2, e * 11.1))
            k.poly(brick, *[F(s, y(v), 11.1) for s, v in ((a, 198.6), (b, 198.6), (b, 221.5), (a, 221.5))])
            for j in range(6):
                v = 200.2 + j * 3.5
                k.poly(grey, *[F(s, y(q), 11.12) for s, q in ((a, v - 0.9), (b, v - 0.9), (b, v), (a, v))])
                for m in (e * 7.6, e * 9.6):
                    k.poly(pane, *[F(m + p, y(q), 11.13) for p, q in ((-0.6, v + 0.25), (0.6, v + 0.25), (0.6, v + 2.1), (-0.6, v + 2.1))])
        arc = [(math.cos(math.pi * j / 16) * 6.4, 220.6 + math.sin(math.pi * j / 16) * 6.4) for j in range(17)]
        k.poly(brick, *[F(s, y(v), 15.0) for s, v in [(6.4, 198.6)] + arc + [(-6.4, 198.6)]])
        ring = [(6.4, 198.6)] + arc + [(-6.4, 198.6)]
        k.grid(brick, [[F(s, y(v), d) for s, v in ring] for d in (15.0, 9.0)], angle=30)
        for m in (-3.9, 0.0, 3.9):
            top = 222 if m else 225
            for j in range(int((top - 200) / 3.5) + 1):
                v = 200.2 + j * 3.5
                for q in (-0.75, 0.75):
                    k.poly(pane, *[F(m + q + p, y(w), 15.03) for p, w in ((-0.62, v), (0.62, v), (0.62, v + 1.9), (-0.62, v + 1.9))])
                k.poly(steel, *[F(m + p, y(w), 15.03) for p, w in ((-1.4, v + 2.05), (1.4, v + 2.05), (1.4, v + 2.5), (0, v + 3.25), (-1.4, v + 2.5))])

    # The crown. Each tier: half its length, half its width, where its round springs, how high that is, how many windows a side has.
    tiers = [(14.4, 7.9, 221.1, 7.9, 0), (11.5, 10.9, 224.5, 11.0, 7), (10.3, 9.8, 233.0, 10.5, 7), (9.0, 8.5, 241.7, 9.8, 5), (7.4, 7.0, 250.5, 9.0, 5), (5.7, 5.4, 258.6, 8.4, 3), (4.0, 3.7, 266.4, 7.6, 1)]
    N = 32
    for t, (long, half, spring, rise, count) in enumerate(tiers):
        arc = lambda q, h, r, sp: [(math.cos(math.pi * j / N) * h * q, sp + math.sin(math.pi * j / N) * r * q) for j in range(N + 1)]  # noqa: E731
        outer = arc(1.0, half, rise, spring)
        foot = spring - (7.0 if t else 22.0)
        for F in sides:
            # The roof of the vault, in to where the next one stands on it.
            back = max(0.0, (tiers[t + 1][0] if t + 1 < len(tiers) else 1.2) - 2.6)
            k.grid(steel, [[F(s, y(v), d) for s, v in [(half, foot)] + outer + [(-half, foot)]] for d in (long, back)], angle=40)
            if not t:
                # The steel frame round the brick bay.
                inner = arc(1.0, 6.4, 6.4, 220.6)
                k.grid(steel, [[F(s, y(v), d) for s, v in [(h, foot)] + line + [(-h, foot)]] for line, h, d in ((outer, half, long), (outer, half, long + 0.95), (inner, 6.4, long + 0.95), (inner, 6.4, long + 0.5))], angle=30)
                continue
            _, low, base, up, _ = tiers[t - 1]
            inner = arc(0.96, low, up, base)
            # Its face, between its own round and that of the one before: ribs like a sunburst's.
            rows = [[F(s, y(v), long + (0.0 if j % 2 else 0.2)) for j, (s, v) in enumerate(line)] for line in (inner, [(mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)) for a, b in zip(inner, outer)], outer)]
            k.grid(rib, rows, angle=5)
            k.grid(steel, [[F(s, y(v), d) for s, v in line] for line, d in ((arc(0.965, half, rise, spring), long + 0.2), (arc(0.965, half, rise, spring), long + 0.5), (outer, long + 0.5), (outer, long))], angle=30)
            for i in range(count):
                a = math.pi / 2 + (0 if count == 1 else (i / (count - 1) * 2 - 1) * (1.02 if t == 1 else 0.9))
                p0 = (math.cos(a) * low, base + math.sin(a) * up)
                p1 = (math.cos(a) * half * 0.95, spring + math.sin(a) * rise * 0.95)
                r = (p1[0] - p0[0], p1[1] - p0[1])
                far = math.hypot(*r)
                u, w = (r[0] / far, r[1] / far), (-r[1] / far, r[0] / far)
                wide = min(1.35 - t * 0.09, far * 0.42)
                q = lambda d, s: (p0[0] + u[0] * d + w[0] * s, p0[1] + u[1] * d + w[1] * s)  # noqa: E731,B023
                tri = [q(far * 0.14, -wide), q(far * 0.14, wide), q(far * 0.9, 0)]
                rim = [q(far * 0.06, -wide - 0.28), q(far * 0.06, wide + 0.28), q(far * 1.0, 0)]
                k.poly(lamp, *[F(s, y(v), long + 0.42) for s, v in tri])
                k.grid(steel, [[F(s, y(v), d) for s, v in line + line[:1]] for line, d in ((tri, long + 0.42), (tri, long + 0.55), (rim, long + 0.5), (rim, long + 0.1))], angle=20)
    # The needle, four ribs up it.
    k.turned(steel, [(3.4, y(268)), (2.9, y(273)), (2.0, y(277)), (1.35, y(283)), (0.9, y(290)), (0.55, y(300)), (0.3, y(310)), (0.04, y(319))], 8, (X, 0, Z), turn=TAU / 16, angle=20)
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        F = Frame((X, 0, Z), (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a)))
        for e in (-0.12, 0.12):
            k.poly(steel, *[F(e, y(v), d) for d, v in ((0, 268), (4.1, 268), (3.0, 275), (1.9, 283), (1.2, 292), (0, 303))])

    # The eagles, two at each corner of the 61st floor, on a kerb of steel.
    for x, z, t in ((18, 9.5, 0.45), (9.6, 14.8, 1.12)):
        for a in (-1, 1):
            for b in (-1, 1):
                turn = math.atan2(b * math.sin(t), a * math.cos(t))
                eagle(k, steel, dark, (X + a * (x - 0.2), y(198.7), Z + b * (z - 0.2)), turn, 1.15)
    # The winged caps at the corners of the 31st.
    for a in (-1, 1):
        for b in (-1, 1):
            turn = math.atan2(b, a)
            c, s = math.cos(turn), math.sin(turn)
            p = (X + a * 18.6, 0, Z + b * 14.6)
            k.turned(steel, [(0.7, y(84.0)), (0.9, y(86.5)), (1.6, y(88.6)), (2.1, y(89.4)), (2.1, y(90.1)), (1.7, y(90.3)), (0.4, y(90.4))], 16, p, angle=30)
            k.ball(steel, 0.75, (p[0] + c * 1.7, y(91.0), p[2] + s * 1.7), (1, 0.9, 1), 10, 7)
            for e in (-1, 1):
                F = Frame((p[0] - s * e * 0.62, 0, p[2] + c * e * 0.62), (c, s), (-s * e, c * e))
                for j in range(5):
                    k.box(steel, (3.1 - j * 0.42, 0.34, 0.2), (0.35 - j * 0.42, y(90.6 + j * 0.42), 0.05 * j), F, 0.92)

    # ---- Lexington Avenue's portal.
    F = Frame((4.4, 0, -28.5), (1, 0), (0, -1))
    granite, white, zig = mat("cy_granite", 0x24262A, 0.25), mat("cy_glow", 0xE9ECE6, 0.5, 0, 0xEFF1E4, 0.55), mat("cy_green", 0x77867C, 0.45, 0.3)
    T, half = 12.6, 4.6
    edge = lambda v: mix(half, 2.6, max(0.0, (v - 4.0) / (T - 4.0)))  # noqa: E731
    # Black granite, stepping in to a narrower top.
    for e in (-1, 1):
        for d, w0, w1, h in ((0.95, 6.6, 4.6, 14.4), (0.6, 5.7, 3.7, 13.6)):
            lo = half if d == 0.6 else 5.7
            hi = 2.6 if d == 0.6 else 3.7
            q = [(e * lo, -1.0), (e * w0, -1.0), (e * w0, 4.0), (e * w1, h), (e * hi, h), (e * lo, 4.0)]
            k.poly(granite, *[F(s, y(v), d) for s, v in q])
            k.grid(granite, [[F(s, y(v), r) for s, v in q + q[:1]] for r in (d, -0.4)], angle=20)
    k.box(granite, (9.4, 1.5, 1.35), (0, y(13.2), 0.27), F)
    k.poly(white, *[F(s, y(v), 0.0) for s, v in ((-half, 3.4), (half, 3.4), (half, 4.0), (2.6, T + 0.8), (-2.6, T + 0.8), (-half, 4.0))])
    # Its bars: two uprights, the rows of panes between, a fan of them over the doors.
    for e in (-1, 1):
        k.pipe(steel, [F(e * 1.55, y(3.2), 0.12), F(e * 0.95, y(T + 0.6), 0.12)], 0.16, 4)
        k.pipe(steel, [F(e * edge(4.0), y(3.4), 0.12), F(e * edge(4.0), y(4.0), 0.12), F(e * edge(T), y(T), 0.12)], 0.14, 4)
        k.pipe(steel, [F(e * 4.4, y(6.4), 0.12), F(e * 2.6, y(3.4), 0.12)], 0.07, 4)
    for v in (6.4, 8.5, 10.6):
        k.pipe(steel, [F(-edge(v), y(v), 0.12), F(edge(v), y(v), 0.12)], 0.09, 4)
    for v in (7.45, 9.55, 11.6):
        k.pipe(dark, [F(-edge(v), y(v), 0.08), F(edge(v), y(v), 0.08)], 0.035, 4)
    for s in (-0.5, 0.0, 0.5, -2.1, 2.1, -2.9, 2.9):
        q = edge(T) / half
        k.pipe(dark, [F(s * 1.25, y(6.4), 0.08), F(s * q * 1.25, y(T), 0.08)], 0.035, 4)
    for s in (-1.1, -0.55, 0.0, 0.55, 1.1):
        k.pipe(dark, [F(0, y(6.3), 0.08), F(s, y(3.5), 0.08)], 0.04, 4)
    for e in (-1, 1):
        for j in range(4):
            pts = [F(e * (4.35 - 0.2 * i % 0.4), y(3.5 + 0.42 * i - 0.1 * j), 0.1) for i in range(7)]
            pts = [F(e * (4.45 - j * 0.34 - (0.22 if i % 2 else 0)), y(3.5 + 0.34 * i), 0.1) for i in range(max(2, 8 - 2 * j))]
            k.pipe(zig, pts, 0.055, 4)
    # A sill of steel points over the doors; three pairs of doors, each a steel leaf round an arrow of glass.
    k.box(zig, (2 * half, 0.5, 0.5), (0, y(2.95), 0.2), F)
    for i in range(7):
        s = (i - 3) * 1.5
        big = i % 2 == 1
        a, h = (0.42, 1.25) if big else (0.24, 0.8)
        tip, b = F(s, y(3.0 + h), 0.3), [F(s - a, y(2.95), 0.42), F(s, y(2.95), 0.75), F(s + a, y(2.95), 0.42)]
        k.poly(steel, b[0], b[1], tip)
        k.poly(steel, b[1], b[2], tip)
    inside = mat("cy_lamp", 0xD98F4C, 0.6, 0, 0xE08A3C, 0.35)
    for m in (-3.05, 0.0, 3.05):
        k.poly(inside, *[F(m + a, y(v), -0.3) for a, v in ((-1.45, 0), (1.45, 0), (1.45, 2.95), (-1.45, 2.95))])
        for e in (-1, 1):
            c = m + e * 0.7
            for a in (-0.62, 0.62):
                k.box(steel, (0.22, 2.9, 0.12), (c + a, y(0), 0.0), F)
            k.poly(steel, *[F(c + a, y(v), 0.06) for a, v in ((-0.66, 0), (0.66, 0), (0.66, 1.0), (0, 0.62), (-0.66, 1.0))])
            k.box(steel, (1.3, 0.3, 0.12), (c, y(2.65), 0.0), F)
            k.box(steel, (1.25, 0.09, 0.2), (c, y(1.35), 0.08), F)
    for e in (-1, 1):
        k.box(granite, (0.3, 2.95, 0.7), (e * 1.52, y(0), 0.1), F)
    return k.node("chrysler", 6.0, 0.55, 12, broad=True)


# ---------------------------------------------------------------- The tower across the end of Park Avenue

def resting(gown):
    """Someone lying back on an elbow, legs stretched to their left: a god in a winged hat, or a goddess among sheaves."""
    J = {"strong": 1.0 if gown else 1.2, "hips": (0, 0.15, 0.05), "chest": (-0.02, 0.36, 0.06), "neck": (0.0, 0.465, 0.055), "head": (0.03, 0.555, 0.04),
         "arm_l": ((0.0, 0.43, -0.065), (0.08, 0.31, -0.13), (0.12, 0.27, -0.24)), "arm_r": ((0.0, 0.43, 0.17), (-0.05, 0.42, 0.29), (0.03, 0.56, 0.31)) if gown else ((0.0, 0.43, 0.17), (-0.04, 0.28, 0.25), (0.05, 0.16, 0.27)),
         "leg_l": ((0.02, 0.14, 0.0), (0.12, 0.27, -0.19), (0.11, 0.06, -0.31)), "leg_r": ((0.03, 0.12, 0.08), (0.14, 0.12, -0.16), (0.10, 0.05, -0.43))}
    f, _, _ = sculpt.body(J)

    def field(P):
        x, v, z = P[..., 0], P[..., 1], P[..., 2]
        d = f(P)
        cloth = 0.009 * np.sin(z * 95 + v * 60 + x * 40)
        for a, b, r0, r1 in (((0.02, 0.13, 0.08), (0.13, 0.13, -0.14), 0.075, 0.055), ((0.13, 0.12, -0.14), (0.08, 0.05, -0.36), 0.055, 0.045)) if gown else (((0.03, 0.12, 0.08), (0.11, 0.11, -0.10), 0.07, 0.045),):
            d = sculpt.melt(d, sculpt.limb(P, a, b, r0, r1) + cloth, 0.03)
        if gown:
            d = sculpt.melt(d, sculpt.limb(P, (0.03, 0.56, 0.31), (0.03, 0.70, 0.31), 0.022, 0.05) + 0.008 * np.sin(v * 90 + z * 80), 0.01)
        else:
            d = sculpt.melt(d, sculpt.egg(P, (0.03, 0.592, 0.04), (0.075, 0.018, 0.072)), 0.006)
            d = sculpt.melt(d, sculpt.egg(P, (0.02, 0.612, 0.04), (0.046, 0.034, 0.046)), 0.008)
        d = sculpt.melt(d, sculpt.egg(P, (-0.05, 0.05, 0.16), (0.14, 0.10, 0.18)) + 0.016 * np.sin(z * 45) * np.sin(x * 50), 0.03)
        return np.maximum(d, -v)
    return sculpt.cutdown(*sculpt.net(field, (-0.24, -0.02, -0.52), (0.28, 0.80, 0.42), 0.0115), 1500)


def helmsley():
    # The New York Central's tower of 1929 across the end of Park Avenue: a limestone front that curves out to its wings, the avenue
    # going in through its two arches, a clock between Mercury and Ceres over the door; the shaft, floodlit in the colours of the
    # season; its columned crown, and on that a green copper roof set with round windows, a gilded lantern at the top.
    k = Kit()
    shaft, crown = mat("hb_beam_a", 0xC9BDA4, 0.88), mat("hb_beam_b", 0xCDC2AA, 0.86)
    stone, brick, carved = mat("hb_stone", 0xDAD1BC, 0.88), mat("hb_brick", 0xC3B69C, 0.92), mat("hb_carved", 0xD2C8B1, 0.86)
    pane, dark, plate = mat("hb_pane", 0x3A464F, 0.16, 0.5), mat("hb_dark", 0x20262A, 0.3, 0.3), mat("hb_plate", 0x56605C, 0.55, 0.3)
    copper, seam, gold = mat("hb_copper", 0x79AE96, 0.62, 0.15), mat("hb_seam", 0x5F917C, 0.6, 0.2), mat("hb_gold", 0xC79A45, 0.34, 0.7)
    bronze, iron = mat("hb_bronze", 0xB08F62, 0.5, 0.3), mat("hb_iron", 0x2C2D2C, 0.6, 0.3)
    warm, vault, face = mat("hb_door_beam_w", 0x9B7A45, 0.4), mat("hb_vault", 0x35332F, 0.9), mat("hb_dial_beam_w", 0xF1EAD6, 0.5)
    M, X = 24.6, 5.2                                     # (Its middle: across the avenue, and along it.)
    way = lambda c: Frame((28.1, 0, c), (0.0, 1.0), (1.0, 0.0))  # noqa: E731

    # The front, from one wing round the curve, across, and round out to the other.
    R, n = 4.2, 6
    turn1 = [(32.1 - R * math.sin(math.pi / 2 * i / n), 5.6 - R * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)]
    turn2 = [(x, 2 * 24.5 - z) for x, z in reversed(turn1)]
    W = Walls([(32.1, -36.1)] + turn1 + turn2 + [(32.1, 68.6), (-28.6, 68.6), (-28.6, -36.1)])
    c0, c1 = W.at[1], W.at[1 + n]
    e0, e1 = W.at[2 + n], W.at[2 + 2 * n]
    end = W.at[3 + 2 * n]
    S = lambda z: c1 + (z - 5.6)  # noqa: E731
    F = lambda s, v, d=0.0: W(S(s), v, d)  # noqa: E731
    k.poly(stone, *[W(s, y(v), 0) for s, v in ((c0, 0), (c0, 14.9))], *[W(s, y(v), -0.7) for s, v in ((c0, 14.9), (c0, 0))])

    # Its two arches for the avenue, a carved border round each, the vault's dark over the way in.
    mid = 23.95
    span = ((11.0, 5.6, 17.0), (36.9, 30.9, 43.4))
    for m, a, b in span:
        k.arch(stone, F, a, b, y(0), y(12.6), m, 4.7, y(6.9), None, 0.66, 16, (0.55, 0.16))
        k.poly(vault, *[F(m + 4.7 * math.cos(math.pi * i / 16), y(6.9) + 4.7 * math.sin(math.pi * i / 16), -0.6) for i in range(17)], F(m - 4.7, y(4.35), -0.6), F(m + 4.7, y(4.35), -0.6))
        for r_ in (4.3, 3.7):                              # (The ribs of it, further in.)
            k.grid(carved, [[F(m + (r_ + w) * math.cos(math.pi * i / 16), y(6.7) + (r_ + w) * math.sin(math.pi * i / 16), -0.55) for i in range(17)] for w in (0.0, 0.16)], angle=30)
        for e in (-1, 1):
            k.box(stone, (0.34, 0.5, 0.9), (m + e * 4.86, y(6.5), -0.2), F)
            k.relief(carved, F, m + e * 5.45 - 0.27, m + e * 5.45 + 0.27, y(0.9), y(12.3), 2, 46, lambda s, v: 0.03 + 0.13 * abs(math.sin(v * 2.4)) * abs(math.cos(s * 5.0 + v * 1.2)))
        k.relief(carved, F, m - 5.7, m + 5.7, y(12.0), y(12.5), 46, 2, lambda s, v: 0.03 + 0.13 * abs(math.sin(s * 2.4)))
        k.grid(carved, [[F(m + e * w, y(v), d) for e in (-1, 1)] for v, d, w in ((11.0, 0.1, 0.34), (11.3, 0.55, 0.42), (12.0, 0.42, 0.5), (12.7, 0.85, 0.58), (13.2, 0.8, 0.62), (13.2, 0.0, 0.62))], angle=30)
        for e in (-1, 1):
            k.poly(carved, *[F(m + e * w, y(v), d) for v, d, w in ((11.0, 0.0, 0.34), (11.0, 0.1, 0.34), (11.3, 0.55, 0.42), (12.0, 0.42, 0.5), (12.7, 0.85, 0.58), (13.2, 0.8, 0.62), (13.2, 0.0, 0.62))])

    # The doorway between them: a tall window of lit bronze, its hood, a window in a carved frame over it.
    a, b = 17.0, 30.9
    l, r = mid - 1.75, mid + 1.75
    for s0, s1, v0, v1 in ((a, l, 0, 12.6), (r, b, 0, 12.6), (l, r, 6.9, 9.3), (l, r, 11.2, 12.6)):
        flat(k, stone, F, s0, s1, v0, v1)
    for s0, s1, v0, v1, m, deep in ((l, r, 0.0, 6.9, warm, 0.5), (l, r, 9.3, 11.2, pane, 0.4)):
        k.grid(stone, [[F(s, y(v), d) for s, v in ((s0, v0), (s0, v1), (s1, v1), (s1, v0))] for d in (0.0, -deep)], angle=20)
        flat(k, m, F, s0, s1, v0, v1, -deep)
    for i in range(6):
        k.box(iron, (0.1, 6.9, 0.12), (l + 3.5 * i / 5, y(0), -0.42), F)
    for v in (2.5, 3.4, 4.3, 5.2, 6.1, 6.8):
        k.box(iron, (3.5, 0.1, 0.12), (mid, y(v), -0.42), F)
    k.box(iron, (3.5, 0.5, 0.16), (mid, y(2.45), -0.42), F)
    for s, w, v, h, d in ((l - 0.4, 0.8, 0, 7.3, 0.2), (r + 0.4, 0.8, 0, 7.3, 0.2), (mid, 5.1, 6.9, 0.7, 0.22), (mid, 5.6, 7.6, 0.28, 0.6), (mid, 5.9, 7.88, 0.24, 0.85), (mid, 3.9, 8.12, 0.3, 0.3)):
        k.box(stone, (w, h, d), (s, y(v), d / 2), F)
    for s0, s1, v0, v1 in ((l - 1.0, l, 8.6, 11.9), (r, r + 1.0, 8.6, 11.9), (l, r, 8.45, 9.3), (l, r, 11.2, 12.0)):
        k.relief(carved, F, s0, s1, y(v0), y(v1), max(3, round((s1 - s0) * 4)), max(3, round((v1 - v0) * 4)), lambda s, v: 0.06 + 0.22 * abs(math.sin(s * 3.1 + v * 1.7) * math.cos(v * 2.9 - s)))
    for q in range(2):
        k.box(iron, (0.09, 1.9, 0.1), (l + 3.5 * (q + 1) / 3, y(9.3), -0.34), F)
    k.box(iron, (3.5, 0.09, 0.1), (mid, y(10.4), -0.34), F)
    k.box(carved, (0.95, 1.5, 0.6), (mid, y(11.7), 0.3), F)
    for e in (-1, 1):
        k.relief(carved, F, mid + e * 4.05 - 0.25, mid + e * 4.05 + 0.25, y(0.9), y(12.3), 2, 46, lambda s, v: 0.03 + 0.13 * abs(math.sin(v * 2.4)) * abs(math.cos(s * 5.0 + v * 1.2)))
        # A flag either side, on a pole leaning out from its bronze boss.
        p, q = F(mid + e * 5.35, y(4.3), 0.15), F(mid + e * 5.35, y(9.7), 3.0)
        k.pipe(mat("wf_pole", 0xDAD9D2, 0.45, 0.1), [p, q], [0.08, 0.05], 6)
        k.poly(iron, *disc(F, 0.5, 0.12, mid + e * 5.35, y(4.2), 12))
        k.ball(iron, 0.3, F(mid + e * 5.35, y(4.2), 0.12), (0.6, 1, 1), 8, 5)
        flown(k, q, 0, 2.7, 1.55, "stars", (-0.35, 0.94))

    # The two curves: a way through for people at the foot, lit; a window over it hung with carving.
    for s0, s1 in ((c0, c1), (e0, e1)):
        at = lambda q: mix(s0, s1, q)  # noqa: E731
        stops = [at(i / n) for i in range(n + 1)]
        for (p, q) in ((0, 1), (n - 1, n)):
            k.grid(stone, [[W(stops[i], y(v), 0) for i in (p, q)] for v in (0, 12.6)])
        inner = stops[1:n]
        for v0, v1 in ((5.2, 8.7), (10.9, 12.6)):
            k.grid(stone, [[W(s, y(v), 0) for s in inner] for v in (v0, v1)], angle=40)
        core = stops[2:n - 1]
        for p, q in ((1, 2), (n - 2, n - 1)):
            k.grid(stone, [[W(stops[i], y(v), 0) for i in (p, q)] for v in (8.7, 10.9)])
        k.grid(pane, [[W(s, y(v), -0.3) for s in core] for v in (8.7, 10.9)], angle=40)
        k.grid(warm, [[W(s, y(v), -0.5) for s in inner] for v in (0.0, 5.2)], angle=40)
        k.grid(stone, [[W(s, y(5.2), d) for s in inner] for d in (0.0, -0.5)], angle=20)
        for s in (inner[0], inner[-1]):
            k.poly(stone, W(s, y(0), 0), W(s, y(5.2), 0), W(s, y(5.2), -0.5), W(s, y(0), -0.5))
        for s in core:
            k.box(iron, (0.09, 2.2, 0.12), (s, y(8.7), -0.24), W)
        k.grid(iron, [[W(s, y(v), -0.2) for s in core] for v in (9.75, 9.87)])
        course(k, stone, W, inner, [(0, y(5.2)), (0.22, y(5.3)), (0.22, y(5.55)), (0, y(5.65))])
        course(k, stone, W, inner, [(0, y(8.3)), (0.3, y(8.45)), (0.3, y(8.65)), (0, y(8.72))])
        k.relief(carved, W, core[0] - 0.6, core[-1] + 0.6, y(10.95), y(12.3), 14, 6, lambda s, v: 0.06 + 0.26 * abs(math.sin(s * 3.4 + v * 1.4) * math.cos(v * 2.6 - s)))

    # The beam and cornice right along it, blocks close under it.
    stops = [0.0, c0 - 0.01] + [mix(c0, c1, i / n) for i in range(n + 1)] + [mix(e0, e1, i / n) for i in range(n + 1)] + [e1 + 0.01, end]
    k.grid(stone, [[W(s, y(v), d) for s in stops] for d, v in ((0, 12.5), (0.12, 12.55), (0.12, 12.85), (0.2, 12.95), (0.05, 13.05), (0.05, 13.85), (0.22, 13.95), (0.26, 14.15), (1.0, 14.35), (1.05, 14.6), (1.2, 14.85), (1.2, 14.95), (0.0, 15.05), (-0.9, 15.05))], angle=20)
    count = round(end / 0.85)
    for i in range(count):
        s = end * (i + 0.5) / count
        k.box(stone, (0.36, 0.26, 0.66), (s, y(14.08), 0.55), W)

    # Over the middle the clock, Mercury on its east side and Ceres on its west; a carved shield toward each end.
    O = Frame((28.3, 0, mid), (0.0, 1.0), (1.0, 0.0))
    k.box(carved, (7.4, 0.35, 1.3), (0, y(15.0), 0.0), O)
    cy = 17.25
    rim = lambda q, d, m: k.grid(m, [[O(math.cos(TAU * i / 24) * r_, y(cy) + math.sin(TAU * i / 24) * r_, d_) for i in range(24)] for r_, d_ in zip(q, d)], True, 30)  # noqa: E731
    rim((1.45, 1.5, 1.72, 1.95, 2.0), (0.42, 0.6, 0.66, 0.5, -0.4), carved)
    k.poly(face, *disc(O, 1.46, 0.42, 0, y(cy), 24))
    for i in range(12):
        t = TAU * i / 12
        k.poly(iron, *[O(math.sin(t) * r_ + math.cos(t) * w, y(cy) + math.cos(t) * r_ - math.sin(t) * w, 0.45) for r_, w in ((1.05, -0.05), (1.05, 0.05), (1.34, 0.06), (1.34, -0.06))])
    for t, long in ((TAU * 10.15 / 12, 0.75), (TAU * 9 / 60, 1.12)):
        k.poly(iron, *[O(-math.sin(t) * r_ + math.cos(t) * w, y(cy) + math.cos(t) * r_ + math.sin(t) * w, 0.48) for r_, w in ((-0.2, -0.05), (-0.2, 0.05), (long, 0.03), (long, -0.03))])
    for e in (-1, 1):
        k.pipe(carved, [O(e * s, y(v), 0.25) for s, v in ((0.35, 19.55), (1.0, 19.35), (1.55, 18.85), (1.95, 18.2), (2.2, 17.4), (2.1, 16.4), (2.5, 15.5))], [0.22, 0.3, 0.26, 0.22, 0.24, 0.3, 0.4], 6)
        k.ball(carved, 0.42, O(e * 0.75, y(19.6), 0.25), (1, 0.8, 0.8), 7, 5)
    k.relief(carved, O, -1.0, 1.0, y(19.0), y(20.1), 8, 5, lambda s, v: 0.15 + 0.45 * abs(math.cos(s * 1.5)) * abs(math.sin(v * 2.7)))
    k.ball(carved, 0.36, O(0, y(20.1), 0.2), (1, 1.1, 0.9), 7, 5)
    front, size = 0.0, 5.7
    for e, gown in ((1, False), (-1, True)):
        points, faces = resting(gown)
        j = -1 if e > 0 else 1                          # (Feet away from the clock.)
        k.add(carved, [(28.35 + x * size, y(15.3) + v * size, mid + e * 3.7 + z * j * size) for x, v, z in points], [tuple(f[::j]) for f in faces], 55)
    for s in (mid - 13.2, mid + 13.2, mid - 27.5, mid + 27.5):
        base = 28.3 if abs(s - mid) < 20 else 32.3
        C = Frame((base, 0, s), (0.0, 1.0), (1.0, 0.0))
        k.ball(carved, 1.0, C(0, y(16.5), 0.0), (0.4, 1.15, 0.78), 12, 8)
        for e in (-1, 1):
            k.pipe(carved, [C(e * a_, y(v), 0.1) for a_, v in ((1.35, 15.15), (1.0, 15.8), (1.12, 16.6), (0.85, 17.4), (0.3, 17.95))], [0.34, 0.2, 0.24, 0.2, 0.22], 6)
        k.ball(carved, 0.34, C(0, y(18.05), 0.05), (0.8, 1, 1), 6, 5)

    # The shaft: tall windows in pairs over dark metal, plain piers between, from the clock to the columns.
    T = lambda s, v, d=0.0: (27.62 + d, v, s)  # noqa: E731
    z0, z1, foot, top = 6.0, 43.2, 15.0, 109.3

    def paired(P, a, b, v0, v1, count, wall, floor=3.65, deep=0.45, inner=0.24, outer=0.95):
        """Count bays of wall from a to b, two windows in each, floor over floor."""
        step, floors = (b - a) / count, max(1, round((v1 - v0) / floor))
        high = (v1 - v0) / floors
        edge = [a]
        for i in range(count):
            m = a + step * (i + 0.5)
            edge += [m - step / 2 + outer, m - inner, m + inner, m + step / 2 - outer]
        edge.append(b)
        for i in range(0, len(edge), 2):
            p, q = edge[i], edge[i + 1]
            k.poly(wall, *[P(s, y(v), 0) for s, v in ((p, v0), (q, v0), (q, v1), (p, v1))])
            for s in (p, q):
                if a + 0.01 < s < b - 0.01:
                    k.poly(wall, P(s, y(v0), 0), P(s, y(v0), -deep), P(s, y(v1), -deep), P(s, y(v1), 0))
        for i in range(1, len(edge) - 1, 2):
            p, q = edge[i], edge[i + 1]
            for j in range(floors):
                f = v0 + j * high
                k.poly(plate, *[P(s, y(v), -deep * 0.7) for s, v in ((p, f), (q, f), (q, f + high * 0.36), (p, f + high * 0.36))])
                k.poly(pane, *[P(s, y(v), -deep) for s, v in ((p, f + high * 0.36), (q, f + high * 0.36), (q, f + high), (p, f + high))])
            k.box(plate, (0.09, v1 - v0, 0.1), ((p + q) / 2, y(v0), -deep + 0.06), P)
        return [a + step * i for i in range(count + 1)]

    paired(T, z0, z1, foot, top, 7, shaft)
    for s in (z0, z1):
        k.poly(shaft, T(s, y(foot), 0), T(s, y(top), 0), T(s, y(top), -0.6), T(s, y(foot), -0.6))
    # The curved ends of the wings over the front, with their cornice, and the balls along that.
    for s0, s1 in ((c0, c1), (e0, e1)):
        paired(W.part(0.0), s0, s1, 15.0, 63.4, 2, brick, 3.72, 0.35, 0.2, 0.6)
    eaves = ((0, 63.3), (0.2, 63.5), (0.2, 64.4), (0.75, 64.9), (0.85, 65.5), (0.85, 65.7), (-0.6, 65.9))
    for part in (stops[2:3 + n], stops[3 + n:4 + 2 * n]):
        k.grid(stone, [[W(s, y(v), d) for s in part] for d, v in eaves], angle=20)
    for s0, s1 in ((0.0, c0), (e1, end)):
        k.grid(stone, [[W(s, y(v), d) for s in (s0, s1)] for d, v in ((-0.6, 63.3),) + eaves[1:]], angle=20)
    for s in [i * 4.7 + 0.8 for i in range(8)] + [mix(c0, c1, 0.5)] + [mix(e0, e1, 0.5)] + [e1 + i * 4.9 + 0.6 for i in range(5)]:
        x, _, z = W(s, 0, 0.2)
        k.turned(carved, [(0.5, 0), (0.5, 0.5), (0.22, 0.7), (0.5, 1.2), (0.42, 1.7), (0.1, 2.1), (0.0, 2.4)], 6, (x, y(65.7), z))

    # The crown: three storeys behind columns, a carved beam, a storey between brackets, a balustrade.
    sides = [(Frame((27.3, 0, M), (0.0, 1.0), (1.0, 0.0)), 18.6, 7), (Frame((-16.9, 0, M), (0.0, -1.0), (-1.0, 0.0)), 18.6, 7),
             (Frame((X, 0, 43.2), (-1.0, 0.0), (0.0, 1.0)), 22.1, 8), (Frame((X, 0, 6.0), (1.0, 0.0), (0.0, -1.0)), 22.1, 8)]
    for G, h, count in sides:
        k.cornice(crown, G, -h - 0.7, h + 0.7, [(0, y(108.6)), (0.35, y(108.9)), (0.7, y(109.4)), (0.9, y(109.5)), (0.9, y(109.9)), (0.62, y(110.0)), (0.62, y(110.6)), (0, y(110.6))])
        at = paired(lambda s, v, d=0.0: G(s, v, d + 0.05), -h, h, 110.5, 121.4, count, crown, 3.63, 0.5, 0.2, 0.85)
        for s in at:
            s = max(-h + 0.35, min(h - 0.35, s))
            k.turned(crown, [(0.86, 0), (0.86, 0.35), (0.68, 0.55), (0.66, 4.0), (0.58, 9.35), (0.7, 9.45), (0.66, 9.7), (0.95, 10.45), (0.95, 10.75)], 10, G(s, y(110.6), 0.75))
            k.box(crown, (1.9, 0.3, 1.9), (s, y(121.2), 0.75), G)
            # (Over it a block in the beam, a scrolled bracket up to the balustrade.)
            k.box(crown, (1.5, 2.4, 1.0), (s, y(121.5), 0.75), G)
            k.grid(crown, [[G(s + e * 0.5, y(v), d) for e in (-1, 1)] for v, d in ((124.1, 1.0), (125.0, 1.12), (125.8, 0.7), (126.6, 0.85), (127.2, 1.35), (127.5, 1.4))], angle=40)
            for e in (-1, 1):
                k.poly(crown, *[G(s + e * 0.5, y(v), d) for v, d in ((124.1, 0.0), (124.1, 1.0), (125.0, 1.12), (125.8, 0.7), (126.6, 0.85), (127.2, 1.35), (127.5, 1.4), (127.5, 0.0))])
            k.box(crown, (1.0, 1.5, 0.8), (s, y(127.7), 1.05), G)
            k.ball(crown, 0.42, G(s, y(129.45), 1.05), (1, 1, 1), 6, 5)
        entablature(k, crown, G, -h - 0.6, h + 0.6, 121.4, 124.1, 0.6, 0.95, 0.9)
        for s, t in zip(at, at[1:]):
            k.relief(crown, G, s + 0.9, t - 0.9, y(122.5), y(123.2), 12, 3, lambda u, v: 0.62 + 0.2 * abs(math.sin(u * 2.8)) * abs(math.sin(v * 4.0)))
        paired(lambda s, v, d=0.0: G(s, v, d + 0.12), -h, h, 124.0, 127.5, count, crown, 3.5, 0.4, 0.2, 0.95)
        k.cornice(crown, G, -h - 1.2, h + 1.2, [(0, y(127.2)), (0.5, y(127.35)), (1.1, y(127.55)), (1.25, y(127.75)), (0.8, y(127.8)), (0.8, y(127.8))])
        k.cornice(crown, G, -h - 1.1, h + 1.1, [(0.85, y(128.85)), (1.2, y(128.85)), (1.2, y(129.1)), (0.85, y(129.1)), (0.85, y(128.85))])
        posts = round(2 * h / 0.62)
        for i in range(posts):
            k.box(crown, (0.2, 1.1, 0.2), (-h + 2 * h * (i + 0.5) / posts, y(127.78), 1.02), G, 0.8)
        # The storey set back over it, a gilded band under the eaves.
        paired(lambda s, v, d=0.0: G(s, v, d - 1.2), -h + 1.2, h - 1.2, 127.8, 131.0, count, crown, 3.2, 0.4, 0.2, 1.0)
        k.cornice(gold, G, -h + 0.7, h - 0.7, [(-1.3, y(130.9)), (-0.95, y(131.0)), (-0.7, y(131.35)), (-0.7, y(131.6))], False)
        k.cornice(seam, G, -h + 0.7, h - 0.7, [(-0.7, y(131.6)), (-0.6, y(131.75)), (-0.9, y(131.9)), (-1.9, y(131.9))], False)
        k.poly(stone, *[G(s, y(127.8), d) for s, d in ((-h - 1.0, 1.0), (h + 1.0, 1.0), (h - 1.2, -1.2), (-h + 1.2, -1.2))])

    # The roof: copper in standing seams, hipped to the lantern's foot.
    low, high_, r0 = 131.8, 149.2, 2.95
    for G, h, count in sides:
        far = 22.1 if h < 20 else 18.6                      # (How far that side is from the middle.)
        L = lambda s, v, d=0.0: G(s * mix(h - 1.7, r0, (v - low) / (high_ - low)), y(v), -mix(1.7, far - r0, (v - low) / (high_ - low)) + d)  # noqa: E731
        tilt = lambda v: -mix(1.7, far - r0, (v - low) / (high_ - low))  # noqa: E731
        k.grid(copper, [[L(-1 + 2 * i / 4, v) for i in range(5)] for v in (low, high_)], angle=10)
        for i in range(1, 16):
            s = -1 + 2 * i / 16
            # (Straight up the slope, each stopping at the hip.)
            v1 = min(high_, low + (high_ - low) * (h - 1.7 - abs(s) * (h - 1.7)) / (h - 1.7 - r0)) if abs(s) * (h - 1.7) > r0 else high_
            a_ = s * (h - 1.7)
            k.pipe(seam, [G(a_, y(low), tilt(low) + 0.03), G(a_, y(v1), tilt(v1) + 0.03)], 0.09, 3, caps=False)
        k.pipe(seam, [L(-1, low), L(-1, high_)], 0.26, 6)
        # Round windows in rows, big ones lowest, each in a wreath.
        for v, across, r_ in ((137.0, (2.55, 7.4), 0.82), (140.4, (2.5, 4.9), 0.68), (143.4, (2.3,), 0.55)):
            for s in [e * q for q in across for e in (-1, 1)]:
                d = tilt(v)
                P = lambda a_, b_, c_: G(s + a_, y(v) + b_, d + c_)  # noqa: E731
                k.grid(copper, [[P(math.cos(TAU * i / 10) * q, math.sin(TAU * i / 10) * q, c_) for i in range(10)] for q, c_ in ((r_ * 1.5, -1.0), (r_ * 1.5, 0.55), (r_ * 1.25, 0.8), (r_, 0.62))], True, 40)
                k.poly(dark, *[P(math.cos(TAU * i / 10) * r_, math.sin(TAU * i / 10) * r_, 0.6) for i in range(10)])
                k.ball(seam, r_ * 0.4, P(0, r_ * 1.45, 0.65), (1, 1, 1), 5, 4)
        # Three stone dormers side by side at its foot under gilded crests, a small copper one to each side.
        for q in (-1, 0, 1):
            s = q * 4.7
            D = lambda a_, v, d=0.0: G(s + a_, v, d - 1.75)  # noqa: E731
            for a0, a1, v0, v1 in ((-2.3, -1.65, 131.8, 134.9), (-0.2, 0.2, 131.8, 134.9), (1.65, 2.3, 131.8, 134.9), (-1.65, -0.2, 131.8, 132.4), (0.2, 1.65, 131.8, 132.4), (-1.65, -0.2, 134.3, 134.9), (0.2, 1.65, 134.3, 134.9)):
                k.poly(crown, *[D(a_, y(v)) for a_, v in ((a0, v0), (a1, v0), (a1, v1), (a0, v1))])
            for a0, a1 in ((-1.65, -0.2), (0.2, 1.65)):
                k.poly(pane, *[D(a_, y(v), -0.25) for a_, v in ((a0, 132.4), (a1, 132.4), (a1, 134.3), (a0, 134.3))])
            k.box(crown, (4.9, 0.4, 3.6), (0, y(134.9), -1.55), D)
            for e in (-1, 1):
                k.poly(crown, *[D(e * 2.3, y(v), d) for v, d in ((131.8, 0), (134.9, 0), (134.9, -3.2), (131.8, -3.2))])
            arc = [(-1.9 + 3.8 * i / 10, 135.3 + 0.95 * math.sin(math.pi * i / 10) ** 0.8) for i in range(11)]
            k.grid(gold, [[D(a_, y(v), d) for a_, v in arc] for d in (0.25, -0.35)], angle=50)
            k.poly(gold, *[D(a_, y(v), 0.25) for a_, v in arc])
            k.ball(gold, 0.42, D(0, y(136.6), 0.0), (1, 1.2, 0.8), 6, 5)
            for e in (-1, 1):
                k.ball(gold, 0.26, D(e * 2.0, y(135.55), 0.0), (1, 1, 0.8), 5, 4)
        for e in (-1, 1):
            D = lambda a_, v, d=0.0: G(e * 9.6 + a_, v, d - 1.9)  # noqa: E731
            k.box(copper, (2.2, 2.1, 2.4), (0, y(131.8), -1.0), D)
            k.poly(pane, *[D(a_, y(v), 0.23) for a_, v in ((-0.7, 132.2), (0.7, 132.2), (0.7, 133.6), (-0.7, 133.6))])
            k.grid(copper, [[D(a_, y(v), d) for a_, v in ((-1.4, 133.8), (0, 135.0), (1.4, 133.8))] for d in (0.5, -2.6)], angle=20)
            k.poly(copper, *[D(a_, y(v), 0.5) for a_, v in ((-1.4, 133.8), (1.4, 133.8), (0, 135.0))])
        # The stack up the middle of the slope.
        d = tilt(140.5)
        for w, v, t, deep in ((1.9, 137.6, 5.2, 2.6), (2.3, 142.8, 0.4, 3.0), (1.5, 143.2, 1.0, 1.6), (1.9, 144.2, 0.3, 2.0)):
            k.box(crown, (w, t, deep), (0, y(v), d - 0.2), G)
        k.poly(dark, *[G(a_, y(v), d + 1.13) for a_, v in ((-0.45, 138.6), (0.45, 138.6), (0.45, 141.6), (-0.45, 141.6))])
        k.ball(crown, 0.45, G(0, y(144.9), d - 0.2), (1, 1.2, 1), 6, 5)
    # Tall chimneys at its corners like little temples.
    for ex in (-1, 1):
        for ez in (-1, 1):
            x, z = X + ex * 19.4, M + ez * 13.1
            for w, v, t in ((2.0, 131.8, 0.8), (1.6, 132.6, 3.4), (2.1, 136.0, 0.3), (0.0, 0, 0), (2.1, 137.5, 0.3), (1.3, 137.8, 0.5)):
                if w:
                    k.box(crown, (w, t, w), (x, y(v), z))
            for a_ in (-0.75, 0.75):
                for b_ in (-0.75, 0.75):
                    k.box(crown, (0.36, 1.25, 0.36), (x + a_, y(136.3), z + b_))
            k.ball(crown, 0.4, (x, y(138.6), z), (1, 1.2, 1), 6, 5)

    # The lantern: a balcony on brackets, eight columns round a lit room, a small dome, a smaller lantern on it, and the spire.
    P8 = lambda m, profile, sides_=8, turn=TAU / 16: k.turned(m, [(r_, y(v)) for r_, v in profile], sides_, (X, 0, M), turn=turn, angle=30)  # noqa: E731
    P8(copper, ((3.4, 148.6), (3.0, 149.3), (2.8, 150.2), (3.0, 151.2)))
    P8(bronze, ((3.0, 151.2), (3.5, 151.8), (4.2, 152.3), (4.35, 152.5), (4.35, 153.0), (0.0, 153.0)))
    P8(bronze, ((4.05, 154.15), (4.35, 154.15), (4.35, 154.45), (4.05, 154.45), (4.05, 154.15)))
    for i in range(8):
        t = TAU * i / 8 + TAU / 16
        A = around(t, 0.0, 0.0, X, M)
        k.grid(gold, [[A(e * 0.3, y(v), d) for e in (-1, 1)] for v, d in ((149.6, 2.7), (150.4, 3.4), (151.0, 3.1), (151.8, 3.6), (152.4, 4.35), (152.9, 4.4))], angle=40)
        for e in (-1, 1):
            k.poly(gold, *[A(e * 0.3, y(v), d) for v, d in ((149.6, 2.5), (149.6, 2.7), (150.4, 3.4), (151.0, 3.1), (151.8, 3.6), (152.4, 4.35), (152.9, 4.4), (152.9, 2.5))])
        k.box(bronze, (0.5, 1.6, 0.5), (0, y(153.0), 4.2), A)
        k.ball(gold, 0.3, A(0, y(154.9), 4.2), (1, 1.3, 1), 6, 5)
        k.turned(bronze, [(0.42, 0), (0.42, 0.4), (0.28, 0.6), (0.25, 4.3), (0.42, 4.8), (0.42, 5.0)], 8, A(0, y(155.4), 2.6))
        k.turned(gold, [(0.32, 0), (0.18, 0.25), (0.34, 0.6), (0.1, 1.0), (0.0, 1.3)], 6, A(0, y(161.6), 2.75))
        B = around(t + TAU / 16, 0.0, 0.0, X, M)
        for q in range(4):
            k.box(bronze, (0.16, 1.15, 0.16), (-1.05 + 0.7 * q, y(153.0), 3.88), B)
        k.arch(bronze, lambda s, v, d=0.0: B(s, v, d + 2.32), -1.0, 1.0, y(155.4), y(160.4), 0.0, 0.62, y(158.6), None, 0.3, 6)
        k.poly(dark, *disc(lambda s, v, d=0.0: B(s, v, d), 0.36, 1.37, 0, y(165.6), 8))
        k.grid(gold, [[B(math.cos(TAU * j / 8) * r_, y(165.6) + math.sin(TAU * j / 8) * r_, d) for j in range(8)] for r_, d in ((0.52, 1.2), (0.48, 1.5), (0.36, 1.38))], True, 40)
    P8(bronze, ((3.0, 153.0), (3.0, 155.0), (3.15, 155.1), (3.15, 155.4), (0.0, 155.4)))
    P8(mat("hb_lamp_beam_w", 0x7A5F38, 0.5), ((1.3, 155.4), (1.3, 160.4)))
    P8(bronze, ((0.0, 160.3), (2.9, 160.3), (2.9, 160.8), (3.3, 161.2), (3.35, 161.6), (2.6, 161.7)))
    P8(copper, ((2.6, 161.7), (2.5, 162.5), (2.05, 163.4), (1.55, 163.9)), 16, 0.0)
    P8(bronze, ((1.75, 163.9), (1.75, 164.3), (1.3, 164.5), (1.3, 166.7), (1.65, 166.9), (1.65, 167.2), (1.0, 167.3)))
    P8(gold, ((1.0, 167.3), (0.62, 168.2), (0.4, 169.3), (0.32, 169.6), (0.0, 169.6)))
    for r_, v in ((0.5, 170.0), (0.28, 170.8), (0.16, 171.3)):
        k.ball(gold, r_, (X, y(v), M), (1, 1, 1), 8, 6)
    k.pipe(gold, [(X, y(170.6), M), (X, y(172.4), M)], [0.1, 0.02], 5)
    return k.node("helmsley", 6.0, 0.5, 12, broad=True)
