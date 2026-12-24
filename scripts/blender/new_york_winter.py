"""New York in winter for City Drive (new-york.py makes it): Bryant Park's old granite fountain, and from the end of October its rink with the
glass lodge at its end, the round huts beside it and icicles on the fountain, its Christmas tree; Central Park's Wollman Rink with the terrace
curving round it, and its ice. (icon-places.js's `season` says which weeks; the people on the ice are skaters.js's, the market round the park
season-kit.js's.) Both parks' models: +x uptown, +z toward Fifth Avenue.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND, jet, plume, spray, water  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402

g = GROUND
# Where the fountain is, the rink's middle, its halves and how round its corners are, and the tree.
FOUNTAIN, RINK, HALF, ROUND, TREE = (2.9, -84.2), (2.5, -32.0), (15.2, 26.0), 8.5, (2.5, -67.5)


def oblong(x, z, a, b, r, n=9):
    """The corners of a box with round corners, ( x, z ), run round one way."""
    out = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, TAU / 4), (-1, -1, TAU / 2), (1, -1, TAU * 3 / 4)):
        out += [(x + sx * (a - r) + math.cos(a0 + TAU / 4 * i / n) * r, z + sz * (b - r) + math.sin(a0 + TAU / 4 * i / n) * r) for i in range(n + 1)]
    return out


def boards(k, ring, ring_out, y, white, kick, rail, high=1.08):
    """A rink's boards: a yellow strip at the foot, white above, a rail on top."""
    for m, y0, y1, q in ((kick, 0, 0.2, 0), (white, 0.2, high, 0)):
        k.grid(m, [[(x, y + h, z) for x, z in ring] for h in (y0, y1)], True, 60)
    k.grid(rail, [[(x, y + high, z) for x, z in ring], [(x, y + high + 0.06, z) for x, z in ring], [(x, y + high + 0.06, z) for x, z in ring_out], [(x, y + high, z) for x, z in ring_out]], True, 30)
    k.grid(white, [[(x, y + h, z) for x, z in ring_out] for h in (high, -0.3)], True, 60)


def letters(k, m, F, text, s, y, high, d=0.0, r=0.07):
    from america import LETTERS
    w = high * 0.62
    step = w * 1.42
    at = s - step * (len(text) - 1) / 2 - w / 2
    for c in text:
        for line in LETTERS.get(c, ()):
            k.pipe(m, [F(2 * s - at - x * w, y + v * high, d) for x, v in line], r, 5)
        at += step


def bryant_fountain():
    # The Lowell fountain of 1912: a wide bowl of pink granite on a stem, four scrolls at its foot spouting into a round pool.
    k = Kit()
    pink, pale, wet, foam = mat("granite_pink", 0xC4A08C, 0.6), mat("granite", 0xB3AA9C, 0.85), water(), spray()
    at = (FOUNTAIN[0], 0, FOUNTAIN[1])
    X, Z = FOUNTAIN
    k.turned(pale, [(6.9, g - 0.6), (6.9, g + 0.12), (6.2, g + 0.12), (6.15, g + 0.5), (6.3, g + 0.56), (6.3, g + 0.68), (5.5, g + 0.68), (5.45, g + 0.56), (5.45, g + 0.2)], 44, at, angle=30)
    k.poly(wet, *[(X + math.cos(-TAU * i / 40) * 5.5, g + 0.46, Z + math.sin(-TAU * i / 40) * 5.5) for i in range(40)])
    k.box(pink, (2.5, 0.75, 2.5), (X, g + 0.1, Z), taper=0.94)
    k.box(pink, (2.7, 0.14, 2.7), (X, g + 0.85, Z))
    k.box(pink, (2.1, 0.85, 2.1), (X, g + 0.99, Z), taper=0.86)
    k.box(pink, (2.0, 0.12, 2.0), (X, g + 1.84, Z))
    k.turned(pink, [(0.95, g + 1.96), (0.98, g + 2.06), (0.62, g + 2.2), (0.55, g + 2.5), (0.72, g + 2.72), (0.95, g + 2.8), (1.7, g + 3.02), (2.35, g + 3.42), (2.6, g + 3.82), (2.72, g + 3.86), (2.72, g + 3.98), (2.52, g + 3.98), (2.4, g + 3.8), (0.01, g + 3.72)], 40, at, angle=34)
    k.poly(wet, *[(X + math.cos(-TAU * i / 32) * 2.45, g + 3.9, Z + math.sin(-TAU * i / 32) * 2.45) for i in range(32)])
    for i in range(4):
        a = TAU * i / 4 + TAU / 8
        c, s = math.cos(a), math.sin(a)
        P = lambda r, y, w=0.0: (X + c * r - s * w, g + y, Z + s * r + c * w)  # noqa: E731,B023
        # A scroll: rolled at the top and out at the foot, a ram's head's worth of carving on it, and its water.
        line = [(1.1, 1.8), (1.42, 1.7), (1.52, 1.36), (1.62, 1.02), (1.95, 0.86), (2.2, 0.72), (2.24, 0.42), (2.02, 0.3), (1.84, 0.42), (1.9, 0.56)]
        for w in (-0.27, 0.27):
            k.pipe(pink, [P(r, y, w) for r, y in line], 0.11, 6)
        k.grid(pink, [[P(r, y, -0.27) for r, y in line[:7]], [P(r, y, 0.27) for r, y in line[:7]]], angle=50)
        k.ball(pink, 0.24, P(2.2, 0.98), (1, 1, 1), 9, 7)
        jet(k, foam, P(2.4, 1.0), P(4.5, 0.46), 0.35, 0.045, 10)
        k.turned(foam, [(0.34, g + 0.47), (0.12, g + 0.62)], 9, (P(4.5, 0)[0], 0, P(4.5, 0)[2]), angle=80)
    plume(k, foam, (X, g + 3.9, Z), 2.6, 0.12)
    for i in range(30):
        a = TAU * i / 30
        jet(k, foam, (X + math.cos(a) * 2.72, g + 3.97, Z + math.sin(a) * 2.72), (X + math.cos(a) * 2.95, g + 0.47, Z + math.sin(a) * 2.95), 0.06, 0.022, 4)
    return k.node("bryant-fountain", 3.0, 0.5, 14)


def hut(k, x, z, r, frame, pane, floor, dark):
    """A clear round hut to sit in: a dome of panes in a white frame, its door to the rink."""
    rows = [(1.0, 0.0), (0.98, 0.42), (0.82, 0.82), (0.5, 1.1), (0.0, 1.22)]
    n = 10
    k.turned(floor, [(r + 0.25, g - 0.2), (r + 0.25, g + 0.1), (0.01, g + 0.1)], 20, (x, 0, z), angle=30)
    on = lambda i, j, q=1.0: (x + math.cos(TAU * (j + i / 2) / n) * rows[i][0] * r * q, g + 0.1 + rows[i][1] * r * q, z + math.sin(TAU * (j + i / 2) / n) * rows[i][0] * r * q)  # noqa: E731
    for i in range(4):
        for j in range(n):
            a, b, c, d = on(i, j), on(i, j + 1), on(i + 1, j), on(i + 1, j + 1) if i < 3 else None
            k.poly(pane, a, c, b)
            if d:
                k.poly(pane, b, c, d)
            for p, q in ((a, b), (a, c), (b, c)):
                k.pipe(frame, [p, q], 0.028, 3, caps=False)
    k.turned(dark, [(0.5, g + 0.1), (0.5, g + 0.75), (0.62, g + 0.8), (0.01, g + 0.8)], 10, (x, 0, z))


def bryant_rink():
    # The rink on the lawn, 52 m by 30, its deck of planks, its lights on white posts with strings of bulbs between them, the glass lodge
    # across its end and round clear huts along its side.
    k, dice = Kit(), random.Random(11)
    ice, white, kick, rail = mat("br_ice_beam_w", 0xE4EEF3, 0.14), mat("br_board", 0xF1F3F3, 0.45), mat("br_kick", 0xE6B72E, 0.5), mat("br_rail", 0x3A6EA5, 0.4)
    plank, steel, pane, dark = mat("br_plank", 0x8D7B66, 0.85), mat("br_steel", 0xEDEFEF, 0.4, 0.1), mat("br_pane", 0x64808C, 0.14, 0.4), mat("br_floor", 0x55585A, 0.8)
    bulb, neon, red = mat("br_bulb", 0xFFF1D0, 0.4, 0, 0xFFE2A8, 1.5), mat("br_neon", 0xFF5FC4, 0.4, 0, 0xFF3DB4, 1.4), mat("br_cloth", 0xC9282D, 0.85)
    (X, Z), (a, b), r = RINK, HALF, ROUND
    y = g + 0.32
    deck = oblong(X, Z, a + 3.4, b + 3.4, r + 3.4)
    k.grid(plank, [[(x, y0, z) for x, z in deck] for y0 in (g - 0.6, y)], True, 30)
    inner = oblong(X, Z, a, b, r)
    k.grid(plank, [[(x, y, z) for x, z in deck], [(x, y, z) for x, z in inner]], True, 30)
    k.poly(ice, *[(x, y + 0.03, z) for x, z in reversed(inner)])
    boards(k, inner, oblong(X, Z, a + 0.14, b + 0.14, r + 0.14), y, white, kick, rail)
    # The lights, and the strings of bulbs from each to the next.
    posts = [(X + sx * (a + 1.9), Z + z) for sx in (-1, 1) for z in (-19, 0, 19)]
    tops = []
    for x, z in posts:
        k.box(white, (0.55, 5.6, 0.55), (x, y, z), taper=0.9)
        k.box(rail, (0.6, 0.5, 0.6), (x, y + 0.6, z))
        k.box(steel, (0.8, 0.12, 0.8), (x, y + 5.6, z))
        e = -1 if x > X else 1
        for q in (-0.55, 0, 0.55):
            k.box(dark, (0.3, 0.34, 0.42), (x + e * 0.3, y + 5.74, z + q))
            k.box(bulb, (0.04, 0.26, 0.34), (x + e * 0.47, y + 5.78, z + q))
        tops.append((x, y + 5.7, z))
    for p, q in ((0, 1), (1, 2), (3, 4), (4, 5), (0, 3), (1, 4), (2, 5), (0, 4), (1, 5)):
        A, B = tops[p], tops[q]
        n = round(math.dist(A, B) / 1.15)
        line = [(mix(A[0], B[0], i / n), mix(A[1], B[1], i / n) - 4 * math.dist(A, B) * 0.045 * (i / n) * (1 - i / n), mix(A[2], B[2], i / n)) for i in range(n + 1)]
        k.pipe(dark, line[::2] + ([line[-1]] if n % 2 else []), 0.016, 3, caps=False)
        for p1 in line[1:-1]:
            k.ball(bulb, 0.075, (p1[0], p1[1] - 0.08, p1[2]), segs=5, rings=3)
    # The lodge across the end by the library: white steel round tall glass, a deep white edge to its roof, its name lit up over the ice.
    z0, z1, x0, x1, high = 1.0, 9.6, X - 18.5, X + 18.5, 4.7
    k.box(plank, (x1 - x0 + 1, 0.9, z1 - z0 + 1), ((x0 + x1) / 2, g - 0.6, (z0 + z1) / 2))
    sides = ((Frame((X, 0, z0), (1, 0), (0, -1)), 18.5, 12), (Frame((X, 0, z1), (-1, 0), (0, 1)), 18.5, 12), (Frame((x0, 0, (z0 + z1) / 2), (0, -1), (-1, 0)), (z1 - z0) / 2, 3), (Frame((x1, 0, (z0 + z1) / 2), (0, 1), (1, 0)), (z1 - z0) / 2, 3))
    for F, half, n in sides:
        k.poly(pane, F(-half, g + 0.3, 0), F(half, g + 0.3, 0), F(half, g + high, 0), F(-half, g + high, 0))
        for i in range(n + 1):
            s = mix(-half, half, i / n)
            k.box(steel, (0.18, high - 0.3, 0.2), (s, g + 0.3, 0.06), F)
        for h in (0.3, 2.5, high - 0.25):
            k.box(steel, (half * 2, 0.14, 0.16), (0, g + h, 0.05), F)
    k.box(steel, (x1 - x0 + 1.6, 0.75, z1 - z0 + 1.6), (X, g + high, (z0 + z1) / 2))
    F = sides[0][0]
    k.box(dark, (13.4, 1.7, 0.25), (0, g + high + 0.75, 0.2), F)
    letters(k, neon, F, "THE LODGE", 0, g + high + 1.12, 1.0, 0.42, 0.07)
    for i in range(int((x1 - x0) / 1.1)):
        k.ball(bulb, 0.07, F(-18 + i * 1.1, g + high - 0.04, 0.86), segs=5, rings=3)
    for i in range(7):
        x = x0 + 3 + i * 5.2
        k.pipe(steel, [(x, g, -1.4), (x, g + 2.75, -1.4)], 0.035, 5)
        k.turned(red, [(1.35, g + 2.2), (0.02, g + 2.8)], 8, (x, 0, -1.4), angle=20)
        k.turned(red, [(1.33, g + 2.19), (0.02, g + 2.74)][::-1], 8, (x, 0, -1.4), angle=20)
        k.turned(plank, [(0.4, g + 0.35), (0.4, g + 1.05), (0.46, g + 1.08), (0.01, g + 1.08)], 8, (x, 0, -1.4))
    for i in range(7):
        hut(k, X + a + 7.0, -53 + i * 6.4, 1.75, steel, pane, plank, dark)
    # The fountain, frozen where its water runs over the bowl.
    frost = mat("br_frost", 0xDDEAF0, 0.2)
    fx, fz = FOUNTAIN
    for i in range(46):
        u = TAU * i / 46
        if math.sin(u * 2 + 0.6) > 0.72:
            continue
        long = dice.uniform(0.25, 0.7) if i % 3 else dice.uniform(0.9, 1.9)
        k.pipe(frost, [(fx + math.cos(u) * 2.66, g + 3.9, fz + math.sin(u) * 2.66), (fx + math.cos(u) * 2.66, g + 3.9 - long, fz + math.sin(u) * 2.66)], [0.1, 0.012], 5, caps=False)
    for u, w in ((0.5, 1.0), (1.4, 0.7), (3.5, 1.15), (4.3, 0.8)):
        for j in range(4):
            v = u + (j - 1.5) * 0.13
            k.pipe(frost, [(fx + math.cos(v) * q, g + h, fz + math.sin(v) * q) for q, h in ((2.6, 3.95), (2.6, 3.0), (2.45, 1.9), (2.6, 0.9), (2.9, 0.4))], [0.1, 0.16 * w, 0.22 * w, 0.3 * w, 0.42 * w], 6, caps=False, angle=80)
    return k.node("bryant-rink", 4.0, 0.55, 12)


def bryant_tree():
    # The tree between the fountain and the rink, 15 m tall, all blue and white lights, silver, red and blue glass on it.
    k, dice = Kit(), random.Random(41)
    needles, bark, star = mat("bt_needles", 0x3F6B46, 0.95, 0, 0x1C3C40, 0.12), mat("bt_bark", 0x4A3A2C, 0.95), mat("bt_star", 0xFFF2CC, 0.3, 0, 0xFFE3A0, 1.6)
    lamps = [mat("bt_lamp%d" % i, c, 0.4, 0, c, 1.7) for i, c in enumerate((0x3D6BFF, 0xDCE6FF, 0x2C4BFF))]
    balls = [mat("bt_ball%d" % i, c, 0.18, 0.35) for i, c in enumerate((0xC4202A, 0xD8DCE0, 0x4C7FB8))]
    (X, Z), foot, tall, wide, tiers, n = TREE, g + 1.2, 13.2, 4.3, 23, 34
    k.pipe(bark, [(X, g - 0.4, Z), (X, foot + 2.4, Z)], 0.3, 8)
    k.box(mat("br_board", 0xF1F3F3, 0.45), (3.6, 0.85, 3.6), (X, g, Z), taper=0.96)
    skirt = []
    for t in range(tiers):
        u = t / (tiers - 1)
        r, v, drop, turn = (wide * (1 - u) ** 0.88 + 0.22) * dice.uniform(0.92, 1.05), foot + tall * u, 1.25 * (1 - u * 0.5), dice.random() * TAU
        reach = [r * (1 + (0.08 if j % 2 else -0.14) + dice.uniform(-0.1, 0.08)) for j in range(n)]
        sag = [dice.uniform(-0.24, 0.2) * (1 - u * 0.6) for _ in range(n)]
        at = lambda j, q, h: (X + math.cos(turn + TAU * j / n) * q, h, Z + math.sin(turn + TAU * j / n) * q)  # noqa: E731,B023
        k.grid(needles, [[at(j, r * 0.22, v + drop * 1.1) for j in range(n)], [at(j, reach[j] * 0.68, v + drop * 0.42 + sag[j]) for j in range(n)], [at(j, reach[j], v - drop * 0.12 + sag[j]) for j in range(n)],
                         [at(j, reach[j] * 0.8, v - drop * 0.3 + sag[j]) for j in range(n)], [at(j, r * 0.3, v - drop * 0.1) for j in range(n)]], True, 50)
        skirt.append((v, drop, turn, reach, sag))
    for i in range(1500):
        t = min(range(tiers), key=lambda q: abs(q / (tiers - 1) - (1 - math.sqrt(1 - (i + 0.5) / 1500 * 0.995))))
        v, drop, turn, reach, sag = skirt[t]
        j, q = dice.randrange(n), dice.uniform(0.62, 1.03)
        h = v + (mix(drop * 0.42, -drop * 0.12, (q - 0.68) / 0.32) if q > 0.68 else mix(drop * 1.1, drop * 0.42, (q - 0.22) / 0.46)) + sag[j]
        c, s = math.cos(turn + TAU * j / n), math.sin(turn + TAU * j / n)
        x, z = X + c * (reach[j] * q + 0.06), Z + s * (reach[j] * q + 0.06)
        if i % 9 == 0:
            k.ball(balls[i // 9 % 3], 0.17, (x, h - 0.05, z), segs=7, rings=5)
            continue
        e = 0.11
        k.add(lamps[(0, 0, 1, 2)[i % 4]], [(x, h + e, z), (x + e, h - e, z), (x - e * 0.5, h - e, z + e * 0.87), (x - e * 0.5, h - e, z - e * 0.87)], [(0, 1, 2), (0, 2, 3), (0, 3, 1), (1, 3, 2)], 179)
    top = foot + tall + 1.35
    for i in range(18):
        up, w = math.asin(1 - 2 * (i + 0.5) / 18), i * 2.39996
        d, long = (math.cos(up) * math.cos(w), math.sin(up), math.cos(up) * math.sin(w)), 0.55 + 0.5 * (i % 3 == 0)
        k.pipe(star, [(X, top, Z), (X + d[0] * long, top + d[1] * long, Z + d[2] * long)], [0.11, 0.01], 4, caps=False, angle=20)
    return k.node("bryant-tree", 4.0, 0.5, 12)


# Wollman Rink: its ice (middle, halves), and the terrace round its uptown side (its inner edge and its outer, from the west round to the east).
ICE, OVAL = (3.0, -6.0), (24.5, 33.5)
TERRACE = [((11, -43), (18, -50)), ((16.5, -34.5), (25, -43)), ((23, -24), (31, -34)), ((28, -12), (36.5, -26)), ((30.5, -3), (42, -7)), ((32, 6), (43.5, 5)), ((32.5, 14), (44, 17)), ((32, 24), (42, 25))]


def oval(x, z, a, b, n=56):
    return [(x + math.cos(TAU * i / n) * a, z + math.sin(TAU * i / n) * b) for i in range(n)]


def wollman_rink():
    # The rink of 1950 in the park's south-east corner: courts in summer, ice in winter (wollman_ice). A low building curves round its uptown
    # side, a terrace for its roof, brown slats sloping down from that toward the ice; tall lights stand round it.
    k = Kit()
    stone, slat, pane, floor = mat("concrete", 0xB4AC9E, 0.9), mat("wr_slat", 0x5B4638, 0.85), mat("wr_pane", 0x4A5A62, 0.16, 0.4), mat("wr_court", 0x5F7F9C, 0.8)
    white, kick, rail, steel = mat("wr_board", 0xEEF0F0, 0.5), mat("wr_kick", 0xE6B72E, 0.5), mat("wr_rail", 0x2E5E48, 0.45), mat("wr_steel", 0x6E7478, 0.5, 0.5)
    paving, lamp = mat("paving", 0x9A958B, 0.95), mat("wr_lamp", 0xFFF6E0, 0.4, 0, 0xFFF0CC, 1.6)
    (X, Z), (a, b) = ICE, OVAL
    y = g + 0.12
    walk = oval(X, Z, a + 3.6, b + 3.6)
    inner = oval(X, Z, a, b)
    k.grid(paving, [[(x, h, z) for x, z in walk] for h in (g - 0.9, y)], True, 30)
    k.grid(paving, [[(x, y, z) for x, z in walk], [(x, y, z) for x, z in inner]], True, 30)
    k.poly(floor, *[(x, y + 0.01, z) for x, z in reversed(inner)])
    boards(k, inner, oval(X, Z, a + 0.14, b + 0.14), y, white, kick, rail)
    # The building: its wall of glass and piers to the ice, its roof, a railing along both its edges.
    inside, outside, roof = [p for p, _ in TERRACE], [q for _, q in TERRACE], g + 3.9
    for line, e in ((inside, 1), (outside, -1)):
        for (x0, z0), (x1, z1) in zip(line, line[1:]):
            long = math.hypot(x1 - x0, z1 - z0)
            t = ((x1 - x0) / long, (z1 - z0) / long)
            out = (-t[1] * e, t[0] * e)
            F = Frame(((x0 + x1) / 2, 0, (z0 + z1) / 2), t if e > 0 else (-t[0], -t[1]), out)
            m = pane if e > 0 else stone
            k.poly(m, F(-long / 2, g - 0.8, 0), F(long / 2, g - 0.8, 0), F(long / 2, roof, 0), F(-long / 2, roof, 0))
            k.poly(m, F(long / 2, g - 0.8, -0.05), F(-long / 2, g - 0.8, -0.05), F(-long / 2, roof, -0.05), F(long / 2, roof, -0.05))
            for i in range(max(2, round(long / 3)) + 1):
                s = mix(-long / 2, long / 2, i / max(2, round(long / 3)))
                k.box(stone, (0.4, roof - g + 0.8, 0.4), (s, g - 0.8, 0.1), F)
            k.box(stone, (long + 0.3, 0.5, 0.7), (0, roof - 0.35, 0.1), F)
            k.box(steel, (long, 0.06, 0.08), (0, roof + 1.1, 0.2), F)
            k.box(steel, (long, 0.05, 0.05), (0, roof + 0.6, 0.2), F)
            for i in range(round(long / 1.4) + 1):
                k.box(steel, (0.05, 1.0, 0.05), (mix(-long / 2, long / 2, i / round(long / 1.4)), roof + 0.14, 0.2), F)
            if e > 0:
                # The slats: beams down the slope, and bars across them.
                for i in range(round(long / 1.5) + 1):
                    s = mix(-long / 2, long / 2, i / round(long / 1.5))
                    k.pipe(slat, [F(s, roof - 0.1, 0.3), F(s, roof - 1.15, 3.9)], 0.09, 4, angle=20)
                for i in range(7):
                    u = i / 6
                    k.box(slat, (long + 0.4, 0.12, 0.16), (0, roof - 0.02 - 1.05 * u, 0.4 + 3.4 * u), F)
                for s in (-long / 2, 0):
                    k.box(slat, (0.18, roof - 1.1 - g + 0.6, 0.18), (s, g - 0.6, 3.7), F)
    k.grid(paving, [[(x, roof, z) for x, z in inside], [(x, roof, z) for x, z in outside]])
    k.grid(paving, [[(x, roof, z) for x, z in outside], [(x, roof, z) for x, z in inside]])
    for (p, q), e in ((TERRACE[0], 1), (TERRACE[-1], -1)):
        k.poly(stone, *[(x, h, z) for (x, z), h in ((p, g - 0.8), (q, g - 0.8), (q, roof), (p, roof))][::e])
    # The lights round it, and benches along the side toward the pond.
    for i, u in enumerate((0.1, 0.27, 0.42, 0.58, 0.73, 0.9)):
        w = TAU * (u + 0.25)
        x, z = X + math.cos(w) * (a + 3.0), Z + math.sin(w) * (b + 3.0)
        k.pipe(steel, [(x, g - 0.4, z), (x, g + 13, z)], [0.13, 0.07], 7)
        c, s = -math.cos(w), -math.sin(w)
        F = Frame((x, 0, z), (-s, c), (c, s))
        k.box(steel, (2.2, 0.1, 0.12), (0, g + 13, 0.1), F)
        for q in (-0.85, -0.28, 0.28, 0.85):
            k.box(steel, (0.42, 0.4, 0.26), (q, g + 13.05, 0.25), F)
            k.box(lamp, (0.34, 0.3, 0.03), (q, g + 13.1, 0.39), F)
    for i in range(16):
        w = TAU * (0.25 + 0.06 + 0.4 * i / 15)
        x, z = X + math.cos(w) * (a + 2.1), Z + math.sin(w) * (b + 2.1)
        c, s = -math.cos(w), -math.sin(w)
        F = Frame((x, 0, z), (-s, c), (c, s))
        k.box(slat, (2.0, 0.08, 0.42), (0, y + 0.42, 0), F)
        k.box(slat, (2.0, 0.34, 0.06), (0, y + 0.6, -0.24), F)
        for q in (-0.8, 0.8):
            k.box(steel, (0.08, 0.42, 0.4), (q, y, 0), F)
    return k.node("wollman-rink", 4.0, 0.5, 12)


def wollman_ice():
    # Its ice, a few cones on it and the skating aids children push along.
    k = Kit()
    ice, cone, line = mat("wr_ice_beam_w", 0xE4EEF3, 0.14), mat("wr_cone", 0xF06A1E, 0.7), mat("wr_blue", 0x7FA9CF, 0.5)
    (X, Z), (a, b) = ICE, OVAL
    y = g + 0.17
    k.poly(ice, *[(x, y, z) for x, z in reversed(oval(X, Z, a - 0.02, b - 0.02))])
    for i in range(9):
        w = TAU * i / 9
        x, z = X + math.cos(w) * 7.5, Z + math.sin(w) * 11
        k.turned(cone, [(0.19, y), (0.19, y + 0.03), (0.11, y + 0.05), (0.025, y + 0.5)], 8, (x, 0, z))
    k.grid(line, [[(x, y + 0.006, z) for x, z in oval(X, Z, q * 0.4, q * 0.55)] for q in (15.4, 15.0)], True)
    return k.node("wollman-ice", 3.0, 0.7, 8)
