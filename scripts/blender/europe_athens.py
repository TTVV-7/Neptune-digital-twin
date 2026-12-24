"""The rest of Athens' Acropolis for City Drive, round the Parthenon ( europe_south.py ): the Erechtheion with its
maidens, the great gateway with Nike's little temple beside it, and Herodes Atticus' theatre at the rock's foot.
  python europe_athens.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import sculpt  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, clamp, mix  # noqa: E402
from paris import facing, statue  # noqa: E402


def marbles():
    return mat("ac_marble", 0xDDCBA6, 0.9), mat("ac_worn", 0xD3BF98, 0.95), mat("ac_new", 0xE5D9BF, 0.86), mat("ac_dark", 0xC5AF88, 0.95)


def courses(k, mats, F, s0, s1, y0, top, high=0.5, long=1.3, thick=0.7, seed=1, holes=(), rear=True, odd=(0.55, 0.84, 0.94)):
    """A wall of cut blocks, some paler, some darker, as high at each spot as top says ( a height, or a function of s ),
    with openings left where holes ( s0, s1, y0, y1 ) are; a ragged top is made of whole blocks."""
    rnd = random.Random(seed)
    up = top if callable(top) else (lambda s: top)
    least = max(1, round((s1 - s0) / long))
    w = (s1 - s0) / least
    rows = max(1, round((max(up(s0 + (s1 - s0) * i / 24) for i in range(25)) - y0) / high))
    held = {}
    for i in range(rows):
        doors = [q for h in holes if h[2] < y0 + (i + 0.5) * high < h[3] for q in h[:2]]
        cuts = [s0 + w * (j + (0.5 if i % 2 else 1)) for j in range(least + 1)]
        cuts = sorted([s0, s1, *doors] + [c for c in cuts if s0 + 0.05 < c < s1 - 0.05 and all(abs(c - q) > 0.25 for q in doors)])
        for a, b in zip(cuts, cuts[1:]):
            y, m = y0 + i * high, (a + b) / 2
            if y + high * 0.5 > up(m) or any(h[0] < m < h[1] and h[2] < y + high / 2 < h[3] for h in holes):
                continue
            held.setdefault(i, []).append((a, b))
    for i, row in held.items():
        y, above, below = y0 + i * high, held.get(i + 1, []), held.get(i - 1, [])
        for j, (a, b) in enumerate(row):
            r = rnd.random()
            m = mats[0] if r < odd[0] else mats[1] if r < odd[1] else mats[2] if r < odd[2] else mats[3]
            d = rnd.uniform(0, 0.035)
            k.poly(m, F(a, y, d), F(b, y, d), F(b, y + high, d), F(a, y + high, d))
            if rear:
                k.poly(m, F(b, y, -thick - d), F(a, y, -thick - d), F(a, y + high, -thick - d), F(b, y + high, -thick - d))
            covered = sum(max(0, min(b, q) - max(a, p)) for p, q in above)
            if covered < b - a - 0.02:
                k.poly(m, F(a, y + high, d), F(b, y + high, d), F(b, y + high, -thick - d), F(a, y + high, -thick - d))
            if i and sum(max(0, min(b, q) - max(a, p)) for p, q in below) < b - a - 0.02:
                k.poly(m, F(a, y, -thick - d), F(b, y, -thick - d), F(b, y, d), F(a, y, d))
            if j == 0 or row[j - 1][1] < a - 0.02:
                k.poly(m, F(a, y, -thick - d), F(a, y, d), F(a, y + high, d), F(a, y + high, -thick - d))
            if j == len(row) - 1 or row[j + 1][0] > b + 0.02:
                k.poly(m, F(b, y, d), F(b, y, -thick - d), F(b, y + high, -thick - d), F(b, y + high, d))


def shaft(k, m, x, z, y0, y1, r, thin=0.8, flutes=16, top=1.0, half=None):
    """A fluted shaft, swelling a little; top: how much of it still stands. half: the side ( an angle ) that shows of
    one built into a wall."""
    n = flutes * 2
    span = range(n) if half is None else range(-n // 4, n // 4 + 1)
    turn = 0 if half is None else half
    rows = []
    for t in (0, 0.33, 0.68, 1.0):
        last = t >= top
        t = min(t, top)
        q = r * (1 - (1 - thin) * (0.7 * t + 0.3 * t * t))
        rows.append([(x + math.cos(turn + TAU * j / n) * q * (1 if j % 2 else 0.91), mix(y0, y1, t), z + math.sin(turn + TAU * j / n) * q * (1 if j % 2 else 0.91)) for j in span])
        if last:
            break
    k.grid(m, rows, half is None, 12, top < 1)


def ionic(k, m, F, s, d, y0, y1, r, flutes=16, half=None):
    """A slender column on a moulded foot, two scrolls either side of its head; F the way its front looks."""
    x, _, z = F(s, 0, d)
    k.turned(m, [(r * 1.42, 0), (r * 1.46, r * 0.22), (r * 1.2, r * 0.32), (r * 1.18, r * 0.46), (r * 1.34, r * 0.56), (r * 1.32, r * 0.74), (r * 1.04, r * 0.84)], 18, (x, y0, z), angle=40)
    head = y1 - r * 1.5
    shaft(k, m, x, z, y0 + r * 0.82, head, r, 0.84, flutes, half=half)
    k.turned(m, [(r * 0.86, 0), (r * 0.92, r * 0.1), (r * 0.9, r * 0.62), (r * 1.02, r * 0.7), (r * 1.1, r * 0.84)], 18, (x, head, z), angle=40)
    k.box(m, (r * 2.5, r * 0.34, r * 1.9), (s, head + r * 0.84, d), F)
    for e in (-1, 1):
        k.pipe(m, [F(s + e * r * 1.12, head + r * 0.64, d + q) for q in (-r * 1.02, -r * 0.4, r * 0.4, r * 1.02)], [r * 0.47, r * 0.36, r * 0.36, r * 0.47], 12, angle=40)
        for q in (-1, 1):
            k.pipe(m, [F(s + e * r * 1.12, head + r * 0.64, d + q * r * 1.0), F(s + e * r * 1.12, head + r * 0.64, d + q * r * 1.1)], r * 0.16, 8)
    k.box(m, (r * 2.3, r * 0.32, r * 2.2), (s, y1 - r * 0.32, d), F)


def doric(k, m, x, z, y0, y1, r, top=1.0, flutes=20):
    shaft(k, m, x, z, y0, y1 - r * 0.95 if top >= 1 else y1, r, 0.77, flutes, top)
    if top >= 1:
        k.turned(m, [(r * 0.77, -r * 0.96), (r * 1.12, -r * 0.48)], 20, (x, y1, z), angle=60)
        k.box(m, (r * 2.45, r * 0.48, r * 2.45), (x, y1 - r * 0.48, z))


def lintel(k, mats, F, s0, s1, y, d0, d1, frieze=None, high=1.5, teeth=True, broken=0.0, seed=3):
    """What an Ionic row carries: a beam in three steps, a plain frieze ( grey stone where the figures were pinned ), a
    ledge with teeth under it. broken: how much of the ledge has gone."""
    m, worn, new = mats[:3]
    a, w, c, t = high * 0.42, s1 - s0, (s0 + s1) / 2, (d0 + d1) / 2
    for i in range(3):
        k.box(m, (w, a / 3, d1 - d0 + 0.1 * i), (c, y + a / 3 * i, t), F)
    k.box(m, (w + 0.16, a * 0.13, d1 - d0 + 0.34), (c, y + a, t), F)
    k.box(frieze or m, (w - 0.06, high * 0.36, d1 - d0 + 0.02), (c, y + a * 1.13, t), F)
    top = y + a * 1.13 + high * 0.36
    rnd, n = random.Random(seed), max(1, round(w / 1.5))
    for i in range(n):
        if rnd.random() < broken:
            continue
        p, q = s0 + w * i / n - (0.4 if i == 0 else 0), s0 + w * (i + 1) / n + (0.4 if i == n - 1 else 0)
        k.box(new if rnd.random() < 0.2 else worn if rnd.random() < 0.3 else m, (q - p, high * 0.16, d1 - d0 + 0.9), ((p + q) / 2, top + high * 0.06, t), F)
        if teeth:
            for j in range(4):
                k.box(m, ((q - p) / 8, high * 0.08, d1 - d0 + 0.44), (mix(p, q, (j + 0.5) / 4), top, t), F)
    return top + high * 0.22


def steps(k, m, x0, x1, z0, z1, top, n=3, rise=0.42, run=0.4, foot=0.0):
    """A floor on so many big steps all round, its footing going down so far below them."""
    for i in range(n):
        o = run * i
        k.box(m[i % 2], (x1 - x0 + 2 * o, rise, z1 - z0 + 2 * o), ((x0 + x1) / 2, top - rise * (i + 1), (z0 + z1) / 2))
    if foot:
        o = run * n
        k.box(m[1], (x1 - x0 + 2 * o, foot, z1 - z0 + 2 * o), ((x0 + x1) / 2, top - rise * n - foot, (z0 + z1) / 2))


# ------------------------------------------------------------------------ the Erechtheion
def erechtheion():
    # x to its front in the east, z south, to the Parthenon; 0 the ground at its middle, higher in the east than the north.
    k = Kit()
    mats = marble, worn, new, dark = marbles()
    grey, black = mat("ac_eleusis", 0x9A9488, 0.9), mat("ac_black", 0x2E2A26, 0.7)
    sculpt.POSES.setdefault("maiden", {"robe": 1, "arm_l": ((0, 0.80, -0.115), (-0.02, 0.64, -0.14), (0.0, 0.52, -0.13)), "arm_r": ((0, 0.80, 0.115), (-0.02, 0.64, 0.14), (0.0, 0.52, 0.13))})
    y0, y1, low = 1.4, 8.0, -1.9
    south, north, east, west = facing(0, 5.75, 0, 1), facing(0, -5.75, 0, -1), facing(11.2, 0, 1, 0), facing(-10.9, 0, -1, 0)
    steps(k, (worn, marble), -11.3, 11.9, -6.2, 6.2, y0, 3, 0.4, 0.42, 5)
    # The front: six columns, the ledge over them broken here and there.
    for i in range(6):
        ionic(k, marble if i % 3 else worn, east, (i - 2.5) * 2.11, 0, y0, y1, 0.38, 18)
    top = lintel(k, mats, east, -5.75, 5.75, y1, -0.4, 0.4, grey, 1.55, True, 0.12, 5)
    for a, b in ((-6.0, -3.6), (3.4, 6.0)):
        k.box(worn, (b - a, 0.35, 1.3), ((a + b) / 2, top, -0.05), east)
    # The long south wall, whole; the north one fallen in its middle; the ledge back on part of each.
    courses(k, mats, south, -8.9, 11.0, y0, y1, 0.5, 1.35, 0.65, 2)
    k.box(marble, (20.2, 0.34, 0.95), (1.05, y0, -0.32), south)
    for a, b in ((-9.1, -3.0), (2.0, 5.4), (6.8, 11.1)):
        k.box(marble, (b - a, 0.62, 0.72), ((a + b) / 2, y1, -0.33), south)
        k.box(grey, (b - a - 0.1, 0.5, 0.66), ((a + b) / 2, y1 + 0.62, -0.33), south)
    k.box(new, (3.6, 0.3, 1.3), (-7.2, y1 + 1.12, -0.2), south)
    courses(k, mats, north, -11.0, 8.9, y0 - 1.0, lambda s: 8.1 if s < -7.5 or s > 3.4 else 8.0 - 3.4 * math.sin((s + 7.5) / 10.9 * math.pi) ** 0.6 + 0.5 * math.sin(s * 2.3), 0.5, 1.3, 0.65, 3)
    for F, s in ((south, 8.9 + 0.3), (north, -9.2)):
        k.box(marble, (0.75, y1 - y0, 0.85), (-s if F is south else s, y0, -0.32), F)
    k.box(marble, (5.2, 0.62, 0.72), (-6.4, y1, -0.33), north)
    k.box(grey, (4.6, 0.5, 0.66), (-6.3, y1 + 0.62, -0.33), north)
    # Rough walls inside, seen between the columns.
    for x, h, seed in ((4.2, 4.6, 4), (-3.0, 3.4, 5), (-6.6, 5.0, 6)):
        F = facing(x, 0, 1, 0)
        courses(k, (worn, dark, marble, dark), F, -5.1, 5.1, y0 - 1.6, lambda s, h=h: y0 + h * (0.5 + 0.5 * abs(math.sin(s * 0.9 + h))), 0.55, 1.1, 0.7, seed)
    # The back: a tall plain foot, and on it four half columns with windows between, the last gap open to the sky.
    foot = 3.7
    courses(k, mats, west, -5.75, 5.75, low - 0.2, foot, 0.5, 1.3, 0.7, 7, holes=((-1.4, -0.1, low, 0.6),))
    k.box(marble, (11.7, 0.3, 1.0), (0, foot, -0.3), west)
    # ( Along this wall s runs north to south: the way one looking at it reads it, left to right. )
    run = 1 if west(1, 0)[2] > 0 else -1
    marks = [-5.4, -3.3, -1.1, 1.1, 3.3, 5.4]
    for i, s in enumerate(marks):
        if i in (0, 5):
            k.box(marble, (0.7, y1 - foot - 0.3, 0.75), (s * run, foot + 0.3, -0.32), west)
        else:
            ionic(k, marble, west, s * run, 0.02, foot + 0.3, y1, 0.31, 14)
    for i in range(4):
        a, b = marks[i] + 0.3, marks[i + 1] - 0.3
        s, w = (a + b) / 2 * run, b - a
        if i < 3:
            tall = y1 - foot - 0.3
            k.box(worn, (w, tall * 0.28, 0.5), (s, foot + 0.3, -0.35), west)
            k.box(worn, (w, tall * 0.16, 0.5), (s, y1 - tall * 0.16, -0.35), west)
            for e in (-1, 1):
                k.box(worn, (w * 0.22, tall * 0.56, 0.5), (s + e * w * 0.39, foot + 0.3 + tall * 0.28, -0.35), west)
        else:
            k.box(worn, (w, 0.8, 0.5), (s, foot + 0.3, -0.35), west)
    top = lintel(k, mats, west, *sorted((-5.75 * run, 2.1 * run)), y1, -0.62, 0.05, grey, 1.5, True, 0.15, 9)
    a, b = -5.9 * run, -2.2 * run
    k.add(marble, [west(s, y, d) for d in (0.1, -0.6) for s, y in ((a, top), (b, top), (b, top + 1.15), (a, top + 0.15))], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 5, 6, 2)])
    k.box(marble, (0.8, 0.35, 0.95), (b, top + 1.1, -0.25), west)
    # The maidens' porch on the south side: a high plinth, six of them, a flat roof with teeth under its ledge.
    x0, x1, z1 = -10.7, -4.9, 9.1
    steps(k, (marble, worn), x0 - 0.1, x1 + 0.1, 5.75, z1 + 0.1, 1.35, 3, 0.4, 0.4, 5)
    front, left, right, cx = facing((x0 + x1) / 2, z1, 0, 1), facing(x0, (5.75 + z1) / 2, -1, 0), facing(x1, (5.75 + z1) / 2, 1, 0), (x0 + x1) / 2
    for F, w, seed in ((front, x1 - x0, 11), (left, z1 - 5.75, 12), (right, z1 - 5.75, 13)):
        courses(k, mats, F, -w / 2, w / 2, 1.35, 3.35, 1.0, 1.9, 0.6, seed, rear=False)
        k.box(marble, (w + 0.2, 0.22, 0.85), (0, 1.35, -0.32), F)
        k.box(marble, (w + 0.24, 0.3, 0.9), (0, 3.3, -0.33), F)
    k.poly(worn, (x0, 3.4, 5.75), (x1, 3.4, 5.75), (x1, 3.4, z1), (x0, 3.4, z1))
    for x, z in ((x0 + 0.45, z1 - 0.45), (x0 + 2.08, z1 - 0.45), (x1 - 2.08, z1 - 0.45), (x1 - 0.45, z1 - 0.45), (x0 + 0.45, z1 - 2.15), (x1 - 0.45, z1 - 2.15)):
        k.box(marble, (0.66, 0.12, 0.6), (x, 3.6, z))
        sculpt.place(k, new if x > cx + 2 else marble, "person", "maiden", (x, 3.72, z), 2.2, math.pi / 2, 620, x > cx)
        k.turned(marble, [(0.17, 0), (0.2, 0.08), (0.3, 0.2)], 14, (x, 5.86, z), angle=50)
        k.box(marble, (0.72, 0.13, 0.72), (x, 6.06, z))
    for x in (x0 + 0.4, x1 - 0.4):
        k.box(marble, (0.55, 2.6, 0.4), (x, 3.6, 5.95))
    y = 6.19
    for F, w, d in ((front, x1 - x0, 0), (left, z1 - 5.75, 0), (right, z1 - 5.75, 0)):
        for i in range(3):
            k.box(marble, (w + 0.06 * i, 0.16, 0.7 + 0.06 * i), (0, y + 0.16 * i, -0.35 + 0.03 * i), F)
        n = round(w / 0.24)
        for i in range(n):
            k.box(marble, (0.13, 0.15, 0.2), (mix(-w / 2 + 0.06, w / 2 - 0.06, (i + 0.5) / n), y + 0.5, 0.08), F)
        k.box(worn, (w + 0.66, 0.2, 1.0), (0, y + 0.66, -0.17), F)
    k.box(marble, (x1 - x0 + 0.4, 0.22, z1 - 5.75 + 0.1), (cx, y + 0.72, (5.75 + z1) / 2 - 0.1))
    k.poly(dark, (x0, y, 5.75), (x0, y, z1), (x1, y, z1), (x1, y, 5.75))
    # The north porch: taller columns on lower ground, a gable, and the great door behind.
    nx0, nx1, nz = -13.1, -2.5, -12.4
    steps(k, (worn, marble), nx0 - 0.2, nx1 + 0.2, nz - 0.2, -5.9, low, 3, 0.4, 0.4, 5)
    face = facing((nx0 + nx1) / 2, nz + 0.45, 0, -1)
    for i in range(4):
        ionic(k, marble if i != 1 else worn, face, (i - 1.5) * 3.2, 0, low, 5.8, 0.44, 18)
    sides = [facing(nx0 + 0.5, 0, -1, 0), facing(nx1 - 0.5, 0, 1, 0)]
    for F in sides:
        ionic(k, marble, F, (nz + 3.6) * (1 if F(1, 0)[2] > 0 else -1), 0, low, 5.8, 0.44, 18)
    top = lintel(k, mats, face, -5.2, 5.2, 5.8, -0.42, 0.42, grey, 1.6, True, 0.0, 3)
    for F in sides:
        q = 1 if F(1, 0)[2] > 0 else -1
        lintel(k, mats, F, *sorted((q * (nz + 0.5), q * -6.0)), 5.8, -0.42, 0.42, grey, 1.6, True, 0.0, 4)
    c = (nx0 + nx1) / 2
    k.poly(marble, face(-5.5, top, 0.1), face(5.5, top, 0.1), face(0, top + 1.35, 0.1))
    for e in (-1, 1):
        k.add(worn, [(c + s, y, z) for z in (nz - 0.35, -5.3) for s, y in ((e * 5.9, top - 0.05), (0, top + 1.45), (0, top + 1.7), (e * 5.9, top + 0.2))], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (0, 1, 5, 4), (0, 3, 7, 4)])
    k.poly(dark, (nx0 + 0.4, 6.0, -6.0), (nx1 - 0.4, 6.0, -6.0), (nx1 - 0.4, 6.0, nz + 0.4), (nx0 + 0.4, 6.0, nz + 0.4))
    inner = facing(c, -5.8, 0, -1)
    courses(k, mats, inner, -5.0, 5.0, low, 5.8, 0.55, 1.3, 0.5, 15)
    k.box(marble, (3.6, 5.5, 0.16), (0.6, low, 0.05), inner)
    k.box(black, (2.4, 4.9, 0.16), (0.6, low, 0.12), inner)
    # What lies about it.
    rnd = random.Random(4)
    for i in range(46):
        x, z = rnd.uniform(-24, 12), rnd.uniform(10.5, 17)
        if i > 30:
            x, z = rnd.uniform(-24, -14.5), rnd.uniform(-6, 12)
        a = rnd.uniform(0, 1.5)
        F = facing(x, z, math.cos(a), math.sin(a))
        k.box((worn, marble, dark)[i % 3], (rnd.uniform(0.9, 2.2), rnd.uniform(0.7, 1.5) + 1.2, rnd.uniform(0.7, 1.3)), (0, -1.2 - 0.09 * max(0, -x - 6), 0), F, rnd.uniform(0.85, 1))
    # ( The olive tree stands by the back wall; the game's own trees do for it. )
    return k.node("erechtheion", 4.0, 0.55, 14)


# ------------------------------------------------------------------------ the gateway, and Nike's temple
def propylaea():
    # x to the east, up on to the rock; 0 the ground under its middle: the way in climbs from the west.
    k = Kit()
    mats = marble, worn, new, dark = marbles()
    grey, black = mat("ac_eleusis", 0x9A9488, 0.9), mat("ac_black", 0x2E2A26, 0.7)
    up, down, base = 2.6, 0.9, -11.0
    n, s = facing(0, -9.4, 0, -1), facing(0, 9.4, 0, 1)
    east, west = facing(12.4, 0, 1, 0), facing(-12.4, 0, -1, 0)
    marks = [-9.2, -5.55, -2.7, 2.7, 5.55, 9.2]
    k.box(worn, (8.2, 0.5, 21), (10.0, up - 0.5, 0))
    k.box(marble, (9.0, 0.5, 21.6), (10.0, up - 1.0, 0))
    k.box(worn, (10.0, up - 1.0 - base, 21.6), (9.6, base, 0))
    k.box(worn, (19.4, 0.5, 21), (-3.8, down - 0.5, 0))
    k.box(marble, (20.4, down - 0.5 - base, 21.6), (-4.0, base, 0))
    # ( The road through the middle is a ramp. )
    k.poly(dark, (-13.6, down + 0.03, -2.0), (4.6, down + 0.06, -2.0), (4.6, down + 0.06, 2.0), (-13.6, down + 0.03, 2.0))
    k.poly(dark, (4.6, down + 0.06, -2.0), (14.4, up + 0.04, -2.0), (14.4, up + 0.04, 2.0), (4.6, down + 0.06, 2.0))
    # The east front: six columns, the beam over them, and what's left of the gable at its north corner.
    y1 = up + 8.6
    for q in marks:
        doric(k, marble if q != 2.7 else new, 12.4, q, up, y1, 0.78)

    def beam(F, a, b, y, whole=True):
        c, w = (a + b) / 2, b - a
        k.box(marble, (w, 1.15, 1.5), (c, y, -0.02), F)
        if not whole:
            return
        k.box(worn, (w, 1.2, 1.4), (c, y + 1.15, -0.02), F)
        m = max(1, round(w / 1.83))
        for i in range(m + 1):
            at = mix(a + 0.36, b - 0.36, i / m)
            for e in (-0.24, 0, 0.24):
                k.box(marble, (0.17, 1.1, 0.14), (at + e, y + 1.18, 0.72), F)
        k.box(marble, (w + 0.3, 0.42, 2.3), (c, y + 2.35, 0.1), F)

    beam(east, -10.1, 10.1, y1)
    side = -1 if east(1, 0)[2] > 0 else 1  # ( which way along the front is north )
    for a, b, h0, h1, m in ((10.3, 5.0, 0.35, 1.75, marble), (5.0, 2.6, 1.75, 2.3, worn)):
        k.add(m, [east(side * q, y1 + 2.77 + h, d) for d in (0.75, -0.7) for q, h in ((a, 0), (b, 0), (b, h1), (a, h0))], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 5, 6, 2), (0, 3, 7, 4)])
        k.add(marble, [east(side * q, y1 + 2.77 + h, d) for d in (1.15, -0.8) for q, h in ((a + 0.2, h0 - 0.1), (b, h1), (b, h1 + 0.35), (a + 0.2, h0 + 0.3))], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (0, 4, 5, 1), (0, 3, 7, 4), (1, 5, 6, 2)])
    # The side walls, the wall with its five doorways, and the coffered ceiling where it has been put back.
    for F, seed in ((n, 21), (s, 22)):
        courses(k, mats, F, -12.0, 12.0, down, lambda q: y1 + 0.2 if abs(q) > 6 else y1 - 1.2 + 0.8 * math.sin(q * 1.7), 0.6, 1.5, 0.9, seed)
        q = 1 if F(1, 0)[0] > 0 else -1
        k.box(marble, (5.6, 2.3, 1.2), (q * 9.6, y1, -0.4), F)
        k.box(marble, (6.0, 0.42, 2.0), (q * 9.6, y1 + 2.3, -0.3), F)
    door = facing(5.0, 0, 1, 0)
    courses(k, mats, door, -8.6, 8.6, down, lambda q: y1 - 0.4 if abs(q) < 4.4 else y1 - 1.8, 0.6, 1.4, 1.0, 23, holes=((-2.1, 2.1, down, 8.2), (-5.1, -3.3, down, 6.4), (3.3, 5.1, down, 6.4), (-7.6, -6.3, down, 5.0), (6.3, 7.6, down, 5.0)))
    k.box(marble, (5.4, 0.9, 1.3), (0, 8.2, -0.5), door)
    k.box(new, (6.2, 0.6, 17.4), (9.0, y1 + 0.3, 0))
    k.box(marble, (7.4, 0.9, 1.0), (8.7, y1 - 0.5, -2.7))
    k.box(marble, (7.4, 0.9, 1.0), (8.7, y1 - 0.5, 2.7))
    # The west hall: six tall slim columns along the road, the northern ones carrying a beam again.
    for e in (-1, 1):
        for i, x in enumerate((-8.6, -4.6, -0.6)):
            stands = 1.0 if e < 0 else (0.9, 0.62, 1.0)[i]
            if stands == 1.0:
                ionic(k, marble if i != 1 else new, facing(x, e * 2.95, -1, 0), 0, 0, down, down + 10.2, 0.5, 18)
            else:
                shaft(k, marble, x, e * 2.95, down, down + 9.6, 0.5, 0.86, 18, stands)
    k.box(new, (9.6, 0.8, 0.95), (-4.4, down + 10.2, -2.95))
    # The west front: its columns stand, most of what they carried has gone.
    y2 = down + 8.8
    for i, q in enumerate(marks):
        doric(k, marble if i % 2 else worn, -12.4, q, down, y2, 0.8, 1.0 if i in (0, 1, 2, 5) else (0.94, 0.86)[i - 3])
    beam(facing(-12.4, 0, 1, 0), *sorted((-10.1, -2.0)), y2, False)
    k.box(marble, (1.5, 1.1, 1.6), (-12.4, y2, 9.2))
    # The painted rooms' wing to the north, three small columns towards the road; the shorter one to the south.
    for x0, x1, z0, z1, e, seed in ((-19.4, -7.2, -27.4, -11.0, -1, 31), (-17.6, -7.2, 11.0, 19.6, 1, 32)):
        cx, cz, w, l = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
        k.box(worn, (w, down - base, l), (cx, base, cz))
        for j in range(9):
            k.box(marble if j % 2 else worn, (w + 0.16 + 0.12 * (j % 3), 1.18, l + 0.16 + 0.12 * (j % 3)), (cx, down - 1.2 - 1.2 * j, cz))
        tall = down + 6.6
        out, back = facing(cx, z1 - 0.4 if e < 0 else z0 + 0.4, 0, -e), facing(cx, z0 if e < 0 else z1, 0, e)
        for i in range(3):
            doric(k, marble, cx + (i - 1) * 2.6, out(0, 0)[2], down, down + 5.9, 0.52, flutes=16)
        for q in (-1, 1):
            k.box(marble, (0.9, 5.9, 0.9), (cx + q * (w / 2 - 0.5), down, out(0, 0)[2]))
        k.box(marble, (w, 0.8, 1.0), (0, down + 5.9, 0), out)
        k.box(worn, (w, 0.8, 0.95), (0, down + 6.7, 0), out)
        k.box(marble, (w + 0.4, 0.3, 1.5), (0, down + 7.5, 0.1), out)
        courses(k, mats, back, -w / 2, w / 2, down, lambda q, t=tall: t + 0.7 * math.sin(q * 0.8), 0.6, 1.5, 0.8, seed)
        for F, sd in ((facing(x0, cz, -1, 0), 1), (facing(x1, cz, 1, 0), 2)):
            courses(k, mats, F, -l / 2, l / 2, down, lambda q, t=tall: t + 0.9 + 0.5 * math.sin(q * 0.6), 0.6, 1.5, 0.8, seed + sd * 7)
        if e < 0:
            mid = facing(cx, -16.0, 0, 1)
            courses(k, mats, mid, -w / 2 + 0.8, w / 2 - 0.8, down, tall, 0.6, 1.4, 0.7, 41, holes=((-0.4, 1.6, down, down + 4.2), (-3.4, -2.2, down + 1.6, down + 3.8), (3.4, 4.6, down + 1.6, down + 3.8)))
    # The tall plinth that held Agrippa's chariot, facing Nike's temple across the stairs.
    k.box(worn, (4.4, 5.2, 4.9), (-26.5, base + 1.5, -12.6))
    k.box(marble, (3.9, 0.5, 4.4), (-26.5, -4.3, -12.6))
    for i in range(12):
        k.box(grey if i % 3 else mat("ac_hymettus", 0xACA79B, 0.9), (3.3 - 0.02 * i, 0.72, 3.8 - 0.02 * i), (-26.5, -3.8 + 0.72 * i, -12.6))
    k.box(marble, (3.9, 0.45, 4.4), (-26.5, 4.84, -12.6))
    # The stairs up from the west.
    for i in range(32):
        x, y = -13.2 - i * 0.98, down - 0.5 - i * 0.3
        k.box((marble, worn, worn, dark)[i % 4], (1.02, 1.1, 21.0 if i < 12 else 18), (x - 0.5, y - 1.1, 0 if i < 12 else -1.2))
    # Nike's bastion and her little temple on it, four slim columns before and behind.
    bx, bz = -28.8, 16.0
    turn = 0.31
    ax, az = math.cos(turn), math.sin(turn)
    B = facing(bx, bz, ax, az)
    for j in range(8):
        o = 0.1 * (j % 2)
        k.box(marble if j % 3 else worn, (9.4 + o, 1.2, 13.0 + o), (0, down - 0.9 - 1.2 * (j + 1), 0.6), B)
    k.box(marble, (9.9, 0.35, 13.4), (0, down - 0.95, 0.6), B)
    for i in range(3):
        k.box((marble, worn)[i % 2], (5.6 + 0.5 * (2 - i), 0.26, 8.3 + 0.5 * (2 - i)), (0, down - 0.6 + 0.26 * i, 0), B)
    f = down + 0.18
    courses(k, (new, marble, marble, worn), Turned(bx, bz, ax, az, 2.05), -2.1, 2.1, f, f + 4.05, 0.45, 1.1, 0.4, 51)
    courses(k, (new, marble, marble, worn), Turned(bx, bz, -ax, -az, 2.05), -2.1, 2.1, f, f + 4.05, 0.45, 1.1, 0.4, 52)
    for e in (-1, 1):
        courses(k, (new, marble, marble, worn), Turned(bx, bz, -az * e, ax * e, 2.35), -2.05, 2.05, f, f + 4.05, 0.45, 1.1, 0.4, 53 + e)
        F = Turned(bx, bz, ax * e, az * e, 3.75)
        for i in range(4):
            ionic(k, marble, F, (i - 1.5) * 1.55, 0, f, f + 4.05, 0.26, 14)
        lintel(k, mats, F, -2.75, 2.75, f + 4.05, -0.3, 0.3, new, 1.15, False, 0, 6)
        G = Turned(bx, bz, -az * e, ax * e, 2.45)
        lintel(k, mats, G, -3.75, 3.75, f + 4.05, -0.3, 0.3, new, 1.15, False, 0, 7)
        for i in range(7):
            sculpt.someone(k, new, F((i - 3) * 0.72, f + 4.05 + 0.56, 0.24), 0.42, None, "robe", 60)
    k.box(marble, (5.2, 0.3, 7.6), (0, f + 5.2, 0), B)
    rnd = random.Random(8)
    for i in range(40):
        x, z = rnd.uniform(15, 27), rnd.uniform(-22, 22)
        if abs(z) < 6:
            continue
        k.box((worn, marble, dark)[i % 3], (rnd.uniform(0.8, 2.0), rnd.uniform(1.6, 2.6), rnd.uniform(0.7, 1.4)), (x, 0.9 + 0.16 * (x - 12), z), None, rnd.uniform(0.85, 1))
    return k.node("propylaea", 6.0, 0.55, 14)


class Turned:
    """A wall's frame, so far out from a middle, whichever way it looks."""

    def __init__(self, x, z, ax, az, out):
        self.f = facing(x + ax * out, z + az * out, ax, az)

    def __call__(self, s, y, d=0.0):
        return self.f(s, y, d)


# ------------------------------------------------------------------------ Herodes Atticus' theatre
def odeon():
    # x the way its great wall looks, south to the city; 0 its round floor.
    k = Kit()
    tan, worn, pale, dark = mat("od_tan", 0xCDB187, 0.95), mat("od_worn", 0xC2A377, 0.96), mat("od_pale", 0xD9C49C, 0.94), mat("od_dark", 0xAC8D64, 0.97)
    seat, seat2, floor, black = mat("od_seat", 0xDDD7CA, 0.88), mat("od_seat2", 0xC9C1B1, 0.9), mat("od_floor", 0x8E8A84, 0.9), mat("od_black", 0x37302A, 0.8)
    mats = (tan, worn, pale, dark)
    # The seats: thirty-two marble rows, more than half round, a walk halfway up, stairs between the wedges.
    a0, a1, n = math.pi * 0.47, math.pi * 1.53, 44
    wall_x = 13.5

    def ring(r, y):
        pts = []
        for j in range(n + 1):
            a = mix(a0, a1, j / n)
            x, z = math.cos(a) * r, math.sin(a) * r
            pts.append((min(x, wall_x - 0.5), y, z))
        return pts

    r, y, rows = 9.6, 1.1, []
    k.grid(seat, [ring(9.6, 0), ring(9.6, 1.1)], angle=20)
    k.poly(floor, *[(math.cos(TAU * j / 40) * 9.6, 0.12, math.sin(TAU * j / 40) * 9.6) for j in range(40)])
    k.poly(floor, (0, 0.1, -9.6), (wall_x, 0.1, -13), (wall_x, 0.1, 13), (0, 0.1, 9.6))
    for i in range(32):
        wide, rise = (1.9, 0.0) if i == 19 else (0.8, 0.46 if i < 19 else 0.5)
        k.grid(seat if i % 2 else seat2, [ring(r, y), ring(r + wide, y)], angle=5)
        k.grid(seat2 if i % 2 else seat, [ring(r + wide, y), ring(r + wide, y + rise)], angle=5)
        r, y = r + wide, y + rise
    for j in range(1, 11):
        a = mix(a0, a1, j / 11)
        c, s = math.cos(a), math.sin(a)
        k.poly(floor, *[(c * q - s * e, h, s * q + c * e) for q, h, e in ((9.8, 1.25, -0.4), (r, y + 0.12, -0.4), (r, y + 0.12, 0.4), (9.8, 1.25, 0.4))])
    # The wall round the back of them, ragged along its top.
    rnd = random.Random(3)
    tops = [y + 1.0 + rnd.choice((0, 0.6, 1.2, 1.8)) for _ in range(n + 1)]
    out = r + 2.2
    inner, outer, low = ring(r, 0), ring(out, 0), -9.0
    for j in range(n):
        p, q, u, v = inner[j], inner[j + 1], outer[j], outer[j + 1]
        t = tops[j]
        m = mats[rnd.randrange(3)]
        k.poly(m, (p[0], y, p[2]), (q[0], y, q[2]), (q[0], t, q[2]), (p[0], t, p[2]))
        k.poly(m, (p[0], t, p[2]), (q[0], t, q[2]), (v[0], t, v[2]), (u[0], t, u[2]))
        for i in range(18):
            a, b, cut = mix(low, t, i / 18), mix(low, t, (i + 1) / 18), rnd.uniform(0.3, 0.7)
            h = (mix(u[0], v[0], cut), mix(u[2], v[2], cut))
            for f, g in (((u[0], u[2]), h), (h, (v[0], v[2]))):
                k.poly(mats[rnd.choice((0, 0, 0, 0, 1, 1, 2, 3))], (f[0], a, f[1]), (g[0], a, g[1]), (g[0], b, g[1]), (f[0], b, f[1]))
        if j:
            t2 = tops[j - 1]
            k.poly(m, (p[0], t2, p[2]), (p[0], t, p[2]), (u[0], t, u[2]), (u[0], t2, u[2]))
    for e, a in ((0, inner[0]), (1, inner[-1])):
        b = (outer[0], outer[-1])[e]
        k.poly(tan, (a[0], low, a[2]), (b[0], low, b[2]), (b[0], tops[-e], b[2]), (a[0], tops[-e], a[2]))
    # The great wall: arches in three storeys, whole at its two ends, broken lower in the middle.
    wide, deep = 38.5, 2.6
    front, rear = facing(wall_x + deep, 0, 1, 0), facing(wall_x, 0, -1, 0)
    bay = 4.05
    nb = 19

    def storeys(b):
        q = abs(b - (nb - 1) / 2)
        return 3 if q >= 6.2 or b == 11 else 2

    for i in range(nb):
        s = (i - (nb - 1) / 2) * bay
        for f in range(storeys(i)):
            y0, y1 = (-7.0, 7.6, 15.6, 24.4 if i != 11 else 20.6)[f:f + 2]
            foot, half, spring = ((-7.0, 0.95, 3.2), (9.0, 1.05, 12.0), (16.8, 1.15, 20.6 if i != 11 else 18.4))[f]
            m = tan
            solid = f == 0 and i % 2
            jag = 0.0 if f + 1 < storeys(i) else rnd.choice((-0.5, 0, 0.5, 0.9))
            for F, e in ((front, 1), (rear, -1)):
                k.arch(m, F, e * s - bay / 2, e * s + bay / 2, y0, y1 + jag, e * s, half, spring, foot, deep / 2 + 0.01, 7, (0.38, 0.1) if f else None, black if solid else None)
            if f + 1 == storeys(i):
                k.box(m, (bay, 0.12, deep), (s, y1 + jag - 0.06, -deep / 2), front)
                for e in (-1, 1):
                    k.poly(mats[1], front(s + e * bay / 2, y0, 0), front(s + e * bay / 2, y0, -deep), front(s + e * bay / 2, y1 + jag, -deep), front(s + e * bay / 2, y1 + jag, 0))
        if storeys(i) == 2 or i % 3 == 0:
            for q in range(2):
                k.box(mats[(i + q) % 4], (rnd.uniform(0.8, 1.9), rnd.uniform(0.5, 1.5), deep * 0.8), (s + rnd.uniform(-1.4, 1.4), (15.6 if storeys(i) == 2 else 24.4 if i != 11 else 20.6) + 0.2, -deep / 2), front)
    k.box(pale, (wide * 2, 0.5, deep + 0.7), (0, 7.5, -deep / 2), front)
    for a, b in ((-wide, -24.5), (24.5, wide)):
        k.box(pale, (b - a, 0.45, deep + 0.6), ((a + b) / 2, 15.4, -deep / 2), front)
    # Blocks showing in its face: a scatter of paler and darker ones.
    for i in range(900):
        s, h = rnd.uniform(-wide + 1, wide - 1), rnd.uniform(-6.5, 23)
        i_ = round(s / bay + (nb - 1) / 2)
        if h > (15.0 if storeys(max(0, min(nb - 1, i_))) == 2 else 23.4 if i_ != 11 else 19.6):
            continue
        off = abs(s - (i_ - (nb - 1) / 2) * bay)
        if off < 1.55 and not (7.7 < h < 8.7 or 15.8 < h < 16.5 or 5.2 < h < 6.9):
            continue
        for F in (front, rear):
            w, t = rnd.uniform(0.5, 1.0) / 2, rnd.uniform(0.35, 0.6)
            k.poly(mats[rnd.randrange(4)], F(s - w, h, 0.03), F(s + w, h, 0.03), F(s + w, h + t, 0.03), F(s - w, h + t, 0.03))
    # The lower front before it, with the row of arches one walks up to, and the two wings that fold back to the seats.
    porch = facing(wall_x + deep + 6.5, 0, 1, 0)
    for i in range(15):
        s = (i - 7) * 4.6
        h = 3.2 + rnd.choice((0, 0.4, 0.9)) + (2.0 if abs(i - 7) > 5 else 0)
        k.arch(tan, porch, s - 2.3, s + 2.3, -7.0, h, s, 1.45, -0.3, -7.0, 1.2, 8, (0.45, 0.14), None, rear=True)
        k.box(pale, (4.6, 0.3, 1.5), (s, h - 0.05, -0.6), porch)
    for e in (-1, 1):
        F = facing(wall_x + deep / 2 + 3.2, e * wide, 0, e)
        courses(k, mats, F, -4.4, 4.4, -7.0, lambda q: 6.0 + 2.0 * math.sin(q), 0.8, 1.6, 1.4, 60 + e)
        F = facing(wall_x - 5.5, e * (wide - 0.4), 0, e)
        courses(k, mats, F, -6.5, 6.5, -7.0, lambda q, e=e: 23.8 - 2.3 * abs(q * (1 if F(1, 0)[0] > 0 else -1) - 6.5) * 0.7, 0.8, 1.6, 1.6, 62 + e)
    k.box(floor, (wide * 2, 0.4, 7.0), (0, -7.4, -3.0), porch)
    # The stage before the wall, its low front with niches.
    k.box(worn, (24, 1.3, 5.4), (0, 0, 2.8), rear)
    for i in range(9):
        k.box(black, (1.1, 0.9, 0.1), ((i - 4) * 2.5, 0.2, 5.48), rear)
    return k.node("odeon", 7.0, 0.5, 12)


# ------------------------------------------------------------------------ Dionysus' theatre
def dionysus():
    # x the way its seats look, south; 0 its paved floor. The first rows are still good, those above lie in bits. The hill falls away before it: a terrace wall holds its floor up.
    k = Kit()
    seat, worn, pale, floor = mat("di_seat", 0xD5CBB4, 0.92), mat("di_worn", 0xBFB197, 0.95), mat("di_pale", 0xE2DAC8, 0.9), mat("di_floor", 0xA9A192, 0.92)
    earth = mat("di_earth", 0x9A8A68, 1.0)
    rnd = random.Random(12)
    a0, n, RISE = math.pi * 0.5, 39, 0.46
    k.poly(floor, *[(math.cos(math.pi / 2 + math.pi * j / 24) * 9.8, 0.16, math.sin(math.pi / 2 + math.pi * j / 24) * 9.8) for j in range(25)], (4.0, 0.16, -9.8), (4.0, 0.16, 9.8))
    at = lambda a, r, y: (math.cos(a) * r, y, math.sin(a) * r)  # noqa: E731
    high = lambda t: 11 + 23 * math.sin(math.pi * clamp(t * 1.16 - 0.08)) ** 0.8  # noqa: E731  (how many rows are left, t along the curve: few at its two ends)
    # The bank they lie on, and the walls that hold its ends.
    rows = []
    for i in range(12):
        rows.append([at(a0 + math.pi * j / 26, 11.0 + high(j / 26) * 0.82 * i / 11, 0.25 + high(j / 26) * RISE * i / 11) for j in range(27)])
    rows.append([at(a0 + math.pi * j / 26, 11.4 + high(j / 26) * 0.82, -5) for j in range(27)])
    k.grid(earth, rows, angle=40)
    for e, t in ((1, 0), (-1, 1)):
        reach = 11.2 + high(t) * 0.82
        for q in range(16):
            y, r = -5.6 + q * 0.94, 10.8 - (q % 2) * 0.6
            while r < reach:
                w = rnd.uniform(1.3, 2.2)
                r0, r1, r = max(10.8, r), min(reach, r + w), r + w
                if r1 - r0 > 0.2 and y < 0.5 + (r0 - 10.8) / 0.82 * RISE:
                    k.box((worn, seat, pale)[rnd.choice((0, 0, 1, 1, 2))], (1.5, 0.92, r1 - r0 - 0.03), (0.7, y, e * (r0 + r1) / 2))
    for i in range(34):
        r, y = 11.2 + i * 0.82, 0.7 + i * RISE
        for j in range(n):
            if i > high((j + 0.5) / n):
                continue
            if j % 3 == 2 and i < 24:
                k.poly(floor, at(a0 + math.pi * (j + 0.62) / n, r, y), at(a0 + math.pi * (j + 1) / n, r, y), at(a0 + math.pi * (j + 1) / n, r + 0.82, y + RISE), at(a0 + math.pi * (j + 0.62) / n, r + 0.82, y + RISE))
            away = abs(j - n / 2) / n * 2
            if rnd.random() < max(0, (i - 12) / 24 + away * 0.35 - 0.1):
                continue
            b, c = a0 + math.pi * j / n, a0 + math.pi * (j + (0.62 if j % 3 == 2 else 1)) / n
            m, lift = (seat, worn, pale)[rnd.choice((0, 0, 0, 1, 1, 2))], rnd.uniform(-0.05, 0.05)
            top = [at(b, r, y + lift), at(c, r, y + lift), at(c, r + 0.86, y + lift), at(b, r + 0.86, y + lift)]
            low = [(p[0], p[1] - 0.8, p[2]) for p in top]
            k.add(m, top + low, [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
            if i == 0:  # ( the priests' marble chairs )
                for e in (0.3, 0.72):
                    F = facing(*at(mix(b, c, e), 11.3, 0)[::2], -math.cos(mix(b, c, e)), -math.sin(mix(b, c, e)))
                    k.box(pale, (0.62, 0.9, 0.12), (0, 0.7, -0.4), F)
                    k.box(pale, (0.62, 0.42, 0.5), (0, 0.7, -0.1), F)
    for i in range(20):
        k.box((seat, worn)[i % 2], (rnd.uniform(1.0, 2.2), 0.95, 0.5), (mix(-9.6, 9.6, (i + 0.5) / 20), 0, 0), facing(5.2, 0, 1, 0))
    # The stage's ground, its terrace wall, and what stood on it.
    k.poly(earth, (0, 0.06, -21), (15.4, 0.06, -21), (15.4, 0.06, 21), (0, 0.06, 21))
    for z in (-21, 21):
        k.poly(worn, (0, -6, z), (15.4, -6, z), (15.4, 0.06, z), (0, 0.06, z))
    F = facing(15.4, 0, 1, 0)
    s = -21.0
    for q in range(7):
        s, i = -21.0 - (q % 2) * 0.7, 0
        while s < 21:
            w = rnd.uniform(1.4, 2.4)
            if q < 6 or rnd.random() < 0.6:
                a, b = max(-21, s), min(21, s + w)
                if b - a > 0.2:
                    k.box((worn, seat, pale)[rnd.choice((0, 0, 1, 1, 2))], (b - a - 0.04, 0.92, 0.9), ((a + b) / 2, -6.1 + q * 0.94, -0.45 + rnd.uniform(-0.05, 0.05)), F)
            s += w
    for i in range(26):
        k.box((seat, worn, pale)[i % 3], (rnd.uniform(0.7, 2.0), rnd.uniform(0.6, 1.5), rnd.uniform(0.7, 1.3)), (rnd.uniform(7.4, 13.8), 0.0, rnd.uniform(-20, 20)))
    return k.node("dionysus", 4.0, 0.55, 12)


BUILD = {"dionysus": dionysus, "erechtheion": erechtheion, "propylaea": propylaea, "odeon": odeon}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
