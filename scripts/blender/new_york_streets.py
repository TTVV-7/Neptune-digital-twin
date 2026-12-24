"""New York's best-known ordinary corners, from films and television as much as from the street: the apartment house at Bedford and Grove
Streets in Greenwich Village. For City Drive: new-york.py makes them.
Metres, y up, +x along the entry's heading, +z to the right of that; from photos anyone may look at. No signs with anyone's name.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import flat, y  # noqa: E402


def sash(k, frame, pane, F, s, v0, v1, half, d=-0.22, arched=False):
    """A window set into its opening: the pane, a black frame round it, the bar where its two halves meet."""
    n = 8
    top = [(s - half * math.cos(math.pi * i / n), v1 + half * math.sin(math.pi * i / n)) for i in range(n + 1)] if arched else [(s - half, v1), (s + half, v1)]
    line = [(s - half, v0)] + top + [(s + half, v0)]
    k.poly(pane, *[F(a, y(b), d) for a, b in line[::-1]])
    inner = [(mix(a, s, 0.14), mix(b, mix(v0, v1, 0.5), 0.05)) for a, b in line]
    k.grid(frame, [[F(a, y(b), d + 0.05) for a, b in line + line[:1]], [F(a, y(b), d + 0.05) for a, b in inner + inner[:1]], [F(a, y(b), d) for a, b in inner + inner[:1]]], angle=30)
    k.box(frame, (half * 2, 0.07, 0.07), (s, y(mix(v0, v1, 0.5 if not arched else 0.62)), d + 0.05), F)


def opening(k, m, F, a, b, v0, v1, s, half, foot, head, deep=0.22):
    """A stretch of wall from a to b with a square opening through it, and that opening's sides."""
    q = [(a, v0), (b, v0), (b, v1), (a, v1)]
    h = [(s - half, foot), (s + half, foot), (s + half, head), (s - half, head)]
    verts = [F(p, y(v), 0) for p, v in q] + [F(p, y(v), 0) for p, v in h] + [F(p, y(v), -deep) for p, v in h]
    k.add(m, verts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (5, 6, 10, 9), (6, 7, 11, 10), (7, 4, 8, 11)], 20)


def fire_escape(k, iron, F, s0, s1, levels, deep=1.0):
    """Iron balconies one over another before a front, a steep stair from each to the next, a ladder hanging from the lowest."""
    mid, long = (s0 + s1) / 2, s1 - s0
    for v in levels:
        for i in range(8):                                          # (Slats: the street shows through its floor.)
            k.box(iron, (long, 0.035, 0.075), (mid, y(v), 0.06 + (deep - 0.12) * i / 7), F)
        for i in range(3):
            k.box(iron, (0.05, 0.05, deep), (mix(s0 + 0.03, s1 - 0.03, i / 2), y(v - 0.04), deep / 2), F)
            s = mix(s0 + 0.3, s1 - 0.3, i / 2)                      # (What holds it: a strut back to the wall.)
            k.pipe(iron, [F(s, y(v - 0.04), deep - 0.08), F(s, y(v - 0.75), 0.02)], 0.022, 4)
        for h in (0.45, 0.92):
            k.box(iron, (long, 0.03, 0.03), (mid, y(v + h), deep), F)
            for s in (s0, s1):
                k.box(iron, (0.03, 0.03, deep), (s, y(v + h), deep / 2), F)
        n = max(2, round(long / 0.3))
        for i in range(n + 1):
            k.box(iron, (0.02, 0.92, 0.02), (mix(s0, s1, i / n), y(v), deep), F)
        for s in (s0, s1):
            for i in range(1, 4):
                k.box(iron, (0.02, 0.92, 0.02), (s, y(v), deep * i / 4), F)
    for i, (a, b) in enumerate(zip(levels, levels[1:])):
        run = min(long * 0.52, (b - a) * 0.8)
        lo = s1 - 0.55 if i % 2 == 0 else s0 + 0.55
        hi = lo - run if i % 2 == 0 else lo + run
        for d in (0.36, 0.88):
            k.pipe(iron, [F(lo, y(a + 0.03), d), F(hi, y(b + 0.03), d)], 0.035, 4)
        k.pipe(iron, [F(lo, y(a + 0.85), 0.9), F(hi, y(b + 0.85), 0.9)], 0.018, 4)
        for j in range(1, 11):
            k.box(iron, (0.2, 0.025, 0.52), (mix(lo, hi, j / 11), y(mix(a, b, j / 11)), 0.62), F)
    for d in (0.45, 0.8):
        k.box(iron, (0.03, 2.0, 0.03), (s1 - 0.25, y(levels[0] - 1.7), d), F)
    for j in range(6):
        k.box(iron, (0.025, 0.025, 0.35), (s1 - 0.25, y(levels[0] - 1.6 + 0.3 * j), 0.62), F)


def awning(k, m, F, s0, s1, v, out=1.15, drop=0.75, hem=0.24):
    """A cloth awning over a shop: its slope, its hem, its two ends."""
    a, b, c = (0.03, v), (out, v - drop), (out, v - drop - hem)
    k.grid(m, [[F(s, y(q), d) for d, q in (a, b, c)] for s in (s0, s1)], angle=20)
    k.grid(m, [[F(s, y(q) - 0.02, d - 0.02) for d, q in (c, b, a)] for s in (s0, s1)], angle=20)
    for s, e in ((s0, 1), (s1, -1)):
        k.poly(m, *[F(s, y(q), d) for d, q in (a, b, c, (out - 0.05, v - drop - hem), (0.03, v - drop * 0.6))][::e])


def bedford_corner():
    # The apartment house at Bedford and Grove Streets in Greenwich Village (six floors of about 1900), the one everyone knows from a television show
    # about six friends: tan brick, grooved like stone for two floors, round-headed windows on the third and the sixth with a
    # carved tile under each of the lower ones, a deep brown cornice on brackets, a black fire escape down its Grove Street front, and at the
    # corner a restaurant painted red, behind blue awnings.
    k = Kit()
    brick, groove, trim = mat("bg_brick", 0xBFA587, 0.92), mat("bg_ink", 0x6B5A48, 0.95), mat("bg_trim", 0xD9CBB2, 0.86)
    band, rust, roof = mat("bg_brick2", 0xA98D6E, 0.92), mat("bg_cornice", 0x6E3F27, 0.75), mat("bg_roof", 0x57524C, 0.95)
    pane, frame, iron = mat("bg_pane", 0x3D4A52, 0.12, 0.5), mat("bg_frame", 0x1F2426, 0.55), mat("bg_iron", 0x26211F, 0.5, 0.4)
    red, deep, cloth = mat("bg_red", 0xC22A1F, 0.55), mat("bg_red2", 0x8E1D17, 0.6), mat("bg_cloth", 0x26407F, 0.85)
    room, cooler, leaf, pot = mat("bg_door_beam_w", 0xB58C52, 0.35), mat("bg_cooler", 0xCFCDC4, 0.6), mat("bg_leaf", 0x3F6B33, 0.9), mat("bg_pot", 0x4A3A30, 0.9)
    X, D, Z, H = 14.5, 29.0, -4.35, 4.35
    N, V = Frame((X, 0, Z + H), (0, 1), (1, 0)), Frame((X - D / 2, 0, Z), (1, 0), (0, -1))
    S, E = Frame((X - D, 0, Z + H), (0, -1), (-1, 0)), Frame((X - D / 2, 0, Z + 2 * H), (-1, 0), (0, 1))
    L, GROUND, TOP = D / 2, 4.3, 20.05
    # Where its windows are, along each street; between the third and fourth on Bedford Street a chimney's two tall blind arches.
    grove, bedford = [-3.25, -1.05, 1.1, 3.25], [-12.9, -9.6, -6.2, -2.8, 0.4, 6.1, 9.6, 13.05]
    STACK = 3.3

    def edges(cols, a, b, gap=None):
        """The stretch of wall each window stands in; `gap`: a stretch with none, between two of them."""
        cuts = [a] + [(p + q) / 2 for p, q in zip(cols, cols[1:])] + [b]
        out = [(s, cuts[i], cuts[i + 1]) for i, s in enumerate(cols)]
        if gap:
            lo, hi = gap
            out = [(s, a_, lo if s < lo < b_ else b_) if s < lo else (s, hi if a_ < hi < s else a_, b_) for s, a_, b_ in out]
        return out

    for F, cols, h in ((N, grove, H), (V, bedford, L)):
        gap = (STACK - 1.0, STACK + 1.0) if F is V else None
        spans = edges(cols, -h, h, gap)
        for i, (s, a, b) in enumerate(spans):
            half = 0.5
            # The second floor, square; the third, round-headed over a carved tile.
            opening(k, brick, F, a, b, GROUND, 7.25, s, half, 4.95, 6.75)
            sash(k, frame, pane, F, s, 4.95, 6.75, half)
            k.arch(brick, F, a, b, y(7.25), y(10.45), s, half, y(9.6), foot=y(8.15), thick=0.22)
            sash(k, frame, pane, F, s, 8.15, 9.6, half, arched=True)
            # The fourth and fifth, square under pale lintels; the sixth, round-headed.
            for v in (10.45, 13.5):
                opening(k, brick, F, a, b, v, v + 3.05, s, half, v + 0.72, v + 2.5)
                sash(k, frame, pane, F, s, v + 0.72, v + 2.5, half)
                k.box(trim, (1.42, 0.36, 0.1), (s, y(v + 2.5), 0.02), F, 1.08)
                k.box(trim, (1.24, 0.13, 0.2), (s, y(v + 0.6), 0.06), F)
            k.arch(brick, F, a, b, y(16.55), y(TOP), s, half, y(18.55), foot=y(17.2), thick=0.22)
            sash(k, frame, pane, F, s, 17.2, 18.55, half, arched=True)
            k.box(trim, (1.42, 0.3, 0.1), (s, y(6.75), 0.02), F, 1.06)
            for v in (4.83, 8.03, 17.08):
                k.box(trim, (1.24, 0.13, 0.2), (s, y(v), 0.06), F)
            # The hoods of the round heads, two rings of brick; the tile: a wreath in a frame.
            for v in (9.6, 18.55):
                for q, w, p in ((half + 0.02, 0.16, 0.05), (half + 0.2, 0.1, 0.1)):
                    k.grid(band, [[F(s - r * math.cos(math.pi * j / 10), y(v) + r * math.sin(math.pi * j / 10), d) for j in range(11)] for r, d in ((q, 0), (q, p), (q + w, p), (q + w, 0))], angle=30)
            k.box(trim, (0.86, 0.66, 0.08), (s, y(7.33), 0.02), F)
            k.grid(trim, [[F(s + math.cos(TAU * j / 10) * r, y(7.66) + math.sin(TAU * j / 10) * r, d) for j in range(10)] for r, d in ((0.29, 0.06), (0.25, 0.12), (0.16, 0.12), (0.11, 0.06))], True, 40)
            k.ball(trim, 0.08, F(s, y(7.66), 0.08), (1, 1, 1), 6, 4)
            # (Someone's air conditioner, here and there.)
            for v, chance in ((4.95, 3), (8.15, 5), (11.17, 4), (14.22, 5), (17.2, 6)):
                if (i * 7 + int(v * 3) + (2 if F is V else 0)) % chance == 0:
                    k.box(cooler, (0.62, 0.42, 0.5), (s, y(v + 0.02), 0.06), F)
                    k.box(groove, (0.5, 0.3, 0.02), (s, y(v + 0.08), 0.31), F)
        # Its grooves, up to the third floor's arches: between the windows only.
        for j in range(14):
            v = GROUND + 0.38 + 0.42 * j
            if v > 10.0:
                break
            free = half + 0.02 if 4.8 < v < 7.1 or v > 8.0 else 0.0 if v < 4.8 else 0.45
            if v > 9.55:
                free = 0.88
            line = [-h] + [q for s, _, _ in spans for q in (s - free, s + free)] + [h]
            if gap:
                line = sorted(line + [gap[0] + 0.05, gap[1] - 0.05])
            for a, b in zip(line[::2], line[1::2]):
                if b - a > 0.05:
                    k.box(groove, (b - a, 0.035, 0.02), ((a + b) / 2, y(v), 0.0), F)
        # Its courses: a row of bricks on end between two lines, over the third floor and the fifth, and round the arches' feet.
        for v in (10.38, 16.5):
            k.cornice(band, F, -h, h, [(0, y(v)), (0.09, y(v + 0.02)), (0.09, y(v + 0.1)), (0.03, y(v + 0.12)), (0.03, y(v + 0.26)), (0.12, y(v + 0.28)), (0.12, y(v + 0.38)), (0, y(v + 0.4))])
            n = round(2 * h / 0.24)
            for j in range(n):
                k.box(trim, (0.11, 0.13, 0.07), (-h + 2 * h * (j + 0.5) / n, y(v + 0.125), 0.05), F)
        for v in (9.55, 18.5):
            line = [-h] + [q for s, _, _ in spans for q in (s - half - 0.31, s + half + 0.31)] + [h]
            for a, b in zip(line[::2], line[1::2]):
                if b - a > 0.05:
                    k.box(band, (b - a, 0.12, 0.08), ((a + b) / 2, y(v), 0.04), F)
    # The chimney's two blind arches, from the second floor to the fifth, on Bedford Street.
    flat(k, brick, V, STACK - 1.0, STACK + 1.0, GROUND, TOP, 0.1)
    for e in (-1, 1):
        k.poly(brick, *[V(STACK + e, y(v), d) for v, d in ((GROUND, 0), (GROUND, 0.1), (TOP, 0.1), (TOP, 0))][::e])
        for q, d, m in ((0.33, 0.13, band), (0.24, 0.115, groove)):
            c = STACK + e * 0.42
            k.poly(m, *([V(c - q, y(5.2), d), V(c + q, y(5.2), d)] + [V(c + q * math.cos(math.pi * j / 8), y(15.2) + q * math.sin(math.pi * j / 8), d) for j in range(9)]))

    # ---- The two sides nobody sees from the corner, and the roof.
    flat(k, brick, S, -H, H, 0, TOP + 0.6)
    flat(k, brick, E, -L, L, 0, TOP + 0.6)
    k.poly(roof, *[(x, y(TOP + 0.25), z) for x, z in ((X, Z), (X - D, Z), (X - D, Z + 2 * H), (X, Z + 2 * H))][::-1])
    k.box(brick, (3.4, 2.5, 2.6), (X - 17, y(TOP + 0.2), Z + 5.6))
    k.box(roof, (3.7, 0.12, 2.9), (X - 17, y(TOP + 2.7), Z + 5.6))
    for x, tall in ((X - 11.3, 1.9), (X - 24, 1.4)):
        k.box(brick, (1.1, tall, 0.7), (x, y(TOP + 0.2), Z + 0.9))

    # ---- The cornice: a frieze, a bracket every 70 cm, and what they carry, standing out nearly a metre.
    for F, h, ends in ((N, H, (0.95, 0)), (V, L, (0, 0.95))):
        flat(k, rust, F, -h, h, TOP - 0.05, TOP + 0.75, 0.04)
        # (Mitred at the corner of the streets: each edge as far along as it stands out.)
        prof = [(0.04, TOP - 0.1), (0.12, TOP - 0.06), (0.12, TOP + 0.04), (0.05, TOP + 0.08), (0.05, TOP + 0.62), (0.7, TOP + 0.7), (0.76, TOP + 0.86), (0.9, TOP + 1.0), (0.95, TOP + 1.16), (0.95, TOP + 1.24), (-0.3, TOP + 1.3), (-0.3, TOP + 0.3)]
        k.grid(rust, [[F(-h - (max(0, d) if ends[0] else 0), y(v), d) for d, v in prof], [F(h + (max(0, d) if ends[1] else 0), y(v), d) for d, v in prof]], angle=20)
        k.poly(rust, *[F(h if ends[0] else -h, y(v), d) for d, v in prof[1:-1]])
        n = round(2 * h / 0.72)
        for i in range(n):
            s = -h + 2 * h * (i + 0.5) / n
            side = [(0.05, TOP + 0.02), (0.16, TOP + 0.03), (0.2, TOP + 0.2), (0.34, TOP + 0.4), (0.6, TOP + 0.52), (0.62, TOP + 0.7), (0.05, TOP + 0.7)]
            for e in (-1, 1):
                k.poly(rust, *[F(s + e * 0.1, y(v), d) for d, v in side][::-e])
            k.grid(rust, [[F(s + e * 0.1, y(v), d) for d, v in side] for e in (-1, 1)], angle=40)

    # ---- The restaurant at the corner: red all over, windows of small panes, blue awnings.
    RED = 5.2                                                       # (As far as this down Bedford Street.)
    flat(k, red, N, -H, H, 0, GROUND)
    flat(k, red, V, RED, L, 0, GROUND)
    for F, a, b in ((N, -H, H), (V, RED, L)):
        k.cornice(red, F, a, b, [(0, y(3.5)), (0.12, y(3.52)), (0.12, y(4.05)), (0.2, y(4.1)), (0.24, y(4.24)), (0, y(4.3))])
        k.box(deep, (b - a, 0.5, 0.08), ((a + b) / 2, y(0), 0.03), F)

    def shop(F, a, b, v0, v1, nu, nv):
        """A window of small panes in red bars, the room behind it lit at night."""
        flat(k, room, F, a, b, v0, v1, 0.03)
        for i in range(nu + 1):
            thick = 0.1 if i % 3 == 0 else 0.045
            k.box(red, (thick, v1 - v0, 0.09), (mix(a, b, i / nu), y(v0), 0.05), F)
        for i in range(nv + 1):
            k.box(red, (b - a + 0.1, 0.1 if i in (0, nv, nv - 1) else 0.045, 0.09), ((a + b) / 2, y(mix(v0, v1, i / nv) - 0.03), 0.05), F)

    def door(F, s, m, v1=2.55, half=0.5):
        k.box(m, (half * 2 + 0.24, v1 + 0.12, 0.08), (s, y(0), 0.04), F)
        flat(k, room, F, s - half + 0.12, s + half - 0.12, 0.9, v1 - 0.12, 0.09)
        for i in range(1, 3):
            k.box(m, (half * 2 - 0.2, 0.05, 0.05), (s, y(0.9 + i * 0.5), 0.09), F)
        k.box(m, (0.05, v1 - 1.0, 0.05), (s, y(0.9), 0.09), F)

    shop(N, -3.85, 0.15, 0.75, 3.35, 9, 5)
    door(N, 0.95, deep)
    # (A round-headed window by itself at the end, in red brick.)
    k.poly(room, *([N(2.35, y(1.0), 0.03), N(3.45, y(1.0), 0.03)] + [N(2.9 + 0.55 * math.cos(math.pi * j / 8), y(2.5) + 0.55 * math.sin(math.pi * j / 8), 0.03) for j in range(9)]))
    for q in (-0.55, 0.0, 0.55):
        k.box(red, (0.07, 1.5 if q else 2.05, 0.08), (2.9 + q, y(1.0), 0.05), N)
    k.box(red, (1.1, 0.07, 0.08), (2.9, y(1.75), 0.05), N)
    k.box(deep, (1.5, 0.12, 0.2), (2.9, y(0.88), 0.08), N)
    shop(V, 10.9, 14.0, 0.75, 3.35, 7, 5)
    door(V, 10.05, deep)
    shop(V, 5.7, 9.1, 0.75, 3.35, 8, 5)
    awning(k, cloth, N, -4.05, 1.65, 3.5)
    awning(k, cloth, V, 9.35, 14.2, 3.5)
    awning(k, cloth, V, 5.5, 9.2, 3.5)
    for F, s in ((N, 1.85), (N, -4.1), (V, 9.3), (V, 5.4)):
        k.box(pot, (0.42, 0.42, 0.42), (s, y(0), 0.36), F, 1.15)
        for a, b, r in ((0, 0.72, 0.32), (0.12, 0.95, 0.22), (-0.1, 0.62, 0.24)):
            k.ball(leaf, r, F(s + a, y(b), 0.36), (1, 1, 1), 7, 5)

    # ---- The rest of Bedford Street's ground floor: the same brick, barred windows, and the way in.
    way = -4.5
    flat(k, brick, V, -L, RED, 0, GROUND)
    k.box(band, (RED + L, 0.7, 0.1), ((RED - L) / 2, y(0), 0.03), V)
    for s in (-12.9, -9.6, -7.2, -1.2, 2.2):
        k.box(trim, (1.4, 0.26, 0.12), (s, y(3.2), 0.03), V)
        k.box(trim, (1.3, 0.13, 0.2), (s, y(1.4), 0.05), V)
        flat(k, pane, V, s - 0.52, s + 0.52, 1.53, 3.2, 0.02)
        for i in range(6):
            k.box(iron, (0.03, 1.67, 0.03), (s - 0.5 + 0.2 * i, y(1.53), 0.12), V)
    for v in (0.95, 1.95, 2.45, 2.95, 3.45, 3.95):
        k.box(groove, (RED + L, 0.03, 0.015), ((RED - L) / 2, y(v), 0.0), V)
    for e in (-1, 1):
        k.box(trim, (0.36, 3.1, 0.3), (way + e * 0.95, y(0), 0.1), V)
    k.box(trim, (2.6, 0.5, 0.42), (way, y(3.1), 0.12), V)
    door(V, way, frame, 2.9, 0.72)
    k.cornice(band, V, -L, RED, [(0, y(4.05)), (0.14, y(4.1)), (0.16, y(4.28)), (0, y(4.32))])

    # ---- Its fire escape, down the Grove Street front.
    fire_escape(k, iron, N, -1.85, 3.95, (4.75, 7.95, 11.05, 14.1, 17.05))
    return k.node("bedford-corner", 5.0, 0.5, 14, broad=True)
