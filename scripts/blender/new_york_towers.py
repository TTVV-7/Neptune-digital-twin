"""The tops and the front doors of New York's two great towers for City Drive (new-york.py makes them): their shafts are light shapes
(scripts/new-york/shapes), and these stand on them (metres, y up, +x uptown, +z to the right of that; from photos anyone may look at).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_corners import Walls, course  # noqa: E402
from new_york_midtown import y  # noqa: E402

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
