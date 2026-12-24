"""The glass cube on Fifth Avenue's plaza at 59th Street, for City Drive (new-york.py makes it): nothing in it but its own glass, the round lift
and the stair that winds down round it to the hall below the pavement. No name and no sign on it.
Metres, y up, +x uptown along the avenue, +z to the right of that (toward the tower behind); from photos anyone may look at.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_midtown import y  # noqa: E402

SIDES = [((0, -1), (-1, 0)), ((1, 0), (0, -1)), ((0, 1), (1, 0)), ((-1, 0), (0, 1))]


def glass_cube():
    k = Kit()
    H, TALL, HOLE, DEEP = 4.88, 9.75, 3.7, 4.3
    clear, fin = mat("gc_clear", 0xBFDCE0, 0.04, 0.1, alpha=0.2), mat("gc_fin", 0x9CC7C8, 0.06, 0.1, alpha=0.34)
    edge, steel = mat("gc_edge", 0x5F918E, 0.2, 0.1), mat("gc_steel", 0xC6CBCD, 0.3, 0.7)
    stone, floor = mat("gc_stone", 0xB9B8B2, 0.8), mat("gc_floor_door_beam_w", 0xE8E2D2, 0.7)
    drum, tread = mat("gc_drum", 0xB9D3D6, 0.12, 0.25, alpha=0.6), mat("gc_tread_moon_beam_w", 0xD3E6E6, 0.3)
    wood, wall = mat("gc_wood", 0xB98A58, 0.7), mat("gc_wall_door_beam_w", 0xD9D6CC, 0.6, 0.1)
    # The four walls: three sheets to a side from the stone to the roof, a clear gap's width between them, and glass fins behind the joints.
    for i, (along, out) in enumerate(SIDES):
        F = Frame((out[0] * H, 0, out[1] * H), along, out)
        w = 2 * H / 3
        door = i == 1                                               # (Fifth Avenue's side.)
        for j in range(3):
            a, b = -H + w * j + 0.012, -H + w * (j + 1) - 0.012
            foot = 2.75 if door and j == 1 else 0.02
            k.poly(clear, F(a, y(foot), 0), F(b, y(foot), 0), F(b, y(TALL), 0), F(a, y(TALL), 0))
        for s in (-H, -w / 2, w / 2):                               # (The joints, and one corner of each side.)
            k.box(edge, (0.05, TALL, 0.05), (s, y(0), 0), F)
        k.box(edge, (2 * H, 0.05, 0.05), (0, y(TALL - 0.03), 0), F)
        k.box(edge, (2 * H, 0.04, 0.05), (0, y(0.0), 0), F)
        for s in (-w / 2, w / 2):
            k.poly(fin, F(s, y(0), -0.04), F(s, y(0), -0.52), F(s, y(TALL - 0.5), -0.52), F(s, y(TALL - 0.05), -0.04))
            k.box(edge, (0.035, TALL - 0.5, 0.03), (s, y(0), -0.53), F)
            for v in (1.6, 3.2, 4.8, 6.4, 8.0):                     # (The steel pucks that hold them.)
                k.pipe(steel, [F(s - 0.07, y(v), -0.3), F(s + 0.07, y(v), -0.3)], 0.06, 8)
        k.box(stone, (2 * H + 0.7, 0.06, 0.34), (0, y(0.0), 0.18), F)
    # Its roof: three by three sheets on a grid of glass beams.
    k.poly(clear, (-H, y(TALL), -H), (H, y(TALL), -H), (H, y(TALL), H), (-H, y(TALL), H))
    for s in (-2 * H / 6, 2 * H / 6):
        for F in (Frame((0, 0, 0), (1, 0), (0, 1)), Frame((0, 0, 0), (0, 1), (1, 0))):
            k.poly(fin, F(-H, y(TALL - 0.05), s), F(H, y(TALL - 0.05), s), F(H - 0.05, y(TALL - 0.55), s), F(-H + 0.05, y(TALL - 0.55), s))
            k.box(edge, (2 * H, 0.03, 0.035), (0, y(TALL - 0.57), s), F)
            k.box(edge, (2 * H, 0.03, 0.05), (0, y(TALL - 0.01), s), F)
            for t in (-2 * H / 6, 2 * H / 6):
                k.box(steel, (0.16, 0.34, 0.16), (t, y(TALL - 0.5), s), F)
    # The way in: two leaves of a glass door and a glass roof over the step.
    F = Frame((0, 0, -H), (1, 0), (0, -1))
    w = 2 * H / 3
    k.poly(clear, F(-w / 2, y(2.78), 0.0), F(w / 2, y(2.78), 0.0), F(w / 2, y(2.72), 1.5), F(-w / 2, y(2.72), 1.5))
    k.box(edge, (w, 0.05, 0.05), (0, y(2.72), 1.5), F)
    k.box(edge, (w, 0.07, 0.07), (0, y(2.74), 0), F)
    for s in (-w / 2, w / 2):
        k.box(edge, (0.05, 0.05, 1.5), (s, y(2.73), 0.75), F)
        k.poly(fin, F(s, y(2.75), 0.02), F(s, y(2.72), 1.45), F(s, y(2.4), 0.1), F(s, y(2.4), 0.02))
    for s in (-0.75, 0.75):
        k.pipe(steel, [F(s * 0.16, y(0.75), 0.06), F(s * 0.16, y(1.65), 0.06)], 0.025, 6)
    k.box(edge, (0.03, 2.7, 0.03), (0, y(0.02), 0), F)
    # Its floor: stone to the edge of the round well.
    n = 40
    outer = []
    for i in range(n):
        c, s = math.cos(TAU * i / n), math.sin(TAU * i / n)
        q = H / max(abs(c), abs(s))
        outer.append((c * q, y(0.05), s * q))
    ring = [(HOLE * math.cos(TAU * i / n), y(0.05), HOLE * math.sin(TAU * i / n)) for i in range(n)]
    low = [(p[0], y(-DEEP), p[2]) for p in ring]
    k.grid(stone, [outer, ring], closed=True)
    k.grid(wall, [ring, low], closed=True, angle=50)
    k.poly(floor, *low)
    # A rail of glass round the well but where the stair and the lift start.
    for i in range(n):
        if i in (28, 29, 30, 31, 32):
            continue
        a, b = ring[i], ring[(i + 1) % n]
        k.poly(fin, a, b, (b[0], y(1.1), b[2]), (a[0], y(1.1), a[2]))
        k.pipe(steel, [(a[0], y(1.12), a[2]), (b[0], y(1.12), b[2])], 0.025, 5)
    # The round lift in the middle: a drum of ribbed glass with a steel cap, up through the well, and a step across to it.
    k.turned(drum, [(1.28, y(-DEEP)), (1.28, y(2.5))], 28)
    for v in (-DEEP, -0.1, 2.44):
        k.turned(steel, [(1.24, y(v)), (1.33, y(v)), (1.33, y(v + 0.12)), (1.24, y(v + 0.12))], 28)
    k.turned(steel, [(0.0, y(2.58)), (1.33, y(2.52))], 28)
    for i in range(28):
        k.box(edge, (0.03, DEEP + 2.5, 0.03), (1.29 * math.cos(TAU * i / 28), y(-DEEP), 1.29 * math.sin(TAU * i / 28)))
    G = Frame((0, 0, 0), (1, 0), (0, -1))
    k.box(stone, (1.5, 0.14, HOLE - 1.2), (0, y(-0.1), 1.3 + (HOLE - 1.3) / 2), G)
    # The stair: glass steps once round the drum on their way down.
    m = 26
    for i in range(m):
        a0, a1 = -TAU * 0.19 + TAU * 0.92 * i / m, -TAU * 0.19 + TAU * 0.92 * (i + 1.12) / m
        v = -DEEP * (i + 1) / (m + 1)
        a, b = (1.5, 3.1)
        P = [(r * math.cos(t), r * math.sin(t)) for r, t in ((a, a0), (b, a0), (b, a1), (a, a1))]
        k.poly(tread, *[(p, y(v), q) for p, q in P])
        k.poly(tread, *[(p, y(v - 0.06), q) for p, q in P])
        k.poly(tread, (P[0][0], y(v), P[0][1]), (P[1][0], y(v), P[1][1]), (P[1][0], y(v - 0.06), P[1][1]), (P[0][0], y(v - 0.06), P[0][1]))
    for r in (1.5, 3.1):
        line = []
        for i in range(m + 1):
            t = -TAU * 0.19 + TAU * 0.92 * i / m
            line.append((r * math.cos(t), y(-DEEP * i / (m + 1)), r * math.sin(t)))
        for i in range(m):
            p, q = line[i], line[i + 1]
            k.poly(fin, p, q, (q[0], q[1] + 0.95, q[2]), (p[0], p[1] + 0.95, p[2]))
        k.pipe(steel, [(p[0], p[1] + 0.97, p[2]) for p in line], 0.025, 5)
    # A few long tables of pale wood down there.
    for x, z in ((2.4, 2.2), (-2.5, 2.1), (-2.6, -1.8)):
        k.box(wood, (0.9, 0.08, 0.5), (x, y(-DEEP + 0.9), z))
        for e in (-0.38, 0.38):
            k.box(wood, (0.08, 0.9, 0.4), (x + e, y(-DEEP), z))
    # Round it on the plaza: low bollards of steel, and the plaza's own two steps toward the avenue.
    for i in range(7):
        k.pipe(steel, [(mix(-7.6, 7.6, i / 6), y(0), -7.4), (mix(-7.6, 7.6, i / 6), y(0.8), -7.4)], 0.07, 8)
    return k.node("glass-cube", 3.0, 0.62, 12, broad=True)
