"""Reykjavik for City Drive, as europe.py: Hallgrimskirkja with its wings of basalt columns, the Harpa's leaning walls of glass.
  python europe_iceland.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import facing, statue  # noqa: E402

# half the front's width against the height of the column that stands there
STEPS = ((4.4, 50), (5.4, 44), (6.4, 36), (7.2, 30.5), (8, 25), (9, 20.3), (10, 16.8), (11, 14), (12, 12), (13, 10.6), (14, 9.6), (15.5, 8.8), (17, 8.2), (19, 7.6), (22, 7.0), (25, 6.6))
SPIRE = ((53, 4.5), (56, 4.2), (59, 3.65), (62, 3.0), (65, 2.3), (68, 1.6), (70.5, 0.95), (72.4, 0.35))


def at(rows, v):
    for (a, p), (b, q) in zip(rows, rows[1:]):
        if v <= b:
            return mix(p, q, clamp((v - a) / (b - a)))
    return rows[-1][1]


def basalt(k, m, F, s, y0, y1, r=0.6, d=0.0, step=5.0):
    """A column of concrete, three of its six sides showing, its head cut on a slant."""
    line = ((-r, 0), (-r * 0.5, r * 0.85), (r * 0.5, r * 0.85), (r, 0))
    n = max(1, round((y1 - y0) / step))
    k.grid(m, [[F(s + a, mix(y0, y1, j / n), d + b) for a, b in line] for j in range(n + 1)], angle=25)
    k.poly(m, F(s - r, y1 + 0.7, d - 0.5), F(s + r, y1 + 0.7, d - 0.5), F(s + r, y1, d), F(s + r * 0.5, y1, d + r * 0.85), F(s - r * 0.5, y1, d + r * 0.85), F(s - r, y1, d))


def lancet(k, trim, glass, F, s, y0, y1, w, t=0.3, d=0.05, bars=1):
    """A tall window with a pointed head."""
    h = w * 1.7
    arc = [(1, 0), (0.86, 0.42), (0.52, 0.76), (0, 1), (-0.52, 0.76), (-0.86, 0.42), (-1, 0)]
    k.poly(glass, F(s - w, y0, d), F(s + w, y0, d), *[F(s + w * a, y1 - h + h * b, d) for a, b in arc])
    rim = [[(s + q, y0)] + [(s + q * a, y1 - h + (h + q - w) * b) for a, b in arc] + [(s - q, y0)] for q in (w, w + t)]
    k.grid(trim, [[F(a, b, d) for a, b in rim[0]], [F(a, b, d + 0.28) for a, b in rim[0]], [F(a, b, d + 0.28) for a, b in rim[1]], [F(a, b, 0) for a, b in rim[1]]], angle=25)
    for i in range(bars):
        a = mix(-w, w, (i + 1) / (bars + 1))
        upright(k, trim, F, s + a, y0, y1 - h * abs(a) / w * 0.6 - 0.2, 0.14, d, d + 0.14)


# ------------------------------------------------------------------------ Hallgrimskirkja
def hallgrimskirkja():
    # Its front ( +x ) looks down Skolavordustigur. The tower's middle is at x 26; the wings are 50 m from tip to tip.
    k = Kit()
    conc, pale = mat("ha_conc", 0xC6C3BA, 0.92), mat("ha_pale", 0xD3D0C7, 0.9)
    shade, dark = mat("ha_shade", 0xA9A69D, 0.95), mat("ha_dark", 0x2B3238, 0.4, 0.15)
    glass, roof = mat("ha_glass", 0x4B6E8C, 0.25, 0.25), mat("ha_roof", 0x4C5053, 0.75, 0.1)
    door, white, gold = mat("ha_door", 0x4A3A2C, 0.6, 0.3), mat("ha_white", 0xF2F1EC, 0.7), mat("ha_gold", 0xD9B457, 0.35, 0.5)
    granite, bronze = mat("ha_granite", 0xB4836C, 0.92), mat("ha_bronze", 0x4D6A5C, 0.6, 0.35)
    F = facing(0, 0, 1, 0)
    # --- the front: a flat strip up the middle, the columns falling away from it to either side
    M = facing(30, 0, 1, 0)
    wall(k, pale, M, -4.4, 4.4, 0, 50, 0, 2.2)
    for e in (-1, 1):
        s, w = 4.9, 1.02
        while s < 25:
            h, x = at(STEPS, s), 30 + 3 * clamp((s - 4.4) / 4.6)
            k.box(conc, (x - 20.5, h, w), ((x + 20.5) / 2, 0, e * s))
            basalt(k, conc if round(s / w) % 2 else pale, facing(x, 0, 1, 0), e * s, 0, h, 0.52)
            s += w
        # a wing's end, and its back
        E = facing(26.8, e * 25.0, 0, e)
        wall(k, conc, E, -6.2, 6.2, 0, 6.6, 0, 3)
        for s in spread(-6.2, 6.2, 1.03):
            basalt(k, conc, E, s, 0, 6.4, 0.5)
        B = facing(20.45, e * 17.0, -1, 0)
        wall(k, conc, B, -8, 8, 0, 6.6, 0, 3)
        for s in spread(-8, 8, 1.03):
            basalt(k, conc, B, s, 0, 6.4, 0.5)
    # the door in its nest of pointed frames, the tall window over it, the little ones up to the clock
    for i, (w, y) in enumerate(((3.5, 20.4), (2.9, 19.6), (2.3, 18.8))):
        d = 0.75 - i * 0.22
        h = w * 1.7
        arc = [(1, 0), (0.86, 0.42), (0.52, 0.76), (0, 1), (-0.52, 0.76), (-0.86, 0.42), (-1, 0)]
        rim = [[(q, 0)] + [(q * a, y - h + (h + q - w) * b) for a, b in arc] + [(-q, 0)] for q in (w - 0.55, w)]
        k.grid(pale, [[M(a, b, 0.02) for a, b in rim[0]], [M(a, b, d) for a, b in rim[0]], [M(a, b, d) for a, b in rim[1]], [M(a, b, 0.02) for a, b in rim[1]]], angle=25)
    lancet(k, pale, glass, M, 0, 6.4, 17.8, 1.35, 0.25, 0.08, 2)
    for y in (9, 11.6):
        k.box(pale, (2.7, 0.16, 0.16), (0, y, 0.15), M)
    k.box(door, (3.3, 4.6, 0.25), (0, 0.3, 0.1), M)
    k.box(shade, (3.9, 0.7, 0.8), (0, 5.0, 0.2), M)
    k.box(shade, (0.12, 4.6, 0.1), (0, 0.3, 0.3), M)
    for y in (23, 26, 29, 32, 35, 38):
        pane(k, pale, dark, M, 0, y, 0.42, 0.9, 0.16, 0.0)
    # --- the tower: its other three walls, a clock and three pointed openings to every side, buttress columns at its corners
    x0, x1, z = 21.4, 30.0, 4.4
    for n, G, h in onto(x0, x1, -z, z):
        if G(0, 0, 1)[0] < 30.5:
            wall(k, conc, G, -h, h, 0, 50, 0, 3)
            for s in (-0.75, -0.25, 0.25, 0.75):
                basalt(k, conc, G, s * h, 0, 41 if abs(s) > 0.5 else 37, 0.5)
        clockface(k, white, conc, dark, G, 44.2, 1.35)
        for i in range(-1, 2):
            c = i * h * 0.645
            lancet(k, pale, dark, G, c, 47.4, 53.2, 0.78, 0.36, 0.05, 0)
        for e in (-1, 1):
            basalt(k, pale, G, e * (h - 0.35), 40, 52.5, 0.5)
        wall(k, conc, G, -h, h, 50, 54, 0, 3)
        ledge(k, pale, G, -h, h, 46.4, 0.4, 0, 0.35)
    # --- the spire: tier over tier of pointed shingles of concrete
    y, i = 53.0, 0
    while y < 71.6:
        w = at(SPIRE, y)
        up = at(SPIRE, y + 1.6)
        for nm, G, h in onto(25.7 - w, 25.7 + w, -w, w):
            n = max(1, round(2 * h / 0.95))
            p = 2 * h / n
            lean = w - up
            for j in range(n):
                s = -h + (j + 0.5) * p
                tip = y + 2.3 + 0.35 * ((i + j) % 2)
                a, b = G(s - p * 0.46, y, 0.16), G(s + p * 0.46, y, 0.16)
                c, d = G(s + p * 0.4, y + 1.3, 0.12 - lean * 0.75), G(s - p * 0.4, y + 1.3, 0.12 - lean * 0.75)
                t = G(s, tip, -lean * 1.2)
                k.poly(pale if (i + j) % 2 else conc, a, b, c, t, d)
                k.poly(shade, a, d, G(s - p * 0.4, y + 1.0, -0.5 - lean), G(s - p * 0.46, y, -0.3))
                k.poly(shade, b, c, G(s + p * 0.4, y + 1.0, -0.5 - lean), G(s + p * 0.46, y, -0.3))
        q, r = w - 0.12, up - 0.12
        k.grid(shade, [[(25.7 + a * v, u, b * v) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for v, u in ((q, y), (max(r, 0.1), y + 1.6))], True, 20)
        y += 1.6
        i += 1
    k.box(pale, (0.5, 1.6, 0.5), (25.7, 71.6, 0), taper=0.4)
    k.box(gold, (0.16, 2.6, 0.16), (25.7, 72.6, 0))
    k.box(gold, (0.16, 0.16, 1.4), (25.7, 74.1, 0))
    # --- the nave: tall windows between buttresses that end in points, a steep roof
    for e in (-1, 1):
        G = facing(-1.5, e * 9.0, 0, e)
        wall(k, conc, G, -22.5, 22.5, 0, 18.6, 0, 3)
        ledge(k, pale, G, -22.5, 22.5, 18.2, 0.5, 0, 0.45)
        n = 8
        p = 45 / n
        for i in range(n + 1):
            s = -22.5 + i * p
            k.box(pale, (0.8, 17.4, 1.3), (s, 0, 0.65), G)
            k.poly(pale, G(s - 0.4, 17.4, 1.3), G(s + 0.4, 17.4, 1.3), G(s + 0.4, 20.6, 0.1), G(s - 0.4, 20.6, 0.1))
            for q in (-0.4, 0.4):
                k.poly(pale, G(s + q, 17.4, 1.3), G(s + q, 20.6, 0.1), G(s + q, 17.4, 0.1))
            if i < n:
                lancet(k, pale, glass, G, s + p / 2, 4.6, 16.6, 0.85, 0.3, 0.05, 1)
                for q in (-1.75, 1.75):
                    basalt(k, conc, G, s + p / 2 + q, 0, 17.4, 0.4)
    slated(k, roof, -24, 21.4, -9.4, 9.4, 18.6, 27.6)
    W = facing(-24, 0, -1, 0)
    k.poly(conc, W(-9.2, 18.4), W(9.2, 18.4), W(0, 27.8))
    wall(k, conc, W, -9.2, 9.2, 0, 18.6, 0, 3)
    # --- the choir: a low ring of chapels, a drum with windows, the round helmet of a dome
    c = (-25.2, 0, 0)
    half = dict(a0=TAU / 4, a1=TAU * 3 / 4)
    k.turned(conc, [(9.2, 0), (9.2, 3), (9.2, 6), (9.2, 9.2), (9.5, 9.3), (9.5, 9.9), (9.0, 10), (6.0, 12.2)], 20, c, **half)
    for j in range(9):
        a = TAU / 4 + TAU / 2 * (j + 0.5) / 9
        G = around(a, 9.15, 0, c[0], 0)
        lancet(k, pale, glass, G, 0, 3.4, 8.4, 0.6, 0.25, 0.05, 0)
        for q in (-1.3, 1.3):
            basalt(k, conc, G, q, 0, 9.0, 0.35, -0.1)
    k.turned(conc, [(5.9, 10), (5.9, 14), (5.9, 18.4), (6.4, 18.6), (6.4, 19.2), (6.0, 19.4)], 32, c)
    k.turned(pale, [(6.1, 19.3), (6.25, 21), (6.0, 23), (5.3, 25.2), (4.2, 27.2), (2.8, 28.8), (1.3, 30), (0.5, 30.8), (0.35, 32.2), (0.05, 33)], 32, c, angle=40)
    for j in range(16):
        G = around(TAU * j / 16, 5.88, 0, c[0], 0)
        if G.n[0] < 0.5:
            lancet(k, pale, glass, G, 0, 12.6, 17.6, 0.62, 0.22, 0.05, 0)
    for j in range(16):
        a = TAU * (j + 0.5) / 16
        k.pipe(conc, [(c[0] + math.cos(a) * r, u, math.sin(a) * r) for r, u in ((6.15, 19.3), (6.3, 21), (6.05, 23), (5.35, 25.2), (4.25, 27.2), (2.85, 28.8), (1.3, 30.05))], 0.16, 4)
    # --- Leif Eriksson before it, on the prow of a ship in red granite
    x = 84
    for r, y0, y1 in ((4.6, 0, 0.35), (3.9, 0.35, 0.7)):
        k.turned(granite, [(r, y0 - 0.6), (r, y1), (0.1, y1)], 8, (x, 0, 0), angle=20)
    prow = lambda w, a, b, y: [(x + a, y, -w), (x + b, y, 0), (x + a, y, w), (x - 1.9, y, w * 0.9), (x - 1.9, y, -w * 0.9)]  # noqa: E731
    k.grid(granite, [prow(1.9, 0.6, 3.6, 0.7), prow(1.6, 0.5, 2.7, 2.2), prow(1.35, 0.4, 2.2, 4.4), prow(1.25, 0.4, 2.1, 5.2)], True, 20, True)
    statue(k, bronze, (x, 5.2, 0), 3.4, 0.0, triangles=900)
    return k.node("hallgrimskirkja", 7.0, 0.45, 12)


# ------------------------------------------------------------------------ the Harpa
def glazed(k, glass, frame, foot, head, wide, tall, rnd, deep=0.28, odd=0.05):
    """A wall between two edges ( each a pair of points ) filled with six-sided panes of glass, each tilted its own way."""
    a0, a1 = foot
    b0, b1 = head
    P = lambda u, v: tuple(mix(mix(a0[i], a1[i], u), mix(b0[i], b1[i], u), v) for i in range(3))  # noqa: E731
    long, high = math.dist(a0, a1), (math.dist(a0, b0) + math.dist(a1, b1)) / 2
    ax, az = (a1[0] - a0[0]) / long, (a1[2] - a0[2]) / long
    out = (az, -ax)
    n, m = max(1, round(long / wide)), max(1, round(high / (tall * 0.8)))
    k.grid(frame, [[P(i / 8, j / 6) for i in range(9)] for j in range(7)], angle=20)
    for j in range(m + 1):
        for i in range(n + 1):
            u, v = (i + 0.5 * (j % 2)) / n, (j + 0.1) / m
            pts = []
            tu, tv, up = rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0.3, 1)
            for a, b in ((-0.45, -0.34), (0, -0.56), (0.45, -0.34), (0.45, 0.34), (0, 0.56), (-0.45, 0.34)):
                uu, vv = clamp(u + a / n, 0.002, 0.998), clamp(v + b / m, 0.004, 0.996)
                d = 0.08 + deep * (0.5 * up + 0.35 * tu * a * 2 + 0.35 * tv * b * 2 + 0.2)
                p = P(uu, vv)
                q = (p[0] + out[0] * d, p[1], p[2] + out[1] * d)
                if not pts or math.dist(q, pts[-1]) > 0.05:
                    pts.append(q)
            if len(pts) > 2 and math.dist(pts[0], pts[-1]) < 0.05:
                pts.pop()
            if len(pts) > 2:
                r = rnd.random()
                g = glass[-1 - int(rnd.random() * 3)] if r < odd else glass[int((r - odd) / (1 - odd) * (len(glass) - 3))]
                k.poly(g, *pts)


def harpa():
    # Two halls of glass by the harbour: the tall one leans over its forecourt ( +z, south ), the low one runs off to the west ( -x ).
    k = Kit()
    rnd = random.Random(7)
    tints = [mat("hp_glass%d" % i, c, r, m) for i, (c, r, m) in enumerate(((0x35505C, 0.18, 0.45), (0x2B434E, 0.2, 0.4), (0x47697A, 0.16, 0.5), (0x3C5F66, 0.18, 0.45), (0x5D8593, 0.14, 0.5), (0xA9CBD3, 0.2, 0.3), (0xD6BE72, 0.3, 0.2), (0x8FB7D8, 0.2, 0.3)))]
    frame, roof = mat("hp_frame", 0x1C2428, 0.5, 0.3), mat("hp_roof", 0x55595A, 0.9)
    lobby, slab, fin = mat("hp_lobby", 0x24343B, 0.15, 0.4), mat("hp_slab", 0x7D7F7C, 0.95), mat("hp_fin", 0x3A4347, 0.5, 0.4)
    # ( x, z ) of a corner at its foot and its head, its foot's height and its head's; each hall runs round clockwise seen from above
    tall = [((1, 40), (-5, 43), 4.4, 43), ((17, -33), (15, -34), 1.0, 40.5), ((49, -29), (52, -30), 1.0, 36.5), ((44, 40), (41, 43), 4.4, 39)]
    low = [((3, 22), (1, 25), 4.6, 23), ((-46, 12), (-49, 15.5), 10.5, 20.5), ((-49, -33), (-51, -35), 1.0, 24), ((8, -41), (8, -43), 1.0, 27.5), ((17, -33), (17, -34), 1.0, 27.5)]
    for hall, skip in ((tall, ()), (low, (3, 4))):
        n = len(hall)
        for i in range(n):
            if i in skip and not (hall is low and i == 3):
                continue
            a, b = hall[i], hall[(i + 1) % n]
            foot = ((a[0][0], a[2], a[0][1]), (b[0][0], b[2], b[0][1]))
            head = ((a[1][0], a[3], a[1][1]), (b[1][0], b[3], b[1][1]))
            south = (hall is tall and i == 3) or (hall is low and i == 0)
            glazed(k, tints, frame, foot, head, 1.35 if south else 2.1, 2.5 if south else 3.4, rnd, 0.6 if south else 0.22, 0.07)
        k.poly(roof, *[(h[1][0], h[3] - 0.4, h[1][1]) for h in hall])
        for i in range(n):
            a, b = hall[i], hall[(i + 1) % n]
            k.pipe(fin, [(a[1][0], a[3], a[1][1]), (b[1][0], b[3], b[1][1])], 0.28, 4)
            k.pipe(fin, [(a[0][0], a[2], a[0][1]), (b[0][0], b[2], b[0][1])], 0.24, 4)
            k.pipe(fin, [(a[0][0], a[2], a[0][1]), (a[1][0], a[3], a[1][1])], 0.26, 4)
        k.poly(slab, *[(h[0][0], h[2], h[0][1]) for h in reversed(hall)])
    # --- the ground floor, set back under both: a glass lobby between dark posts
    for a, b, h0, h1 in (((-47, 9), (3, 19), 10.3, 4.6), ((3, 19), (3, 37), 4.6, 4.6), ((3, 37), (43, 37), 4.4, 4.4), ((43, 37), (47.5, -26), 4.4, 1.2), ((-47.5, -30), (-47, 9), 1.2, 10.3)):
        k.grid(lobby, [[(mix(a[0], b[0], i / 10), 0 if not j else mix(h0, h1, i / 10), mix(a[1], b[1], i / 10)) for i in range(11)] for j in (0, 1)], angle=20)
        n = round(math.dist(a, b) / 3)
        for i in range(n + 1):
            x, z = mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)
            k.box(fin, (0.22, mix(h0, h1, i / n), 0.22), (x, 0, z))
    k.poly(slab, (-52, 0.12, 17), (1, 0.12, 27), (-3, 0.12, 44), (45, 0.12, 44), (53, 0.12, -30), (8, 0.12, -43), (-52, 0.12, -36))
    return k.node("harpa", 6.0, 0.5, 12)


BUILD = {"hallgrimskirkja": hallgrimskirkja, "harpa": harpa}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
