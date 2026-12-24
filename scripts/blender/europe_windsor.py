"""Windsor Castle for City Drive, as europe.py: the Round Tower on its mound, the Upper Ward round its quadrangle, and the Lower Ward with
  St George's Chapel, each its own model.
  python europe_windsor.py OUT id...    ( x east, z south, from 51.4838, -0.6044; heights over the Thames's own; moved to each one's anchor at the end )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_iceland import lancet  # noqa: E402
from europe_neva import spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import facing  # noqa: E402


def paints():
    return {"stone": mat("wn_stone", 0xA7A192, 0.95), "pale": mat("wn_dress", 0xCDC3AA, 0.92), "dark": mat("wn_dark", 0x23282D, 0.35, 0.2), "lead": mat("wn_lead", 0x80868A, 0.75, 0.25),
            "gold": mat("wn_gold", 0xDCCB9C, 0.92), "slate": mat("wn_slate", 0x5C6167, 0.85), "tile": mat("wn_tile", 0x86563F, 0.9), "brick": mat("wn_brick", 0x9A5B43, 0.92),
            "turf": mat("wn_turf", 0x6F8748, 1.0), "door": mat("wn_door", 0x3B3026, 0.9), "timber": mat("wn_timber", 0x4C4138, 0.9), "plaster": mat("wn_plaster", 0xD9CDB2, 0.95)}


def peep(k, p, F, s, y, w, h, flat=False):
    """A small window in a thick wall: its pale surround and its glass, 10 triangles; a flat head or a round one."""
    for m, q, d in ((p["pale"], 0.26, 0.05), (p["dark"], 0.0, 0.1)):
        a, b, c = w + q, y - q, y + h + q
        head = [(a, c), (-a, c)] if flat else [(a, c - a * 0.9), (a * 0.62, c - a * 0.25), (0, c), (-a * 0.62, c - a * 0.25), (-a, c - a * 0.9)]
        k.poly(m, F(s - a, b, d), F(s + a, b, d), *[F(s + u, v, d) for u, v in head])
    if w > 0.5:
        k.poly(p["pale"], F(s - 0.07, y, 0.14), F(s + 0.07, y, 0.14), F(s + 0.07, y + h, 0.14), F(s - 0.07, y + h, 0.14))
        k.poly(p["pale"], F(s - w, y + h * 0.5, 0.14), F(s + w, y + h * 0.5, 0.14), F(s + w, y + h * 0.5 + 0.13, 0.14), F(s - w, y + h * 0.5 + 0.13, 0.14))


def teeth(k, m, F, half, y, d=0.0, wide=1.5, gap=1.0, high=0.95, thick=0.5):
    """The battlements on a wall's top: four faces each, their undersides aren't seen."""
    n = max(1, round(2 * half / (wide + gap)))
    for i in range(n):
        s, w = mix(-half, half, (i + 0.5) / n), (2 * half / n - gap) / 2
        k.grid(m, [[F(a, y, d), F(a, y + high, d), F(a, y + high, d - thick), F(a, y, d - thick)] for a in (s - w, s + w)], angle=20)
        for a in (s - w, s + w):
            k.poly(m, F(a, y, d), F(a, y + high, d), F(a, y + high, d - thick), F(a, y, d - thick))


def frame_on(cx, cz, r, a):
    return facing(cx + r * math.cos(a), cz + r * math.sin(a), math.cos(a), math.sin(a))


def drum(k, p, x, z, r, y0, y1, rows=(), n=20, wins=8, turn=0.0, out=0.7, corbels=True, w=0.42, h=1.7, flat=False, bat=0.0, between=None, strings=()):
    """A round tower: its wall, a parapet standing out on brackets, teeth on it. rows: the windows' sills; between: the angles where any are."""
    st, pale = p["stone"], p["pale"]
    m = max(2, round((y1 - y0) / 4.5))
    prof = [(r + bat * (1 - i / m), mix(y0, y1 - 2.4, i / m)) for i in range(m + 1)]
    k.turned(st, prof, n, (x, 0, z), angle=30)
    out = out if corbels else 0.12
    if corbels:
        for i in range(n):
            F = frame_on(x, z, r * math.cos(math.pi / n), TAU * (i + 0.5) / n)
            upright(k, pale, F, 0, y1 - 3.4, y1 - 2.2, 0.55, 0, out)
    k.turned(st, [(r, y1 - 2.4), (r + out, y1 - 2.1), (r + out, y1 - 0.9)], n, (x, 0, z), angle=20)
    k.turned(pale, [(r + out, y1 - 0.95), (r + out + 0.14, y1 - 0.8), (r + out, y1 - 0.65)], n, (x, 0, z), angle=20)
    q = (r + out)
    c = max(6, round(TAU * q / 2.6))
    for i in range(c):
        F = frame_on(x, z, q * math.cos(0.3 * TAU / c), TAU * (i + 0.5) / c)
        teeth(k, st, F, q * math.sin(0.3 * TAU / c), y1 - 0.7, 0.0, 9, 0.0)
    k.turned(st, [(q, y1 - 0.7), (q - 0.5, y1 - 0.7), (q - 0.5, y1 - 1.7)], n, (x, 0, z), angle=20)
    k.poly(p["lead"], *[(x + (q - 0.5) * math.cos(TAU * i / n), y1 - 1.7, z + (q - 0.5) * math.sin(TAU * i / n)) for i in range(n)])
    for y in strings:
        k.turned(pale, [(r + bat * (y1 - y) / (y1 - y0), y), (r + 0.18 + bat * (y1 - y) / (y1 - y0), y + 0.14), (r + bat * (y1 - y) / (y1 - y0), y + 0.28)], n, (x, 0, z), angle=20)
    for j, y in enumerate(rows):
        for i in range(wins):
            a = turn + TAU * (i + (0.5 if j % 2 and wins > 8 else 0)) / wins
            if between and not between[0] <= (a - between[0]) % TAU + between[0] <= between[1]:
                continue
            peep(k, p, frame_on(x, z, (r + bat * (y1 - y) / (y1 - y0)) * math.cos(math.pi / n) + 0.03, round(a / TAU * n - 0.5) * TAU / n + math.pi / n), 0, y, w, h, flat)


def keep(k, p, ring, y0, y1, rows=(), step=3.6, w=0.62, h=2.0, flat=False, corbels=False, strings=(), least=2.4, m="stone", crenel=True, blind=(), roof=True, grid=4.5):
    """A tower or a range on any ground plan: walls, windows in rows, a string course over each of `strings`, battlements."""
    st, pale = p[m], p["pale"]
    out = 0.55 if corbels else 0.1
    for i, (F, half) in enumerate(edges(ring)):
        wall(k, st, F, -half, half, y0, y1 - 0.7, 0, grid)
        for y in strings:
            ledge(k, pale, F, -half - 0.15, half + 0.15, y, 0.28, 0, 0.18)
        if crenel:
            if corbels:
                for s in spread(-half + 0.2, half - 0.2, 1.3):
                    upright(k, pale, F, s, y1 - 3.3, y1 - 2.2, 0.5, 0, out)
                k.grid(st, [[F(-half - out, y, d), F(half + out, y, d)] for y, d in ((y1 - 2.3, 0), (y1 - 2.0, out), (y1 - 0.7, out), (y1 - 0.7, out - 0.5))], angle=20)
            ledge(k, pale, F, -half - out, half + out, y1 - 0.95, 0.22, out, out + 0.14)
            teeth(k, st, F, half + (out if corbels else 0), y1 - 0.72, out if corbels else 0.0)
        if i in blind or 2 * half < least:
            continue
        for y in rows:
            for s in spread(-half + 0.7, half - 0.7, step):
                peep(k, p, F, s, y, w, h, flat)
    if roof:
        k.poly(p["lead"], *[(x, y1 - 1.4 if crenel else y1 - 0.7, z) for x, z in inward(ring, 0.4)])


def stacks(k, m, x, y, z, n=3, along=(1, 0), tall=2.6, r=0.34):
    """A row of chimneys on one base."""
    a, b = along
    k.box(m, (abs(a) * n * 0.95 + 0.5, 1.0, abs(b) * n * 0.95 + 0.5), (x, y, z))
    for i in range(n):
        t = (i - (n - 1) / 2) * 0.92
        k.turned(m, [(r, y + 1.0), (r * 0.85, y + tall - 0.4), (r * 1.25, y + tall - 0.25), (r * 1.25, y + tall)], 6, (x + a * t, 0, z + b * t), angle=25)


def curtain(k, p, line, thick=2.0, walk=1.3, m="stone", slits=0.0):
    """An outer wall along a line of ( x, z, its foot, its top ), battlements on its outer side ( to the left of the way it runs )."""
    for (ax, az, f0, t0), (bx, bz, f1, t1) in zip(line, line[1:]):
        long = math.hypot(bx - ax, bz - az)
        dx, dz = (bx - ax) / long, (bz - az) / long
        n = max(1, round(long / 7))
        for side in (0, 1):
            o = -side * thick
            P = lambda t, y: (ax + dx * long * t + dz * o, y, az + dz * long * t - dx * o)
            rows = []
            for j in range(4):
                rows.append([P(i / n, mix(mix(f0, f1, i / n), mix(t0, t1, i / n) - (walk if side else 0), j / 3)) for i in range(n + 1)])
            k.grid(p[m], rows, angle=20)
        for i in range(n):
            u, v = i / n, (i + 1) / n
            y0, y1 = mix(t0, t1, u), mix(t0, t1, v)
            Q = lambda t, y, o: (ax + dx * long * t - dz * o, y, az + dz * long * t + dx * o)
            k.poly(p["lead"], Q(u, y0 - walk, 0.5), Q(v, y1 - walk, 0.5), Q(v, y1 - walk, thick), Q(u, y0 - walk, thick))
            k.poly(p[m], Q(u, y0, 0.0), Q(v, y1, 0.0), Q(v, y1, 0.5), Q(u, y0, 0.5))
            k.poly(p[m], Q(u, y0, 0.5), Q(v, y1, 0.5), Q(v, y1 - walk, 0.5), Q(u, y0 - walk, 0.5))
        c = max(1, round(long / 2.6))
        for i in range(c):
            t = (i + 0.5) / c
            F = facing(ax + dx * long * t, az + dz * long * t, dz, -dx)
            teeth(k, p[m], F, 0.75, mix(t0, t1, t) - 0.05, 0.0, 9, 0.0)
        if slits:
            for t in spread(0, 1, slits / long):
                F = facing(ax + dx * long * t, az + dz * long * t, dz, -dx)
                peep(k, p, F, 0, mix(t0, t1, t) - 3.6, 0.3, 1.3, True)


def moved(k, x, y, z):
    k.bent({}, lambda a, b, c: (a - x, b - y, c - z))


# ------------------------------------------------------------------------ the Round Tower
def round_tower():
    # On its mound ( a hill the map puts back ), ringed by a low wall; the flag's own turret on its north-east side.
    k, p = Kit(), paints()
    X, Z, Y = 1.0, -14.0, 44.0
    st, pale = p["stone"], p["pale"]
    k.turned(st, [(20.6, Y - 9), (20.2, Y - 4), (20.0, Y + 2.6), (19.4, Y + 2.6), (19.4, Y + 0.6), (16, Y + 0.6)], 40, (X, 0, Z), angle=25)
    for i in range(40):
        teeth(k, st, frame_on(X, Z, 19.95, TAU * (i + 0.5) / 40), 0.8, Y + 2.55, 0, 9, 0.0, 0.8)
    r = 16.6
    k.turned(st, [(r + 1.5, Y - 1), (r + 1.2, Y + 2.4), (r + 0.4, Y + 3.0), (r + 0.3, Y + 7), (r + 0.1, Y + 11), (r, Y + 15), (r, Y + 17.4)], 48, (X, 0, Z), angle=25)
    # (Broad flat buttresses all round it, tall round-headed windows between them, small ones over those.)
    for i in range(16):
        a = TAU * i / 16
        F = frame_on(X, Z, r, a)
        upright(k, st, F, 0, Y, Y + 12.6, 1.9, 0, 0.85)
        k.poly(st, F(-0.95, Y + 12.6, 0.85), F(0.95, Y + 12.6, 0.85), F(0.95, Y + 13.8, 0), F(-0.95, Y + 13.8, 0))
        G = frame_on(X, Z, r + 0.32, a + TAU / 32)
        for q in (-1.15, 1.15):
            peep(k, p, G, q, Y + 5.0, 0.62, 3.3)
            peep(k, p, frame_on(X, Z, r + 0.12, a + TAU / 32 + q * 0.062), 0, Y + 12.0, 0.42, 1.9)
    k.turned(pale, [(r + 0.3, Y + 10.6), (r + 0.55, Y + 10.8), (r + 0.3, Y + 11.0)], 48, (X, 0, Z), angle=20)
    T = Y + 21.4
    for i in range(48):
        upright(k, pale, frame_on(X, Z, r, TAU * (i + 0.5) / 48), 0, T - 4.4, T - 2.7, 0.75, 0, 1.0)
    k.turned(st, [(r, T - 3.2), (r + 1.0, T - 2.7), (r + 1.0, T - 1.0), (r + 0.4, T - 1.0), (r + 0.4, T - 2.0)], 48, (X, 0, Z), angle=20)
    k.turned(pale, [(r + 1.0, T - 1.25), (r + 1.2, T - 1.1), (r + 1.0, T - 0.95)], 48, (X, 0, Z), angle=20)
    k.poly(p["lead"], *[(X + (r + 0.4) * math.cos(TAU * i / 48), T - 2.0, Z + (r + 0.4) * math.sin(TAU * i / 48)) for i in range(48)])
    for i in range(42):
        teeth(k, st, frame_on(X, Z, r + 0.98, TAU * (i + 0.5) / 42), 0.82, T - 1.0, 0, 9, 0.0, 1.2, 0.55)
    drum(k, p, X + 9.6, Z - 9.6, 3.3, T - 3, T + 6.6, (T + 0.8,), 14, 5, out=0.45, h=1.5)
    # The flag on its pole.
    fx, fz = X + 9.6, Z - 9.6
    k.pipe(mat("wn_pole", 0xE8E4D8, 0.6), [(fx, T + 4, fz), (fx, T + 22, fz)], 0.16, 6, 0.09)
    red, blue, white = mat("wn_red", 0xB3283A, 0.8), mat("wn_blue", 0x27356E, 0.8), mat("wn_white", 0xECE8DE, 0.8)
    W, H, y = 6.2, 3.3, T + 18.2
    P = lambda u, v, d=0.0: (fx + 0.15 + u * W * 0.96, y + v * H - 0.22 * u, fz + 0.45 * math.sin(u * 5.2) * u + d)
    for d in (0.0,):
        k.grid(blue, [[P(i / 10, j, d) for i in range(11)] for j in (0, 1)], angle=60)
    for e in (-0.03, 0.03):
        for m, w_, o in ((white, 0.17, 1.0), (red, 0.10, 1.4)):
            k.grid(m, [[P(i / 10, 0.5 + s * w_, e * o) for i in range(11)] for s in (-1, 1)], angle=60)
            k.grid(m, [[P(0.5 + s * w_ * 0.55, j / 2, e * o) for j in range(3)] for s in (-1, 1)], angle=60)
        for s in (-1, 1):
            for a, b in ((0.0, 0.41), (0.59, 1.0)):
                k.grid(white, [[P(mix(a, b, i / 4), min(1, max(0, 0.5 + s * (mix(a, b, i / 4) - 0.5) + q)), e * 0.8) for i in range(5)] for q in (-0.07, 0.07)], angle=60)
    moved(k, X, Y, Z)
    return k.node("windsor-round-tower", 8.0, 0.45, 14, False)


# ------------------------------------------------------------------------ the Upper Ward
def upper_ward():
    # The quadrangle: the state rooms on the north, the Queen's own on the east, visitors' on the south with the George IV Gate looking down the Long Walk.
    k, p = Kit(), paints()
    X, Z, Y = 95.0, 3.0, 34.0
    st, pale, dark = p["stone"], p["pale"], p["dark"]
    G = 26.0
    three = (36.4, 41.0, 45.0)
    # The south range either side of the gate, and its gallery along the court.
    keep(k, p, [(54, 31), (71, 33), (71, 50), (54, 43)], G, 49.6, three, 4.2, 0.7, 2.3)
    keep(k, p, [(101, 35.5), (136, 38.5), (152, 40), (152, 54.6), (101, 51.4)], G, 50.0, three, 4.0, 0.66, 2.3, strings=(40.0,), blind=(4,))
    keep(k, p, [(123, 53), (131, 53.8), (130.6, 59.2), (122.7, 58.6)], G, 52.6, three, 2.4, 0.66, 2.3, strings=(40.0,), blind=(0,))
    # The gate's two towers, a high arch between them.
    for a in ([(70.7, 39.6), (81.5, 40.3), (80.2, 56.3), (70, 55.6)], [(91.5, 41.1), (101.6, 42.2), (100.4, 58.2), (90, 57.4)]):
        keep(k, p, a, G, 60.6, (34.0, 39.0, 44.4, 50.2), 4.6, 0.8, 2.6, corbels=True, strings=(37.6, 48.8, 54.6), blind=())
        x, z = sum(q[0] for q in a) / 4, sum(q[1] for q in a) / 4
        for dx, dz in ((-4.6, 7.0), (4.4, 7.6)):
            drum(k, p, x + dx, z + dz, 1.7, G, 62.6, (56.0,), 8, 4, out=0.3, h=1.2, corbels=False)
    F = facing(85.9, 53.6, -0.09, 1.0)
    k.arch(st, F, -5.3, 5.3, 28, 51.4, 0, 2.9, 38.6, 28, 1.4, 10)
    k.poly(dark, F(-3.1, 28, -1.6), F(3.1, 28, -1.6), F(3.1, 42, -1.6), F(-3.1, 42, -1.6))
    for q in (-3.4, 3.4):
        upright(k, pale, F, q, 28, 38.6, 0.7, 0, 0.35)
    k.pipe(pale, [F(3.4 * math.cos(math.pi * i / 10), 38.6 + 3.4 * math.sin(math.pi * i / 10), 0.15) for i in range(11)], 0.36, 4, caps=False)
    ledge(k, pale, F, -5.3, 5.3, 43.6, 0.35, 0, 0.3)
    for s in (-2.2, 0, 2.2):
        peep(k, p, F, s, 45.0, 0.6, 2.6)
    teeth(k, st, F, 5.3, 51.4)
    k.poly(p["lead"], F(-5.3, 50.4, 0), F(5.3, 50.4, 0), F(5.3, 50.4, -11), F(-5.3, 50.4, -11))
    B = facing(86.6, 40.4, 0.09, -1.0)
    k.arch(st, B, -5.3, 5.3, 33, 51.4, 0, 2.9, 38.6, 33, 1.2, 10)
    k.poly(dark, B(-3.1, 33, -1.4), B(3.1, 33, -1.4), B(3.1, 42, -1.4), B(-3.1, 42, -1.4))
    teeth(k, st, B, 5.3, 51.4)

    # Its corner: the Queen's Tower, broad and square; the Edward III Tower, round, at the other end with its stair standing over it.
    keep(k, p, [(152, 44.5), (171.8, 47.6), (168.8, 64.6), (150.4, 62.4)], G - 1, 59.4, (33.0, 38.0, 43.2, 49.4), 4.6, 0.85, 2.7, corbels=True, strings=(36.8, 47.4))
    keep(k, p, [(152.4, 46), (158.6, 47), (157.8, 53), (151.6, 52)], 56, 63.6, (59.4,), 3, 0.5, 1.5, corbels=True)
    drum(k, p, 43.4, 37.4, 8.8, G - 2, 53.4, (32.6, 38.4, 44.4), 24, 12, strings=(36.8,), w=0.6, h=2.4)
    drum(k, p, 34.6, 34.6, 3.0, G - 2, 58.2, (40, 48), 12, 4, out=0.4)
    # The east front on its terrace: four towers, bays of tall windows between them.
    keep(k, p, [(158.4, 14.4), (163.8, -14), (172.6, -12.6), (178.2, -4), (177, 2), (171.6, 17), (168.6, 24), (164, 45), (154, 43)], G, 50.0, three, 3.8, 0.66, 2.4, strings=(40.0,), roof=True)
    keep(k, p, [(161.3, 17.6), (178.4, 19.4), (176.8, 27.4), (159.8, 25.2)], G, 58.4, (31.6, 36.6, 41.8, 48.4), 3.0, 0.8, 2.6, corbels=True, strings=(35.4, 46.4))
    keep(k, p, [(168.6, -12), (171.2, -23.8), (187, -20.4), (184.4, -8.8)], G, 58.4, (31.6, 36.6, 41.8, 48.4), 3.0, 0.8, 2.6, corbels=True, strings=(35.4, 46.4))
    keep(k, p, [(165.6, -17), (160, -29), (175, -44), (184.4, -44), (184, -30), (182, -20)], G, 50.0, three, 3.8, 0.66, 2.4, strings=(40.0,))
    keep(k, p, [(174.4, -45.2), (176, -59), (194.6, -57.6), (193.2, -42.8)], G - 4, 58.4, (31.6, 36.6, 41.8, 48.4), 3.4, 0.95, 2.8, corbels=True, strings=(35.4, 46.4))
    for z, x, turn in ((21.6, 177.8, 0.11), (-14.6, 185.9, 0.2), (-50, 194.0, 0.09)):
        F = facing(x, z, 1.0, turn)
        for y in (30.6, 36.0):
            k.grid(pale, [[F(s, yy, d) for s, d in ((-2.6, 0), (-1.7, 1.6), (1.7, 1.6), (2.6, 0))] for yy in (y, y + 5.0)], angle=20)
            for s0, s1, d0, d1 in ((-1.55, -0.1, 1.64, 1.64), (0.1, 1.55, 1.64, 1.64)):
                for v in (0.8, 2.7):
                    k.poly(dark, F(s0, y + v, d0), F(s1, y + v, d1), F(s1, y + v + 1.6, d1), F(s0, y + v + 1.6, d0))
        k.poly(p["lead"], *[F(s, 41.0, d) for s, d in ((-2.6, 0), (-1.7, 1.6), (1.7, 1.6), (2.6, 0))])

    # The north side, straight over the cliff: St George's Hall and the Waterloo Chamber behind it, the Brunswick, George IV and King John's towers.
    keep(k, p, [(62, -38.6), (87, -36.4), (99, -35.4), (159, -30.6), (174, -46), (172, -68), (145, -73), (131, -73), (103, -76), (89, -74), (56, -79), (52, -69), (62.5, -67)], 16, 51.4, (37.2, 43.8), 4.4, 0.85, 3.4, strings=(41.6,))
    keep(k, p, [(103, -52), (131, -50), (130, -70), (102, -71)], 48, 58.6, (53.0,), 3.2, 0.7, 2.6)
    drum(k, p, 177.6, -65.0, 7.0, 14, 59.4, (31.6, 37.0, 43.0, 49.4), 8, 8, strings=(35.4, 46.4), w=0.75, h=2.6)
    keep(k, p, [(89.4, -66), (91.4, -84), (104.6, -83), (103, -65)], 12, 60.4, (32, 38, 44.4, 51.0), 4.0, 0.7, 2.6, corbels=True, strings=(36.6, 48.4))
    keep(k, p, [(54.6, -36.4), (55.6, -49), (62.6, -48.6), (61.6, -36.4)], G, 56.0, (36.4, 42, 48), 3.2, 0.6, 2.2, strings=(40.8,))
    keep(k, p, [(36.4, -70.4), (37, -83), (56, -86.4), (55.6, -68)], 14, 53.0, (30, 36.4, 42.4), 4.0, 0.7, 2.4, strings=(40.8,))
    # The State Entrance in the middle of the court's north side: a tower with a great window over a porch.
    keep(k, p, [(86.4, -25), (99.2, -24), (100.2, -50), (87.6, -51)], G, 57.0, (), corbels=True, strings=(40.8, 50.0))
    F = facing(92.8, -24.5, -0.08, 1.0)
    k.arch(pale, F, -3.6, 3.6, 33.4, 40.6, 0, 2.0, 37.0, 33.4, 0.7, 8, back=0.0)
    k.poly(dark, F(-2.1, 33.4, 0.06), F(2.1, 33.4, 0.06), F(2.1, 37.0, 0.06), *[F(2.1 * math.cos(math.pi * i / 8), 37 + 2.1 * math.sin(math.pi * i / 8), 0.06) for i in range(1, 8)], F(-2.1, 37.0, 0.06))
    lancet(k, pale, dark, F, 0, 42.0, 49.4, 2.1, 0.4)
    for s in (-0.7, 0.7):
        upright(k, pale, F, s, 42.0, 48.2, 0.2, 0, 0.3)
    for (x0, z0), (x1, z1), n in (((60, -38), (86, -35.6), 3), ((101, -35), (156, -30.4), 7)):
        for i in range(n):
            t = (i + 0.5) / n
            stacks(k, pale, mix(x0, x1, t), 50.0, mix(z0, z1, t) - 6, 3)
    for x, z in ((112, 45), (126, 46.4), (142, 48), (60, 40), (164, 5), (161, 32), (172, -34)):
        stacks(k, pale, x, 48.6, z, 4)

    # The Norman Gate below the mound: two round towers and the arch between them.
    drum(k, p, 11.6, -64.0, 5.0, 22, 49.8, (30.4, 36.0, 42.0), 18, 7, strings=(33.6,), w=0.55, h=2.0)
    drum(k, p, 16.4, -49.0, 4.8, 24, 50.4, (32.4, 37.4, 42.6), 18, 7, strings=(35.0,), w=0.5, h=2.0)
    keep(k, p, [(14, -52), (12, -61), (18, -70), (31, -60), (20, -44)], 24, 45.4, (37, 41), 3.4, 0.5, 1.8)
    F = facing(11.4, -56.0, -0.96, 0.3)
    k.arch(p["gold"], F, -3.2, 3.2, 29, 43.6, 0, 1.7, 33.4, 29, 1.0, 8)
    k.poly(dark, F(-1.8, 29, -1.1), F(1.8, 29, -1.1), F(1.8, 35.4, -1.1), F(-1.8, 35.4, -1.1))
    for s in (-2.2, -0.75, 0.75, 2.2):
        upright(k, p["gold"], F, s, 38.6, 40.0, 0.5, 0, 0.6)
    ledge(k, p["gold"], F, -3.2, 3.2, 40.0, 0.4, 0, 0.7)
    teeth(k, st, F, 3.2, 43.6)
    # The North Terrace's wall under it all, and the low walls down from the mound to the Edward III Tower.
    curtain(k, p, [(36, -82, 14, 31), (-10, -72, 16, 31), (-36, -63.6, 18, 31)], 1.6)
    curtain(k, p, [(35, 33, 26, 38.4), (22, 20.6, 28, 40), (10.6, 0.6, 32, 42.4)][::-1], 1.8)
    curtain(k, p, [(-44, 41.6, 22, 32), (-22, 40.2, 23, 32.4), (-4, 35.4, 24, 33), (10, 28.6, 25, 34), (22, 20, 27, 36), (35.6, 33.4, 26, 38)][::-1], 1.6)
    moved(k, X, Y, Z)
    return k.node("windsor-castle", 7.0, 0.45, 12, False)


# ------------------------------------------------------------------------ the Lower Ward
def chapel(k, p):
    """St George's Chapel round ( 0, 0 ): x from its west front to its east end, z to the south; its floor at 0."""
    g, dark, lead = p["gold"], p["dark"], p["lead"]
    L, A, N = 35.6, 10.8, 5.6
    def big(F, s, y0, y1, w, d=0.05):
        """A broad Perpendicular window: a flat arch, two uprights, a bar across."""
        k.poly(dark, F(s - w, y0, d), F(s + w, y0, d), F(s + w, y1 - w * 0.75, d), F(s + w * 0.6, y1 - w * 0.2, d), F(s, y1, d), F(s - w * 0.6, y1 - w * 0.2, d), F(s - w, y1 - w * 0.75, d))
        for q in (-w / 3, w / 3):
            upright(k, g, F, s + q, y0, y1 - w * 0.2, 0.16, d, d + 0.14)
        ledge(k, g, F, s - w, s + w, mix(y0, y1, 0.45), 0.16, d, d + 0.12)
    n = 13
    for side in (-1, 1):
        # The aisle: its wall, a window in each bay between buttresses, a pierced parapet; the nave's wall behind it, flying arches between.
        F, C = facing(0, side * A, 0, side), facing(0, side * N, 0, side)
        wall(k, g, F, -L, L, -7, 9.6, 0, 5.5)
        wall(k, g, C, -L, L, 8.6, 18.6, 0, 5.5)
        k.poly(lead, F(-L, 9.0, 0), F(L, 9.0, 0), F(L, 9.8, N - A), F(-L, 9.8, N - A))
        for y, h, f in ((0.9, 0.35, F), (9.0, 0.4, F), (18.2, 0.4, C)):
            ledge(k, g, f, -L, L, y, h, 0, 0.35)
        for f, y in ((F, 9.9), (C, 19.1)):
            ledge(k, g, f, -L, L, y + 0.75, 0.22, -0.18, 0.12)
            for s in spread(-L, L, 0.8):
                upright(k, g, f, s, y - 0.4, y + 0.8, 0.2, -0.1, 0.05)
        for i in range(n):
            s = mix(-L, L, (i + 0.5) / n)
            u = F(s, 0)[0]
            if abs(u) > 5.4:
                big(F, s, 2.2, 8.0, 1.75)
            big(C, s, 11.4, 17.4, 1.7)
        for i in range(n + 1):
            s = mix(-L, L, i / n)
            if abs(F(s, 0)[0]) < 5.0:
                continue
            k.grid(g, [[F(s - 0.42, y, 0), F(s - 0.42, y, d), F(s + 0.42, y, d), F(s + 0.42, y, 0)] for y, d in ((-7, 1.7), (3.4, 1.6), (3.9, 1.15), (9.4, 1.05), (10.6, 0.1))], angle=20)
            crocket(k, g, *F(s, 9.8, 0.4), 0.3, 3.6, 0)
            k.add(g, [F(s + a, y, d) for a in (-0.2, 0.2) for y, d in ((10.6, 0.2), (15.2, N - A), (16.0, N - A), (11.6, 0.2))], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (0, 1, 5, 4)], 20)
            upright(k, g, C, s, 9, 18.8, 0.6, 0, 0.4)
            crocket(k, g, *C(s, 18.8, 0.1), 0.3, 4.0, 0)
            k.ball(g, 0.35, C(s, 22.9, 0.1), segs=5, rings=3)
        # The transept's end, half an octagon as high as the nave.
        ring = [(-5.0, side * 8), (-5.0, side * 14.0), (-2.4, side * 18.4), (2.4, side * 18.4), (5.0, side * 14.0), (5.0, side * 8)]
        for i, (G, half) in enumerate(edges(ring)):
            if i == 5:
                continue
            wall(k, g, G, -half, half, -7, 19.6, 0, 5)
            for y in (0.9, 9.4, 18.8):
                ledge(k, g, G, -half - 0.1, half + 0.1, y, 0.35, 0, 0.3)
            for s in spread(-half, half, 0.8):
                upright(k, g, G, s, 19.5, 20.6, 0.2, -0.1, 0.05)
            ledge(k, g, G, -half, half, 20.5, 0.22, -0.18, 0.12)
            if 1 <= i <= 3:
                big(G, 0, 2.4, 8.4, 1.6)
                big(G, 0, 10.8, 17.8, 1.6)
        k.poly(lead, *[(x, 19.4, z) for x, z in ring])
        for x, z in ring[1:5]:
            q = math.hypot(x, z - side * 13)
            k.turned(g, [(0.95, -7), (0.9, 3.4), (0.7, 3.9), (0.65, 19.6)], 6, (x, 0, z), angle=25)
            crocket(k, g, x, 19.6, z, 0.36, 4.4, 0)
            k.ball(g, 0.36, (x, 24.1, z), segs=5, rings=3)
        # The small tower-like chapels on the four corners, eight-sided.
        for x, r, y in ((-L + 1.6, 3.2, 12.4), (L - 1.6, 3.4, 13.0)):
            z = side * (A + 1.6)
            k.turned(g, [(r + 0.2, -7), (r + 0.2, 0.9), (r, 1.2), (r, y)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            k.turned(g, [(r, y - 0.6), (r + 0.35, y - 0.4), (r + 0.35, y + 0.9), (r, y + 0.9), (r, y - 0.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            k.turned(lead, [(r, y), (0.05, y + 0.8)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            for i in range(8):
                G = frame_on(x, z, r * math.cos(TAU / 16), TAU * i / 8)
                for y0, y1 in ((2.4, 6.0), (7.4, 11.2)):
                    if (G(0, 0)[2] - z) * side > -1:
                        big(G, 0, y0, y1, 0.85)
    k.poly(lead, (-L, 18.4, -N), (L, 18.4, -N), (L, 18.9, 0), (-L, 18.9, 0))
    k.poly(lead, (-L, 18.4, N), (L, 18.4, N), (L, 18.9, 0), (-L, 18.9, 0))
    # Its two ends: a window as wide as the nave between stair turrets with little domes, the steps up to the west door.
    for e in (-1, 1):
        F = facing(e * L, 0, e, 0)
        wall(k, g, F, -A, A, -7, 9.6, 0, 5.5)
        wall(k, g, F, -N, N, 9.6, 19.4, 0, 5.5)
        k.poly(dark, F(-4.0, 4.6, 0.06), F(4.0, 4.6, 0.06), F(4.0, 13.4, 0.06), F(2.6, 16.0, 0.06), F(0, 17.4, 0.06), F(-2.6, 16.0, 0.06), F(-4.0, 13.4, 0.06))
        for s in (-2.4, -0.8, 0.8, 2.4):
            upright(k, g, F, s, 4.6, 16.4 - abs(s) * 0.6, 0.22, 0.06, 0.26)
        for y in (7.6, 10.6, 13.4):
            ledge(k, g, F, -4, 4, y, 0.2, 0.06, 0.22)
        ledge(k, g, F, -N, N, 18.9, 0.4, 0, 0.35)
        ledge(k, g, F, -N, N, 20.3, 0.22, -0.18, 0.12)
        for s in spread(-N, N, 0.8):
            upright(k, g, F, s, 19.2, 20.4, 0.2, -0.1, 0.05)
        for s in (-1, 1):
            x, _, z = F(s * (N + 0.3), 0, 0.2)
            k.turned(g, [(1.5, -7), (1.45, 9), (1.3, 9.4), (1.25, 20.4), (1.6, 20.8), (1.6, 21.6), (1.1, 21.6), (1.1, 23.6), (1.35, 23.9)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            k.turned(lead, [(1.35, 23.9), (1.2, 24.9), (0.7, 25.8), (0.25, 26.3), (0.05, 28.0)], 8, (x, 0, z), turn=TAU / 16, angle=45)
        if e < 0:
            k.poly(p["door"], F(-1.2, 0.8, 0.08), F(1.2, 0.8, 0.08), F(1.2, 3.0, 0.08), F(0, 3.9, 0.08), F(-1.2, 3.0, 0.08))
            for i in range(8):
                k.box(p["pale"], (11 + i * 0.9, 0.32, 0.8 * (i + 1)), (0, 0.55 - i * 0.32, 0.4 * (i + 1)), F)
    # The Albert Memorial Chapel beyond its east end, a tall single room with a round end.
    g2 = [(L + 3, -4.4), (L + 25, -4.4), (L + 28.6, -2.2), (L + 28.6, 2.2), (L + 25, 4.4), (L + 3, 4.4)]
    for i, (F, half) in enumerate(edges(g2)):
        wall(k, g, F, -half, half, -7, 13.0, 0, 5)
        for y in (0.9, 12.4):
            ledge(k, g, F, -half - 0.2, half + 0.2, y, 0.35, 0, 0.3)
        for s in spread(-half, half, 0.8):
            upright(k, g, F, s, 13.0, 14.0, 0.2, -0.1, 0.05)
        ledge(k, g, F, -half, half, 13.9, 0.22, -0.18, 0.12)
        if i == 5:
            continue
        c = max(1, round(2 * half / 4.4))
        for j in range(c):
            big(F, mix(-half, half, (j + 0.5) / c), 3.0, 11.4, 1.45)
        for j in range(c + 1):
            s = mix(-half, half, j / c)
            k.grid(g, [[F(s - 0.35, y, 0), F(s - 0.35, y, d), F(s + 0.35, y, d), F(s + 0.35, y, 0)] for y, d in ((-7, 1.3), (6, 1.1), (12, 0.7), (13, 0.1))], angle=20)
            crocket(k, g, *F(s, 12.8, 0.2), 0.28, 3.6, 0)
    slated(k, lead, L + 3, L + 26, -4, 4, 13.2, 15.4, 3)
    k.box(g, (3.4, 12, 7), (L + 1.6, -4, 0))


def lower_ward():
    k, p = Kit(), paints()
    X, Z, Y = -160.0, 45.0, 23.8
    st, pale, dark, tile = p["stone"], p["pale"], p["dark"], p["tile"]
    mark = k.mark()
    chapel(k, p)
    c, s = math.cos(math.radians(-9.0)), math.sin(math.radians(-9.0))
    k.bent(mark, lambda a, y, b: (-165.8 + a * c - b * s, y + 25.4, 13.6 + a * s + b * c))

    # King Henry VIII's Gate: two broad towers, a deep arch between them under a row of brackets.
    keep(k, p, [(-187.4, 90.4), (-182, 87.2), (-177, 88.4), (-175.6, 94.6), (-177.4, 100.6), (-182.4, 102.4), (-187, 100)], 12, 39.6, (22.4, 27.4, 32.4), 3.0, 0.62, 2.0, strings=(26.0, 31.0), least=3)
    keep(k, p, [(-171, 84.8), (-166, 82.2), (-161.4, 83.6), (-159.2, 90.4), (-161.2, 96.2), (-166.2, 97.8), (-170, 94.4)], 12, 39.0, (22.8, 27.8, 32.8), 3.0, 0.62, 2.0, strings=(26.4, 31.4), least=3)
    F = facing(-172.6, 95.0, 0.27, 0.96)
    k.arch(st, F, -4.0, 4.0, 14, 34.6, 0, 1.9, 24.0, 14, 1.2, 8)
    k.poly(dark, F(-2.1, 14, -5), F(2.1, 14, -5), F(2.1, 27, -5), F(-2.1, 27, -5))
    for a in (-1.9, 1.9):
        k.poly(st, F(a, 14, -1), F(a, 14, -5), F(a, 27, -5), F(a, 27, -1))
    k.pipe(pale, [F(-2.2, 16, 0.1), F(-2.2, 24, 0.1)] + [F(-2.2 * math.cos(math.pi * i / 8), 24 + 2.2 * math.sin(math.pi * i / 8), 0.1) for i in range(1, 8)] + [F(2.2, 24, 0.1), F(2.2, 16, 0.1)], 0.3, 4, caps=False)
    k.box(pale, (1.5, 1.9, 0.3), (0, 27.6, 0.1), F)
    for a in (-3.2, -1.95, -0.65, 0.65, 1.95, 3.2):
        upright(k, pale, F, a, 30.0, 31.6, 0.5, 0, 0.9)
    k.grid(st, [[F(-4, y, d), F(4, y, d)] for y, d in ((31.2, 0), (31.6, 0.9), (33.4, 0.9), (33.4, 0.3))], angle=20)
    for a in (-1.4, 1.4):
        peep(k, p, F, a, 31.9, 0.35, 1.0, True)
    teeth(k, st, F, 4.0, 33.4, 0.9)
    k.poly(p["lead"], F(-4, 33.2, 0.4), F(4, 33.2, 0.4), F(4, 33.2, -9), F(-4, 33.2, -9))

    # The three round towers over the High Street and the wall between them, the houses built against its inside.
    drum(k, p, -204.6, 100.0, 6.0, 4, 37.4, (14.5, 20.6, 26.2, 31.4), 20, 7, corbels=False, bat=0.9, w=0.34, h=1.4, strings=(12.4, 33.6))
    drum(k, p, -239.0, 60.4, 6.4, 2, 34.4, (12.4, 18.2, 24.0, 29.0), 20, 7, corbels=False, bat=0.9, w=0.34, h=1.4, strings=(10.4, 30.6))
    drum(k, p, -263.6, 15.4, 8.0, -2, 36.6, (9.0, 16.0, 22.4, 28.8), 24, 7, corbels=False, bat=1.1, w=0.34, h=1.5, strings=(7.4, 32.6))
    # (The Curfew Tower's tall tiled roof, a clock in its dormer.)
    k.box(st, (9.6, 7.0, 13.4), (-258.8, 34.6, 15.4))
    ring = [(-263.6 + 7.4 * math.cos(math.pi / 2 + math.pi * i / 8), 15.4 + 7.4 * math.sin(math.pi / 2 + math.pi * i / 8)) for i in range(9)]
    k.grid(tile, [[(x, 35.6, z) for x, z in ring], [(mix(x, -260, 0.55), 41.4, mix(z, 15.4, 0.55)) for x, z in ring], [(-259.4, 47.2, mix(z, 15.4, 0.62)) for x, z in ring]], angle=30)
    k.poly(tile, (-263.6, 36, 8), (-254, 41.4, 8.4), (-254, 47.0, 14.0), (-259.4, 47.2, 12.6))
    k.poly(tile, (-263.6, 36, 22.8), (-254, 41.4, 22.4), (-254, 47.0, 16.8), (-259.4, 47.2, 18.2))
    k.poly(tile, (-259.4, 47.2, 12.6), (-254, 47.0, 14.0), (-254, 47.0, 16.8), (-259.4, 47.2, 18.2))
    k.poly(st, (-254, 41.4, 8.4), (-254, 47.0, 14.0), (-254, 47.0, 16.8), (-254, 41.4, 22.4))
    for a in (math.pi, math.pi * 0.62, math.pi * 1.38):
        F = frame_on(-262.0, 15.4, 6.0, a)
        k.box(p["timber"], (2.6, 3.4, 3.4), (0, 37.0, -1.4), F)
        k.add(tile, [F(-1.7, 40.2, 0.6), F(1.7, 40.2, 0.6), F(0, 42.4, 0.6), F(-1.7, 40.2, -3.4), F(1.7, 40.2, -3.4), F(0, 42.4, -3.4)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
        if a == math.pi or a > 4:
            clockface(k, dark, pale, pale, F, 38.8, 1.05, 0.34)
    k.pipe(dark, [(-259.6, 47, 15.4), (-259.6, 51.5, 15.4)], 0.09, 4)

    curtain(k, p, [(-258.4, 22.6, 4, 30.6), (-243.6, 53.4, 4, 30.0)][::-1], 2.4, slits=5)
    curtain(k, p, [(-234.4, 66.0, 4, 28.6), (-210.6, 96.0, 6, 30.0)][::-1], 2.4, slits=6)
    curtain(k, p, [(-198.4, 98.4, 8, 30.0), (-187.4, 95.4, 10, 31.0)][::-1], 2.2, slits=6)
    curtain(k, p, [(-159.6, 90.0, 13, 32.0), (-133.6, 77.0, 14, 33.0), (-117.0, 65.6, 16, 34.4), (-109.0, 58.6, 18, 35.0), (-80.6, 36.4, 20, 36.4)][::-1], 1.6, slits=4.5)
    curtain(k, p, [(-66.0, 34.0, 20, 36.6), (-57.0, 40.0, 21, 34.4), (-50.4, 46.0, 21, 33.0), (-44, 41.6, 22, 32.4)][::-1], 1.6)

    def cottage(a, b, deep, y0, eave, ridge, rows, m, roof, step=3.4, ends=2, back=False, tall=1.6):
        """A row of houses from a to b, its front to the left of the way it runs."""
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        dx, dz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        mid = ((a[0] + b[0]) / 2 - dz * deep / 2, (a[1] + b[1]) / 2 + dx * deep / 2)
        P = lambda u, y, v: (mid[0] + dx * u - dz * v, y, mid[1] + dz * u + dx * v)
        h, w = long / 2, deep / 2
        ring = [P(-h, 0, -w), P(h, 0, -w), P(h, 0, w), P(-h, 0, w)]
        for i, (F, half) in enumerate(edges([(q[0], q[2]) for q in ring])):
            wall(k, m, F, -half, half, y0, eave, 0, 5)
            if i in (0, 2) and (i == 0 or back):
                for y in rows:
                    for s in spread(-half + 0.8, half - 0.8, step):
                        peep(k, p, F, s, y, 0.6, tall, True)
            if i in (1, 3):
                k.poly(m, F(-half, eave, 0), F(half, eave, 0), F(0, ridge, 0))
        for v in (-1, 1):
            k.poly(roof, P(-h - 0.2, eave - 0.2, v * (w + 0.35)), P(h + 0.2, eave - 0.2, v * (w + 0.35)), P(h + 0.2, ridge, 0), P(-h - 0.2, ridge, 0))
        for i in range(ends):
            u = mix(-h, h, (i + 0.5) / ends)
            x, _, z = P(u, 0, 0)
            stacks(k, p["brick"] if m is not st else pale, x, ridge - 1.0, z, 3, (dx, dz) if abs(dx) == 1 or abs(dz) == 1 else (1, 0), 3.2)

    # The Military Knights' houses along the south wall, the Mary Tudor Tower in their midst, the Henry III Tower at their end.
    cottage((-86.0, 27.4), (-115.0, 49.6), 7.0, 18, 33.6, 36.4, (26.6, 30.2), st, p["slate"], 3.2, 4)
    cottage((-123.4, 57.4), (-160.4, 80.2), 7.4, 14, 31.4, 34.4, (24.0, 27.8), st, p["slate"], 3.2, 5)
    keep(k, p, [(-116.6, 64.0), (-123.6, 56.0), (-115.6, 48.8), (-108.8, 57.4)], 14, 43.4, (26.4, 31.6, 36.6), 3.2, 0.6, 2.0, strings=(30.2, 40.4))
    drum(k, p, -71.4, 28.8, 6.6, 18, 46.4, (29.0, 34.4, 39.8), 20, 9, w=0.5, h=2.0, strings=(32.4,))
    drum(k, p, -124.0, 68.8, 4.4, 10, 36.4, (22, 28), 16, 7, corbels=False)

    # The Horseshoe Cloister before the chapel's west door: brick and timber, tiled, bent like its name.
    ring = []
    for i in range(15):
        a = math.radians(-62 + i * 304 / 14 + 180 - 90 - 9) if False else math.radians(28 + i * 304 / 14 - 9)
        ring.append((math.cos(a), math.sin(a)))
    C = (-220.0, 28.0)
    line = [[(C[0] + x * r * 1.02, y, C[1] + z * r) for x, z in ring] for r, y in ((14.0, 18), (14.0, 25.4), (13.4, 25.2), (17.6, 29.8), (21.8, 25.2), (21.2, 25.4), (21.2, 12))]
    k.grid(p["brick"], line[0:2], angle=20)
    k.grid(tile, line[2:5], angle=20)
    k.grid(p["brick"], line[5:7], angle=20)
    for j in (0, -1):
        k.poly(p["brick"], *[row[j] for row in line[:2] + line[3:4] + line[5:]])
    for i in range(14):
        a, b = ring[i], ring[i + 1]
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        l = math.hypot(*m)
        F = facing(C[0] + m[0] * 13.92, C[1] + m[1] * 13.92, -m[0] / l, -m[1] / l)
        k.poly(p["plaster"], F(-3.3, 21.6, 0.05), F(3.3, 21.6, 0.05), F(3.3, 25.2, 0.05), F(-3.3, 25.2, 0.05))
        for s in (-3.2, -1.1, 1.1, 3.2):
            upright(k, p["timber"], F, s, 18.0, 25.2, 0.28, 0.05, 0.16)
        for s in (-2.1, 2.1):
            k.poly(dark, F(s - 0.6, 22.6, 0.1), F(s + 0.6, 22.6, 0.1), F(s + 0.6, 24.2, 0.1), F(s - 0.6, 24.2, 0.1))
        k.poly(dark, F(-0.7, 18, 0.1), F(0.7, 18, 0.1), F(0.7, 20.6, 0.1), F(-0.7, 20.6, 0.1))
        if i % 3 == 1:
            stacks(k, p["brick"], C[0] + m[0] * 17.6, 28.6, C[1] + m[1] * 17.6, 2, (1, 0), 3.0)

    # The canons' houses and the Dean's along the cliff on the north, a tangle of roofs; the Winchester Tower on the corner.
    curtain(k, p, [(-252.0, 5.0, -2, 25.0), (-233.4, -16.6, 0, 26.6), (-189.0, -34.6, 0, 30.6), (-140.0, -46.0, 2, 33.0), (-95.0, -55.0, 6, 35.0)], 1.8, slits=5)
    cottage((-196, -30.4), (-233, -14.0), 8.0, 10, 28.4, 33.0, (24.6,), p["brick"], tile, 3.6, 3)
    cottage((-150.0, -41.6), (-194.0, -31.0), 8.6, 14, 31.4, 36.4, (24.6, 28.4), p["brick"], tile, 3.6, 4)
    cottage((-97.0, -52.0), (-148.0, -42.0), 9.4, 16, 34.4, 39.4, (27.0, 31.0), st, p["slate"], 3.6, 4)
    cottage((-205.0, -21.0), (-150.0, -34.0), 7.0, 16, 29.6, 33.6, (22.4, 26.4), p["brick"], tile, 3.6, 3, True)
    cottage((-141.0, -18.0), (-137.0, -40.0), 7.0, 18, 31.4, 35.4, (25.4, 28.6), p["brick"], tile, 3.6, 1, True)
    cottage((-98.0, -20.0), (-101.6, -46.0), 8.0, 20, 34.0, 38.0, (27.0, 31.0), st, tile, 3.6, 2, True)
    cottage((-88.0, -13.0), (-90.0, -46.0), 11.0, 20, 36.4, 40.4, (28.0, 32.6), st, p["slate"], 3.6, 2, True)
    cottage((-104.0, -19.4), (-137.0, -11.0), 6.6, 20, 31.6, 35.0, (26.0, 29.0), p["brick"], tile, 3.6, 2, True)
    drum(k, p, -88.4, -55.0, 5.6, 4, 47.4, (26, 32, 38), 18, 9, w=0.55, h=2.0, strings=(30.2,))
    keep(k, p, [(-95.0, -55.0), (-95.0, -48.4), (-80.6, -50.0), (-81.2, -56.0)], 6, 43.4, (28, 34), 3.4, 0.55, 2.0)
    moved(k, X, Y, Z)
    return k.node("windsor-lower-ward", 6.0, 0.45, 12, False)


BUILD = {"windsor-round-tower": round_tower, "windsor-castle": upper_ward, "windsor-lower-ward": lower_ward}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
