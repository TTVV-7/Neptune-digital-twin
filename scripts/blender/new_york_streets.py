"""New York's best-known ordinary corners, from films and television as much as from the street: the apartment house at Bedford and Grove
Streets in Greenwich Village, and the restaurant at Broadway and 112th Street. For City Drive: new-york.py makes them.
Metres, y up, +x along the entry's heading, +z to the right of that; from photos anyone may look at. No signs with anyone's name.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_harbor import SIGN, letter  # noqa: E402
from new_york_midtown import aside, flat, y  # noqa: E402
from new_york_uptown import quoins  # noqa: E402


def sash(k, frame, pane, F, s, v0, v1, half, d=-0.22, arched=False, rise=1.0):
    """A window set into its opening: the pane, a black frame round it, the bar where its two halves meet."""
    n = 8
    top = [(s - half * math.cos(math.pi * i / n), v1 + half * rise * math.sin(math.pi * i / n)) for i in range(n + 1)] if arched else [(s - half, v1), (s + half, v1)]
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


def restaurant_corner():
    # The restaurant at Broadway and West 112th Street, whose neon sign a television show about nothing cut to every week: RESTAURANT in red tubes on a
    # blue band round the corner, over cream panels and wide windows, at the foot of an apartment house of about 1900. (Its owner's name, over the
    # front one, left out.) The house: two floors of pale stone, arched windows with carved keystones on the second, five of tan
    # brick above.
    k = Kit()
    stone, joint, brick, trim = mat("rc_stone", 0xD3CFC2, 0.88), mat("rc_joint", 0x9C988B, 0.95), mat("rc_brick", 0xB09A7E, 0.92), mat("rc_trim", 0xC8BDA6, 0.86)
    pane, frame, roof, iron = mat("rc_pane", 0x39454C, 0.12, 0.5), mat("rc_frame", 0x24282A, 0.55), mat("rc_roof", 0x57524C, 0.95), mat("rc_iron", 0x232524, 0.5, 0.4)
    cream, seam, blue, edge = mat("rc_cream", 0xE6E1D0, 0.6), mat("rc_seam", 0xB9B4A3, 0.8), mat("rc_blue", 0x1C5FB4, 0.45), mat("rc_edge", 0xF1F0EA, 0.5)
    face, side, tube = mat("rc_face", 0xF3D6CE, 0.5), mat("rc_side", 0xE9E4DA, 0.5), mat("rc_tube_beam_w", 0xFF3B26, 0.35)
    glass, room, lamp = mat("rc_glass", 0x9DB2B4, 0.05, 0.1, alpha=0.2), mat("rc_door_beam_w", 0xC79A60, 0.6), mat("rc_lamp_beam_w", 0xFFD9A0, 0.4)
    wood, seat, table, orange = mat("rc_wood", 0x5E3B26, 0.7), mat("rc_seat", 0x9E2B22, 0.55), mat("rc_table", 0xD9D4C6, 0.5), mat("rc_orange", 0xE2571F, 0.55)
    cloth, stripe, green = mat("rc_cloth", 0x1E57A6, 0.85), mat("rc_stripe", 0xB2242A, 0.85), mat("rc_green", 0x2F5A41, 0.85)
    X0, X1, Z0, Z1 = -15.0, 15.2, -14.2, 14.2
    # Broadway's front, 112th Street's, each measured the way it's read; the two backs.
    W, S = Frame(((X0 + X1) / 2, 0, Z0), (-1, 0), (0, -1)), Frame((X0, 0, 0), (0, 1), (-1, 0))
    N, E = Frame((X1, 0, 0), (0, -1), (1, 0)), Frame(((X0 + X1) / 2, 0, Z1), (1, 0), (0, 1))
    LW, LS = (X1 - X0) / 2, Z1
    GROUND, SECOND, TOP, FLOOR = 4.9, 8.45, 24.4, 3.06
    broadway, street = [-13.3, -10.0, -6.7, -3.4, -0.1, 3.2, 6.5, 9.7, 12.8], [-12.1, -9.0, -5.1, -1.6, 1.9, 5.4, 8.9, 12.2]

    for F, cols, h, corner in ((W, broadway, LW, 1), (S, street, LS, -1)):
        cuts = [-h] + [(p + q) / 2 for p, q in zip(cols, cols[1:])] + [h]
        for i, s in enumerate(cols):
            a, b = cuts[i], cuts[i + 1]
            # The second floor: low arches, a carved keystone up to the course above.
            half, foot, spring = 0.72 if F is W else 0.6, 5.72, 7.55
            k.arch(stone, F, a, b, y(GROUND), y(SECOND), s, half, y(spring), foot=y(foot), thick=0.26, rise=0.42)
            sash(k, frame, pane, F, s, foot, spring, half, -0.26, True, 0.42)
            k.box(stone, (0.34, 0.78, 0.2), (s, y(spring + half * 0.42 - 0.06), 0.04), F, 1.35)
            k.box(stone, (half * 2 + 0.36, 0.14, 0.24), (s, y(foot - 0.14), 0.06), F)
            # Five floors of brick, each window between pale strips, under a hood on the third and the fifth.
            for q in range(5):
                v = SECOND + 0.65 + FLOOR * q
                opening(k, brick, F, a, b, v, v + FLOOR, s, 0.55, v + 0.55, v + 2.42)
                sash(k, frame, pane, F, s, v + 0.55, v + 2.42, 0.55)
                for e in (-1, 1):
                    k.box(trim, (0.24, 1.87, 0.12), (s + e * 0.68, y(v + 0.55), 0.03), F)
                k.box(trim, (1.62, 0.3, 0.14), (s, y(v + 2.42), 0.03), F, 1.04)
                k.box(trim, (1.66, 0.14, 0.26), (s, y(v + 0.41), 0.07), F)
                if q in (0, 2):
                    k.box(trim, (1.95, 0.13, 0.42), (s, y(v + 2.72), 0.16), F, 1.05)
                    for e in (-1, 1):
                        k.box(trim, (0.16, 0.34, 0.3), (s + e * 0.68, y(v + 2.4), 0.12), F)
                if (i * 5 + q * 7 + (3 if F is S else 0)) % 6 == 0:                # (Someone's air conditioner.)
                    k.box(trim, (0.62, 0.42, 0.5), (s, y(v + 0.57), 0.06), F)
        # Bands of stone up its two ends.
        for e in (-1, 1):
            quoins(k, trim, F, e * h, SECOND + 0.7, TOP, -e, 1.05, 0.7, 0.55, 0.05)
        # The course over the second floor, the one under the top floor and the cornice, each as far past the corner as it stands out.
        for m, prof in (
                (stone, [(0, SECOND), (0.1, SECOND + 0.02), (0.1, SECOND + 0.3), (0.34, SECOND + 0.4), (0.4, SECOND + 0.58), (0, SECOND + 0.66)]),
                (trim, [(0, TOP - 3.15), (0.14, TOP - 3.12), (0.2, TOP - 2.9), (0, TOP - 2.86)]),
                (trim, [(0, TOP - 0.2), (0.1, TOP - 0.16), (0.1, TOP + 0.4), (0.5, TOP + 0.55), (0.72, TOP + 0.72), (0.78, TOP + 1.0), (0.05, TOP + 1.05), (0.05, TOP + 1.5), (-0.3, TOP + 1.5), (-0.3, TOP + 0.2)])):
            k.grid(m, [[F(-h - (max(0, d) if corner < 0 else 0), y(v), d) for d, v in prof], [F(h + (max(0, d) if corner > 0 else 0), y(v), d) for d, v in prof]], angle=20)
            k.poly(m, *[F(-h * corner, y(v), d) for d, v in prof])
        n = round(2 * h / 0.6)
        for i in range(n):
            k.box(trim, (0.2, 0.3, 0.42), (-h + 2 * h * (i + 0.5) / n, y(TOP + 0.24), 0.26), F)
        # The stone's joints.
        for v in (5.3, 6.4, 7.35):
            line = [-h] + [q for s in cols for q in (s - 0.76, s + 0.76)] + [h]
            for a, b in zip(line[::2], line[1::2]) if v > 5.6 else ((-h, h),):
                if b - a > 0.1:
                    k.box(joint, (b - a, 0.025, 0.02), ((a + b) / 2, y(v), 0.0), F)

    # ---- The two backs, and the roof.
    flat(k, brick, N, -LS, LS, 0, TOP + 1.3)
    flat(k, brick, E, -LW, LW, 0, TOP + 1.3)
    k.poly(roof, *[(x, y(TOP + 0.3), z) for x, z in ((X0, Z0), (X0, Z1), (X1, Z1), (X1, Z0))])
    k.box(brick, (4.2, 2.8, 3.4), (4, y(TOP + 0.3), 3))
    k.box(roof, (4.5, 0.12, 3.7), (4, y(TOP + 3.1), 3))

    # ---- The restaurant: cream panels standing out from the stone, from the corner so far along each street.
    OUT, SILL, HEAD, SHELF, SIGN_TOP = 0.42, 1.08, 3.36, 3.72, 5.1
    CW, CS = LW + OUT, -LS - OUT                                    # (Its own corner, on each front.)
    WEST, EAST = 2.6, -5.5                                          # (Where it ends.)
    # On Broadway: ( from, to, what ), from its end to the corner.
    fronts = ((W, [(WEST, 3.05, 0), (3.05, 6.1, 3), (6.1, 6.5, 0), (6.5, 7.7, 1), (7.7, 8.25, 0), (8.25, 9.55, -1), (9.55, 9.95, 0), (9.95, 13.75, 2), (13.75, CW, 0)], 1),
              (S, [(CS, -13.15, 0), (-13.15, -6.2, 4), (-6.2, EAST, 0)], -1))
    for F, runs, corner in fronts:
        a0, b0 = runs[0][0], runs[-1][1]
        flat(k, cream, F, a0, b0, HEAD, SHELF + 0.05, OUT)
        for a, b, n in runs:
            if n == 0:                                              # A pier: two panels, one over the other.
                flat(k, cream, F, a, b, 0, HEAD, OUT)
                if b - a > 0.42:
                    for v0, v1 in ((0.22, 0.98), (1.12, 3.2)):
                        k.box(seam, (b - a - 0.2, v1 - v0, 0.02), ((a + b) / 2, y(v0), OUT), F)
                        k.box(cream, (b - a - 0.26, v1 - v0 - 0.06, 0.04), ((a + b) / 2, y(v0 + 0.03), OUT + 0.01), F)
                continue
            if n < 0:                                               # The way in, set back: a door of glass, the light over it.
                for s, e in ((a, 1), (b, -1)):
                    k.poly(cream, *[F(s, y(v), d) for v, d in ((0, OUT), (0, -0.55), (HEAD, -0.55), (HEAD, OUT))][::e])
                flat(k, glass, F, a + 0.1, b - 0.1, 0.35, 2.3, -0.52)
                for s in (a + 0.08, b - 0.08):
                    k.box(frame, (0.13, 2.42, 0.08), (s, y(0), -0.52), F)
                for v, t in ((0, 0.34), (2.3, 0.12), (HEAD - 0.1, 0.1)):
                    k.box(frame, (b - a, t, 0.08), ((a + b) / 2, y(v), -0.52), F)
                flat(k, glass, F, a + 0.1, b - 0.1, 2.42, HEAD - 0.1, -0.52)
                k.box(edge, (0.05, 0.7, 0.05), (b - 0.28, y(0.85), -0.45), F)
                k.poly(seam, F(a, y(0.02), OUT), F(b, y(0.02), OUT), F(b, y(0.02), -0.55), F(a, y(0.02), -0.55))
                continue
            flat(k, cream, F, a, b, 0, SILL, OUT)                   # Under a window: a panel to each pane.
            for i in range(n):
                c, w = a + (b - a) * (i + 0.5) / n, (b - a) / n
                k.box(seam, (w - 0.12, 0.72, 0.02), (c, y(0.2), OUT), F)
                k.box(cream, (w - 0.18, 0.66, 0.04), (c, y(0.23), OUT + 0.01), F)
            k.box(cream, (b - a + 0.1, 0.08, 0.2), ((a + b) / 2, y(SILL - 0.04), OUT + 0.02), F)
            flat(k, glass, F, a, b, SILL, HEAD, OUT - 0.1)
            for i in range(n + 1):
                k.box(edge if i % n else cream, (0.08, HEAD - SILL, 0.14), (a + (b - a) * i / n, y(SILL), OUT - 0.08), F)
            k.box(cream, (b - a, 0.1, 0.16), ((a + b) / 2, y(HEAD - 0.06), OUT - 0.08), F)
        k.box(seam, (b0 - a0, 0.14, 0.05), ((a0 + b0) / 2, y(0), OUT), F)
        # Its end, back to the stone.
        s = b0 if corner < 0 else a0
        k.poly(cream, *[F(s, y(v), d) for v, d in ((0, 0), (0, OUT), (SHELF, OUT), (SHELF, 0))][::-corner])
    # Inside, behind the glass: a floor of tiles, warm walls, a counter with its stools, tables between red seats along the windows, lamps over them.
    INX, INZ = -2.5, -7.2                                           # (As far in as you see.)
    k.poly(table, *[(x, y(0.03), z) for x, z in ((X0 - 0.3, Z0 - 0.3), (X0 - 0.3, -5.6), (INX, -5.6), (INX, Z0 - 0.3))])
    k.poly(cream, *[(x, y(3.45), z) for x, z in ((X0 - 0.3, Z0 - 0.3), (INX, Z0 - 0.3), (INX, -5.6), (X0 - 0.3, -5.6))])
    k.poly(room, *[(x, y(v), INZ) for x, v in ((X0 - 0.3, 0), (INX, 0), (INX, 3.45), (X0 - 0.3, 3.45))])
    k.poly(room, *[(INX, y(v), z) for z, v in ((Z0 - 0.3, 0), (INZ, 0), (INZ, 3.45), (Z0 - 0.3, 3.45))])
    k.poly(room, *[(x, y(v), -5.62) for x, v in ((X0 - 0.3, 0), (X0 + 0.02, 0), (X0 + 0.02, 3.45), (X0 - 0.3, 3.45))])
    k.box(wood, (8.0, 1.05, 0.6), (-7.6, y(0), INZ + 0.9 - 2.2))
    k.box(table, (8.2, 0.07, 0.75), (-7.6, y(1.05), INZ + 0.9 - 2.2))
    for i in range(8):
        x = -11.2 + 1.05 * i
        k.pipe(iron, [(x, y(0), INZ - 2.1), (x, y(0.7), INZ - 2.1)], 0.05, 5)
        k.pipe(seat, [(x, y(0.7), INZ - 2.1), (x, y(0.82), INZ - 2.1)], 0.2, 8)
    k.box(wood, (8.0, 0.05, 0.3), (-7.6, y(1.7), INZ + 0.15 - 0.35))
    k.box(wood, (8.0, 0.05, 0.3), (-7.6, y(2.2), INZ + 0.15 - 0.35))
    for i in range(15):
        k.box((orange, edge, green, seat, cloth)[i * 3 % 5], (0.16, 0.2 + 0.05 * (i % 3), 0.16), (-11.3 + 0.52 * i, y(1.75 if i % 2 else 2.25), INZ - 0.2))

    def booth(x, z, across):
        """A table and the two seats that face over it. across: the way they face, along z or along x."""
        size = lambda a, b: (a, b) if across else (b, a)            # noqa: E731
        w, d = size(1.15, 0.62)
        k.box(table, (w, 0.05, d), (x, y(0.74), z))
        k.box(iron, (0.1, 0.74, 0.1), (x, y(0), z))
        for e in (-1, 1):
            w, d = size(1.15, 0.46)
            k.box(seat, (w, 0.46, d), (x, y(0), z + e * 0.62) if across else (x + e * 0.62, y(0), z))
            w, d = size(1.15, 0.12)
            k.box(seat, (w, 1.12, d), (x, y(0), z + e * 0.88) if across else (x + e * 0.88, y(0), z))
        k.pipe(iron, [(x, y(3.45), z), (x, y(2.35), z)], 0.012, 3)
        k.turned(lamp, [(0.04, 0.2), (0.2, 0.02), (0.2, 0.0)], 8, (x, y(2.15), z))

    for z in (-12.3, -10.4, -8.5):
        booth(X0 + 0.45, z, True)
    for x in (-11.4, -4.4):
        booth(x, Z0 + 0.5, False)
    # The sign: a blue band in a white edge, bent round the corner, a word on each side in letters edged with tube.
    R, D, n = 0.55, OUT + 0.34, 6
    ax, az = X0 - D + R, Z0 - D + R
    end_w, end_s = (X0 + X1) / 2 - WEST + 0.1, EAST + 0.1
    path = [(end_w, Z0 - 0.02), (end_w, Z0 - D)] + [(ax - R * math.sin(math.pi / 2 * i / n), az - R * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)] + [(X0 - D, end_s), (X0 - 0.02, end_s)]
    k.grid(blue, [[(x, y(v), z) for x, z in path] for v in (SHELF, SIGN_TOP)], angle=30)
    for v in (SHELF, SIGN_TOP):
        k.poly(edge, *([(x, y(v), z) for x, z in path] + [(X0, y(v), Z0)])[::1 if v == SHELF else -1])
        k.pipe(edge, [(x, y(v), z) for x, z in path[1:-1]], 0.055, 5)
    for x, z in (path[1], path[-2]):
        k.pipe(edge, [(x, y(SHELF), z), (x, y(SIGN_TOP), z)], 0.055, 5)
    HIGH, GAP = 0.86, 0.2
    long = sum(SIGN[c][0] + GAP for c in "RESTAURANT") * HIGH - GAP * HIGH
    for F, mid in ((W, (WEST + LW + D - R) / 2), (S, (EAST - LS - D + R) / 2)):
        at = mid - long / 2
        for c in "RESTAURANT":
            at += letter(k, face, side, tube, aside(F, at, D + 0.1), c, SHELF + 0.26, HIGH, 0.16, 0.026) + GAP * HIGH
    # On the sidewalk before it: tables under blue umbrellas, orange chairs, a low rail with blue cloth.
    for s in (4.6, 11.6):
        at = W(s, y(0), 1.75)
        k.pipe(edge, [W(s, y(0), 1.75), W(s, y(2.45), 1.75)], 0.03, 5)
        k.turned(cloth, [(1.35, 2.0), (0.7, 2.28), (0.05, 2.5)], 8, (at[0], y(0), at[2]))
        k.turned(cloth, [(0.05, 2.47), (0.7, 2.25), (1.35, 1.97)], 8, (at[0], y(0), at[2]))
        k.box(table, (0.75, 0.05, 0.75), (s, y(0.72), 1.75), W)
        k.box(iron, (0.4, 0.04, 0.4), (s, y(0), 1.75), W)
        for e in (-1, 1):
            k.box(orange, (0.42, 0.06, 0.42), (s + e * 0.75, y(0.43), 1.75), W)
            k.box(orange, (0.05, 0.46, 0.42), (s + e * 0.95, y(0.46), 1.75), W)
            for p in (-0.17, 0.17):
                for q in (-0.17, 0.17):
                    k.box(orange, (0.035, 0.43, 0.035), (s + e * 0.75 + p, y(0), 1.75 + q), W)
    for a, b in ((2.9, 7.6), (10.2, 13.4)):
        for s in (a, (a + b) / 2, b):
            k.box(orange, (0.05, 0.98, 0.05), (s, y(0), 2.75), W)
        for c in ((a * 3 + b) / 4, (a + b * 3) / 4):
            k.box(cloth, ((b - a) / 2 - 0.14, 0.7, 0.03), (c, y(0.16), 2.75), W)
        k.box(orange, (b - a, 0.045, 0.045), ((a + b) / 2, y(0.94), 2.75), W)

    # ---- The other shops on Broadway, under cloth awnings, and the stone between them.
    flat(k, stone, W, -LW, WEST, 3.9, GROUND)
    for i, (a, b, m) in enumerate(((-15.1, -9.3, green), (-9.3, -3.3, stripe), (-3.3, 2.6, cloth))):
        for s, w in ((a + 0.25, 0.5), (b - 0.25, 0.5)):
            k.box(stone, (w, 3.9, 0.16), (s, y(0), 0.0), W)
        flat(k, frame, W, a + 0.5, b - 0.5, 0, 0.55, 0.0)
        flat(k, room, W, a + 0.5, b - 0.5, 0.55, 3.9, -0.06)
        door = b - 1.3 if i % 2 else a + 1.3
        for q in range(5):
            s = mix(a + 0.55, b - 0.55, q / 4)
            k.box(frame, (0.09, 3.35, 0.1), (s, y(0.55), 0.0), W)
        k.box(frame, (b - a - 1, 0.1, 0.1), ((a + b) / 2, y(2.75), 0.0), W)
        k.box(m, (1.1, 2.5, 0.06), (door, y(0), 0.03), W)
        flat(k, room, W, door - 0.4, door + 0.4, 0.5, 2.3, 0.07)
        awning(k, m, W, a + 0.35, b - 0.35, 3.85, 1.35, 0.7, 0.26)
        if m is stripe:
            for q in range(7):
                s = mix(a + 0.35, b - 0.35, (q + 0.5) / 7)
                k.grid(edge, [[W(s + e * 0.19, y(v) + 0.012, d + 0.012) for d, v in ((0.03, 3.85), (1.35, 3.15), (1.35, 2.89))] for e in (-1, 1)], angle=20)

    # ---- The rest of 112th Street's ground floor: stone, small windows behind bars, a door for the kitchen, railings.
    flat(k, stone, S, EAST, LS, 0, GROUND)
    for v in (0.9, 1.8, 2.7, 3.6, 4.3):
        k.box(joint, (LS - EAST, 0.025, 0.02), ((LS + EAST) / 2, y(v), 0.0), S)
    k.box(stone, (LS - EAST, 0.8, 0.12), ((LS + EAST) / 2, y(0), 0.02), S)
    for s in (-3.4, -0.6, 2.2, 7.9, 10.6, 13.0):
        flat(k, pane, S, s - 0.42, s + 0.42, 1.75, 3.35, 0.02)
        k.box(stone, (1.1, 0.12, 0.2), (s, y(1.63), 0.05), S)
        k.box(stone, (1.1, 0.24, 0.12), (s, y(3.35), 0.03), S)
        for i in range(5):
            k.box(iron, (0.025, 1.6, 0.025), (s - 0.36 + 0.18 * i, y(1.75), 0.1), S)
    k.box(stone, (1.7, 3.2, 0.2), (5.1, y(0), 0.02), S)
    k.box(frame, (1.1, 2.6, 0.06), (5.1, y(0), 0.13), S)
    k.box(lamp, (0.22, 0.3, 0.22), (5.1, y(2.75), 0.28), S)
    for i in range(33):
        k.box(iron, (0.025, 1.0, 0.025), (6.6 + 0.23 * i, y(0), 1.1), S)
    k.box(iron, (7.5, 0.04, 0.04), (6.6 + 3.7, y(0.92), 1.1), S)
    return k.node("restaurant-corner", 5.0, 0.5, 14, broad=True)
