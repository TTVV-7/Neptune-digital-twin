"""The Woolworth and Municipal Buildings by City Hall Park, and the Maine Monument at Central Park's corner, for City Drive (new-york.py
makes them): the first two stand on light shapes of their shafts (scripts/new-york/shapes). Metres, y up; from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import sculpt  # noqa: E402
from bronzes import GROUND, gilt, jet, pool, spray, water  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_corners import Walls, course, windows  # noqa: E402
from new_york_midtown import aside, entablature, flat, y  # noqa: E402
from new_york_towers import bays  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND
# An arm lifted straight up with a crown or a branch, the other low with a shield; a seated one, and one lying back on an elbow.
sculpt.POSES.update({
    "aloft": {"robe": 1, "arm_r": ((0, 0.805, 0.11), (0.03, 0.92, 0.17), (0.05, 1.03, 0.17)), "arm_l": ((0, 0.80, -0.11), (-0.03, 0.645, -0.17), (0.05, 0.54, -0.18))},
    "sit": {"wrap": 0, "strong": 1.12, "hips": (0, 0.50, 0.0), "chest": (0.05, 0.70, 0.0), "neck": (0.09, 0.80, 0.0), "head": (0.13, 0.885, 0.0),
            "arm_l": ((0.05, 0.775, -0.12), (0.12, 0.62, -0.17), (0.22, 0.56, -0.10)), "arm_r": ((0.05, 0.775, 0.12), (0.10, 0.62, 0.17), (0.21, 0.55, 0.10)),
            "leg_l": ((0.02, 0.48, -0.06), (0.24, 0.47, -0.09), (0.20, 0.24, -0.09)), "leg_r": ((0.02, 0.48, 0.06), (0.24, 0.49, 0.09), (0.25, 0.25, 0.10))},
})


def lancet(mid, half, foot, spring, n=5, rise=1.0):
    """A pointed window's outline, from its left foot up over its point and down."""
    left = []
    for i in range(n + 1):
        a = math.pi - math.pi / 3 * i / n
        left.append((mid + half + 2 * half * math.cos(a), spring + 2 * half * math.sin(a) * rise))
    return [(mid - half, foot)] + left + [(2 * mid - s, v) for s, v in left[-2::-1]] + [(mid + half, foot)]


def light(k, F, mid, half, foot, spring, d, pane, trim=None, wide=0.18, proud=0.12, n=5, split=0, rise=1.0):
    """A pointed window laid on a wall: the dark pane, a moulding round it, its bars."""
    ring = lancet(mid, half, foot, spring, n, rise)
    k.poly(pane, *[F(s, y(v), d) for s, v in ring])
    if trim:
        out = lancet(mid, half + wide, foot, spring, n, rise)
        k.grid(trim, [[F(s, y(v), d - 0.02) for s, v in ring], [F(s, y(v), d + proud) for s, v in ring], [F(s, y(v), d + proud) for s, v in out], [F(s, y(v), d - 0.05) for s, v in out]], angle=30)
    for i in range(1, split):
        s = mid - half + 2 * half * i / split
        k.box(trim or pane, (0.1, spring - foot + half * 0.9, 0.12), (s, y(foot), d + 0.05), F)


def medal(k, m, F, s, v, d, profile, n=14, tall=1.0):
    """A round thing hung on a wall: its section [ ( how far from its middle, how far out ) ]."""
    k.grid(m, [[F(s + math.cos(TAU * i / n) * r, v + math.sin(TAU * i / n) * r * tall, d + q) for i in range(n)] for r, q in profile], True, 30)


def fringe(k, m, F, s0, s1, v, n, out=0.9, drop=2.2, up=1.3, spike=1.6):
    """A gothic canopy along a wall: little gabled hoods side by side, standing out over what's below, a pinnacle between each pair."""
    w = (s1 - s0) / n
    for i in range(n):
        a, b = s0 + i * w, s0 + (i + 1) * w
        c = (a + b) / 2
        # The hood's face, its lower edge cut in a pointed arch, its top a gable; and its slope back down to the wall.
        face = [(a, v - 0.75), (a + w * 0.16, v - 0.72), (a + w * 0.27, v - 0.3), (c, v + 0.05), (b - w * 0.27, v - 0.3), (b - w * 0.16, v - 0.72), (b, v - 0.75)]
        top = [(a, v + 0.15), (a + w * 0.16, v + 0.25), (a + w * 0.3, v + up * 0.55), (c, v + up), (b - w * 0.3, v + up * 0.55), (b - w * 0.16, v + 0.25), (b, v + 0.15)]
        k.grid(m, [[F(s, y(q), out) for s, q in line] for line in (face, top)], angle=20)
        k.grid(m, [[F(s, y(q), out) for s, q in face], [F(s, y(v - drop), 0.0) for s, _ in face]], angle=20)
        k.poly(m, F(a, y(v + 0.15), out), F(b, y(v + 0.15), out), F(b, y(v + 0.15), -0.2), F(a, y(v + 0.15), -0.2))
    for i in range(n + 1):
        s = s0 + i * w
        k.box(m, (0.3, 1.1 + spike * 0.4, 0.3), (s, y(v - 1.25), out + 0.02), F)
        k.box(m, (0.34, spike, 0.34), (s, y(v - 0.15 + spike * 0.4), out + 0.02), F, 0.08)


def eight(c, half, cut):
    """A square's ring, its corners cut off, round a middle."""
    q = half - cut
    return [(c[0] + a, c[1] + b) for a, b in ((-q, -half), (q, -half), (half, -q), (half, q), (q, half), (-q, half), (-half, q), (-half, -q))]


def woolworth():
    # The Woolworth Building (1913): over the shaft two crowns of gothic canopies, four turrets, and the steep copper roof with its
    # little gables, a gallery, a lantern and a spire. And its foot on Broadway: wide shop windows under flat pointed arches, a frieze
    # of tracery, a row of windows under canopies, and the deep porch. No name on it.
    k = Kit()
    stone, trim, tan = mat("ww_stone", 0xE6DDCB, 0.85), mat("ww_trim", 0xF0E9DA, 0.8), mat("ww_tan", 0xB79E7C, 0.85)
    pane, steel = mat("ww_pane", 0x333C43, 0.16, 0.5), mat("ww_steel", 0x6F7468, 0.5, 0.3)
    copper, seam, blue = mat("ww_copper", 0x86AE9B, 0.6, 0.1), mat("ww_seam", 0x719886, 0.6, 0.1), mat("ww_blue", 0x7F97A9, 0.8)
    C = (6.1, 0.5)

    # The lower crown, where the shaft stops, and the ledge behind it.
    low = Walls(eight(C, 14.9, 2.0))
    for i in range(0, 8, 2):
        a, b = low.side(i)
        fringe(k, trim, low.part(0), a - 1.0, b + 1.0, 181.0, 11, 1.0, 3.2, 1.5, 2.2)
        a, b = low.side(i + 1)
        k.grid(trim, [[low(s, y(v), d) for s in (a, b)] for v, d in ((177.8, 0), (180.3, 1.0), (181.2, 1.0))], angle=20)
    k.poly(stone, *[low(s, y(181.1), 0.0) for s in low.at[:-1]])

    # The four storeys over it: piers up the middle, three floors under plates of tan tracery and a tall pointed one.
    up = Walls(eight(C, 11.7, 2.0))
    for i in range(0, 8, 2):
        a, b = up.side(i)
        bays(k, up, a, b, 181.1, 193.0, stone, pane, tan, trim, wide=2.15, deep=0.5)
        flat(k, stone, up.part(0), a, b - 1e-6, 193.0, 199.5, -0.05)
        n = round((b - a) / 2.15)
        for j in range(n):
            m = mix(a, b, (j + 0.5) / n)
            light(k, up, m, 0.62, 193.6, 196.2, 0.0, pane, trim, 0.16, 0.14, 4, 2)
        for j in range(n + 1):
            s = mix(a + 0.12, b - 0.12, j / n)
            k.box(trim, (0.34, 18.6, 0.5), (s, y(181.1), 0.18), up)
        fringe(k, trim, up, a, b - 1e-6, 199.0, n, 0.8, 1.9, 1.3, 1.9)
        # The middle's gable, with its rose, up against the roof.
        m = (a + b) / 2
        F = lambda s, v, d=0.0, m=m: up(m + s, v, d)  # noqa: E731
        k.poly(trim, *[F(s, y(v), 0.55) for s, v in ((-2.3, 198.5), (2.3, 198.5), (2.3, 200.6), (0, 205.8), (-2.3, 200.6))])
        k.grid(trim, [[F(s, y(v), d) for s, v in ((-2.3, 198.5), (-2.3, 200.6), (0, 205.8), (2.3, 200.6), (2.3, 198.5))] for d in (0.55, -1.8)], angle=20)
        light(k, F, 0, 0.8, 199.4, 201.4, 0.58, pane, stone, 0.2, 0.16, 5, 2)
        k.box(trim, (0.3, 2.0, 0.3), (0, y(205.4), 0.4), F, 0.1)
        a, b = up.side(i + 1)
        k.poly(stone, up(a, y(181.1)), up(b - 1e-6, y(181.1)), up(b - 1e-6, y(199.5)), up(a, y(199.5)))

    # A turret at each corner, eight-sided, its sides panelled in blue, open at the top under a pointed cap.
    for e in (-1, 1):
        for f in (-1, 1):
            p = (C[0] + e * 11.9, 0, C[1] + f * 11.9)
            r = 2.05
            k.turned(stone, [(2.5, y(180.0)), (2.5, y(182.2)), (r, y(182.8)), (r, y(207.0))], 8, p, turn=TAU / 16, angle=20)
            for v in (182.5, 188.4, 194.4, 200.6):
                k.turned(trim, [(r, y(v)), (r + 0.34, y(v + 0.25)), (r + 0.34, y(v + 0.55)), (r, y(v + 0.8))], 8, p, turn=TAU / 16, angle=20)
            for i in range(8):
                a = TAU * i / 8
                F = around(a, r * math.cos(TAU / 16), 0, p[0], p[2])
                for v in (183.6, 189.6, 195.6):
                    k.poly(blue, *[F(s, y(q), 0.02) for s, q in ((-0.42, v), (0.42, v), (0.42, v + 3.4), (0, v + 4.3), (-0.42, v + 3.4))])
                light(k, F, 0, 0.5, 201.9, 204.8, 0.03, pane, trim, 0.14, 0.12, 4)
                c, s = math.cos(a + TAU / 16), math.sin(a + TAU / 16)
                k.box(trim, (0.3, 26.0, 0.3), (p[0] + c * r, y(181.6), p[2] + s * r))
                k.box(trim, (0.34, 1.9, 0.34), (p[0] + c * (r + 0.1), y(207.2), p[2] + s * (r + 0.1)), taper=0.08)
                k.poly(trim, *[F(q, y(v), 0.18) for q, v in ((-0.8, 206.4), (0.8, 206.4), (0, 208.6))])
            k.turned(stone, [(r + 0.3, y(206.4)), (r + 0.3, y(207.0)), (r - 0.1, y(207.2)), (1.15, y(210.2)), (0.12, y(214.4))], 8, p, turn=TAU / 16, angle=20)
            k.turned(trim, [(0.12, y(214.2)), (0.38, y(214.7)), (0.1, y(215.2)), (0.02, y(216.2))], 8, p)

    # The copper roof, its seams, and three rows of little gables on it.
    rows = [(198.5, 10.6, 3.6), (201.0, 9.9, 3.5), (212.0, 6.9, 2.5), (221.2, 5.0, 1.8)]
    rings = [eight(C, h, q) for _, h, q in rows]
    k.grid(copper, [[(x, y(v), z) for x, z in ring] for (v, _, _), ring in zip(rows, rings)], True, 20)

    def slope(v):
        i = 1 if v < 212 else 2
        t = (v - rows[i][0]) / (rows[i + 1][0] - rows[i][0])
        return mix(rows[i][1], rows[i + 1][1], t), mix(rows[i][2], rows[i + 1][2], t)
    for F0, ax in ((Frame((C[0], 0, C[1]), (0, 1), (1, 0)), 0), (Frame((C[0], 0, C[1]), (-1, 0), (0, 1)), 1), (Frame((C[0], 0, C[1]), (0, -1), (-1, 0)), 2), (Frame((C[0], 0, C[1]), (1, 0), (0, -1)), 3)):
        for j in range(9):
            q = j / 8 * 2 - 1
            line = []
            for v in (200.0, 212.0, 221.0):
                h, c = slope(v)
                line.append(F0(q * (h - c), y(v), h + 0.03))
            k.pipe(seam, line, 0.09 if abs(q) < 0.99 else 0.2, 4)
        for v, spots, size in ((206.6, (-3.9, 3.9), 1.0), (210.4, (-2.0, 2.0), 0.9), (214.0, (-2.6, 0, 2.6), 0.8), (217.6, (-1.3, 1.3), 0.7)):
            h, _ = slope(v)
            for s in spots:
                w, t = 0.75 * size, 1.5 * size
                k.poly(pane, *[F0(s + a, y(q), h + 0.42) for a, q in ((-w * 0.7, v), (w * 0.7, v), (w * 0.7, v + t * 0.75), (0, v + t * 1.2), (-w * 0.7, v + t * 0.75))])
                gable = [(-w, v - 0.2), (-w, v + t * 0.8), (0, v + t * 1.6), (w, v + t * 0.8), (w, v - 0.2)]
                back, _ = slope(min(221, v + t * 1.6))
                k.grid(copper, [[F0(s + a, y(q), d) for a, q in gable] for d in (h + 0.5, back - 0.2)], angle=20)
                k.grid(seam, [[F0(s + a * f, y(mix(v, q, f)), h + 0.5) for a, q in gable] for f in (0.72, 1.0)], angle=20)
                k.box(seam, (0.12, 0.9 * size, 0.12), (s, y(v + t * 1.5), h + 0.4), F0, 0.2)

    # The gallery round its top, its pinnacles, the lantern with its tall pointed openings, and the spire.
    top = Walls(eight(C, 5.0, 1.8))
    course(k, copper, top, top.at[:-1], [(0, y(219.6)), (0.35, y(220.2)), (0.9, y(221.0)), (0.9, y(221.6)), (-1.5, y(221.7))])
    for i in range(24):
        s = top.long * i / 24
        k.pipe(copper, [top(s, y(221.6), 0.75), top(s, y(223.0), 0.75)], 0.09, 4)
    course(k, copper, top, top.at[:-1], [(0.62, y(222.9)), (0.88, y(222.9)), (0.88, y(223.2)), (0.62, y(223.2))])
    for i in range(8):
        a = TAU * i / 8 + TAU / 16
        c, s = math.cos(a), math.sin(a)
        p = (C[0] + c * 5.35, 0, C[1] + s * 5.35)
        k.box(copper, (0.55, 3.4, 0.55), (p[0], y(221.0), p[2]))
        k.box(copper, (0.6, 2.6, 0.6), (p[0], y(224.4), p[2]), taper=0.06)
        # (A flying brace in to the lantern.)
        k.pipe(copper, [(p[0], y(223.6), p[2]), (C[0] + c * 4.2, y(225.4), C[1] + s * 4.2), (C[0] + c * 2.8, y(228.4), C[1] + s * 2.8)], 0.16, 4)
        k.box(copper, (0.42, 11.6, 0.42), (C[0] + c * 2.75, y(221.6), C[1] + s * 2.75))
        k.box(copper, (0.46, 2.2, 0.46), (C[0] + c * 2.8, y(233.2), C[1] + s * 2.8), taper=0.06)
        F = around(TAU * i / 8, 2.5 * math.cos(TAU / 16), 0, C[0], C[1])
        light(k, F, 0, 0.62, 223.0, 228.4, 0.05, pane, copper, 0.2, 0.2, 4, 2)
        k.poly(copper, *[F(q, y(v), 0.3) for q, v in ((-1.0, 230.4), (1.0, 230.4), (0, 234.0))])
        # Crockets up the spire's ribs.
        for j in range(5):
            t = j / 5
            r = mix(2.35, 0.3, t)
            k.box(copper, (0.24, 0.34, 0.24), (C[0] + c * (r + 0.12), y(233.4 + 6.4 * t), C[1] + s * (r + 0.12)), taper=0.5)
    k.turned(copper, [(2.5, y(221.6)), (2.5, y(231.6)), (2.95, y(232.2)), (2.95, y(232.7)), (2.4, y(233.0)), (1.25, y(236.4)), (0.42, y(239.6)), (0.5, y(239.9)), (0.12, y(240.4)), (0.03, y(242.0))], 8, (C[0], 0, C[1]), turn=TAU / 16, angle=20)

    # ---- Broadway: the porch in the middle, four bays to each side of it.
    F = Frame((C[0], 0, 14.6), (-1, 0), (0, 1))
    lit, bronze, gold = mat("ww_lamp", 0xF2DDAE, 0.5, 0, 0xFFD488, 0.4), mat("ww_bronze", 0x5A4630, 0.45, 0.5), mat("ww_gold", 0xC49A4A, 0.4, 0.5)
    reach = 22.1
    wall = 0.45
    edges = [4.6 + (reach - 4.6) * i / 4 for i in range(5)]
    for e in (-1, 1):
        for i in range(4):
            a, b = sorted((e * edges[i], e * edges[i + 1]))
            m, h = (a + b) / 2, (b - a) / 2 - 0.55
            # A flat pointed arch: the shop under it, bronze between, the first floor's windows over that.
            arch = [(m - h, 0.0), (m - h, 8.6)] + [(m - h * math.cos(math.pi * j / 10), 8.6 + 1.15 * math.sin(math.pi * j / 10) ** 0.8) for j in range(1, 10)] + [(m + h, 8.6), (m + h, 0.0)]
            k.grid(stone, [[F(s, y(v), wall) for s, v in arch], [F(max(a, min(b, a if j < 2 else b if j > len(arch) - 3 else mix(a, b, (j - 1) / (len(arch) - 3)))), y(v if v == 0 else 10.6), wall) for j, (s, v) in enumerate(arch)]], angle=20)
            k.grid(trim, [[F(s, y(v), d) for s, v in arch] for d in (wall, 0.05)], angle=30)
            flat(k, lit, F, m - h, m + h, 0.7, 3.4, 0.08)
            flat(k, bronze, F, m - h, m + h, 0, 0.7, 0.12)
            flat(k, bronze, F, m - h, m + h, 3.4, 5.4, 0.14)
            k.poly(pane, *[F(s, y(max(v, 5.4)), 0.07) for s, v in arch])
            for j in range(4):
                s = m - h + 2 * h * j / 3
                k.box(bronze, (0.16, 9.2 if 0 < j < 3 else 8.6, 0.22), (s, y(0), 0.16), F)
            for j in range(9):
                s = m - h + 2 * h * (j + 0.5) / 9
                k.box(gold, (0.22, 1.1, 0.1), (s, y(3.85), 0.2), F, 0.5)
            k.box(bronze, (2 * h, 0.14, 0.2), (m, y(7.4), 0.14), F)
            # A row of canopies over the arch, and over them the frieze and the floor with windows under hoods of their own.
            fringe(k, trim, aside(F, 0, wall), a, b, 11.9, 6, 0.32, 1.2, 0.8, 0.9)
            for j in range(3):
                s = mix(a, b, (j + 0.5) / 3)
                light(k, F, s, 0.62, 14.2, 16.4, wall + 0.02, pane, trim, 0.2, 0.22, 4)
                k.box(steel, (1.24, 0.12, 0.1), (s, y(15.6), wall + 0.06), F)
            fringe(k, trim, aside(F, 0, wall), a, b, 18.3, 6, 0.42, 1.3, 1.1, 1.1)
        for i in range(5):
            s = e * edges[i]
            # The piers: a bundle of three shafts up them, a head carved at the arches' feet.
            for q, w, d in ((0, 0.62, 0.5), (-0.42, 0.26, 0.3), (0.42, 0.26, 0.3)):
                k.box(trim, (w, 20.6, d), (s + q, y(0), wall + d / 2 - 0.05), F)
            k.box(stone, (1.5, 1.1, 0.9), (s, y(-0.5), wall + 0.2), F)
            k.ball(trim, 0.34, F(s, y(8.6), wall + 0.55), (0.8, 1.1, 0.8), 7, 5)
    for a, b in ((-reach, -4.6), (4.6, reach)):
        flat(k, stone, F, a, b, 10.6, 20.2, wall)
        k.cornice(trim, F, a, b, [(wall, y(12.7)), (wall + 0.28, y(12.85)), (wall + 0.28, y(13.2)), (wall, y(13.4))])
        k.cornice(trim, F, a, b, [(wall, y(20.0)), (wall + 0.4, y(20.3)), (wall + 0.4, y(20.7)), (0, y(20.8))])
    # The porch: a pointed arch two floors high between piers with niches, a crocketed gable over it, gold light within.
    H = aside(F, 0, 0.0)
    arch = lancet(0, 2.7, 0.0, 6.4, 8, 0.72)
    wide = lancet(0, 3.5, 0.0, 6.4, 8, 0.72)
    k.poly(lit, *[H(s, y(v), 0.1) for s, v in arch])
    k.grid(stone, [[H(s, y(v), d) for s, v in line] for line, d in ((arch, 0.1), (arch, 0.7), (lancet(0, 3.0, 0.0, 6.4, 8, 0.72), 0.75), (lancet(0, 3.0, 0.0, 6.4, 8, 0.72), 1.25), (wide, 1.35))], angle=20)
    span = [(-4.6, 0.0), (-4.6, 6.4)] + [(mix(-4.6, 4.6, j / 16), 13.6) for j in range(1, 16)] + [(4.6, 6.4), (4.6, 0.0)]
    k.grid(stone, [[H(s, y(v), 1.35) for s, v in line] for line in (wide, span)] if len(wide) == len(span) else [[H(s, y(v), 1.35) for s, v in wide], [H(max(-4.6, min(4.6, s * 1.32)), y(0.0 if v == 0 else 6.4 if j in (1, len(wide) - 2) else 13.6), 1.35) for j, (s, v) in enumerate(wide)]], angle=20)
    k.grid(stone, [[H(s, y(v), d) for s, v in ((-4.6, 0), (-4.6, 13.6), (4.6, 13.6), (4.6, 0))] for d in (1.35, 0.0)], angle=20)
    for e in (-1, 1):
        k.grid(trim, [[H(e * s, y(v), d) for s, v in ((3.9, 9.4), (0, 15.4))] for d in (1.35, 1.75)], angle=20)
        k.poly(trim, *[H(e * s, y(v), 1.75) for s, v in ((3.9, 9.4), (0, 15.4), (0, 14.4), (3.4, 9.2))])
        for j in range(5):
            t = (j + 0.5) / 5
            k.box(trim, (0.34, 0.4, 0.34), (e * mix(3.9, 0, t), y(mix(9.4, 15.4, t) + 0.05), 1.55), H, 0.5)
        k.box(trim, (1.0, 13.2, 1.0), (e * 4.4, y(0), 1.35), H)
        k.box(trim, (0.9, 3.4, 0.9), (e * 4.4, y(13.2), 1.35), H, 0.06)
        for v in (3.0, 6.6, 9.8):
            k.box(stone, (1.2, 0.3, 1.2), (e * 4.4, y(v), 1.35), H)
            light(k, H, e * 4.4, 0.26, v + 0.6, v + 1.7, 1.87, tan, trim, 0.12, 0.1, 3)
        for s in (0.9, 2.65):
            k.box(bronze, (0.16, 6.4 if s > 2 else 7.6, 0.2), (e * s, y(0), 0.3), H)
    k.box(trim, (0.4, 2.2, 0.4), (0, y(15.2), 1.55), H, 0.08)
    k.box(bronze, (5.4, 1.1, 0.3), (0, y(3.1), 0.3), H)
    k.box(bronze, (5.4, 0.16, 0.24), (0, y(6.2), 0.3), H)
    k.box(gold, (4.6, 0.4, 0.1), (0, y(3.45), 0.48), H)
    return k.node("woolworth", 6.0, 0.55, 12, broad=True)


def corinthian(k, m, F, s, d, y0, y1, r, sides=14, leaves=8):
    """A tall column with a base and a capital in leaves."""
    h = r * 2.3
    k.box(m, (r * 2.7, r * 0.45, r * 2.7), (s, y0, d), F)
    ring = lambda v, q, n=sides: [F(s + math.cos(TAU * i / n) * q, v, d + math.sin(TAU * i / n) * q) for i in range(n)]  # noqa: E731
    k.grid(m, [ring(v, q) for v, q in ((y0 + r * 0.45, r * 1.28), (y0 + r * 0.72, r * 1.28), (y0 + r * 0.9, r * 1.0), (mix(y0, y1, 0.35), r), (y1 - h, r * 0.84), (y1 - h * 0.45, r * 0.95), (y1 - r * 0.4, r * 1.28))], True, 40)
    for row, (v, reach, tall) in enumerate(((y1 - h, 0.95, h * 0.42), (y1 - h * 0.62, 1.06, h * 0.42))):
        for i in range(leaves):
            a = TAU * (i + row * 0.5) / leaves
            c, e = math.cos(a), math.sin(a)
            w = r * 0.32
            P = lambda q, u, t: F(s + c * q - e * t, v + u, d + e * q + c * t)  # noqa: E731,B023
            k.grid(m, [[P(r * reach * 0.95, 0, -w), P(r * reach * 0.95, 0, w)], [P(r * reach * 1.05, tall * 0.7, -w), P(r * reach * 1.05, tall * 0.7, w)], [P(r * (reach + 0.42), tall, -w * 0.5), P(r * (reach + 0.42), tall, w * 0.5)], [P(r * (reach + 0.36), tall * 0.8, -w * 0.3), P(r * (reach + 0.36), tall * 0.8, w * 0.3)]], angle=50)
    k.box(m, (r * 2.75, r * 0.4, r * 2.75), (s, y1 - r * 0.4, d), F)


def municipal_building():
    # Manhattan's Municipal Building (1914): the giant colonnade across its foot with the great arch in the middle, columns up against
    # the wings either side; and its top, a wedding cake: a block, four turrets, a drum ringed with columns, a smaller one, a lantern,
    # and Civic Fame in gilded copper, holding up the city's crown.
    k = Kit()
    stone, trim, wall = mat("mb_stone", 0xDDD7CB, 0.85), mat("mb_trim", 0xE8E2D6, 0.82), mat("mb_wall", 0xD3CCBE, 0.88)
    pane, gold, iron = mat("mb_pane", 0x353D43, 0.16, 0.5), gilt(), mat("mb_iron", 0x3C3F40, 0.55, 0.4)
    C = (-8.2, 0, 3.0)

    # The block over the roof.
    B = Walls([(C[0] - 13.6, C[2] - 12.8), (C[0] + 13.6, C[2] - 12.8), (C[0] + 13.6, C[2] + 12.8), (C[0] - 13.6, C[2] + 12.8)])
    for i in range(4):
        a, b = B.side(i)
        stops = [mix(a, b - 1e-6 if i == 3 else b, j / 9) for j in range(10)]
        windows(k, wall, pane, iron, B, stops, y(106.5), y(113.0), (0.27, 0.22, 0.3), 0.4)
    course(k, trim, B, B.at[:-1], [(0, y(112.6)), (0.35, y(112.9)), (0.35, y(113.4)), (0.95, y(113.8)), (0.95, y(114.4)), (-0.4, y(114.6))])
    k.poly(stone, *[B(s, y(114.5), -0.4) for s in B.at[:-1]])

    # A turret at each corner: a ring of columns round a dark room, a stepped cone over it.
    for e in (-1, 1):
        for f in (-1, 1):
            p = (C[0] + e * 10.7, 0, C[2] + f * 10.0)
            k.turned(stone, [(3.2, y(114.4)), (3.2, y(117.0)), (3.4, y(117.2)), (3.4, y(117.6)), (2.1, y(117.7)), (2.1, y(124.2))], 16, p, angle=25)
            for i in range(8):
                a = TAU * i / 8
                F = around(a, 2.1, 0, p[0], p[2])
                k.column(trim, F, 0, 0.72, y(117.6), y(124.0), 0.36, 8)
                H = around(a + TAU / 16, 2.08, 0, p[0], p[2])
                k.poly(pane, *[H(s, y(v), 0.03) for s, v in [(-0.5, 118.2), (-0.5, 121.8)] + [(-0.5 * math.cos(math.pi * j / 6), 121.8 + 0.5 * math.sin(math.pi * j / 6)) for j in range(1, 6)] + [(0.5, 121.8), (0.5, 118.2)]])
                k.box(trim, (0.4, 1.5, 0.4), (p[0] + math.cos(a) * 3.0, y(125.6), p[2] + math.sin(a) * 3.0), taper=0.15)
            k.turned(trim, [(2.1, y(124.0)), (3.1, y(124.0)), (3.1, y(124.7)), (3.6, y(125.0)), (3.6, y(125.5)), (2.9, y(125.7)), (2.7, y(126.4)), (2.75, y(126.7)), (2.0, y(128.4)), (2.05, y(128.7)), (1.35, y(130.6)), (1.4, y(130.9)), (0.7, y(133.0)), (0.35, y(134.6)), (0.55, y(135.0)), (0.2, y(135.7)), (0.02, y(136.6))], 16, p, angle=25)

    # The drums: how wide the wall, the columns' ring, their foot and head, how many, how thick; windows between them.
    def drum(r, out, v0, v1, n, q, rows, plinth, crown):
        k.turned(stone, [(plinth, y(v0 - 4.4)), (plinth, y(v0 - 0.5)), (plinth + 0.25, y(v0 - 0.4)), (plinth + 0.25, y(v0)), (r, y(v0 + 0.05)), (r, y(v1 + 0.2))], n * 2, C, angle=25)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            F = around(a, 0, 0, C[0], C[2])
            corinthian(k, trim, F, 0, out, y(v0), y(v1), q, 10, 6)
            H = around(TAU * i / n, r * math.cos(TAU / 4 / n), 0, C[0], C[2])
            w = r * math.sin(TAU / 2 / n) * 0.42
            for j in range(rows):
                a0, a1 = mix(v0 + 0.8, v1 - 0.6, (j + 0.12) / rows), mix(v0 + 0.8, v1 - 0.6, (j + 0.8) / rows)
                k.poly(pane, *[H(s, y(v), 0.06) for s, v in ((-w, a0), (w, a0), (w, a1), (-w, a1))])
                k.box(trim, (2 * w + 0.4, 0.22, 0.3), (0, y(a0 - 0.22), 0.1), H)
        k.turned(trim, [(r, y(v1)), (out + q, y(v1)), (out + q, y(v1 + 1.1)), (out + q + 0.15, y(v1 + 1.2)), (out + q + 0.15, y(v1 + 2.0)), (crown, y(v1 + 2.6)), (crown, y(v1 + 3.1)), (crown - 0.5, y(v1 + 3.2)), (crown - 0.5, y(v1 + 4.3)), (crown - 0.75, y(v1 + 4.3)), (crown - 0.75, y(v1 + 3.2)), (1.0, y(v1 + 3.3))], n * 3, C, angle=25)
        for i in range(n):
            a = TAU * (i + 0.5) / n
            p = (C[0] + math.cos(a) * (crown - 0.6), 0, C[2] + math.sin(a) * (crown - 0.6))
            k.turned(trim, [(0.42, y(v1 + 3.2)), (0.42, y(v1 + 4.6)), (0.2, y(v1 + 4.8)), (0.42, y(v1 + 5.5)), (0.16, y(v1 + 6.2)), (0.02, y(v1 + 6.9))], 6, p, angle=50)
    drum(8.3, 9.3, 119.0, 136.0, 16, 0.72, 4, 10.3, 11.0)
    drum(4.9, 6.2, 143.6, 155.6, 12, 0.52, 2, 7.1, 7.6)
    # The lantern: a little ring of columns, a stepped dome.
    k.turned(stone, [(4.6, y(158.8)), (4.6, y(161.0)), (4.9, y(161.2)), (4.9, y(161.6)), (2.3, y(161.7)), (2.3, y(165.6))], 24, C, angle=25)
    for i in range(8):
        F = around(TAU * i / 8, 2.3, 0, C[0], C[2])
        k.column(trim, F, 0, 0.8, y(161.6), y(165.4), 0.3, 8)
        H = around(TAU * (i + 0.5) / 8, 2.3, 0, C[0], C[2])
        k.poly(pane, *[H(s, y(v), 0.03) for s, v in ((-0.45, 162.2), (0.45, 162.2), (0.45, 164.8), (-0.45, 164.8))])
        k.turned(trim, [(0.3, y(161.6)), (0.3, y(162.4)), (0.14, y(162.6)), (0.28, y(163.0)), (0.02, y(163.9))], 6, H(0, 0, 2.2), angle=50)
    k.turned(trim, [(2.3, y(165.3)), (3.4, y(165.3)), (3.4, y(165.8)), (3.8, y(166.1)), (3.8, y(166.5)), (2.9, y(166.6)), (2.6, y(167.4)), (1.8, y(168.3)), (1.2, y(168.7)), (1.2, y(169.4)), (0.9, y(169.6))], 24, C, angle=25)
    # Civic Fame, on a ball: her crown of five towers held up in one hand, a shield and a branch in the other.
    k.ball(gold, 0.95, (C[0], y(170.0), C[2]), segs=14, rings=9)
    tall = 6.2
    sculpt.place(k, gold, "person", "aloft", (C[0], y(170.7), C[2]), tall, -math.pi / 2, 900)
    # (Looking to -z, her right hand is to +x.)
    crown = (C[0] + 0.175 * tall, y(170.7 + 1.075 * tall), C[2] - 0.055 * tall)
    k.turned(gold, [(0.36, 0.0), (0.42, 0.22), (0.42, 0.42), (0.34, 0.42), (0.02, 0.36)], 10, crown, angle=30)
    for i in range(5):
        a = TAU * i / 5
        k.box(gold, (0.17, 0.5, 0.17), (crown[0] + math.cos(a) * 0.36, crown[1] + 0.3, crown[2] + math.sin(a) * 0.36))
    k.turned(gold, [(0.02, 0), (0.5, 0.05), (0.62, 0.02), (0.02, 0.2)], 12, (C[0] - 0.2 * tall, y(170.7 + 0.5 * tall), C[2] - 0.05 * tall), angle=30)
    for j in range(6):
        k.box(gold, (0.34, 0.5, 0.08), (C[0] - (0.2 + 0.015 * j) * tall, y(170.7 + (0.52 + 0.06 * j) * tall), C[2] - 0.07 * tall), taper=0.2)

    # ---- Centre Street: the colonnade between the wings, open behind, and the great arch in its middle.
    F = Frame((0, 0, -26.5), (1, 0), (0, -1))
    left, right, m = -41.4, 23.3, -9.05
    head, top = 17.4, 23.4
    for j in range(3):
        k.box(stone, (right - left, 0.2 * (3 - j), 0.45 * j + 4.6), ((left + right) / 2, y(-0.02), -1.6 + 0.2 * j), F)
    k.box(stone, (right - left, 0.62, 15.6), ((left + right) / 2, y(-0.02), -8.4), F)
    for s in [m + e * q for e in (-1, 1) for q in (9.4, 14.6, 19.8, 25.0, 30.2)]:
        corinthian(k, trim, F, s, -1.3, y(0.6), y(head), 1.02, 16, 8)
    # Its middle: a pier either side of the arch with a column before each edge, figures carved over the arch, a coffered way through.
    k.arch(stone, F, m - 7.4, m + 7.4, y(0), y(head), m, 4.5, y(11.0), thick=5.2, n=16, hood=(0.75, 0.3), rear=True)
    for e in (-1, 1):
        k.grid(stone, [[F(m + e * 7.4, y(v), d) for v in (0, head)] for d in (0, -5.2)], angle=20)
        corinthian(k, trim, F, m + e * 6.1, 0.75, y(0.6), y(head), 0.95, 16, 8)
        k.box(stone, (2.6, 0.62, 2.4), (m + e * 6.1, y(-0.02), 0.75), F)
        # (The figures in the corners over the arch: Guidance and Power.)
        k.relief(trim, F, *sorted((m + e * 1.4, m + e * 5.0)), y(14.0), y(head - 0.1), 16, 14,
                 lambda s, v, e=e: 0.0 if math.hypot(s - m, v - y(11.0)) < 5.35 else 0.42 * abs(math.sin((s - m) * 2.1 + math.sin(v * 2.4))) * abs(math.cos(v * 1.1 + 0.4)) + 0.05)
    k.box(trim, (1.1, 2.3, 0.7), (m, y(14.9), 0.3), F, 1.25)
    # What they carry: a beam, the borough's names on it, a cornice; a parapet with shields and figures.
    for a, b, d in ((left, m - 7.4, 0.0), (m + 7.4, right, 0.0), (m - 7.4, m + 7.4, 1.7)):
        entablature(k, trim, F, a, b, head, top, d, 1.3, 0.9, ends=True)
        k.poly(stone, *[F(s, y(head), q) for s, q in ((a, d), (b, d), (b, -2.6), (a, -2.6))])
        k.poly(stone, *[F(s, y(v), -2.6) for s, v in ((a, head), (b, head), (b, top + 2.6), (a, top + 2.6))])
        k.poly(stone, *[F(s, y(top), q) for s, q in ((a, d + 1.3), (b, d + 1.3), (b, -2.6), (a, -2.6))])
        k.box(stone, (b - a, 2.6, 0.7), ((a + b) / 2, y(top), d - 0.2), F)
        k.box(trim, (b - a + 0.2, 0.3, 1.0), ((a + b) / 2, y(top + 2.6), d - 0.2), F)
    ink = mat("mb_ink", 0x8D8577, 0.9)
    letters(k, ink, F, "MANHATTAN", m, y(head + 2.75), 1.05, 1.72, 9.5)
    letters(k, ink, F, "NEW AMSTERDAM  MDCXXVI", m + 20.0, y(head + 2.75), 1.05, 0.03, 20)
    letters(k, ink, F, "NEW YORK  MDCLXIV", m - 20.0, y(head + 2.75), 1.05, 0.03, 17)
    for i, e in enumerate((-1, 1)):
        for q in (5.6, 11.0, 21.6, 31.4):
            sculpt.place(k, trim, "person", "robe" if q in (5.6, 21.6) else "bless", F(m + e * q, y(top + 2.9), 1.5 if q < 7 else -0.2), 3.0, -math.pi / 2, 220, e < 0)
    for s, d in ((m, 1.55), (m - 16.3, -0.1), (m + 16.3, -0.1)):
        medal(k, trim, F, s, y(top + 1.5), d + 0.15, [(1.0, 0.0), (0.95, 0.2), (0.7, 0.3), (0.02, 0.36)], 14, 1.2)

    # The wings' feet: columns against them, a tall arch in the dark between each pair, the same beam over.
    ring = [(23.3, -26.4), (50.5, -26.5), (50.4, 0.4), (20.9, 25.5), (8, 27.3), (-21, 27.9), (-33.3, 25), (-68.9, 1.1), (-69, -19), (-58.6, -26.4), (-41.4, -26.5)]
    W = Walls(ring)
    for sides in ((0, 1), (7, 8, 9)):
        for i in sides:
            a, b = W.side(i)
            n = max(2, round((b - a) / 5.2))
            step = (b - a) / n
            for j in range(n):
                s = a + step * (j + 0.5)
                h = step / 2 - 1.15
                arch = [(s - h, 0.0), (s - h, 10.6)] + [(s - h * math.cos(math.pi * q / 8), 10.6 + h * math.sin(math.pi * q / 8)) for q in range(1, 8)] + [(s + h, 10.6), (s + h, 0.0)]
                full = [(s - step / 2, 0.0), (s - step / 2, 10.6)] + [(mix(s - step / 2, s + step / 2, q / 8), head) for q in range(1, 8)] + [(s + step / 2 - 1e-6, 10.6), (s + step / 2 - 1e-6, 0.0)]
                k.grid(stone, [[W(q, y(v), 0.3) for q, v in full], [W(q, y(v), 0.3) for q, v in arch], [W(q, y(v), 0.05) for q, v in arch]], angle=20)
                k.poly(pane, *[W(q, y(v), 0.07) for q, v in arch])
                k.box(iron, (2 * h, 0.5, 0.2), (s, y(5.2), 0.16), W)
                k.box(iron, (0.14, 10.4, 0.16), (s, y(0), 0.14), W)
                k.box(iron, (2 * h, 0.16, 0.16), (s, y(10.5), 0.14), W)
                k.box(trim, (0.8, 1.5, 0.4), (s, y(10.4 + h), 0.42), W, 1.2)
            for j in range(n + 1):
                s = a + step * j
                s = max(a + 1.15, min(b - 1.15, s))
                corinthian(k, trim, W, s, 1.0, y(0.6), y(head), 0.95, 12, 6)
                k.box(stone, (2.7, 0.62, 2.5), (s, y(-0.02), 0.95), W)
        stops = [W.at[i] for i in sides] + [W.at[sides[-1] + 1] - 1e-6]
        H = top - head
        section = [(1.9, head), (1.9, head + H * 0.16), (2.0, head + H * 0.17), (2.0, head + H * 0.33), (2.1, head + H * 0.37), (1.92, head + H * 0.39), (1.92, head + H * 0.68), (2.2, head + H * 0.76), (3.0, head + H * 0.84), (3.1, head + H * 0.98), (0.3, top + 0.1)]
        k.grid(trim, [[W(s, y(v), d) for s in stops] for d, v in section], angle=20)
        k.grid(stone, [[W(s, y(head), d) for s in stops] for d in (0.2, 1.9)], angle=20)
        for s in (stops[0], stops[-1]):
            k.poly(trim, *[W(s, y(v), d) for d, v in section], W(s, y(head), 0.0))
        for i in sides:
            a, b = W.side(i)
            n = round((b - a) / 0.95)
            for j in range(n):
                k.box(trim, (0.45, 0.42, 0.7), (mix(a, b, (j + 0.5) / n), y(head + H * 0.755), 2.4), W)
    return k.node("municipal-building", 6.0, 0.55, 12, broad=True)


def maine_monument():
    # The Maine Monument (1913) at Central Park's corner: a tall pylon; before it a boat's prow in stone over a pool, a boy with his arms
    # out at its bow, Peace and two seated by her; a figure lying either side; and on top Columbia in gilded bronze, driving a shell
    # with three sea horses. +x is out over the circle.
    k = Kit()
    stone, carved, gold = mat("mm_stone", 0xC9BBA9, 0.85), mat("mm_carved", 0xDAD0C2, 0.8), gilt()
    wet, foam, ink = water(), spray(), mat("mm_ink", 0x8C8072, 0.9)
    # The steps round it and the pool before it.
    for i, (a, b) in enumerate(((8.4, 0.16), (7.9, 0.32), (7.4, 0.48))):
        k.box(stone, (a + 6.2, 1.0, 2 * a + 2.4), ((a - 6.2) / 2, y(b - 1.0), 0))
    rim = [(2.0, -8.0), (6.4, -7.0), (10.4, -2.0), (10.8, 0.0), (10.4, 2.0), (6.4, 7.0), (2.0, 8.0)]
    inner = [(2.0, -7.3), (6.0, -6.4), (9.8, -1.8), (10.1, 0.0), (9.8, 1.8), (6.0, 6.4), (2.0, 7.3)]
    k.grid(stone, [[(x, y(v), z) for x, z in line] for line, v in ((rim, -1.0), (rim, 1.0), (inner, 1.0), (inner, -0.4))], angle=20)
    k.poly(wet, *[(x, y(0.72), z) for x, z in inner])
    # Its foot: a broad base, two wings of it out to the sides for the figures lying there.
    k.box(stone, (6.6, 2.6, 7.6), (0, y(0), 0))
    k.box(carved, (6.9, 0.3, 7.9), (0, y(2.45), 0))
    k.box(stone, (3.6, 2.3, 14.6), (-0.4, y(0), 0))
    k.box(carved, (3.9, 0.28, 14.9), (-0.4, y(2.2), 0))
    k.box(stone, (6.0, 0.5, 6.9), (0, y(2.7), 0), taper=0.93)
    # The pylon, course on course, each face with a sunk panel; a frieze of wreaths, teeth, a cornice, and the block the horses ride on.
    rows = 13
    for i in range(rows):
        v0, v1 = 3.1 + 9.6 * i / rows, 3.1 + 9.6 * (i + 1) / rows
        w = lambda v: (mix(5.0, 4.3, (v - 3.1) / 9.6), mix(6.2, 5.4, (v - 3.1) / 9.6))  # noqa: E731
        a, b = w(v0), w(v1)
        q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        gap = 0.03
        k.grid(stone, [[(e * (s[0] / 2 - t), y(v), f * (s[1] / 2 - t)) for e, f in q] for s, v, t in ((a, v0, gap), (a, v0 + 0.03, 0), (b, v1 - 0.03, 0), (b, v1, gap))], True, 20)
    X = Frame((2.36, 0, 0), (0, 1), (1, 0))
    k.grid(carved, [[X(s, y(v), d) for s, v in line] for line, d in (([(-1.7, 7.2), (-1.7, 11.6), (1.7, 11.6), (1.7, 7.2), (-1.7, 7.2)], 0.0), ([(-1.7, 7.2), (-1.7, 11.6), (1.7, 11.6), (1.7, 7.2), (-1.7, 7.2)], 0.1), ([(-1.5, 7.4), (-1.5, 11.4), (1.5, 11.4), (1.5, 7.4), (-1.5, 7.4)], 0.1), ([(-1.5, 7.4), (-1.5, 11.4), (1.5, 11.4), (1.5, 7.4), (-1.5, 7.4)], 0.0))], angle=20)
    for j, line in enumerate(("MDCCCXCVIII", "MCMXIII")):
        letters(k, ink, X, line, 0, y(10.6 - j * 0.5), 0.28, 0.05 - 0.03 * j, 2.4)
    k.box(carved, (4.5, 1.1, 5.6), (0, y(12.7), 0))
    for F, half in ((Frame((2.25, 0, 0), (0, 1), (1, 0)), 2.8), (Frame((-2.25, 0, 0), (0, -1), (-1, 0)), 2.8), (Frame((0, 0, 2.8), (-1, 0), (0, 1)), 2.25), (Frame((0, 0, -2.8), (1, 0), (0, -1)), 2.25)):
        n = 7 if half > 2.5 else 5
        for j in range(n):
            s = mix(-half, half, (j + 0.5) / n)
            pts = [F(s + math.cos(TAU * i / 10) * 0.24, y(13.25) + math.sin(TAU * i / 10) * 0.24, 0.03) for i in range(11)]
            k.pipe(stone, pts, 0.055, 4)
            k.box(stone, (0.1, 0.9, 0.08), (mix(-half, half, j / n) + 0.05, y(12.8), 0.03), F)
        for j in range(n * 4):
            k.box(carved, (0.11, 0.16, 0.2), (mix(-half, half, (j + 0.5) / (n * 4)), y(13.86), 0.1), F)
    k.box(carved, (5.5, 0.34, 6.6), (0, y(14.02), 0))
    k.box(stone, (4.1, 0.9, 5.2), (0, y(14.36), 0), taper=0.94)
    # Columbia, a shield on her arm and a branch held high, in her shell; a horse before her, one to each side, coming up out of the sea.
    f = y(15.26)
    k.turned(gold, [(0.5, 0.0), (1.2, 0.15), (1.5, 0.7), (1.42, 0.72), (1.1, 0.25), (0.02, 0.2)], 16, (-0.2, f, 0), (0.9, 1.0))
    for i in range(14):
        a = TAU * i / 14
        k.pipe(gold, [(-0.2 + math.cos(a) * 0.6, f + 0.02, math.sin(a) * 0.7), (-0.2 + math.cos(a) * 1.15, f + 0.2, math.sin(a) * 1.26), (-0.2 + math.cos(a) * 1.36, f + 0.75, math.sin(a) * 1.5)], 0.07, 4)
    sculpt.place(k, gold, "person", "aloft", (-0.2, f + 0.25, 0), 3.5, 0.0, 900)
    hand = (-0.2 + 0.05 * 3.5, f + 0.25 + 1.04 * 3.5, 0.17 * 3.5)
    for i in range(5):
        a = TAU * i / 5
        c, e = math.cos(a), math.sin(a)
        tip = 0.75 if i % 2 else 1.0
        k.pipe(gold, [(hand[0], hand[1] - 0.15, hand[2]), (hand[0] + c * 0.09, hand[1] + tip * 0.5, hand[2] + e * 0.09), (hand[0] + c * 0.24, hand[1] + tip, hand[2] + e * 0.24)], [0.05, 0.05, 0.02], 4)
        for t in (0.35, 0.6, 0.85):
            k.ball(gold, 0.13, (hand[0] + c * (0.06 + 0.2 * t), hand[1] + tip * t, hand[2] + e * (0.06 + 0.2 * t)), (0.55, 1.3, 0.55), 6, 4)
    medal(k, gold, Frame((0.1, 0, -0.2 * 3.5), (0.94, 0.34), (0.34, -0.94)), 0, f + 0.25 + 0.60 * 3.5, 0.1, [(0.66, 0.0), (0.66, 0.06), (0.5, 0.05), (0.02, 0.16)], 14)
    sculpt.BEASTS["surf"] = {"rear": 0.7, "fish": 1}
    for at, turn, flip in (((1.35, f - 0.75, 0.1), 0.0, False), ((0.35, f - 0.8, 1.75), 0.95, True), ((0.35, f - 0.8, -1.75), -0.95, False)):
        sculpt.place(k, gold, "horse", "surf", at, 2.9, turn, 900, flip)
        c, s = math.cos(turn), math.sin(turn)
        # (Their tails and the sea about them.)
        k.pipe(gold, [(at[0] - c * 0.8, f + 0.5, at[2] - s * 0.8), (at[0] - c * 1.3, f + 0.25, at[2] - s * 1.3), (at[0] - c * 1.5, f + 0.8, at[2] - s * 1.5)], [0.3, 0.2, 0.05], 6)
        for i in range(4):
            k.ball(gold, 0.42 - i * 0.05, (at[0] + c * (0.3 - i * 0.32), f + 0.08, at[2] + s * (0.3 - i * 0.32) + (0.25 if i % 2 else -0.25)), (1.3, 0.55, 1.0), 8, 5)

    # The prow over the pool: its hull in two sweeps up to a scroll, a garland along it.
    def hull(u, v):
        """u from the monument out to the bow, v from its keel up."""
        x = mix(2.8, 7.0 + 0.9 * v, u)
        wide = (2.25 * (0.5 + 0.5 * v)) * (1 - u ** 2.2) + 0.08
        return x, 0.35 + 3.4 * v * (0.86 + 0.32 * u * u), wide
    U, V = 12, 7
    for e in (-1, 1):
        k.grid(carved, [[(hull(i / U, j / V)[0], y(hull(i / U, j / V)[1]), e * hull(i / U, j / V)[2]) for i in range(U + 1)] for j in range(V + 1)], angle=40)
        k.pipe(carved, [(hull(i / U, 1)[0], y(hull(i / U, 1)[1]) + 0.04, e * hull(i / U, 1)[2]) for i in range(U + 1)], 0.13, 6)
        k.pipe(stone, [(hull(i / U, 0.68)[0], y(hull(i / U, 0.68)[1]), e * (hull(i / U, 0.68)[2] + 0.05)) for i in range(U + 1)], 0.16, 6)
        jet(k, foam, (7.0, y(1.15), e * 0.5), (8.6, y(0.74), e * 1.5), 0.5, 0.05, 8)
        jet(k, foam, (4.4, y(1.2), e * 1.75), (5.0, y(0.74), e * 3.4), 0.5, 0.05, 8)
        k.ball(carved, 0.3, (7.0, y(1.2), e * 0.36), segs=8, rings=6)
    deck = [(hull(i / U, 0.86)[0], y(hull(i / U, 0.86)[1]), hull(i / U, 0.86)[2]) for i in range(U + 1)]
    k.grid(stone, [deck, [(x, v, -z) for x, v, z in deck]], angle=30)
    k.pipe(carved, [(7.5, y(4.1), 0), (7.95, y(4.35), 0), (8.0, y(4.62), 0), (7.75, y(4.66), 0), (7.72, y(4.45), 0)], [0.26, 0.24, 0.2, 0.15, 0.1], 7)
    for j in range(5):
        k.box(carved, (1.9 - j * 0.1, 0.34, 1.5 - j * 0.24), (6.75 + j * 0.1, y(0.95 + j * 0.36), 0), taper=0.94)
    # The boy at the bow; Peace behind, her arms out, the two who sit by her: Courage and Fortitude.
    sculpt.POSES["arms"] = {"strong": 0.95, "arm_l": ((0, 0.80, -0.115), (0.03, 0.86, -0.22), (0.06, 0.96, -0.29)), "arm_r": ((0, 0.80, 0.115), (0.03, 0.86, 0.22), (0.06, 0.96, 0.29))}
    sculpt.POSES["peace"] = {"robe": 1, "arm_l": ((0, 0.80, -0.11), (0.04, 0.70, -0.19), (0.10, 0.72, -0.28)), "arm_r": ((0, 0.80, 0.11), (0.04, 0.70, 0.19), (0.10, 0.72, 0.28))}
    sculpt.place(k, carved, "person", "arms", (6.25, y(4.0), 0), 2.0, 0.0, 700)
    k.box(carved, (1.1, 0.7, 0.9), (6.2, y(3.45), 0), taper=0.85)
    k.box(stone, (1.6, 2.7, 2.0), (3.3, y(2.6), 0), taper=0.9)
    sculpt.place(k, carved, "person", "peace", (3.4, y(5.2), 0), 2.9, 0.0, 900)
    for e in (-1, 1):
        k.box(stone, (1.7, 1.5, 1.5), (3.6, y(2.75), e * 1.75))
        sculpt.place(k, carved, "person", "sit", (3.7, y(4.15 - 0.46 * 2.7), e * 1.75), 2.7, e * 0.3, 700, e < 0)
        # A cloth over their knees.
        k.grid(carved, [[(3.7 + 0.3 + 0.5 * math.cos(a), y(v), e * 1.75 + 0.75 * math.sin(a)) for a in [math.pi * (q / 6 - 0.5) for q in range(7)]] for v in (2.9, 3.6, 4.25)], angle=60)
        # A figure lying at each side: the Atlantic and the Pacific.
        bed = k.mark()
        sculpt.place(k, carved, "person", "sit", (0, 0, 0), 2.7, 0.0, 700, e < 0)
        k.bent(bed, lambda a, b, c, e=e: ((-0.4 + c * 0.9), y(2.95) + (b - 1.3) * 0.95 + a * 0.1, e * (5.0 + a * 1.7 - (b - 1.3) * 0.45)))
        k.box(carved, (1.5, 0.28, 2.9), (-0.4, y(2.45), e * 5.7), taper=0.9)
    # At the back, Justice between two more.
    sculpt.place(k, carved, "person", "bless", (-3.1, y(3.0), 0), 3.0, math.pi, 500)
    for e in (-1, 1):
        k.box(stone, (1.3, 1.2, 1.4), (-3.0, y(2.0), e * 1.7))
        sculpt.place(k, carved, "person", "sit", (-3.0, y(3.2 - 0.46 * 2.6), e * 1.7), 2.6, math.pi, 400, e < 0)
    return k.node("maine-monument", 5.0, 0.5, 16)
