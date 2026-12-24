"""Landmarks of New York's parks and waterfront for City Drive (new-york.py makes them): the Botanical Garden's great
glasshouse, the old sugar refinery by the East River, Green-Wood Cemetery's gate.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector  # noqa: E402

from bronzes import GROUND, person, water  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around  # noqa: E402
from new_york_round import pierce  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND


def rib(k, m, pts, normals, wide, lift):
    """A glazing bar laid on a surface through points, given which way is out at each."""
    pts, normals = [Vector(p) for p in pts], [Vector(n).normalized() for n in normals]
    rows, last = [], len(pts) - 1
    for i, (p, n) in enumerate(zip(pts, normals)):
        side = (pts[min(last, i + 1)] - pts[max(0, i - 1)]).normalized().cross(n) * (wide / 2)
        rows.append([tuple(p - side), tuple(p - side + n * lift), tuple(p + side + n * lift), tuple(p + side)])
    k.grid(m, rows, angle=20)


def domed(k, glass, bar, profile, n, bars=1, across=(), wide=0.12, lift=0.08, at=(0, 0), a0=0.0, a1=TAU, crest=None):
    """A glass dome: its profile [ ( r, y ) ] turned about ( x, z ), with bars up it and round it (across: which rows)."""
    whole = abs(a1 - a0 - TAU) < 1e-6
    k.turned(glass, profile, n, (at[0], 0, at[1]), a0=a0, a1=a1, angle=50)
    last = len(profile) - 1

    def out(i, a):
        (r0, y0), (r1, y1) = profile[max(0, i - 1)], profile[min(last, i + 1)]
        return ((y1 - y0) * math.cos(a), r0 - r1, (y1 - y0) * math.sin(a))

    def spot(i, a):
        r, y = profile[i]
        return (at[0] + r * math.cos(a), y, at[1] + r * math.sin(a))

    for j in range(0, n + (0 if whole else 1), bars):
        a = a0 + (a1 - a0) * j / n
        rib(k, bar, [spot(i, a) for i in range(last + 1)], [out(i, a) for i in range(last + 1)], wide, lift)
    for i in across:
        turn = [a0 + (a1 - a0) * j / n for j in range(n + 1)]
        rib(k, bar, [spot(i, a) for a in turn], [out(i, a) for a in turn], wide * 0.8, lift * 0.7)


def bow(half, foot, rise, top=0.35, n=7):
    """Half a curved glasshouse roof, from its eaves up to its ridge: [ ( across, y ) ]."""
    return [(top + (half - top) * math.cos(math.pi / 2 * i / n), foot + rise * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]


def bar_on(k, m, F, p, q, wide, d, deep=0.1):
    """A glazing bar on a flat wall from one spot ( s, y ) to another."""
    out = (F.n[0], 0, F.n[1])
    rib(k, m, [F(*p, d), F(*q, d)], [out, out], wide, deep)


def sash(k, m, glass, F, s0, s1, y0, y1, bays, head=0.0, plinth=None, base=0.8, d=0.0):
    """A run of a glasshouse's wall: a stone foot, tall panes three to a bay between posts, a row of small ones over them."""
    if plinth:
        k.box(plinth, (s1 - s0 + 0.3, base, 0.5), ((s0 + s1) / 2, y0, d - 0.1), F)
    foot = y0 + (base if plinth else 0)
    k.poly(glass, F(s0, foot, d - 0.1), F(s1, foot, d - 0.1), F(s1, y1, d - 0.1), F(s0, y1, d - 0.1))
    step = (s1 - s0) / bays
    for i in range(bays + 1):
        k.box(m, (0.24, y1 - foot, 0.26), (s0 + step * i, foot, d), F)
    for i in range(bays * 3):
        if i % 3:
            bar_on(k, m, F, (s0 + step * i / 3, foot), (s0 + step * i / 3, y1), 0.09, d - 0.06)
    for y, h in [(foot, 0.16), (y1 - 0.18, 0.18)] + ([(head, 0.12)] if head else []):
        bar_on(k, m, F, (s0, y + h / 2), (s1, y + h / 2), h, d - 0.1, 0.18)


def house(k, M, F, long, half, eaves, rise, bays, ends=(False, False), base=0.8):
    """A straight curved-roofed glasshouse: s along it, d across, both sides glazed. ends: whether each end has its own wall."""
    bar, roof, wall, stone = M
    line = bow(half, eaves, rise)
    for side in (-1, 1):
        G = Frame(F(0 if side > 0 else long, 0, side * half), (F.t[0] * side, F.t[1] * side), (F.n[0] * side, F.n[1] * side))
        sash(k, bar, wall, G, 0, long, g, eaves - 0.12, bays, plinth=stone, base=base)
        k.box(bar, (long, 0.3, 0.5), (long / 2, eaves - 0.2, 0.08), G)
        k.grid(roof, [[F(s, y, side * d) for d, y in line] for s in (0, long)], angle=50)
        out = [(side * math.cos(math.pi / 2 * i / (len(line) - 1)) * rise, math.sin(math.pi / 2 * i / (len(line) - 1)) * half) for i in range(len(line))]
        o = Vector(F(0, 0, 0))
        normal = [Vector(F(0, u, d)) - o for d, u in out]
        n = bays * 2
        for i in range(n + 1):
            rib(k, bar, [F(long * i / n, y, side * d) for d, y in line], normal, 0.13 if i % 2 == 0 else 0.07, 0.07 if i % 2 == 0 else 0.04)
        for i in (2, 4):
            rib(k, bar, [F(0, line[i][1], side * line[i][0]), F(long, line[i][1], side * line[i][0])], [normal[i]] * 2, 0.07, 0.05)
    k.box(bar, (long, 0.35, 0.9), (long / 2, eaves + rise - 0.12, 0), F)
    for s, wanted in zip((0, long), ends):
        if wanted:
            ring = [(d, y) for d, y in line]
            k.poly(wall, *[F(s, y, d) for d, y in ring], *[F(s, y, -d) for d, y in ring[::-1]])


def crossed(a, b, c, r):
    """The outline of a cross of arms a (along x) and c (along z) out from its middle, b half the width of each, r shorter all round."""
    a, b, c = a - r, b - r, c - r
    return [(a, -b), (a, b), (b, b), (b, c), (-b, c), (-b, b), (-a, b), (-a, -b), (-b, -b), (-b, -c), (b, -c), (b, -b)]


def pavilion(k, M, x, z, a, b, c, eaves, spring):
    """A cross-shaped glasshouse: tall walls, a curved roof, a cross of clear glass standing out of it, and a rounded cap."""
    bar, roof, wall, stone = M

    def tier(foot, r0, r1, rise, n, bars):
        rows = []
        for i in range(n + 1):
            t = math.pi / 2 * i / n
            rows.append(([(x + p, z + q) for p, q in crossed(a, b, c, r1 + (r0 - r1) * math.cos(t))], foot + rise * math.sin(t)))
        for j in range(12):
            q = (j + 1) % 12
            edge = [[(r[j][0], y, r[j][1]), (r[q][0], y, r[q][1])] for r, y in rows]
            k.grid(roof, edge, angle=50)
            u = Vector(edge[0][1]) - Vector(edge[0][0])
            side = Vector((u.z, 0, -u.x)).normalized()
            normal = [side * math.cos(math.pi / 2 * i / n) * rise + Vector((0, 1, 0)) * math.sin(math.pi / 2 * i / n) * (r1 - r0) for i in range(n + 1)]
            count = max(1, round(u.length / bars))
            for w in range(count):
                rib(k, bar, [Vector(e[0]).lerp(Vector(e[1]), w / count) for e in edge], normal, 0.14 if w == 0 else 0.07, 0.07)
            for i in range(2, n, 2):
                rib(k, bar, edge[i], [normal[i]] * 2, 0.07, 0.05)
        return rows[-1]

    ring = [(x + p, z + q) for p, q in crossed(a, b, c, 0)]

    def wallsof(ring, y0, y1, wide, plinth=None, head=0.0):
        for j in range(12):
            p, q = ring[j], ring[(j + 1) % 12]
            u = ((q[0] - p[0]), (q[1] - p[1]))
            long = math.hypot(*u)
            F = Frame((p[0], 0, p[1]), (u[0] / long, u[1] / long), (u[1] / long, -u[0] / long))
            sash(k, bar, wall, F, 0, long, y0, y1, max(1, round(long / wide)), head=head, plinth=plinth)

    wallsof(ring, g, eaves, 2.9, stone, eaves - 1.5)
    k.band(bar, ring, [(0, eaves - 0.1), (0.35, eaves), (0.45, eaves + 0.3), (0, eaves + 0.45)])
    top, y = tier(eaves + 0.3, -0.1, 3.1, spring, 7, 1.25)
    wallsof(top, y - 0.1, y + 1.7, 2.2)
    k.band(bar, top, [(0, y + 1.5), (0.35, y + 1.6), (0.4, y + 1.85), (0, y + 1.95)])
    cap, h = tier(y + 1.8, 3.0, 5.0, 1.9, 5, 1.25)
    k.poly(bar, *[(p, h, q) for p, q in cap])


def haupt_conservatory():
    # The New York Botanical Garden's glasshouse: a white iron palm dome over tall arched bays, with a ring of clear windows
    # and a smaller dome and a lantern on top; a low curved house out from each side of it to a cross-shaped pavilion, then
    # another back to a domed corner and a third in again, round two lily pools. +x is its front door.
    k = Kit()
    bar, roof = mat("hc_white", 0xE4E7E6, 0.5), mat("hc_glass", 0xC6D1D2, 0.22, 0.12)
    wall, stone, pave = mat("hc_pane", 0x5F6F68, 0.14, 0.2), mat("hc_stone", 0xA79C8C, 0.92), mat("hc_pave", 0xA8A49B, 0.92)
    wet, pads = water(), [mat(f"hc_pad_{i}", c, 0.8) for i, c in enumerate((0x5E8240, 0x7C8F45, 0x7D5A4C))]
    bloom, pot = [mat(f"hc_bloom_{i}", c, 0.9) for i, c in enumerate((0x8E2F45, 0x6A8A3E, 0xC98A3A))], mat("hc_pot", 0xA9653F, 0.9)
    M = (bar, roof, wall, stone)
    rnd = random.Random(5)

    # The palm dome: 20 bays of glass, each with a fan over it, between posts on a stone foot.
    r, n, eaves = 13.9, 20, 8.9
    k.turned(stone, [(r + 0.5, g), (r + 0.5, 1.4), (r - 0.2, 1.45)], 60, angle=30)
    k.turned(wall, [(r - 0.25, 1.0), (r - 0.25, eaves)], 60)
    for i in range(n):
        a = TAU * (i + 0.5) / n
        F = around(a, r)
        half = r * math.sin(math.pi / n)
        k.box(bar, (0.55, eaves - 0.9, 0.5), (half, 0.95, 0.12), F)
        for s, w in ((-half * 0.36, 0.14), (half * 0.36, 0.14), (0, 0.07)):
            k.box(bar, (w, 5.0, 0.18), (s, 1.0, -0.08), F)
        for y, h in ((1.0, 0.22), (4.4, 0.14), (5.95, 0.24)):
            k.box(bar, (half * 2, h, 0.22), (0, y, -0.06), F)
        arc = [(math.cos(math.pi * j / 10), math.sin(math.pi * j / 10)) for j in range(11)]
        for q in (1.72, 0.7):
            rib(k, bar, [F(q * c, 6.15 + q * s * 1.15, -0.05) for c, s in arc], [Vector(F(0, 0, 1)) - Vector(F(0, 0, 0))] * 11, 0.13, 0.14)
        for j in range(1, 8):
            c, s = math.cos(math.pi * j / 8), math.sin(math.pi * j / 8)
            rib(k, bar, [F(q * c, 6.15 + q * s * 1.15, -0.05) for q in (0.7, 1.72)], [Vector(F(0, 0, 1)) - Vector(F(0, 0, 0))] * 2, 0.08, 0.1)
        # (The corners either side of the arch are solid.)
        for side in (-1, 1):
            far = [(side * 1.8 * c, 6.15 + 1.8 * s * 1.15) for c, s in arc[5:]] if side < 0 else [(1.8 * c, 6.15 + 1.8 * s * 1.15) for c, s in arc[5::-1]]
            k.grid(bar, [[F(-abs(s) * -side if side > 0 else -abs(s), y, 0.02) for s, y in far], [F(side * half, y, 0.02) for s, y in far]])
    k.turned(bar, [(r - 0.1, 8.15), (r + 0.25, 8.2), (r + 0.25, 8.75), (r + 0.75, 8.95), (r + 0.85, 9.35), (r + 0.3, 9.5)], 60, angle=30)
    low = [(7.0 + (r + 0.35 - 7.0) * math.cos(math.pi / 2 * i / 9 * 0.93), 9.4 + 7.9 * math.sin(math.pi / 2 * i / 9 * 0.93)) for i in range(10)]
    domed(k, roof, bar, low, 60, 1, (2, 4, 6, 8), 0.11)
    r1, y1 = low[-1]
    k.turned(bar, [(r1 + 0.35, y1 - 0.25), (r1 + 0.35, y1 + 0.35), (r1 - 0.1, y1 + 0.4)], 40, angle=30)
    k.turned(wall, [(r1 - 0.3, y1 + 0.3), (r1 - 0.3, y1 + 2.3)], 40)
    for i in range(32):
        a = TAU * i / 32
        k.box(bar, (0.3 if i % 2 == 0 else 0.14, 2.1, 0.3), (0, y1 + 0.3, r1 - 0.15), lambda s, y, d, a=a: (math.cos(a) * d - math.sin(a) * s, y, math.sin(a) * d + math.cos(a) * s))
    k.turned(bar, [(r1 - 0.2, y1 + 2.1), (r1 + 0.1, y1 + 2.2), (r1 + 0.75, y1 + 2.55), (r1 + 0.8, y1 + 2.8), (r1 - 0.2, y1 + 2.95)], 40, angle=30)
    up = [(0.95 + (r1 - 0.35 - 0.95) * math.cos(math.pi / 2 * i / 7), y1 + 2.85 + 3.2 * math.sin(math.pi / 2 * i / 7)) for i in range(8)]
    domed(k, roof, bar, up, 40, 2, (2, 4), 0.1)
    y2 = up[-1][1]
    k.turned(bar, [(1.35, y2 - 0.25), (1.3, y2 + 0.1), (1.05, y2 + 0.2)], 16, angle=30)
    k.turned(wall, [(0.8, y2), (0.8, y2 + 1.7)], 8)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(bar, [(math.cos(a) * 0.95, y2 + 0.1, math.sin(a) * 0.95), (math.cos(a) * 0.95, y2 + 1.7, math.sin(a) * 0.95)], 0.15, 6)
    k.turned(bar, [(0.9, y2 + 1.55), (1.35, y2 + 1.75), (1.3, y2 + 1.95), (1.0, y2 + 2.5), (0.45, y2 + 2.95), (0.12, y2 + 3.3), (0.3, y2 + 3.55), (0.28, y2 + 3.8), (0.05, y2 + 4.0), (0.04, y2 + 4.9), (0, y2 + 4.9)], 16)

    # Its front door: pairs of columns on a tall stone foot, a deep cornice and a balustrade.
    F = Frame((r + 1.6, 0, 0), (0, 1), (1, 0))
    k.box(bar, (9.4, 7.8, 3.6), (0, 0.9, -1.9), F)
    k.box(stone, (10.0, 0.9 - g, 4.6), (0, g, -1.6), F)
    for s in (-4.2, -3.1, 3.1, 4.2):
        k.column(bar, F, s, 0.35, 0.9, 7.9, 0.36, 12)
    for s in (-3.65, 3.65):
        k.box(bar, (2.5, 0.5, 1.2), (s, 0.9, 0.35), F)
    k.poly(wall, F(-1.9, 0.9, -0.06), F(1.9, 0.9, -0.06), F(1.9, 5.3, -0.06), F(-1.9, 5.3, -0.06))
    k.poly(wall, *[F(1.9 * math.cos(math.pi * j / 12), 5.5 + 1.9 * math.sin(math.pi * j / 12), -0.05) for j in range(13)])
    for s, w in ((-1.95, 0.35), (1.95, 0.35), (0, 0.16), (-1.0, 0.1), (1.0, 0.1)):
        k.box(bar, (w, 4.5, 0.3), (s, 0.9, 0), F)
    k.box(bar, (4.3, 0.3, 0.35), (0, 5.25, 0), F)
    rib(k, bar, [F(2.05 * math.cos(math.pi * j / 12), 5.5 + 2.05 * math.sin(math.pi * j / 12), -0.05) for j in range(13)], [(1, 0, 0)] * 13, 0.35, 0.3)
    for j in range(1, 6):
        rib(k, bar, [F(q * math.cos(math.pi * j / 6), 5.5 + q * math.sin(math.pi * j / 6), -0.05) for q in (0.6, 1.95)], [(1, 0, 0)] * 2, 0.1, 0.15)
    k.box(bar, (10.2, 0.9, 5.0), (0, 7.9, -1.5), F)
    k.box(bar, (11.0, 0.45, 5.8), (0, 8.75, -1.5), F)
    k.box(bar, (9.8, 0.2, 0.4), (0, 9.95, 0.6), F)
    for i in range(21):
        k.box(bar, (1.0 if i % 10 == 0 else 0.16, 0.85, 0.4 if i % 10 == 0 else 0.16), (-4.6 + 9.2 * i / 20, 9.15, 0.6), F)
    for i in range(6):
        k.box(stone, (7.0 + (5 - i) * 0.2, 0.15, 0.4), (0, g + 0.15 * i, 2.8 - 0.4 * i), F)

    for side in (-1, 1):
        # Out along the front, a tall pavilion, back, a domed corner, and in again to a rounded end.
        A = Frame((0, 0, side * 13.2), (0, side), (1, 0))
        house(k, M, A, 39.4, 4.3, 3.6, 4.1, 14)
        pavilion(k, M, 0, side * 63.7, 12.2, 7.4, 12.2, 5.4, 5.0)
        B = Frame((-11.6, 0, side * 63.7), (-1, 0), (0, 1))
        house(k, M, B, 24.4, 4.3, 3.6, 4.1, 9)
        x, z = -43.4, side * 63.7
        corner = [(x + math.cos(TAU * (j + 0.5) / 8) * 8.9, z + math.sin(TAU * (j + 0.5) / 8) * 8.9) for j in range(8)]
        for j in range(8):
            p, q = corner[j], corner[(j + 1) % 8]
            long = math.dist(p, q)
            u = ((q[0] - p[0]) / long, (q[1] - p[1]) / long)
            G = Frame((p[0], 0, p[1]), u, (u[1], -u[0]))
            sash(k, bar, wall, G, 0, long, g, 4.9, 3, head=3.7, plinth=stone)
        k.turned(bar, [(8.8, 4.7), (9.2, 4.85), (9.35, 5.15), (8.7, 5.3)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        low = [(3.7 + 5.1 * math.cos(math.pi / 2 * i / 7 * 0.95), 5.2 + 4.3 * math.sin(math.pi / 2 * i / 7 * 0.95)) for i in range(8)]
        domed(k, roof, bar, low, 32, 1, (2, 4, 6), 0.1, at=(x, z), a0=math.pi / 8, a1=math.pi / 8 + TAU)
        r3, y3 = low[-1]
        k.turned(wall, [(r3 - 0.15, y3), (r3 - 0.15, y3 + 1.3)], 16, (x, 0, z))
        for i in range(16):
            a = TAU * i / 16
            k.box(bar, (0.16, 1.4, 0.16), (x + math.cos(a) * r3, y3 - 0.05, z + math.sin(a) * r3))
        k.turned(bar, [(r3 - 0.1, y3 + 1.15), (r3 + 0.4, y3 + 1.35), (r3 + 0.4, y3 + 1.55), (r3 - 0.1, y3 + 1.6)], 16, (x, 0, z), angle=30)
        cap = [(r3, y3 + 1.55), (r3 * 0.9, y3 + 2.2), (r3 * 0.68, y3 + 2.8), (r3 * 0.4, y3 + 3.25), (r3 * 0.16, y3 + 3.65), (0.12, y3 + 4.2)]
        domed(k, roof, bar, cap, 16, 1, (), 0.09, at=(x, z))
        k.turned(bar, [(0.14, y3 + 4.0), (0.3, y3 + 4.4), (0.05, y3 + 4.7), (0.03, y3 + 5.3), (0, y3 + 5.3)], 8, (x, 0, z))
        C = Frame((x, 0, z - side * 8.0), (0, -side), (1, 0))
        house(k, M, C, 24.6, 5.7, 4.2, 5.2, 9)
        # (The rounded end: half a dome, with a wall of its own.)
        end, a0 = z - side * 32.6, -math.pi if side > 0 else 0.0
        line = bow(5.7, 4.2, 5.2)
        domed(k, roof, bar, line, 14, 1, (2, 4), 0.1, at=(x, end), a0=a0, a1=a0 + math.pi)
        k.turned(stone, [(6.0, g), (6.0, 0.8), (5.6, 0.85)], 14, (x, 0, end), a0=a0, a1=a0 + math.pi)
        k.turned(wall, [(5.6, 0.8), (5.6, 4.1)], 14, (x, 0, end), a0=a0, a1=a0 + math.pi)
        k.turned(bar, [(5.7, 3.95), (6.0, 4.05), (6.0, 4.3), (5.6, 4.35)], 14, (x, 0, end), a0=a0, a1=a0 + math.pi, angle=30)
        for j in range(15):
            a = a0 + math.pi * j / 14
            k.box(bar, (0.2, 3.3, 0.2), (x + math.cos(a) * 5.7, 0.8, end + math.sin(a) * 5.7))

        # A lily pool in its court, a stone kerb round it, great round leaves on it and pots of flowers along the walls.
        x0, x1, z0, z1 = -28.2, -14.0, side * 21.4, side * 49.6
        z0, z1 = min(z0, z1), max(z0, z1)
        k.poly(pave, (-37.4, g + 0.03, min(side * 14, side * 59)), (-4.4, g + 0.03, min(side * 14, side * 59)), (-4.4, g + 0.03, max(side * 14, side * 59)), (-37.4, g + 0.03, max(side * 14, side * 59)))
        k.poly(wet, (x0, g + 0.24, z0), (x1, g + 0.24, z0), (x1, g + 0.24, z1), (x0, g + 0.24, z1))
        k.band(stone, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(0.45, g), (0.45, g + 0.5), (-0.05, g + 0.5), (-0.05, g + 0.1)])
        for _ in range(64):
            q = rnd.choice((0.35, 0.5, 0.5, 0.9))
            px, pz, a = rnd.uniform(x0 + 1, x1 - 1), rnd.uniform(z0 + 1, z1 - 1), rnd.uniform(0, TAU)
            k.poly(rnd.choice(pads[:2] if q > 0.6 else pads), *[(px + math.cos(a + TAU * 0.93 * j / 9) * q, g + 0.265 + rnd.random() * 0.02, pz + math.sin(a + TAU * 0.93 * j / 9) * q) for j in range(10)])
        for i in range(12):
            for px, pz in ((-7.2, side * (17 + 3 * i)),):
                k.turned(pot, [(0.32, g), (0.45, g + 0.6), (0.5, g + 0.62)], 8, (px, 0, pz))
                k.ball(rnd.choice(bloom), 0.62, (px, g + 1.0, pz), (1, 0.9, 1), 7, 5)
    k.poly(pave, (-24, g + 0.03, -14), (-4, g + 0.03, -14), (-4, g + 0.03, 14), (-24, g + 0.03, 14))
    return k.node("haupt-conservatory", reach=5.0, floor=0.5)


def sugar_refinery():
    # The old sugar refinery on the East River: a great brick shell of arched windows, taller in its front half, a square
    # chimney's foot in the middle of the front with the round stack out of it, and a new building of glass standing inside,
    # with a barrel roof over the lot. +x is the river front.
    k = Kit()
    brick, deep, pale = mat("sr_brick", 0xB87762, 0.92), mat("sr_deep", 0x9B5F4D, 0.93), mat("sr_pale", 0xCC9A85, 0.9)
    pane, sky, steel = mat("sr_pane", 0x27333A, 0.14, 0.3), mat("sr_sky", 0xA3C6D3, 0.08, 0.25), mat("sr_steel", 0x3E4C4B, 0.5, 0.35)
    stack, floor, sign = mat("sr_stack", 0xBE8A74, 0.92), mat("sr_roof", 0x8C8880, 0.95), mat("sr_sign", 0xF2C832, 0.45, emit=0xF2C020, strength=0.35)
    rust = [mat("sr_rust", 0x9A5B3C, 0.9), mat("sr_verdigris", 0x6F8C86, 0.85)]
    X, Z, high, low = 22.1, 38.45, 44.5, 33.5
    F = Frame((X, 0, 0), (0, -1), (1, 0))
    walls = [
        (F, -Z, -4.7, high, 5), (F, 4.7, Z, high, 5),
        (Frame((0, 0, -Z), (-1, 0), (0, -1)), -X, 0.0, high, 3), (Frame((0, 0, -Z), (-1, 0), (0, -1)), 0.0, X, low, 3),
        (Frame((0, 0, Z), (1, 0), (0, 1)), 0.0, X, high, 3), (Frame((0, 0, Z), (1, 0), (0, 1)), -X, 0.0, low, 3),
        (Frame((-X, 0, 0), (0, 1), (-1, 0)), -Z, Z, low, 11),
    ]
    for F, s0, s1, top, pairs in walls:
        rows = 11 if top > 40 else 8
        up = (top - 2.4 - 1.4) / rows
        wide = (s1 - s0) / pairs
        k.poly(deep, F(s0, g - 1.5, 0.2), F(s1, g - 1.5, 0.2), F(s1, 1.4, 0.2), F(s0, 1.4, 0.2))
        k.poly(pale, F(s0, 1.4, 0.2), F(s1, 1.4, 0.2), F(s1, 1.5, 0), F(s0, 1.5, 0))
        for r in range(rows):
            y = 1.4 + up * r
            # (Tall ones a third of the way up, small ones under the roof.)
            tall = 2.75 if r in (0, 3) else 1.5 if r >= rows - 2 else 2.15
            foot = y + (up - tall) * 0.45
            half = 0.62 if r < rows - 2 else 0.55
            for p in range(pairs):
                a = s0 + wide * p
                for q in (0, 1):
                    pierce(k, brick, F, a + wide * q / 2, a + wide * (q + 1) / 2, y, y + up, a + wide * (0.29 + 0.42 * q), half, foot, foot + tall - half, "round", 0.75, pane, 6)
        for p in range(pairs + 1):
            s = min(max(s0 + wide * p, s0 + 0.45), s1 - 0.45)
            k.box(brick, (0.95, top - 3.2 - 1.4, 0.34), (s, 1.4, 0.17), F)
            for y in (top * 0.36, top * 0.68):
                k.box(pale, (1.15, 0.45, 0.5), (s, y, 0.22), F)
        for y, h, d in ((1.4 + up * 3 - 0.2, 0.35, 0.3), (1.4 + up * (rows - 2) - 0.25, 0.5, 0.42), (top - 2.4, 0.3, 0.42), (top - 0.7, 0.45, 0.62), (top - 0.25, 0.25, 0.75)):
            k.box(deep if h > 0.4 else pale, (s1 - s0, h, d), ((s0 + s1) / 2, y, d / 2), F)
        k.poly(brick, F(s0, top - 2.4, 0), F(s1, top - 2.4, 0), F(s1, top, 0), F(s0, top, 0))
        # Its corbels: little brick arches in a row under the cornice.
        n = round((s1 - s0) / 0.95)
        for i in range(n):
            k.box(deep, (0.42, 0.95, 0.4), (s0 + (s1 - s0) * (i + 0.5) / n, top - 1.65, 0.2), F)
        k.poly(brick, F(s0, top, 0.7), F(s1, top, 0.7), F(s1, top, -0.9), F(s0, top, -0.9))
        k.poly(deep, F(s0, top - 3, -0.9), F(s1, top - 3, -0.9), F(s1, top, -0.9), F(s0, top, -0.9))
    # The step down between its halves, and the roofs round the glass.
    for side in (-1, 1):
        k.box(brick, (1.0, high - low, 5.0), (0.5, low, side * (Z - 2.5)))
    k.poly(floor, (-X, low - 1.6, -Z), (0, low - 1.6, -Z), (0, low - 1.6, Z), (-X, low - 1.6, Z))
    k.poly(floor, (0, high - 1.8, -Z), (X, high - 1.8, -Z), (X, high - 1.8, Z), (0, high - 1.8, Z))

    # The glass inside: walls up to the spring of a barrel roof as wide as the building, dark ribs over it, fan-shaped ends.
    x0, x1, z, spring = -17.4, 18.3, 33.7, 47.2
    mid, r = (x0 + x1) / 2, (x1 - x0) / 2
    line = [(x0, low - 2), (x0, spring)] + [(mid - r * math.cos(math.pi * i / 18), spring + r * 1.02 * math.sin(math.pi * i / 18)) for i in range(1, 18)] + [(x1, spring), (x1, high - 2)]
    normal = [(-1, 0, 0), (-1, 0.1, 0)] + [(-math.cos(math.pi * i / 18), math.sin(math.pi * i / 18), 0) for i in range(1, 18)] + [(1, 0.1, 0), (1, 0, 0)]
    k.grid(sky, [[(x, y, s) for x, y in line] for s in (-z, z)], angle=50)
    for i in range(23):
        s = -z + 2 * z * i / 22
        rib(k, steel, [(x, y, s) for x, y in line], normal, 0.34 if i % 2 == 0 else 0.12, 0.28 if i % 2 == 0 else 0.1)
    for j in range(1, len(line) - 1):
        rib(k, steel, [(*line[j], -z), (*line[j], z)], [normal[j]] * 2, 0.1, 0.08)
    for side in (-1, 1):
        face = lambda x, y, d=0.0: (x, y, side * (z + d))
        k.poly(sky, *[face(x, y) for x, y in line])
        out = [(0, 0, side)] * 2
        for i in range(1, 12):
            x = x0 + (x1 - x0) * i / 12
            rib(k, steel, [face(x, low - 2), face(x, spring + 1.02 * math.sqrt(max(0, r * r - (x - mid) ** 2)))], out, 0.16, 0.14)
        for y in [low + 3.6 * i for i in range(1, 9)]:
            w = r if y <= spring else math.sqrt(max(0, r * r - ((y - spring) / 1.02) ** 2))
            rib(k, steel, [face(mid - w, y), face(mid + w, y)], out, 0.14, 0.12)
        rib(k, steel, [face(x, y) for x, y in line], [(0, 0, side)] * len(line), 0.5, 0.3)

    # The chimney: a square foot up the front with long panels let into it, corbelled out at its top, and a round stack.
    F = Frame((26.4, 0, 0), (0, -1), (1, 0))
    def foot(w, y0, y1, m, d=0.0):
        k.box(m, (8.4 + d * 2, y1 - y0, w * 2 + d * 2), (22.2, y0, 0))
    foot(4.6, g - 1.5, 2.2, deep, 0.35)
    foot(4.6, 2.2, 50.4, brick)
    for y in (12.5, 26.0, 38.5):
        foot(4.6, y, y + 0.5, pale, 0.18)
    for a, b in ((14.0, 25.0), (27.4, 37.6), (40.0, 45.2)):
        for G, s in ((F, 0), (Frame((22.4, 0, 4.6), (1, 0), (0, 1)), 2.0), (Frame((22.4, 0, -4.6), (-1, 0), (0, -1)), -2.0)):
            w = 2.9 if G is F else 1.5
            k.poly(deep, G(s - w, a, 0.02), G(s + w, a, 0.02), G(s + w, b, 0.02), G(s - w, b, 0.02))
            for e in (-1, 1):
                k.box(brick, (0.3, b - a, 0.16), (s + e * w, a, 0.06), G)
            for y in (a, b):
                k.box(pale, (w * 2 + 0.3, 0.3, 0.18), (s, y - 0.15, 0.06), G)
    k.poly(pale, *[F(1.9 * c, 46.2 + q, 0.05) for c, q in ((-1, 0), (1, 0), (1, 2.2), (0.6, 2.75), (0, 2.95), (-0.6, 2.75), (-1, 2.2))])
    for i, (y, d) in enumerate(((49.2, 0.25), (49.8, 0.5), (50.4, 0.8))):
        foot(4.6, y, y + 0.6, pale if i % 2 else deep, d)
    k.turned(deep, [(5.6, 51.0), (4.3, 52.6), (3.7, 52.9)], 8, (22.2, 0, 0), turn=math.pi / 8, angle=20)
    k.turned(stack, [(3.6, 52.7), (3.05, 73.4), (3.35, 73.8), (3.4, 74.9), (3.1, 75.2), (2.5, 75.2), (2.4, 73)], 24, (22.2, 0, 0), angle=30)
    for i in range(12):
        y = 54.2 + 1.65 * i
        q = 3.6 - 0.55 * (y - 52.7) / 20.7
        k.turned(steel, [(q, y), (q + 0.05, y), (q + 0.05, y + 0.14), (q, y + 0.14)], 24, (22.2, 0, 0))

    # Its yellow sign, on a frame over the front, and three rusty old syrup tanks out by the river.
    F = Frame((20.6, 0, -19.0), (0, 1), (1, 0))
    letters(k, sign, F, "SUGAR", 0, 47.4, 5.4, 0.35, None, 4)
    for s in (-9, -4.5, 0, 4.5, 9):
        k.pipe(steel, [F(s, high - 2, -0.3), F(s, 53.6, -0.3)], 0.12, 4)
        k.pipe(steel, [F(s, high - 2, -2.2), F(s, 51.0, -0.3)], 0.09, 4)
    for y in (46.8, 50.0, 53.4):
        k.pipe(steel, [F(-9.6, y, -0.3), F(9.6, y, -0.3)], 0.08, 4)
    for i, (x, z_) in enumerate(((63.0, -59.8), (62.0, -56.0), (61.2, -63.4), (59.6, -51.6))):
        k.turned(rust[i % 2], [(1.7, g - 2), (1.7, 10.4), (1.5, 10.6), (1.1, 11.4), (0.4, 11.8), (0, 11.8)], 16, (x, 0, z_), angle=40)
        for y in (3.4, 6.8, 10.2):
            k.turned(rust[1 - i % 2], [(1.72, y), (1.82, y), (1.82, y + 0.25), (1.72, y + 0.25)], 16, (x, 0, z_))
    return k.node("sugar-refinery", reach=5.0, floor=0.5)


def crocket(k, m, at, r=0.22):
    """A knob of carved leaves on a gable's edge or a spire's."""
    x, y, z = at
    k.add(m, [(x + r, y, z), (x, y, z + r), (x - r, y, z), (x, y, z - r), (x, y + r * 1.3, z), (x, y - r, z)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], 60)


def spire(k, m, x, z, r, y0, y1, sides=8, knobs=7, size=0.2):
    """A slim stone spire with leaves up its edges and a carved top."""
    k.turned(m, [(r, y0), (0.1, y1)], sides, (x, 0, z), turn=math.pi / sides, angle=20)
    for j in range(sides):
        a = TAU * (j + 0.5) / sides
        for i in range(1, knobs):
            q = i / knobs
            crocket(k, m, (x + math.cos(a) * (r * (1 - q) + 0.1), y0 + (y1 - y0) * q, z + math.sin(a) * (r * (1 - q) + 0.1)), size * (1 - q * 0.45))
    k.turned(m, [(0.1, y1 - 0.3), (0.3, y1 - 0.1), (0.14, y1 + 0.1), (0.34, y1 + 0.4), (0.12, y1 + 0.75), (0, y1 + 0.95)], 6, (x, 0, z), angle=60)


def gablet(k, m, F, s, half, y0, y1, d=0.0, deep=0.3, knobs=4, size=0.17):
    """A little steep gable standing on a wall, leaves up its edges."""
    front = [F(s - half, y0, d + deep), F(s + half, y0, d + deep), F(s, y1, d + deep)]
    back = [F(s - half, y0, d), F(s + half, y0, d), F(s, y1, d)]
    k.poly(m, *front)
    for i in (1, 2):
        k.poly(m, front[i], front[(i + 1) % 3], back[(i + 1) % 3], back[i])
    for i in range(1, knobs + 1):
        q = i / (knobs + 0.6)
        for e in (-1, 1):
            crocket(k, m, F(s + e * (half * (1 - q) + 0.08), y0 + (y1 - y0) * q, d + deep / 2), size)
    crocket(k, m, F(s, y1 + 0.2, d + deep / 2), size * 1.5)


def tiled(k, tiles, a, b, c, d, bands):
    """A roof's slope ( a, b along its eaves, c, d along its ridge above b and a ) in bands of coloured tile."""
    a, b, c, d = (Vector(p) for p in (a, b, c, d))
    for i in range(bands):
        q, w = i / bands, (i + 1) / bands
        k.poly(tiles[i % len(tiles)], tuple(a.lerp(d, q)), tuple(b.lerp(c, q)), tuple(b.lerp(c, w)), tuple(a.lerp(d, w)))


def greenwood_gate():
    # Green-Wood Cemetery's gate: brownstone, two pointed arches to drive through with carved scenes in their heads, gables of
    # open tracery over them, a clock tower with a leafy spire in the middle and a slim one at each end, and low lodges with
    # striped tile roofs either side. +x is the side to the street.
    k = Kit()
    stone, trim, deep = mat("gw_stone", 0xB79A86, 0.92), mat("gw_trim", 0xC6AB97, 0.9), mat("gw_deep", 0x957A69, 0.93)
    scene, green, dark = mat("gw_scene", 0xD3BF93, 0.85), mat("gw_green", 0x6FA392, 0.7, 0.1), mat("gw_dark", 0x2C2B2A, 0.4, 0.1)
    tiles = [mat("gw_tile_red", 0x9A7468, 0.9), mat("gw_tile_grey", 0x858379, 0.9), mat("gw_tile_green", 0x8D9282, 0.9)]
    face = mat("gw_clock", 0xB08B74, 0.8)
    y = lambda v: g + v
    D, mid, half, spring = 1.7, 4.9, 3.0, y(5.5)
    fronts = [Frame((D, 0, 0), (0, 1), (1, 0)), Frame((-D, 0, 0), (0, -1), (-1, 0))]

    def arc(q, n=14):
        """The pointed arch's line, q m out from its opening."""
        r = half * 1.75
        end = math.acos((r - half) / (r + q))
        left = [(-half + r - (r + q) * math.cos(end * i / (n // 2)), spring + (r + q) * math.sin(end * i / (n // 2))) for i in range(n // 2 + 1)]
        return left + [(-s, v) for s, v in left[-2::-1]]

    for side in (-1, 1):
        m = side * mid
        inner, outer, wide = arc(0), arc(0.95), arc(0.45)
        # The arch right through, two mouldings deep.
        k.grid(stone, [[(x, v, m + s) for s, v in inner] for x in (-D + 0.5, D - 0.5)], angle=40)
        k.grid(deep, [[(x, v, m + s) for s, v in outer] for x in (-D, D)], angle=40)
        for F in fronts:
            e = F.t[1]
            at = lambda s, v, d=0.0, F=F, e=e: F((m + s) * e, v, d)
            k.grid(stone, [[at(s, v, -0.5) for s, v in inner], [at(s, v, -0.5) for s, v in wide]])
            k.grid(trim, [[at(s, v, -0.5) for s, v in wide], [at(s, v, 0) for s, v in wide]], angle=40)
            k.grid(trim, [[at(s, v, 0) for s, v in wide], [at(s, v, 0) for s, v in outer]])
            for e2 in (-1, 1):
                k.poly(trim, at(e2 * half, -1.0, -0.5), at(e2 * (half + 0.45), -1.0, -0.5), at(e2 * (half + 0.45), spring, -0.5), at(e2 * half, spring, -0.5))
                k.pipe(trim, [at(e2 * (half + 0.2), y(0), -0.35), at(e2 * (half + 0.2), spring, -0.35)], 0.17, 6)
            # The scene in its head, over a low stone arch: a crowd in relief.
            low = [(half * math.cos(math.pi * i / 10), y(4.6) + 0.85 * math.sin(math.pi * i / 10)) for i in range(11)]
            k.poly(scene, *[at(s, v, -0.95) for s, v in inner], *[at(s, v + 0.3, -0.95) for s, v in low])
            k.grid(trim, [[at(s, v + q, d) for s, v in low] for q, d in ((0, -1.3), (0, -0.55), (0.42, -0.55), (0.42, -0.95))], angle=30)
            rnd = random.Random(int(7 + side + 3 * e))
            for i, (s, tall) in enumerate(((-2.0, 1.35), (-1.4, 1.75), (-0.75, 2.2), (0.0, 2.9), (0.75, 2.2), (1.35, 1.8), (2.0, 1.35))):
                foot = y(5.0) + 0.85 * math.sin(math.acos(max(-1, min(1, s / half))))
                # (Turned toward the one in the middle, some kneeling, some with a hand up.)
                turn = math.atan2(F.n[1], F.n[0]) + (0 if s == 0 else 0.9 * e * (1 if s > 0 else -1))
                person(k, scene, at(s, foot, -0.78), turn, tall, ((0.3, 0.5 + rnd.random() * 0.5, 0.25), (0.25, 0.45 + rnd.random() * 0.3, -0.25)), 0, True, 0.0)
            # The gable over it: raking bars with leaves up them, rings of tracery, a shield in the middle.
            eaves, apex = y(9.2), y(19.2)
            for e2 in (-1, 1):
                rib(k, trim, [at(e2 * 3.55, eaves, -0.45), at(0, apex, -0.45)], [F.n[0:1] + (0,) + F.n[1:]] * 2, 0.6, 0.5)
                for i in range(1, 9):
                    q = i / 9
                    crocket(k, trim, at(e2 * (3.55 * (1 - q) + 0.35), eaves + (apex - eaves) * q + 0.1, -0.2), 0.27)
            for s, v, r in ((0, 12.75, 1.15), (-1.75, 10.6, 0.62), (1.75, 10.6, 0.62), (0, 15.05, 0.78), (0, 16.7, 0.42), (-0.95, 14.1, 0.34), (0.95, 14.1, 0.34)):
                loop = [(s + math.cos(TAU * i / 14) * r, y(v) + math.sin(TAU * i / 14) * r) for i in range(15)]
                rib(k, trim, [at(a, b, -0.4) for a, b in loop], [F.n[0:1] + (0,) + F.n[1:]] * 15, 0.24, 0.3)
                if r > 0.6:
                    for i in range(4):
                        a = TAU * (i + 0.5) / 4
                        k.poly(trim, *[at(s + math.cos(a + w) * r * q, y(v) + math.sin(a + w) * r * q, -0.2) for w, q in ((-0.3, 1), (0.3, 1), (0, 0.5))])
            k.poly(scene, *[at(s, y(v), -0.05) for s, v in ((-0.7, 13.4), (0.7, 13.4), (0.65, 12.5), (0, 11.95), (-0.65, 12.5))])
        for x in (-D + 0.25, D - 0.25):
            k.turned(trim, [(0.12, y(19.0)), (0.32, y(19.3)), (0.14, y(19.6)), (0.38, y(20.0)), (0.1, y(20.4)), (0, y(20.6))], 6, (x, 0, m), angle=60)
        # A bar flying up from the gable to the tower.
        for x in (-1.0, 1.0):
            k.pipe(trim, [(x, y(16.2), side * 3.9), (x, y(17.4), side * 2.5), (x, y(19.6), side * 1.4)], 0.2, 4)
            k.pipe(trim, [(x, y(14.4), side * 3.1), (x, y(15.4), side * 2.2), (x, y(17.4), side * 1.4)], 0.16, 4)

    def buttressed(z, w, top):
        """A pier with stepped buttresses front and back, each step under a little gable."""
        k.box(stone, (2 * D, top + 1.5, 2 * w), (0, -1.5 + g, z))
        for F in fronts:
            s = z * F.t[1]
            for e in (-1, 1):
                a = s + e * (w - 0.45)
                for d, v in ((1.75, 4.2), (1.25, 7.6), (0.75, 10.9)):
                    k.box(stone, (0.9, v + 1.5, d), (a, -1.5 + g, d / 2), F)
                    gablet(k, trim, F, a, 0.52, y(v), y(v + 1.35), d - 0.35, 0.4, 2, 0.12)
            k.box(deep, (2 * w - 1.9, 6.4, 0.1), (s, y(3.4), 0.02), F)
        k.band(trim, [(-D, z - w), (D, z - w), (D, z + w), (-D, z + w)], [(0, y(1.0)), (0.25, y(1.05)), (0.25, y(1.3)), (0, y(1.45))])
        k.band(trim, [(-D, z - w), (D, z - w), (D, z + w), (-D, z + w)], [(0, y(top - 1.5)), (0.12, y(top - 1.45)), (0.12, y(top - 0.5)), (0.42, y(top - 0.25)), (0.42, y(top)), (0, y(top + 0.15))])

    def lantern(z, r, y0, y1, posts=0.3):
        """An open stage of a tower: a post at each corner, a pointed opening and a leafy gable to each side."""
        for a in (-1, 1):
            for b in (-1, 1):
                k.box(stone, (posts * 2, y1 - y0, posts * 2), (a * (r - posts), y0, z + b * (r - posts)))
                k.turned(trim, [(posts * 1.25, y1), (0.06, y1 + posts * 6)], 4, (a * (r - posts), 0, z + b * (r - posts)), turn=math.pi / 4, angle=20)
                crocket(k, trim, (a * (r - posts), y1 + posts * 6, z + b * (r - posts)), posts * 0.8)
        for F in (Frame((r, 0, z), (0, 1), (1, 0)), Frame((-r, 0, z), (0, -1), (-1, 0)), Frame((0, 0, z + r), (-1, 0), (0, 1)), Frame((0, 0, z - r), (1, 0), (0, -1))):
            pierce(k, trim, F, -r + posts, r - posts, y0 + (y1 - y0) * 0.45, y1, 0, r - posts * 2.4, y0 + (y1 - y0) * 0.45, y1 - (r - posts) * 1.35, "point", 0.25, None, 6, d=-0.05)
            gablet(k, trim, F, 0, r * 0.82, y1 - r * 0.1, y1 + r * 1.75, -0.1, 0.25, 4, 0.1 + r * 0.05)
        k.box(stone, (r * 1.7, 0.4, r * 1.7), (0, y1 - 0.2, z))

    for side in (-1, 1):
        z = side * 9.5
        buttressed(z, 1.65, 13.4)
        k.box(stone, (2.6, 1.3, 2.6), (0, y(13.4), z), None, 0.8)
        lantern(z, 1.0, y(14.5), y(18.2), 0.2)
        spire(k, stone, 0, z, 0.72, y(18.2), y(23.4), 8, 7, 0.17)
    buttressed(0, 1.9, 13.6)
    k.box(stone, (3.3, 5.0, 3.3), (0, y(13.6), 0))
    for F in fronts:
        H = Frame((1.68 * F.n[0], 0, 0), F.t, F.n)
        k.poly(face, *[H(math.cos(TAU * i / 20) * 1.05, y(15.6) + math.sin(TAU * i / 20) * 1.05, 0.05) for i in range(20)])
        rib(k, trim, [H(math.cos(TAU * i / 20) * 1.15, y(15.6) + math.sin(TAU * i / 20) * 1.15, 0) for i in range(21)], [H.n[0:1] + (0,) + H.n[1:]] * 21, 0.24, 0.16)
        for a, long in ((0.9, 0.62), (2.2, 0.9)):
            rib(k, dark, [H(0, y(15.6), 0.06), H(math.cos(a) * long, y(15.6) + math.sin(a) * long, 0.06)], [H.n[0:1] + (0,) + H.n[1:]] * 2, 0.09, 0.04)
        gablet(k, trim, H, 0, 1.35, y(16.6), y(20.2), 0, 0.25, 5, 0.2)
    k.band(trim, [(-1.65, -1.65), (1.65, -1.65), (1.65, 1.65), (-1.65, 1.65)], [(0, y(18.0)), (0.25, y(18.15)), (0.25, y(18.5)), (0, y(18.65))])
    lantern(0, 1.5, y(18.6), y(24.2), 0.3)
    k.turned(green, [(0.28, y(20.2)), (0.32, y(20.8)), (0.55, y(21.0)), (0.6, y(20.95))], 10, (0, 0, 0))
    k.pipe(dark, [(0, y(20.9), 0), (0, y(24.0), 0)], 0.05, 4)
    spire(k, stone, 0, 0, 1.12, y(24.2), y(31.2), 8, 11, 0.24)

    # The lodges: rough brownstone, windows with stone round them, steep roofs of striped tile with iron along their tops.
    pane = mat("gw_pane", 0x3A434A, 0.2, 0.2)

    def lodge(x0, x1, z0, z1, high, ridge, hip=1.6):
        for F, s0, s1 in ((Frame((x1, 0, 0), (0, 1), (1, 0)), z0, z1), (Frame((x0, 0, 0), (0, -1), (-1, 0)), -z1, -z0), (Frame((0, 0, z0), (1, 0), (0, -1)), x0, x1), (Frame((0, 0, z1), (-1, 0), (0, 1)), -x1, -x0)):
            n = max(1, round((s1 - s0) / 3.1))
            w = (s1 - s0) / n
            for i in range(n):
                a = s0 + w * i
                pierce(k, stone, F, a, a + w, -1.0, y(high), a + w / 2, 0.55, y(1.0), y(2.3), "round", 0.35, pane, 8, (trim, 0.24, 0.08))
            k.box(deep, (s1 - s0 + 0.2, y(0.7) + 1, 0.16), ((s0 + s1) / 2, -1, 0.04), F)
            k.box(trim, (s1 - s0 + 0.5, 0.3, 0.45), ((s0 + s1) / 2, y(high) - 0.15, 0.1), F)
        xm = (x0 + x1) / 2
        o, r0, r1 = 0.35, z0 + hip, z1 - hip
        tiled(k, tiles, (x1 + o, y(high), z0 - o), (x1 + o, y(high), z1 + o), (xm, y(ridge), r1), (xm, y(ridge), r0), 9)
        tiled(k, tiles, (x0 - o, y(high), z1 + o), (x0 - o, y(high), z0 - o), (xm, y(ridge), r0), (xm, y(ridge), r1), 9)
        tiled(k, tiles, (x0 - o, y(high), z0 - o), (x1 + o, y(high), z0 - o), (xm, y(ridge), r0), (xm, y(ridge), r0), 9)
        tiled(k, tiles, (x1 + o, y(high), z1 + o), (x0 - o, y(high), z1 + o), (xm, y(ridge), r1), (xm, y(ridge), r1), 9)
        for i in range(int((r1 - r0) / 0.45) + 1):
            k.box(dark, (0.05, 0.42, 0.16), (xm, y(ridge), r0 + 0.45 * i))
        k.box(dark, (0.06, 0.06, r1 - r0), (xm, y(ridge) + 0.2, (r0 + r1) / 2))

    def turret(x, z, r, high, top, sides=8):
        for i in range(sides):
            p, q = TAU * (i - 0.5) / sides, TAU * (i + 0.5) / sides
            a, b = (x + math.cos(q) * r, z + math.sin(q) * r), (x + math.cos(p) * r, z + math.sin(p) * r)
            long = math.dist(a, b)
            t = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
            F = Frame((a[0], 0, a[1]), t, (math.cos((p + q) / 2), math.sin((p + q) / 2)))
            pierce(k, stone, F, 0, long, -1.0, y(high), long / 2, 0.5, y(1.1), y(2.6), "round", 0.35, pane, 8, (trim, 0.22, 0.08))
            k.box(trim, (long + 0.2, 0.3, 0.4), (long / 2, y(high) - 0.15, 0.08), F)
            c, s = (x + math.cos(q) * (r + 0.4), y(high), z + math.sin(q) * (r + 0.4)), (x + math.cos(p) * (r + 0.4), y(high), z + math.sin(p) * (r + 0.4))
            tip = (x, y(top), z)
            tiled(k, tiles, c, s, tip, tip, 11)
            if i % 2 == 0:
                w = (p + q) / 2
                G = Frame((x + math.cos(w) * r * 0.62, 0, z + math.sin(w) * r * 0.62), t, (math.cos(w), math.sin(w)))
                k.box(green, (0.75, 0.9, 0.9), (0, y(high + (top - high) * 0.34), -0.2), G)
                k.poly(dark, *[G(a, y(high + (top - high) * 0.34) + b, 0.27) for a, b in ((-0.24, 0.1), (0.24, 0.1), (0.24, 0.65), (0, 0.85), (-0.24, 0.65))])
                gablet(k, green, G, 0, 0.5, y(high + (top - high) * 0.34) + 0.85, y(high + (top - high) * 0.34) + 1.6, -0.5, 0.85, 0)
        k.pipe(green, [(x, y(top) - 0.2, z), (x, y(top) + 2.0, z)], 0.05, 4)
        k.box(green, (0.6, 0.25, 0.04), (x + 0.2, y(top) + 1.5, z))

    lodge(-5.2, 1.6, 11.3, 30.0, 3.4, 7.0)
    turret(-1.6, 20.8, 4.3, 4.0, 11.8)
    lodge(-8.0, 2.2, -23.6, -11.3, 3.8, 8.8, 3.0)
    turret(-1.0, -17.2, 3.6, 5.2, 12.8)
    k.box(stone, (1.1, 5.6, 1.5), (-5.0, y(5.2), -21.2))
    k.box(trim, (1.4, 0.4, 1.8), (-5.0, y(10.6), -21.2))
    for z in (-21.8, -13.0):
        G = Frame((0.9, 0, z), (0, 1), (1, 0))
        k.box(green, (1.1, 1.3, 1.2), (0, y(5.0), -0.5), G)
        k.poly(dark, G(-0.35, y(5.15), 0.12), G(0.35, y(5.15), 0.12), G(0.35, y(6.1), 0.12), G(-0.35, y(6.1), 0.12))
        gablet(k, green, G, 0, 0.75, y(6.3), y(7.2), -1.0, 1.15, 0)
    return k.node("greenwood-gate", reach=4.0, floor=0.5)
