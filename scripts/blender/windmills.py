"""The old windmills that stand wherever the map has one: a kind for each part of the world. python windmills.py OUT.glb [preview]
Metres, on the ground, looking along +z; the sails are nodes of their own round their hub, for the game turns them (windmills.js).
A wall in the "figure" material is white: the game tars it, whitewashes it or leaves it brick."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit, TAU, around, mix, table  # noqa: E402

M = {}


def paints():
    for name, colour, rough in (
        ("figure", 0xFFFFFF, 0.9), ("thatch", 0x645C50, 0.98), ("thatch2", 0x7D7363, 0.98), ("straw", 0x8E7A58, 0.98), ("brick", 0x86644C, 0.95), ("cream", 0xE8DFC4, 0.8),
        ("white", 0xF3F0E8, 0.85), ("umber", 0x7A6853, 0.95), ("stock", 0x24362F, 0.8), ("gold", 0xD8B877, 0.8), ("rust", 0xB2402F, 0.7), ("reed", 0x75654F, 0.98), ("wood", 0x5C4634, 0.9), ("dark", 0x2B2622, 0.85), ("green", 0x2F5B45, 0.7), ("glass", 0x3A444A, 0.4), ("red", 0xA5342A, 0.7), ("slate", 0x54524E, 0.9),
        ("cloth", 0xEDE7D8, 0.9), ("blue", 0x2E5C94, 0.7), ("grey", 0x8A8782, 0.9), ("lead", 0xD9DAD6, 0.6)):
        M[name] = mat("figure" if name == "figure" else "mill_" + name, colour, rough)


def eight(k, m, profile, turn=math.pi / 8, n=8):
    k.turned(m, profile, n, turn=turn, angle=12 if n < 12 else 40)


def window(k, m, F, y, w=0.62, h=0.95, frame=True, deep=0.0):
    """A small window in a leaning wall: F's own out is level, so it's let in at its foot and stands proud at its head."""
    if frame:
        k.box(M["white"], (w + 0.2, h + 0.2, 0.16), (0, y - 0.1, deep), F)
    k.box(m, (w, h, 0.2), (0, y, deep), F)
    k.box(M["white"], (0.05, h, 0.24), (0, y, deep), F)
    k.box(M["white"], (w, 0.05, 0.24), (0, y + h * 0.5, deep), F)


def door(k, m, F, y, w=1.1, h=2.1, deep=0.0):
    k.box(M["white"], (w + 0.24, h + 0.12, 0.22), (0, y, deep), F)
    k.box(m, (w, h, 0.28), (0, y, deep), F)


def boat(k, m, y, long, wide, high, board, at=0.0, n=9):
    """The Dutch cap: an upturned boat, high at its front and down to a point behind."""
    shape = [(-1.02, 0.12, 0.05), (-0.94, 0.5, 0.2), (-0.7, 0.8, 0.44), (-0.35, 0.97, 0.7), (0.05, 1.0, 0.9), (0.45, 0.93, 1.0), (0.82, 0.72, 1.04)]
    rows = []
    for z, w, h in shape:
        row = []
        for i in range(n):
            a = math.pi * i / (n - 1)
            c, s = math.cos(a), math.sin(a)
            row.append((c * w * wide, y + h * high * s ** 0.95, at + z * long))
        rows.append(row)
    k.grid(m, rows, angle=35)
    k.poly(m, *rows[0])
    k.poly(board, *[(x * 0.98, yy, z + 0.02) for x, yy, z in rows[-1]])
    # What's painted on its front: a cream band, red under it, and a white board with a scalloped foot.
    w, z = rows[-1][0][0], at + 0.82 * long + 0.05
    k.box(M["gold"], (w * 1.62, 0.42, 0.12), (0, y + 0.62, z))
    k.box(M["red"], (w * 1.74, 0.3, 0.12), (0, y + 0.3, z))
    for i in range(5):
        k.box(M["white"], (0.36, 0.5 - 0.09 * abs(i - 2), 0.14), ((i - 2) * 0.36, y - 0.12 + 0.09 * abs(i - 2), z + 0.05))
    # Its underside, closed, and the edge of the thatch rolled over the front.
    k.grid(m, [[r[0] for r in rows], [r[-1] for r in rows]])
    k.pipe(m, rows[-1], 0.17, 6)
    return rows


def tail(k, y, half, back, foot, m, cross=6.0, short=3.3, front=0.8, behind=-2.5):
    """The beams the cap's turned by: two across it, their braces down to the tail pole's foot, and the wheel there."""
    low = (0, foot, -back)
    k.pipe(m, [(0, y + 1.0, -half * 0.55), low], 0.2, 6, r1=0.15)
    k.pipe(m, [(-cross, y + 0.55, front), (cross, y + 0.55, front)], 0.17, 6)
    k.pipe(m, [(-short, y + 0.45, behind), (short, y + 0.45, behind)], 0.15, 6)
    for e in (-1, 1):
        k.pipe(m, [(e * (cross - 0.25), y + 0.75, front), (e * 0.16, foot + 0.9, -back + 0.75)], 0.12, 5)
        k.pipe(m, [(e * (short - 0.2), y + 0.65, behind), (e * 0.16, foot + 2.2, -back + 1.6)], 0.10, 5)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(M["dark"], [(0.35, foot + 0.35, -back), (0.35, foot + 0.35 + 0.85 * math.sin(a), -back + 0.85 * math.cos(a))], 0.04, 4)


def shaft(k, y, z0, z1, m=None):
    k.pipe(m or M["dark"], [(0, y, z0), (0, y, z1)], 0.3, 8)


def gallery(k, y, r, reach, m, rail, posts=16, prop=2.6):
    """A stage round the tower: its deck, what props it and its railing."""
    n = 16
    ring = lambda q, h: [(math.cos(TAU * i / n) * q, h, math.sin(TAU * i / n) * q) for i in range(n)]  # noqa: E731
    k.grid(m, [ring(r * 0.9, y), ring(r + reach, y), ring(r + reach, y - 0.2), ring(r * 0.9, y - 0.2)], True, 20)
    for i in range(posts):
        c, s = math.cos(TAU * i / posts), math.sin(TAU * i / posts)
        k.pipe(m, [(c * (r * 0.97), y - prop, s * (r * 0.97)), (c * (r + reach * 0.86), y - 0.15, s * (r + reach * 0.86))], 0.09, 4)
        k.box(rail, (0.09, 1.1, 0.09), (c * (r + reach - 0.1), y, s * (r + reach - 0.1)))
    for h, t in ((1.1, 0.055), (0.6, 0.04)):
        pts = [(c * (r + reach - 0.1), y + h, s * (r + reach - 0.1)) for c, s in ((math.cos(TAU * i / n), math.sin(TAU * i / n)) for i in range(n + 1))]
        k.pipe(rail, pts, t, 4, caps=False)


def polder(k):
    """Kinderdijk's: brick at its foot, a thatched eight-sided body leaning in, a thatched cap (1740)."""
    eight(k, M["brick"], [(5.15, -1.6), (5.15, 0), (4.95, 2.6)])
    eight(k, M["thatch"], [(4.9, 2.35), (5.6, 2.3), (5.62, 2.55), (4.55, 7.2), (3.85, 11.0), (3.55, 12.7), (3.2, 12.75)])
    eight(k, M["gold"], [(3.3, 12.6), (3.95, 12.72), (3.98, 13.1), (3.3, 13.12)], n=16)
    boat(k, M["thatch2"], 13.0, 4.2, 4.1, 3.5, M["stock"])
    for a, y in ((0.0, 0), (math.pi, 0)):
        door(k, M["green"], around(a, 4.72), 0.05)
    for a in (math.pi / 4, 3 * math.pi / 4, -math.pi / 4, -3 * math.pi / 4):
        window(k, M["glass"], around(a, 4.7), 0.95, 0.8, 0.95)
    for a in (0.0, math.pi / 2, math.pi, -math.pi / 2):
        for y in (4.4, 7.9):
            r = table([(2.55, 5.62), (7.2, 4.55), (11.0, 3.85)], y + 0.5)[0] * math.cos(math.pi / 8)
            window(k, M["glass"], around(a, r), y, 0.6, 0.9)
    tail(k, 13.0, 4.2, 9.6, 1.0, M["dark"], cross=6.4, short=3.6)
    shaft(k, 14.9, 2.5, 4.3)


def brick(k):
    """Kinderdijk's other row: round, all of brown brick (1738)."""
    k.turned(M["umber"], [(5.25, -1.6), (5.2, 0), (4.55, 6.0), (3.9, 12.0), (4.02, 12.1), (4.02, 12.45), (3.8, 12.5)], 24, angle=30)
    k.turned(M["gold"], [(3.7, 12.45), (4.1, 12.5), (4.12, 12.95), (3.4, 12.97)], 24, angle=30)
    boat(k, M["thatch2"], 12.9, 4.3, 4.2, 3.6, M["stock"])
    for a in (0.45, math.pi + 0.45):
        door(k, M["green"], around(a, 5.05), 0.05)
    for i in range(4):
        window(k, M["glass"], around(TAU * i / 4 + 0.75, 4.6), 5.0, 0.72, 1.25)
        window(k, M["glass"], around(TAU * i / 4 + 0.1, 4.16), 9.0, 0.6, 0.9)
    tail(k, 12.9, 4.3, 9.6, 1.0, M["dark"], cross=6.4, short=3.8)
    shaft(k, 14.9, 2.5, 4.3)


def zaan(k):
    """The Zaan's: green boards to its stage, that stands clear of its workshop's roof, and thatch over it (the shed's the map's)."""
    eight(k, M["green"], [(5.5, -1.0), (5.2, 6.3)])
    for a in range(8):
        F = around(TAU * a / 8, 4.95)
        window(k, M["glass"], F, 3.6, 0.8, 1.1)
    gallery(k, 6.4, 4.8, 1.9, M["wood"], M["white"])
    eight(k, M["thatch"], [(4.3, 6.3), (4.75, 6.35), (4.7, 6.7), (3.8, 11.0), (3.05, 14.6), (2.7, 14.65)])
    door(k, M["green"], around(0, 4.25), 6.5)
    door(k, M["green"], around(math.pi, 4.25), 6.5)
    for a in (0.0, math.pi / 2, math.pi, -math.pi / 2):
        window(k, M["glass"], around(a, 3.55), 10.6, 0.55, 0.8)
    eight(k, M["cream"], [(2.7, 14.5), (3.35, 14.62), (3.36, 14.95), (2.7, 14.97)], n=16)
    boat(k, M["thatch2"], 14.85, 3.6, 3.45, 3.0, M["green"])
    tail(k, 14.85, 3.6, 6.3, 7.3, M["white"], cross=5.0, short=2.9, front=0.6, behind=-2.1)
    shaft(k, 16.7, 2.0, 3.7)


def stage(k):
    """A town's tall corn mill: a round tower tapering up, white hoods to its windows, a stage a third of the way."""
    k.turned(M["figure"], [(5.45, -1.6), (5.4, 0), (4.75, 7.5), (4.05, 15), (3.6, 20.2), (3.75, 20.35), (3.75, 20.7), (3.2, 20.7)], 24, angle=30)
    gallery(k, 7.4, 4.75, 2.3, M["wood"], M["white"], 20, 3.0)
    for a in (0.0, math.pi):
        door(k, M["green"], around(a, 5.3), 0.05, 1.9, 2.6)
        door(k, M["green"], around(a, 4.7), 7.5)
    for a in (0.0, math.pi / 2, math.pi, -math.pi / 2):
        for y in (3.9, 11.2, 15.4):
            window(k, M["glass"], around(a + (0.0 if y > 10 else math.pi / 4), table([(0, 5.4), (7.5, 4.75), (15, 4.05), (20.2, 3.6)], y + 0.5)[0] - 0.02), y, 0.75, 1.15)
    boat(k, M["slate"], 20.6, 4.2, 4.0, 3.5, M["stock"])
    tail(k, 20.6, 4.2, 6.6, 8.3, M["white"], cross=6.0, short=3.4)
    shaft(k, 22.4, 2.5, 4.3)


def tower(k):
    """England's: a round tower, a white boarded cap curved to a point, a gallery round it and a fantail behind to turn it."""
    k.turned(M["figure"], [(4.45, -1.6), (4.4, 0), (3.75, 6.5), (3.1, 13.0), (3.25, 13.1), (3.25, 13.4), (2.8, 13.4)], 24, angle=30)
    for a in (0.0, math.pi):
        door(k, M["white"], around(a, 4.3), 0.05)
    for a in (0.0, math.pi / 2, math.pi, -math.pi / 2):
        for y in (3.4, 6.6, 9.8):
            window(k, M["glass"], around(a + (math.pi / 4 if y == 6.6 else 0.0), table([(0, 4.4), (6.5, 3.75), (13, 3.1)], y + 0.4)[0] - 0.02), y, 0.65, 0.95)
    gallery(k, 13.5, 3.0, 0.8, M["white"], M["white"], 14, 0.6)
    k.turned(M["lead"], [(3.05, 13.5), (3.2, 14.1), (3.1, 15.1), (2.65, 16.4), (1.75, 17.6), (0.7, 18.3), (0.16, 18.9), (0.02, 19.0)], 20, angle=45)
    k.ball(M["lead"], 0.24, (0, 19.15, 0), segs=8, rings=6)
    k.box(M["lead"], (1.5, 1.9, 1.6), (0, 15.0, 2.55))
    shaft(k, 16.0, 2.4, 3.9)
    # The fan on its stage: six blades edge on to the sails, that wind the cap round when the wind's across it.
    for e in (-1, 1):
        k.pipe(M["white"], [(e * 0.9, 13.9, -2.4), (e * 0.55, 13.9, -5.4)], 0.13, 4)
        k.pipe(M["white"], [(e * 0.55, 13.9, -5.4), (e * 0.4, 17.4, -4.9)], 0.10, 4)
        k.pipe(M["white"], [(e * 0.8, 15.6, -2.6), (e * 0.4, 17.4, -4.9)], 0.08, 4)
    k.box(M["white"], (1.6, 0.12, 1.4), (0, 13.9, -5.0))
    k.pipe(M["dark"], [(-0.6, 17.4, -4.9), (0.6, 17.4, -4.9)], 0.1, 6)
    for i in range(6):
        a = TAU * i / 6 + 0.2
        c, s = math.cos(a), math.sin(a)
        p = lambda r, w, x: (x, 17.4 + s * r + c * w, -4.9 + c * r - s * w)  # noqa: E731
        k.add(M["white"], [p(0.1, -0.05, -0.05), p(1.75, -0.32, -0.16), p(1.75, 0.32, 0.12), p(0.1, 0.05, 0.05), p(0.1, -0.05, -0.01), p(1.75, -0.32, -0.12), p(1.75, 0.32, 0.16), p(0.1, 0.05, 0.09)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def post(k):
    """The oldest: a boarded house on one great post, turned whole by its tail, its steps behind."""
    for a in range(4):
        c, s = math.cos(math.pi / 4 + a * math.pi / 2), math.sin(math.pi / 4 + a * math.pi / 2)
        k.box(M["brick"], (0.95, 1.5, 0.95), (c * 3.4, -0.7, s * 3.4))
        k.pipe(M["wood"], [(c * 3.2, 0.95, s * 3.2), (c * 0.35, 3.5, s * 0.35)], 0.2, 4)
    k.pipe(M["wood"], [(-2.9, 0.95, -2.9), (2.9, 0.95, 2.9)], 0.22, 4)
    k.pipe(M["wood"], [(-2.9, 1.15, 2.9), (2.9, 1.15, -2.9)], 0.22, 4)
    k.pipe(M["wood"], [(0, 0.8, 0), (0, 4.2, 0)], 0.42, 8)
    w, d, y0, y1, top = 1.95, 2.75, 3.4, 10.2, 12.6
    m = M["figure"]
    for e in (-1, 1):
        k.add(m, [(e * w, y0, -d), (e * w, y0, d), (e * w, y1, d), (e * w, y1, -d)], [(0, 1, 2, 3)])
        F = (lambda s, y, q, e=e: (s, y, e * (d + q)))
        # (Its gable ends: the roof's a curve.)
        arc = [(mix(-1, 1, i / 8) * w, y1 + (top - y1) * (1 - abs(mix(-1, 1, i / 8)) ** 1.7)) for i in range(9)]
        k.add(m, [(-w, y0, e * d), (w, y0, e * d)] + [(x, y, e * d) for x, y in reversed(arc)], [tuple(range(11))])
        # The boards' joints.
        for i in range(1, 9):
            x = mix(-w, w, i / 9)
            k.box(M["dark"], (0.035, (y1 - y0) * 0.995, 0.03), (x, y0 + 0.02, d + 0.005), lambda s, y, q, e=e: (s, y, e * q))
        for i in range(1, 12):
            z = mix(-d, d, i / 12)
            k.box(M["dark"], (0.03, (y1 - y0) * 0.99, 0.035), (e * w, y0 + 0.02, z))
        del F
    k.box(M["wood"], (2 * w, 0.2, 2 * d), (0, y0 - 0.1, 0))
    over = [(mix(-1, 1, i / 10) * (w + 0.38), y1 - 0.12 + (top - y1 + 0.2) * (1 - abs(mix(-1, 1, i / 10)) ** 1.7)) for i in range(11)]
    k.grid(M["slate"], [[(x, y, z) for x, y in over] for z in (-d - 0.35, d + 0.35)], angle=40)
    k.grid(M["slate"], [[(x * 0.95, y - 0.14, z) for x, y in over] for z in (-d - 0.35, d + 0.35)], angle=40)
    for z in (-d - 0.35, d + 0.35):
        k.grid(M["white"], [[(x, y, z) for x, y in over], [(x * 0.95, y - 0.14, z) for x, y in over]], angle=40)
    for e in (-1, 1):
        for y, z in ((5.2, 0.7), (8.0, -0.8)):
            F = (lambda s, yy, q, e=e, z=z: (e * (w + 0.03 + q), yy, z + s))
            window(k, M["glass"], F, y, 0.6, 0.7)
    back = lambda s, y, q: (s, y, -d - q)  # noqa: E731
    door(k, M["wood"], back, y0 + 0.1, 0.95, 1.9)
    window(k, M["glass"], back, 7.6, 0.6, 0.7)
    # The steps, and the tail pole over them.
    for e in (-1, 1):
        k.pipe(M["wood"], [(e * 0.65, y0, -d), (e * 0.8, 0.1, -d - 4.6)], 0.1, 4)
        k.pipe(M["wood"], [(e * 0.65, y0 + 1.0, -d), (e * 0.8, 1.1, -d - 4.6)], 0.05, 4)
    for i in range(12):
        t = (i + 0.5) / 12
        k.box(M["wood"], (1.4, 0.06, 0.26), (0, mix(y0, 0.1, t), mix(-d, -d - 4.6, t)))
    k.pipe(M["wood"], [(0, y0 + 0.1, -d + 0.4), (0, 1.5, -d - 6.6)], 0.17, 6, r1=0.12)
    shaft(k, 11.0, 2.0, 3.65)


def greek(k):
    """The Aegean's: whitewashed, a cone of straw."""
    k.turned(M["white"], [(3.35, -2.5), (3.2, 0), (3.02, 3.6), (2.9, 7.3), (2.6, 7.35)], 24, angle=40)
    # The straw: three courses of it, ragged at their feet, and a cap of plaster.
    rnd = random.Random(5)
    n = 40
    for r0, y0, r1, y1 in ((3.35, 6.75, 2.1, 8.5), (2.6, 7.75, 1.3, 9.6), (1.75, 8.85, 0.55, 10.4)):
        ends = [(r0 + rnd.uniform(-0.12, 0.1), y0 + rnd.uniform(-0.22, 0.24)) for _ in range(n)]
        ring = lambda f: [(math.cos(TAU * i / n) * f(i)[0], f(i)[1], math.sin(TAU * i / n) * f(i)[0]) for i in range(n)]  # noqa: E731
        k.grid(M["reed"], [ring(lambda i: (r0 - 0.55, y0 + 0.75)), ring(lambda i: ends[i]), ring(lambda i: (mix(r0, r1, 0.3) + 0.14 + rnd.uniform(-0.04, 0.04), mix(y0, y1, 0.3))), ring(lambda i: (r1, y1))], True, 25)
    k.turned(M["white"], [(0.85, 10.0), (0.6, 10.42), (0.25, 10.62), (0.02, 10.66)], 14, angle=50)
    for a, y in ((-math.pi / 2 + 0.2, 0.0), (0.6, 5.2), (2.4, 5.0), (3.9, 5.4)):
        F = around(a, 3.2 - y * 0.045)
        if y:
            k.box(M["blue"], (0.6, 0.8, 0.16), (0, y, -0.02), F)
            k.box(M["white"], (0.85, 0.12, 0.3), (0, y - 0.13, -0.02), F)
        else:
            k.box(M["blue"], (1.1, 2.0, 0.2), (0, 0.15, -0.06), F)
            for i in range(2):
                k.box(M["white"], (1.7 + i * 0.5, 0.35, 0.8 + i * 0.5), (0, 0.0 - i * 0.3, 0.3), F)
    k.box(M["wood"], (1.1, 0.9, 1.2), (0, 7.65, 2.4))
    shaft(k, 8.1, 0, 4.2, M["rust"])


def mancha(k):
    """La Mancha's: a plain white drum with a band of blue at its foot, small windows high up, a dark cone and its long tail."""
    k.turned(M["blue"], [(3.42, -2.0), (3.4, 0), (3.38, 0.55), (3.2, 0.56)], 26, angle=30)
    k.turned(M["white"], [(3.36, 0.5), (3.2, 4.0), (3.12, 6.9), (2.8, 6.95)], 26, angle=30)
    k.turned(M["slate"], [(3.0, 6.8), (3.5, 6.8), (3.45, 7.0), (0.12, 10.1), (0.02, 10.15)], 26, angle=40)
    k.ball(M["slate"], 0.2, (0, 10.2, 0), segs=8, rings=6)
    door(k, M["blue"], around(-math.pi / 2, 3.3), 0.05)
    for i in range(12):
        F = around(TAU * i / 12 + 0.13, 3.1)
        k.box(M["glass"], (0.36, 0.42, 0.14), (0, 6.0, -0.02), F)
    for a in (0.9, 2.5, 4.3):
        k.box(M["glass"], (0.5, 0.65, 0.14), (0, 3.6, 0.03), around(a, 3.17))
    # The dormer its shaft comes out of, and the pole behind that turns the whole cap.
    k.add(M["slate"], [(-1.0, 6.9, 3.6), (1.0, 6.9, 3.6), (0, 9.5, 3.6), (-1.0, 6.9, 1.0), (1.0, 6.9, 1.0), (0, 9.5, 0.4)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)])
    shaft(k, 8.2, 1.0, 4.35, M["wood"])
    k.pipe(M["wood"], [(0, 7.7, -1.5), (0, 0.5, -8.4)], 0.17, 6, r1=0.12)
    for e in (-1, 1):
        k.pipe(M["wood"], [(e * 2.2, 7.1, -2.0), (0, 2.2, -6.75)], 0.09, 4)


def spun(k, i, n=4):
    """A frame for the i-th of n arms: ( across, out along it, towards you )."""
    a = TAU * i / n
    c, s = math.cos(a), math.sin(a)
    return lambda x, r, z: (x * c - r * s, x * s + r * c, z)


def sails_dutch(k):
    """14 m each: a stock with a board on the side that leads, its lattice on the side that follows. (They turn anticlockwise.)"""
    for i in range(4):
        z = 0.22 * (i % 2)
        F = (lambda x, r, q, G=spun(k, i), z=z: G(x, r, q + z))
        k.box(M["dark"], (0.34, 13.8, 0.32), (0, 0, 0), F, 0.6)
        k.box(M["stock"], (0.5, 10.8, 0.06), (-0.38, 3.0, 0.1), F)
        k.box(M["white"], (0.09, 10.8, 0.1), (-0.66, 3.0, 0.1), F)
        for j in range(20):
            r = 2.9 + j * 0.565
            # (Each bar's turned a little less than the last, as a propeller is.)
            lift = mix(0.42, 0.05, j / 19)
            k.box(M["wood"], (2.35, 0.06, 0.055), (1.2, r, 0), lambda x, rr, q, lift=lift, F=F: F(x, rr, q - lift * x * 0.42))
        for x in (0.8, 1.55, 2.3):
            k.box(M["wood"], (0.05, 10.8, 0.05), (x, 2.88, -0.05 * x), F)
    k.box(M["white"], (0.95, 0.95, 0.9), (0, -0.475, -0.2))
    k.box(M["red"], (0.62, 0.62, 0.95), (0, -0.31, -0.2))


def sails_spain(k):
    """La Mancha's: a ladder either side of each arm."""
    for i in range(4):
        z = 0.2 * (i % 2)
        F = (lambda x, r, q, G=spun(k, i), z=z: G(x, r, q + z))
        k.box(M["wood"], (0.24, 7.3, 0.22), (0, 0, 0), F, 0.6)
        for j in range(14):
            k.box(M["wood"], (1.75, 0.055, 0.055), (0, 1.35 + j * 0.45, 0.1), F)
        for x in (-0.85, -0.45, 0.45, 0.85):
            k.box(M["wood"], (0.05, 5.95, 0.05), (x, 1.33, 0.1), F)
    k.box(M["wood"], (0.7, 0.7, 0.8), (0, -0.35, -0.2))


def sails_english(k):
    """White, shuttered like a blind on both sides of the arm, the leading side narrower."""
    for i in range(4):
        z = 0.24 * (i % 2)
        F = (lambda x, r, q, G=spun(k, i), z=z: G(x, r, q + z))
        k.box(M["white"], (0.32, 11.4, 0.3), (0, 0, 0), F, 0.55)
        for a, b in ((-0.95, -0.15), (0.15, 1.55)):
            for x in (a, b):
                k.box(M["white"], (0.07, 8.8, 0.1), (x, 2.5, 0.08), F)
            for j in range(9):
                r = 2.5 + j * 0.978
                k.box(M["white"], (b - a, 0.07, 0.12), ((a + b) / 2, r, 0.08), F)
                if j < 8:
                    k.box(M["cloth"], (b - a - 0.05, 0.86, 0.035), ((a + b) / 2, r + 0.09, 0.08), F)
    k.box(M["dark"], (0.85, 0.85, 0.9), (0, -0.425, -0.2))


def sails_greek(k):
    """Twelve bare spokes, red at their roots, stayed to the shaft's end, and a rope round their tips."""
    tips = []
    for i in range(12):
        F = spun(k, i, 12)
        tips.append(F(0, 6.2, 0))
        k.pipe(M["rust"], [F(0, 0, 0), F(0, 1.7, 0)], 0.1, 4)
        k.pipe(M["wood"], [F(0, 1.5, 0), tips[-1]], 0.075, 4, r1=0.05)
        k.pipe(M["wood"], [(0, 0, 1.9), tips[-1]], 0.018, 3)
    for p, q in zip(tips, tips[1:] + tips[:1]):
        k.pipe(M["wood"], [p, q], 0.025, 3, caps=False)
    k.pipe(M["rust"], [(0, 0, -0.6), (0, 0, 1.95)], 0.19, 6)


BODIES = {"polder": (polder, "dutch", 14.9, 4.45, 1.0), "brick": (brick, "dutch", 14.9, 4.45, 1.0), "zaan": (zaan, "dutch", 16.7, 3.85, 0.78), "stage": (stage, "dutch", 22.4, 4.45, 1.0), "tower": (tower, "english", 16.0, 4.1, 1.0),
          "post": (post, "dutch", 11.0, 3.8, 0.72), "greek": (greek, "greek", 8.1, 4.0, 1.0), "mancha": (mancha, "spain", 8.2, 4.45, 1.0)}
SAILS = {"dutch": sails_dutch, "spain": sails_spain, "english": sails_english, "greek": sails_greek}


def outward(o):
    """Every face looking out: the game lights a shape by its normals as they are, not by the side seen."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def build():
    paints()
    out = []
    for name, (make, *_) in BODIES.items():
        k = Kit()
        make(k)
        out.append(outward(k.node(name, 3.0, 0.5, 20)))
    # (No shade worked into the sails: they go round.)
    kept, os.environ["AO"] = os.environ.get("AO"), "0"
    for name, make in SAILS.items():
        k = Kit()
        make(k)
        out.append(outward(k.node("sails-" + name)))
    os.environ.pop("AO")
    if kept is not None:
        os.environ["AO"] = kept
    return out


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--"]
    reset()
    nodes = build()
    if len(args) > 1:
        from painted import look
        by = {o.name: o for o in nodes}
        for i, (name, (_, sails, hub, front, size)) in enumerate(BODIES.items()):
            o, x = by[name], (i - 3.5) * 26 if len(args) < 3 or args[2] == "all" else 0 if name == args[2] else 900 + i * 40
            o.location.x += x
            s = by["sails-" + sails].copy()
            bpy.context.scene.collection.objects.link(s)
            s.location = (x, -front, hub)
            s.rotation_euler = (0, 0.35, 0)
            s.scale = (size,) * 3
        for name in SAILS:
            by["sails-" + name].location.x = 3000
        if len(args) > 2 and args[2] != "all":
            hub = BODIES[args[2]][2]
            look(args[1], (0, hub * 0.62, 0), hub * 1.15, [(28, 6), (150, 10)], 700)
        else:
            look(args[1], (0, 12, 0), 105, [(20, 6)], 1700)
    else:
        for o in nodes:
            print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), "triangles")
        export(args[0], nodes)
