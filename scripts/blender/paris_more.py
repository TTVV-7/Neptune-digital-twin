"""More of Paris for City Drive, as paris.py: the Pompidou Centre, the Moulin Rouge, the Sainte-Chapelle, the Tour
Saint-Jacques, the Montparnasse tower, the Carrousel arch, the Hôtel de Ville, the Orsay museum, Saint-Sulpice, the
Palais de Chaillot and the Institut de France.
  python paris_more.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import fence, level, ribbon, run  # noqa: E402
from europe_more import lancet, spire  # noqa: E402
from europe_west import block, bowed, off, sides, top  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import gable, ledge, light, slated, spike, upright  # noqa: E402
from mason import TAU, Kit, Frame, around, mix  # noqa: E402
from paris import SIDES, disc, facing, pinnacle, rail, rose, statue, temple_front  # noqa: E402
from rome import flat, giant, horse, letters, person, triumphal, window  # noqa: E402


def between(a, b, side=1):
    """The frame of a wall from a to b ( x, z ), looking to one side of that line, and half its length."""
    (x0, z0), (x1, z1) = a, b
    w = math.hypot(x1 - x0, z1 - z0)
    return facing((x0 + x1) / 2, (z0 + z1) / 2, side * (z1 - z0) / w, -side * (x1 - x0) / w), w / 2


def stepped(pts, step):
    """A run of points, evenly spaced along a line of them."""
    long = [0.0]
    for a, b in zip(pts, pts[1:]):
        long.append(long[-1] + math.dist(a, b))
    n = max(1, round(long[-1] / step))
    out = []
    for i in range(n + 1):
        t = long[-1] * i / n
        j = next(j for j in range(len(pts) - 1) if t <= long[j + 1] + 1e-6)
        u = (t - long[j]) / (long[j + 1] - long[j])
        out.append((mix(pts[j][0], pts[j + 1][0], u), mix(pts[j][1], pts[j + 1][1], u)))
    return out


# --------------------------------------------------------------------- Centre Pompidou

def centre_pompidou():
    # -z is the side on the square, with the moving stairs climbing it in their glass tube; +z, on Rue
    # Beaubourg, has the pipes: blue for air, green for water, yellow for power, red for the lifts.
    k = Kit()
    rnd = random.Random(7)
    white, pane, dark = mat("cp_white", 0xE4E7E7, 0.5, 0.15), mat("cp_pane", 0x4E6672, 0.16, 0.4), mat("cp_dark", 0x33393C, 0.8)
    blue, green, yellow, red = mat("cp_blue", 0x2E6DB4, 0.45), mat("cp_green", 0x2C8C54, 0.45), mat("cp_yellow", 0xE9B62A, 0.45), mat("cp_red", 0xC62F28, 0.45)
    tube, deck = mat("cp_tube", 0xA9C4CC, 0.1, 0.3), mat("cp_deck", 0x9AA09E, 0.9)
    X, H, n, S = 83.2, 42.0, 13, 7.0
    bay = 2 * X / n
    block(k, dark, -X + 1, X - 1, -21, 21, H - 0.6)
    for way in (-1, 1):
        F = facing(0, way * 22, 0, way)
        k.facade(white, pane, F, -X, X, 0.3, H, n * 4, 6, (0.05, 0.11), 0.3)
        G = facing(way * X, 0, way, 0)
        k.facade(white, pane, G, -22, 22, 0.3, H, 14, 6, (0.05, 0.11), 0.3)
        # The end walls' great crosses.
        for f in range(3):
            for e in (-1, 1):
                k.pipe(white, [G(-22 * e, f * 2 * S, 0.7), G(22 * e, (f + 1) * 2 * S, 0.7)], 0.16, 4, caps=False)
        for q in (-22, 22):
            k.pipe(white, [G(q, 0, 0.7), G(q, H + 0.6, 0.7)], 0.42, 8)
        for f in range(1, 7):
            ledge(k, white, G, -22, 22, f * S - 1.1, 1.0, 0, 0.8)
        for i in range(n + 1):
            s = -X + i * bay
            k.pipe(white, [F(s, 0, 1.5), F(s, H + 0.4, 1.5)], 0.43, 8)
            k.pipe(white, [F(s, 0, 7.0), F(s, H, 7.0)], 0.1, 4, caps=False)
            for f in range(1, 7):
                # (The cast arms that hold the floors: thick at the column, thin at the end.)
                y = f * S - 0.7
                k.add(white, [F(s + a, y + b, d) for d, h in ((0, 0.5), (1.5, 0.62), (7.0, 0.16)) for a, b in ((-0.16, -h), (0.16, -h), (0.16, h), (-0.16, h))],
                      [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (5, 6, 10, 9), (6, 7, 11, 10), (7, 4, 8, 11)], 20)
        for f in range(1, 7):
            ledge(k, white, F, -X, X, f * S - 1.2, 1.0, 0, 0.3)
            k.pipe(white, [F(-X, f * S - 0.7, 7.0), F(X, f * S - 0.7, 7.0)], 0.12, 4)
        for i in range(n):
            for f in range(3):
                a, b = -X + i * bay, -X + (i + 1) * bay
                for p, q in ((a, b), (b, a)):
                    k.pipe(white, [F(p, f * 2 * S, 7.0), F(q, (f + 1) * 2 * S, 7.0)], 0.055, 3, caps=False)
    # The walks along the front at every floor, then the stairs: up seven metres, along, up again.
    F = facing(0, -22, 0, -1)
    for f in range(1, 6):
        k.box(deck, (2 * X, 0.22, 3.2), (0, f * S - 0.5, 4.6), F)
        for d in (3.0, 6.2):
            k.pipe(white, [F(-X, f * S + 0.75, d), F(X, f * S + 0.75, d)], 0.05, 3, caps=False)
    path, s, y = [(73.0, 2.6)], 73.0, 2.6
    for f in range(5):
        path += [(s - 5.4, y), (s - 21.4, y + S + (0.7 if f == 0 else 0))]
        s, y = s - 21.4, y + S + (0.7 if f == 0 else 0)
        s -= 1.6
        path.append((s, y))
    path += [(-79.0, y)]
    d, r = 8.4, 1.75
    ring = lambda s, y, q, a: F(s, y + math.sin(a) * q, d + math.cos(a) * q)  # noqa: E731
    k.grid(tube, [[ring(s, y, r, -0.35 + (math.pi + 0.7) * j / 9) for j in range(10)] for s, y in path], angle=60)
    k.grid(red, [[ring(s, y, r + 0.02, math.pi + 0.3 + (math.pi - 0.6) * j / 5) for j in range(6)] for s, y in path], angle=60)
    k.grid(white, [[ring(s, y, r + 0.05, a) for a in (-0.42, -0.3)] for s, y in path], angle=20)
    k.grid(white, [[ring(s, y, r + 0.05, math.pi + a) for a in (0.42, 0.3)] for s, y in path], angle=20)
    for (a, b), (p, q) in zip(path, path[1:]):
        m = max(1, round(abs(p - a) / 2.1))
        for i in range(m):
            s, y = mix(a, p, i / m), mix(b, q, i / m)
            k.grid(white, [[ring(s + e, y, r + 0.07, TAU * j / 12) for j in range(12)] for e in (-0.09, 0.09)], True, 20)
    k.grid(white, [[ring(s, y, r + 0.07, TAU * j / 12) for j in range(12)] for s, y in ((path[-1][0], path[-1][1]), (path[-1][0] - 0.3, path[-1][1]))], True, 20, True)
    # The long sign over the ground floor, and what stands on the square: the air shafts, like a ship's.
    for i in range(3):
        k.box(mat(f"cp_flag{i}", (0xE6E2D6, 0xC9463C, 0x3C6FA6)[i], 0.7), (7.0, 13.0, 0.2), (-30 + i * 11, 15.6, 7.4), F)
    for x, z, h, a in ((-68, -36, 5.6, 0), (-60, -39, 6.6, 0.5), (-72, -43, 7.0, -0.4), (60, -40, 5.2, 0.3)):
        c, q = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2)
        k.pipe(white, [(x, 0, z), (x, h - 1.6, z), (x + c * 0.4, h - 0.5, z + q * 0.4), (x + c * 1.4, h, z + q * 1.4)], [0.85, 0.85, 0.9, 1.0], 12, caps=False)
        k.pipe(white, [(x + c * 1.4, h, z + q * 1.4), (x + c * 2.4, h + 0.1, z + q * 2.4), (x + c * 3.0, h + 0.15, z + q * 3.0)], [1.0, 1.3, 1.75], 12, caps=False)
        k.pipe(dark, [(x + c * 1.7, h, z + q * 1.7), (x + c * 1.8, h, z + q * 1.8)], 1.05, 12)
    # Rue Beaubourg's side: every bay its own bundle.
    B = facing(0, 22, 0, 1)
    for i in range(n):
        s = -X + (i + 0.5) * bay
        kind = "lift" if i in (2, 6, 10) else ("air", "mixed", "air", "power")[i % 4]
        if kind == "lift":
            k.box(red, (6.0, H + 3.2, 3.4), (s, 0.4, 5.2), B)
            for y in range(1, 7):
                k.box(white, (6.2, 0.4, 3.6), (s, y * S - 0.6, 5.2), B)
            k.box(pane, (3.4, 4.2, 0.2), (s, 0.6, 6.95), B)
            for e in (-1, 1):
                k.pipe(yellow, [B(s + e * 4.3, 0.4, 5.0), B(s + e * 4.3, H - 1, 5.0)], 0.3, 6)
        elif kind == "air":
            for j, q in enumerate((-4.4, -1.6, 1.4, 4.4)):
                y0, y1 = (0.6, 7.6, 3.6, 0.6)[j], H + rnd.choice((1.6, 2.6, 3.4))
                k.pipe(blue, [B(s + q, y0, 5.0), B(s + q, y1, 5.0)], 1.12, 12)
                for y in range(1, 7):
                    if y * S > y0 + 1:
                        k.pipe(white, [B(s + q, y * S - 0.8, 5.0), B(s + q, y * S - 0.4, 5.0)], 1.2, 12)
                if j == 1:
                    k.pipe(blue, [B(s + q, y0 + 1, 5.0), B(s + q, y0, 4.6), B(s + q, y0 - 0.4, 0.2)], 1.05, 10)
        elif kind == "mixed":
            for q in (-4.8, -3.6):
                k.pipe(green, [B(s + q, 0.4, 4.6), B(s + q, H + 1.4, 4.6)], 0.46, 8)
            for f in range(1, 6):
                k.pipe(green, [B(s - 3.6, f * S + 1.0, 4.6), B(s + 1.5, f * S + 1.0, 4.6), B(s + 1.5, f * S + 1.0, 0.2)], 0.3, 6)
            for q in (2.0, 4.6):
                k.pipe(blue, [B(s + q, 0.6, 5.2), B(s + q, H + 2.4, 5.2)], 1.12, 12)
        else:
            for f in range(6):
                k.box(yellow, (3.4, 4.6, 1.6), (s - 3.2, f * S + 0.8, 4.4), B)
                k.box(yellow, (2.2, 3.4, 1.4), (s + 0.4, f * S + 1.4, 4.4), B)
            for q in (2.4, 3.3, 4.2, 5.1):
                k.pipe(yellow if q < 4 else green, [B(s + q, 0.4, 4.6), B(s + q, H + 0.6, 4.6)], 0.26, 6)
    # The roof: its fans and coolers, and the lifts' heads.
    top(k, deck, -X, X, -22.4, 22.4, H + 0.05)
    for way in (-1, 1):
        rail(k, white, facing(0, way * 22.3, 0, way), -X, X, H, 1.2, 0, 3.2)
    for x in (-66, -34, 2, 36, 62):
        k.box(white, (15, 4.4, 9), (x, H, 9))
        for q in (-4.4, 0, 4.4):
            k.turned(blue, [(1.9, H + 4.4), (1.9, H + 6.4), (1.5, H + 6.8), (1.5, H + 6.2), (0.01, H + 6.2)], 14, (x + q, 0, 9))
        k.pipe(blue, [(x + 9, H + 0.4, 6), (x + 9, H + 2.6, 8), (x + 9, H + 2.8, 14), (x + 9, H + 0.4, 18)], 1.0, 10)
    k.box(pane, (52, 5.2, 12), (-34, H, -13))
    k.box(white, (53, 0.5, 13), (-34, H + 5.2, -13))
    return k.node("centre-pompidou", 7.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ Moulin Rouge

HALL = [(10, -3), (-14, 5), (-9, 20), (-25, 26), (-3, 72), (1, 73), (4, 76), (7, 80), (1, 83), (4, 88), (24, 81), (21, 74), (69, 49), (51, 22), (30, 33), (14, -5)]


def moulin_rouge():
    # +x is Boulevard de Clichy. HALL: the block behind it, metres east and north of the street door.
    k = Kit()
    a = math.radians(198.4)
    own = [((e + 2) * math.sin(a) + (n - 1) * math.cos(a), (e + 2) * math.cos(a) - (n - 1) * math.sin(a)) for e, n in HALL]
    red, cream, dark = mat("mr_red", 0xB01F1C, 0.6), mat("mr_cream", 0xE2D2B0, 0.9), mat("mr_dark", 0x33201C, 0.85)
    pane = mat("mr_pane", 0x3A3230, 0.2, 0.3)
    bulb, glow = mat("mr_bulb", 0xFFE2A0, 0.5, 0, 0xFFC860, 2.2), mat("mr_glow", 0xFF6A50, 0.5, 0, 0xFF3A24, 1.6)
    roof, gold, grey = mat("mr_roof", 0x6E6A66, 0.9), mat("mr_gold", 0xD9A53C, 0.4, 0.4), mat("mr_wall", 0xC9BBA0, 0.93)
    for p, q in zip(own, own[1:] + own[:1]):
        F, half = between(p, q, -1)
        k.poly(grey, F(-half, 0), F(half, 0), F(half, 9.66), F(-half, 9.66))
        if half > 6 and abs(F(0, 0, 0)[0]) > 4:
            for i in range(int(half / 2)):
                light(k, cream, F, -half + (i + 0.5) * 2 * half / int(half / 2), 5.4, 8.2, 0.7, 0.12, pane, cream, 0.2)
    k.poly(roof, *[(x, 9.66, z) for x, z in own])
    for x, z, w, l in ((-30, -8, 16, 22), (-54, -20, 20, 18)):
        k.box(roof, (w, 4.4, l), (x, 9.6, z))
    # The house on the street: low, red and lit, a row of doors under a canopy hung with lamps.
    zc = -2.2
    F, W = facing(0.7, zc, 1, 0), 14.9
    block(k, cream, -11, 0.6, zc - W, zc + W, 9.6)
    k.poly(red, F(-W, 0, 0.02), F(W, 0, 0.02), F(W, 4.8, 0.02), F(-W, 4.8, 0.02))
    for i in range(7):
        s = -W + (i + 0.5) * 2 * W / 7
        if 1 < i < 5:
            k.box(pane, (2.6, 3.2, 0.14), (s, 0.2, 0.1), F)
            for e in (-1.4, 0, 1.4):
                k.box(gold, (0.14, 3.3, 0.24), (s + e, 0.2, 0.12), F)
        else:
            # (What's on tonight, in frames.)
            k.box(gold, (2.5, 3.3, 0.16), (s, 0.6, 0.08), F)
            k.box(mat(f"mr_bill{i % 3}", (0xE9C25A, 0x2F5D8C, 0xD8D0BE)[i % 3], 0.6), (2.1, 2.9, 0.1), (s, 0.8, 0.18), F)
            k.poly(red, *disc(F, 0.62, 0.25, s, 2.6, 12))
            k.add(dark, [F(s - 0.6, 1.0, 0.26), F(s + 0.6, 1.0, 0.26), F(s + 0.12, 2.3, 0.26), F(s - 0.12, 2.3, 0.26)], [(0, 1, 2, 3)])
    k.box(red, (2 * W + 0.6, 1.25, 3.4), (0, 4.4, 1.8), F)
    k.box(gold, (2 * W + 0.7, 0.16, 3.5), (0, 5.62, 1.8), F)
    k.box(gold, (2 * W + 0.7, 0.16, 3.5), (0, 4.3, 1.8), F)
    for i in range(44):
        s = -W + (i + 0.5) * 2 * W / 44
        k.box(bulb, (0.2, 0.2, 0.12), (s, 5.32, 3.54), F)
        k.box(bulb, (0.2, 0.2, 0.12), (s, 4.55, 3.54), F)
        if i % 3 == 1:
            k.box(bulb, (0.24, 0.1, 0.24), (s, 4.24, 1.0 + (i % 2) * 1.4), F)
    for s in (-W + 0.3, W - 0.3):
        for i in range(4):
            k.box(bulb, (0.12, 0.2, 0.2), (s + math.copysign(0.62, s), 5.0, 0.6 + i * 0.9), F)
    # (The upper floor: tall lit windows between gilded posts, a rail before them.)
    for i in range(7):
        s = -W + (i + 0.5) * 2 * W / 7
        bowed(k, glow if i in (2, 3, 4) else pane, red, F, s, 6.0, 8.7, 0.85, 0.16)
    for i in range(8):
        k.box(red, (0.4, 3.9, 0.3), (-W + i * 2 * W / 7, 5.7, 0.12), F)
    k.cornice(red, F, -W, W, [(0, 9.0), (0.5, 9.3), (0.6, 9.8), (0, 9.9)])
    for i in range(36):
        k.box(bulb, (0.2, 0.2, 0.12), (-W + (i + 0.5) * 2 * W / 36, 9.4, 0.62), F)
    rail(k, red, F, -W, W, 9.8, 1.0, -0.2, 0.6)
    top(k, roof, -11, 0.7, zc - W, zc + W, 9.7)
    # The mill: a round red tower on the roof, its cap, its four sails edged with lamps.
    cx = -5.2
    k.turned(red, [(3.9, 9.7), (3.9, 10.4), (3.7, 10.5), (2.75, 19.2)], 16, (cx, 0, zc), angle=30)
    for i in range(16):
        c, s = math.cos(TAU * i / 16), math.sin(TAU * i / 16)
        k.pipe(dark, [(cx + c * 3.74, 10.5, zc + s * 3.74), (cx + c * 2.78, 19.2, zc + s * 2.78)], 0.07, 3, caps=False)
    for r, y in ((3.66, 11.6), (3.36, 14.2), (3.06, 16.8)):
        k.turned(gold, [(r, y - 0.1), (r + 0.1, y), (r, y + 0.1)], 16, (cx, 0, zc))
        for i in range(24):
            k.box(bulb, (0.17, 0.17, 0.1), (0, y - 0.08, 0.1), around(TAU * i / 24, r, 0, cx, zc))
    for t in (-0.8, 0, 0.8):
        q = around(t, 3.2, 0, cx, zc)
        k.box(cream, (1.3, 1.9, 0.16), (0, 12.1, 0.2), q)
        k.box(glow, (1.0, 1.6, 0.16), (0, 12.25, 0.26), q)
    k.turned(cream, [(2.75, 19.2), (3.3, 19.4), (3.3, 19.8), (2.9, 20.0)], 16, (cx, 0, zc))
    k.turned(red, [(3.0, 20.0), (2.8, 21.2), (2.0, 22.6), (0.9, 23.5), (0.05, 23.9)], 16, (cx, 0, zc), angle=60)
    k.pipe(gold, [(cx, 23.8, zc), (cx, 25.6, zc)], 0.07, 4)
    k.ball(gold, 0.24, (cx, 24.6, zc), segs=8, rings=5)
    hub, y = cx + 4.6, 20.2
    k.pipe(dark, [(cx + 1.5, y, zc), (hub, y, zc)], 0.34, 8)
    G = Frame((hub, y, zc), (0, 1), (1, 0))
    k.pipe(gold, [G(0, 0, 0), G(0, 0, 0.35)], 0.75, 12)
    k.poly(glow, *disc(G, 0.5, 0.38, 0, 0, 12))
    for i in range(4):
        t = math.radians(38) + TAU * i / 4
        c, s = math.cos(t), math.sin(t)
        P = lambda u, v, d=0.0: G(c * u - s * v, s * u + c * v, d)  # noqa: E731,B023
        k.pipe(red, [P(0, 0), P(9.2, 0)], [0.24, 0.13], 5)
        for v in (0.35, 2.3):
            k.pipe(red, [P(1.9, v), P(9.0, v)], 0.09, 4)
        for j in range(10):
            u = 1.9 + 7.1 * j / 9
            k.pipe(red, [P(u, 0), P(u, 2.3)], 0.06, 4, caps=False)
        k.poly(mat("mr_sail", 0x8E1614, 0.7), P(1.9, 0.35, -0.08), P(9.0, 0.35, -0.08), P(9.0, 2.3, -0.08), P(1.9, 2.3, -0.08))
        for j in range(16):
            u = 1.7 + 7.4 * j / 15
            for v in (0.0, 2.35):
                q = P(u, v, 0.2)
                k.box(bulb, (0.12, 0.2, 0.2), (q[0], q[1] - 0.1, q[2]))
        for v in (0.6, 1.2, 1.8):
            q = P(9.1, v, 0.2)
            k.box(bulb, (0.12, 0.2, 0.2), (q[0], q[1] - 0.1, q[2]))
    return k.node("moulin-rouge", 3.0, 0.55, 12)


# --------------------------------------------------------------------- Sainte-Chapelle

def sainte_chapelle():
    # -z is its porch and rose window, +z the round end; the spire a little behind the middle.
    k = Kit()
    stone, trim, slate = mat("sc_stone", 0xD8CDB4, 0.9), mat("sc_trim", 0xE6DDC6, 0.86), mat("sc_slate", 0x59646C, 0.75)
    lead, gold, pane = mat("sc_lead", 0x4E565C, 0.6, 0.2), mat("sc_gold", 0xDCB04A, 0.35, 0.5), mat("sc_pane", 0x39466E, 0.18, 0.25)
    ruby, dark = mat("sc_ruby", 0x7C2C3A, 0.2, 0.25), mat("sc_dark", 0x2A2726, 0.9)
    W, Z0, Z1, H = 7.6, -20.4, 14.0, 28.0

    def bay(F, half):
        # The low chapel's round window under a gable of its own, then fifteen metres of glass.
        k.poly(stone, F(-half, 0), F(half, 0), F(half, 11.4), F(-half, 11.4))
        k.poly(pane, *disc(F, min(1.35, half * 0.6), 0.1, 0, 6.6, 16))
        k.grid(trim, [disc(F, min(1.35, half * 0.6) * q, d, 0, 6.6, 16) for q, d in ((1.18, 0), (1.18, 0.3), (1.0, 0.3), (0.96, 0.1))], True, 30)
        for i in range(6):
            a = TAU * i / 6
            k.pipe(trim, [F(0, 6.6, 0.14), F(math.cos(a) * min(1.35, half * 0.6), 6.6 + math.sin(a) * min(1.35, half * 0.6), 0.14)], 0.06, 3, caps=False)
        k.cornice(trim, F, -half, half, [(0, 9.8), (0.4, 10.1), (0.4, 10.6), (0, 10.8)], False)
        lancet(k, stone, trim, pane, F, 0, 11.4, H, half * 0.72, 2 * half, 0.9, 3 if half > 2 else 1, 0.35)
        for i in range(7):
            y = 13.6 + i * 1.55
            for s in ((-0.54, -0.18, 0.18, 0.54) if half > 2 else (-0.36, 0.36)):
                q = s * half * 0.72 * 1.36
                k.poly(ruby, *disc(F, half * 0.105, -0.84, q, y, 8))
            k.box(trim, (half * 1.44, 0.07, 0.1), (0, y + 0.72, -0.78), F)
        # (The gable over the window's head, up past the roof's foot.)
        g = half * 0.92
        for e in (-1, 1):
            k.pipe(trim, [F(e * g, H - 3.0, 0.3), F(0, H + 3.4, 0.3)], 0.2, 4)
            for j in range(1, 5):
                k.ball(trim, 0.2, F(e * g * (1 - j / 5), H - 3.0 + 6.4 * j / 5 + 0.25, 0.3), segs=5, rings=4)
        k.poly(trim, F(-g * 0.45, H + 0.2, 0.24), F(g * 0.45, H + 0.2, 0.24), F(0, H + 3.3, 0.24))
        k.pipe(trim, [F(0, H + 3.2, 0.3), F(0, H + 4.5, 0.3)], [0.14, 0.05], 5)
        ledge(k, trim, F, -half, half, H, 0.5, 0, 0.4)
        rail(k, trim, F, -half, half, H + 0.5, 1.3, 0.2, 0.55)

    def buttress(F, s):
        for y0, y1, d in ((0, 11, 2.7), (11, 21, 2.2), (21, H, 1.7)):
            k.box(stone, (1.25, y1 - y0, d), (s, y0, d / 2), F)
            k.add(trim, [F(s - 0.68, y1 - 0.2, 0), F(s + 0.68, y1 - 0.2, 0), F(s + 0.68, y1 - 0.2, d + 0.1), F(s - 0.68, y1 - 0.2, d + 0.1), F(s - 0.68, y1 + 1.2, 0), F(s + 0.68, y1 + 1.2, 0)],
                  [(0, 1, 2, 3), (2, 3, 4, 5), (0, 3, 4), (1, 2, 5)], 20)
        pinnacle(k, trim, F, s, H, 0.85, 1.0, 7.6)
        k.pipe(trim, [F(s, H - 0.6, 1.7), F(s, H - 0.3, 2.9)], [0.2, 0.1], 5)

    n = 4
    w = (Z1 - Z0 - 1.5) / n
    for e in (-1, 1):
        for i in range(n):
            bay(facing(e * W, Z0 + 1.5 + (i + 0.5) * w, e, 0), w / 2)
        F = facing(e * W, 0, e, 0)
        for i in range(n + 1):
            buttress(F, e * (Z0 + 1.5 + i * w) if i else e * (Z0 + 2.2))
    # The round end: seven sides of it.
    pts = [(W * math.cos(math.pi * i / 7), Z1 + W * math.sin(math.pi * i / 7) * 0.98) for i in range(8)]
    for p, q in zip(pts, pts[1:]):
        F, half = between(p, q, 1)
        bay(F, half)
    for i in range(1, 7):
        a = math.pi * i / 7
        buttress(around(a, W, 0, 0, Z1), 0)
    # The roof, steep and slated, a crest along it, an angel at the round end.
    R = 41.5
    k.poly(slate, (W, H + 0.4, Z0 + 1), (W, H + 0.4, Z1), (0, R, Z1), (0, R, Z0 + 1))
    k.poly(slate, (-W, H + 0.4, Z0 + 1), (-W, H + 0.4, Z1), (0, R, Z1), (0, R, Z0 + 1))
    for p, q in zip(pts, pts[1:]):
        k.poly(slate, (p[0], H + 0.4, p[1]), (q[0], H + 0.4, q[1]), (0, R, Z1))
    for i in range(44):
        z = mix(Z0 + 1.4, Z1 - 0.2, i / 43)
        k.box(gold, (0.12, 0.85, 0.3), (0, R - 0.1, z), None, 0.4)
    statue(k, lead, (0, R, Z1), 3.4, math.pi / 2, True)
    # The west front: an open porch two storeys high, the rose, and a gable between two turrets.
    F = facing(0, Z0, 0, -1)
    for y0, y1, r in ((0, 8.6, 2.5), (9.0, 19.0, 2.5)):
        for s, half, r in ((0, 3.3, 2.3), (-5.2, 1.9, 1.2), (5.2, 1.9, 1.2)):
            k.arch(stone, off(F, 3.2), s - half, s + half, y0, y1, s, r, y1 - r * 1.75 - 1.0, y0, 0.9, 10, (0.4, 0.25), None, True, None, 1.6)
        for e in (-1, 1):
            S = facing(-e * 7.1, Z0 - 1.6, -e, 0)
            k.arch(stone, S, -1.6, 1.6, y0, y1, 0, 1.0, y1 - 3.0, y0, 0.8, 8, (0.25, 0.2), None, True, None, 1.6)
        k.box(stone, (14.2, 0.5, 3.4), (0, y1, 1.6), F)
        rail(k, trim, F, -7.1, 7.1, y1 + 0.5, 1.2, 3.1, 0.5)
        k.poly(dark, F(-1.7, y0 + 0.4, 0.1), F(1.7, y0 + 0.4, 0.1), F(1.7, y1 - 3.6, 0.1), F(0, y1 - 1.8, 0.1), F(-1.7, y1 - 3.6, 0.1))
        k.box(trim, (0.35, y1 - y0 - 3.4, 0.3), (0, y0 + 0.4, 0.25), F)
        for e in (-1, 1):
            k.box(trim, (0.5, y1 - y0 - 4, 0.5), (e * 2.0, y0 + 0.4, 0.3), F)
            person(k, trim, F(e * 2.6, y0 + 1.0, 0.5), 2.0)
    k.poly(stone, F(-W, 0), F(W, 0), F(W, H), F(-W, H))
    rose(k, off(F, 0.1), trim, pane, 4.3, 25.6, 0, 12, 28)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        k.poly(ruby, *disc(F, 0.62, 0.3, math.cos(a) * 3.2, 25.6 + math.sin(a) * 3.2, 8))
    ledge(k, trim, F, -W, W, 30.6, 0.5, 0, 0.5)
    rail(k, trim, F, -W, W, 31.0, 1.1, 0.4, 0.5)
    k.poly(stone, F(-W, H, 0), F(W, H, 0), F(W * 0.86, 31, 0), F(0, R + 1.6, 0), F(-W * 0.86, 31, 0))
    k.poly(stone, F(-W, H, -1), F(W, H, -1), F(W * 0.86, 31, -1), F(0, R + 1.6, -1), F(-W * 0.86, 31, -1))
    for e in (-1, 1):
        k.pipe(trim, [F(e * W * 0.86, 31, -0.4), F(0, R + 1.7, -0.4)], 0.4, 4)
        for j in range(1, 8):
            k.ball(trim, 0.28, F(e * W * 0.86 * (1 - j / 8), 31 + (R - 29.4) * j / 8 + 0.4, -0.4), segs=5, rings=4)
    rose(k, F, trim, dark, 1.5, 34.6, 0, 6, 16)
    for e in (-1, 1):
        x, z = e * (W + 0.7), Z0 + 0.6
        k.turned(stone, [(1.75, 0), (1.75, 33)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, 1.62, 0, x, z)
            k.poly(dark, G(-0.32, 33.6, 0.02), G(0.32, 33.6, 0.02), G(0.32, 36.6, 0.02), G(0, 37.3, 0.02), G(-0.32, 36.6, 0.02))
        k.turned(stone, [(1.75, 33), (2.0, 33.2), (2.0, 33.5), (1.6, 33.6), (1.6, 37.6), (1.95, 37.8), (1.95, 38.3), (1.5, 38.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for y in (10, 20, 27):
            k.turned(trim, [(1.75, y), (1.95, y + 0.2), (1.95, y + 0.5), (1.75, y + 0.7)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        spire(k, trim, trim, x, z, 1.5, 38.4, 48.4, 8, True, 5, None, trim)
    # The spire: cedar and lead, saints round its foot, then thirty metres of needle.
    z = 5.5
    k.turned(lead, [(2.2, R - 5), (2.2, 42.6)], 8, (0, 0, z), turn=math.pi / 8, angle=20)
    for y0, y1, r in ((42.6, 47.2, 1.95), (47.8, 52.0, 1.55)):
        for i in range(8):
            a = TAU * i / 8
            q = (math.cos(a) * r, z + math.sin(a) * r)
            k.box(lead, (0.34, y1 - y0, 0.34), (q[0], y0, q[1]))
            k.pipe(lead, [(q[0], y1 - 1.2, q[1]), (math.cos(a + TAU / 16) * r * 0.93, y1 - 0.2, z + math.sin(a + TAU / 16) * r * 0.93), (math.cos(a + TAU / 8) * r, y1 - 1.2, z + math.sin(a + TAU / 8) * r)], 0.12, 4, caps=False)
            if y0 < 45:
                spike(k, lead, around(a, 2.4, 0, 0, z), 0, 42.6, 0, 0.42, 5.4)
                person(k, lead, (math.cos(a + TAU / 16) * 2.7, 41.8, z + math.sin(a + TAU / 16) * 2.7), 2.0, 5)
            gable(k, lead, around(a + TAU / 16, r * 0.92, 0, 0, z), 0, y1 - 0.2, r * 0.36, 2.0, 0.2)
        k.turned(lead, [(r * 0.8, y1), (r * 1.12, y1), (r * 1.12, y1 + 0.5), (r * 0.8, y1 + 0.6)], 8, (0, 0, z), turn=math.pi / 8, angle=20)
        k.turned(dark, [(r * 0.45, y0), (r * 0.45, y1)], 6, (0, 0, z))
    spire(k, lead, gold, 0, z, 1.4, 52.4, 72.0, 8, True, 9, None, gold)
    k.box(gold, (0.14, 2.6, 0.14), (0, 72, z))
    k.box(gold, (1.3, 0.14, 0.14), (0, 73.6, z))
    return k.node("sainte-chapelle", 4.0, 0.5, 12)


# -------------------------------------------------------------------- Tour Saint-Jacques

def tour_saint_jacques():
    k = Kit()
    stone, trim, dark = mat("sj_stone", 0xDDD0B4, 0.9), mat("sj_trim", 0xE9DFC8, 0.86), mat("sj_dark", 0x2E2A27, 0.92)
    lead = mat("sj_lead", 0x7C8284, 0.7, 0.1)
    W, H = 5.0, 50.0
    # A foot of steps and an open hall under it, a stone figure standing in there.
    for i in range(5):
        k.box(trim, (15.6 - i * 0.7, 0.24, 15.6 - i * 0.7), (0, i * 0.24, 0))
    person(k, trim, (0, 2.6, 0), 2.6, 8)
    k.box(trim, (1.4, 1.5, 1.4), (0, 1.1, 0))
    k.box(stone, (2 * W, 0.6, 2 * W), (0, 11.8, 0))
    block(k, dark, -W + 0.9, W - 0.9, -W + 0.9, W - 0.9, H - 1, 12)
    for ax, az in SIDES:
        F = facing(ax * W, az * W, ax, az)
        k.arch(stone, F, -W, W, 1.2, 12.4, 0, 2.4, 6.0, 1.2, 1.5, 12, (0.5, 0.35), None, True, None, 1.35)
        for e in (-1, 1):
            k.pipe(trim, [F(e * 2.9, 6.4, 0.35), F(0, 12.0, 0.35)], 0.2, 4)
        # Blind tracery and saints under their canopies, then the belfry's two tall openings.
        k.poly(stone, F(-W, 12.4), F(W, 12.4), F(W, 27), F(-W, 27))
        for s in (-1.9, 1.9):
            lancet(k, stone, trim, dark, F, s, 27, 45.4, 1.15, W, 1.2, 1, 0.3)
            for y in range(8):
                k.box(lead, (2.3, 0.16, 0.7), (s, 29.8 + y * 1.35, -0.7), F)
            for y0, y1 in ((14.0, 24.6),):
                k.poly(dark, F(s - 0.95, y0, 0.04), F(s + 0.95, y0, 0.04), F(s + 0.95, y1 - 1.6, 0.04), F(s, y1, 0.04), F(s - 0.95, y1 - 1.6, 0.04))
                for q in (-0.95, 0, 0.95):
                    upright(k, trim, F, s + q, y0 - 0.4, y1 - 0.8, 0.2, 0, 0.3)
                for q in (17.6, 21.2):
                    ledge(k, trim, F, s - 0.95, s + 0.95, q, 0.24, 0, 0.24)
                for e in (-1, 1):
                    k.pipe(trim, [F(s + e * 1.2, y1 - 2.0, 0.3), F(s, y1 + 1.4, 0.3)], 0.14, 4)
        for y in (12.4, 25.8, 45.6):
            k.cornice(trim, F, -W, W, [(0, y), (0.55, y + 0.3), (0.55, y + 0.75), (0, y + 0.95)], False)
        for s in (-3.55, 0, 3.55):
            if s:
                person(k, trim, F(s, 15.6, 0.7), 2.3, 6)
                k.box(trim, (1.1, 0.5, 1.1), (s, 15.1, 0.6), F)
                spike(k, trim, F, s, 18.3, 0.6, 0.85, 4.6)
            person(k, trim, F(s, 34.4, 0.7), 2.3, 6)
            k.box(trim, (1.1, 0.5, 1.1), (s, 33.9, 0.6), F)
            spike(k, trim, F, s, 37.0, 0.6, 0.85, 5.2)
            upright(k, trim, F, s, 27, 45.6, 0.5, 0, 0.35)
        # (The gargoyles, reaching out from under the parapet.)
        for s in (-3.4, -1.2, 1.2, 3.4):
            k.pipe(trim, [F(s, 47.2, 0.3), F(s, 47.5, 1.4), F(s, 47.3, 2.3)], [0.28, 0.24, 0.12], 5)
        k.cornice(trim, F, -W - 0.4, W + 0.4, [(0, 47.8), (0.7, 48.4), (0.7, 49.0), (0, 49.1)])
        k.poly(stone, F(-W, 45.4), F(W, 45.4), F(W, 49), F(-W, 49))
        rail(k, trim, F, -W, W, 49.0, 1.9, 0.4, 0.62)
        for s in (-1.7, 1.7):
            spike(k, trim, F, s, 49, 0.4, 0.5, 3.8)
    top(k, lead, -W, W, -W, W, 49.1)
    # The corners: great buttresses in steps, a beast on three and Saint James on the fourth's stair.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * W, b * W
            for w, y0, y1 in ((3.3, 1.0, 13), (2.9, 13, 26), (2.5, 26, 40), (2.0, 40, 49)):
                for ax, az in SIDES:
                    if ax * a + az * b > 0:
                        q = facing(x + ax * 0.5, z + az * 0.5, ax, az)
                        k.box(stone, (1.5, y1 - y0, w * 0.6), (-0.3 * (az * a - ax * b), y0, w * 0.18), q)
                        spike(k, trim, q, 0, y1 - 1.0, w * 0.36, 0.7, 4.4)
                        ledge(k, trim, q, -1.0, 1.0, y1 - 1.2, 0.35, 0, w * 0.6 + 0.12)
                k.box(stone, (2.2, y1 - y0, 2.2), (x, y0, z))
            for y in range(4, 47, 6):
                for ax, az in SIDES:
                    if ax * a + az * b > 0:
                        q = facing(x + ax * 1.12, z + az * 1.12, ax, az)
                        k.poly(dark, q(-0.36, y, 0.0), q(0.36, y, 0.0), q(0.36, y + 3.0, 0.0), q(0, y + 3.8, 0.0), q(-0.36, y + 3.0, 0.0))
            if a < 0 < b:
                k.turned(stone, [(1.5, 48), (1.5, 52), (1.8, 52.2), (1.8, 52.7), (1.2, 52.8)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
                statue(k, trim, (x, 52.8, z), 4.2, math.atan2(b, a))
                k.pipe(trim, [(x - 1.0, 52.8, z + 0.3), (x - 1.0, 57.0, z + 0.3)], 0.08, 4)
            else:
                k.box(stone, (2.3, 1.7, 2.3), (x, 49, z))
                t = math.atan2(b, a)
                P = lambda u, y: (x + math.cos(t) * u, 50.7 + y, z + math.sin(t) * u)  # noqa: E731,B023
                k.pipe(trim, [P(-0.9, 0.5), P(0.1, 0.8), P(0.5, 1.4)], [0.5, 0.55, 0.36], 7)
                k.ball(trim, 0.42, P(0.75, 1.9), segs=7, rings=5)
                for e in (-1, 1):
                    c, s = math.cos(t), math.sin(t)
                    k.add(trim, [(x + c * 0.2 + s * e * 0.3, 51.6, z + s * 0.2 - c * e * 0.3), (x - c * 0.9 + s * e * 1.3, 53.2, z - s * 0.9 - c * e * 1.3), (x - c * 0.8 + s * e * 0.4, 51.2, z - s * 0.8 - c * e * 0.4)], [(0, 1, 2)], 60)
    return k.node("tour-saint-jacques", 3.0, 0.5, 14)


# -------------------------------------------------------------------- Tour Montparnasse

def tour_montparnasse():
    # Its two long faces ( +z and -z ) bow out a little; a slot runs up the middle of each end.
    k = Kit()
    pane, band, bar = mat("tm_pane", 0x2E2A28, 0.14, 0.55), mat("tm_band", 0x4B443E, 0.35, 0.45), mat("tm_bar", 0x6E655C, 0.4, 0.5)
    dark, roof, pale = mat("tm_dark", 0x1D1B1B, 0.7), mat("tm_roof", 0x6A6866, 0.95), mat("tm_pale", 0xC9C2B6, 0.8)
    H, X, n, S = 205.0, 30.6, 18, 3.42
    edge = lambda s: 19.4 - 5.2 * (abs(s) / X) ** 2.2  # noqa: E731
    pts = [(mix(-X, X, i / n), edge(mix(-X, X, i / n))) for i in range(n + 1)]
    ends = [(X, 14.2), (X, 3.0), (X - 4.2, 3.0), (X - 4.2, -3.0), (X, -3.0), (X, -14.2)]
    ring = [(x, z) for x, z in pts] + ends[1:] + [(-x, -z) for x, z in pts][1:] + [(-x, -z) for x, z in ends[1:-1]]
    k.grid(pane, [[(x, y, z) for x, z in ring] for y in (8.0, H)], True, 12)
    k.poly(roof, *[(x, H, z) for x, z in ring])
    floors = int((H - 10) / S)
    out = []
    m = len(ring)
    for i, (x, z) in enumerate(ring):
        a, b = ring[i - 1], ring[(i + 1) % m]
        u = (x - a[0], z - a[1])
        v = (b[0] - x, b[1] - z)
        lu, lv = math.hypot(*u), math.hypot(*v)
        q = (-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv)
        l = math.hypot(*q)
        out.append((q[0] / l, q[1] / l))
    if out[n // 2][1] < 0:
        out = [(-a, -b) for a, b in out]
    for f in range(floors + 1):
        y = 9.0 + f * S
        tall = 1.15 if f not in (15, 16, 42, 43, floors) else 2.6
        k.grid(band if tall < 2 else dark, [[(x + a * d, y + h, z + b * d) for (x, z), (a, b) in zip(ring, out)] for d, h in ((0.02, 0), (0.12, 0.02), (0.12, tall))], True, 12)
    # The uprights: a fine one at each bay, a stout one at each corner.
    for e in (-1, 1):
        for i in range(n * 2 + 1):
            s = mix(-X, X, i / n / 2)
            z = edge(s)
            t = 0.5 if i % 6 == 0 else 0.22
            k.box(bar, (t, H - 8.4, 0.5), (s, 8.6, e * (z + 0.1)))
        for q in (-14.0, -10.4, -6.8, -3.2, 3.2, 6.8, 10.4, 14.0):
            k.box(bar, (0.5, H - 8.4, 0.3), (e * (X + 0.1), 8.6, q))
        k.box(dark, (0.3, H - 9, 5.6), (e * (X - 4.1), 8.6, 0))
    k.grid(band, [[(x + a * d, y, z + b * d) for (x, z), (a, b) in zip(ring, out)] for d, y in ((0.0, H - 1.4), (0.45, H - 1.2), (0.45, H + 1.8), (-0.4, H + 1.8), (-0.4, H))], True, 20)
    # The foot: set back between legs, a lobby lit inside; the terrace and its masts on top.
    k.grid(mat("tm_lobby", 0x8A7A5E, 0.4, 0.1, 0xE8C27A, 0.5), [[(x * 0.93, y, z * 0.9) for x, z in ring] for y in (0, 8.0)], True, 12)
    k.poly(band, *[(x, 8.0, z) for x, z in ring])
    for e in (-1, 1):
        for i in range(0, n + 1, 3):
            s = mix(-X, X, i / n)
            k.box(pale, (1.3, 8.2, 1.7), (s * 0.985, 0, e * (edge(s) - 0.9)))
    k.box(band, (26, 3.6, 15), (0, H, 0))
    k.turned(pale, [(7.5, H + 3.6), (7.5, H + 4.0), (0.01, H + 4.1)], 24, (0, 0, 0))
    for x, z, h in ((-20, 0, 9), (20, 4, 6), (17, -5, 4)):
        k.pipe(pale, [(x, H, z), (x, H + h, z)], [0.16, 0.05], 5)
    for e in (-1, 1):
        k.box(pane, (52, 2.4, 0.1), (0, H + 1.6, e * 13.4))
    return k.node("tour-montparnasse", 14.0, 0.6, 10, broad=True)


# ------------------------------------------------------------- Arc de Triomphe du Carrousel

def arc_du_carrousel():
    pink, bronze, gold = 0xB98474, mat("ca_bronze", 0x4E6A5C, 0.55, 0.35), mat("ca_gold", 0xDDB04A, 0.35, 0.5)

    def crown(k):
        # Four bronze horses and a chariot, a gilded Victory leading on each side.
        for i, z in enumerate((-2.5, -0.9, 0.9, 2.5)):
            horse(k, bronze, (1.3, 14.9, z), 3.0, 0.0, False, 0.02)
        k.box(gold, (1.8, 1.3, 1.9), (-1.9, 15.4, 0), None, 1.15)
        for e in (-1, 1):
            k.turned(gold, [(0.02, -0.08), (0.75, -0.08), (0.75, 0.08), (0.02, 0.08)], 12, (-1.9, 15.7, e * 1.15))
            statue(k, gold, (0.6, 14.9, e * 4.3), 2.9, 0.0, True)
        statue(k, bronze, (-1.8, 15.9, 0), 3.0, 0.0)
        k.box(mat("carved", 0xE6DCC8, 0.86), (6.0, 0.5, 11), (0, 14.5, 0))

    return triumphal("arc-du-carrousel", 19.6, 6.65, 14.6, (2.25, 4.6), (1.3, 3.5), 9.3, 0xDDD2BA, [], True, more=crown, shaft=pink)



# --------------------------------------------------------- What the palaces share

def storeys(k, m, F, half, n, levels, order=0.7, w=0.26, wide=False):
    """A stone front: its floors [ ( y0, y1, kind ) ], n bays of windows, pilasters between and a moulding over each.
    kind: "arch" round-headed, "tall" under little pediments, "small" plain, "blank"."""
    stone, trim, pane = m
    bay = 2 * half / n
    k.poly(stone, F(-half, 0), F(half, 0), F(half, levels[-1][1]), F(-half, levels[-1][1]))
    for f, (a, b, kind) in enumerate(levels):
        for i in range(n):
            s = -half + (i + 0.5) * bay
            if kind == "arch":
                bowed(k, pane, trim, F, s, a + 0.5, b - 1.1, bay * w, 0.24)
            elif kind == "tall":
                window(k, trim, pane, F, s, a + 1.1, bay * w * 0.72, b - a - 3.0, 1 + (i + f) % 2)
            elif kind == "small":
                light(k, trim, F, s, a + 0.7, b - 0.9, bay * w * 0.7, 0.16, pane, trim, 0.2)
        if order:
            for i in range(n + 1):
                flat(k, trim, F, -half + i * bay, a, b - 0.35, order, 0.36)
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, b - 0.7), (0.35, b - 0.45), (0.75, b - 0.1), (0.75, b + 0.2), (0, b + 0.25)], True)


def dormers(k, m, F, half, n, y, tall=3.4, back=3.0, d=0.0):
    """Stone dormers along the foot of a roof."""
    stone, trim, pane = m
    for i in range(n):
        s = -half + (i + 0.5) * 2 * half / n
        k.box(stone, (2.2, tall, back), (s, y, d - back / 2), F)
        light(k, trim, off(F, d), s, y + 0.5, y + tall - 0.4, 0.62, 0.14, pane, trim, 0.18)
        gable(k, trim, off(F, d - 0.4), s, y + tall, 1.5, 1.3, 0.5)
        spike(k, trim, F, s, y + tall + 0.9, d - 0.1, 0.3, 1.5)


def hipped(k, slate, x0, x1, z0, z1, y0, y1, lead=None, crest=True, inset=0.42):
    """A steep pavilion roof, flat on top, its crest a pierced rail."""
    cx, cz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    t = min(hx, hz) * inset
    low = [(cx + a * hx, y0, cz + b * hz) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    high = [(cx + a * (hx - t), y1, cz + b * (hz - t)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    k.grid(slate, [low, high], True, 20)
    k.poly(lead or slate, *high)
    if crest:
        for ax, az in SIDES:
            G = facing(cx + ax * (hx - t), cz + az * (hz - t), ax, az)
            rail(k, lead or slate, G, -(hz if ax else hx) + t, (hz if ax else hx) - t, y1, 1.2, 0, 0.8)


def bulk(k, wall, roof, ring, h, m=None, skip=lambda x, z: False):
    """A plain body on a mapped outline, its roof flat, a row of windows on each long side of it."""
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if math.dist(a, b) < 0.05:
            continue
        F, half = between(a, b, -1)
        k.poly(wall, F(-half, 0), F(half, 0), F(half, h), F(-half, h))
        if m and half > 3 and not skip(F(0, 0)[0], F(0, 0)[2]):
            n = max(1, int(half * 2 / 4.2))
            for i in range(n):
                for y in range(int((h - 2) / 4.4)):
                    s = -half + (i + 0.5) * 2 * half / n
                    k.poly(m, *[F(s + e, 1.6 + y * 4.4 + v, 0.04) for e, v in ((-0.65, 0), (0.65, 0), (0.65, 2.4), (-0.65, 2.4))])
                    k.poly(m, *[F(s + e, 1.6 + y * 4.4 + v, -0.04) for e, v in ((-0.65, 0), (0.65, 0), (0.65, 2.4), (-0.65, 2.4))])
    k.poly(roof, *[(x, h, z) for x, z in ring])


# ----------------------------------------------------------------------- Hôtel de Ville

def hotel_de_ville():
    # -z is the front on its square: a long middle under a belfry, a wing each side, a tall pavilion at each corner.
    k = Kit()
    stone, trim, pane = mat("hv_stone", 0xDDD0B2, 0.9), mat("hv_trim", 0xEADFC8, 0.86), mat("hv_pane", 0x38434A, 0.2, 0.3)
    slate, lead, gold = mat("hv_slate", 0x4B5560, 0.72), mat("hv_lead", 0x6D7A80, 0.6, 0.15), mat("hv_gold", 0xD9A940, 0.35, 0.5)
    m = (stone, trim, pane)
    H1, H2, H3 = 8.2, 16.6, 21.4
    low, high = [(0, H1, "arch"), (H1, H2, "tall")], [(0, H1, "arch"), (H1, H2, "tall"), (H2, H3, "small")]

    def wing(x0, x1, z0, z1, n, h, roof, along, faces, levels):
        block(k, stone, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, h)
        for F, half, (ax, az) in sides(x0, x1, z0, z1):
            if (ax, az) in faces:
                b = n if (ax != 0) == (along == "z") else max(2, round(half / 3.2))
                storeys(k, m, F, half, b, levels, 0.62 if (ax, az) == (0, -1) else 0)
                rail(k, trim, F, -half, half, h + 0.2, 1.3, 0.35, 1.9)
                for i in range(b + 1):
                    if az < 0 and (i % 2 == 0 or b < 6):
                        person(k, trim, F(-half + i * 2 * half / b, h + 1.4, 0.35), 2.5, 4)
                dormers(k, m, F, half, max(1, b // 2), h, 4.0, 3.4, -0.8)
        slated(k, slate, x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, h, roof, 2.0, along)

    # The front's wings, the sides, the back: two floors under a slate roof.
    for e in (-1, 1):
        wing(*sorted((e * 31, e * 57.5)), -38, -24, 6, H2, 27.5, "x", ((0, -1),), low)
        wing(*sorted((e * 52, e * 66)), -26, 27, 13, H2, 27.5, "z", ((e, 0),), low)
        wing(*sorted((e * 24, e * 57)), 26, 40, 7, H2, 27.5, "x", ((0, 1),), low)
    wing(-24, 24, 26, 44, 11, H3, 32, "x", ((0, 1),), high)
    k.box(stone, (76, 15, 40), (0, 0, 3))
    k.poly(lead, (-38, 15.05, -17), (38, 15.05, -17), (38, 15.05, 23), (-38, 15.05, 23))
    slated(k, mat("hv_glass", 0x8FA5AC, 0.2, 0.3), -24, 24, -12, 18, 15.1, 20.5, 6, "x")
    # The middle of the front: thirteen bays, great men in niches between the windows, a clock under the belfry.
    wing(-31, 31, -44, -27, 13, H3, 33.5, "x", ((0, -1),), high)
    F = facing(0, -44, 0, -1)
    for i in range(14):
        s = -31 + i * 62 / 13
        k.column(trim, F, s, 0.75, H1 + 0.3, H2 - 0.7, 0.42, 8)
        k.box(trim, (1.4, 1.1, 1.6), (s, H1 - 0.6, 0.6), F)
        person(k, trim, F(s, 2.0, 0.85), 2.4, 6)
        k.box(trim, (1.1, 0.5, 1.1), (s, 1.5, 0.7), F)
    k.box(trim, (62, 0.6, 1.8), (0, H2 - 0.6, 0.8), F)
    # (Three doors, their steps, and a bronze figure each side.)
    for i in (-2, 0, 2):
        s = i * 62 / 13
        k.arch(trim, off(F, 0.3), s - 2.2, s + 2.2, 0.0, 7.6, s, 1.6, 4.6, 0, 0.5, 12, (0.4, 0.3), mat("hv_door", 0x4A3424, 0.7))
    for i in range(4):
        k.box(trim, (34 - i, 0.22, 4.4 - i * 0.7), (0, i * 0.22, 1.8), F)
    for e in (-1, 1):
        k.box(trim, (2.2, 2.4, 2.2), (e * 7.3, 0, 3.0), F)
        statue(k, mat("hv_bronze", 0x4E5E52, 0.5, 0.4), F(e * 7.3, 2.4, 3.0), 3.4, -math.pi / 2)
    k.box(stone, (15, 7.4, 5), (0, H3, -1.6), F)
    k.cornice(trim, off(F, 0.9), -7.8, 7.8, [(0, H3 + 6.6), (0.6, H3 + 7.0), (0.6, H3 + 7.6), (0, H3 + 7.7)])
    for s in (-6.6, -3.6, 3.6, 6.6):
        k.column(trim, F, s, 1.3, H3 + 0.3, H3 + 6.6, 0.42, 8)
    G = off(F, 0.95)
    k.poly(mat("hv_face", 0xF2EDE0, 0.6), *disc(G, 1.9, 0.12, 0, H3 + 3.9, 24))
    k.grid(gold, [disc(G, q, d, 0, H3 + 3.9, 24) for q, d in ((2.3, 0.05), (2.3, 0.4), (1.9, 0.4), (1.86, 0.1))], True, 30)
    for i in range(12):
        a = TAU * i / 12
        q = G(math.cos(a) * 1.55, H3 + 3.9 + math.sin(a) * 1.55, 0.2)
        k.box(pane, (0.16, 0.34, 0.06), (q[0], q[1] - 0.17, q[2]))
    k.pipe(pane, [G(0, H3 + 3.9, 0.24), G(0.75, H3 + 4.6, 0.24)], 0.08, 4)
    k.pipe(pane, [G(0, H3 + 3.9, 0.24), G(-0.3, H3 + 5.3, 0.24)], 0.06, 4)
    gable(k, trim, G, 0, H3 + 7.6, 5.0, 2.6, 0.5)
    for s in (-3.4, 3.4):
        statue(k, trim, G(s, H3 + 7.7, 0.2), 3.0, -math.pi / 2)
    statue(k, trim, G(0, H3 + 10.0, 0.0), 3.0, -math.pi / 2)
    # The belfry: three rounds of open arches, a cap, a gilded vane.
    z = -35.5
    k.box(lead, (9, 5.0, 9), (0, 31.5, z), None, 0.82)
    for y0, y1, r in ((36.4, 42.0, 3.1), (43.0, 46.6, 2.2), (47.4, 49.8, 1.3)):
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.box(lead, (r * 0.2, y1 - y0, r * 0.2), (math.cos(a) * r, y0, z + math.sin(a) * r))
            b = around(TAU * i / 8, r * 0.95, 0, 0, z)
            h = r * 0.36
            k.pipe(lead, [b(-h, y1 - h * 1.1), b(-h * 0.7, y1 - h * 0.4), b(0, y1 - 0.1), b(h * 0.7, y1 - h * 0.4), b(h, y1 - h * 1.1)], r * 0.05, 4, caps=False)
            if y0 < 40:
                spike(k, lead, around(a, r * 1.2, 0, 0, z), 0, y1, 0, 0.4, 2.6)
        k.turned(lead, [(r * 0.5, y0), (r * 1.22, y0), (r * 1.22, y0 + 0.4), (r * 0.5, y0 + 0.5)], 8, (0, 0, z), turn=math.pi / 8, angle=20)
        k.turned(lead, [(r * 0.8, y1), (r * 1.22, y1 + 0.1), (r * 1.22, y1 + 0.6), (r * 0.72, y1 + 1.1)], 8, (0, 0, z), turn=math.pi / 8, angle=20)
    k.turned(lead, [(1.3, 50.6), (1.0, 51.6), (0.4, 52.4), (0.05, 54.6)], 8, (0, 0, z), angle=40)
    k.pipe(gold, [(0, 54.4, z), (0, 57, z)], 0.07, 4)
    k.ball(gold, 0.35, (0, 55.2, z), segs=8, rings=6)
    # The corner pavilions, a floor taller, with chimneys like towers.
    for x, z0 in ((-64.3, -34), (64.3, -34), (-64.3, 33), (64.3, 33)):
        x0, x1, a, b = x - 7, x + 7, z0 - 7, z0 + 7
        block(k, stone, x0 + 0.05, x1 - 0.05, a + 0.05, b - 0.05, 24)
        for F, half, (ax, az) in sides(x0, x1, a, b):
            within = ax * x < 0 or az * z0 < 0  # (Behind the wings, up to their roofs.)
            storeys(k, m, F, half, 3, [(0, H1, "blank"), (H1, H2, "blank"), (H2, 24, "small")] if within else [(0, H1, "arch"), (H1, H2, "tall"), (H2, 24, "small")], 0 if within else 0.7)
            rail(k, trim, F, -half, half, 24.2, 1.3, 0.35, 1.9)
            dormers(k, m, F, 4, 1, 24.2, 5.0, 3.6, -0.7)
            for s in (-half, half):
                spike(k, trim, F, s, 24.2, 0, 0.8, 4.2)
        hipped(k, slate, x0 + 0.5, x1 - 0.5, a + 0.5, b - 0.5, 24.2, 37.5, lead)
        for e in (-1, 1):
            k.box(stone, (1.6, 12.5, 3.2), (x + e * 4.7, 26, z0))
            k.box(trim, (2.0, 0.7, 3.6), (x + e * 4.7, 36.4, z0))
            k.pipe(lead, [(x + e * 3, 37.5, z0), (x + e * 3, 41.5, z0)], [0.2, 0.04], 5)
    for x in (-24, -12, 12, 24):
        k.box(stone, (3.0, 9.5, 1.5), (x, 27.5, -35.5))
        k.box(trim, (3.4, 0.6, 1.9), (x, 36.4, -35.5))
    return k.node("hotel-de-ville", 5.0, 0.52, 10, broad=True)


# ------------------------------------------------------------------------ Musée d'Orsay

def musee_dorsay():
    # +x is the front on the river: seven great arches of glass between two pavilions with a giant clock each.
    k = Kit()
    stone, trim, pane = mat("mo_stone", 0xD9CCB0, 0.9), mat("mo_trim", 0xE8DDC6, 0.86), mat("mo_pane", 0x40505A, 0.16, 0.35)
    slate, lead, glass = mat("mo_slate", 0x4E5862, 0.72), mat("mo_lead", 0x77858A, 0.55, 0.2), mat("mo_glass", 0x7F98A2, 0.12, 0.35)
    iron, face, ink = mat("mo_iron", 0x3E4A46, 0.6, 0.3), mat("mo_face", 0xEFE8D6, 0.4, 0, 0xFFE9BC, 0.35), mat("mo_ink", 0x23262A, 0.6)
    m = (stone, trim, pane)
    X, H = 37.0, 18.4
    F = facing(X, 0, 1, 0)      # ( its s runs with z )
    block(k, stone, -37, X - 1.6, -79, 93, 15)
    for i in range(7):
        z = -27.6 + (i + 0.5) * 97.4 / 7
        w = 97.4 / 14
        k.arch(stone, F, z - w, z + w, 0, H, z, 4.7, 9.6, 1.6, 1.5, 16, (0.6, 0.35), pane)
        G = off(F, -1.35)
        for j in range(1, 8):
            q = -4.7 + 9.4 * j / 8
            k.box(iron, (0.16 if j % 2 else 0.3, 9.6 - 1.6 + math.sqrt(max(0, 4.7 ** 2 - q * q)), 0.2), (z + q, 1.6, 0), G)
        for y in (4.4, 7.2, 9.6, 12.0):
            h = 4.7 if y < 9.7 else math.sqrt(4.7 ** 2 - (y - 9.6) ** 2)
            k.box(iron, (2 * h, 0.2 if y != 9.6 else 0.5, 0.24), (z, y, 0), G)
        k.box(trim, (1.5, 2.4, 0.9), (z, 13.6, 0.3), F)
        for e in (-1, 1):
            k.box(trim, (0.9, H - 1.2, 0.7), (z + e * (w - 0.95), 0, 0.2), F)
            k.box(trim, (1.3, 0.9, 1.0), (z + e * (w - 0.95), H - 2.2, 0.25), F)
        # (A balcony across each arch's foot; the towns the trains went to, cut over it.)
        rail(k, trim, F, z - 4.6, z + 4.6, 1.6, 1.2, 0.25, 0.7)
        k.box(trim, (7.6, 1.3, 0.2), (z, H + 0.9, 0.15), F)
        k.poly(ink, *[F(z + a, H + 1.3 + b, 0.27) for a, b in ((-2.4, 0), (2.4, 0), (2.4, 0.5), (-2.4, 0.5))])
    k.cornice(trim, F, -27.8, 70, [(0, H - 0.8), (0.5, H - 0.5), (1.3, H), (1.3, H + 0.5), (0.1, H + 0.6)], False)
    k.box(stone, (97.6, 2.6, 1.2), (21.1, H + 0.2, -0.5), F)
    k.cornice(trim, F, -27.8, 70, [(0.1, H + 2.5), (0.5, H + 2.8), (0.5, H + 3.1), (-0.8, H + 3.1)], False)
    # Over each pier a carved shield, a figure leaning on each side of it.
    for i in range(1, 7):
        z = -27.6 + i * 97.4 / 7
        k.box(trim, (5.6, 1.0, 1.6), (z, H + 3.0, -0.3), F)
        k.box(trim, (4.6, 0.5, 1.3), (z, H + 4.0, -0.3), F)
        oval = lambda r, d: [F(z + r * 0.8 * math.cos(TAU * j / 12), H + 6.2 + r * math.sin(TAU * j / 12), d) for j in range(12)]  # noqa: E731,B023
        k.grid(trim, [oval(1.7, -0.7), oval(1.7, 0.2), oval(1.35, 0.25), oval(1.2, 0.05)], True, 30)
        k.poly(stone, *oval(1.2, 0.06))
        k.poly(trim, *reversed(oval(1.7, -0.7)))
        k.turned(trim, [(0.75, H + 7.7), (0.95, H + 8.3), (0.3, H + 8.7), (0.2, H + 9.0)], 6, F(z, 0, -0.25), angle=60)
        for e in (-1, 1):
            k.pipe(trim, [F(z + e * 2.7, H + 4.4, 0.1), F(z + e * 1.9, H + 5.1, 0.1), F(z + e * 1.75, H + 6.6, -0.2)], [0.42, 0.55, 0.4], 6)
            k.pipe(trim, [F(z + e * 1.7, H + 6.5, 0), F(z + e * 1.0, H + 7.6, 0.1)], 0.2, 5)
            k.ball(trim, 0.4, F(z + e * 1.85, H + 7.2, -0.15), segs=7, rings=5)

    # Two pavilions, measured from a photo: one tall arch below, the station's clock over it in a round hood that
    # breaks into a steep roof, stone and lead along its corners, an obelisk on top.
    for c in (-39.0, 81.0):
        w, P = 11.4, facing(X + 1.6, c, 1, 0)
        block(k, stone, X - 20, X + 0.3, c - w + 0.1, c + w - 0.1, 27.4)
        k.arch(stone, P, -w, w, 0, 17.6, 0, 3.3, 11.0, 0, 1.25, 16, (0.9, 0.5), stone)
        for e in (-1, 1):
            k.poly(stone, *[P(e * w, y, d) for y, d in ((0, 0), (17.6, 0), (17.6, -1.5), (0, -1.5))])
        G = off(P, -1.15)
        light(k, trim, G, 0, 0.4, 7.4, 1.5, 0.3, pane, trim, 0.4)
        k.box(trim, (4.8, 0.5, 1.0), (0, 8.3, 0.4), G)
        rail(k, trim, G, -2.2, 2.2, 8.8, 1.0, 0.8, 0.5)
        bowed(k, pane, trim, G, 0, 9.0, 13.6, 1.7, 0.36, False)
        for q in (-0.85, 0, 0.85):
            k.box(iron, (0.12, 4.2, 0.1), (q, 9.0, 0.12), G)
        k.box(iron, (3.2, 0.14, 0.1), (0, 11.4, 0.12), G)
        k.turned(trim, [(1.0, 14.4), (1.35, 15.4), (1.1, 16.6), (0.3, 17.4)], 7, P(0, 0, 0.1), angle=60)
        for q in (5.6, 10.3):
            for e in (-1, 1):
                k.box(trim, (1.7, 17.0, 0.9), (e * q, 0, 0.1), P)
                k.box(trim, (2.1, 1.2, 1.3), (e * q, 0, 0.1), P)
                k.box(trim, (2.0, 0.9, 1.2), (e * q, 15.8, 0.1), P)
        k.cornice(trim, P, -w - 0.2, w + 0.2, [(0, 17.0), (0.7, 17.3), (0.7, 18.0), (1.5, 18.7), (1.5, 19.3), (0.1, 19.6)])
        k.poly(stone, P(-w, 19.4, 0), P(w, 19.4, 0), P(w, 27.6, 0), P(-w, 27.6, 0))
        for e in (-1, 1):
            k.poly(stone, *[P(e * w, y, d) for y, d in ((19.4, 0), (27.6, 0), (27.6, -1.5), (19.4, -1.5))])
            k.box(trim, (2.2, 7.4, 0.8), (e * 9.9, 19.6, 0.1), P)
            for y in (20.6, 22.4, 24.2):
                k.box(stone, (2.4, 0.3, 1.0), (e * 9.9, y, 0.1), P)
            k.cornice(trim, P, *sorted((e * 6.4, e * (w + 0.2))), [(0, 26.6), (0.6, 26.9), (1.3, 27.5), (1.3, 28.1), (0, 28.3)])
        y = 24.6
        # (The hood: a deep half ring on two legs.)
        ring = lambda r, d: [P(-r, 19.6, d)] + [P(-r * math.cos(math.pi * i / 18), y + r * math.sin(math.pi * i / 18), d) for i in range(19)] + [P(r, 19.6, d)]  # noqa: E731,B023
        k.grid(trim, [ring(4.7, 0.2), ring(4.7, 1.4), ring(5.2, 1.7), ring(6.0, 1.7), ring(6.5, 1.3), ring(6.5, -7.0)], angle=35)
        k.poly(stone, *[P(4.75 * math.cos(math.tau * i / 28), y + 4.75 * math.sin(math.tau * i / 28), 0.2) for i in range(28)])
        k.grid(trim, [disc(P, q, d, 0, y, 32) for q, d in ((4.3, 0.2), (4.3, 0.7), (3.9, 0.9), (3.55, 0.7), (3.5, 0.3))], True, 30)
        k.poly(face, *disc(P, 3.52, 0.32, 0, y, 32))
        k.grid(iron, [disc(P, q, d, 0, y, 24) for q, d in ((2.3, 0.33), (2.3, 0.4), (2.2, 0.4), (2.2, 0.33))], True, 30)
        for i in range(12):
            a = TAU * i / 12
            u, v = math.cos(a), math.sin(a)
            k.add(ink, [P(u * r - v * t, y + v * r + u * t, 0.4) for r, t in ((2.55, -0.13), (3.2, -0.19), (3.2, 0.19), (2.55, 0.13))], [(0, 1, 2, 3)])
            k.add(ink, [P(u * r - v * t, y + v * r + u * t, 0.37) for r, t in ((0.3, -0.03), (2.3, -0.03), (2.3, 0.03), (0.3, 0.03))], [(0, 1, 2, 3)])
        for a, l, t in ((math.radians(120), 1.9, 0.18), (math.radians(38), 2.9, 0.12)):
            u, v = math.cos(a), math.sin(a)
            k.add(ink, [P(u * r - v * q, y + v * r + u * q, 0.46) for r, q in ((-0.5, -t), (l, -t * 0.4), (l, t * 0.4), (-0.5, t))], [(0, 1, 2, 3)])
        for e in (-1, 1):
            k.pipe(trim, [P(e * 0.9, 20.2, 0.8), P(e * 2.6, 20.0, 0.8), P(e * 4.0, 20.7, 0.7)], [0.6, 0.5, 0.36], 6)
        k.turned(trim, [(0.5, 19.7), (1.1, 20.2), (0.9, 21.0), (0.2, 21.4)], 7, P(0, 0, 0.6), angle=60)
        # (Its roof: slate in two slopes, lead rolled over the hips, small round windows, the obelisk.)
        x0, x1, z0, z1 = X - 20, X + 0.8, c - w + 0.4, c + w - 0.4
        corners = lambda t: [(x0 + t, z0 + t), (x1 - t, z0 + t), (x1 - t, z1 - t), (x0 + t, z1 - t)]  # noqa: E731,B023
        steps = [(0.0, 27.6), (1.3, 31.2), (2.4, 34.0), (3.2, 36.0)]
        k.grid(slate, [[(a, y_, b) for a, b in corners(t)] for t, y_ in steps], True, 20)
        for i in range(4):
            k.pipe(lead, [(*corners(t)[i][:1], y_, corners(t)[i][1]) for t, y_ in steps], 0.62, 5)
        a0, a1, b0, b1 = x0 + 3.0, x1 - 3.0, z0 + 3.0, z1 - 3.0
        block(k, lead, a0, a1, b0, b1, 37.2, 35.9)
        block(k, lead, a0 + 1.2, a1 - 1.2, b0 + 1.2, b1 - 1.2, 38.0, 37.2)
        for i in range(5):
            for q in (b0, b1):
                k.ball(lead, 0.42, (mix(a0, a1, i / 4), 37.3, q), segs=6, rings=4)
            k.ball(lead, 0.42, (a1, 37.3, mix(b0, b1, i / 4)), segs=6, rings=4)
        ox = x1 - 6.4
        k.box(trim, (4.0, 1.4, 5.0), (ox, 38.0, c))
        k.box(trim, (2.6, 1.6, 3.2), (ox, 39.4, c))
        k.box(trim, (2.0, 5.6, 2.2), (ox, 41.0, c), None, 0.36)
        k.ball(trim, 0.62, (ox, 47.0, c), segs=8, rings=6)
        for F2, half in ((facing(x1 - 0.9, c, 1, 0), 7.6), (facing((x0 + x1) / 2, z0 + 0.9, 0, -1), 6.4), (facing((x0 + x1) / 2, z1 - 0.9, 0, 1), 6.4)):
            for q in (-half, half) if F2(0, 0)[0] > x1 - 2 else (-half, 0, half):
                k.grid(lead, [disc(F2, r, d, q, 30.6, 10) for r, d in ((0.85, -1.0), (0.85, 0.5), (0.55, 0.5), (0.55, 0.2))], True, 30)
                k.poly(pane, *disc(F2, 0.56, 0.22, q, 30.6, 10))
    # The hall behind: one long vault, glass along its crown, and the slate roofs either side.
    r, y0 = 24.0, 17.0
    arc = lambda a: (-2 - math.cos(a) * r, y0 + math.sin(a) * 16.5)  # noqa: E731
    zs = [mix(-70, 90, i / 20) for i in range(21)]
    for lo, hi, mm in ((0, 0.9, slate), (0.9, math.pi - 0.9, glass), (math.pi - 0.9, math.pi, slate)):
        k.grid(mm, [[(*arc(mix(lo, hi, j / 6)), z) for j in range(7)] for z in (zs[0], zs[-1])], angle=60)
    for z in zs:
        k.pipe(lead, [(*arc(mix(0, math.pi, j / 14)), z) for j in range(15)], 0.26, 4, caps=False)
    for j in range(1, 9):
        a = mix(0.9, math.pi - 0.9, j / 9)
        k.pipe(lead, [(*arc(a), zs[0]), (*arc(a), zs[-1])], 0.12, 3, caps=False)
    for z in (zs[0], zs[-1]):
        k.poly(glass, *[(*arc(math.pi * j / 14), z) for j in range(15)])
    k.poly(lead, (22, 15.2, -27), (X, 18, -27), (X, 18, 70), (22, 15.2, 70))
    # The street behind and the hotel round the west end, its floors measured from a photo: plain below, a balcony,
    # tall windows, a frieze of corbels with a rail over it, an attic, a slate roof full of dormers.
    def hotel(F, half, n, way="tall"):
        bay = 2 * half / n
        k.poly(stone, F(-half, 0), F(half, 0), F(half, 20.6), F(-half, 20.6))
        k.poly(stone, F(-half, 20.6, -0.8), F(half, 20.6, -0.8), F(half, 26.0, -0.8), F(-half, 26.0, -0.8))
        for y in (2.6, 5.0, 7.4, 11.2, 13.4, 15.6):
            k.box(trim, (2 * half, 0.12, 0.1), (0, y, 0.02), F)
        for i in range(n):
            q = -half + (i + 0.5) * bay
            if way == "arches":
                bowed(k, pane, trim, F, q, 10.2, 16.6, 1.25, 0.42)
                k.turned(trim, [(0.3, 16.6), (0.62, 17.2), (0.2, 17.8)], 6, F(q, 0, 0.2), angle=60)
                k.box(trim, (bay - 3.0, 0.7, 0.5), (q + bay / 2, 14.6, 0.1), F) if i < n - 1 else None
            elif way != "none":
                for y0, y1, r in ((1.4, 4.2, 0.75), (5.7, 7.8, 0.75), (15.2, 17.2, 0.65)):
                    light(k, trim, F, q, y0, y1, r, 0.18, pane, trim, 0.26)
                window(k, trim, pane, F, q, 9.7, 0.95, 3.9, 0)
                k.turned(trim, [(0.3, 13.9), (0.55, 14.3), (0.2, 14.8)], 6, F(q, 0, 0.3), angle=60)
                k.box(trim, (bay * 0.86, 0.35, 1.3), (q, 9.0, 0.6), F)
                rail(k, iron, F, q - bay * 0.42, q + bay * 0.42, 9.3, 1.0, 1.15, 0.6)
                for e in (-1, 1):
                    k.box(trim, (0.4, 0.9, 1.0), (q + e * bay * 0.3, 8.1, 0.45), F)
            light(k, trim, F, q, 18.4, 19.9, 0.6, 0.12, pane, trim, 0.16)
            light(k, trim, off(F, -0.8), q, 22.3, 24.4, 0.62, 0.14, pane, trim, 0.2)
            # (A dormer: a round-headed window in a lead frame.)
            D_ = off(F, -1.1)
            k.box(lead, (1.7, 1.9, 2.2), (q, 26.4, -1.1), D_)
            bowed(k, pane, trim, D_, q, 26.6, 28.4, 0.5, 0.2, False)
            k.pipe(lead, [D_(q - 0.95 * math.cos(math.pi * j / 6), 28.0 + 0.95 * math.sin(math.pi * j / 6), -0.2) for j in range(7)], 0.24, 4)
        for i in range(2 * n + 1):
            k.box(trim, (0.5, 1.7, 0.8), (-half + i * bay / 2, 18.4, 0.3), F)
        k.cornice(trim, F, -half, half, [(0, 17.5), (0.35, 17.7), (0.35, 18.1), (0, 18.2)])
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, 19.9), (0.8, 20.2), (1.1, 20.4), (1.1, 20.8), (-0.8, 20.9)])
        rail(k, iron, F, -half, half, 20.8, 0.9, 0.9, 0.7)
        k.cornice(trim, off(F, -0.8), -half, half, [(0, 25.3), (0.4, 25.5), (0.8, 25.9), (0.8, 26.2), (0, 26.3)])

    for x0, x1, z0, z1 in ((-38.4, -26, -68, 93), (10, 37, -79.2, -50.4), (-38.4, 10, -79.2, -66.5)):
        block(k, stone, x0 + 0.9, x1 - 0.9, z0 + 0.9, z1 - 0.9, 26)
        hipped(k, slate, x0 + 0.9, x1 - 0.9, z0 + 0.9, z1 - 0.9, 26.1, 29.6, lead, False, 0.4)
    hotel(facing(37, -64.8, 1, 0), 14.4, 5)
    hotel(facing(29.5, -79.2, 0, -1), 7.5, 3)
    hotel(facing(-8.5, -79.2, 0, -1), 18.5, 9, "arches")
    B2 = facing(-38.4, 7, -1, 0)
    storeys(k, m, B2, 86.2, 28, [(0, 9.0, "arch"), (9.0, 17.6, "tall"), (17.6, 25.6, "small")], 0.6)
    k.poly(stone, *[facing(-32.2, 93, 0, 1)(a, y) for a, y in ((-6.2, 0), (6.2, 0), (6.2, 26), (-6.2, 26))])
    # Two domed corners on the west front, a little open temple on each.
    for x in (16.0, -32.6):
        h, G = 5.7, facing(x, -79.9, 0, -1)
        block(k, stone, x - h, x + h, -79.8, -68, 26)
        k.poly(stone, G(-h, 0), G(h, 0), G(h, 26), G(-h, 26))
        for y in (2.6, 5.0, 7.4, 11.2, 13.4, 15.6, 17.6):
            k.box(trim, (2 * h + 0.1, 0.12, 0.1), (0, y, 0.02), G)
        for q in (-1.6, 1.6):
            light(k, trim, G, q, 1.6, 7.4, 0.8, 0.18, pane, trim, 0.26)
            light(k, trim, G, q * 0.62, 9.8, 13.4, 0.8, 0.18, pane, trim, 0.24)
            light(k, trim, G, q, 22.3, 24.4, 0.7, 0.14, pane, trim, 0.2)
        bowed(k, pane, trim, G, 0, 13.9, 17.0, 2.0, 0.5, False)
        for q in (-0.7, 0.7):
            k.box(trim, (0.2, 2.8, 0.2), (q, 13.9, 0.1), G)
        k.box(trim, (6.4, 0.4, 1.4), (0, 9.0, 0.6), G)
        rail(k, iron, G, -3.1, 3.1, 9.4, 1.0, 1.2, 0.6)
        k.cornice(trim, G, -h - 0.2, h + 0.2, [(0, 19.6), (0.8, 20.1), (1.3, 20.5), (1.3, 21.0), (0, 21.2)])
        k.pipe(trim, [G(-4.6 * math.cos(math.pi * j / 10), 20.8 + 2.2 * math.sin(math.pi * j / 10), 0.7) for j in range(11)], 0.5, 5)
        k.turned(trim, [(0.8, 19.6), (1.5, 20.6), (1.4, 22.2), (0.5, 23.2)], 8, G(0, 0, 0.5), angle=60)
        k.cornice(trim, G, -h - 0.2, h + 0.2, [(0, 25.2), (0.5, 25.5), (1.0, 26.0), (1.0, 26.4), (0, 26.5)])
        z = -74.2
        curve = [(h * (0.24 + 0.78 * math.cos(math.pi / 2 * i / 7) ** 0.8), 26.4 + 6.6 * math.sin(math.pi / 2 * i / 7)) for i in range(8)]
        k.grid(slate, [[(x + a * r, y, z + b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, y in curve], True, 25)
        for a in (-1, 1):
            for b in (-1, 1):
                k.pipe(lead, [(x + a * r, y, z + b * r) for r, y in curve], 0.36, 4)
        for ax, az in SIDES:
            K = facing(x + ax * h * 0.86, z + az * h * 0.86, ax, az)
            k.box(lead, (1.9, 2.4, 1.6), (0, 27.6, -0.6), K)
            bowed(k, pane, trim, off(K, 0.2), 0, 27.9, 30.0, 0.55, 0.22, False)
            k.pipe(trim, [K(-1.05 * math.cos(math.pi * j / 6), 29.6 + 1.05 * math.sin(math.pi * j / 6), 0.1) for j in range(7)], 0.24, 4)
        k.box(lead, (3.8, 0.8, 3.8), (x, 32.8, z))
        for i in range(8):
            J = around(TAU * (i + 0.5) / 8, 1.35, 0, x, z)
            k.column(trim, J, 0, 0, 33.6, 37.2, 0.2, 6)
        k.turned(lead, [(1.6, 37.0), (1.8, 37.4), (1.7, 37.8), (1.45, 38.8), (0.8, 39.7), (0.25, 40.0), (0.3, 40.5), (0.04, 41.2)], 12, (x, 0, z))
    # (The way in: a broad canopy of glass and iron out over the square, on thin columns.)
    W = facing(-8.5, -79.2, 0, -1)
    k.box(glass, (37, 0.16, 14.2), (0, 8.0, 7.4), W, 0.02)
    for i in range(11):
        q = -18.4 + 36.8 * i / 10
        k.box(iron, (0.16, 0.5, 14.4), (q, 7.6, 7.3), W)
        k.column(iron, W, q, 14.2, 0, 7.6, 0.16, 6)
        k.box(iron, (0.1, 6.0, 0.1), (q, 0, 9.6), W)
    k.box(iron, (37.4, 0.9, 0.2), (0, 7.4, 14.6), W)
    k.box(iron, (37.4, 0.3, 0.2), (0, 8.4, 14.6), W)
    for q in (-18.6, 18.6):
        k.box(iron, (0.2, 0.9, 14.4), (q, 7.4, 7.4), W)
    k.poly(pane, *[W(q, y, 9.5) for q, y in ((-18.4, 0), (18.4, 0), (18.4, 6.4), (-18.4, 6.4))])
    return k.node("musee-dorsay", 6.0, 0.52, 10, broad=True)


# ------------------------------------------------------------------------ Saint-Sulpice

def saint_sulpice():
    # -x is the front on the square: two orders of columns, one over the other, and two towers that never matched.
    k = Kit()
    stone, trim, dark = mat("ss_stone", 0xD6C9AC, 0.9), mat("ss_trim", 0xE4D9C0, 0.86), mat("ss_dark", 0x33302C, 0.9)
    pane, slate, lead = mat("ss_pane", 0x3C474D, 0.22, 0.3), mat("ss_slate", 0x525B62, 0.74), mat("ss_lead", 0x7A8486, 0.6, 0.15)
    m = (stone, trim, pane)
    F = facing(-55.0, 0, -1, 0)
    k.poly(dark, F(-15, 0.9), F(15, 0.9), F(15, 33), F(-15, 33))
    for i in range(7):
        k.box(trim, (31 - i * 0.2, 0.18, 9 - i * 0.55), (0, i * 0.18, 4.4), F)
    # Below: Doric columns two deep; above: arches between Ionic ones.
    for s in (-12.6, -7.6, -2.55, 2.55, 7.6, 12.6):
        for d in (5.2, 1.6):
            k.box(trim, (2.3, 0.6, 2.3), (s, 1.2, d), F)
            k.pipe(trim, [F(s, 1.8, d), F(s, 5, d), F(s, 12.6, d)], [0.98, 0.98, 0.82], 14)
            k.box(trim, (2.3, 0.7, 2.3), (s, 12.5, d), F)
    for y0, y1 in ((13.2, 16.6), (28.6, 31.6)):
        k.box(stone, (30.6, y1 - y0, 7.0), (0, y0, 3.2), F)
        k.cornice(trim, off(F, 6.7), -15.4, 15.4, [(0, y1 - 0.9), (0.5, y1 - 0.6), (1.2, y1 - 0.1), (1.2, y1 + 0.3), (0, y1 + 0.4)])
        for i in range(24):
            k.box(trim, (0.42, 0.42, 0.5), (-14.6 + i * 29.2 / 23, y1 - 1.35, 6.9), F)
    for i in range(5):
        s = (i - 2) * 5.06
        k.arch(stone, off(F, 5.9), s - 2.53, s + 2.53, 17.0, 28.6, s, 1.55, 24.2, 17.0, 1.0, 12, (0.35, 0.25), None, True)
        rail(k, trim, off(F, 6.0), s - 1.5, s + 1.5, 17.0, 1.3, 0, 0.42)
        k.box(dark, (2.6, 6.4, 0.3), (s, 1.3, 0.2), F)
    for i in range(6):
        k.column(trim, F, (i - 2.5) * 5.06, 6.3, 17.0, 28.6, 0.66, 12)
    rail(k, trim, off(F, 6.6), -15.2, 15.2, 32.0, 1.5, 0, 0.6)
    top(k, lead, -62, -46, -15, 15, 32.0)
    # The towers. North ( -z ): round at the top, saints at its corners, 73 metres; south: square, plainer, 68.
    for e in (-1, 1):
        x, z, w = -54.8, e * 21.6, 6.3
        k.box(stone, (2 * w, 32, 2 * w), (x, 0, z))
        for G, half, side in sides(x - w, x + w, z - w, z + w):
            if side == (0, -e):
                continue
            for y0, y1 in ((0, 16.6), (17.0, 31.6)):
                for q in (-5.0, 5.0):
                    flat(k, trim, G, q, y0 + 0.2, y1 - 2.6, 1.5, 0.45)
                bowed(k, dark if y0 else pane, trim, G, 0, y0 + 3.0, y1 - 5.4, 1.7, 0.35)
                gable(k, trim, G, 0, y1 - 4.6, 2.9, 1.3, 0.5)
                k.cornice(trim, G, -half - 0.2, half + 0.2, [(0, y1 - 3.0), (0.3, y1 - 2.7), (0.3, y1 - 0.9), (1.0, y1 - 0.2), (1.0, y1 + 0.3), (0, y1 + 0.4)])
        y0, y1 = 32.4, 48.6
        r = 5.5
        k.box(stone, (2 * r, y1 - y0, 2 * r), (x, y0, z))
        for G, half, _ in sides(x - r, x + r, z - r, z + r):
            bowed(k, dark, trim, G, 0, y0 + 2.4, y1 - 4.4, 1.7, 0.34)
            for y in range(6):
                k.box(lead, (3.2, 0.14, 0.3), (0, y0 + 3.6 + y * 1.35, 0.1), G)
            for q in (-4.6, -2.9, 2.9, 4.6):
                k.column(trim, G, q, 0.55, y0 + 0.6, y1 - 1.6, 0.46, 8)
            k.cornice(trim, G, -half - 0.8, half + 0.8, [(0, y1 - 1.6), (0.9, y1 - 1.4), (0.9, y1 - 0.5), (1.5, y1), (1.5, y1 + 0.4), (0, y1 + 0.5)])
            if e < 0:
                temple_front(k, stone, trim, off(G, 0.9), 4.4, y1 + 0.3, 2.3, 2.2, 0.4, False)
        if e < 0:
            r = 4.5
            k.turned(stone, [(r, 48.8), (r, 63.4)], 20, (x, 0, z))
            for i in range(8):
                G = around(TAU * i / 8, r, 0, x, z)
                bowed(k, dark, trim, G, 0, 52.4, 60.2, 0.95, 0.22)
                k.column(trim, around(TAU * (i + 0.5) / 8, r, 0, x, z), 0, 0.4, 51.4, 62.0, 0.42, 8)
            for a in (-1, 1):
                for b in (-1, 1):
                    k.box(trim, (1.8, 2.0, 1.8), (x + a * 4.6, 49, z + b * 4.6))
                    person(k, trim, (x + a * 4.6, 51, z + b * 4.6), 4.4, 7)
            k.turned(trim, [(r, 61.8), (r + 1.2, 62.4), (r + 1.2, 63.4), (r - 0.3, 63.6)], 24, (x, 0, z))
            for i in range(20):
                k.box(trim, (0.4, 1.6, 0.4), (0, 63.5, 0.6), around(TAU * i / 20, r, 0, x, z))
            k.turned(trim, [(r + 0.9, 65.1), (r + 0.9, 65.5), (r + 0.3, 65.5)], 24, (x, 0, z))
            k.turned(stone, [(3.4, 63.4), (3.4, 69.0), (3.7, 69.3), (3.7, 70.0), (0.01, 70.6)], 20, (x, 0, z))
            for i in range(8):
                k.poly(dark, *[around(TAU * i / 8, 3.42, 0, x, z)(q, y) for q, y in ((-0.5, 65), (0.5, 65), (0.5, 68.2), (-0.5, 68.2))])
        else:
            r = 4.9
            k.box(stone, (2 * r, 14.6, 2 * r), (x, 48.8, z))
            for G, half, _ in sides(x - r, x + r, z - r, z + r):
                bowed(k, dark, trim, G, 0, 51.4, 60.0, 1.5, 0.3)
                for q in (-3.9, 3.9):
                    k.box(trim, (1.4, 12.4, 0.7), (q, 49.4, 0.2), G)
                k.cornice(trim, G, -half - 0.4, half + 0.4, [(0, 61.6), (0.5, 62.0), (1.1, 62.9), (1.1, 63.5), (0, 63.6)])
                rail(k, trim, G, -half, half, 63.5, 1.5, 0.3, 0.7)
            k.box(stone, (6.4, 3.2, 6.4), (x, 63.4, z))
            k.box(lead, (6.8, 0.4, 6.8), (x, 66.6, z))
    # The body: aisles, a tall nave with buttresses like scrolls, the crossing, a round end.
    for e in (-1, 1):
        A = facing(-14, e * 26, 0, e)
        block(k, stone, -48, 40, *sorted((e * 10, e * 26)), 16.4)
        for x0, x1, n in ((-47, -7, 6), (22, 40, 3)):
            G = facing((x0 + x1) / 2, e * 26, 0, e)
            storeys(k, m, G, (x1 - x0) / 2, n, [(0, 8.6, "arch"), (8.6, 16.4, "arch")], 0.9, 0.24)
        k.add(lead, [(-48, 16.6, e * 26), (40, 16.6, e * 26), (40, 21.4, e * 10), (-48, 21.4, e * 10)], [(0, 1, 2, 3)])
        N = facing(0, e * 10, 0, e)
        for i in range(12):
            x = -44 + i * 7.6
            if -8 < x < 23:
                continue
            bowed(k, pane, trim, facing(x + 3.8, e * 10, 0, e), 0, 23, 31.5, 1.7, 0.3)
            k.add(stone, [(x + q, y, e * z) for q in (-0.7, 0.7) for y, z in ((16.6, 24), (20.4, 24), (24.6, 17), (30, 11.6), (32, 10), (21.4, 10))], [(0, 1, 2, 3, 4, 5), (6, 7, 8, 9, 10, 11), (0, 1, 7, 6), (1, 2, 8, 7), (2, 3, 9, 8), (3, 4, 10, 9)], 20)
        # The crossing's ends: two orders again, under a pediment.
        T = facing(7.5, e * 28.6, 0, e)
        block(k, stone, -7, 22, *sorted((e * 10, e * 28.5)), 32)
        for G in (facing(-7, e * 19, -1, 0), facing(22, e * 19, 1, 0)):
            k.poly(stone, G(-9, 0), G(9, 0), G(9, 32), G(-9, 32))
            bowed(k, pane, trim, G, 0, 22, 29, 1.6, 0.3)
        for y0, y1 in ((0, 15.6), (16.4, 30.6)):
            for s in (-12.6, -8.4, -4.2, 4.2, 8.4, 12.6):
                k.column(trim, T, s, 0.7, y0 + 0.8, y1 - 2.0, 0.72, 10)
            bowed(k, pane if y0 else dark, trim, T, 0, y0 + 1.2, y1 - 4, 2.1, 0.4)
            for s in (-6.3, 6.3):
                k.poly(dark, T(s - 1, y0 + 3, 0.05), T(s + 1, y0 + 3, 0.05), T(s + 1, y0 + 8, 0.05), T(s - 1, y0 + 8, 0.05))
            k.box(trim, (29.6, 1.8, 2.0), (0, y1 - 2.0, 0.8), T)
            k.cornice(trim, off(T, 1.7), -14.8, 14.8, [(0, y1 - 0.6), (0.7, y1 - 0.1), (0.7, y1 + 0.4), (-1.4, y1 + 0.5)])
        temple_front(k, stone, trim, off(T, 0.4), 13.6, 31.2, 5.4, 17, 0.7, False)
        k.poly(slate, (-7, 31.6, e * 28), (-7, 31.6, 0), (7.5, 37, 0), (7.5, 37, e * 28))
        k.poly(slate, (22, 31.6, e * 28), (22, 31.6, 0), (7.5, 37, 0), (7.5, 37, e * 28))
    block(k, stone, -48, 42, -10, 10, 32)
    slated(k, slate, -47, 42, -10.6, 10.6, 32.2, 39.5, 0, "x")
    k.turned(stone, [(10, 0), (10, 32)], 20, (42, 0, 0), a0=-math.pi / 2, a1=math.pi / 2)
    k.turned(slate, [(10.6, 32.2), (0.05, 39.5)], 20, (42, 0, 0), a0=-math.pi / 2, a1=math.pi / 2)
    k.turned(stone, [(22.5, 0), (22.5, 16.4)], 28, (34, 0, 0), a0=-math.pi / 2, a1=math.pi / 2)
    k.turned(lead, [(22.8, 16.5), (18, 19), (9.8, 21)], 28, (34, 0, 0), a0=-math.pi / 2, a1=math.pi / 2)
    for i in range(9):
        G = around(math.pi * (i - 4) / 10, 22.5, 0, 34, 0)
        for y in (2.2, 10.0):
            bowed(k, pane, trim, G, 0, y, y + 4.8, 1.1, 0.24)
    k.turned(stone, [(6.4, 0), (6.4, 21), (6.9, 21.3), (6.9, 21.9), (6.2, 22)], 18, (54, 0, 0))
    k.turned(lead, [(6.2 * math.cos(math.pi / 2 * i / 7), 22 + 5.6 * math.sin(math.pi / 2 * i / 7)) for i in range(7)] + [(0.7, 28), (0.7, 30), (0.05, 31.4)], 18, (54, 0, 0), angle=50)
    return k.node("saint-sulpice", 5.0, 0.52, 10, broad=True)


# --------------------------------------------------------------------- Palais de Chaillot

WORDS = (("IL DEPEND DE CELUI QUI PASSE", "QUE JE SOIS TOMBE OU TRESOR", "QUE JE PARLE OU ME TAISE"),
         ("TOUT HOMME CREE SANS LE SAVOIR", "COMME IL RESPIRE", "MAIS L’ARTISTE SE SENT CREER"))


def palais_de_chaillot():
    # +x looks down over the fountains to the Eiffel Tower; -x is Place du Trocadéro. Two heads either side of an
    # open terrace, and from each a long wing that curves round toward the river.
    k = Kit()
    stone, trim, pane = mat("ch_stone", 0xD9CAA9, 0.92), mat("ch_trim", 0xE4D7BA, 0.9), mat("ch_pane", 0x3B444A, 0.2, 0.3)
    roof, gold, bronze = mat("ch_roof", 0xA9A294, 0.95), mat("ch_gold", 0xE2B23E, 0.32, 0.6), mat("ch_bronze", 0x4A5A50, 0.5, 0.4)
    pave, dark = mat("ch_pave", 0xCFC4AD, 0.9), mat("ch_dark", 0x6A5F4C, 0.9)
    H, LOW = 23.0, -14.0

    def tall_bays(F, half, n, y0, y1, w=0.3, pier=0.9, deep=0.7):
        # (The palace's own order: window and wall in one tall slot between plain square piers.)
        bay = 2 * half / n
        k.poly(pane, F(-half, y0, -deep), F(half, y0, -deep), F(half, y1, -deep), F(-half, y1, -deep))
        for i in range(n + 1):
            k.box(trim, (min(pier, bay * 0.45), y1 - y0, deep + 0.5), (-half + i * bay, y0, -deep / 2 + 0.25), F)
        for y in (mix(y0, y1, 0.36), mix(y0, y1, 0.68)):
            k.box(dark, (2 * half, 0.8, 0.2), (0, y, -deep + 0.12), F)
        for i in range(n):
            k.box(trim, (0.14, y1 - y0, 0.14), (-half + (i + 0.5) * bay, y0, -deep + 0.1), F)

    for e in (-1, 1):
        Q = lambda x, z: (x, e * z)  # noqa: E731,B023
        # The head: a plain tall block, its corners cut back, seven bays of glass toward the square and the tower.
        x0, x1, z0, z1 = -26.0, 19.0, 30.0, 72.0
        a, b = sorted((e * z0, e * z1))
        block(k, stone, x0 + 1, x1 - 1, a + 1, b - 1, H, LOW)
        for F, half, (ax, az) in sides(x0, x1, a, b):
            wide = half - (6.0 if ax else 4.0)
            for s in (-1, 1):
                q0, q1 = sorted((s * wide, s * half))
                k.poly(stone, F(q0, LOW), F(q1, LOW), F(q1, H), F(q0, H))
                k.box(stone, (1.2, H - LOW, 1.6), (s * wide, LOW, -0.4), F)
            k.poly(stone, F(-wide, LOW), F(wide, LOW), F(wide, 1.2), F(-wide, 1.2))
            k.poly(stone, F(-wide, H - 5.4), F(wide, H - 5.4), F(wide, H), F(-wide, H))
            tall_bays(F, wide, 7 if ax else 9, 1.2, H - 5.4)
            k.cornice(trim, F, -half - 0.2, half + 0.2, [(0, H - 0.8), (0.5, H - 0.5), (0.5, H + 0.5), (-0.6, H + 0.6)], True)
            # (Paul Valéry's words, gilded, up under the cornice.)
            if ax:
                for r, line in enumerate(WORDS[0 if e > 0 else 1]):
                    letters(k, gold, F, line, 0, H - 2.15 - r * 1.35, 0.92, 0.05, 2 * wide - 1)
        top(k, roof, x0, x1, a, b, H)
        k.box(stone, (30, 3.0, 26), (-3, H, e * 51))
        # The projecting porch on the square, wider and lower.
        a, b = sorted((e * 40.7, e * 60.6))
        block(k, stone, -33.5, -25, a, b, 17)
        P = facing(-33.5, (a + b) / 2, -1, 0)
        k.poly(stone, P(-9.9, 0), P(9.9, 0), P(9.9, 17), P(-9.9, 17))
        for i in range(5):
            s = (i - 2) * 3.7
            k.box(pane, (2.2, 10.8, 0.12), (s, 0.8, 0.02), P)
            k.box(trim, (0.5, 11.4, 0.7), (s - 1.5, 0.6, 0.2), P)
            k.box(trim, (0.5, 11.4, 0.7), (s + 1.5, 0.6, 0.2), P)
        k.cornice(trim, P, -10, 10, [(0, 16.2), (0.4, 16.5), (0.4, 17.3), (-0.4, 17.4)])
        # The wing: along its curve a bay every four metres and a half, high windows between square piers.
        inner = [(18.3, 72.0), (17.8, 83.4), (20.7, 110.5), (24.1, 126.6), (30, 142.6), (36.1, 154.7), (42.8, 165.3), (53, 175), (66.5, 180), (74, 181.4)]
        outer = [(-11.3, 72.0), (-10.5, 84.9), (-8.2, 109.7), (-2.7, 135.3), (6.6, 158.9), (19.5, 181.7), (34.9, 196.9), (47.3, 203.7), (61.4, 208.2), (74, 210)]
        h = 17.0
        n = 34
        ins, outs = stepped(inner, 1), stepped(outer, 1)
        ins = [ins[round((len(ins) - 1) * i / n)] for i in range(n + 1)]
        outs = [outs[round((len(outs) - 1) * i / n)] for i in range(n + 1)]
        for line, side in ((ins, 1), (outs, -1)):
            for p, q in zip(line, line[1:]):
                F, half = between(Q(*p), Q(*q), side * e)
                if (F(0, 0, 1)[0] - F(0, 0, 0)[0]) * side < -0.75:
                    F, half = between(Q(*p), Q(*q), -side * e)
                k.poly(stone, F(-half, LOW), F(half, LOW), F(half, 0.8), F(-half, 0.8))
                k.poly(stone, F(-half, h - 3.0), F(half, h - 3.0), F(half, h), F(-half, h))
                k.poly(pane, F(-half, 0.8, -0.7), F(half, 0.8, -0.7), F(half, h - 3, -0.7), F(-half, h - 3, -0.7))
                k.box(trim, (1.25, h - 3.6, 1.2), (-half, 0.7, -0.1), F)
                k.box(dark, (2 * half, 0.8, 0.2), (0, 8.6, -0.55), F)
                k.box(trim, (0.14, h - 3.8, 0.14), (0, 0.8, -0.6), F)
                if side > 0:
                    k.poly(pane, F(-half * 0.62, LOW + 6, 0.04), F(half * 0.62, LOW + 6, 0.04), F(half * 0.62, -2.6, 0.04), F(-half * 0.62, -2.6, 0.04))
                k.cornice(trim, F, -half, half, [(0, h - 0.6), (0.4, h - 0.3), (0.4, h + 0.5), (-0.5, h + 0.6)], False)
        for i in range(n):
            k.poly(roof, *[(x, h + 0.02, z) for x, z in (Q(*ins[i]), Q(*ins[i + 1]), Q(*outs[i + 1]), Q(*outs[i]))])
        # The far end: a second, smaller block.
        a, b = sorted((e * 180.0, e * 213.0))
        block(k, stone, 73, 91, a, b, 19, LOW)
        for F, half, (ax, az) in sides(73, 91, a, b):
            if ax < 0:
                continue
            k.poly(stone, F(-half, LOW, 0.02), F(half, LOW, 0.02), F(half, 1, 0.02), F(-half, 1, 0.02))
            for i in range(round(half / 2.4)):
                s = -half * 0.8 + (i + 0.5) * 1.6 * half / round(half / 2.4)
                k.box(pane, (2.0, 13.4, 0.12), (s, 1.2, 0.03), F)
                for q in (-1.4, 1.4):
                    k.box(trim, (0.5, 14.0, 0.7), (s + q, 1.0, 0.2), F)
            k.cornice(trim, F, -half, half, [(0, 18.2), (0.4, 18.5), (0.4, 19.4), (-0.4, 19.5)])
        top(k, roof, 73, 91, a, b, 19)
        # Bronze giants at the terrace's edge, and gilded figures down its side.
        k.box(trim, (4.6, 5.0, 4.6), (22.5, 0, e * 33))
        horse(k, bronze, (22.5, 5.0, e * 34), 5.0, 0.0, False, 0.3) if e > 0 else None
        statue(k, bronze, (22.5, 5.0, e * 32), 6.6, 0.0)
        for i in range(4):
            x = -18 + i * 10.4
            k.box(trim, (1.5, 1.5, 1.5), (x, 0, e * 26.6))
            statue(k, gold, (x, 1.5, e * 26.6), 2.5, -e * math.pi / 2)
    # The terrace between: pale stone, a balustrade over the drop, the stairs down each side of it.
    top(k, pave, -34, 28, -30, 30, 0.12)
    G = facing(28, 0, 1, 0)
    k.poly(stone, G(-30, LOW), G(30, LOW), G(30, 0.12), G(-30, 0.12))
    for i in range(9):
        k.poly(pane, *[G((i - 4) * 5.6 + s, y, 0.05) for s, y in ((-1.7, LOW + 1), (1.7, LOW + 1), (1.7, -4), (-1.7, -4))])
        k.box(trim, (0.8, 12.4, 0.9), ((i - 4) * 5.6 + 2.8, LOW, 0.2), G)
    k.box(trim, (60.6, 0.7, 1.0), (0, -0.4, 0.2), G)
    rail(k, trim, G, -30, 30, 0.2, 1.1, -0.2, 0.9)
    return k.node("palais-de-chaillot", 7.0, 0.55, 8, broad=True)


# --------------------------------------------------------------------- Institut de France

INSTITUT = [(13.3, -29.9), (9, -23.4), (6.5, -16.3), (7.5, -10.9), (12.5, -11), (12.7, -0.6), (12.7, 6.4), (7.8, 6.5), (7.4, 11.6), (9, 18.5), (13.2, 24.5), (18.5, 29), (23.4, 31.4), (23.6, 42.5), (39.6, 41.9), (39.6, 62.3), (-8.6, 62.4), (-12.5, 62.9), (-9.3, 67.2), (-25.9, 74.7), (-73.7, 104.3), (-77.9, 98.2), (-57.8, 85.4), (-38.6, 69.2), (-25.9, 62.6), (-17.2, 56.7), (-31.4, 36), (-40, 42.2), (-84.3, 70.6), (-93.7, 75.4), (-119.6, 93.2), (-111.4, 104.5), (-117.1, 108.6), (-130.3, 89.9), (-17.7, 13.3), (-18.2, -6.1), (-16.6, -27.5), (17.9, -41.9), (17.8, -67.3), (38.9, -67.5), (39.2, -47.7), (23.1, -47.5), (23, -36.7), (18.1, -34.1)]


def institut_de_france():
    # +x is the river: a temple front under a dome, a curved wing each side, a square pavilion at each end.
    k = Kit()
    stone, trim, pane = mat("if_stone", 0xD9CBAC, 0.9), mat("if_trim", 0xE6DBC2, 0.86), mat("if_pane", 0x3A454B, 0.2, 0.3)
    slate, lead, gold = mat("if_slate", 0x4C5660, 0.72), mat("if_lead", 0x68757B, 0.55, 0.2), mat("if_gold", 0xDDB046, 0.32, 0.55)
    m = (stone, trim, pane)
    bulk(k, stone, lead, INSTITUT, 13.0, pane, lambda x, z: x > 5)
    # The curved wings, two floors and a roof of slate, urns along it.
    for run in ([(7.6, 9), (9, 18.5), (13.2, 24.5), (18.5, 29), (23.4, 31.4)], [(23, -34.2), (18.1, -33.4), (13.3, -29.9), (9, -23.4), (6.8, -14)]):
        pts = stepped(run, 5.2)
        # (Its roof in one piece round the curve, square to it at each point.)
        rows = []
        for i, (x, z) in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
            u, v = b[1] - a[1], a[0] - b[0]
            q = math.hypot(u, v) * (1 if u > 0 else -1)
            rows.append([(x - u / q * d, y, z - v / q * d) for d, y in ((-0.2, 13.3), (4.6, 18.6), (9.4, 13.0))])
        k.grid(slate, rows, angle=20)
        for a, b in zip(pts, pts[1:]):
            F, half = between(a, b, -1)
            if F(0, 0, 1)[0] < F(0, 0, 0)[0] - 0.05:
                F, half = between(a, b, 1)
            storeys(k, m, off(F, 0.35), half, 1, [(0, 6.6, "arch"), (6.6, 13.2, "tall")], 0.75, 0.24)
            rail(k, trim, F, -half, half, 13.4, 1.2, 0.5, 0.7)
            k.turned(trim, [(0.2, 14.7), (0.5, 15.2), (0.55, 15.8), (0.2, 16.1), (0.05, 16.7)], 8, F(-half, 0, 0.5))
    # The pavilions: tall pilasters through both floors, a steep roof.
    for a, b in ((42.0, 62.4), (-67.4, -47.6)):
        x0, x1 = 16.0, 39.6
        block(k, stone, x0 + 0.1, x1 - 0.1, a + 0.1, b - 0.1, 17.4)
        for F, half, _ in sides(x0, x1, a, b):
            storeys(k, m, F, half, 5, [(0, 5.6, "arch"), (5.6, 12.4, "tall"), (12.4, 15.0, "small")], 0, 0.24)
            for i in range(6):
                giant(k, trim, F, -half + 0.7 + i * (2 * half - 1.4) / 5, 0.15, 0.4, 14.8, 0.62, 8)
            k.box(trim, (2 * half + 0.8, 1.6, 0.9), (0, 14.8, 0.3), F)
            k.cornice(trim, F, -half - 0.4, half + 0.4, [(0.7, 16.2), (1.4, 16.8), (1.4, 17.3), (0, 17.5)])
            rail(k, trim, F, -half, half, 17.4, 1.3, 0.4, 0.8)
            dormers(k, m, F, half * 0.7, 2, 17.6, 3.0, 2.6, -1.0)
        hipped(k, slate, x0 + 0.7, x1 - 0.7, a + 0.7, b - 0.7, 17.5, 27.5, lead, False, 0.6)
        for z in (a + 3.4, b - 3.4):
            k.box(stone, (3.0, 8.5, 1.4), ((x0 + x1) / 2, 21, z))
    # The chapel's front: four columns and two piers under a pediment.
    F = facing(14.8, 0, 1, 0)
    block(k, stone, -16, 14.7, -10.6, 10.6, 17.2)
    k.poly(stone, F(-10.6, 0), F(10.6, 0), F(10.6, 17.2), F(-10.6, 17.2))
    for i in range(5):
        k.box(trim, (22 - i * 0.4, 0.22, 4.4 - i * 0.6), (0, i * 0.22, 1.4), F)
    for s in (-9.4, -5.7, -2.7, 2.7, 5.7, 9.4):
        giant(k, trim, F, s, 0.9, 1.1, 14.0, 0.78, 14)
    k.box(trim, (22.4, 2.0, 2.4), (0, 14.0, 0.8), F)
    k.cornice(trim, off(F, 2.0), -11.2, 11.2, [(0, 15.6), (0.8, 16.2), (0.8, 16.8), (-2.0, 17.0)])
    temple_front(k, stone, trim, off(F, 1.3), 10.0, 16.9, 4.2, 8, 0.8)
    k.box(mat("if_door", 0x4B3A2A, 0.7), (3.0, 7.0, 0.2), (0, 1.1, 0.06), F)
    for s in (-7.6, -4.2, 4.2, 7.6):
        light(k, trim, F, s, 3.0, 6.4, 0.7, 0.16, pane, trim, 0.2)
        light(k, trim, F, s, 8.6, 11.8, 0.7, 0.16, pane, trim, 0.2)
    for e in (-1, 1):
        k.box(trim, (1.5, 1.2, 1.5), (e * 10.0, 17.0, 0.6), F)
        statue(k, trim, F(e * 10.0, 18.2, 0.6), 3.2, 0.0)
    # The dome: a drum of windows between paired pilasters, black slate ribbed and hung in gold, a lantern.
    r, y0 = 9.4, 17.0
    n = 12
    k.turned(stone, [(r + 0.6, y0 - 1), (r + 0.6, y0 + 1.2), (r, y0 + 1.4), (r, 28.6)], 36, (0, 0, 0))
    for i in range(n):
        G = around(TAU * (i + 0.5) / n, r, 0, 0, 0)
        bowed(k, pane, trim, G, 0, 20.2, 26.6, 1.05, 0.26)
        for s in (-0.7, 0.7):
            flat(k, trim, around(TAU * i / n, r, 0, 0, 0), s, 18.6, 28.0, 0.75, 0.55)
    k.turned(trim, [(r, 27.6), (r + 0.6, 28.0), (r + 1.3, 28.8), (r + 1.3, 29.4), (r - 0.1, 29.8), (r - 0.1, 31.2), (r + 0.3, 31.4)], 36, (0, 0, 0))
    curve = [(r * math.cos(a) ** 0.92 + 0.02, 31.3 + 10.4 * math.sin(a)) for a in [math.pi / 2 * i / 10 * 0.9 for i in range(11)]]
    k.turned(slate, curve, 36, (0, 0, 0))
    for i in range(n):
        a = TAU * i / n
        k.pipe(gold, [(math.cos(a) * (q + 0.05), y, math.sin(a) * (q + 0.05)) for q, y in curve], 0.2, 4)
        G = around(TAU * (i + 0.5) / n, r * 0.94, 0, 0, 0)
        k.poly(pane, *disc(G, 0.62, 0.26, 0, 34.4, 12))
        k.grid(gold, [disc(G, q, d, 0, 34.4, 12) for q, d in ((1.0, -0.6), (1.0, 0.35), (0.66, 0.35), (0.62, 0.2))], True, 30)
        for y, q in ((32.6, 0.985), (37.4, 0.8)):
            k.ball(gold, 0.34, around(TAU * (i + 0.5) / n, r * q, 0, 0, 0)(0, y, 0.1), segs=6, rings=4)
    top_y = curve[-1][1]
    k.turned(gold, [(2.3, top_y - 0.6), (2.5, top_y), (2.5, top_y + 0.4), (1.7, top_y + 0.5)], 16, (0, 0, 0))
    k.turned(pane, [(1.15, top_y), (1.15, top_y + 4.2)], 8, (0, 0, 0))
    for i in range(8):
        k.box(trim, (0.36, 4.2, 0.4), (0, top_y + 0.4, 0), around(TAU * i / 8, 1.5, 0, 0, 0))
    k.turned(lead, [(1.95, top_y + 4.5), (1.95, top_y + 4.9), (1.4, top_y + 6.0), (0.6, top_y + 7.0), (0.1, top_y + 8.2)], 16, (0, 0, 0))
    k.ball(gold, 0.42, (0, top_y + 8.5, 0), segs=8, rings=6)
    k.box(gold, (0.12, 2.2, 0.12), (0, top_y + 8.6, 0))
    k.box(gold, (0.12, 0.12, 1.1), (0, top_y + 9.9, 0))
    return k.node("institut-de-france", 5.0, 0.52, 10, broad=True)



# ------------------------------------------------------------------- Pont Alexandre III

def pont_alexandre():
    # One low arch of pale steel right across the river, bronze lamps down both sides, and at each corner a stone
    # pillar with a winged horse in gold on top. ( The road over it is the game's: icon-places.js's `deck`. )
    k = Kit()
    steel, dark = mat("pa_steel", 0xA3B0A6, 0.5, 0.2), mat("pa_dark", 0x5E6A64, 0.65, 0.2)
    stone, trim = mat("pa_stone", 0xD8CBB0, 0.9), mat("pa_trim", 0xE8DDC6, 0.86)
    gold, bronze = mat("pa_gold", 0xE4B23A, 0.3, 0.6), mat("pa_bronze", 0x5B5138, 0.5, 0.45)
    copper, walk = mat("pa_copper", 0x6E8F7C, 0.6, 0.3), mat("pa_walk", 0xB9B4A8, 0.94)
    globe = mat("pa_globe", 0xF6EFD8, 0.3, 0, 0xFFE9B8, 0.9)
    R, W = 74.0, 20.0
    at = level(R, 9.8, 8.2, 7.8)
    xs = run(-R, R, 5)
    A = 56.5
    foot, crown = 2.2, at(0) - 1.35
    low = lambda x: foot + (crown - foot) * (1 - (x / A) ** 2)  # noqa: E731
    ax = run(-A, A, 4.75)
    # The arch: seven ribs, uprights from them to the road, wind bars across.
    for z in (-W + 0.5, -13, -6.5, 0, 6.5, 13, W - 0.5):
        edge = abs(z) > 15
        m = steel if edge else dark
        for a, b in ((-0.28, 0.0), (0.28, 0.0)):
            k.grid(m, [[(x, low(x) + y, z + a) for x in ax] for y in (0, 0.95)], angle=20)
        for y in (0, 0.95):
            k.grid(m, [[(x, low(x) + y, z + a) for x in ax] for a in (-0.42, 0.42)], angle=20)
        for x in ax:
            if at(x) - 0.8 - low(x) > 1.2:
                k.box(m, (0.26, at(x) - 1.6 - low(x), 0.3), (x, low(x) + 0.9, z))
    for i in range(1, 12):
        x = mix(-A, A, i / 12)
        k.box(dark, (0.3, 0.3, 2 * W - 1), (x, low(x) + 0.3, 0))
    # The road's bed, the footways, the long fascia with its garlands of river plants, the parapet.
    ribbon(k, dark, xs, -10.4, 10.4, lambda x: at(x) - 0.26, 0.5)
    for e in (-1, 1):
        ribbon(k, walk, xs, e * 10.2, e * W, lambda x: at(x) + 0.2, 0.5, dark)
        k.grid(trim, [[(x, at(x) + 0.21, e * q) for x in xs] for q in (10.1, 10.45)], angle=20)
        for y0, y1, d in ((-1.0, -0.72, 0.42), (-0.72, 0.02, 0.16), (0.02, 0.32, 0.5)):
            k.grid(steel, [[(x, at(x) + y, e * (W + q)) for x in xs] for y, q in ((y0, 0), (y0, d), (y1, d), (y1, 0))], angle=20)
        n = 36
        for i in range(n):
            a, b = mix(-R + 3, R - 3, i / n), mix(-R + 3, R - 3, (i + 1) / n)
            pts = [(mix(a, b, j / 6), at(mix(a, b, j / 6)) - 0.2 - 1.05 * math.sin(math.pi * j / 6), e * (W + 0.5)) for j in range(7)]
            k.pipe(copper, pts, [0.09, 0.16, 0.22, 0.25, 0.22, 0.16, 0.09], 5)
            k.ball(gold, 0.27, (a, at(a) - 0.3, e * (W + 0.5)), segs=7, rings=5)
        F = Frame((0, 0, e * (W - 0.1)), (1, 0), (0, e))
        n = 90
        for y0, y1, h in ((0.2, 0.5, 0.36), (1.12, 1.32, 0.42)):
            k.grid(steel, [[(x, at(x) + y, e * (W - 0.1) + q) for x in xs] for y, q in ((y0, -h / 2), (y1, -h / 2), (y1, h / 2), (y0, h / 2))], angle=20)
        for i in range(n):
            x = mix(-R, R, (i + 0.5) / n)
            k.turned(steel, [(0.1, 0.5), (0.17, 0.68), (0.08, 0.95), (0.13, 1.12)], 5, F(x, at(x), 0), angle=60)
        # Bronze lamps: three arms and a tall middle, all glass globes; at the ends, cherubs dance round them.
        for i in range(7):
            x = mix(-52, 52, i / 6)
            y, z = at(x) + 0.3, e * (W - 0.1)
            big = i in (0, 6)
            k.box(steel, (1.0, 1.2, 0.8), (x, y - 0.1, z))
            k.turned(bronze, [(0.42, 1.1), (0.46, 1.3), (0.2, 1.6), (0.26, 2.3), (0.13, 2.7), (0.11, 4.1), (0.2, 4.3), (0.08, 4.6), (0.07, 5.0)], 8, (x, y, z), angle=50)
            for j in range(3 if not big else 5):
                a = TAU * j / (3 if not big else 5) + math.pi / 2
                c, q = math.cos(a), math.sin(a)
                k.pipe(bronze, [(x, y + 3.7, z), (x + c * 0.5, y + 3.5, z + q * 0.5), (x + c * 0.85, y + 3.75, z + q * 0.85), (x + c * 0.85, y + 4.05, z + q * 0.85)], 0.055, 5)
                k.ball(globe, 0.27, (x + c * 0.85, y + 4.3, z + q * 0.85), segs=8, rings=6)
            k.ball(globe, 0.33, (x, y + 5.3, z), segs=8, rings=6)
            if big:
                for j in range(4):
                    a = TAU * (j + 0.5) / 4
                    person(k, bronze, (x + math.cos(a) * 0.55, y + 1.05, z + math.sin(a) * 0.45), 1.35, 6)
        # In the middle, two nymphs of hammered copper either side of a shield.
        M = facing(0, e * (W + 0.5), 0, e)
        k.poly(gold, *disc(M, 1.0, 0.42, 0, at(0) - 0.5, 16))
        k.grid(copper, [disc(M, q, d, 0, at(0) - 0.5, 16) for q, d in ((1.35, 0), (1.35, 0.45), (1.0, 0.5))], True, 30)
        for g in (-1, 1):
            k.pipe(copper, [M(g * 3.4, at(0) - 1.7, 0.3), M(g * 2.7, at(0) - 1.0, 0.5), M(g * 2.0, at(0) - 0.3, 0.6), M(g * 1.6, at(0) + 0.5, 0.6)], [0.16, 0.36, 0.42, 0.3], 8)
            k.ball(copper, 0.27, M(g * 1.5, at(0) + 0.95, 0.65), segs=8, rings=6)
            k.pipe(copper, [M(g * 1.7, at(0) + 0.4, 0.7), M(g * 1.2, at(0) + 0.1, 0.8), M(g * 0.8, at(0) + 0.3, 0.7)], 0.11, 5)
    # The abutments, then the four pillars, a little askew as the river is.
    for e in (-1, 1):
        k.box(stone, (R - A + 0.4, at(R) - 0.6 + 3, 2 * W + 1.0), (e * (A + (R - A) / 2), -3, 0))
        F = facing(e * (A - 0.25), 0, -e, 0)
        for y in (1.6, 3.6, 5.6):
            ledge(k, trim, F, -W - 0.5, W + 0.5, y, 0.22, 0, 0.12)
        for x, q in (((57.5, -25.5), (63.0, 23.5)) if e > 0 else ((-74.0, -24.5), (-69.0, 24.0))):
            z, y0 = math.copysign(1, q), at(R) - 0.3
            k.box(stone, (6.4, 8.0, 6.4), (x, y0 - 9.4, q))
            k.box(trim, (6.4, 0.9, 6.4), (x, y0 - 1.5, q))
            k.box(trim, (6.0, 1.4, 6.0), (x, y0 - 0.7, q))
            k.box(stone, (5.2, 2.6, 5.2), (x, y0 + 0.7, q))
            k.box(trim, (5.7, 0.5, 5.7), (x, y0 + 3.3, q))
            k.box(stone, (3.0, 9.2, 3.0), (x, y0 + 3.8, q))
            for a, b in SIDES:
                G = facing(x + a * 1.5, q + b * 1.5, a, b)
                k.poly(trim, *[G(s, y0 + y, 0.06) for s, y in ((-0.8, 5.2), (0.8, 5.2), (0.8, 11.4), (-0.8, 11.4))])
                k.pipe(gold, [G(math.cos(TAU * j / 12) * 0.6, y0 + 9.6 + math.sin(TAU * j / 12) * 0.6, 0.16) for j in range(13)], 0.1, 4, caps=False)
            for a in (-1, 1):
                for b in (-1, 1):
                    k.column(trim, Frame((x, y0 + 3.8, q), (1, 0), (0, 1)), a * 1.85, b * 1.85, 0, 9.0, 0.44, 12)
            k.box(trim, (5.3, 0.8, 5.3), (x, y0 + 12.8, q))
            k.box(trim, (6.0, 0.5, 6.0), (x, y0 + 13.6, q))
            k.box(stone, (4.2, 1.1, 4.2), (x, y0 + 14.1, q))
            # (Fame, holding back a winged horse that rears toward the river's bank.)
            turn = 0.0 if e > 0 else math.pi
            horse(k, gold, (x - math.cos(turn) * 0.3, y0 + 15.2, q), 3.9, turn, False, 0.34)
            c = math.cos(turn)
            for g in (-1, 1):
                # (Its wings: six long feathers fanned out from the shoulder, up and back.)
                for j in range(6):
                    lift = mix(1.25, 0.15, j / 5)
                    long = mix(3.5, 2.0, j / 5)
                    root = (x + c * (0.25 - j * 0.16), y0 + 17.75 - j * 0.09, q + g * 0.42)
                    dx, dy, dz = -c * math.cos(lift), math.sin(lift), g * 0.42
                    tip = (root[0] + dx * long, root[1] + dy * long, root[2] + dz * long)
                    mid = tuple(mix(u, v, 0.62) for u, v in zip(root, tip))
                    wide = 0.34
                    sx, sy = c * dy * wide, math.cos(lift) * wide
                    ring = [root, (mid[0] + sx, mid[1] + sy, mid[2]), tip, (mid[0] - sx, mid[1] - sy, mid[2])]
                    k.add(gold, ring, [(0, 1, 2, 3)], 60)
                    k.add(gold, [(u, v, w + g * 0.05) for u, v, w in ring], [(3, 2, 1, 0)], 60)
            statue(k, gold, (x + math.cos(turn) * 0.7, y0 + 15.2, q - z * 1.1), 3.3, turn)
            k.pipe(gold, [(x + math.cos(turn) * 0.8, y0 + 17.8, q - z * 1.3), (x + math.cos(turn) * 1.1, y0 + 19.6, q - z * 1.5)], [0.07, 0.16], 5)
            # A seated figure of France at the foot, a stone lion led by a child on the bank's side.
            person(k, trim, (x - e * 3.3, y0 + 0.7, q), 3.0, 8)
            k.box(trim, (1.6, 1.4, 2.2), (x - e * 3.2, y0 - 0.2, q))
    return k.node("pont-alexandre-iii", 5.0, 0.5, 12)


BUILD = {f.__name__.replace("_", "-"): f for f in (centre_pompidou, moulin_rouge, sainte_chapelle, tour_saint_jacques, tour_montparnasse, arc_du_carrousel, hotel_de_ville, musee_dorsay, saint_sulpice, palais_de_chaillot, institut_de_france)}
BUILD["pont-alexandre-iii"] = pont_alexandre

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
