"""The clock tower on Madison Square (its top and its clocks, on a light shape of the floors under them: scripts/new-york/shapes) and the
long-columned post office on Eighth Avenue (its front, before the mapped building), Carnegie Hall's two street fronts,
the firehouse on Varick Street, the court house's temple on Foley Square, and the Kosciuszko Bridge's towers and cables, for City Drive: new-york.py makes
them.
Metres, y up, +x uptown, +z to the right of that; from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_corners import spread, windows  # noqa: E402
from new_york_midtown import aside, entablature, flat, y  # noqa: E402
from new_york_uptown import quoins  # noqa: E402
from new_york_waterside import corinthian, flown  # noqa: E402
from paris import disc, statue, temple_front  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND


def rails(k, m, F, s0, s1, foot, high, d, step=0.62, post=0.2):
    """A stone balustrade: its rail, its foot, the little posts between."""
    k.cornice(m, F, s0, s1, [(d - 0.16, y(foot + high - 0.2)), (d + 0.16, y(foot + high - 0.2)), (d + 0.16, y(foot + high)), (d - 0.16, y(foot + high)), (d - 0.16, y(foot + high - 0.2))], False)
    n = max(1, round((s1 - s0) / step))
    for i in range(n):
        k.box(m, (post, high - 0.2, post), (mix(s0, s1, (i + 0.5) / n), y(foot), d), F, 0.8)


def clock(k, F, v, r, stone, face, ink, at=(10, 9)):
    """A great dial on a wall: a carved wreath, twelve figures, a dot for each minute, two hands. at: what it says."""
    n = 40
    k.grid(stone, [[F(math.cos(TAU * i / n) * q * (1 + bump * math.cos(TAU * i / n * 20)), y(v) + math.sin(TAU * i / n) * q * (1 + bump * math.cos(TAU * i / n * 20)), d) for i in range(n)]
                   for q, d, bump in ((r * 1.27, 0.0, 0.012), (r * 1.25, 0.42, 0.018), (r * 1.13, 0.62, 0.012), (r * 1.03, 0.45, 0), (r, 0.28, 0))], True, 35)
    k.poly(face, *disc(F, r, 0.29, 0, y(v), 36))
    for i in range(1, 13):
        t = TAU * i / 12
        tall = r * 0.235
        letters(k, ink, F, str(i), -math.sin(t) * r * 0.73, y(v) + math.cos(t) * r * 0.73 - tall * 0.5, tall, 0.33, None, 1)
    for i in range(60):
        t = TAU * i / 60
        q = r * (0.028 if i % 5 else 0.042)
        c, u = -math.sin(t) * r * 0.93, y(v) + math.cos(t) * r * 0.93
        k.poly(ink, *[F(c + math.cos(TAU * j / 5) * q, u + math.sin(TAU * j / 5) * q, 0.33) for j in range(5)])
    for t, long, w in ((TAU * (at[0] + at[1] / 60) / 12, 0.5, 0.05), (TAU * at[1] / 60, 0.82, 0.036)):
        line = [(-0.16, w * 0.7), (long * 0.72, w), (long * 0.78, w * 1.9), (long, 0.004)]
        P = lambda a, b: F((-math.sin(t) * a + math.cos(t) * b) * r, y(v) + (math.cos(t) * a + math.sin(t) * b) * r, 0.42)  # noqa: E731
        for (a0, b0), (a1, b1) in zip(line, line[1:]):
            k.poly(ink, P(a0, -b0), P(a0, b0), P(a1, b1), P(a1, -b1))
    k.poly(ink, *disc(F, r * 0.09, 0.44, 0, y(v), 12))


def met_life_tower():
    # The tower of 1909 on Madison Square, once the tallest there was: Saint Mark's bell tower four times over in pale stone. The clock on each
    # of its sides; over them an open gallery of five arches a side, a storey set in, a steep pyramid under a net of ribs with
    # round windows in it, a lookout on brackets, and a gilded lantern with a light at the very top.
    k = Kit()
    stone, pale, lit = mat("ml_stone", 0xDDD5C3, 0.88), mat("ml_pale", 0xE6DFCE, 0.86), mat("ml_beam_b", 0xD9D3C4, 0.86)
    pane, dark, iron = mat("ml_pane", 0x46525B, 0.16, 0.5), mat("ml_dark", 0x24282B, 0.4, 0.3), mat("ml_iron", 0x3A3D3E, 0.6, 0.3)
    face, ink = mat("ml_dial_beam_w", 0xEDE9DC, 0.5), mat("ml_ink", 0x2D3A4C, 0.5, 0.2)
    gold, bronze, lamp = mat("ml_gold", 0xCFA044, 0.32, 0.75), mat("ml_bronze", 0x8A6A3E, 0.42, 0.5), mat("ml_lamp_beam_w", 0xF2E3B8, 0.4)
    A, B = 11.2, 12.7
    # (Each side: its frame, half its width.)
    def sides(inset=0.0):
        a, b = A - inset, B - inset
        return [(Frame((a, 0, 0), (0, 1), (1, 0)), b), (Frame((-a, 0, 0), (0, -1), (-1, 0)), b), (Frame((0, 0, b), (-1, 0), (0, 1)), a), (Frame((0, 0, -b), (1, 0), (0, -1)), a)]

    def square(d):
        return [(-A - d, -B - d), (A + d, -B - d), (A + d, B + d), (-A - d, B + d)]

    for F, h in sides():
        clock(k, F, 104.0, 4.05, pale, face, ink)

        # The gallery: a moulded floor on small blocks, five arches on columns with a balustrade between, the rooms far back in the dark.
        n = round(2 * h / 0.95)
        for i in range(n):
            k.box(stone, (0.42, 0.5, 0.6), (-h + 2 * h * (i + 0.5) / n, y(116.2), 0.3), F)
        end = 2.7
        w = (2 * h - 2 * end) / 5
        for s0, s1 in ((-h, -h + end), (h - end, h)):
            flat(k, stone, F, s0, s1, 117.6, 132.4)
            for v0, v1 in ((118.4, 128.4), (129.5, 131.7)):
                k.cornice(pale, F, s0 + 0.45, s1 - 0.45, [(0.0, y(v0)), (0.1, y(v0)), (0.1, y(v0 + 0.16)), (0, y(v0 + 0.16))])
                k.cornice(pale, F, s0 + 0.45, s1 - 0.45, [(0.0, y(v1)), (0.1, y(v1)), (0.1, y(v1 + 0.16)), (0, y(v1 + 0.16))])
                for s in (s0 + 0.53, s1 - 0.53):
                    k.box(pale, (0.16, v1 - v0, 0.1), (s, y(v0), 0.05), F)
        for i in range(5):
            s0 = -h + end + i * w
            half = w * 0.37
            k.arch(stone, F, s0, s0 + w, y(117.6), y(129.1), s0 + w / 2, half, y(126.3), foot=y(118.4), thick=1.15, n=8, hood=(0.24, 0.14))
            k.box(pale, (0.42, 0.75, 0.3), (s0 + w / 2, y(126.3) + half - 0.1, 0.12), F)
            rails(k, pale, F, s0 + w / 2 - half, s0 + w / 2 + half, 118.4, 1.15, -0.35, 0.44, 0.17)
        for i in range(6):
            s = -h + end + i * w
            e = max(-h + end + 0.3, min(h - end - 0.3, s))
            k.column(pale, F, e, 0.2, y(118.4), y(126.3), 0.27, 8)
            k.box(pale, (0.95, 0.3, 0.7), (e, y(126.2), 0.1), F)
        # (The rooms' own wall behind, with its windows, the gallery's floor and ceiling.)
        I = lambda s, v, d=0.0: F(s, v, d - 3.0)  # noqa: E731
        for v0, v1 in ((118.4, 122.2), (122.2, 126.0)):
            windows(k, stone, pane, None, I, spread(-h + end - 0.6, h - end + 0.6, 5), y(v0), y(v1), (0.24, 0.2, 0.2), 0.3)
        flat(k, stone, I, -h + end - 0.6, h - end + 0.6, 126.0, 129.2)
        for v in (118.4, 129.1):
            k.poly(stone, F(-h + 1, y(v), -1.0), F(h - 1, y(v), -1.0), F(h - 1, y(v), -3.1), F(-h + 1, y(v), -3.1))
        # A row of small windows over the arches.
        stops = spread(-h + end, h - end, 5)
        flat(k, stone, F, -h + end, h - end, 129.1, 129.5)
        windows(k, stone, pane, None, F, stops, y(129.5), y(132.4), (0.33, 0.22, 0.2), 0.35)

    k.band(stone, square(0), [(0.0, y(116.6)), (0.5, y(116.75)), (0.75, y(117.1)), (0.75, y(117.45)), (0.1, y(117.65)), (0.0, y(117.65))])
    k.band(stone, square(0), [(0.0, y(128.95)), (0.2, y(129.05)), (0.2, y(129.35)), (0.0, y(129.45))])
    k.band(stone, square(0), [(0.0, y(132.2)), (0.25, y(132.3)), (0.3, y(132.8)), (1.0, y(133.1)), (1.05, y(133.4)), (1.3, y(133.75)), (1.3, y(133.95)), (0.4, y(134.1)), (-2.7, y(134.1))])
    for F, h in sides():
        n = round(2 * h / 0.85)
        for i in range(n):
            k.box(stone, (0.38, 0.3, 0.62), (-h + 2 * h * (i + 0.5) / n, y(132.82), 0.6), F)
        rails(k, stone, F, -h - 0.5, h + 0.5, 134.05, 1.2, 0.55)
    for x, z in square(0.55):
        k.box(stone, (0.9, 1.5, 0.9), (x, y(134.05), z))
        k.turned(stone, [(0.42, 0), (0.2, 0.25), (0.46, 0.8), (0.2, 1.35), (0.0, 1.9)], 8, (x, y(135.5), z))

    # The storey set in from it: a sunk panel on each side with two rows of windows, a cornice on brackets.
    TOP = 147.6
    for F, h in sides(2.6):
        a = h - 1.5
        P = lambda s, v, d=0.0: F(s, v, d - 0.28)  # noqa: E731
        for s0, s1, v0, v1 in ((-h, -a, 134, TOP), (a, h, 134, TOP), (-a, a, 134, 136.0), (-a, a, 146.0, TOP)):
            flat(k, lit, F, s0, s1, v0, v1)
        k.grid(lit, [[F(s, y(v), d) for s, v in ((-a, 136.0), (a, 136.0), (a, 146.0), (-a, 146.0))] for d in (0.0, -0.28)], True, 20)
        w = 1.35
        at = [-a, -a * 0.62 - w / 2, -a * 0.62 + w / 2, -w - 0.2, -0.2, 0.2, w + 0.2, a * 0.62 - w / 2, a * 0.62 + w / 2, a]
        for v0, v1, u0, u1 in ((136.0, 141.0, 137.4, 139.6), (141.0, 146.0, 141.9, 144.1)):
            flat(k, lit, P, -a, a, v0, u0)
            flat(k, lit, P, -a, a, u1, v1)
            for i, (s0, s1) in enumerate(zip(at, at[1:])):
                if i % 2 == 0:
                    flat(k, lit, P, s0, s1, u0, u1)
                else:
                    k.grid(lit, [[P(s, y(v), d) for s, v in ((s0, u0), (s1, u0), (s1, u1), (s0, u1))] for d in (0.0, -0.35)], True, 20)
                    flat(k, pane, P, s0, s1, u0, u1, -0.35)
                    k.box(iron, (0.07, u1 - u0, 0.08), ((s0 + s1) / 2, y(u0), -0.3), P)
        n = round(2 * h / 1.35)
        for i in range(n + 1):
            k.box(lit, (0.45, 0.8, 0.75), (-h + 2 * h * i / n, y(TOP - 0.1), 0.4), F)
    k.band(lit, square(-2.6), [(0.0, y(TOP - 0.5)), (0.2, y(TOP - 0.4)), (0.2, y(TOP)), (0.7, y(TOP + 0.7)), (1.05, y(TOP + 0.85)), (1.2, y(TOP + 1.3)), (1.2, y(TOP + 1.5)), (0.5, y(TOP + 1.7)), (0.35, y(TOP + 2.0))])

    # The pyramid: its faces under a net of slanting ribs, round windows with hoods in rows, a rib up each edge.
    LOW, HIGH, R = TOP + 1.9, 177.6, 3.2
    for F, h in sides(2.25):
        far = A - 2.25 if h > A - 2 else B - 2.25                 # (How far that side is from the middle.)
        q = lambda v: (v - LOW) / (HIGH - LOW)  # noqa: E731
        wide = lambda v: mix(h, R, q(v))  # noqa: E731
        back = lambda v: -mix(0, far - R, q(v))  # noqa: E731
        L = lambda s, v, d=0.0: F(s, y(v), back(v) + d)  # noqa: E731
        k.grid(lit, [[L(wide(v) * e, v) for e in (-1, 0, 1)] for v in (LOW, HIGH)], angle=10)
        for e in (-1, 1):
            for i in range(-13, 14):
                line, steps = [], 60
                for j in range(steps + 1):
                    v = mix(LOW, HIGH, j / steps)
                    s = i * 1.75 + e * (v - LOW) * 0.62
                    if abs(s) <= wide(v):
                        line.append((s, v))
                if len(line) > 3:
                    k.pipe(lit, [L(*line[0], 0.05), L(*line[-1], 0.05)], 0.12, 4, caps=False)
        k.pipe(lit, [L(-wide(LOW), LOW, 0), L(-wide(HIGH), HIGH, 0)], 0.38, 6)
        for v, across, r in ((151.7, (-4.4, 0.0, 4.4), 1.0), (157.4, (-2.4, 2.4), 0.95), (163.0, (0.0,), 0.9), (168.4, (0.0,), 0.75)):
            for s in across:
                d = back(v - r)
                P = lambda a, b, c: F(s + a, y(v) + b, d + c)  # noqa: E731
                ring = lambda r_, c: [P(math.cos(TAU * i / 12) * r_, math.sin(TAU * i / 12) * r_, c) for i in range(12)]  # noqa: E731
                k.grid(lit, [ring(r * 1.32, -2.0), ring(r * 1.32, 0.25), ring(r * 1.1, 0.4), ring(r, 0.2)], True, 40)
                k.poly(pane, *ring(r, 0.18))
                k.box(lit, (r * 2.9, 0.2, 0.9), (0, -r * 1.3 - 0.1, 0.0), P)
    core = [(-R, -R), (R, -R), (R, R), (-R, R)]

    # The lookout: a floor carried out on brackets, its parapet; the lantern on it.
    k.band(lit, core, [(0.0, y(177.2)), (0.35, y(177.5)), (0.35, y(178.2)), (1.35, y(180.2)), (1.5, y(180.4)), (1.5, y(182.0)), (1.65, y(182.05)), (1.65, y(182.3)), (1.2, y(182.3)), (1.2, y(181.0)), (-3.1, y(181.0))])
    for F in (Frame((R, 0, 0), (0, 1), (1, 0)), Frame((-R, 0, 0), (0, -1), (-1, 0)), Frame((0, 0, R), (-1, 0), (0, 1)), Frame((0, 0, -R), (1, 0), (0, -1))):
        for i in range(6):
            s = -R - 0.6 + (2 * R + 1.2) * i / 5
            for e in (-1, 1):
                k.poly(lit, *[F(s + e * 0.24, y(v), d) for v, d in ((177.4, 0.3), (178.2, 0.75), (179.4, 1.35), (180.3, 1.95), (180.6, 1.95), (180.6, 0.3))])
            k.grid(lit, [[F(s + e * 0.24, y(v), d) for e in (-1, 1)] for v, d in ((177.4, 0.3), (178.2, 0.75), (179.4, 1.35), (180.3, 1.95), (180.6, 1.95))], angle=40)
        for i in range(5):
            k.box(dark, (0.55, 0.7, 0.05), (-R - 0.2 + (2 * R + 0.4) * (i + 0.5) / 5, y(180.95), 1.5), F)
    P8 = lambda m, profile, n=8, turn=TAU / 16: k.turned(m, [(r, y(v)) for r, v in profile], n, turn=turn, angle=30)  # noqa: E731
    P8(gold, ((3.35, 181.0), (3.35, 183.0), (3.5, 183.1), (3.5, 183.4), (0.0, 183.4)))
    P8(lamp, ((1.9, 183.4), (1.9, 190.2)))
    for i in range(8):
        C = around(TAU * i / 8 + TAU / 16, 0.0)
        k.turned(gold, [(0.52, 0), (0.52, 0.35), (0.36, 0.55), (0.31, 5.0), (0.5, 5.6), (0.55, 5.8)], 8, C(0, y(183.4), 3.0))
        k.turned(gold, [(0.34, 0), (0.16, 0.2), (0.36, 0.6), (0.12, 1.1), (0.0, 1.6)], 6, C(0, y(191.6), 3.35))
        D = around(TAU * i / 8, 0.0)
        k.arch(gold, lambda s, v, d=0.0: D(s, v, d + 2.72), -1.15, 1.15, y(183.4), y(190.2), 0.0, 0.74, y(188.2), None, 0.3, 6)
        k.poly(dark, *disc(lambda s, v, d=0.0: D(s, v, d), 0.42, 2.98, 0, y(193.3), 8))
        k.grid(gold, [[D(math.cos(TAU * j / 8) * r, y(193.3) + math.sin(TAU * j / 8) * r, d) for j in range(8)] for r, d in ((0.66, 2.6), (0.6, 3.05), (0.44, 2.99))], True, 40)
        k.pipe(gold, [C(0, y(v), r) for r, v in ((3.02, 192.0), (2.9, 193.6), (2.35, 195.6), (1.55, 197.2), (1.15, 198.0))], 0.14, 4, caps=False)
    P8(gold, ((0.0, 189.2), (3.1, 189.2), (3.1, 190.2), (3.5, 190.5), (3.85, 191.1), (3.85, 191.5), (3.0, 191.7)))
    P8(gold, ((3.0, 191.7), (2.95, 193.3), (2.4, 195.4), (1.6, 197.0), (1.15, 197.9)), 16, 0.0)
    P8(gold, ((1.7, 197.9), (1.7, 198.3), (1.35, 198.5), (0.0, 198.5)))
    P8(lamp, ((0.7, 198.5), (0.7, 202.0)))
    for i in range(8):
        C = around(TAU * i / 8 + TAU / 16, 0.0)
        k.turned(gold, [(0.2, 0), (0.14, 0.3), (0.13, 3.1), (0.24, 3.5)], 5, C(0, y(198.5), 1.18))
    P8(gold, ((0.0, 201.6), (1.5, 201.6), (1.6, 202.0), (1.6, 202.3), (1.2, 202.4), (1.05, 203.1), (0.55, 203.9), (0.4, 204.4)), 12, 0.0)
    k.ball(lamp, 0.95, (0, y(205.3), 0), (1, 1.05, 1), 12, 8)
    for i in range(4):
        t = TAU * i / 8
        k.pipe(gold, [(math.cos(t) * 1.0 * math.cos(p), y(205.3) + 1.05 * math.sin(p), math.sin(t) * 1.0 * math.cos(p)) for p in [TAU * j / 12 for j in range(13)]], 0.05, 3, caps=False)
    k.turned(gold, [(0.35, 0), (0.2, 0.6), (0.3, 1.0), (0.08, 1.6), (0.05, 5.5), (0.0, 6.4)], 6, (0, y(206.2), 0))

    # Its door on Madison Avenue: a tall stone surround, leaves of bronze and glass with a lit window over them, a lantern each side, a flag.
    F = Frame((0, 0, -B), (1, 0), (0, -1))
    for s0, s1, v0, v1, d in ((-4.2, -2.6, 0, 9.4, 0.45), (2.6, 4.2, 0, 9.4, 0.45), (-2.6, 2.6, 7.6, 9.4, 0.45)):
        k.box(pale, (s1 - s0, v1 - v0, d), ((s0 + s1) / 2, y(v0), d / 2), F)
    k.cornice(pale, F, -4.6, 4.6, [(0, y(9.4)), (0.5, y(9.4)), (0.6, y(9.8)), (1.0, y(10.1)), (1.05, y(10.5)), (0, y(10.6))])
    flat(k, mat("ml_door_beam_w", 0xB58C52, 0.4), F, -2.6, 2.6, 0, 7.6, 0.12)
    for i in range(5):
        k.box(bronze, (0.16, 7.6, 0.2), (-2.6 + 5.2 * i / 4, y(0), 0.2), F)
    for v in (3.0, 4.4, 5.9, 7.4):
        k.box(bronze, (5.2, 0.24 if v < 3.5 else 0.12, 0.22), (0, y(v), 0.2), F)
    for e in (-1, 1):
        k.box(bronze, (0.5, 1.3, 0.5), (e * 3.4, y(3.4), 0.75), F, 1.15)
        k.box(lamp, (0.36, 0.95, 0.56), (e * 3.4, y(3.55), 0.75), F)
        k.turned(bronze, [(0.42, 0), (0.1, 0.4), (0.0, 0.8)], 6, F(e * 3.4, y(4.7), 0.75))
    q = F(0, y(16.0), 3.6)
    k.pipe(mat("wf_pole", 0xDAD9D2, 0.45, 0.1), [F(0, y(11.4), 0.1), q], [0.09, 0.05], 6)
    flown(k, q, 0, 3.2, 1.85, "stars", (0.35, -0.94))
    return k.node("met-life-tower", 6.0, 0.5, 12, broad=True)


# ---------------------------------------------------------------- The post office on Eighth Avenue

MOTTO = "NEITHER SNOW NOR RAIN NOR HEAT NOR GLOOM OF NIGHT STAYS THESE COURIERS FROM THE SWIFT COMPLETION OF THEIR APPOINTED ROUNDS"


def post_office():
    # The post office of 1912, a train hall now: twenty Corinthian columns two streets long at the top of a flight of steps, the line everyone
    # knows cut over them, an attic with a crest of palm leaves; and at each end a solid block with a niche, under a roof of steps.
    k = Kit()
    stone, pale, step = mat("po_stone", 0xDAD2C0, 0.88), mat("po_pale", 0xE4DCCB, 0.86), mat("po_step", 0xC2BAA9, 0.92)
    pane, frame, ink = mat("po_pane", 0x39444C, 0.16, 0.5), mat("po_frame", 0x2B2E2D, 0.5, 0.5), mat("po_ink", 0x8F8878, 0.9)
    rail = mat("po_rail", 0x4A4236, 0.45, 0.6)
    F = Frame((0, 0, 0), (-1, 0), (0, 1))                          # (d: metres along z.)
    FLOOR, SPRING, BEAM, ATTIC, WALL = 4.4, 20.4, 25.6, 30.0, 60.4
    HALF, FRONT = 45.4, 65.65

    # The steps right along it, the walls that end them, the floor behind the columns, three pairs of rails.
    n = 18
    line = [(74.6, 0.0)]
    for i in range(n):
        d = 74.6 - i * 0.42
        line += [(d, (i + 1) * FLOOR / n), (d - 0.42, (i + 1) * FLOOR / n)]
    line[-1] = (WALL, FLOOR)
    k.grid(step, [[F(s, y(v), d) for s in (-HALF, HALF)] for d, v in line], angle=20)
    for e in (-1, 1):
        k.box(stone, (1.3, FLOOR + 0.5, 3.6), (e * (HALF - 0.65), y(0), 69.2), F)
        k.box(stone, (1.3, 2.4, 3.8), (e * (HALF - 0.65), y(0), 72.9), F)
        k.box(pale, (1.6, 0.25, 3.8), (e * (HALF - 0.65), y(FLOOR + 0.5), 69.2), F)
        k.box(pale, (1.6, 0.25, 4.0), (e * (HALF - 0.65), y(2.4), 72.9), F)
    slope = lambda d: max(0.0, min(FLOOR, (74.6 - d) / (n * 0.42) * FLOOR))  # noqa: E731
    for s in (-30.4, -29.3, -15.4, -14.3, -0.55, 0.55, 14.3, 15.4, 29.3, 30.4):
        k.pipe(rail, [F(s, y(slope(d) + h_), d) for d, h_ in ((74.9, 0.75), (74.5, 0.95), (67.3, 0.95), (66.6, 0.95))], 0.045, 4)
        for d in (74.4, 72.0, 69.6, 67.2):
            k.pipe(rail, [F(s, y(slope(d)), d), F(s, y(slope(d) + 0.95), d)], 0.035, 4, caps=False)

    # Behind the columns: a tall window in black iron for each space, a pier behind each column.
    G = aside(F, 0, WALL)
    xs = [-42.75 + i * 4.5 for i in range(20)]
    edges = [-HALF] + xs + [HALF]
    for i in range(21):
        a, b = edges[i], edges[i + 1]
        l, r = a + (0.85 if i else 0.3), b - (0.85 if i < 20 else 0.3)
        flat(k, pane, G, l, r, FLOOR, 19.2, -0.55)
        for s in (l, r):
            k.poly(stone, G(s, y(FLOOR), 0), G(s, y(FLOOR), -0.55), G(s, y(19.2), -0.55), G(s, y(19.2), 0))
        k.poly(stone, G(l, y(19.2), 0), G(l, y(19.2), -0.55), G(r, y(19.2), -0.55), G(r, y(19.2), 0))
        for s in ([mix(l, r, q) for q in (0.02, 0.27, 0.73, 0.98)] if r - l > 2 else [l + 0.05, r - 0.05]):
            k.box(frame, (0.12, 14.8, 0.16), (s, y(FLOOR), -0.46), G)
        for v, t in ((7.3, 0.35), (9.3, 0.12), (11.2, 0.8), (13.4, 0.12), (15.4, 0.12), (17.4, 0.12), (19.0, 0.2)):
            k.box(frame, (r - l, t, 0.18), ((l + r) / 2, y(v), -0.44), G)
    for i, x in enumerate(xs):
        flat(k, stone, G, x - 0.85, x + 0.85, FLOOR, 19.2)
        k.box(pale, (1.9, 0.5, 0.3), (x, y(18.7), 0.1), G)
        corinthian(k, pale, Frame((-x, 0, 64.8), (-1, 0), (0, 1)), y(FLOOR), y(SPRING), 0.88, 12)
    for a, b in ((-HALF, -HALF + 0.3), (HALF - 0.3, HALF)):
        flat(k, stone, G, a, b, FLOOR, 19.2)
    flat(k, stone, G, -HALF, HALF, 19.2, SPRING)

    # What they carry: the beam with its words, the cornice; over it the attic, a square window to each space, and the crest.
    entablature(k, stone, G, -HALF, HALF, SPRING, BEAM, FRONT - WALL, 1.35, 1.0, ends=False)
    letters(k, ink, F, MOTTO, 0, y(SPRING + (BEAM - SPRING) * 0.44), 0.98, FRONT + 0.03, 86.0, 1)
    T = lambda s, v, d=0.0: F(s, v, d + FRONT - 0.5)  # noqa: E731
    flat(k, stone, T, -HALF, HALF, BEAM, 26.3)
    windows(k, stone, pane, frame, T, edges, y(26.3), y(29.2), (0.31, 0.12, 0.1), 0.4, (0, 20))
    flat(k, stone, T, -HALF, HALF, 29.2, ATTIC)
    for i in range(1, 20):
        m = (edges[i] + edges[i + 1]) / 2
        k.cornice(pale, T, m - 1.15, m + 1.15, [(0, y(26.35)), (0.16, y(26.35)), (0.16, y(26.6)), (0, y(26.6))])
        k.cornice(pale, T, m - 1.25, m + 1.25, [(0, y(28.95)), (0.2, y(29.0)), (0.28, y(29.25)), (0, y(29.25))])
    for x in xs:
        k.box(pale, (0.9, 2.6, 0.14), (x, y(26.4), 0.06), T)

    def crest(D, s0, s1, v):
        """Palm leaves in a row along a roof's edge, a big one and a small by turns."""
        count = round((s1 - s0) / 1.12)
        for i in range(count + 1):
            s, q = mix(s0, s1, i / count), 1.0 if i % 2 else 0.62
            fan = [(-0.5, 0.0), (-0.52, 0.42), (-0.32, 0.8), (0.0, 1.0), (0.32, 0.8), (0.52, 0.42), (0.5, 0.0)]
            k.grid(stone, [[D(s + a * q * 0.95, y(v + b * q * 1.05), d) for a, b in fan] for d in (0.14, -0.14)], angle=60)
            k.poly(stone, *[D(s + a * q * 0.95, y(v + b * q * 1.05), 0.14) for a, b in fan])
            k.poly(stone, *[D(s + a * q * 0.95, y(v + b * q * 1.05), -0.14) for a, b in fan])

    lid = [(0, y(ATTIC - 0.35)), (0.15, y(ATTIC - 0.3)), (0.55, y(ATTIC)), (0.6, y(ATTIC + 0.3)), (-7.5, y(ATTIC + 0.45))]
    k.cornice(stone, T, -HALF, HALF, lid, False)
    crest(lambda s, v, d=0.0: T(s, v, d + 0.35), -HALF + 0.6, HALF - 0.6, ATTIC + 0.3)

    # The two end blocks.
    for e in (-1, 1):
        X, W2, Z0, Z1 = e * 51.6, 6.2, 56.5, 67.6
        front, outer, inner = Frame((X, 0, Z1), (-1, 0), (0, 1)), Frame((X + e * W2, 0, (Z0 + Z1) / 2), (0, e), (e, 0)), Frame((X - e * W2, 0, (Z0 + Z1) / 2), (0, -e), (-e, 0))
        deep = (Z1 - Z0) / 2

        def pilaster(D, s, w=1.5):
            k.box(pale, (w + 0.3, 0.9, 0.55), (s, y(FLOOR), 0.1), D)
            k.box(pale, (w, SPRING - FLOOR - 2.9, 0.32), (s, y(FLOOR + 0.9), 0.1), D)
            for j in range(5):                                      # (Its flutes.)
                k.box(stone, (w * 0.09, SPRING - FLOOR - 3.3, 0.04), (s + w * (j - 2) * 0.19, y(FLOOR + 1.1), 0.27), D)
            k.grid(pale, [[D(s + (w / 2 + o) * q + 0.05 * math.cos(q * 14), y(v), 0.26 + o + 0.09 * abs(math.cos(q * 6.5)) * bulge) for q in [-1 + 2 * j / 12 for j in range(13)]]
                          for v, o, bulge in ((SPRING - 2.0, 0.0, 0), (SPRING - 1.9, 0.06, 1), (SPRING - 1.35, 0.2, 1), (SPRING - 1.3, 0.05, 1), (SPRING - 0.75, 0.28, 1), (SPRING - 0.7, 0.1, 1), (SPRING - 0.3, 0.36, 0.5))], angle=30)
            k.box(pale, (w + 0.9, 0.3, 0.95), (s, y(SPRING - 0.3), 0.12), D)

        for D, half in ((front, W2), (outer, deep), (inner, deep)):
            k.box(stone, (half * 2 + 0.3, FLOOR - 0.25, 0.4), (0, y(0), 0.0), D)
            k.cornice(pale, D, -half - 0.2, half + 0.2, [(0, y(FLOOR - 0.3)), (0.4, y(FLOOR - 0.3)), (0.42, y(FLOOR - 0.05)), (0.05, y(FLOOR + 0.1))], False)
            entablature(k, stone, D, -half - 1.25, half + 1.25, SPRING, BEAM, 0.35, 1.25, 1.0, ends=False)
            flat(k, stone, D, -half, half, BEAM, 31.0)
            k.cornice(stone, D, -half - 0.6, half + 0.6, [(0, y(30.6)), (0.15, y(30.65)), (0.55, y(31.0)), (0.6, y(31.35)), (-1.2, y(31.5))], False)
            # (A sunk tablet in the attic with a moulding round it, a rosette at each end.)
            t = half - 1.3
            for s0, s1, v0, v1 in ((-t, t, 26.4, 26.62), (-t, t, 29.9, 30.12), (-t, -t + 0.22, 26.4, 30.12), (t - 0.22, t, 26.4, 30.12)):
                k.box(pale, (s1 - s0, v1 - v0, 0.16), ((s0 + s1) / 2, y(v0), 0.06), D)
            crest(lambda s, v, d=0.0: D(s, v, d + 0.35), -half + 0.2, half - 0.2, 31.35)
        for D, half in ((front, W2), (outer, deep)):
            for s in (-half + 1.25, half - 1.25):
                pilaster(D, s)
        # Its face: the niche with its shell of coffers, a tablet, three windows close under the beam.
        flat(k, stone, front, -W2, -2.9, FLOOR, SPRING)
        flat(k, stone, front, 2.9, W2, FLOOR, SPRING)
        r, spring, foot, d1 = 1.95, 11.9, 6.2, 1.9
        k.arch(stone, front, -2.9, 2.9, y(FLOOR), y(14.6), 0, r, y(spring), foot=y(foot), thick=0.4, n=14, hood=(0.36, 0.1), inside=False)
        curve = [(math.pi * j / 14) for j in range(15)]
        k.grid(stone, [[front(-r * math.cos(a), y(v), -d1 * math.sin(a)) for a in curve] for v in (foot, spring)], angle=40)
        k.grid(stone, [[front(-r * math.cos(a) * math.cos(b), y(spring) + r * math.sin(b), -(d1 - 0.0) * math.sin(a) * math.cos(b)) for a in curve] for b in [math.pi / 2 * j / 8 for j in range(9)]], angle=60)
        k.poly(stone, *[front(-r * math.cos(a), y(foot), -d1 * math.sin(a)) for a in curve])
        for j in range(3):                                          # (The coffers: a dark round in each.)
            b = math.pi / 2 * (0.16 + 0.26 * j)
            for i in range(1, 7 - j):
                a = math.pi * i / (7 - j)
                u, w_ = -r * 0.985 * math.cos(a) * math.cos(b), r * 0.985 * math.sin(b)
                c = -(d1 * 0.985) * math.sin(a) * math.cos(b)
                q = 0.2 - 0.035 * j
                k.poly(ink, *[front(u + math.cos(TAU * h_ / 8) * q * (0.45 + 0.55 * math.sin(a)), y(spring) + w_ + math.sin(TAU * h_ / 8) * q, c + math.cos(TAU * h_ / 8) * q * math.cos(a) * 0.8 + 0.02) for h_ in range(8)])
        k.box(pale, (4.6, 0.35, 0.5), (0, y(foot - 0.35), 0.15), front)
        flat(k, stone, front, -2.9, 2.9, 14.6, 16.6)
        k.box(pale, (6.7, 1.15, 0.24), (0, y(14.85), 0.12), front)
        letters(k, frame, front, "MOYNIHAN TRAIN HALL", 0, y(15.13), 0.56, 0.26, 6.2, 1)
        for i, (a, b) in enumerate(((-2.9, -1.05), (-1.05, 1.05), (1.05, 2.9))):
            windows(k, stone, pane, frame, front, [a, b], y(16.6), y(SPRING), (0.19, 0.12, 0.08), 0.45)
        # Its side: one tall arched window.
        flat(k, stone, outer, -deep, -2.7, FLOOR, SPRING)
        flat(k, stone, outer, 2.7, deep, FLOOR, SPRING)
        k.arch(stone, outer, -2.7, 2.7, y(FLOOR), y(SPRING), 0, 1.9, y(14.2), foot=y(6.6), thick=0.6, n=12, hood=(0.4, 0.14), back=pane)
        for s in (-0.63, 0.63):
            k.box(frame, (0.12, 9.2, 0.14), (s, y(6.6), -0.5), outer)
        for v, t_ in ((9.2, 0.2), (11.6, 0.2), (14.1, 0.3)):
            k.box(frame, (3.8, t_, 0.14), (0, y(v), -0.5), outer)
        flat(k, stone, inner, -deep, deep, FLOOR, SPRING)
        # Its roof, six great steps up to a flat stone.
        for i in range(6):
            k.box(stone, ((W2 - 0.9 - i * 0.85) * 2, 0.62, (deep - 0.9 - i * 0.78) * 2), (X, y(31.45 + i * 0.6), (Z0 + Z1) / 2))
    # The flag over the middle.
    flown(k, (0, y(ATTIC + 0.3), 59.0), 17.0, 5.4, 3.1, "stars", (0.94, 0.34), r=0.16)
    return k.node("post-office", 7.0, 0.42, 14, broad=True)


# ---------------------------------------------------------------- Carnegie Hall

def carnegie_hall():
    # Carnegie Hall, 1891: long thin bricks and terracotta the colour of toast. On 57th Street five doors under lamplit canopies, five half
    # moons of glass, five tall arches over a balcony; on Seventh Avenue a wall of blind arches with a stair climbing it; the
    # studios' great windows along the top of both; and the heads of the two towers behind. (The walls behind are a light shape.)
    k = Kit()
    brick, clay, trim = mat("ch_brick", 0xAE8762, 0.92), mat("ch_clay", 0xB98F69, 0.86), mat("ch_trim", 0x96704F, 0.86)
    foot = mat("ch_foot", 0x9C7757, 0.9)
    pane, wood, black = mat("ch_pane", 0x4A4F50, 0.16, 0.5), mat("ch_wood", 0x5A4534, 0.6), mat("ch_black", 0x22201E, 0.5, 0.4)
    warm, bulb, moon = mat("ch_door_beam_w", 0xA57A48, 0.4), mat("ch_bulb_beam_w", 0xFFF0CE, 0.4), mat("ch_moon_beam_w", 0xC79A62, 0.4)
    ink = mat("ch_ink", 0x5E4632, 0.9)
    LEDGE, CORNICE, STUDIO, TOP = 9.6, 23.4, 25.6, 33.0
    N, W = Frame((26.9, 0, 2.5), (0, 1), (1, 0)), Frame((-4.35, 0, -20.6), (1, 0), (0, -1))
    HN, HW = 23.1, 31.25                                           # (Half of each front.)

    def head(F, mid, half, foot_, spring, s0, s1, v0, v1, m=brick, deep=0.4, hood=(0.3, 0.14), back=pane, n=9, bars=0, sill=True, key=False):
        """A stretch of wall with a round-headed window in it."""
        k.arch(m, F, s0, s1, y(v0), y(v1), mid, half, y(spring), foot=y(foot_), thick=deep, n=n, hood=hood, back=back, inside=clay)
        for i in range(1, bars + 1):
            k.box(wood, (0.09, spring - foot_ + half * 0.8, 0.1), (mid - half + 2 * half * i / (bars + 1), y(foot_), -deep + 0.06), F)
        if bars:
            k.box(wood, (half * 2, 0.1, 0.1), (mid, y(spring - 0.05), -deep + 0.06), F)
        if sill:
            k.box(clay, (half * 2 + 0.5, 0.22, 0.34), (mid, y(foot_ - 0.22), 0.08), F)
        if key:
            k.box(clay, (0.34, 0.6, 0.34), (mid, y(spring) + half + 0.02, 0.14), F)

    def carved(F, s0, s1, v0, v1, d=0.02, deep=0.12, m=clay):
        k.relief(m, F, s0, s1, y(v0), y(v1), max(2, round((s1 - s0) * 3.2)), 4, lambda s, v: d + deep * abs(math.sin(s * 3.3 + math.sin(v * 5) * 0.6)) * (0.4 + 0.6 * abs(math.sin((v - y(v0)) / (v1 - v0) * math.pi))))

    def moulding(F, h, v, out=0.35, high=0.5, m=clay, s0=None, s1=None):
        k.cornice(m, F, -h if s0 is None else s0, h if s1 is None else s1, [(0, y(v)), (out * 0.35, y(v + high * 0.1)), (out * 0.4, y(v + high * 0.45)), (out, y(v + high * 0.7)), (out, y(v + high)), (0, y(v + high * 1.1))])

    # ---- 57th Street
    w = 4.9
    bays = [(i - 2) * w for i in range(5)]
    C = 2.5 * w                                                    # (Half the middle part.)
    # The doors: a stout pier between each and the next, glass doors lit from inside.
    for i, m in enumerate(bays):
        for q in (-1, 1):
            flat(k, foot, N, *sorted((m + q * w / 2, m + q * (w / 2 - 0.95))), 0, 5.9)
        flat(k, foot, N, m - w / 2 + 0.95, m + w / 2 - 0.95, 5.0, 5.9)
        for q in (-1, 1):
            s = m + q * (w / 2 - 0.95)
            k.poly(foot, N(s, y(0), 0), N(s, y(5), 0), N(s, y(5), -0.7), N(s, y(0), -0.7))
        flat(k, warm, N, m - 1.5, m + 1.5, 0, 5.0, -0.7)
        for j in range(5):
            k.box(black, (0.12, 5.0, 0.12), (m - 1.5 + 3.0 * j / 4, y(0), -0.62), N)
        for v in (1.1, 2.9, 3.05):
            k.box(black, (3.0, 0.12, 0.12), (m, y(v), -0.62), N)
    for s in [(i - 2.5) * w for i in range(6)]:
        for v, b, t, h_ in ((0, 1.5, 0.75, 0.9), (0.9, 1.3, 0.55, 0.25), (1.15, 1.1, 0.4, 3.0), (4.15, 1.35, 0.55, 0.3)):
            k.box(foot, (b, h_, t), (s, y(v), t / 2 - 0.05), N)
    # The canopies over them, one to each door, their edges set with lamps; the rods that hold them.
    for i, m in enumerate(bays):
        deep = (3.2, 3.5, 4.2, 3.5, 3.2)[i]
        k.box(black, (w - 0.35, 0.18, deep), (m, y(5.35), deep / 2), N)
        k.box(black, (w - 0.35, 0.5, 0.1), (m, y(5.0), deep), N)
        for q in (-1, 1):
            k.box(black, (0.1, 0.5, deep), (m + q * (w / 2 - 0.2), y(5.0), deep / 2), N)
        for j in range(14):
            k.box(bulb, (0.2, 0.32, 0.1), (m - w / 2 + 0.4 + (w - 0.8) * j / 13, y(5.08), deep + 0.08), N)
        for a in range(4):
            for b in range(3):
                k.box(bulb, (0.24, 0.05, 0.24), (m - 1.5 + a, y(5.3), 0.9 + b * (deep - 1.4) / 2), N)
        for q in (-1, 1):
            k.pipe(black, [N(m + q * 1.9, y(5.5), deep - 0.3), N(m + q * 1.9, y(8.9), 0.05)], 0.035, 4)
    # The words, the half moons, the balcony on its brackets.
    flat(k, foot, N, -C, C, 5.9, 7.1)
    k.cornice(clay, N, -C, C, [(0, y(6.0)), (0.12, y(6.0)), (0.12, y(6.95)), (0.24, y(7.0)), (0.24, y(7.15)), (0, y(7.2))])
    letters(k, ink, N, "MVSIC HALL FOVNDED BY ANDREW CARNEGIE", 0, y(6.22), 0.5, 0.14, 21.0, 1)
    for m in bays:
        head(N, m, 1.72, 7.25, 7.35, m - w / 2, m + w / 2, 7.1, LEDGE + 0.1, foot, 0.5, (0.42, 0.18), moon, 12, 3, False)
        for q in (-1, 1):
            k.grid(clay, [[N(m + q * 2.13 + math.cos(TAU * j / 10) * r, y(9.05) + math.sin(TAU * j / 10) * r, d) for j in range(10)] for r, d in ((0.26, 0.0), (0.22, 0.12), (0.1, 0.05))], True, 40)
    out = 1.5
    k.box(clay, (2 * C + 0.4, 0.3, out), (0, y(LEDGE + 0.55), out / 2), N)
    k.cornice(clay, N, -C, C, [(0, y(LEDGE)), (0.3, y(LEDGE + 0.05)), (0.35, y(LEDGE + 0.55)), (0, y(LEDGE + 0.55))])
    for i in range(34):
        s = -C + 0.25 + (2 * C - 0.5) * i / 33
        k.box(clay, (0.24, 0.42, out - 0.35), (s, y(LEDGE + 0.14), (out - 0.35) / 2), N)
    k.box(foot, (2 * C, 0.16, 0.22), (0, y(LEDGE + 1.68), out - 0.2), N)
    for i in range(65):
        k.box(foot, (0.13, 0.85, 0.13), (-C + 0.2 + (2 * C - 0.4) * i / 64, y(LEDGE + 0.85), out - 0.2), N, 0.8)
    for i in range(6):
        k.box(foot, (0.42, 1.0, 0.36), (max(-C + 0.2, min(C - 0.2, (i - 2.5) * w)), y(LEDGE + 0.85), out - 0.2), N)
    # Each side of the doors: a half moon over a door at the foot, a lantern in it.
    for q in (-1, 1):
        a, b = sorted((q * C, q * HN))
        m = (a + b) / 2
        flat(k, foot, N, a, b, 0, 0.8)
        head(N, m, 1.35, 0.8, 4.3, a, b, 0.8, 7.1, foot, 0.5, (0.36, 0.14), moon, 10, 1, False)
        k.box(black, (0.3, 0.5, 0.3), (m, y(4.5), -0.1), N)
        for e in (-1, 1):
            c = m + e * 3.4
            for s0, s1, v0, v1 in ((c - 1.0, c + 1.0, 1.4, 1.55), (c - 1.0, c + 1.0, 5.6, 5.75), (c - 1.0, c - 0.85, 1.4, 5.75), (c + 0.85, c + 1.0, 1.4, 5.75)):
                k.box(clay, (s1 - s0, v1 - v0, 0.1), ((s0 + s1) / 2, y(v0), 0.05), N)
        flat(k, foot, N, a, b, 7.1, LEDGE + 0.6)
        moulding(N, 0, 7.0, 0.25, 0.4, clay, a, b)
        moulding(N, 0, LEDGE, 0.55, 0.62, clay, a, b)
        # Over the ledge two arched windows, a carved band, four small arches.
        v0 = LEDGE + 0.6
        for e in (-1, 1):
            c = m + e * 1.35
            head(N, c, 0.72, 11.3, 13.5, *sorted((m, m + e * (b - a) / 2)), v0, 16.0, brick, 0.4, (0.26, 0.14), pane, 8, 1)
        flat(k, brick, N, a, b, 16.0, 17.2)
        carved(N, a + 0.05, b - 0.05, 16.1, 17.1)
        moulding(N, 0, 15.9, 0.16, 0.2, clay, a, b)
        moulding(N, 0, 17.1, 0.16, 0.2, clay, a, b)
        flat(k, brick, N, a, b, 17.2, 19.2)
        step = (b - a - 1.2) / 4
        for i in range(4):
            s = a + 0.6 + step * (i + 0.5)
            head(N, s, 0.56, 19.7, 21.3, a if i == 0 else s - step / 2, b if i == 3 else s + step / 2, 19.2, 22.4, brick, 0.35, (0.2, 0.12), pane, 7, 1)
    # The five tall arches: windows in pairs on two floors, a half moon over them, a carved head to each pier.
    v0, half, spring = LEDGE + 0.6, 1.62, 16.9
    for m in bays:
        head(N, m, half, 11.2, spring, m - w / 2, m + w / 2, v0, 19.2, brick, 0.75, (0.46, 0.22), pane, 12, 0, False, True)
        for v, t, d in ((13.9, 0.95, 0.4), (16.5, 0.45, 0.4)):
            k.box(clay, (half * 2, t, d), (m, y(v), -0.55), N)
        for lo, hi in ((11.2, 13.9), (14.85, 16.5)):
            k.column(clay, N, m, -0.42, y(lo), y(hi), 0.15, 6)
            for e in (-1, 1):
                k.box(clay, (0.24, hi - lo, 0.3), (m + e * (half - 0.12), y(lo), -0.55), N)
                k.box(wood, (half - 0.4, 0.08, 0.08), (m + e * half / 2, y((lo + hi) / 2), -0.68), N)
        for e in (-0.55, 0.55):
            k.box(wood, (0.08, half * 0.85, 0.08), (m + e, y(spring), -0.68), N)
    for i in range(6):
        s = (i - 2.5) * w
        a, b = max(-C, s - 0.75), min(C, s + 0.75)
        carved(N, a, b, 15.9, 17.0, 0.12, 0.14)
        k.box(clay, (b - a + 0.2, 0.18, 0.34), ((a + b) / 2, y(17.0), 0.1), N)
        k.box(clay, (b - a + 0.1, 0.14, 0.26), ((a + b) / 2, y(15.8), 0.08), N)
    moulding(N, HN, 19.15, 0.2, 0.3)
    for m in bays:
        for e in (-1, 1):
            head(N, m + e * 0.72, 0.56, 19.9, 21.2, *sorted((m, m + e * w / 2)), 19.2, 22.4, brick, 0.4, (0.16, 0.1), pane, 7, 0)
        k.column(clay, N, m, 0.02, y(19.9), y(21.2), 0.13, 6)
        for e in (-1, 1):
            k.box(clay, (0.2, 2.6, 0.16), (m + e * 1.65, y(19.5), 0.06), N)

    # ---- Seventh Avenue
    # Its foot: doors and windows under half moons, sunk panels over them.
    n, wide = 8, 2 * HW / 8
    for i in range(n):
        a = -HW + i * wide
        m = a + wide / 2
        flat(k, foot, W, a, a + wide, 0, 0.5)
        head(W, m, 1.3, 0.5, 3.9, a, a + wide, 0.5, 6.0, foot, 0.5, (0.34, 0.14), moon if i % 3 else pane, 10, 2, False)
        flat(k, foot, W, a, a + wide, 6.0, LEDGE + 0.6)
        for s0, s1, v0, v1 in ((m - 3, m + 3, 6.4, 6.55), (m - 3, m + 3, 8.4, 8.55), (m - 3, m - 2.85, 6.4, 8.55), (m + 2.85, m + 3, 6.4, 8.55)):
            k.box(clay, (s1 - s0, v1 - v0, 0.12), ((s0 + s1) / 2, y(v0), 0.05), W)
        for e in (-1, 1):
            k.box(clay, (0.7, 5.4, 0.16), (m + e * 2.6, y(0.5), 0.06), W)
    moulding(W, HW, 5.9, 0.2, 0.3)
    moulding(W, HW, LEDGE, 0.55, 0.62)
    # Its wall: three windows in two rows at each end, blind arches between, raised panels under them.
    v0 = LEDGE + 0.6
    for a, b in ((-HW, -HW + 9.0), (HW - 9.0, HW)):
        for i in range(3):
            s0, s1 = mix(a, b, i / 3), mix(a, b, (i + 1) / 3)
            head(W, (s0 + s1) / 2, 0.75, 11.4, 13.4, s0, s1, v0, 15.8, brick, 0.35, (0.24, 0.13), pane, 8, 1)
            head(W, (s0 + s1) / 2, 0.72, 18.6, 20.7, s0, s1, 17.2, 22.4, brick, 0.35, (0.24, 0.13), pane, 8, 1)
        flat(k, brick, W, a, b, 15.8, 17.2)
        carved(W, a, b, 16.0, 17.0)
        for v in (15.8, 17.0):
            moulding(W, 0, v, 0.16, 0.2, clay, a, b)
    a, b, count = -HW + 9.0, HW - 9.0, 5
    for i in range(count):
        s0, s1 = mix(a, b, i / count), mix(a, b, (i + 1) / count)
        m = (s0 + s1) / 2
        head(W, m, 1.9, 16.2, 17.4, s0, s1, v0, 22.4, brick, 0.16, (0.42, 0.16), brick, 12, 0, False, True)
        k.box(clay, (s1 - s0, 0.2, 0.2), (m, y(15.95), 0.05), W)
        for p0, p1, u0, u1 in ((m - 2.6, m + 2.6, 10.9, 11.05), (m - 2.6, m + 2.6, 15.2, 15.35), (m - 2.6, m - 2.45, 10.9, 15.35), (m + 2.45, m + 2.6, 10.9, 15.35)):
            k.box(clay, (p1 - p0, u1 - u0, 0.12), ((p0 + p1) / 2, y(u0), 0.04), W)
        carved(W, s0 + 0.2, m - 2.4, 16.4, 17.3)
        carved(W, m + 2.4, s1 - 0.2, 16.4, 17.3)
    # The stair on it: down from a landing under the cornice to a long gallery, on brackets all the way.
    def flight(p, q):
        (s0, u0), (s1, u1) = p, q
        for d in (0.12, 1.25):
            k.pipe(trim, [W(s0, y(u0), d), W(s1, y(u1), d)], 0.09, 4)
        steps = max(1, round(math.hypot(s1 - s0, u1 - u0) / 0.42))
        for i in range(steps + 1):
            k.box(trim, (0.3, 0.07, 1.2), (mix(s0, s1, i / steps), y(mix(u0, u1, i / steps)), 0.68), W)
        for h_ in (0.55, 1.05):
            k.pipe(trim, [W(s0, y(u0 + h_), 1.27), W(s1, y(u1 + h_), 1.27)], 0.04, 4)
        for i in range(steps // 2 + 1):
            s, u = mix(s0, s1, 2 * i / steps), mix(u0, u1, 2 * i / steps)
            k.pipe(trim, [W(s, y(u), 1.27), W(s, y(u + 1.05), 1.27)], 0.03, 3, caps=False)
        for i in range(max(2, steps // 5)):
            q_ = (i + 0.5) / max(2, steps // 5)
            s, u = mix(s0, s1, q_), mix(u0, u1, q_)
            k.pipe(trim, [W(s, y(u - 1.1), 0.05), W(s, y(u - 0.1), 1.15)], 0.06, 4)
    flight((15.0, 20.6), (12.6, 20.6))
    flight((12.6, 20.6), (5.6, 14.2))
    flight((5.6, 14.2), (-27.5, 14.2))

    # ---- Along the top of both: a band of swags, the cornice on its brackets, the studios' windows, the last cornice.
    for F, H, e0, e1 in ((N, HN, 0.0, -1.0), (W, HW, 0.0, 1.0)):
        flat(k, brick, F, -H, H, 22.4, STUDIO)
        carved(F, -H, H, 22.55, 23.3)
        a, b = -H - (1.1 if e1 < 0 else 0), H + (1.1 if e1 > 0 else 0)     # (Round the corner the two share.)
        k.cornice(clay, F, a, b, [(0, y(CORNICE)), (0.2, y(CORNICE + 0.05)), (0.25, y(CORNICE + 0.5)), (0.3, y(CORNICE + 0.95)), (1.05, y(CORNICE + 1.05)), (1.1, y(CORNICE + 1.35)), (1.35, y(CORNICE + 1.6)), (1.35, y(CORNICE + 1.8)), (-1.4, y(CORNICE + 2.0))])
        count = round((b - a) / 0.8)
        for i in range(count):
            k.box(clay, (0.34, 0.4, 0.75), (mix(a, b, (i + 0.5) / count), y(CORNICE + 0.6), 0.6), F)
        S = lambda s, v, d=0.0: F(s, v, d - 0.25)  # noqa: E731
        groups = 6 if F is N else 8
        g_ = 2 * H / groups
        for i in range(groups):
            s0 = -H + i * g_
            edge = 1.25
            each = (g_ - 2 * edge) / 3
            for p0, p1 in ((s0, s0 + edge), (s0 + g_ - edge, s0 + g_)):
                flat(k, clay, S, p0, p1, STUDIO - 0.3, 32.0)
            for j in range(3):
                p = s0 + edge + j * each
                head(S, p + each / 2, each * 0.4, 26.6, 30.0, p, p + each, STUDIO - 0.3, 32.0, clay, 0.35, (0.14, 0.1), pane, 8, 1, False)
                k.box(wood, (each * 0.8, 0.09, 0.09), (p + each / 2, y(28.4), -0.28), S)
            for p in (s0 + 0.35, s0 + 0.95, s0 + g_ - 0.95, s0 + g_ - 0.35):
                k.box(clay, (0.34, 4.6, 0.22), (p, y(26.3), 0.08), S)
                k.box(clay, (0.5, 0.35, 0.34), (p, y(30.9), 0.12), S)
            k.box(clay, (g_ - 2 * edge, 0.24, 0.3), (s0 + g_ / 2, y(26.36), 0.08), S)
        k.cornice(clay, S, a, b, [(0, y(31.6)), (0.2, y(31.7)), (0.25, y(32.2)), (0.75, y(32.4)), (0.95, y(32.8)), (0.95, y(33.0)), (0.5, y(33.05)), (0.5, y(33.5)), (0.2, y(33.5)), (0.2, y(33.1)), (-1.4, y(33.1))])
        count = round((b - a) / 0.7)
        for i in range(count):
            k.box(clay, (0.3, 0.26, 0.45), (mix(a, b, (i + 0.5) / count), y(32.1), 0.42), S)

    # Three flags on slanting poles over the canopies.
    for s, kind in ((-w * 1.5, "red"), (0.0, "stars"), (w * 1.5, "red")):
        q = N(s, y(13.6), 4.6)
        k.pipe(mat("wf_pole", 0xDAD9D2, 0.45, 0.1), [N(s, y(9.0), 0.2), q], [0.08, 0.05], 6)
        flown(k, q, 0, 2.9, 1.8, kind, (-0.55, 0.83))

    # The two towers' heads: an open-looking row of little arches under a wide roof on brackets; tall windows with balconies on the one by 57th Street.
    for (x0, z0, x1, z1), v in (((-1.0, 11.0, 26.7, 25.3), 53.8), ((-35.0, -6.2, -20.9, 25.4), 46.8)):
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        k.band(clay, ring, [(0.0, y(v - 5.6)), (0.3, y(v - 5.4)), (0.3, y(v - 5.0)), (0.12, y(v - 4.9)), (0.12, y(v - 1.4)), (0.35, y(v - 1.2)), (0.4, y(v - 0.7)), (1.5, y(v - 0.4)), (1.7, y(v + 0.2)), (1.7, y(v + 0.5)), (-1.0, y(v + 1.6))])
        k.poly(trim, *[(x, y(v + 1.55), z) for x, z in [(x0 + 0.9, z0 + 0.9), (x0 + 0.9, z1 - 0.9), (x1 - 0.9, z1 - 0.9), (x1 - 0.9, z0 + 0.9)]])
        for F, h in ((Frame((x1, 0, (z0 + z1) / 2), (0, 1), (1, 0)), (z1 - z0) / 2), (Frame((x0, 0, (z0 + z1) / 2), (0, -1), (-1, 0)), (z1 - z0) / 2), (Frame(((x0 + x1) / 2, 0, z0), (1, 0), (0, -1)), (x1 - x0) / 2), (Frame(((x0 + x1) / 2, 0, z1), (-1, 0), (0, 1)), (x1 - x0) / 2)):
            count = round(2 * h / 1.5)
            for i in range(count):
                s = mix(-h, h, (i + 0.5) / count)
                k.poly(black, *[F(s + a_, y(v - 4.4) + b_, 0.14) for a_, b_ in [(-0.42, 0), (0.42, 0), (0.42, 1.7)] + [(0.42 * math.cos(math.pi * j / 6), 1.7 + 0.42 * math.sin(math.pi * j / 6)) for j in range(1, 6)] + [(-0.42, 1.7)]])
                k.column(clay, F, s + h / count, 0.2, y(v - 4.5), y(v - 2.4), 0.13, 5)
                k.box(clay, (0.3, 0.5, 1.0), (s, y(v - 0.95), 0.75), F)
    T = Frame((26.7, 0, 18.15), (0, 1), (1, 0))
    for v in (35.2, 39.2, 43.2):
        k.box(clay, (4.6, 0.25, 1.1), (0, y(v), 0.5), T)
        k.box(trim, (4.6, 0.9, 0.08), (0, y(v + 0.25), 1.0), T)
        flat(k, pane, T, -1.9, 1.9, v + 0.3, v + 3.2, 0.12)
        for s in (-1.9, -0.65, 0.65, 1.9):
            k.box(clay, (0.2, 2.9, 0.2), (s, y(v + 0.3), 0.12), T)
        k.box(clay, (4.4, 0.3, 0.4), (0, y(v + 3.2), 0.15), T)
        for i in range(4):
            k.box(clay, (0.25, 0.4, 0.8), (-1.8 + 1.2 * i, y(v - 0.4), 0.4), T)
    return k.node("carnegie-hall", 6.0, 0.5, 12, broad=True)


# ---------------------------------------------------------------- The firehouse on Varick Street

def firehouse():
    # Hook & Ladder 8 (1903), the firehouse everyone knows from a film about ghosts: a pale stone ground floor all but filled by one great black
    # iron arch with red doors, blue discs with a white star either side of its name; over it red brick, a bay of tall windows in
    # toothed stone, pairs of long brackets under the cornice; and the same again, narrower, all along Varick Street.
    k = Kit()
    stone, trim, red = mat("fh_stone", 0xCFC0AE, 0.9), mat("fh_trim", 0xD9CCBB, 0.86), mat("fh_brick", 0x9A3F33, 0.92)
    iron, door, gilt = mat("fh_iron", 0x1E1F20, 0.45, 0.5), mat("fh_door", 0xA81F1F, 0.5), mat("fh_gilt", 0xC79A3E, 0.35, 0.7)
    pane, bar, dark = mat("fh_pane", 0x48555C, 0.12, 0.5), mat("fh_bar", 0x22302C, 0.55), mat("fh_ink", 0x3A332C, 0.9)
    blue, star, post = mat("fh_blue", 0x2F6F9A, 0.6), mat("fh_star", 0xF0EEE6, 0.7), mat("fh_post", 0xE3B32A, 0.6)
    lamp, roof = mat("fh_lamp_beam_w", 0xFFE9BF, 0.4), mat("fh_roof", 0x6E6A64, 0.95)
    X, Z, D, FOOT, LEDGE, TOP = 12.9, -1.6, 25.9, 5.35, 5.9, 16.9
    H = 4.15                                                        # (Half its width.)
    N, V = Frame((X, 0, Z + H), (0, 1), (1, 0)), Frame((X - D / 2, 0, Z), (1, 0), (0, -1))
    S, E = Frame((X - D, 0, Z + H), (0, -1), (-1, 0)), Frame((X - D / 2, 0, Z + 2 * H), (-1, 0), (0, 1))
    L = D / 2

    # ---- The front's ground floor: the arch, its iron, its doors.
    half, spring, rise = 2.12, 3.0, 0.78
    k.arch(stone, N, -H, H, y(0), y(4.8), 0, half, y(spring), foot=y(0), thick=0.35, n=14, inside=stone, rise=rise)
    ring = lambda q, d: [N(-q, y(0), d)] + [N(-q * math.cos(math.pi * i / 14), y(spring) + (q * rise - (0 if q > 2 else 0.04)) * math.sin(math.pi * i / 14), d) for i in range(15)] + [N(q, y(0), d)]  # noqa: E731
    k.grid(iron, [ring(2.12, -0.05), ring(2.06, 0.06), ring(1.94, 0.1), ring(1.88, 0.0), ring(1.78, 0.02), ring(1.7, -0.3), ring(1.7, -0.8)], angle=30)
    k.poly(door, *ring(1.72, -0.75))
    for i in range(1, 4):
        k.box(iron if i == 2 else door, (0.05 if i == 2 else 0.12, 4.4, 0.08), (-1.7 + 0.85 * i, y(0), -0.7), N)
    for i in range(4):
        m = -1.275 + 0.85 * i
        for v, t in ((0.25, 0.75), (1.15, 0.75)):
            k.box(door, (0.6, t, 0.08), (m, y(v), -0.72), N)
        for j in range(2):
            for v in (2.15, 2.75):
                k.box(pane, (0.27, 0.5, 0.05), (m - 0.16 + 0.32 * j, y(v), -0.71), N)
    k.box(iron, (3.4, 0.14, 0.12), (0, y(3.35), -0.68), N)
    for i in range(4):
        k.box(pane, (0.6, 0.62 if i in (1, 2) else 0.34, 0.05), (-1.275 + 0.85 * i, y(3.6), -0.71), N)
    # The gilded scroll on its crown, a lamp each side, the two yellow posts, the red call boxes.
    k.grid(gilt, [[N(math.cos(TAU * i / 12) * q * 1.25, y(4.2) + math.sin(TAU * i / 12) * q, d) for i in range(12)] for q, d in ((0.36, 0.1), (0.34, 0.26), (0.24, 0.3), (0.17, 0.2))], True, 40)
    k.poly(iron, *disc(N, 0.18, 0.2, 0, y(4.2), 10))
    for e in (-1, 1):
        for a, b, q in ((0.48, 4.3, 0.15), (0.42, 3.98, 0.12), (0.2, 4.5, 0.11)):
            k.ball(gilt, q, N(e * a, y(b), 0.2), (1, 1, 0.6), 6, 4)
        k.box(lamp, (0.42, 0.12, 0.3), (e * 1.55, y(4.42), 0.16), N)
        k.turned(post, [(0.17, y(0)), (0.17, y(0.55)), (0.1, y(0.75)), (0.0, y(0.8))], 8, N(e * 1.82, 0, 0.4), angle=40)
        k.box(door, (0.22, 0.34, 0.16), (e * 2.62, y(1.9), 0.08), N)
        k.box(stone, (H - 2.12 + 0.12, 1.15, 0.12), (e * (H + 2.12 + 0.12) / 2, y(0), 0.06), N)
        k.box(trim, (H - 2.12 + 0.12, 0.1, 0.18), (e * (H + 2.12 + 0.12) / 2, y(1.15), 0.06), N)
    for v in (1.85, 2.5, 3.15, 3.8, 4.4):                           # (The joints of its courses.)
        for e in (-1, 1):
            a = 2.14 if v < 3.1 else 2.14 * math.sqrt(max(0.0, 1 - ((v - spring) / (2.12 * rise)) ** 2)) + 0.03
            k.box(dark, (H - a - 0.02, 0.025, 0.02), (e * (H + a) / 2, y(v), 0.0), N)

    # Its name, between the discs.
    for F, h in ((N, H), (V, L), (S, H), (E, L)):
        flat(k, stone, F, -h, h, 4.8, FOOT)
        k.cornice(trim, F, -h, h, [(0, y(4.72)), (0.1, y(4.74)), (0.1, y(4.84)), (0, y(4.86))])
        k.cornice(trim, F, -h, h, [(0, y(FOOT)), (0.08, y(FOOT)), (0.12, y(FOOT + 0.14)), (0.42, y(FOOT + 0.22)), (0.46, y(FOOT + 0.42)), (0.05, y(LEDGE)), (0, y(LEDGE))])
    letters(k, dark, N, "8\u00b7HOOK & LADDER\u00b78", 0, y(4.95), 0.27, 0.03, 3.6, 2)
    for s in (-3.85, -2.1, 2.1, 3.85):
        k.poly(blue, *disc(N, 0.17, 0.05, s, y(5.09), 14))
        k.poly(star, *[N(s + math.sin(TAU * i / 10) * (0.13 if i % 2 == 0 else 0.055), y(5.09) + math.cos(TAU * i / 10) * (0.13 if i % 2 == 0 else 0.055), 0.07) for i in range(10)])

    def bay(F, mid, half_, wide):
        """The windows of both floors in one toothed frame of stone: wide = three lights with a flat arch over them."""
        cut = half_ + 0.42
        for e in (-1, 1):
            quoins(k, trim, F, mid + e * half_, LEDGE + 0.05, 13.5, e, 0.72, 0.42, 0.42, 0.06)
        lift = 0.5 if wide else 0.0
        for v0, v1, head in ((LEDGE + 0.1, 9.35, 0), (10.75, 13.35, lift)):
            top = [(mid - half_, v1)] + [(mid - half_ + 2 * half_ * i / 8, v1 + head * math.sin(math.pi * i / 8)) for i in range(1, 8)] + [(mid + half_, v1)]
            k.poly(pane, *[F(s, y(v), -0.3) for s, v in [(mid + half_, v0), (mid - half_, v0)] + top][::-1])
            line = [(mid - half_, v0)] + top + [(mid + half_, v0), (mid - half_, v0)]
            k.grid(trim, [[F(s, y(v), d) for s, v in line] for d in (0.06, -0.32)], angle=30)
            cuts = (mid - half_ + 0.06, mid - half_ * 0.42, mid + half_ * 0.42, mid + half_ - 0.06) if wide else (mid - half_ + 0.05, mid + half_ - 0.05)
            for s in cuts:
                k.box(bar, (0.13, v1 - v0 + (head * 0.75 if abs(s - mid) < half_ * 0.6 else 0), 0.14), (s, y(v0), -0.22), F)
            for v, t in ((v0, 0.12), (mix(v0, v1, 0.36), 0.08), (v1 - (0.85 if wide else 0.7), 0.16), (v1 - 0.1, 0.1 if not head else 0.02)):
                k.box(bar, (half_ * 2, t, 0.14), (mid, y(v), -0.22), F)
        flat(k, trim, F, mid - half_, mid + half_, 9.35, 10.75, 0.05)
        for i in range(3 if wide else 1):
            w = 2 * half_ / (3 if wide else 1)
            s = mid - half_ + w * (i + 0.5)
            k.box(stone, (w - 0.25, 0.85, 0.05), (s, y(9.65), 0.07), F)
        k.box(trim, (half_ * 2 + 0.5, 0.14, 0.24), (mid, y(10.62), 0.1), F)
        if wide:
            # The flat arch and its keystone.
            k.grid(trim, [[F(mid - half_ + 2 * half_ * i / 10, y(13.35 + 0.5 * math.sin(math.pi * i / 10)), 0.07) for i in range(11)], [F(mid - cut + 2 * cut * i / 10, y(14.55), 0.07) for i in range(11)]], angle=70)
            for e in (-1, 1):
                k.poly(trim, *[F(mid + e * a, y(v), 0.07) for a, v in ((half_, 13.35), (cut, 13.35), (cut, 14.55))][::e])
            k.box(trim, (0.5, 1.05, 0.3), (mid, y(13.8), 0.12), F)
            k.box(trim, (0.7, 0.16, 0.42), (mid, y(14.7), 0.16), F)
        else:
            k.box(trim, (half_ * 2 + 0.7, 0.36, 0.12), (mid, y(13.35), 0.04), F)

    # ---- The brick over it, and the windows in it.
    def wall(F, h, cuts):
        """Brick from the ledge to the cornice, but where the windows are."""
        line = [-h] + [q for m, r in cuts for q in (m - r, m + r)] + [h]
        for a, b in zip(line[::2], line[1::2]):
            flat(k, red, F, a, b, LEDGE, 15.0)
        for m, r in cuts:
            flat(k, red, F, m - r, m + r, 13.35 if r < 1.5 else 14.0, 15.0)
            flat(k, red, F, m - r, m + r, 9.35, 10.75, -0.02)

    wall(N, H, [(0, 1.72)])
    bay(N, 0, 1.72, True)
    side = [(-L + L * 2 / 5 * (i + 0.5), 0.62 if i % 2 == 0 else 1.0) for i in range(5)]
    wall(V, L, side)
    for m, r in side:
        bay(V, m, r, False)
    wall(S, H, [])
    wall(E, L, [])
    # The little iron balcony under the front's first windows.
    for i in range(18):
        k.box(iron, (0.04, 0.62, 0.04), (-1.7 + 3.4 * i / 17, y(LEDGE), 0.34), N, 0.9)
    k.box(iron, (3.5, 0.06, 0.06), (0, y(LEDGE + 0.6), 0.34), N)

    # ---- The ground floor on Varick Street and behind.
    k.poly(stone, S(-H, y(0)), S(H, y(0)), S(H, y(4.8)), S(-H, y(4.8)))
    k.poly(stone, E(-L, y(0)), E(L, y(0)), E(L, y(4.8)), E(-L, y(4.8)))
    flat(k, stone, V, -L, L, 0, 4.8)
    k.box(trim, (D, 1.1, 0.12), (0, y(0), 0.05), V)
    for i, (m, r) in enumerate(side):
        v0 = 0.0 if i == 1 else 1.75
        k.box(trim, (1.7, 4.05 - v0, 0.12), (m, y(v0), 0.05), V)
        k.box(door if i == 1 else pane, (1.3, 3.8 - v0, 0.14), (m, y(v0), 0.06), V)
        k.box(bar, (0.08, 3.8 - v0, 0.2), (m, y(v0), 0.06), V)
        k.box(bar, (1.3, 0.1, 0.2), (m, y(2.8), 0.06), V)
        k.box(trim, (2.0, 0.24, 0.3), (m, y(4.05), 0.1), V)
    for v in (1.85, 2.5, 3.15, 3.8, 4.4):
        k.box(dark, (D, 0.025, 0.02), (0, y(v), 0.0), V)

    # ---- Under the roof: a band, pairs of long scrolled brackets, the cornice, a brick wall with a stone cap.
    for F, h in ((N, H), (V, L), (S, H), (E, L)):
        gap = 2.05 if F is N else 0
        for a, b in (((-h, -gap), (gap, h)) if gap else ((-h, h),)):
            k.cornice(trim, F, a, b, [(0, y(13.4)), (0.12, y(13.42)), (0.16, y(13.62)), (0.06, y(13.7)), (0, y(13.72))], False)
        k.cornice(trim, F, -h, h, [(0, y(14.95)), (0.14, y(15.0)), (0.18, y(15.2)), (0.6, y(15.28)), (0.66, y(15.5)), (0.8, y(15.62)), (0.8, y(15.78)), (0, y(15.95))])
        flat(k, red, F, -h, h, 15.9, TOP - 0.2)
        k.cornice(trim, F, -h, h, [(0, y(TOP - 0.22)), (0.1, y(TOP - 0.2)), (0.1, y(TOP)), (-0.35, y(TOP)), (-0.35, y(TOP - 0.7))])
    at = [(N, s) for s in (-3.85, -2.75, 2.75, 3.85)] + [(V, s) for s in (-L + 0.3, -L + 1.3, L - 1.3, L - 0.3)] + [(V, side[1][0] + q) for q in (1.9, 2.7)] + [(V, side[3][0] - q) for q in (1.9, 2.7)]
    for F, s in at:
        n, prof = 9, [(0.06, 13.72), (0.2, 13.74), (0.26, 13.95), (0.2, 14.2), (0.24, 14.45), (0.42, 14.7), (0.6, 14.85), (0.62, 15.25), (0.06, 15.25)]
        for e in (-1, 1):
            k.poly(trim, *[F(s + e * 0.19, y(v), d) for d, v in prof][::-e])
        k.grid(trim, [[F(s + e * 0.19, y(v), d) for d, v in prof] for e in (-1, 1)], angle=40)
    k.poly(roof, *[(x, y(TOP - 0.7), z) for x, z in ((X - 0.35, Z + 0.35), (X - D + 0.35, Z + 0.35), (X - D + 0.35, Z + 2 * H - 0.35), (X - 0.35, Z + 2 * H - 0.35))][::-1])
    k.box(roof, (3.2, 2.4, 3.0), (X - 17, y(TOP - 0.7), Z + H))
    flown(k, (X - 1.2, y(TOP - 0.7), Z + H), 7.0, 2.6, 1.5, "stars", (0.35, 0.94))
    return k.node("firehouse", 6.0, 0.5, 12, broad=False)


# ---------------------------------------------------------------- The court house on Foley Square

JUSTICE = "THE TRVE ADMINISTRATION OF JVSTICE IS THE FIRMEST PILLAR OF GOOD GOVERNMENT"


def court_house():
    # The county court house on Foley Square (1927), whose steps are in every film with a lawyer in it: a broad flight of steps between
    # blocks of granite, ten fluted Corinthian columns, the words over them, a gable full of figures with three more standing on it.
    # (The six-sided building behind is a light shape: scripts/new-york/shapes/60-centre.mjs, and its measures along the front are these.)
    k = Kit()
    stone, pale, step = mat("co_stone", 0xD3CDC0, 0.9), mat("co_pale", 0xDDD7CB, 0.88), mat("co_step", 0xC4BDAF, 0.93)
    pane, frame, ink = mat("co_pane", 0x39444C, 0.16, 0.5), mat("co_frame", 0x3A342B, 0.5, 0.5), mat("co_ink", 0x857E70, 0.9)
    rail, bronze = mat("co_rail", 0x4A4236, 0.45, 0.6), mat("co_bronze", 0x5C4A32, 0.45, 0.6)
    warm = mat("co_lamp_beam_w", 0xFFE9BF, 0.4)
    F = Frame((-21.6, 0, -37.7), (0.8649, -0.502), (-0.502, -0.8649))
    FLOOR, SPRING, BEAM, HALF, LINE = 6.6, 21.4, 25.2, 20.6, 10.8

    # The steps, the blocks each side with a lamp on each, three rails up them.
    n = 26
    line = [(24.4, 0.0)]
    for i in range(n):
        d = 24.4 - i * 0.43
        line += [(d, (i + 1) * FLOOR / n), (d - 0.43, (i + 1) * FLOOR / n)]
    line[-1] = (0.0, FLOOR)
    W = 17.0
    k.grid(step, [[F(s, y(v), d) for s in (-W, W)] for d, v in line], angle=20)
    k.poly(step, *[F(s, y(FLOOR), d) for s, d in ((-HALF, 0), (-HALF, 12.6), (-W, 12.6), (-W, 0))][::-1])
    k.poly(step, *[F(s, y(FLOOR), d) for s, d in ((W, 0), (W, 12.6), (HALF, 12.6), (HALF, 0))][::-1])
    for e in (-1, 1):
        k.box(stone, (3.6, FLOOR + 0.28, 14.2), (e * (W + 1.8), y(-0.3), 5.6), F)
        k.box(stone, (2.4, 4.4, 5.2), (e * (W + 1.2), y(-0.3), 15.2), F)
        k.box(stone, (2.4, 2.3, 5.6), (e * (W + 1.2), y(-0.3), 20.4), F)
        k.box(pale, (2.7, 0.3, 5.4), (e * (W + 1.2), y(4.0), 15.2), F)
        k.box(pale, (2.7, 0.3, 5.8), (e * (W + 1.2), y(1.9), 20.4), F)
        q, up = F(e * (W + 1.2), 0, 21.4), y(2.2)
        k.turned(bronze, [(0.42, up), (0.4, up + 0.25), (0.14, up + 0.5), (0.1, up + 2.6), (0.26, up + 2.8)], 8, q, angle=40)
        k.ball(warm, 0.36, (q[0], up + 3.1, q[2]), (1, 1.1, 1), 8, 6)
    slope = lambda d: max(0.0, min(FLOOR, (24.4 - d) / (n * 0.43) * FLOOR))  # noqa: E731
    for s in (-8.6, 0.0, 8.6):
        k.pipe(rail, [F(s, y(slope(d) + h_), d) for d, h_ in ((24.8, 0.7), (24.3, 0.95), (13.4, 0.95), (12.6, 0.95))], 0.05, 4)
        for i in range(6):
            d = 24.2 - i * 2.2
            k.pipe(rail, [F(s, y(slope(d)), d), F(s, y(slope(d) + 0.95), d)], 0.04, 4, caps=False)

    # The wall behind the columns: three bronze doors, windows on two floors between piers.
    xs = [-18.6 + i * 4.133 for i in range(10)]
    G = aside(F, 0, 0.1)
    flat(k, stone, G, -HALF, HALF, FLOOR, SPRING)
    for i in range(9):
        m = (xs[i] + xs[i + 1]) / 2
        gate = i in (3, 4, 5)
        if gate:
            k.box(pale, (3.1, 7.2, 0.4), (m, y(FLOOR), 0.1), G)
            k.box(pale, (3.6, 0.5, 0.8), (m, y(FLOOR + 7.2), 0.2), G)
            k.box(bronze, (2.2, 6.4, 0.44), (m, y(FLOOR), 0.12), G)
            for j in range(2):
                for v in (0.5, 2.3, 4.6):
                    k.box(frame, (0.8, 1.4, 0.06), (m - 0.52 + 1.04 * j, y(FLOOR + v), 0.36), G)
        else:
            k.box(pale, (2.4, 5.0, 0.24), (m, y(FLOOR + 1.6), 0.04), G)
            k.box(pane, (1.8, 4.4, 0.3), (m, y(FLOOR + 1.9), 0.04), G)
            for v in (0, 1.45, 2.9, 4.3):
                k.box(frame, (1.8, 0.1, 0.36), (m, y(FLOOR + 1.9 + v), 0.04), G)
            k.box(frame, (0.1, 4.4, 0.36), (m, y(FLOOR + 1.9), 0.04), G)
            k.box(pale, (2.8, 0.3, 0.6), (m, y(FLOOR + 6.6), 0.1), G)
        k.box(pale, (2.2, 3.4, 0.22), (m, y(16.0), 0.04), G)
        k.box(pane, (1.7, 2.9, 0.28), (m, y(16.25), 0.04), G)
        k.box(frame, (0.09, 2.9, 0.34), (m, y(16.25), 0.04), G)
        k.box(frame, (1.7, 0.09, 0.34), (m, y(17.7), 0.04), G)
    for i, x in enumerate(xs):
        k.box(pale, (1.5, SPRING - FLOOR, 0.35), (x, y(FLOOR), 0.1), G)
        q = F(x, 0, LINE)
        corinthian(k, pale, Frame(q, F.t, F.n), y(FLOOR), y(SPRING), 0.95, 12)
    for e in (-1, 1):
        q = F(e * 18.6, 0, 6.2)
        corinthian(k, pale, Frame(q, F.t, F.n), y(FLOOR), y(SPRING), 0.95, 12)

    # What they carry: the beam and its words, right round the porch; its ceiling; the gable; the three who stand on it.
    P = aside(F, 0, 0)
    HB = 20.0
    entablature(k, stone, P, -HB, HB, SPRING, BEAM, LINE + 0.95, 1.25, 1.0, ends=False)
    letters(k, ink, F, JUSTICE, 0, y(SPRING + (BEAM - SPRING) * 0.43), 0.85, LINE + 0.99, 37.0, 1)
    for e in (-1, 1):
        o = F(e * HB, 0, (LINE + 0.95) / 2)
        side = Frame(o, (F.n[0] * -e, F.n[1] * -e), (F.t[0] * e, F.t[1] * e))
        entablature(k, stone, side, -(LINE + 2.2) / 2, (LINE + 2.2) / 2, SPRING, BEAM, 0.0, 1.25, 1.0, ends=False)
    k.poly(stone, *[F(s, y(SPRING), d) for s, d in ((-HB, 0), (-HB, LINE + 0.95), (HB, LINE + 0.95), (HB, 0))])
    T = Frame(F(0, 0, LINE + 0.9), F.t, F.n)
    temple_front(k, stone, pale, T, HB + 0.2, y(BEAM), 6.4, 17.0, 1.2, False)
    way = math.atan2(F.n[1], F.n[0])
    for i in range(-7, 8):
        s = i * 2.35
        tall = 6.4 * (1 - abs(s) / (HB + 0.2)) * 0.86
        statue(k, pale, T(s, y(BEAM), 0.3), max(tall, 1.1), way + 0.25 * i / 7)
    for s, tall in ((0, 3.4), (-19.0, 2.9), (19.0, 2.9)):
        top = y(BEAM + 6.4 * (1 - abs(s) / (HB + 0.2)) + 0.95)
        k.box(pale, (1.5, 1.1, 1.5), (s, top - 0.5, 0.3), T)
        statue(k, pale, T(s, top + 0.55, 0.3), tall, way)
    for s in (-13.0, 13.0):
        flown(k, F(s, y(33.8), -4.0), 11.0, 4.2, 2.4, "stars" if s < 0 else "blue", (0.55, 0.83))
    return k.node("court-house", 8.0, 0.5, 12, broad=True)


# ---------------------------------------------------------------- The Kosciuszko Bridge

def kosciuszko_bridge():
    # Two bridges side by side over Newtown Creek (2017 and 2019), from Brooklyn to Queens: each hangs from a pair of plain blades of concrete, 88 m
    # high, their heads cut on a slant and nothing between them, by 56 cables. At night the blades change colour. The roads are the
    # map's own (38 m up): this is what holds them. x along them to Queens, from the towers' feet; z to the right.
    k = Kit()
    con, cable, grey = mat("kb_conc", 0xCFCCC2, 0.88), mat("kb_cable", 0xE6E8E8, 0.5, 0.2), mat("kb_grey", 0xA9A79F, 0.9)
    lit = {"a": mat("kb_blade_beam_a", 0xCFCCC2, 0.85), "b": mat("kb_blade_beam_b", 0xCFCCC2, 0.85)}
    red, plate = mat("kb_red_beam_w", 0xD8261C, 0.4), mat("kb_plate", 0x6E7478, 0.5, 0.5)
    U, S0, TOP = 92.0, 14.0, 88.0

    def bend(points):
        def at(x):
            u = x + U
            for (a, p), (b, q) in zip(points, points[1:]):
                if u <= b:
                    return mix(p, q, max(0.0, (u - a) / (b - a))) - S0
            return points[-1][1] - S0
        return at

    # Where the map's three roads run (two on the bridge to Queens), and how high over the towers' feet.
    ways = [bend([(-98, 30.6), (0, 31.1), (92, 31.5), (141, 31.0), (203, 26.8)]), bend([(-98, 16.6), (106, 16.5), (161, 14.7), (203, 11.2)]), bend([(-98, -3.1), (0, -3.9), (92, -4.6), (141, -5.2), (196, -6.9), (203, -7.5)])]
    HALF = 7.2
    spans = [("a", lambda x: ways[1](x) - HALF, lambda x: ways[0](x) + HALF, 33.0), ("b", lambda x: ways[2](x) - HALF, lambda x: ways[2](x) + HALF, 32.1)]
    for hue, left, right, road in spans:
        # The girders under its edges, the beams across between them.
        stops = [-190 + 10 * i for i in range(30)]
        for edge in (left, right):
            k.grid(plate, [[(x, road - 0.75 + v, edge(x) + d) for x in stops] for v, d in ((0, -0.25), (0, 0.25), (-1.9, 0.25), (-1.9, -0.25), (0, -0.25))], angle=30)
        for x in stops[1:-1]:
            k.box(plate, (0.5, 1.5, right(x) - left(x)), (x, road - 2.5, (left(x) + right(x)) / 2))
        for q, edge in ((-1, left), (1, right)):
            z = edge(0) + q * 1.35
            # A blade: wide the way the road runs, narrower as it goes up; its head slants up to the creek.
            cuts = [(-1.0, 4.4, 1.3), (road - 4, 4.0, 1.2), (road + 1, 3.7, 1.08), (70.0, 2.75, 0.98), (TOP - 3.0, 2.45, 0.95)]
            ring = lambda y_, a, b: [(-a, y_, z - b), (a, y_, z - b), (a, y_, z + b), (-a, y_, z + b)]  # noqa: E731
            top = [(-2.4, TOP, z - 0.95), (2.4, TOP - 2.6, z - 0.95), (2.4, TOP - 2.6, z + 0.95), (-2.4, TOP, z + 0.95)]
            rows = [ring(*c) for c in cuts]
            k.grid(con, rows[:3], True, 20)
            k.grid(lit[hue], rows[2:] + [top], True, 20)
            k.poly(con, *top[::-1])
            k.ball(red, 0.35, (-1.2, TOP + 0.1, z), (1, 1, 1), 6, 4)
            k.box(grey, (12, 2.2, 5.5), (0, -1.2, z))
            # Fourteen cables down to the road's edge each way, the farther the higher they start.
            for i in range(14):
                h = road + 19 + (TOP - 6 - road - 19) * (i / 13) ** 0.85
                for far in (-(15 + i * 12.9), 11 + i * 7.1):
                    side = -1 if far < 0 else 1
                    k.pipe(cable, [(side * 2.3, h, z - q * 0.5), (far, road - 0.4, edge(far) + q * 0.35)], 0.13, 4, caps=False)
                    k.box(plate, (0.9, 1.0, 0.35), (far, road - 0.7, edge(far) + q * 0.35))
        # The last piers, where it lands.
        for x in (-190, 100):
            for edge in (left, right):
                k.box(con, (2.4, road - 2.6 + 6, 2.6), (x, -6, edge(x) + (1.4 if edge is left else -1.4)))
            k.box(con, (3.0, 2.0, right(x) - left(x)), (x, road - 4.4, (left(x) + right(x)) / 2))
    return k.node("kosciuszko-bridge", 6.0, 0.5, 10, ground=False)
