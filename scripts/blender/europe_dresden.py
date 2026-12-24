"""Dresden for City Drive, as europe.py: the Frauenkirche, the Semper Opera, the Zwinger, the court church.
  python europe_dresden.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402
from rome import flat, giant, horse, window  # noqa: E402


def barred(k, trim, dark, bar, F, s, y0, y1, w, t=0.3, round_=True, across=3):
    """A tall window with white glazing bars, round-headed or not."""
    if round_:
        hoop(k, trim, dark, F, s, y0, y1, w, t, 8)
    else:
        pane(k, trim, dark, F, s, y0, w, y1 - y0, t)
    top = y1 - (w * 0.45 if round_ else 0)
    for i in range(1, across + 1):
        q = s - w + 2 * w * i / (across + 1)
        k.poly(bar, F(q - 0.05, y0, 0.12), F(q + 0.05, y0, 0.12), F(q + 0.05, top, 0.12), F(q - 0.05, top, 0.12))
    n = max(2, round((y1 - y0) / 1.5))
    for j in range(1, n):
        y = mix(y0, y1, j / n)
        q = w if not round_ or y < y1 - w else math.sqrt(max(0.01, w * w - (y - y1 + w) ** 2))
        k.poly(bar, F(s - q, y - 0.05, 0.12), F(s + q, y - 0.05, 0.12), F(s + q, y + 0.05, 0.12), F(s - q, y + 0.05, 0.12))


def hoop(k, trim, dark, F, s, y0, y1, w, t=0.35, n=7):
    """A round-headed window in few triangles: the glass, a flat moulding round it, a sill."""
    arc = [(math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)]
    k.poly(dark, F(s - w, y0, 0.05), F(s + w, y0, 0.05), *[F(s + w * a, y1 - w + w * b, 0.05) for a, b in arc])
    rim = [[(s + q, y0)] + [(s + q * a, y1 - w + q * b) for a, b in arc] + [(s - q, y0)] for q in (w, w + t)]
    k.grid(trim, [[F(a, b, 0.05) for a, b in rim[0]], [F(a, b, 0.2) for a, b in rim[0]], [F(a, b, 0.2) for a, b in rim[1]]], angle=30)
    k.poly(trim, F(s - w - t, y0 - t, 0.3), F(s + w + t, y0 - t, 0.3), F(s + w + t, y0, 0.3), F(s - w - t, y0, 0.3))
    k.poly(trim, F(s - w - t, y0, 0.3), F(s + w + t, y0, 0.3), F(s + w + t, y0, 0), F(s - w - t, y0, 0))


def pil(k, m, F, s, y0, y1, w, d=0.4):
    """A pilaster in few triangles: its shaft, a head and a foot."""
    upright(k, m, F, s, y0, y1, w, 0, d)
    for y, h in ((y0, w * 0.5), (y1 - w * 0.8, w * 0.8)):
        ledge(k, m, F, s - w * 0.66, s + w * 0.66, y, h, 0, d * 1.6)


def urn(k, m, at, tall, sides=6):
    """A vase on a balustrade."""
    k.turned(m, [(q * tall, y * tall) for q, y in ((0.18, 0), (0.08, 0.14), (0.27, 0.56), (0.12, 0.78), (0.18, 0.86), (0.03, 1.0))], sides, at, angle=50)


# ------------------------------------------------------------------------ the Frauenkirche
def frauenkirche():
    # Its front ( +x ) looks west over the Neumarkt. A square body with its corners cut, four stair towers on them, the stone bell.
    k = Kit()
    rnd = random.Random(1743)
    stone, trim = mat("fk_stone", 0xD8BF90, 0.92), mat("fk_trim", 0xE3CFA6, 0.88)
    old, burnt = mat("fk_old", 0x8A7755, 0.95), mat("fk_burnt", 0x544A3C, 0.96)
    dark, bar = mat("fk_dark", 0x2C3946, 0.3, 0.25), mat("fk_bar", 0xEDE9DF, 0.8)
    lead, gold, wood = mat("fk_lead", 0x474B4E, 0.6, 0.25), mat("fk_gold", 0xE0B44C, 0.35, 0.5), mat("fk_wood", 0x7A5636, 0.75)
    bronze, granite = mat("fk_bronze", 0x35352F, 0.55, 0.35), mat("fk_granite", 0x57534E, 0.8)
    cx, H, C = 3.5, 20.5, 13.0
    sides = [(cx + H, 0, 1, 0, C), (cx, H, 0, 1, C), (cx - H, 0, -1, 0, C), (cx, -H, 0, -1, C)]
    q = (H + C) / 2
    corners = [(cx + a * q, b * q, a * 0.7071, b * 0.7071, (H - C) * 0.7071) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]

    def blocks(F, h, y0, y1, n, m=None):
        """The black stones of the old church, set back among the new ones."""
        for _ in range(n):
            s, y, w, t = rnd.uniform(-h + 0.6, h - 0.6), rnd.uniform(y0, y1), rnd.uniform(0.35, 0.8), rnd.uniform(0.2, 0.36)
            k.poly(m or rnd.choice((old, old, burnt)), F(s - w, y - t, 0.035), F(s + w, y - t, 0.035), F(s + w, y + t, 0.035), F(s - w, y + t, 0.035))

    for i, (x, z, ax, az, h) in enumerate(sides):
        F = facing(x, z, ax, az)
        wall(k, stone, F, -h, h, -2, 33.6, 0, 3.4)
        blocks(F, h, 0.5, 31, 90)
        # the foot, then two tall orders of windows between flat piers
        k.box(stone, (2 * h, 11.0, 0.5), (0, -2, 0.1), F)
        ledge(k, trim, F, -h, h, 9.0, 0.9, 0, 0.8)
        for s in (-9.2, 0, 9.2):
            w = 1.55 if s else 2.0
            if i != 2:
                barred(k, trim, dark, bar, F, s, 11.4, 17.2, w, 0.35, False)
                barred(k, trim, dark, bar, F, s, 18.4, 27.2, w, 0.4)
                if s or i == 1:
                    barred(k, trim, dark, bar, off(F, 0.36), s, 3.4, 7.4, 1.4, 0.3)
                else:
                    bowed(k, wood, trim, off(F, 0.36), s, 0.2, 7.0, 1.6, 0.45, False, 8)
        for s in (-12.4, -6.2, -4.0, 4.0, 6.2, 12.4):
            flat(k, stone, F, s, 9.9, 30.2, 1.5, 0.42)
            k.box(trim, (1.9, 1.7, 0.9), (s, 28.4, 0.1), F)
        for y, t, d in ((30.2, 0.7, 0.55), (31.0, 1.2, 0.35), (32.2, 0.6, 0.9), (32.8, 0.8, 1.7)):
            ledge(k, trim, F, -h - 0.4, h + 0.4, y, t, 0, d)
        # its gable, with a round window
        if i != 2:
            k.poly(stone, F(-6.4, 33.4, 0.3), F(6.4, 33.4, 0.3), F(0, 39.0, 0.3))
            k.poly(stone, F(-6.4, 33.4, 0.3), F(0, 39.0, 0.3), F(0, 39.0, -7.5), F(-6.4, 33.4, -5))
            k.poly(stone, F(6.4, 33.4, 0.3), F(0, 39.0, 0.3), F(0, 39.0, -7.5), F(6.4, 33.4, -5))
            for e in (-1, 1):
                k.add(trim, [F(e * 7.6, 33.2, 0.2), F(0, 39.8, 0.2), F(0, 38.8, 0.2), F(e * 6.2, 33.2, 0.2), F(e * 7.6, 33.2, 1.5), F(0, 39.8, 1.5), F(0, 38.8, 1.5), F(e * 6.2, 33.2, 1.5)], [(4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7)], 20)
            k.poly(dark, *disc(off(F, 0.36), 1.5, 0, 0, 35.4, 14))
            k.grid(trim, [disc(off(F, 0.3), r, d, 0, 35.4, 14) for r, d in ((1.45, 0.06), (1.55, 0.3), (1.9, 0.3), (2.0, 0))], True, 30)
            for s in (-6.6, 6.6):
                urn(k, trim, F(s, 34.0, 0.4), 2.2)
    for i, (x, z, ax, az, h) in enumerate(corners):
        F = facing(x, z, ax, az)
        h += 0.9
        G = off(F, 0.9)
        wall(k, stone, G, -h, h, -2, 33.6, 0, 3.4)
        for e in (-1, 1):
            k.poly(stone, F(e * h, -2, -2), F(e * h, -2, 0.9), F(e * h, 33.6, 0.9), F(e * h, 33.6, -2))
        blocks(G, h, 0.5, 31, 40)
        k.box(stone, (2 * h, 11.0, 0.5), (0, -2, 0.1), G)
        ledge(k, trim, G, -h - 0.3, h + 0.3, 9.0, 0.9, 0, 0.8)
        bowed(k, wood, trim, off(G, 0.36), 0, 0.2, 5.6, 1.25, 0.4, False, 8)
        barred(k, trim, dark, bar, off(G, 0.36), 0, 6.3, 8.2, 0.9, 0.25, False, 1)
        barred(k, trim, dark, bar, G, 0, 11.6, 17.0, 1.35, 0.35, False, 2)
        barred(k, trim, dark, bar, G, 0, 18.4, 26.6, 1.35, 0.4, True, 2)
        for s in (-h + 0.8, -h + 2.5, h - 2.5, h - 0.8):
            flat(k, stone, G, s, 9.9, 30.2, 1.25, 0.5)
            k.box(trim, (1.6, 1.7, 1.0), (s, 28.4, 0.1), G)
        for y, t, d in ((30.2, 0.7, 0.6), (31.0, 1.2, 0.4), (32.2, 0.6, 1.0), (32.8, 0.8, 1.8)):
            ledge(k, trim, G, -h - 0.5, h + 0.5, y, t, -0.6, d)
        # a bowed gable, and the stair tower on it: open arches, a clock on one, an obelisk between scrolls
        arc = [(h * math.cos(math.pi * j / 10), 33.6 + 3.0 * math.sin(math.pi * j / 10)) for j in range(11)]
        k.poly(stone, *[G(s, y, 0.2) for s, y in arc])
        k.grid(trim, [[G(s * a, 33.6 + (y - 33.6) * a, d) for s, y in arc] for a, d in ((0.86, 0.2), (0.86, 0.9), (1.08, 0.9), (1.08, -3))], angle=30)
        tx, tz = x - ax * 3.4, z - az * 3.4
        T = lambda s, y, d=0.0, a=ax, b=az, u=tx, v=tz: facing(u, v, a, b)(s, y, d)      # noqa: E731
        W = 2.9
        cx_, cz_ = tx, tz
        k.turned(stone, [(W * 1.55, 33), (W * 1.55, 37.4), (W * 1.7, 37.7), (W * 1.7, 38.2), (W * 1.42, 38.4)], 4, (cx_, 0, cz_), turn=math.atan2(az, ax) + math.pi / 4, angle=20)
        for a in range(4):
            u, v = (ax, az), (-az, ax)
            n = ((u, v, (-u[0], -u[1]), (-v[0], -v[1])))[a]
            P = facing(cx_ + n[0] * W, cz_ + n[1] * W, *n)
            k.arch(stone, P, -W, W, 38.2, 46.2, 0, 1.3, 42.6, 39.2, 0.8, 8, (0.35, 0.15), dark)
            for s in (-W + 0.45, W - 0.45):
                flat(k, trim, P, s, 38.4, 46.0, 0.8, 0.3)
            ledge(k, trim, P, -W - 0.4, W + 0.4, 46.0, 0.5, 0, 0.5)
            ledge(k, trim, P, -W - 0.8, W + 0.8, 46.5, 0.5, 0, 1.0)
            k.poly(trim, P(-W, 47, 0.1), P(W, 47, 0.1), P(W * 0.45, 48.6, 0.1), P(0, 50.4, 0.1), P(-W * 0.45, 48.6, 0.1))
            if a == 0 and i in (0, 3):
                clockface(k, burnt, trim, gold, off(P, 0.2), 48.4, 1.1, 0.1)
            for s in (-W + 0.3, W - 0.3):
                urn(k, trim, P(s, 47, -0.4), 1.9, 5)
        turn = math.atan2(az, ax) + math.pi / 4
        k.turned(stone, [(W * 1.25, 47), (W * 0.95, 48.6), (W * 0.62, 50.6), (W * 0.55, 52.0), (W * 0.72, 52.4), (W * 0.7, 53.0), (W * 0.42, 53.4), (W * 0.36, 55.0), (W * 0.5, 55.4), (W * 0.3, 55.8), (0.18, 58.8)], 4, (cx_, 0, cz_), turn=turn, angle=25)
        k.turned(gold, [(0.16, 58.7), (0.42, 59.2), (0.16, 59.7), (0.03, 60.6)], 6, (cx_, 0, cz_))
        # (scrolls at the obelisk's foot)
        for a in range(4):
            b = turn + a * math.pi / 2
            k.pipe(trim, [(cx_ + math.cos(b) * r, y, cz_ + math.sin(b) * r) for r, y in ((3.6, 47.2), (3.5, 48.6), (2.5, 49.6), (1.9, 51.2))], [0.42, 0.34, 0.26, 0.3], 5)
    # --- the choir's round end, what still stood in 1945: nearly black
    ax0, r = -16.0, 8.8
    ring = [math.pi + math.radians(d) for d in range(-90, 91, 15)]
    k.grid(burnt, [[(ax0 + math.cos(a) * r, y, math.sin(a) * r) for a in ring] for y in (-2, 2, 6, 9)] + [[(ax0 + math.cos(a) * (r + d), y, math.sin(a) * (r + d)) for a in ring] for d, y in ((0.7, 9.2), (0.7, 9.9), (-0.2, 10.0))] + [[(ax0 + math.cos(a) * (r - 0.2), y, math.sin(a) * (r - 0.2)) for a in ring] for y in (14, 18, 22, 26, 30)] + [[(ax0 + math.cos(a) * (r + d), y, math.sin(a) * (r + d)) for a in ring] for d, y in ((0.4, 30.4), (0.4, 31.6), (1.5, 32.4), (1.6, 33.4), (0, 33.8))], angle=30)
    for i in range(5):
        a = math.pi + math.radians(-72 + 36 * i)
        G = facing(ax0 + math.cos(a) * r * 0.975, math.sin(a) * r * 0.975, math.cos(a), math.sin(a))
        barred(k, burnt, dark, bar, G, 0, 11.4, 17.0, 1.35, 0.35, False, 2)
        barred(k, burnt, dark, bar, G, 0, 18.4, 26.4, 1.35, 0.4, True, 2)
        barred(k, burnt, dark, bar, off(G, 0.1), 0, 3.2, 7.2, 1.35, 0.3, True, 2)
    for i in range(6):
        a = math.pi + math.radians(-90 + 36 * i)
        for b in (-0.09, 0.09):
            flat(k, burnt, around(a + b, r - 0.25, 0, ax0, 0), 0, 10, 30.2, 1.1, 0.45)
    k.grid(lead, [[(ax0 + math.cos(a) * (r + 0.6), 33.8, math.sin(a) * (r + 0.6)) for a in ring], [(ax0 + 2 + math.cos(a) * 5.4, 37.0, math.sin(a) * 5.4) for a in ring], [(ax0 + 5 + math.cos(a) * 2.4, 42.5, math.sin(a) * 2.4) for a in ring]], angle=30)
    k.turned(stone, [(2.6, 40), (2.6, 44.6), (3.0, 45), (2.4, 46), (0.9, 47.4), (0.7, 49), (0.1, 51)], 6, (-11.4, 0, 0), angle=30)
    # --- the bell: a flare from the square, a drum with windows, the great dome all of stone, ribs, two rows of lights
    c = (cx, 0, 0)
    k.poly(stone, *[(cx + a * (H + 0.6), 33.6, b * (C + 0.4)) for a, b in ((1, -1), (1, 1))], *[(cx + b * (C + 0.4), 33.6, H + 0.6) for b in (1, -1)], *[(cx - (H + 0.6), 33.6, b * (C + 0.4)) for b in (1, -1)], *[(cx + b * (C + 0.4), 33.6, -H - 0.6) for b in (-1, 1)])
    k.turned(stone, [(19.6, 33.4), (17.6, 35.2), (16.0, 37.6), (15.0, 40.4), (14.6, 43.0), (15.0, 43.2), (15.3, 43.6), (15.3, 44.3), (14.5, 44.6), (14.3, 46.4)], 48, c, angle=35)
    k.turned(trim, [(14.3, 46.4), (14.9, 46.7), (15.0, 47.4), (14.0, 47.8)], 48, c, angle=25)
    bell = [(14.0, 47.6), (13.7, 50.0), (13.35, 53.0), (12.8, 56.0), (11.9, 59.2), (10.6, 62.4), (8.9, 65.4), (7.0, 67.8), (5.9, 69.2)]
    k.turned(stone, bell, 48, c, angle=40)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        k.pipe(trim, [(cx + math.cos(a) * (p + 0.05), y, math.sin(a) * (p + 0.05)) for p, y in bell[::2]], 0.34, 4, caps=False)
    for i in range(70):
        a, t = rnd.uniform(0, TAU), rnd.uniform(0.05, 0.75)
        j = int(t * 7)
        p, y = mix(bell[j][0], bell[j + 1][0], t * 7 - j), mix(bell[j][1], bell[j + 1][1], t * 7 - j)
        G = around(a, p + 0.06, 0, cx, 0)
        k.poly(old, G(-0.5, y - 0.25), G(0.5, y - 0.25), G(0.5, y + 0.25), G(-0.5, y + 0.25))
    for i in range(8):
        a = TAU * i / 8
        for p, y, w, t in ((13.7, 48.6, 1.15, 4.6), (12.0, 57.6, 0.75, 2.6)):
            G = around(a if y < 50 else a, p + 0.35, 0, cx, 0)
            barred(k, trim, dark, bar, G, 0, y, y + t, w, 0.35, True, 2)
            arc = [(1.5 * w * math.cos(math.pi * j / 6), y + t + 0.1 + 0.7 * w * math.sin(math.pi * j / 6)) for j in range(7)]
            k.poly(trim, *[G(s, yy, 0.5) for s, yy in arc])
            k.grid(trim, [[G(s, yy, 0.5) for s, yy in arc], [G(s, yy, -2.5) for s, yy in arc]], angle=40)
            for e in (-1, 1):
                k.poly(stone, G(e * (w + 0.4), y - 0.4, 0.1), G(e * (w + 0.4), y + t + 0.2, 0.1), G(e * (w + 0.4), y + t + 0.2, -2.4), G(e * (w + 0.4), y - 0.4, -0.4))
                k.poly(stone, G(e * w, y - 0.4, 0.04), G(e * (w + 0.4), y - 0.4, 0.04), G(e * (w + 0.4), y + t + 0.2, 0.04), G(e * w, y + t + 0.2, 0.04))
        G = around(a + math.pi / 8, 14.75, 0, cx, 0)
        if i % 2 == 0:
            barred(k, trim, dark, bar, G, 0, 38.2, 42.4, 1.2, 0.4, True, 2)
    # the lantern: a gallery, eight open arches, a dark copper hood, a gold cross
    k.turned(trim, [(5.6, 69.0), (6.4, 69.3), (6.5, 69.9), (6.1, 70.0), (6.1, 71.0), (5.8, 71.1), (5.8, 70.1), (0.1, 70.1)], 24, c, angle=25)
    for i in range(8):
        G = around(TAU * i / 8, 3.95, 0, cx, 0)
        w = 3.95 * math.tan(math.pi / 8)
        k.arch(stone, G, -w, w, 70.0, 78.6, 0, 1.02, 76.0, 71.0, 0.7, 8, (0.22, 0.14))
        flat(k, trim, around(TAU * (i + 0.5) / 8, 4.2, 0, cx, 0), 0, 70.2, 78.6, 0.7, 0.4)
    k.turned(burnt, [(2.4, 70.2), (2.4, 78.4)], 8, c, angle=20)
    k.turned(trim, [(4.0, 78.4), (4.7, 78.7), (5.0, 79.4), (4.4, 79.8)], 24, c, angle=25)
    k.turned(lead, [(4.5, 79.7), (4.6, 80.4), (4.2, 81.6), (3.1, 82.7), (1.8, 83.4), (1.2, 84.2), (1.5, 84.8), (1.2, 85.6), (0.3, 86.6)], 20, c, angle=45)
    k.turned(gold, [(0.24, 86.4), (0.75, 87.0), (0.75, 87.5), (0.2, 88.1)], 10, c)
    k.box(gold, (0.22, 3.4, 0.22), (cx, 88.0, 0))
    k.box(gold, (0.22, 0.24, 2.2), (cx, 90.2, 0))
    # --- Martin Luther on his block, out on the square
    x, z = 48.0, -53.5
    for i, w in enumerate((5.4, 4.4, 3.4)):
        k.box(granite, (w, 0.34, w), (x, 0.34 * i, z))
    k.box(granite, (1.9, 3.4, 1.9), (x, 1.0, z))
    k.box(granite, (2.3, 0.3, 2.3), (x, 4.4, z))
    statue(k, bronze, (x, 4.7, z), 3.4, 0, triangles=460)
    return k.node("frauenkirche-dresden", 6.0, 0.42, 14)


# ------------------------------------------------------------------------ the Semper Opera
def semperoper():
    # Its bowed front ( +x ) looks over the Theaterplatz. After Gottfried Semper's drawings, 1878.
    k = Kit()
    stone, rough = mat("so_stone", 0xC9AE82, 0.92), mat("so_rough", 0x9C835F, 0.95)
    trim, dim = mat("so_trim", 0xDCC69C, 0.88), mat("so_dim", 0x7D6A50, 0.95)
    dark, bar = mat("so_dark", 0x2B2F33, 0.35, 0.2), mat("so_bar", 0x6A4B34, 0.8)
    roof, bronze, red = mat("so_roof", 0x7F9C8E, 0.75, 0.1), mat("so_bronze", 0x2F342F, 0.5, 0.4), mat("so_red", 0x7C3B30, 0.85)
    lamp = mat("so_lamp", 0xF3E7C4, 0.5)
    C, R, A = 1.0, 36.3, math.radians(43)

    def bow(y0, y1, r, m, step=4.0, n=22):
        rows = max(1, round((y1 - y0) / step))
        k.grid(m, [[(C + math.cos(mix(-A, A, i / n)) * r, mix(y0, y1, j / rows), math.sin(mix(-A, A, i / n)) * r) for i in range(n + 1)] for j in range(rows + 1)], angle=30)

    def ring(prof, m, n=26):
        k.grid(m, [[(C + math.cos(mix(-A, A, i / n)) * r, y, math.sin(mix(-A, A, i / n)) * r) for i in range(n + 1)] for r, y in prof], angle=25)

    bow(-1, 9.0, R, rough)
    bow(9.0, 20.0, R - 0.5, stone)
    for i in range(4):     # rough courses
        ring([(R, 1.6 + 1.9 * i), (R + 0.16, 1.7 + 1.9 * i), (R + 0.16, 1.85 + 1.9 * i), (R, 1.95 + 1.9 * i)], dim)
    ring([(R, 8.7), (R + 0.7, 9.0), (R + 0.8, 9.6), (R - 0.5, 9.9)], trim)
    ring([(R - 0.5, 18.4), (R, 18.6), (R, 19.6), (R + 1.0, 20.0), (R + 1.1, 20.6), (R - 0.4, 20.8)], trim)
    n = 14
    for i in range(n):
        a = mix(-A, A, (i + 0.5) / n)
        if abs(a) * R < 7.4:
            continue
        F = around(a, R, 0, C, 0)
        hoop(k, trim, dark, F, 0, 0.2, 6.2, 1.25, 0.35, 8)
        k.poly(bar, F(-1.1, 0.2, 0.09), F(1.1, 0.2, 0.09), F(1.1, 4.0, 0.09), F(-1.1, 4.0, 0.09))
        k.box(trim, (0.6, 0.9, 0.4), (0, 6.0, 0.2), F)
        G = off(F, -0.5)
        hoop(k, trim, dark, G, 0, 11.4, 17.2, 1.45, 0.4, 8)
        k.box(bar, (0.12, 5.2, 0.08), (0, 11.4, 0.1), G)
        k.box(bar, (2.8, 0.12, 0.08), (0, 15.4, 0.1), G)
        rail(k, trim, G, -1.5, 1.5, 10.0, 1.2, 0.5, 0.6)
        # a lamp on its bracket before each pier
        P = around(mix(-A, A, i / n), R, 0, C, 0)
        k.pipe(bronze, [P(0, 1.2, 0.2), P(0, 1.4, 1.2), P(0, 4.6, 1.2)], 0.09, 5)
        k.ball(lamp, 0.34, P(0, 4.9, 1.2), segs=8, rings=5)
    for i in range(n + 1):
        a = mix(-A, A, i / n)
        if abs(a) * R < 7.4:
            continue
        F = around(a, R - 0.5, 0, C, 0)
        for s in (-0.55, 0.55):
            giant(k, trim, F, s, 0.45, 9.9, 18.4, 0.34, 9)
    for i in range(41):
        a = mix(-A, A, i / 40)
        if abs(a) * R > 7:
            k.box(trim, (0.42, 1.1, 0.4), (0, 20.7, 0.4), around(a, R - 0.2, 0, C, 0))
    ring([(R + 0.5, 21.8), (R + 0.5, 22.1), (R - 0.1, 22.1), (R - 0.1, 21.8)], trim)
    # the terrace, and the top storey set back behind it, a green copper roof
    ring([(R - 0.4, 20.7), (R - 6.5, 20.8)], dim)
    bow(20.6, 26.6, R - 6.5, stone, 3)
    ring([(R - 6.5, 26.2), (R - 5.8, 26.6), (R - 5.6, 27.2), (R - 7, 27.4)], trim)
    for i in range(20):
        a = mix(-A, A, (i + 0.5) / 20)
        if abs(a) * R > 6.5:
            pane(k, trim, dark, around(a, R - 6.48, 0, C, 0), 0, 22.4, 0.65, 2.6, 0.2, 0, False)
    ring([(R - 6.3, 27.3), (18, 31.5), (6, 32.4)], roof)
    for i in range(7):
        for e in (-1, 1):
            a = e * mix(0.3, A * 0.98, i / 6)
            F = around(a, R - 6.4, 0, C, 0)
            k.box(trim, (0.7, 0.9, 0.7), (0, 27.3, 0), F)
            urn(k, trim, F(0, 28.2, 0), 1.6, 5)
    # --- the porch in the middle: arch over arch, paired columns, an open shell painted red, Dionysos behind four panthers
    F = facing(45.0, 0, 1, 0)
    W = 6.4
    k.arch(rough, F, -W, W, -1, 9.0, 0, 2.3, 5.4, -1, 6.0, 12, (0.6, 0.25), dark, inside=stone)
    k.arch(stone, F, -W, W, 9.0, 26.6, 0, 3.0, 20.6, 11.0, 5.0, 14, (0.7, 0.3), None, inside=red)
    shell = []
    for j in range(7):
        b = math.pi / 2 * j / 6
        shell.append([F(-3.0 * math.cos(math.pi * i / 12) * math.cos(b), 20.6 + 3.0 * math.sin(math.pi * i / 12) * math.cos(b) if i not in (0, 12) else 20.6, -0.2 - 3.6 * math.sin(b)) for i in range(13)])
    k.grid(red, shell, angle=50)
    k.poly(stone, F(-3, 11, -3.8), F(3, 11, -3.8), F(3, 20.8, -3.8), F(-3, 20.8, -3.8))
    barred(k, trim, dark, bar, off(F, -3.75), 0, 11.6, 18.2, 1.5, 0.4)
    k.poly(trim, F(-3, 11, 0), F(3, 11, 0), F(3, 11, -4), F(-3, 11, -4))
    rail(k, trim, F, -3, 3, 11, 1.2, 0.1, 0.6)
    for e in (-1, 1):
        S = facing(41.5, e * W, 0, e)
        wall(k, stone, S, -4.5, 3.5, -1, 32, 0, 3.6)
        for q in (4.0, 5.5):
            k.box(trim, (1.3, 1.6, 1.5), (e * q, -1, 0.7), F)
            giant(k, trim, F, e * q, 0.8, 0.6, 8.6, 0.42, 10)
            k.box(trim, (1.2, 1.2, 1.5), (e * q, 10.0, 0.7), F)
            giant(k, trim, F, e * q, 0.8, 11.2, 18.6, 0.38, 10)
        k.box(trim, (3.4, 1.4, 1.8), (e * 4.75, 18.6, 0.7), F)
        # seated and standing figures either side of the door and at the top
        k.box(dim, (2.0, 2.2, 1.9), (e * 7.7, -0.6, 1.0), F)
        statue(k, trim, F(e * 7.7, 1.6, 1.0), 3.2, 0, triangles=260)
        statue(k, trim, F(e * 4.75, 20.0, 0.8), 3.4, 0, triangles=220)
        k.poly(red, *disc(off(F, 0.05), 0.9, 0, e * 4.75, 24.9, 12))
    for y, t, d in ((8.6, 0.6, 1.9), (9.2, 0.5, 2.2), (19.9, 0.5, 0.5), (26.4, 0.6, 0.6), (27.0, 0.6, 1.1), (31.0, 0.7, 0.8)):
        ledge(k, trim, F, -W - 0.3, W + 0.3, y, t, 0, d)
    wall(k, stone, F, -W, W, 26.6, 31.6, 0, 3)
    k.box(trim, (8.4, 2.4, 0.3), (0, 28.0, 0.05), F)
    k.poly(dim, F(-W, 31.7, 0), F(W, 31.7, 0), F(W, 31.7, -9), F(-W, 31.7, -9))
    k.poly(stone, F(-W, 20, -8), F(W, 20, -8), F(W, 31.7, -8), F(-W, 31.7, -8))
    k.box(dim, (5.0, 1.4, 4.0), (0, 31.7, -2.6), F)
    for s in (-1.8, -0.6, 0.6, 1.8):
        horse(k, bronze, F(s, 33.1, -0.9), 2.9, 0, False, 0.0, 200)
    k.box(bronze, (2.6, 1.4, 1.6), (0, 33.4, -4.0), F)
    for s in (-0.6, 0.6):
        statue(k, bronze, F(s, 34.4, -4.0), 3.0, 0, triangles=240)
    for e in (-1, 1):
        k.box(dim, (1.8, 1.0, 1.8), (e * 5.2, 31.7, -1.4), F)
        statue(k, trim, F(e * 5.2, 32.7, -1.4), 3.0, 0, triangles=200)
    # --- the flat ends of the front, the side halls and their porches
    def hall(x0, x1, z0, z1, y1, faces, gap=5.2, lower=True):
        for nm, G, h in onto(x0, x1, z0, z1):
            p, q = G(0, 0, 0), G(0, 0, 1)
            if (round(q[0] - p[0]), round(q[2] - p[2])) not in faces:
                continue
            wall(k, rough, G, -h, h, -1, 9, 0.25, 3.6)
            wall(k, stone, G, -h, h, 9, y1, 0, 3.6)
            ledge(k, trim, G, -h - 0.4, h + 0.4, 9.0, 0.8, 0, 0.9)
            ledge(k, trim, G, -h - 0.3, h + 0.3, y1 - 1.6, 0.6, 0, 0.4)
            ledge(k, trim, G, -h - 0.7, h + 0.7, y1 - 0.8, 0.9, 0, 1.0)
            for s in spread(-h, h, gap):
                hoop(k, trim, dark, off(G, 0.25), s, 1.4, 6.4, 1.25, 0.35, 7)
                if y1 > 15:
                    hoop(k, trim, dark, G, s, 11.4, 16.8, 1.35, 0.4, 7)
                    for e in (-1, 1):
                        pil(k, trim, G, s + e * gap * 0.4, 9.9, y1 - 1.7, 0.7, 0.35)
            for i in range(round(2 * h / 1.1) + 1):
                upright(k, trim, G, -h + 2 * h * i / round(2 * h / 1.1), y1, y1 + 1.05, 0.36, -0.1, 0.25)
            k.box(trim, (2 * h + 0.6, 0.26, 0.6), (0, y1 + 1.0, 0.1), G)

    for e in (-1, 1):
        z0, z1 = sorted((e * 16, e * 33))
        hall(-36, 28, z0, z1, 20.6, ((1, 0), (0, e), (-1, 0)), 5.3)
        k.poly(roof, (-36, 20.8, z0), (28, 20.8, z0), (28, 20.8, z1), (-36, 20.8, z1))
        a, b = sorted((e * 33, e * 41))
        hall(4, 24, a, b, 11.0, ((1, 0), (0, e), (-1, 0)), 5.0)
        k.poly(dim, (4, 11.1, a), (24, 11.1, a), (24, 11.1, b), (4, 11.1, b))
        for s in (7, 14, 21):
            statue(k, trim, (s, 12.0, e * 40.4), 2.8, e * math.pi / 2, triangles=150)
        # (their faces towards the square have a niche with a poet in it)
        G = facing(28.05, e * 28.4, 1, 0)
        k.box(trim, (3.4, 0.6, 1.4), (0, 9.8, 0.5), G)
        statue(k, trim, G(0, 10.4, 0.6), 3.6, 0, triangles=240)
    hall(-44, -24, -16, 16, 25, ((-1, 0), (0, 1), (0, -1)), 5.3)
    k.poly(roof, (-44, 25.2, -16), (-24, 25.2, -16), (-24, 25.2, 16), (-44, 25.2, 16))
    # the stage house, high over it all, a gable at each end
    cube(k, stone, -25.5, 3.0, -17, 17, 20, 34.6, 4, False)
    slated(k, roof, -26.4, 3.9, -18, 18, 34.6, 40.4)
    for e in (-1, 1):
        G = facing(-11.25 + e * 14.25, 0, e, 0)
        k.poly(stone, G(-17, 34.6), G(17, 34.6), G(0, 40.1))
        ledge(k, trim, G, -17.6, 17.6, 33.9, 0.9, 0, 0.9)
        for s in (-11, -5.5, 0, 5.5, 11):
            hoop(k, trim, dark, G, s, 27.4, 32.2, 1.2, 0.35, 7)
        for a, b in (((-18, 34.6), (0, 40.6)), ((18, 34.6), (0, 40.6))):
            k.pipe(trim, [G(*a, 0.3), G(*b, 0.3)], 0.4, 4)
        urn(k, trim, G(0, 40.4, -0.4), 2.4)
        S = facing(-11.25, e * 17, 0, e)
        ledge(k, trim, S, -14.4, 14.4, 33.9, 0.9, 0, 0.9)
        for s in spread(-14, 14, 4.6):
            pane(k, trim, dark, S, s, 28.2, 0.9, 3.2, 0.3)
    # --- King John on horseback in the middle of the square
    x = 88.0
    for r, y in ((7.0, 0.0), (5.8, 0.35), (4.6, 0.7)):
        k.turned(dim, [(r, y - 0.6), (r, y + 0.35), (0.1, y + 0.35)], 20, (x, 0, 0), angle=20)
    k.box(dim, (5.4, 1.2, 3.4), (x, 1.0, 0))
    k.box(bronze, (4.6, 3.4, 2.4), (x, 2.2, 0))
    k.box(dim, (5.2, 0.4, 3.0), (x, 5.6, 0))
    horse(k, bronze, (x, 6.0, 0), 5.6, math.pi, True, 0.0, 420)
    return k.node("semperoper", 6.0, 0.42, 12)


# ------------------------------------------------------------------------ the Zwinger
def zwinger():
    # A court for August the Strong's feasts: galleries with terraces on them round four fountains, a pavilion at either rounded end ( x ),
    # the Crown Gate over the moat ( -z ), Semper's picture gallery along the fourth side ( +z ).
    k = Kit()
    rnd = random.Random(1719)
    stone, trim = mat("zw_stone", 0xD3B684, 0.92), mat("zw_trim", 0xE2CB9E, 0.88)
    old, dark = mat("zw_old", 0x9A8159, 0.95), mat("zw_dark", 0x2F3B3A, 0.32, 0.25)
    copper, green = mat("zw_copper", 0x86B39C, 0.72, 0.08), mat("zw_green", 0x35553F, 0.8)
    crown, gold = mat("zw_crown", 0x2E3A36, 0.5, 0.3), mat("zw_gold", 0xE2B64B, 0.35, 0.5)
    lawn, sand, water = mat("zw_lawn", 0x6F8F4A, 0.96), mat("zw_sand", 0xCDBE9F, 0.96), mat("zw_water", 0x4F7480, 0.12, 0.2)
    slate, white, blue = mat("zw_slate", 0x6B7272, 0.75, 0.1), mat("zw_white", 0xF1EEE6, 0.5), mat("zw_blue", 0x31518C, 0.6)

    def bays(a, b, high=9.0, gap=4.6, back=False, deep=1.2, vase=True, m=stone, start=0):
        """A stretch of gallery wall from a to b ( to the left of whoever looks at it ): glazed arches between piers, a balustrade, vases and children."""
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(long / gap))
        ux, uz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        G = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, uz, -ux)
        h, w = long / 2, long / n
        for i in range(n):
            s = -h + w * (i + 0.5)
            if back:
                wall(k, old, G, s - w / 2, s + w / 2, -3, high, 0, 4.6)
                hoop(k, trim, dark, G, s, 1.6, 6.6, 1.2, 0.3, 7)
            else:
                k.arch(m, G, s - w / 2, s + w / 2, -1, high, s, w * 0.31, high * 0.56, -1, deep, 8, (0.3, 0.14), dark)
                k.box(green, (0.12, high * 0.72, 0.1), (s, 0, -deep + 0.1), G)
                k.box(green, (w * 0.6, 0.12, 0.1), (s, high * 0.52, -deep + 0.1), G)
                k.ball(trim, 0.5, G(s, high * 0.56 + w * 0.31 + 0.35, 0.18), (1, 1, 1), 5, 3)
                pil(k, trim, G, s - w / 2, 0, high - 0.3, 0.75, 0.42)
            for q in (-0.36, -0.18, 0, 0.18, 0.36) if not back else (-0.3, 0, 0.3):
                upright(k, trim, G, s + q * w, high + 0.6, high + 1.5, 0.26, -0.08, 0.18)
            if vase:
                at = G(s - w / 2, high + 1.75, 0.05)
                k.box(trim, (0.75, 1.2, 0.75), (s - w / 2, high + 0.6, 0.05), G)
                if (i + start) % 3 == 1:
                    statue(k, trim, at, 2.0, math.atan2(-ux, uz), triangles=90)
                else:
                    urn(k, trim, at, 1.9, 5)
        ledge(k, trim, G, -h - 0.1, h + 0.1, high - 0.3, 0.4, 0, 0.45)
        ledge(k, trim, G, -h - 0.2, h + 0.2, high + 0.1, 0.5, 0, 0.8)
        k.box(trim, (long + 0.3, 0.25, 0.5), (0, high + 1.5, 0.05), G)

    def deck(ring, y=9.4, m=sand):
        k.poly(m, *[(x, y, z) for x, z in ring])

    def pavilion(x0, x1, z0, z1, open_=(), high=16.4):
        """One of the four corner houses: two rows of tall windows, a steep copper roof cut off flat."""
        for nm, G, h in onto(x0, x1, z0, z1):
            n = max(2, round(2 * h / 4.7))
            w = 2 * h / n
            wall(k, stone, G, -h, h, -3, high, 0, 4.4)
            for i in range(n):
                s = -h + w * (i + 0.5)
                hoop(k, trim, dark, G, s, 0.4, 6.6, 1.25, 0.35, 7)
                hoop(k, trim, dark, G, s, 10.0, 15.0, 1.2, 0.35, 7)
                for y, t in ((0.4, 5.6), (10.0, 4.6)):
                    k.box(green, (0.12, t, 0.08), (s, y, 0.08), G)
                k.ball(trim, 0.42, G(s, 15.4, 0.15), (1.3, 1, 1), 5, 3)
            for i in range(n + 1):
                s = -h + w * i
                pil(k, trim, G, s, 0, 8.4, 0.8, 0.4)
                pil(k, trim, G, s, 9.8, high - 0.6, 0.7, 0.4)
                urn(k, trim, G(s, high + 1.5, 0.1), 1.8, 5)
                k.box(trim, (0.7, 0.9, 0.7), (s, high + 0.6, 0.1), G)
            for y, t, d in ((8.6, 0.8, 0.7), (high - 0.5, 0.5, 0.4), (high, 0.6, 0.9)):
                ledge(k, trim, G, -h - d, h + d, y, t, 0, d)
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        prof = [(0.0, high + 0.6), (-1.0, high + 3.4), (-2.6, high + 5.6), (-4.8, high + 6.6)]
        k.grid(copper, [[(x, y, z) for x, z in inward(ring, -d)] for d, y in prof], True, 25)
        k.poly(copper, *[(x, high + 6.6, z) for x, z in inward(ring, 4.8)])

    # --- the four corner houses, and the galleries between them, straight and bent
    P = ((56, 87.5, -66, -37), (64.5, 87, 28, 64), (-85.5, -62, -70, -41.5), (-86, -62, 23, 61))
    for x0, x1, z0, z1 in P:
        pavilion(x0, x1, z0, z1)
    ends = ((1, [(54, 17.6), (86, 17.8), (92.2, 14.4), (96.5, 10.5), (99.6, 5.4)], [(54, 24.1), (64.4, 24.1), (86.4, 28), (90.4, 26.2), (95.8, 23.9), (101, 20.1), (106.4, 13.8), (109, 7)]),
            (1, [(54, -29), (86, -29.2), (92, -25.2), (96.6, -21), (99.4, -16.2)], [(54, -36), (65, -36), (88, -38), (95.3, -34.5), (102.5, -29), (106.2, -24.4), (108.7, -18)]),
            (-1, [(-52.3, 15.8), (-85.1, 15.5), (-91.5, 12.3), (-95.6, 7.6), (-98.8, 2)], [(-52.2, 22.6), (-62.4, 23), (-85.4, 24), (-94.2, 19.8), (-99.1, 16.3), (-103.1, 10.9), (-106, 4)]),
            (-1, [(-51.2, -32.7), (-85.1, -33.3), (-91.1, -30.4), (-96, -25.4), (-99.4, -19.4)], [(-51.1, -38.4), (-61.7, -41.5), (-85, -41.2), (-94.1, -38.2), (-99.5, -34), (-104.4, -26.5), (-107, -19)]))
    for side, inner, outer in ends:
        flip = (side > 0) == (inner[0][1] > -6)
        for i, (a, b) in enumerate(zip(inner, inner[1:])):
            bays(*((b, a) if not flip else (a, b)), start=i)
        for a, b in zip(outer, outer[1:]):
            bays(*((a, b) if not flip else (b, a)), back=True, gap=5.4, vase=False)
        cap = [inner[0], outer[0]]
        bays(*((cap[1], cap[0]) if flip else (cap[0], cap[1])), gap=6.5)
        deck(inner + outer[::-1])
    # the long gallery by the moat, either side of the Crown Gate
    for x0, x1 in ((-62, -4.6), (6.6, 56)):
        bays((x1, -66), (x0, -66))
        bays((x0, -74.6), (x1, -74.6), back=True, gap=5.4, vase=True, m=old)
        deck([(x0, -66), (x1, -66), (x1, -74.6), (x0, -74.6)])
    # --- the Crown Gate: an open arch with columns, an open lantern, a great dark onion with gold ribs, four eagles bearing the crown
    gx, gz = 1.0, -70.0
    for a in range(4):
        n = ((0, 1), (1, 0), (0, -1), (-1, 0))[a]
        G = facing(gx + n[0] * 5.6, gz + n[1] * 5.6, *n)
        k.arch(stone, G, -5.6, 5.6, -1, 10.4, 0, 2.0, 5.6, -1, 1.6, 10, (0.5, 0.25), None, rear=True)
        for e in (-1, 1):
            for q in (3.2, 4.8):
                k.box(trim, (1.2, 1.4, 1.2), (e * q, -1, 0.6), G)
                giant(k, trim, G, e * q, 0.6, 0.4, 8.4, 0.4, 9)
            k.box(trim, (3.0, 1.2, 1.6), (e * 4.0, 8.4, 0.5), G)
            arc = [(e * 4.0 + 1.9 * math.cos(math.pi * j / 6), 10.6 + 1.3 * math.sin(math.pi * j / 6)) for j in range(7)]
            k.poly(trim, *[G(s, y, 0.9) for s, y in arc])
            statue(k, trim, G(e * 4.0, 11.4, 0.2), 2.6, math.atan2(n[1], n[0]), triangles=150)
        for y, t, d in ((9.6, 0.5, 1.4), (10.1, 0.5, 1.8)):
            ledge(k, trim, G, -5.8, 5.8, y, t, 0, d)
        k.box(trim, (3.2, 2.6, 0.5), (0, 8.2, 0.3), G)
        # the storey over it
        U = facing(gx + n[0] * 4.0, gz + n[1] * 4.0, *n)
        k.arch(stone, U, -3.0, 3.0, 10.4, 19.0, 0, 1.5, 15.4, 11.4, 0.9, 10, (0.4, 0.2), None, rear=True)
        rail(k, trim, U, -1.5, 1.5, 11.4, 1.1, -0.2, 0.5)
        for e in (-1, 1):
            giant(k, trim, U, e * 2.5, 0.5, 10.8, 18.2, 0.36, 9)
        for y, t, d in ((18.2, 0.5, 0.9), (18.7, 0.6, 1.3)):
            ledge(k, trim, U, -3.4, 3.4, y, t, 0, d)
        arc = [(2.3 * math.cos(math.pi * j / 8), 19.2 + 1.7 * math.sin(math.pi * j / 8)) for j in range(9)]
        k.poly(trim, *[U(s, y, 0.7) for s, y in arc])
        k.grid(trim, [[U(s, y, 0.7) for s, y in arc], [U(s, y, -1.6) for s, y in arc]], angle=40)
    for a in range(4):
        b = math.pi / 4 + a * math.pi / 2
        D = facing(gx + math.cos(b) * 4.1, gz + math.sin(b) * 4.1, math.cos(b), math.sin(b))
        wall(k, stone, D, -1.3, 1.3, 10.4, 19, 0, 3)
        urn(k, trim, D(0, 19.3, 0), 2.0, 6)
        statue(k, trim, D(0, 10.6, 2.2), 2.4, b, triangles=130)
    k.poly(old, *[(gx + a * 5.8, 10.5, gz + b * 5.8) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    onion = [(4.6, 19.2), (4.9, 20.2), (4.9, 21.6), (4.4, 23.2), (3.3, 24.8), (2.2, 25.8), (1.6, 26.6), (1.5, 27.2)]
    k.turned(crown, onion, 24, (gx, 0, gz), angle=45)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(gold, [(gx + math.cos(a) * (r + 0.04), y, gz + math.sin(a) * (r + 0.04)) for r, y in onion], 0.13, 4, caps=False)
        G = around(TAU * i / 8, 4.93, 0, gx, gz)
        k.poly(gold, *[G(0.7 * math.cos(TAU * j / 10), 21.2 + 0.95 * math.sin(TAU * j / 10), 0.03) for j in range(10)])
        k.poly(crown, *[G(0.45 * math.cos(TAU * j / 10), 21.2 + 0.7 * math.sin(TAU * j / 10), 0.06) for j in range(10)])
    k.turned(gold, [(1.7, 27.0), (1.9, 27.4), (1.7, 27.8)], 12, (gx, 0, gz))
    for a in range(4):      # (eagles, wings up)
        b = a * math.pi / 2 + math.pi / 4
        G = around(b, 1.5, 0, gx, gz)
        k.ball(gold, 0.42, G(0, 28.6, 0.2), (0.8, 1.7, 0.8), 6, 5)
        k.ball(gold, 0.22, G(0, 29.6, 0.4), segs=6, rings=4)
        for e in (-1, 1):
            k.poly(gold, G(e * 0.2, 28.3, 0.1), G(e * 1.0, 28.9, 0), G(e * 0.9, 30.0, 0), G(e * 0.3, 29.3, 0.1))
            k.poly(gold, G(e * 0.3, 29.3, 0.08), G(e * 0.9, 30.0, -0.02), G(e * 1.0, 28.9, -0.02), G(e * 0.2, 28.3, 0.08))
    k.turned(gold, [(1.2, 30.0), (1.4, 30.3), (1.35, 30.8), (1.0, 30.9), (1.3, 31.8), (0.9, 32.6), (0.15, 32.9), (0.4, 33.3), (0.1, 33.7)], 12, (gx, 0, gz), angle=40)
    # --- the pavilions at the two ends: the Wall Pavilion ( +x ), Hercules on it with the world; the Carillon ( -x ), with its porcelain bells
    for e, px, pz in ((1, 103.5, -5.6), (-1, -103.0, -9.0)):
        F = facing(px - e * 5.0, pz, -e, 0)
        H = 7.6 if e > 0 else 8.2
        for j, s in enumerate((-H * 0.66, 0, H * 0.66)):
            w = H / 3
            d = 1.2 if j == 1 else 0
            G = off(F, d)
            k.arch(stone, G, s - w, s + w, -1, 9.0, s, 1.5, 5.6, -1, 2.2, 10, (0.4, 0.2), None if e > 0 else dark, inside=trim)
            k.arch(stone, G, s - w, s + w, 9.0, 18.4, s, 1.5, 14.6, 10.4, 0.6, 10, (0.45, 0.25), dark)
            for y, t in ((10.4, 5.6), (13.0, 0.12), (14.8, 0.12)):
                k.box(green, (0.12 if t > 1 else 3.0, t, 0.08), (s, y, d - 0.5), F)
            rail(k, trim, G, s - 1.5, s + 1.5, 10.4, 1.0, 0.3, 0.6)
            k.ball(trim, 0.9, G(s, 17.2, 0.3), (1.2, 0.9, 0.7), 8, 5)
        # herms holding the gallery up, four and four
        for s in (-H + 0.4, -H * 0.36, H * 0.36, H - 0.4):
            for y0, y1 in ((0, 8.4), (9.8, 17.8)):
                k.turned(trim, [(0.32, 0), (0.42, (y1 - y0) * 0.5), (0.3, (y1 - y0) * 0.52)], 6, F(s, y0, 1.6), angle=30)
                statue(k, trim, F(s, mix(y0, y1, 0.42), 1.6), (y1 - y0) * 0.52, math.atan2(0, -e), triangles=150)
                k.box(trim, (1.3, 0.6, 2.0), (s, y1 - 0.3, 1.2), F)
        for y, t, d in ((8.6, 0.6, 2.0), (9.2, 0.5, 2.4), (18.0, 0.5, 1.9), (18.5, 0.6, 2.5)):
            ledge(k, trim, F, -H - 0.3, H + 0.3, y, t, 0, d)
        B = facing(px + e * 4.0, pz, e, 0)
        wall(k, stone, B, -H, H, -2, 18.6, 0, 4)
        for s in (-H * 0.66, 0, H * 0.66):
            hoop(k, trim, dark, B, s, 10.4, 16.4, 1.5, 0.4, 8)
            hoop(k, trim, dark, B, s, 0.6, 7.0, 1.5, 0.4, 8)
        ledge(k, trim, B, -H - 0.5, H + 0.5, 18.2, 0.8, 0, 0.9)
        for q in (-1, 1):
            S = facing(px - e * 0.5, pz + q * H, 0, q)
            wall(k, stone, S, -4.5, 4.5, -2, 18.6, 0, 4)
            hoop(k, trim, dark, S, 0, 10.4, 16.4, 1.5, 0.4, 8)
            ledge(k, trim, S, -4.9, 4.9, 18.2, 0.8, 0, 0.9)
        ring = [(px - 4.9, pz - H), (px + 4.9, pz - H), (px + 4.9, pz + H), (px - 4.9, pz + H)]
        k.grid(copper, [[(x, y, z) for x, z in inward(ring, d)] for d, y in ((-0.3, 19.0), (0.5, 21.4), (1.8, 23.2), (3.4, 24.0))], True, 25)
        k.poly(copper, *[(x, 24.0, z) for x, z in inward(ring, 3.4)])
        # the great cartouche over its front: arms and a crown, or a clock among bells
        C = off(F, 1.6)
        arc = [(4.2 * math.cos(math.pi * j / 10), 19.0 + 4.6 * math.sin(math.pi * j / 10) ** 0.8) for j in range(11)]
        k.poly(trim, *[C(s, y, 0) for s, y in arc])
        k.grid(trim, [[C(s * a, 19 + (y - 19) * a, d) for s, y in arc] for a, d in ((0.8, 0), (0.8, 0.5), (1.05, 0.5), (1.05, -3.0))], angle=35)
        if e > 0:
            k.ball(trim, 1.5, C(0, 20.9, 0.3), (0.9, 1.0, 0.4), 10, 6)
            k.turned(trim, [(1.2, 0), (1.3, 0.6), (0.8, 1.2)], 8, C(0, 22.6, 0.4))
            statue(k, trim, (px, 24.0, pz), 4.4, math.pi, triangles=300)
            k.ball(trim, 1.15, (px, 29.0, pz), segs=12, rings=8)
        else:
            clockface(k, blue, trim, gold, off(C, 0.5), 20.9, 1.3, 0.06)
            for i in range(9):
                t = math.pi * (i + 0.5) / 9
                p = C(2.9 * math.cos(t), 19.6 + 3.2 * math.sin(t) ** 0.8, 0.8)
                k.turned(white, [(0.26, 0), (0.2, 0.18), (0.14, 0.4), (0.03, 0.46)], 8, p, angle=50)
            urn(k, trim, C(0, 23.6, 0), 3.2, 8)
        for s in (-H, -H * 0.55, H * 0.55, H):
            k.box(trim, (0.9, 1.0, 0.9), (s, 19.0, 1.2), F)
            statue(k, trim, F(s, 20.0, 1.2), 2.8, math.atan2(0, -e), triangles=150)
        # steps up to it
        for i in range(4):
            k.box(trim, (2 * H + 1.2 * (4 - i), 0.24, 1.0 * (4 - i)), (0, 0.24 * i - 0.1, 1.4 + 0.5 * (4 - i)), F)
    # --- Semper's gallery: rough stone below, arched windows over it, a gate like a triumphal arch in the middle under a low dome
    for z, e in ((81.6, 1), (54.0, -1)):
        G0 = facing(1.0, z, 0, e)
        for s0, s1 in ((-63.5, -9), (9, 63.5)):
            n = round((s1 - s0) / 4.95)
            for i in range(n):
                a, b = mix(s0, s1, i / n), mix(s0, s1, (i + 1) / n)
                s = (a + b) / 2
                wall(k, old, G0, a, b, -2, 8.6, 0.2, 5)
                hoop(k, trim, dark, off(G0, 0.2), s, 1.0, 6.4, 1.25, 0.35, 7)
                k.arch(stone, G0, a, b, 9.4, 18.6, s, 1.45, 14.8, 10.6, 0.7, 8, (0.35, 0.15), dark)
                k.box(green, (0.12, 5.4, 0.08), (s, 10.6, -0.6), G0)
                pil(k, trim, G0, a, 9.6, 18.6, 0.8, 0.4)
                pane(k, trim, dark, G0, s, 20.6, 0.9, 1.7, 0.25, 0, False)
                urn(k, trim, G0(a, 24.2, 0.1), 1.7, 5)
            wall(k, stone, G0, s0, s1, 18.6, 23.4, 0, 5)
            for y, t, d in ((8.6, 0.8, 0.8), (18.6, 0.6, 0.5), (19.2, 0.5, 0.9), (22.8, 0.6, 0.7), (23.4, 0.6, 1.1)):
                ledge(k, trim, G0, s0, s1, y, t, 0, d)
        G = off(G0, 1.4)
        k.arch(stone, G, -9.4, 9.4, -1, 19.0, 0, 2.7, 7.4, -1, 5.0, 12, (0.7, 0.3), None, inside=trim)
        for q in (-6.2, 6.2):
            hoop(k, trim, dark, G, q, 1.0, 6.6, 1.2, 0.35, 8)
            hoop(k, trim, dark, G, q, 11.4, 17.0, 1.2, 0.35, 8)
        hoop(k, trim, dark, G, 0, 13.0, 18.0, 1.5, 0.4, 8)
        for q in (-8.4, -4.2, 4.2, 8.4):
            k.box(trim, (1.5, 2.0, 1.5), (q, -1, 0.7), G)
            giant(k, trim, G, q, 0.8, 1.0, 11.0, 0.5, 10)
            giant(k, trim, G, q, 0.6, 12.0, 18.4, 0.36, 9)
            statue(k, trim, G(q, 24.6, 0.4), 2.8, math.atan2(e, 0), triangles=150)
        for y, t, d in ((11.0, 0.9, 1.6), (18.6, 0.7, 1.2), (23.6, 0.9, 1.4)):
            ledge(k, trim, G, -9.7, 9.7, y, t, 0, d)
        wall(k, stone, G, -9.4, 9.4, 19, 24, 0, 4)
        for q in (-1, 1):
            S = facing(1.0 + q * 9.4, z + e * 0.0, q, 0)
            wall(k, stone, S, -1.6, 1.6, -1, 24, 0, 4)
    for e in (-1, 1):
        S = facing(1.0 + e * 63.5, 67.8, e, 0)
        wall(k, stone, S, -13.8, 13.8, -2, 23.4, 0, 4.6)
        for y, t, d in ((8.6, 0.8, 0.8), (18.6, 0.6, 0.5), (19.2, 0.5, 0.9), (23.4, 0.6, 1.1)):
            ledge(k, trim, S, -14, 14, y, t, 0, d)
        for s in spread(-13, 13, 5):
            hoop(k, trim, dark, S, s, 1.0, 6.4, 1.25, 0.35, 7)
            hoop(k, trim, dark, S, s, 10.6, 16.6, 1.45, 0.35, 7)
    k.grid(slate, [[(x, y, z) for x, z in inward([(-62.5, 54), (64.5, 54), (64.5, 81.6), (-62.5, 81.6)], d)] for d, y in ((0, 24), (1.0, 24.1), (8, 27.6), (9, 27.8))], True, 20)
    k.poly(slate, *[(x, 27.8, z) for x, z in inward([(-62.5, 54), (64.5, 54), (64.5, 81.6), (-62.5, 81.6)], 9)])
    c = (1.0, 0, 67.8)
    k.turned(stone, [(9.6, 23.5), (9.6, 29.6), (10.4, 30.0), (10.4, 30.8), (9.4, 31.0)], 8, c, turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, 8.88, 0, 1.0, 67.8)
        hoop(k, trim, dark, G, 0, 25.4, 29.0, 1.1, 0.3, 7)
    k.turned(copper, [(9.3 * math.cos(t), 30.9 + 4.6 * math.sin(t)) for t in [math.radians(a) for a in (0, 14, 30, 48, 68)]] + [(1.8, 35.4), (1.8, 36.4), (0.2, 37.4)], 16, c, angle=35)
    # --- the court: lawns, sand walks, four round pools with a jet's basin
    k.poly(sand, (-52, 0.03, -65.5), (54, 0.03, -65.5), (54, 0.03, 53.5), (-52, 0.03, 53.5))
    for e in (-1, 1):
        k.poly(sand, *[(e * x + (1 if e > 0 else 0), 0.03, z - 6) for x, z in ((53, -22), (86, -22), (97, -12), (98, 0), (97, 12), (86, 22), (53, 22))][::e])
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = 1 + a * 25.5, -6 + b * 23.0
            ring = [(x + math.cos(TAU * i / 24) * 21, z + math.sin(TAU * i / 24) * 19) for i in range(24)]
            ring = [(clamp(p, x - 18, x + 18), clamp(q, z - 16, z + 16)) for p, q in ring]
            k.poly(lawn, *[(p, 0.1, q) for p, q in ring])
            k.turned(sand, [(9.4, 0.12), (8.2, 0.13)], 24, (x, 0, z))
            k.turned(trim, [(8.2, 0.0), (8.2, 0.5), (7.4, 0.55), (7.4, 0.25)], 24, (x, 0, z), angle=30)
            k.turned(water, [(7.4, 0.34), (0.05, 0.34)], 24, (x, 0, z))
            k.turned(trim, [(0.9, 0.2), (0.4, 0.8), (1.3, 1.3), (0.1, 1.4)], 8, (x, 0, z), angle=40)
            k.turned(white, [(0.12, 1.3), (0.2, 3.2), (0.42, 4.6), (0.06, 5.2)], 6, (x, 0, z), angle=60)
    # the moat's wall, and the bridge to the gate
    wall(k, old, facing(1, -76.0, 0, -1), -63, 60, -6, 0.6, 0, 6)
    k.box(old, (5.4, 0.7, 36), (1.6, -0.6, -92))
    for e in (-1, 1):
        k.box(old, (0.35, 1.1, 36), (1.6 + e * 2.6, 0.1, -92))
    return k.node("zwinger", 5.0, 0.45, 8)


# ------------------------------------------------------------------------ the court church
def hofkirche():
    # The Catholic Cathedral: its tower ( +x ) by the bridge over the Elbe, an oval nave over a wider oval, seventy-eight saints along both edges.
    k = Kit()
    stone, trim = mat("hk_stone", 0xC4AC82, 0.93), mat("hk_trim", 0xD9C49A, 0.9)
    old, pale = mat("hk_old", 0x8D7A5A, 0.95), mat("hk_pale", 0xE0D3B4, 0.88)
    dark, bar = mat("hk_dark", 0x2C343B, 0.35, 0.22), mat("hk_bar", 0xE5DFD0, 0.8)
    copper, gold = mat("hk_copper", 0x6E9384, 0.7, 0.12), mat("hk_gold", 0xDDB24A, 0.35, 0.5)

    def oval(hx, hz, r, n=8, cx=-4.0):
        """Two half circles and a straight between, r m deep at the ends."""
        out = [(cx + hx - r + r * math.cos(t), hz * math.sin(t)) for t in [mix(-math.pi / 2, math.pi / 2, i / n) for i in range(n + 1)]]
        return out + [(2 * cx - x, -z) for x, z in out]

    def storey(ring, y0, y1, y2, w, saints, m=stone, back=1):
        for i, (G, h) in enumerate(edges(ring)):
            n = max(1, round(2 * h / 6.4))
            wall(k, m, G, -h, h, y0, y2, 0, 4)
            for j in range(n):
                s = -h + 2 * h * (j + 0.5) / n
                gap = 2 * h / n
                if gap > 3.4:
                    barred(k, trim, dark, bar, G, s, y1, y1 + w, 1.3, 0.35, True, 2)
                    if y1 > 8 and back:
                        pane(k, trim, dark, G, s, y0 + 5.0, 1.0, 1.9, 0.3)
                pil(k, trim, G, s - gap / 2, max(0, y0 + 1), y2 - 1.8, 0.85, 0.4)
                p = G(s - gap / 2, y2 + 1.6, 0.2)
                k.box(trim, (1.0, 1.5, 1.0), (s - gap / 2, y2 + 0.2, 0.2), G)
                q0, q1 = G(0, 0, 0), G(0, 0, 1)
                statue(k, pale if i % 3 else old, p, saints, math.atan2(q1[2] - q0[2], q1[0] - q0[0]), triangles=130)
                for u in (0.25, 0.5, 0.75):
                    upright(k, trim, G, s - gap / 2 + gap * u, y2 + 0.2, y2 + 1.15, 0.34, 0, 0.35)
            for y, t, d in ((y2 - 1.8, 0.5, 0.35), (y2 - 0.7, 0.5, 0.7), (y2 - 0.2, 0.5, 1.2)):
                ledge(k, trim, G, -h - 0.2, h + 0.2, y, t, 0, d)
            k.box(trim, (2 * h + 0.3, 0.26, 0.6), (0, y2 + 1.1, 0.2), G)

    low, high = oval(42, 26, 22), oval(34, 14, 14)
    storey(low, -2, 8.0, 18.6, 6.6, 3.4)
    k.grid(copper, [[(x, 18.7, z) for x, z in inward(low, 0.3)], [(x, 21.4, z) for x, z in inward(oval(35, 16, 15), 0)]], True, 25)
    storey(high, 18.6, 23.0, 33.0, 6.0, 3.2, back=0)
    k.grid(copper, [[(x, y, z) for x, z in inward(high, d)] for d, y in ((0.2, 33.2), (2.5, 35.4), (6, 37.6), (10.5, 39.2))], True, 30)
    k.poly(copper, *[(x, 39.2, z) for x, z in inward(high, 10.5)])
    # four chapels at the corners, bowed out of the outer wall
    for a in (-1, 1):
        for b in (-1, 1):
            c = (-4 + a * 24, 0, b * 21)
            k.turned(stone, [(8.0, -2), (8.0, 5), (8.0, 10), (8.0, 16.6), (8.8, 17.2), (8.9, 18.0), (7.8, 18.2)], 20, c, angle=30)
            k.turned(copper, [(8.2, 18.2), (6, 20.6), (2.2, 21.8), (0.1, 22.2)], 20, c, angle=30)
            for i in range(3):
                t = math.atan2(b, a * 0.35) + (i - 1) * 0.8
                G = around(t, 7.95, 0, c[0], c[2])
                barred(k, trim, dark, bar, G, 0, 7.6, 14.0, 1.2, 0.35, True, 2)
                for e in (-1, 1):
                    pil(k, trim, G, e * 2.4, 0.4, 16.4, 0.8, 0.45)
    # --- the tower: pierced all through, storey on storey, columns at its corners, an onion
    tx = 39.0
    c = (tx, 0, 0)
    cube(k, stone, tx - 7, tx + 7.6, -8, 8, -2, 19.4, 4)
    for nm, G, h in onto(tx - 7, tx + 7.6, -8, 8):
        for e in (-1, 1):
            giant(k, trim, G, e * (h - 1.2), 0.6, 1.4, 16.6, 0.62, 10)
            giant(k, trim, G, e * (h - 3.2), 0.6, 1.4, 16.6, 0.62, 10)
        for y, t, d in ((-2, 3.4, 1.4), (16.6, 0.9, 1.4), (17.6, 0.7, 1.0), (18.4, 0.8, 1.9)):
            ledge(k, trim, G, -h - 0.6, h + 0.6, y, t, 0, d)
        hoop(k, trim, dark, G, 0, 0.4, 7.4, 1.6, 0.5, 8)
        barred(k, trim, dark, bar, G, 0, 9.4, 15.4, 1.5, 0.4)
        k.poly(trim, G(-4.6, 19.2, 0.9), G(4.6, 19.2, 0.9), G(0, 22.4, 0.9))
        k.poly(trim, G(-4.6, 19.2, 0.9), G(0, 22.4, 0.9), G(0, 22.4, -2), G(-4.6, 19.2, -2))
        k.poly(trim, G(4.6, 19.2, 0.9), G(0, 22.4, 0.9), G(0, 22.4, -2), G(4.6, 19.2, -2))
    for y0, y1, w in ((19.4, 34.4, 6.0), (35.6, 49.0, 5.1), (50.2, 61.4, 4.2)):
        for a in range(4):
            n = ((0, 1), (1, 0), (0, -1), (-1, 0))[a]
            G = facing(tx + n[0] * w, n[1] * w, *n)
            k.arch(stone, G, -w, w, y0, y1, 0, w * 0.36, mix(y0, y1, 0.62), y0 + 1.6, 1.3, 10, (0.45, 0.2), None, rear=True)
            rail(k, trim, G, -w * 0.36, w * 0.36, y0 + 1.6, 1.1, -0.3, 0.6)
            for e in (-1, 1):
                giant(k, trim, G, e * (w - 0.5), 0.55, y0 + 0.6, y1 - 1.0, 0.48, 9)
                giant(k, trim, G, e * (w - 2.0), 0.55, y0 + 0.6, y1 - 1.0, 0.48, 9)
                k.box(trim, (3.0, 1.0, 1.5), (e * (w - 1.2), y1 - 1.0, 0.4), G)
                statue(k, pale, G(e * (w + 0.2), y1 + 1.4, 0.3), 3.2, math.atan2(n[1], n[0]), triangles=130)
                k.box(trim, (1.2, 1.4, 1.2), (e * (w + 0.2), y1, 0.3), G)
            for y, t, d in ((y1 - 0.3, 0.6, 1.2), (y1 + 0.3, 0.6, 1.7)):
                ledge(k, trim, G, -w - d, w + d, y, t, 0, d)
            if y0 > 30 and y0 < 40:
                clockface(k, dark, trim, gold, off(G, 0.3), y1 - 2.6, 1.3, 0.06)
        k.poly(old, *[(tx + a * w, y1 + 0.6, b * w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.turned(old, [(w * 0.42, y0), (w * 0.42, y1)], 4, c, turn=math.pi / 4, angle=20)
    k.turned(stone, [(4.4, 62.0), (4.4, 64.6), (4.9, 65.0), (4.9, 65.6), (4.3, 65.9)], 8, c, turn=math.pi / 8, angle=20)
    k.turned(copper, [(4.3, 65.8), (4.7, 67.0), (4.6, 68.6), (3.6, 70.6), (2.2, 72.0), (1.7, 73.0)], 16, c, angle=45)
    for i in range(6):
        G = around(TAU * i / 6, 1.35, 0, tx, 0)
        k.box(trim, (0.5, 3.6, 0.5), (0, 73.0, 0), G)
    k.turned(copper, [(1.9, 76.4), (2.1, 77.0), (1.6, 78.2), (0.8, 79.2), (0.3, 80.6), (0.1, 82.0)], 12, c, angle=45)
    k.turned(gold, [(0.1, 81.8), (0.5, 82.4), (0.1, 83.0)], 8, c)
    k.box(gold, (0.14, 2.6, 0.14), (tx, 82.8, 0))
    k.box(gold, (0.14, 0.16, 1.4), (tx, 84.4, 0))
    return k.node("hofkirche-dresden", 6.0, 0.42, 12)


BUILD = {"frauenkirche-dresden": frauenkirche, "semperoper": semperoper, "zwinger": zwinger, "hofkirche-dresden": hofkirche}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
