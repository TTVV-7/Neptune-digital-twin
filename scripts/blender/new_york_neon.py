"""The great music hall on Sixth Avenue for City Drive (new-york.py makes it): its neon marquee and signs, and the tree of lights that
stands on the marquee for the holidays (metres, y up, +x uptown, +z away from the avenue; details from photos anyone may look at).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from america import LETTERS  # noqa: E402
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import Frame, Kit, mix  # noqa: E402
from paris import disc, facing  # noqa: E402

g = GROUND
TAU = math.tau


def y(h):
    return g + h


BLOCK = {**LETTERS, "N": [[(0, 0), (0, 1)], [(0, 1), (1, 0)], [(1, 0), (1, 1)]], "W": [[(0, 1), (0.25, 0), (0.5, 0.7), (0.75, 0), (1, 1)]], "Y": [[(0, 1), (0.5, 0.5), (1, 1)], [(0.5, 0.5), (0.5, 0)]], "V": [[(0, 1), (0.5, 0), (1, 1)]]}
# "Music Hall" as somebody writes it by hand in glass tube: each stroke through its points, in letters one high; then how wide the letter is.
HAND = {
    "M": ([[(-0.28, 0.62), (-0.12, 0.86), (0.1, 0.9), (0.14, 0.55), (0.04, 0.0), (0.2, 0.62), (0.42, 0.95), (0.5, 0.6), (0.42, 0.02), (0.6, 0.62), (0.82, 0.95), (0.92, 0.7), (0.86, 0.2), (0.98, 0.0), (1.12, 0.16)]], 1.12),
    "u": ([[(0, 0.16), (0.12, 0.52), (0.1, 0.12), (0.26, 0.0), (0.44, 0.2), (0.5, 0.52), (0.46, 0.12), (0.56, 0.0), (0.7, 0.16)]], 0.7),
    "s": ([[(0, 0.16), (0.2, 0.36), (0.3, 0.58), (0.36, 0.3), (0.3, 0.02), (0.12, 0.04), (0.3, 0.02), (0.56, 0.16)]], 0.56),
    "i": ([[(0, 0.16), (0.14, 0.52), (0.12, 0.1), (0.22, 0.0), (0.38, 0.16)], [(0.2, 0.74), (0.23, 0.8)]], 0.38),
    "c": ([[(0, 0.16), (0.2, 0.44), (0.38, 0.54), (0.44, 0.44), (0.36, 0.52), (0.18, 0.4), (0.14, 0.14), (0.3, 0.0), (0.56, 0.18)]], 0.56),
    "H": ([[(-0.2, 0.6), (-0.1, 0.86), (0.12, 0.96), (0.2, 0.7), (0.12, 0.1), (-0.08, -0.06), (-0.18, 0.12), (0.1, 0.4), (0.5, 0.5), (0.74, 0.6)], [(0.78, 1.0), (0.62, 0.5), (0.62, 0.08), (0.76, 0.0), (0.9, 0.16)]], 0.9),
    "a": ([[(0.46, 0.44), (0.26, 0.54), (0.08, 0.32), (0.1, 0.06), (0.26, 0.02), (0.44, 0.3), (0.5, 0.52), (0.48, 0.12), (0.58, 0.0), (0.72, 0.16)], [(0, 0.16), (0.08, 0.26)]], 0.72),
    "l": ([[(0, 0.16), (0.24, 0.6), (0.36, 0.96), (0.24, 1.0), (0.16, 0.6), (0.16, 0.12), (0.28, 0.0), (0.42, 0.16)]], 0.42),
}


def curve(points, n=3):
    """A smooth line through points."""
    p = [points[0], *points, points[-1]]
    line = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(n):
            t = i / n
            line.append(tuple(0.5 * (2 * q + (r - o) * t + (2 * o - 5 * q + 4 * r - s) * t * t + (3 * q - o - 3 * r + s) * t ** 3) for o, q, r, s in zip(a, b, c, d)))
    return line + [points[-1]]


class Path:
    """A line on the plan with a front to its left, seen from above with x to the right and z down: `at` m along it, out m from it."""

    def __init__(self, pts):
        self.pts, self.far = pts, [0]
        for a, b in zip(pts, pts[1:]):
            self.far.append(self.far[-1] + math.dist(a, b))
        self.long = self.far[-1]
        side = [((b[1] - a[1]) / math.dist(a, b), -(b[0] - a[0]) / math.dist(a, b)) for a, b in zip(pts, pts[1:])]
        self.out = []
        for i in range(len(pts)):
            u, v = side[max(0, i - 1)], side[min(len(side) - 1, i)]
            k = 1 + u[0] * v[0] + u[1] * v[1]
            self.out.append(((u[0] + v[0]) / k, (u[1] + v[1]) / k))

    def __call__(self, s, h, d=0.0):
        i = 0
        while i < len(self.pts) - 2 and s > self.far[i + 1]:
            i += 1
        q = (s - self.far[i]) / (self.far[i + 1] - self.far[i])
        (ax, az), (bx, bz), (u, v), (m, n) = self.pts[i], self.pts[i + 1], self.out[i], self.out[i + 1]
        return (mix(ax, bx, q) + mix(u, m, q) * d, h, mix(az, bz, q) + mix(v, n, q) * d)

    def row(self, h, d):
        return [(p[0] + n[0] * d, h, p[1] + n[1] * d) for p, n in zip(self.pts, self.out)]

    def section(self, k, m, prof, angle=20):
        k.grid(m, [self.row(h, d) for d, h in prof], angle=angle)


def block(k, m, F, text, s, v, high, wide, r, d, gap=1.42, sides=4):
    """Block letters of tube on F, reading the way s runs, their middle at s."""
    step = wide * gap
    at = s - step * (len(text) - 1) / 2 - wide / 2
    for c in text:
        for line in BLOCK.get(c, ()):
            k.pipe(m, [F(at + x * wide, v + q * high, d) for x, q in line], r, sides)
        at += step


def script(k, m, F, text, s, v, high, r, d, sides=4, slant=0.18, wide=1.0):
    long = sum(HAND[c][1] if c in HAND else 0.35 for c in text) * high * wide
    at = s - long / 2
    for c in text:
        lines, w = HAND.get(c, ((), 0.35))
        for line in lines:
            k.pipe(m, [F(at + (x + q * slant) * high * wide, v + q * high, d) for x, q in curve(line)], r, sides, caps=False)
        at += w * high * wide


def music_hall():
    # The great music hall on Sixth Avenue: its long marquee round the corner of 50th Street, striped top and bottom in blue neon
    # with its name in yellow by hand, tall upright signs over it in red, bronze doors under a ceiling of lamps, and the three
    # great enamel roundels up on 50th Street's wall. x: uptown, z: away from Sixth Avenue. (The building itself is the map's.)
    k = Kit()
    steel, dark, black = mat("mh_steel", 0xC4C7CA, 0.5, 0.15), mat("mh_dark", 0x3A3A3E, 0.5, 0.4), mat("mh_black", 0x17171A, 0.5)
    blue, red, yellow = mat("mh_blue", 0x3B4CFF, 0.4, 0, 0x3448FF, 1.5), mat("mh_red", 0xFF4A38, 0.4, 0, 0xFF3020, 1.5), mat("mh_yellow", 0xFFD83A, 0.4, 0, 0xFFC61E, 1.4)
    white, warm = mat("mh_white", 0xFFF6E4, 0.4, 0, 0xFFF0D2, 1.2), mat("mh_lamp", 0xFFE2A6, 0.5, 0, 0xFFC873, 1.1)
    bronze, pane, gold = mat("mh_bronze", 0x8A6A3A, 0.4, 0.7), mat("mh_pane", 0x2B2622, 0.1, 0.5, 0xFFC27A, 0.1), mat("mh_gold", 0xC99A45, 0.35, 0.8)
    AVE, SIDE, FAR, END, OUT, R = -18.8, -30.4, 30.3, 26.0, 4.0, 5.0
    # Its edge: from uptown along the avenue, round the corner, and off along 50th Street.
    cx, cz = SIDE - OUT + R, AVE - OUT + R
    turn = [(cx - math.sin(a) * R, cz - math.cos(a) * R) for a in (math.pi / 2 * i / 10 for i in range(11))]
    edge = Path([(FAR, AVE + 0.2), (FAR, AVE - OUT), *turn, (SIDE - OUT, END), (SIDE + 0.2, END)][::-1])
    LOW, MID, TOP = 4.9, 6.35, 9.0
    edge.section(k, black, [(-0.12, y(LOW + 0.5)), (-0.12, y(MID))])
    edge.section(k, steel, [(-0.12, y(MID + 0.42)), (-0.12, y(TOP - 0.55))])
    for v, n in ((LOW, 3), (MID, 3), (TOP - 0.55, 4)):
        # Steel ribs with a blue tube along each.
        h = 0.17
        prof = [(-0.12, y(v - 0.02))]
        for i in range(n):
            q = v + i * h
            prof += [(0.1, y(q)), (0.1, y(q + h * 0.35)), (0.0, y(q + h * 0.45)), (0.0, y(q + h * 0.95))]
        edge.section(k, dark, prof + [(-0.12, y(v + n * h + 0.02))])
        for i in range(n):
            q = v + i * h + h * 0.7
            edge.section(k, blue, [(0.0, y(q - 0.045)), (0.09, y(q - 0.03)), (0.09, y(q + 0.03)), (0.0, y(q + 0.045))])
    # Its roof, its ceiling and the lamps in that.
    ring = [(p[0] - n[0] * 0.12, p[1] - n[1] * 0.12) for p, n in zip(edge.pts, edge.out)]
    wall = [(SIDE, END), (SIDE, AVE), (FAR, AVE)]
    for lo, hi in (((SIDE - OUT + 0.12, END), (SIDE, AVE - OUT + R)),):
        for m, h in ((dark, y(TOP + 0.08)), (bronze, y(LOW))):
            k.poly(m, (lo[0], h, lo[1]), (hi[0], h, lo[1]), (hi[0], h, hi[1]), (lo[0], h, hi[1]))
    for m, h in ((dark, y(TOP + 0.08)), (bronze, y(LOW))):
        k.poly(m, (FAR, h, AVE), (FAR, h, AVE - OUT + 0.12), (cx, h, AVE - OUT + 0.12), (cx, h, AVE))
        k.poly(m, (cx, h, AVE), *[(x, h, z) for x, z in [(cx - math.sin(a) * (R - 0.12), cz - math.cos(a) * (R - 0.12)) for a in (math.pi / 2 * i / 10 for i in range(11))]], (SIDE, h, cz), (SIDE, h, AVE))
    for i in range(17):
        x = mix(FAR - 2, cx, i / 16)
        for q in (1.1, 2.9):
            k.poly(warm, *[(x + a * 0.55, y(LOW - 0.02), AVE - q + b * 0.3) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for i in range(13):
        z = mix(cz, END - 2, i / 12)
        for q in (1.1, 2.9):
            k.poly(warm, *[(SIDE - q + a * 0.3, y(LOW - 0.02), z + b * 0.55) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    # The writing, which reads against the way the path runs: down the avenue, the corner, then along 50th Street.
    read = lambda s, h, d: edge(edge.long - s, h, d)  # noqa: E731
    a0 = 4.2
    a1 = a0 + (FAR - cx)
    a2 = a1 + math.pi / 2 * R
    a3 = edge.long - 4.2
    v = MID + 0.62
    script(k, yellow, read, "Music Hall", (a1 + a2) / 2, y(v + 0.1), 1.35, 0.055, 0.02, wide=1.05)
    for s0, s1, name, hand in ((a0, a1 - 1.5, (0.22, 0.78), (0.5,)), (a2 + 1.5, a3, (0.4,), (0.84,))):
        for q in name:
            block(k, red, read, "NEW YORK CITY", mix(s0, s1, q), y(v), 1.3, 0.72, 0.06, 0.02, 1.45)
        for q in hand:
            script(k, yellow, read, "Music Hall", mix(s0, s1, q), y(v + 0.1), 1.3, 0.05, 0.02, wide=0.8)
    for s, text in ((mix(a0, a1, 0.26), "NOW SHOWING   THE HOLIDAY SHOW"), (mix(a0, a1, 0.74), "WELCOME TO NEW YORK"), ((a1 + a2) / 2, "TONIGHT"), (mix(a2, a3, 0.5), "NOW SHOWING   THE HOLIDAY SHOW")):
        block(k, white, read, text, s, y(LOW + 0.68), 0.52, 0.3, 0.035, 0.0, 1.5, 3)
    # The doors under it, in bronze, with lit panes; and glass cases for posters between them.
    A, B = facing((SIDE + FAR) / 2, AVE - 0.3, 0, -1), facing(SIDE - 0.3, (AVE + END) / 2, -1, 0)
    for F, half in ((A, (FAR - SIDE) / 2), (B, (END - AVE) / 2)):
        n = round(half * 2 / 2.6)
        k.poly(pane, F(-half, y(-0.8)), F(half, y(-0.8)), F(half, y(LOW)), F(-half, y(LOW)))
        for i in range(n + 1):
            s = mix(-half, half, i / n)
            k.box(bronze, (0.42 if i % 4 else 1.1, LOW + 0.8, 0.3), (s, y(-0.8), 0.1), F)
        for h, t in ((-0.8, 0.95), (2.45, 0.22), (4.3, 0.6)):
            k.box(bronze, (half * 2, t, 0.24), (0, y(h), 0.08), F)
        for i in range(n):
            s = mix(-half, half, (i + 0.5) / n)
            k.box(bronze, (0.1, 2.5, 0.16), (s, y(0), 0.05), F)
            k.box(gold, (0.05, 0.9, 0.1), (s - 0.16, y(0.8), 0.16), F)
            k.box(gold, (0.05, 0.9, 0.1), (s + 0.16, y(0.8), 0.16), F)
    # The upright signs: fluted steel fins with the name down both sides in red, blue tubes up their edges, a stepped round cap.
    for x in (SIDE + 1.2, FAR - 1.2):
        LO, HI = TOP + 0.1, 28.4
        z0, z1 = AVE - 3.9, AVE - 0.2
        half = 0.62
        plan = lambda e, c: [(x - half * e, z1), (x - half * e, z0 + c), (x - half * e * 0.5, z0 + c * 0.3), (x, z0), (x + half * e * 0.5, z0 + c * 0.3), (x + half * e, z0 + c), (x + half * e, z1)]  # noqa: E731,B023
        k.grid(steel, [[(a, h, b) for a, b in plan(1, 0.55)] for h in (y(LO), y(HI))], angle=20)
        k.poly(dark, *[(a, y(HI), b) for a, b in plan(1, 0.55)])
        for i, (w, h) in enumerate(((1.45, 0.42), (1.25, 0.34), (1.0, 0.28))):
            v0 = HI + (0, 0.42, 0.76)[i]
            ring2 = [(x + (a - x) * w, b - (w - 1) * 0.6 if b < z1 else b) for a, b in plan(1, 0.55)]
            k.grid(dark, [[(a, h2, b) for a, b in ring2] for h2 in (y(v0), y(v0 + h))], angle=20)
            for h2 in (y(v0), y(v0 + h)):
                k.poly(dark, *[(a, h2, b) for a, b in ring2])
        for e in (-1, 1):
            F = facing(x + e * half, (z0 + z1) / 2 + 0.1, e, 0)
            # (s here runs away from the avenue on one side and toward it on the other.)
            for i, c in enumerate("MUSIC HALL"):
                # (A letter's left is its reader's left.)
                G = lambda s, v, d, F=F: F(-s, v, d)  # noqa: E731
                if c != " ":
                    block(k, red, G, c, 0, y(HI - 2.0 - i * 1.78), 1.32, 1.05, 0.085, 0.07, sides=5)
            for q in (-1.42, -1.2, 1.2, 1.42):
                k.pipe(blue, [F(q, y(LO + 0.2), 0.05), F(q, y(HI - 0.1), 0.05)], 0.05, 4)
        for q in (-0.3, 0, 0.3):
            k.pipe(blue, [(x + q, y(LO + 0.1), z0 + abs(q) * 0.7 - 0.05), (x + q, y(HI - 0.1), z0 + abs(q) * 0.7 - 0.05)], 0.045, 4)
    # The roundels: metal and enamel, twice as high as a door, a figure in each.
    skin, cloth, robe, night = mat("mh_copper", 0xC07A4A, 0.4, 0.6), mat("mh_enamel", 0x2E6E8E, 0.45, 0.2), mat("mh_robe", 0xB8453A, 0.5, 0.1), mat("mh_night", 0x4C5560, 0.45, 0.5)
    for j, z in enumerate((34, 50, 66)):
        F = facing(SIDE - 0.05, z, -1, 0)
        C, r = 17.5, 2.75
        k.grid(night, [disc(F, q, 0.12, 0, y(C), 30) for q in (0.01, r)], True, 30)
        k.grid(gold, [disc(F, q, d, 0, y(C), 30) for q, d in ((r + 0.12, 0), (r + 0.12, 0.3), (r - 0.12, 0.3), (r - 0.12, 0.12))], True, 30)
        for i in range(16):
            a = TAU * i / 16 + j * 0.2
            P = lambda u, w, a=a, F=F: F(math.cos(a) * u - math.sin(a) * w, y(C) + math.sin(a) * u + math.cos(a) * w, 0.16)  # noqa: E731,B023
            k.poly(gold, P(1.7, -0.03), P(2.5, -0.1), P(2.5, 0.1), P(1.7, 0.03))

        def limb(m, line, r0, r1, d=0.24):
            line = curve(line, 3)
            k.pipe(m, [F(s, y(C) + v, d) for s, v in line], [mix(r0, r1, i / (len(line) - 1)) for i in range(len(line))], 6)  # noqa: B023
        lean = (-0.5, 0.0, 0.5)[j]
        limb(cloth if j != 1 else robe, [(lean * 0.6, 0.75), (0, 0.1), (-lean * 0.4, -0.7), (-lean, -1.7)], 0.3, 0.62)
        limb(skin, [(lean * 0.6, 0.6), (lean * 0.9, 1.15)], 0.3, 0.16)
        limb(skin, [(lean * 0.6, 0.72), (lean + 0.8, 0.9), (lean + 1.25, 1.65 - j * 0.5)], 0.14, 0.09)
        limb(skin, [(lean * 0.6, 0.72), (lean - 0.85, 0.5 + j * 0.3), (lean - 1.3, 1.2 - j * 0.7)], 0.14, 0.09)
        k.grid(skin, [disc(F, q, d, lean * 1.0, y(C + 1.45), 10) for q, d in ((0.32, 0.16), (0.28, 0.4), (0.1, 0.5))], True, 60)
        limb(robe if j != 1 else cloth, [(-lean - 0.1, 0.1), (-0.9 + lean * 0.3, -0.5), (-1.5, -0.3), (-1.9, -0.9)], 0.24, 0.08, 0.2)
    return k.node("music-hall", 5.0, 0.4, 10)


def music_hall_tree():
    # The tree of red lights that stands on the marquee for the season, a cone with a star on it.
    k = Kit()
    wire, star = mat("mt_wire", 0x5A2024, 0.8, 0, 0xFF2A2A, 0.35), mat("mt_star", 0xFFE9D0, 0.4, 0, 0xFFD9B0, 1.6)
    lamps = [mat("mt_red", 0xFF4438, 0.4, 0, 0xFF3024, 1.7), mat("mt_pink", 0xFF9A8E, 0.4, 0, 0xFF8878, 1.7), mat("mt_white", 0xFFEDE0, 0.4, 0, 0xFFE6D2, 1.7)]
    # (On the marquee's roof, before the middle of the front; the ground's middle is the hall's own.)
    H, R, X, Z, foot = 14.5, 1.95, -4.0, -20.8, y(9.1)
    k.turned(wire, [(R * 0.98, foot), (R, foot + 0.3), (0.1, foot + H)], 20, (X, 0, Z), angle=60)
    gold = math.pi * (3 - math.sqrt(5))
    n = 620
    for i in range(n):
        q = 1 - math.sqrt(1 - (i + 0.5) / n)
        a, h, r = i * gold, foot + 0.2 + q * (H - 0.4), mix(R, 0.1, q) + 0.03
        c, s = math.cos(a), math.sin(a)
        w = 0.085
        k.poly(lamps[(i * 7) % 5 % 3], (X + c * r - s * w, h - w, Z + s * r + c * w), (X + c * r + s * w, h - w, Z + s * r - c * w), (X + c * (r + 0.02), h + w * 1.5, Z + s * (r + 0.02)))
    for turn in (0, math.pi / 2):
        F = Frame((X, 0, Z), (math.cos(turn), math.sin(turn)), (-math.sin(turn), math.cos(turn)))
        pts = [(math.sin(TAU * i / 10) * (1.05 if i % 2 == 0 else 0.42), foot + H + 0.8 + math.cos(TAU * i / 10) * (1.05 if i % 2 == 0 else 0.42)) for i in range(10)]
        for e in (-1, 1):
            for i in range(10):
                k.poly(star, F(*pts[i], 0), F(*pts[(i + 1) % 10], 0), F(0, foot + H + 0.8, e * 0.22))
    return k.node("music-hall-tree", 1.0, 0.0, 6)
