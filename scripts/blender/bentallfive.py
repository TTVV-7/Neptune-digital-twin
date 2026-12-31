"""Bentall 5 in Vancouver ( 2007, 550 Burrard Street ): two bowed walls of blue glass that stand past each other like cupped hands, a dark slot
up either end where they don't quite meet, on a low block of dark stone. Its plan is from OpenStreetMap and its heights from the public lidar;
the photo was only looked at. python bentallfive.py OUT id [preview]. x runs north-east along Burrard Street, whose side is -z; y 0 is its sidewalk."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brickwork import bar, edge  # noqa: E402
from glasstower import Even, Skin, curtain, gravel, lid, out, parapet, plain, right, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look  # noqa: E402

FLOOR, BASE, ROOF, RIM = 3.9, 17.4, 134.4, 139.0
STREET = [(-29.8, -3.7), (-19.0, -15.5), (-10.7, -24.0), (-7.0, -26.3), (-2.9, -27.5), (0.0, -27.4), (4.3, -26.4), (6.5, -24.9), (10.2, -22.6), (22.5, -10.1), (27.4, -4.6)]
COURT = [(26.8, 0.0), (22.1, 4.0), (17.8, 8.3), (13.3, 13.2), (7.8, 18.0), (4.5, 20.5), (1.1, 21.7), (-2.4, 21.9), (-5.2, 21.5), (-8.2, 20.5), (-11.6, 17.5), (-20.5, 8.5), (-26.4, 2.4), (-28.6, -0.4)]
BLOCK = [(9.1, -27.3), (28.0, -27.2), (27.9, -1.6), (27.3, 18.9), (26.5, 48.7), (-27.3, 48.3), (-26.8, 39.3), (-25.5, 38.7), (-25.7, 7.1)]


def bowed(pts, steps=5):
    """A line eased through its points, so that the curve doesn't show its corners."""
    P = [pts[0]] + list(pts) + [pts[-1]]
    got = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        n = steps if math.dist(b, c) < 8 else 3
        for i in range(n):
            t = i / n
            got.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    got.append(tuple(pts[-1]))
    lean = [got[0]]
    for p in got[1:-1]:
        if math.dist(p, lean[-1]) > 1.6:
            lean.append(p)
    return lean + [got[-1]]


def inward(line, d):
    """An open line moved d to its inside."""
    got = []
    for i, p in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        w = math.dist(a, b)
        got.append((p[0] - (b[1] - a[1]) / w * d, p[1] + (b[0] - a[0]) / w * d))
    return got


def build(name):
    glass = Skin(curtain("bf_glass", 0x6b98bf, 0x37597c, 0x2c4258, 4, 8, 0x627f98, 0.12, 0.03, 0.03, 0x7f95a6, 0.02, 0.10, 0.72, 0.08, 5), 1.0)
    slot = Skin(curtain("bf_slot", 0x3c5468, 0x223444, 0x1c2731, 4, 4, 0x4c5f6e, 0.2, 0.05, 0.03, 0x8a979f, 0.02, 0.08, None, 0.15, 6, 64, 32), 1.0)
    front = Skin(curtain("bf_front", 0x5d7482, 0x2c3a44, 0x23282c, 1, 4, None, 0.1, 0.03, 0.0, 0x9aa3a6, 0.12, 0.12, 0.3, 0.1, 7), 1.0)
    rail = Even(plain("bf_rail", 0x5f788d, 0.35), 6.0)
    dark = Even(plain("bf_dark", 0x26303a, 0.5), 6.0)
    wall = Even(plain("bf_wall", 0x55575a, 0.45, 0.05), 6.0)
    cap = Even(plain("bf_cap", 0x77797b, 0.5), 6.0)
    top = Even(gravel("bf_roof", 0x8d8f8c), 6.0)
    street, court = bowed(STREET), bowed(COURT)
    # ( `right` wants a closed plan: both lines already run with their outside on the left. )
    for line, foot in ((street, 6.0), (court, BASE)):
        n = math.floor((RIM - foot) / FLOOR)
        wrap(glass, line, line, foot, RIM, 12.0, 4 * FLOOR, False, v=((foot - BASE) / FLOOR % 4) / 4)
        inner = inward(line, 0.5)
        # the walls stand on past the roof as screens: their backs, their edges and a rail along the top
        wrap(dark, inner[::-1], inner[::-1], ROOF, RIM, 6, 6, False)
        for a, b, c, d in zip(line, line[1:], inner[1:], inner):
            rail.poly((d[0], RIM, d[1]), (c[0], RIM, c[1]), (b[0], RIM, b[1]), (a[0], RIM, a[1]))
        for a, b in ((inner[0], line[0]), (line[-1], inner[-1])):
            F = edge(a, b)
            rail.poly(F(F.long / 2, foot), F(-F.long / 2, foot), F(-F.long / 2, RIM), F(F.long / 2, RIM))
        # a thin rail at each floor, standing off the glass
        for i in range(n + 1):
            y = BASE + (i + math.ceil((foot - BASE) / FLOOR)) * FLOOR
            if not foot + 1 < y < RIM - 1:
                continue
            o = inward(line, -0.14)
            for a, b, c, d in zip(o, o[1:], line[1:], line):
                rail.poly((b[0], y - 0.11, b[1]), (a[0], y - 0.11, a[1]), (a[0], y + 0.11, a[1]), (b[0], y + 0.11, b[1]))
                rail.poly((d[0], y + 0.11, d[1]), (c[0], y + 0.11, c[1]), (b[0], y + 0.11, b[1]), (a[0], y + 0.11, a[1]))
                rail.poly((c[0], y - 0.11, c[1]), (d[0], y - 0.11, d[1]), (a[0], y - 0.11, a[1]), (b[0], y - 0.11, b[1]))
    # up either end, between the two walls: a strip of glass set back, and beside it a slot deeper still
    for a, b, deep in ((street[-1], court[0], 1.1), (court[-1], street[0], 0.7)):
        F = edge(a, b)
        h = F.long / 2
        m = -h + F.long * 0.42
        for s0, s1, d, skin, y1 in ((-h, m, -deep * 3, dark, ROOF + 1), (m, h, -deep, slot, ROOF + 2.6)):
            k = len(skin.pts)
            u, v = (s1 - s0) / 6.0, (y1 - BASE + FLOOR * 4) / (4 * FLOOR)
            if skin is dark:
                skin.poly(F(s1, 0, d), F(s0, 0, d), F(s0, y1, d), F(s1, y1, d))
            else:
                skin.pts += [F(s0, BASE - FLOOR * 4, d), F(s1, BASE - FLOOR * 4, d), F(s1, y1, d), F(s0, y1, d)]
                skin.at += [(0, 0), (u, 0), (u, v), (0, v)]
                skin.faces.append((k + 3, k + 2, k + 1, k))
        dark.poly(F(m, 0, -deep), F(m, 0, -deep * 3), F(m, ROOF + 2.6, -deep * 3), F(m, ROOF + 2.6, -deep))
        dark.poly(F(-h, 0, -deep * 3 - 0.4), F(-h, 0, 0), F(-h, ROOF, 0), F(-h, ROOF, -deep * 3 - 0.4))
        dark.poly(F(h, 0, 0), F(h, 0, -deep * 3), F(h, ROOF, -deep * 3), F(h, ROOF, 0))
        dark.poly(F(m, ROOF + 2.6, -deep), F(m, ROOF + 2.6, -deep * 3), F(h, ROOF + 2.6, -deep * 3), F(h, ROOF + 2.6, -deep))
        for i in range(30):                                     # ( the floors' ends, seen across the slot )
            y = BASE + (i + 1) * FLOOR
            bar(rail, F, -h, m, y - 0.2, y + 0.2, -deep * 3, -deep * 1.6)
    plan = inward(street, 0.45) + inward(court, 0.45)
    lid(top, plan, ROOF)
    house = right([(-13, -11), (12, -11), (12, 9), (-13, 9)])
    wrap(dark, house, house, ROOF, ROOF + 3.4, 6, 6)
    lid(top, house, ROOF + 3.4)
    for x in (-8, -2.5, 3, 8.5):                                # the cooling fans
        ring = [(x + 1.9 * math.cos(t * math.pi / 6), -1 + 1.9 * math.sin(t * math.pi / 6)) for t in range(12)]
        ring = right(ring)
        wrap(cap, ring, ring, ROOF + 3.4, ROOF + 4.3, 6, 6)
        lid(dark, ring, ROOF + 4.3)

    # along Burrard Street the glass stops over a tall lobby behind round columns
    lobby = inward(street, 2.2)
    wrap(front, lobby, lobby, -2.5, 6.0, 8, 8.5, False, v=0)
    for a, b, c, d in zip(street, street[1:], lobby[1:], lobby):
        cap.poly((c[0], 6.0, c[1]), (d[0], 6.0, d[1]), (a[0], 6.0, a[1]), (b[0], 6.0, b[1]))
    line, gone = inward(street, 0.7), 0.0
    for a, b in zip(line, line[1:]):
        w = math.dist(a, b)
        gone += w
        if gone > 7.5 and b[0] < 8:
            gone = 0.0
            ring = right([(b[0] + 0.5 * math.cos(t * math.pi / 5), b[1] + 0.5 * math.sin(t * math.pi / 5)) for t in range(10)])
            wrap(cap, ring, ring, -2.5, 6.0, 6, 6)

    # the low block: a frame of dark stone, tall windows in pairs of floors, shopfronts under a thin canopy
    block = BLOCK
    for a, b in zip(block, block[1:]):
        F = edge(a, b)
        h = F.long / 2
        if F.long < 3:
            wall.poly(F(h, -3), F(-h, -3), F(-h, BASE), F(h, BASE))
            continue
        n = max(1, round(F.long / 7.6))
        w = F.long / n
        k = len(front.pts)
        for y0, y1, v1 in ((-3, 5.6, 1.0), (6.6, 10.4, 0.45), (11.6, 15.4, 0.45)):
            k = len(front.pts)
            front.pts += [F(-h, y0, -0.7), F(h, y0, -0.7), F(h, y1, -0.7), F(-h, y1, -0.7)]
            front.at += [(0, 0), (F.long / 8, 0), (F.long / 8, v1), (0, v1)]
            front.faces.append((k + 3, k + 2, k + 1, k))
        for y0, y1 in ((5.6, 6.6), (10.4, 11.6), (15.4, BASE)):
            bar(wall, F, -h, h, y0, y1, -0.7, 0.0)
        for i in range(n + 1):
            s = -h + i * w
            s0, s1 = max(-h, s - 0.65), min(h, s + 0.65)
            bar(wall, F, s0, s1, -3, BASE, -0.7, 0.06, False)
        for i in range(n):                                      # mullions, and the canopy over each shopfront
            s = -h + i * w
            for j in (1, 2, 3):
                x = s + 0.65 + (w - 1.3) * j / 4
                for y0, y1 in ((6.6, 10.4), (11.6, 15.4)):
                    bar(dark, F, x - 0.05, x + 0.05, y0, y1, -0.7, -0.55, False)
            bar(rail, F, s + 0.8, s + w - 0.8, 4.3, 4.5, -0.6, 1.5)
        bar(cap, F, -h, h, BASE, BASE + 0.25, -0.5, 0.15)
        # a glass rail round the terrace
        slot.poly(F(h, BASE + 0.25, -0.4), F(-h, BASE + 0.25, -0.4), F(-h, BASE + 1.25, -0.4), F(h, BASE + 1.25, -0.4))
        slot.poly(F(-h, BASE + 0.25, -0.45), F(h, BASE + 0.25, -0.45), F(h, BASE + 1.25, -0.45), F(-h, BASE + 1.25, -0.45))
        bar(cap, F, -h, h, BASE + 1.2, BASE + 1.3, -0.48, -0.36)
    lid(top, block + [(-15, 5), (5, -15)], BASE)
    for x0, x1, z0, z1, t in ((-20, -4, 30, 42, 3.2), (4, 18, 32, 41, 2.4)):
        r = right([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        wrap(wall, r, r, BASE, BASE + t, 6, 6)
        lid(top, r, BASE + t)
    o = join([s.solid("bf" + str(i)) for i, s in enumerate((glass, slot, front, rail, dark, wall, cap, top))], name)
    shade(o, 6.0, 0.5, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 68, 0), 190, ((110, -8), (230, 12)), 900)
        look(sys.argv[3] + "-low", (14, 12, -10), 62, ((125, 4), (60, 6)), 900)
        look(sys.argv[3] + "-top", (0, 130, 0), 75, ((120, 25),), 900)
