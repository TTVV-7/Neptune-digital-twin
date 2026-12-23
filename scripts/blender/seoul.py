"""Seoul's best-known buildings for City Drive, one file each (dubai.py says how these are read and packed):

    ~/bl/bin/python scripts/blender/seoul.py OUT_DIR [id ...]

Each is worked from its own footprint on the open map (metres, y up, +x along the heading icon-places.js gives it, +z to
the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, mix, table  # noqa: E402
from singapore import classical  # noqa: E402
from tokyo import SIDES, brackets, facing, gabled, hall, skirt  # noqa: E402
from towers import banded, ccw, cut, dome, fins, out_of, oval, prism, rounded, walls  # noqa: E402
from vancouver import glass, oblong  # noqa: E402


# ------------------------------------------------------------------ gates and palaces

def paint():
    """Dancheong: red posts, green brackets and rafters, dark tiles with white plaster along their ridges."""
    return dict(red=mat("se_red", 0x8E3A2C, 0.75), green=mat("se_green", 0x3B7F6C, 0.7), white=mat("se_plaster", 0xE6E0D2, 0.9), dark=mat("se_dark", 0x2A211C, 0.85),
                tile=mat("se_tile", 0x4B5053, 0.65, 0.1), ridge=mat("se_ridge", 0xD5D2C8, 0.9), stone=mat("se_stone", 0xC6BEAF, 0.95), joint=mat("se_joint", 0xA59D8E, 0.95), blue=mat("se_bluegreen", 0x3E6E8C, 0.7))


def pavilion(k, p, a, b, y, nx, nz, storeys, eaves=3.2, tall=3.6, rise=0.5, r=0.32, at=(0, 0), hip=False, lift=1.1, tile=None):
    """A palace hall: storeys of posts and lattice doors, each under its own roof, the last a great hip-and-gable ( or a hip )."""
    tile = tile or p["tile"]
    for i in range(storeys):
        last = i == storeys - 1
        q = 1.7 * i
        A, B = a - q, b - q
        hall(k, p["red"], p["white"], p["dark"], A, B, y, y + tall, nx, nz, at=at, r=r, lattice=p["green"])
        brackets(k, p["green"], p["red"], A, B, y + tall, at=at, step=1.7, out=1.4, high=1.1)
        e = y + tall + 1.0
        if last:
            high = (A + eaves) * rise
            if hip:
                skirt(k, tile, p["green"], A + eaves, B + eaves, 0.35, B * 0.62, e, e + high * 1.45, at=at, lift=lift, rows=6, thick=0.45)
                k.box(p["ridge"], (0.7, 0.9, B * 1.24 + 0.8), (at[0], e + high * 1.45 - 0.2, at[1]))
                top = e + high * 1.45
            else:
                skirt(k, tile, p["green"], A + eaves, B + eaves, A * 0.6, B * 0.9, e, e + high * 0.62, at=at, lift=lift, rows=5, thick=0.45)
                gabled(k, tile, p["red"], p["ridge"], A * 0.6, B * 0.9, e + high * 0.62, A * 0.62, at=at, rows=4, over=0.7)
                top = e + high * 0.62 + A * 0.62
                k.box(p["ridge"], (0.75, 0.75, 2 * B * 0.9 + 1.2), (at[0], top - 0.1, at[1]))
            for s in (-1, 1):
                k.pipe(p["ridge"], [(at[0], top, at[1] + s * (B * (0.62 if hip else 0.9))), (at[0], top + 1.5, at[1] + s * (B * (0.62 if hip else 0.9) + 0.25))], [0.5, 0.2], 5)
        else:
            skirt(k, tile, p["green"], A + eaves, B + eaves, A - 1.6, B - 1.6, e, e + (eaves + 1.6) * 0.52, at=at, lift=lift * 0.8, rows=4, thick=0.42)
            y = e + (eaves + 1.6) * 0.46
            tall *= 0.62
    return k


def rampart(k, p, a, b, high, ways, batter=0.96):
    """A gate's stone foot, the ways through it along x ( each its middle, half its width, where its arch springs ), a parapet round its top."""
    for s in (-1, 1):
        F = Frame((s * a, 0, 0), (0, -s), (s, 0))
        ed = [-b] + [(p0[0] + p1[0]) / 2 for p0, p1 in zip(ways, ways[1:])] + [b]
        for (m, h, sp), z0, z1 in zip(ways, ed, ed[1:]):
            q0, q1 = sorted((-s * z0, -s * z1))
            k.arch(p["stone"], F, q0, q1, 0, high, -s * m, h, sp, None, a, 12, (0.55, 0.16))
        for i in range(1, int(high / 0.95)):
            y = i * 0.95
            for m0, m1 in zip([-b] + [m + h for m, h, _ in ways], [m - h for m, h, _ in ways] + [b]):
                w = m1 - m0 - 1.3
                if w > 0.8:
                    k.box(p["joint"], (w, 0.07, 0.03), (-s * (m0 + m1) / 2, y, 0.01), F)
        for e in (-1, 1):
            G = Frame((0, 0, e * b), (-e, 0), (0, e))
            if s > 0:
                k.poly(p["stone"], G(-a, 0), G(a, 0), G(a, high), G(-a, high))
    k.poly(p["stone"], (-a, high, -b), (-a, high, b), (a, high, b), (a, high, -b))
    k.box(p["joint"], (2 * a + 0.5, 0.4, 2 * b + 0.5), (0, high - 0.1, 0))
    for x, z, w, l in ((a - 0.25, 0, 0.5, 2 * b), (-a + 0.25, 0, 0.5, 2 * b), (0, b - 0.25, 2 * a, 0.5), (0, -b + 0.25, 2 * a, 0.5)):
        k.box(p["stone"], (w, 1.2, l), (x, high + 0.3, z))
        k.box(p["tile"], (w + 0.4, 0.22, l + 0.1), (x, high + 1.5, z))


def gwanghwamun():
    # The palace's front gate: a long foot of granite with three arches, two roofs over it. ( The square and the avenue at -x. )
    k = Kit()
    p = paint()
    rampart(k, p, 6.6, 16.6, 6.6, [(-9.0, 2.1, 2.7), (0, 2.7, 2.9), (9.0, 2.1, 2.7)])
    pavilion(k, p, 4.0, 11.8, 6.6, 2, 3, 2, eaves=2.7, tall=3.3, rise=0.42, r=0.34)
    # The palace wall going off either side.
    for s in (-1, 1):
        k.box(p["stone"], (1.2, 4.4, 8.4), (0, 0, s * 20.7))
        k.box(p["tile"], (2.4, 0.6, 8.4), (0, 4.4, s * 20.7), taper=0.4)
    board = mat("se_board", 0x1D1B1A, 0.6)
    k.box(board, (0.2, 1.5, 4.2), (-5.4, 13.0, 0))
    gold = mat("se_gold", 0xC9A24A, 0.35, 0.7)
    for i in (-1, 0, 1):
        k.box(gold, (0.06, 0.9, 0.8), (-5.53, 13.3, i * 1.25))
    # The two haetae out in front.
    for s in (-1, 1):
        x, z = -8.6, s * 14.0
        k.box(p["stone"], (2.6, 1.6, 1.8), (x, 0, z))
        k.ball(p["stone"], 0.85, (x + 0.3, 2.4, z), (1.25, 1.0, 0.8), 10, 8)
        k.ball(p["stone"], 0.62, (x - 0.65, 3.3, z), (1.0, 1.0, 0.95), 10, 8)
        for e in (-0.4, 0.4):
            k.pipe(p["stone"], [(x - 0.75, 1.6, z + e), (x - 0.6, 2.7, z + e)], 0.24, 6)
    return k.node("gwanghwamun", 5.0, 0.45, 14)


def geunjeongjeon():
    # The throne hall: two storeys of roof on two terraces of stone with carved rails, a stair up the middle at the front ( -x ).
    k = Kit()
    p = paint()
    for a, b, y0 in ((18.6, 22.6, 0), (15.0, 19.0, 1.5)):
        k.box(p["stone"], (2 * a, 1.5, 2 * b), (0, y0, 0))
        k.box(p["joint"], (2 * a + 0.4, 0.25, 2 * b + 0.4), (0, y0 + 1.25, 0))
        for ax, az in SIDES:
            half, far = (b, a) if ax else (a, b)
            F = facing(ax * (far - 0.3), az * (far - 0.3), ax, az)
            n = round(2 * half / 2.3)
            for i in range(n + 1):
                s = mix(-half + 0.3, half - 0.3, i / n)
                if abs(s) < 3.4:
                    continue
                k.box(p["stone"], (0.32, 1.25, 0.32), (s, y0 + 1.5, 0), F)
                k.ball(p["stone"], 0.24, F(s, y0 + 2.85, 0), (1, 1, 1), 6, 4)
            for e in (-1, 1):
                k.box(p["stone"], (half - 3.6, 0.2, 0.2), (e * (half + 3.4) / 2, y0 + 2.25, 0), F)
            for i in range(5):
                k.box(p["stone"], (6.0, 0.3 * (5 - i), 0.55), (0, y0, 0.55 + i * 0.5), F)
    pavilion(k, p, 10.5, 15.0, 3.0, 5, 5, 2, eaves=3.7, tall=6.0, rise=0.46, r=0.4, lift=1.6)
    return k.node("geunjeongjeon", 6.0, 0.42, 14)


def sungnyemun():
    # The Great South Gate ( Namdaemun ): one arch through a high stone foot, two hipped roofs, stubs of the city wall.
    k = Kit()
    p = paint()
    rampart(k, p, 8.6, 14.2, 7.9, [(0, 2.7, 3.6)])
    pavilion(k, p, 4.4, 9.6, 7.9, 2, 5, 2, eaves=3.0, tall=3.5, rise=0.46, r=0.32, hip=True, lift=1.3)
    for s in (-1, 1):
        k.box(p["stone"], (5.4, 5.6, 3.2), (0, 0, s * 15.7))
        for i in range(2):
            k.box(p["joint"], (0.8, 1.3, 1.1), (2.2, 5.6, s * (15.0 + i * 1.6)))
            k.box(p["joint"], (0.8, 1.3, 1.1), (-2.2, 5.6, s * (15.0 + i * 1.6)))
    k.box(mat("se_board", 0x1D1B1A, 0.6), (0.2, 3.2, 1.5), (-5.1, 13.0, 0))
    return k.node("sungnyemun", 5.0, 0.45, 14)


def heunginjimun():
    # The Great East Gate ( Dongdaemun ): one arch, two slim roofs, and a half-moon of wall thrown out in front of it to the east ( +x ).
    k = Kit()
    p = paint()
    m = k.mark()
    rampart(k, p, 6.6, 15.5, 6.8, [(0, 2.6, 3.0)])
    pavilion(k, p, 3.8, 9.8, 6.8, 2, 5, 2, eaves=2.6, tall=3.4, rise=0.46, r=0.3, hip=True, lift=1.2)
    k.bent(m, lambda x, y, z: (x - 14.0, y, z - 0.4))
    moon = ccw([(-7, 12.1), (3.1, 12.8), (7.8, 10.7), (12.3, 6.6), (15, 1.3), (15.4, -3.4), (13.4, -11.4), (10.3, -15.7), (5.8, -18.4), (6.5, -24.9), (13.2, -21.5), (16, -18.6), (20.1, -11.2), (21.7, -4.3), (20.2, 5.1), (16.8, 11.2), (10.7, 16), (5.5, 18.5), (-0.9, 19.3), (-9.3, 18.3)])
    prism(k, p["stone"], moon, 0, 6.0)
    for y in (1, 2, 3, 4, 5):
        o = out_of(moon, 0.03)
        k.grid(p["joint"], [[(x, y + d, z) for x, z in o] for d in (0, 0.08)], True)
    rim = [(6.5, -24.9), (13.2, -21.5), (16, -18.6), (20.1, -11.2), (21.7, -4.3), (20.2, 5.1), (16.8, 11.2), (10.7, 16), (5.5, 18.5), (-0.9, 19.3), (-8.3, 18.4)]
    for (x0, z0), (x1, z1) in zip(rim, rim[1:]):
        w = math.dist((x0, z0), (x1, z1))
        t = ((x1 - x0) / w, (z1 - z0) / w)
        F = Frame(((x0 + x1) / 2, 0, (z0 + z1) / 2), t, (t[1], -t[0]))
        n = max(1, round(w / 2.6))
        for i in range(n):
            k.box(p["joint"], (w / n - 0.5, 1.5, 0.6), (mix(-w / 2, w / 2, (i + 0.5) / n), 6.0, -0.35), F)
            k.box(p["tile"], (w / n - 0.4, 0.2, 0.85), (mix(-w / 2, w / 2, (i + 0.5) / n), 7.5, -0.35), F)
    for s in (-1, 1):
        k.box(p["stone"], (8.5, 5.6, 9.8), (-14, 0, -0.4 + s * 20.6))
        for x in (-18, -10.2):
            for i in range(3):
                k.box(p["joint"], (0.6, 1.4, 2.5), (x, 5.6, -0.4 + s * (17.4 + i * 3.1)))
    return k.node("heunginjimun", 5.0, 0.45, 14)


def blue_house():
    # The Blue House: a wide hall of white granite under a great hip-and-gable roof of blue tiles, a smaller one on either hand. ( Front +z. )
    k = Kit()
    p = paint()
    tile = mat("se_bluetile", 0x41707F, 0.45, 0.15)
    wall = mat("se_granite", 0xE6E2D8, 0.9)
    p["red"], p["green"], p["white"] = wall, mat("se_eave", 0xD8D0BE, 0.9), wall
    # ( Made facing +x, its ridge along z, then turned a quarter. )
    def house(a, b, y0, tall, eaves, n, x, z):
        k.box(p["stone"], (2 * a + 3, y0, 2 * b + 3), (x, 0, z))
        k.box(wall, (2 * a - 2.4, tall, 2 * b - 2.4), (x, y0, z))
        for ax, az in SIDES:
            half, far = (b, a) if ax else (a, b)
            F = facing(x + ax * far, z + az * far, ax, az)
            m = n if ax else max(3, round(n * a / b))
            for i in range(m + 1):
                k.pipe(wall, [F(mix(-half + 0.4, half - 0.4, i / m), y0, -0.4), F(mix(-half + 0.4, half - 0.4, i / m), y0 + tall, -0.4)], 0.42, 8)
            for i in range(m):
                k.box(p["dark"], (2 * half / m * 0.5, tall * 0.66, 0.1), (mix(-half + 0.4, half - 0.4, (i + 0.5) / m), y0 + 0.4, -1.15), F)
            k.box(wall, (2 * half, 0.9, 0.8), (0, y0 + tall - 0.9, -0.4), F)
        brackets(k, p["green"], wall, a, b, y0 + tall, at=(x, z), step=2.2, out=1.5, high=1.0)
        e = y0 + tall + 0.9
        h = (a + eaves) * 0.42
        skirt(k, tile, p["green"], a + eaves, b + eaves, a * 0.6, b * 0.88, e, e + h * 0.66, at=(x, z), lift=1.4, rows=5)
        gabled(k, tile, wall, p["ridge"], a * 0.6, b * 0.88, e + h * 0.66, a * 0.5, at=(x, z), rows=4, over=0.8)
    m = k.mark()
    house(14.5, 27.5, 2.4, 8.6, 4.4, 9, -13.5, 0)
    for s in (-1, 1):
        house(11.0, 10.4, 1.6, 5.2, 3.0, 4, 23.0, s * 43.8)
        k.box(wall, (9, 5.4, 6), (0, 0, s * 32))
        k.box(tile, (10.6, 1.2, 7), (0, 5.4, s * 32), taper=0.3)
    # The porch.
    for z in (-6, 6):
        for x in (5.5, 11):
            k.pipe(wall, [(x, 0, z), (x, 7.4, z)], 0.5, 8)
    skirt(k, tile, p["green"], 7.0, 9.4, 2.2, 4.6, 7.4, 10.4, at=(7, 0), lift=0.9, rows=4)
    k.bent(m, lambda x, y, z: (-z, y, x))
    return k.node("blue-house", 7.0, 0.45, 12)


# ------------------------------------------------------------------ towers

def lotte_world():
    # The tallest: 555 m, drawing in all the way like a brush, two seams open down its front and back to its split crown.
    k = Kit()
    pane = mat("lt_glass", 0xAFC3CC, 0.12, 0.55)
    skin = mat("lt_skin", 0xE4E9EA, 0.35, 0.35)
    dark = mat("lt_dark", 0x55636B, 0.5, 0.2)
    half = lambda y: table([(0, 35.0), (60, 34.4), (200, 30.5), (350, 25.0), (480, 18.4), (555, 13.6)], y)[0]  # noqa: E731
    plan = lambda y: rounded(half(y), half(y), half(y) * 0.42, 5)  # noqa: E731
    banded(k, skin, pane, plan, 0, 492, 9.2, 0.13, 0.1, dark, 40)
    fins(k, skin, lambda y: rounded(half(y), half(y), half(y) * 0.42, 5), 0, 492, 4.6, 0.3, 0.45, 9)
    # Its seams, wider toward the top.
    ys = [0, 40, 90, 150, 220, 300, 380, 440, 492]
    for s in (-1, 1):
        for e in (-1, 1):
            k.pipe(skin, [(s * (half(y) + 0.25), y, e * mix(1.6, 3.6, y / 492)) for y in ys], 0.5, 5, caps=False)
        k.grid(dark, [[(s * (half(y) + 0.15), y, -mix(1.6, 3.6, y / 492)), (s * (half(y) + 0.15), y, mix(1.6, 3.6, y / 492))] for y in ys], False)
    # The crown: two hands of glass, highest at their outsides.
    k.box(dark, (26, 9, 26), (0, 492, 0))
    for e in (-1, 1):
        rows = []
        for i in range(8):
            t = i / 7
            row = []
            for x, z in plan(492):
                if e * z < 3.4:
                    continue
                top = 512 + 43 * min(1, abs(z) / half(492)) ** 0.7
                y = mix(492, top, t)
                q = half(y) / half(492)
                row.append((x * q, y, z * q))
            rows.append(row)
        k.grid(pane, rows, False, 40)
        for j in range(0, len(rows[0])):
            k.pipe(skin, [r[j] for r in rows], 0.4, 4, caps=False)
        k.pipe(skin, rows[-1], 0.55, 5)
        for r in rows[1:-1]:
            k.pipe(skin, r, 0.22, 4, caps=False)
    k.box(skin, (70, 1.2, 70), (0, 11, 0))
    return k.node("lotte-world-tower", 14.0, 0.55, 8)


def n_seoul_tower():
    # The needle on Namsan: a round white shaft, a drum of lookouts like stacked rings, a mast in bands.
    k = Kit()
    shaft = mat("ns_shaft", 0xDAD8D2, 0.8)
    band = mat("ns_band", 0xB9BCBC, 0.5, 0.2)
    pane = glass(0x4A6472)
    steel = mat("ns_steel", 0xE9EAE8, 0.45, 0.2)
    red = mat("ns_red", 0xC2412E, 0.6)
    pod = ccw(oval(29, 26, 28, 2.6))
    banded(k, shaft, pane, pod, 0, 12, 4, 0.4, 0.5, None, 40, 0.8)
    banded(k, shaft, pane, ccw(oval(17, 17, 24)), 12, 20, 4, 0.36, 0.4, None, 40, 0.6)
    k.turned(shaft, [(6.8, 12), (5.2, 26), (4.7, 60), (4.5, 108)], 24)
    for i in range(8):
        a = TAU * i / 8
        k.pipe(band, [(math.cos(a) * 5.4, 24, math.sin(a) * 5.4), (math.cos(a) * 4.7, 106, math.sin(a) * 4.7)], 0.3, 4, caps=False)
    rings = [(5.0, 105), (8.2, 108.5), (9.4, 109.5)]
    k.turned(shaft, rings, 32)
    y = 109.5
    for r, h in ((9.4, 4.2), (10.2, 4.2), (10.2, 4.2), (9.0, 4.0)):
        k.turned(steel, [(r - 0.4, y), (r + 0.4, y), (r + 0.4, y + 1.1), (r - 0.1, y + 1.2)], 36)
        k.turned(pane, [(r - 0.1, y + 1.2), (r - 0.1, y + h)], 36)
        for i in range(24):
            a = TAU * i / 24
            k.pipe(steel, [(math.cos(a) * r, y + 1.1, math.sin(a) * r), (math.cos(a) * r, y + h, math.sin(a) * r)], 0.12, 3, caps=False)
        y += h
    k.turned(steel, [(9.4, y), (9.4, y + 0.8), (6.0, y + 1.4), (6.0, y + 6), (6.8, y + 6.2), (6.8, y + 7.0), (3.4, y + 7.4), (3.2, y + 14), (4.6, y + 14.4), (4.6, y + 15.2), (0, y + 15.4)], 28)
    y += 15
    # The mast, in bands of red and white, a cage at its foot.
    seg = [(2.2, 14), (1.7, 14), (1.3, 13), (0.95, 13), (0.6, 12), (0.35, 12)]
    for i, (r, h) in enumerate(seg):
        m = red if i % 2 == 0 else steel
        for j in range(4):
            a = TAU * (j + 0.5) / 4
            q = seg[i + 1][0] if i + 1 < len(seg) else 0.15
            k.pipe(m, [(math.cos(a) * r, y, math.sin(a) * r), (math.cos(a) * q, y + h, math.sin(a) * q)], 0.2, 4, caps=False)
        for j in range(5):
            k.box(m, (r * 1.5, 0.18, r * 1.5), (0, y + h * j / 5, 0))
        k.pipe(m, [(0, y, 0), (0, y + h, 0)], r * 0.38, 6)
        y += h
    k.pipe(steel, [(0, y, 0), (0, 236.7, 0)], 0.14, 5, 0.05)
    return k.node("n-seoul-tower", 10.0, 0.5, 10)


def building_63():
    # The golden slab on the river: its faces folded down the middle, its ends sweeping out to the ground.
    k = Kit()
    gold = mat("63_glass", 0xB99663, 0.16, 0.6)
    seam = mat("63_seam", 0x94764A, 0.35, 0.55)
    stone = mat("63_stone", 0xC9B48F, 0.85)
    wide = lambda y: table([(0, 32.0), (14, 28.6), (40, 26.4), (110, 25.0), (240, 24.2)], y)[0]  # noqa: E731
    deep = lambda y: table([(0, 15.4), (40, 14.2), (240, 12.6)], y)[0]  # noqa: E731
    plan = lambda y: ccw([(wide(y), -deep(y) * 0.62), (wide(y), deep(y) * 0.62), (0, deep(y)), (-wide(y), deep(y) * 0.62), (-wide(y), -deep(y) * 0.62), (0, -deep(y))])  # noqa: E731
    banded(k, seam, gold, plan, 0, 240, 4, 0.1, 0.05, seam, 20)
    fins(k, seam, plan, 0, 240, 2.4, 0.14, 0.12, 6)
    for i in range(6):
        k.pipe(seam, [(plan(y)[i][0], y, plan(y)[i][1]) for y in (0, 14, 40, 110, 240)], 0.42, 5, caps=False)
    prism(k, gold, [(x * 0.86, z * 0.8) for x, z in plan(240)], 240, 247, seam)
    prism(k, seam, [(x * 0.5, z * 0.5) for x, z in plan(240)], 247, 252, seam)
    banded(k, stone, gold, ccw(oblong(-32, 32, -21.5, 21.5)), 0, 12, 4, 0.4, 0.3, None, 25, 0.8)
    return k.node("63-building", 12.0, 0.55, 8)


def trade_tower():
    # The trade centre's tower in Gangnam: blue glass in a stair of steps, up one side and down the other.
    k = Kit()
    pane = mat("tr_glass", 0x6E93A8, 0.12, 0.5)
    skin = mat("tr_skin", 0xC9D3D7, 0.4, 0.3)
    dark = mat("tr_dark", 0x4A5A63, 0.5, 0.2)
    n = 7
    for i in range(n):
        x0, x1 = mix(-30.6, 30.6, i / n), mix(-30.6, 30.6, (i + 1) / n)
        near = (i, n - 1 - i)
        tops = (229 - 17 * max(0, near[0] - 2) - 0, 229 - 17 * max(0, near[1] - 2))
        for (z0, z1), top in (((-21.0, 0.0), tops[0]), ((0.0, 21.0), tops[1])):
            s = -1 if z0 < 0 else 1
            step = 2.2 * abs(i - 3)
            a, b = (z0 + step * 0.6, z1) if s < 0 else (z0, z1 - step * 0.6)
            banded(k, skin, pane, ccw(oblong(x0, x1, a, b)), 0, top, 4.1, 0.2, 0.08, dark, 25)
            k.box(skin, (x1 - x0, 1.4, b - a), ((x0 + x1) / 2, top - 0.2, (a + b) / 2))
            for e in (x0, x1):
                k.box(skin, (0.6, top, 0.6), (e, 0, a if s < 0 else b))
    banded(k, skin, pane, ccw(oblong(-34, 34, -25, 25)), 0, 11, 5.5, 0.3, 0.2, None, 25, 1.0)
    return k.node("trade-tower", 12.0, 0.55, 8)


def jongno_tower():
    # Jongno's floating ring: a glass block bowed out in front between lattice masts, a third mast behind, and thirty metres
    # above its roof a ring of trusses and glass with a hole through its middle, held up on the three of them. ( The front is -x. )
    k = Kit()
    pane = mat("jo_glass", 0x6F9FB4, 0.12, 0.5)
    green = mat("jo_green", 0x5E8C86, 0.15, 0.45)
    steel = mat("jo_steel", 0xD3D7D8, 0.4, 0.35)
    skin = mat("jo_skin", 0xB4C4C6, 0.5, 0.2)
    under = mat("jo_under", 0x6E817F, 0.7, 0.1)
    dark = mat("jo_dark", 0x4A545A, 0.5, 0.2)
    # The tall block, and the lower one bowed out before it.
    banded(k, skin, pane, ccw([(-15, -22), (-15, 22), (-4, 25), (6, 22), (13, 10), (13, -10), (6, -22), (-4, -25)]), 0, 86, 4.2, 0.14, 0.12, dark, 40, 1.0)
    bow = [(-14 - 11.5 * math.cos(math.radians(a)), 24 * math.sin(math.radians(a))) for a in range(-80, 81, 16)]
    front = ccw(bow + [(-8, 23), (-8, -23)])
    banded(k, skin, green, front, 0, 56, 1.75, 0.3, 0.3, skin, 40, 0.8)
    # The curved brow over it, on its struts.
    brow = [(-14 - 16 * math.cos(math.radians(a)), 27.5 * math.sin(math.radians(a))) for a in range(-80, 81, 16)]
    for (a, b) in zip(brow, brow[1:]):
        k.pipe(steel, [(a[0], 64, a[1]), (b[0], 64, b[1])], 0.75, 5)
    for i, ((a, b), (c, d)) in enumerate(zip(brow, bow)):
        k.pipe(steel, [(a, 64, b), (c, 56, d)], 0.34, 4, caps=False)
        if i:
            k.pipe(steel, [(a, 64, b), (bow[i - 1][0], 56, bow[i - 1][1])], 0.3, 4, caps=False)
    # The masts: a dark lift shaft in an eight-sided cage of struts.
    for x, z in ((-15.5, -27), (-15.5, 27), (17.5, 0.0)):
        k.turned(dark, [(3.3, 0), (3.3, 122), (0, 122)], 12, (x, 0, z))
        at = lambda i: (x + math.cos(TAU * (i + 0.5) / 8) * 5.2, z + math.sin(TAU * (i + 0.5) / 8) * 5.2)  # noqa: E731
        for i in range(8):
            (a, b), (c, d) = at(i), at(i + 1)
            k.pipe(steel, [(a, 0, b), (a, 127, b)], 0.34, 4, caps=False)
            for r in range(16):
                y0, y1 = r * 7.94, (r + 1) * 7.94
                k.pipe(steel, [(a, y0, b), (c, y1, d)] if (i + r) % 2 else [(c, y0, d), (a, y1, b)], 0.24, 3, caps=False)
                k.pipe(steel, [(a, y1, b), (c, y1, d)], 0.24, 3, caps=False)
    # The ring: fourteen sides, trussed glass outside and in, its underside in triangles sloping in to the hole.
    n = 14
    out = [(math.cos(TAU * i / n) * 23 + 1, math.sin(TAU * i / n) * 32) for i in range(n)]
    mid = [(math.cos(TAU * (i + 0.5) / n) * 9 + 1, math.sin(TAU * (i + 0.5) / n) * 14) for i in range(n)]
    k.grid(pane, [[(x * 0.985, y, z * 0.985) for x, z in out] for y in (116, 125)], True, 20)
    k.grid(pane, [[(x, y, z) for x, z in mid[::-1]] for y in (112.5, 125)], True, 20)
    k.grid(skin, [[(x, 125, z) for x, z in q] for q in (out, mid)], True, 20)
    for i in range(n):
        a, b, c, d = out[i], out[(i + 1) % n], mid[i], mid[i - 1]
        for q in (((a[0], 116, a[1]), (b[0], 116, b[1]), (c[0], 112.5, c[1])), ((a[0], 116, a[1]), (c[0], 112.5, c[1]), (d[0], 112.5, d[1]))):
            k.poly(under, *q)
            k.poly(under, *q[::-1])
        for y in (116, 125.3):
            k.pipe(steel, [(a[0], y, a[1]), (b[0], y, b[1])], 0.55, 5, caps=False)
        k.pipe(steel, [(a[0], 116, a[1]), (a[0], 125.3, a[1])], 0.4, 4, caps=False)
        k.pipe(steel, [(a[0], 116, a[1]), (b[0], 125.3, b[1])] if i % 2 else [(b[0], 116, b[1]), (a[0], 125.3, a[1])], 0.36, 4, caps=False)
        for y in (112.4, 125.3):
            k.pipe(steel, [(c[0], y, c[1]), (d[0], y, d[1])], 0.42, 4, caps=False)
        k.pipe(steel, [(a[0], 115.8, a[1]), (c[0], 112.3, c[1])], 0.36, 4, caps=False)
        k.pipe(steel, [(b[0], 115.8, b[1]), (c[0], 112.3, c[1])], 0.36, 4, caps=False)
    return k.node("jongno-tower", 8.0, 0.5, 10)


# ------------------------------------------------------------------ the rest

def round_off(pts, times):
    for _ in range(times):
        pts = [q for i, a in enumerate(pts) for b in (pts[(i + 1) % len(pts)],) for q in ((mix(a[0], b[0], 0.25), mix(a[1], b[1], 0.25)), (mix(a[0], b[0], 0.75), mix(a[1], b[1], 0.75)))]
    return pts


def ddp():
    # Dongdaemun's design hall: one long silver shape with no corners, off the ground at its lips, a lawn running up over it.
    k = Kit()
    silver = mat("dd_silver", 0xB8BDC0, 0.38, 0.45)
    seam = mat("dd_seam", 0x868C90, 0.5, 0.3)
    dark = mat("dd_dark", 0x30363A, 0.3, 0.2)
    lawn = mat("dd_lawn", 0x5F7F3E, 0.95)
    ring = ccw([(65.6, -122.5), (72, -126.3), (79, -127), (88.2, -121.2), (90.2, -109.9), (91.1, -79.4), (90.2, -70.3), (73, -3.5), (67.4, 14.6), (58.2, 30.8), (44, 44.2), (30, 50), (-10, 60), (-24, 65), (-10, 69), (40, 76), (82.7, 83.5), (91, 94.9), (90, 102.5), (84.2, 107.9), (67.3, 112.8), (-7.3, 125.7), (-30.2, 127.1), (-55.9, 120.9), (-70.8, 108.8), (-88.1, 82.8), (-91.3, 68.8), (-88, 54), (-74.8, 37), (-45.4, 11.8), (-28.2, 2.1), (-10, -1.9), (8, -3), (12, -10), (5.5, -22), (8, -32), (48.8, -104.5)])
    pts = cut(round_off(ring, 2), 3.2)
    # ( Each course: how far in from the outline, how high, 0 to 1. )
    rows = [(-6.5, 0.0), (-6.5, 0.17), (-1.2, 0.2), (0, 0.32), (-0.4, 0.48), (-1.4, 0.64), (-3.4, 0.79), (-6.2, 0.9), (-10, 0.965), (-14, 1.0)]
    high = lambda x, z: 21.5 + 7.5 * math.exp(-((z - 85) / 45) ** 2) - 6.0 * math.exp(-((z + 118) / 30) ** 2)  # noqa: E731
    put = []
    for d, h in rows:
        # ( Pushed in by its own little steps, so tight bends don't fold over. )
        o = pts
        for _ in range(max(1, round(abs(d) / 1.5))):
            o = out_of(o, d / max(1, round(abs(d) / 1.5)))
            o = [(o[i - 1][0] * 0.25 + o[i][0] * 0.5 + o[(i + 1) % len(o)][0] * 0.25, o[i - 1][1] * 0.25 + o[i][1] * 0.5 + o[(i + 1) % len(o)][1] * 0.25) for i in range(len(o))]
        put.append([(x, h * high(x, z), z) for x, z in o])
    k.grid(dark, put[:2], True, 60)
    k.grid(silver, put[1:], True, 60)
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    top = put[-1]
    k.add(silver, list(top), [tuple(t)[::-1] for t in tessellate_polygon([[Vector((x, z, 0)) for x, _, z in top]])], 60)
    for r in put[3:-1]:
        k.pipe(seam, r + r[:1], 0.08, 3, caps=False)
    n = len(pts)
    for i in range(0, n, 2):
        k.pipe(seam, [put[j][i] for j in range(3, len(rows))], 0.07, 3, caps=False)
    # The lawn along its back.
    grass = ccw(oval(30, 15, 20))
    k.poly(lawn, *[(x - 10, high(0, 90) * 1.004, z + 95) for x, z in grass])
    # The windows in its flank, long and slanted.
    for i in range(0, n, 26):
        q = [put[4][(i + j) % n] for j in range(8)]
        w = [put[5][(i + j + 1) % n] for j in range(8)]
        k.grid(dark, [[(x * 1.002, y, z * 1.002) for x, y, z in r] for r in (q, w)], False, 60)
    return k.node("ddp", 8.0, 0.5, 10)


def city_hall_library():
    # The old City Hall, now the library: grey stone, four floors, a clock in the middle over the plaza ( -x ) under a little copper dome.
    k = Kit()
    stone = mat("cl_stone", 0xC3BFB3, 0.92)
    trim = mat("cl_trim", 0xD6D2C6, 0.9)
    dark = mat("cl_dark", 0x39434A, 0.35)
    green = mat("cl_green", 0x6F9488, 0.6)
    A, B = 9.5, 40.5
    k.box(stone, (2 * A, 17, 2 * B), (-11, 0, 0))
    for s in (-1, 1):
        k.box(stone, (22, 17, 13), (9.5, 0, s * 34))
    k.box(stone, (22, 15, 16), (9.5, 0, 0))
    for x, z, ax, az, half in ((-20.5, 0, -1, 0, B), (-1.5, 0, 1, 0, B), (-11, B, 0, 1, A), (-11, -B, 0, -1, A), (9.5, B, 0, 1, 11), (9.5, -B, 0, -1, 11), (20.5, 34, 1, 0, 6.5), (20.5, -34, 1, 0, 6.5)):
        F = Frame((x, 0, z), (-az, ax), (ax, az))
        classical(k, stone, dark, dark, F, half, 1.0, 4, 3.8, 3.4, 17.4, None, trim)
    F = Frame((-20.5, 0, 0), (0, -1), (-1, 0))
    k.box(stone, (15, 19.5, 3.4), (0, 0, 1.2), F)
    for i in range(4):
        k.box(trim, (1.0, 14, 0.7), (-6.4 + i * 4.27, 4.5, 3.0), F)
    for i in range(3):
        k.box(dark, (2.2, 11.5, 0.2), (-4.27 + i * 4.27, 5.2, 2.95), F)
        k.box(dark, (2.6, 3.6, 0.2), (-4.27 + i * 4.27, 0, 2.95), F)
    k.box(trim, (17, 1.0, 6), (0, 4.0, 3.6), F)
    k.box(trim, (15.8, 0.9, 4.2), (0, 19.4, 1.2), F)
    # The clock and its tower.
    k.box(stone, (8.6, 5.4, 8.6), (-18, 19.4, 0))
    k.box(trim, (9.4, 0.7, 9.4), (-18, 24.6, 0))
    face = mat("cl_face", 0xF2EFE5, 0.6)
    k.poly(trim, *[F(math.cos(TAU * i / 24) * 1.9, 22.2 + math.sin(TAU * i / 24) * 1.9, 1.95) for i in range(24)])
    k.poly(face, *[F(math.cos(TAU * i / 24) * 1.6, 22.2 + math.sin(TAU * i / 24) * 1.6, 2.02) for i in range(24)])
    k.box(dark, (0.16, 1.25, 0.05), (0, 22.2, 2.06), F)
    k.box(dark, (0.85, 0.16, 0.05), (0.38, 22.15, 2.06), F)
    k.turned(stone, [(3.5, 25.2), (3.5, 27.0), (3.9, 27.2)], 20, (-18, 0, 0))
    dome(k, green, 3.7, (-18, 27.2, 0), 0.85, 24)
    k.pipe(trim, [(-18, 30, 0), (-18, 36, 0)], 0.12, 5)
    return k.node("seoul-library", 6.0, 0.46, 12)


def city_hall():
    # The new City Hall behind it: a long wave of glass, level along its top, its front leaning out over the old one ( +z ) in
    # triangles of dark panes with a paler belly under them; its west end ( -x ) pale panels round a great eye of a window.
    k = Kit()
    pane = mat("ch_glass", 0x56757C, 0.12, 0.5)
    belly = mat("ch_belly", 0x9DB4B6, 0.14, 0.5)
    roof = mat("ch_roof", 0x8FA3AA, 0.3, 0.45)
    skin = mat("ch_skin", 0xC9D1D2, 0.4, 0.35)
    panel = mat("ch_panel", 0xC4CCCC, 0.45, 0.15)
    dark = mat("ch_dark", 0x46545A, 0.5, 0.2)
    # ( Its section from the foot at the front, up under the lean, round the lip, over the top and down its back: z, y as parts of its height. )
    sec = [(8.5, 0), (9, 0.16), (10.5, 0.31), (13.5, 0.46), (17.5, 0.6), (21.5, 0.74), (24.0, 0.86), (24.4, 0.92), (23.2, 0.975), (20, 1.0), (6, 1.0), (-10, 0.985), (-21, 0.96), (-24, 0.92), (-24.4, 0.84), (-24.4, 0)]
    n, tip = 30, lambda u: mix(46, 41, u)
    rows = []
    for i in range(n + 1):
        u = i / n
        out = 7.0 * math.sin(math.pi * min(1, max(0, (u - 0.3) / 0.62))) ** 1.2
        rows.append([(mix(-53, 53, u), y * tip(u), z + (out * math.cos(math.pi / 2 * min(1, y / 0.6)) if j < 5 else 0)) for j, (z, y) in enumerate(sec)])
    for m, a, b in ((pane, 0, 7), (roof, 6, 14), (pane, 13, 15)):
        k.grid(m, [r[a:b + 1] for r in rows], False, 40)
    for i in range(n):
        for j in range(6):
            a, b, c, d = rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]
            o = lambda p, q=0.12: (p[0], p[1] - q * 0.5, p[2] + q)  # noqa: E731
            u = (i + 0.5) / n
            if j < 3 and 0.32 < u < 0.9:
                # ( The belly: every pane folded its own way, some bright. )
                if (i * 7 + j * 5) % 4:
                    k.poly(belly, *[o(p, 0.06) for p in ((a, b, c) if (i + j) % 2 else (a, b, d))])
            k.pipe(skin, [o(a), o(c)] if (i + j) % 2 else [o(b), o(d)], 0.13, 3, caps=False)
    for j in range(1, 8):
        k.pipe(skin, [r[j] for r in rows], 0.12, 3, caps=False)
    for j in (8, 9):
        k.pipe(skin, [r[j] for r in rows], 0.22, 4, caps=False)
    for r in rows[1:-1]:
        k.pipe(skin, r[6:10], 0.12, 3, caps=False)
    for i in range(3):
        k.box(dark, (24, 1.8, 9), (-28 + i * 28, tip(0.5) - 1.2, -9))
    # Its ends: glass one way, the eye the other, in a pale rim.
    k.poly(pane, *rows[-1])
    k.poly(pane, *rows[0][::-1])
    for r in (rows[0], rows[-1]):
        k.pipe(skin, r, 0.7, 6, caps=False)
    x, h = -53.15, tip(0)
    k.poly(panel, *[(x, y * h, z) for z, y in ((3, 0), (-4, 0.45), (-12, 0.97), (-23.5, 0.93), (-24.2, 0))])
    k.poly(panel, *[(x, y * h, z) for z, y in ((3, 0), (-4, 0.45), (-12, 0.97), (-23.5, 0.93), (-24.2, 0))][::-1])
    eye = [(x - 0.2, h * 0.74 + math.sin(TAU * i / 28) * 6.2 - math.cos(TAU * i / 28) * 2.4, 6.5 + math.cos(TAU * i / 28) * 14.5) for i in range(28)]
    k.poly(belly, *eye)
    k.poly(belly, *eye[::-1])
    k.pipe(skin, eye + [eye[0]], 0.55, 5, caps=False)
    for t in (-0.6, -0.25, 0.1, 0.45):
        k.pipe(skin, [(x - 0.3, h * 0.74 + t * 6 + 1.6, 6.5 - 12.5 * math.sqrt(1 - t * t)), (x - 0.3, h * 0.74 + t * 6 - 1.6, 6.5 + 12.5 * math.sqrt(1 - t * t))], 0.16, 3, caps=False)
    for a, b in ((-20, -14), (-14, -20), (-8, -2), (12, 17)):
        k.pipe(panel, [(x - 0.2, 0, a), (x - 0.2, h * (0.9 if a < 0 and b < -10 else 0.6), b)], 0.3, 4, caps=False)
    return k.node("seoul-city-hall", 8.0, 0.5, 10)


def seoul_station():
    # The old station: red brick banded with white stone, a green dome on a square drum with four little towers round it. ( Front +x. )
    k = Kit()
    brick = mat("ss_brick", 0xB5735C, 0.9)
    stone = mat("ss_stone", 0xD8D2C4, 0.9)
    dark = mat("ss_dark", 0x37414A, 0.35)
    slate = mat("ss_slate", 0x5A6066, 0.75)
    green = mat("ss_green", 0x6E9A8C, 0.55, 0.1)
    Z = 13.0
    def wing(z0, z1, a, tall):
        k.box(brick, (2 * a, tall, z1 - z0), (0, 0, (z0 + z1) / 2))
        for x, ax in ((a, 1), (-a, -1)):
            F = Frame((x, 0, (z0 + z1) / 2), (0, ax), (ax, 0))
            h = (z1 - z0) / 2
            k.box(stone, (2 * h + 0.2, 1.4, 0.4), (0, 0, 0), F)
            m = round(2 * h / 4.4)
            for y in (5.6, 6.4, 10.4):
                k.box(stone, (2 * h, 0.35, 0.18), (0, y, 0.03), F)
            for i in range(m):
                s = mix(-h, h, (i + 0.5) / m)
                for y, t in ((1.9, 3.2), (6.9, 3.0)):
                    k.box(dark, (1.9, t, 0.12), (s, y, 0.05), F)
                    for e in (-1, 1):
                        k.box(stone, (0.35, t + 0.4, 0.25), (s + e * 1.15, y - 0.2, 0.05), F)
                    k.box(stone, (2.9, 0.45, 0.3), (s, y + t, 0.05), F)
                    k.box(stone, (0.12, t, 0.16), (s, y, 0.07), F)
            k.cornice(stone, F, -h - 0.4, h + 0.4, [(0, tall - 1.0), (0.5, tall - 0.6), (0.9, tall - 0.2), (0.9, tall + 0.2), (0, tall + 0.2)], False)
        # ( The end wall that stands free: the same windows and bands, and a stone gable. )
        e = 1 if z0 > 0 else -1
        F = Frame((0, 0, z1 if e > 0 else z0), (-e, 0), (0, e))
        k.box(stone, (2 * a + 0.2, 1.4, 0.4), (0, 0, 0), F)
        for y in (5.6, 6.4, 10.4):
            k.box(stone, (2 * a, 0.35, 0.18), (0, y, 0.03), F)
        for s in (-6.6, -2.2, 2.2, 6.6):
            for y, t in ((1.9, 3.2), (6.9, 3.0)):
                k.box(dark, (1.9, t, 0.12), (s, y, 0.05), F)
                k.box(stone, (2.9, 0.45, 0.3), (s, y + t, 0.05), F)
                for w in (-1, 1):
                    k.box(stone, (0.35, t + 0.4, 0.25), (s + w * 1.15, y - 0.2, 0.05), F)
        k.cornice(stone, F, -a - 0.4, a + 0.4, [(0, tall - 1.0), (0.5, tall - 0.6), (0.9, tall - 0.2), (0.9, tall + 0.2), (0, tall + 0.2)], False)
        k.grid(slate, [[(-a - 0.4, tall + 0.2, z0 - 0.4), (a + 0.4, tall + 0.2, z0 - 0.4), (a + 0.4, tall + 0.2, z1 + 0.4), (-a - 0.4, tall + 0.2, z1 + 0.4)], [(-a * 0.3, tall + 4.6, z0 + a * 0.7), (a * 0.3, tall + 4.6, z0 + a * 0.7), (a * 0.3, tall + 4.6, z1 - a * 0.7), (-a * 0.3, tall + 4.6, z1 - a * 0.7)]], True, 25)
        k.poly(slate, (-a * 0.3, tall + 4.6, z0 + a * 0.7), (-a * 0.3, tall + 4.6, z1 - a * 0.7), (a * 0.3, tall + 4.6, z1 - a * 0.7), (a * 0.3, tall + 4.6, z0 + a * 0.7))
        for z in range(int(z0 + 5), int(z1 - 3), 9):
            k.box(stone, (1.6, 2.6, 2.2), (a * 0.72, tall + 0.4, z))
            k.box(dark, (0.1, 1.4, 1.2), (a * 0.72 + 0.82, tall + 0.9, z))
            k.box(slate, (2.0, 0.6, 2.8), (a * 0.72, tall + 3.0, z), taper=0.3)
    wing(-69, Z - 11, 9.5, 11.6)
    wing(Z + 11, 69, 9.5, 11.6)
    # The middle: a great half-round window on each side, the drum, the dome and its four turrets.
    A = 11.5
    k.box(brick, (2 * A, 19, 22), (0, 0, Z))
    for x, ax in ((A, 1), (-A, -1)):
        F = Frame((x, 0, Z), (0, ax), (ax, 0))
        k.box(stone, (22.4, 1.4, 0.5), (0, 0, 0), F)
        k.pipe(stone, [F(math.cos(math.pi * i / 16) * 6.6, 9.4 + math.sin(math.pi * i / 16) * 6.6, 0.15) for i in range(17)], 0.5, 6)
        for i in range(1, 6):
            t = math.pi * i / 6
            k.pipe(stone, [F(0, 9.4, 0.2), F(math.cos(t) * 6.2, 9.4 + math.sin(t) * 6.2, 0.2)], 0.14, 4, caps=False)
        k.box(stone, (13.6, 0.7, 0.8), (0, 8.7, 0.1), F)
        for i in range(3):
            k.box(dark, (3.0, 5.2, 0.2), (-4.2 + i * 4.2, 1.2, 0.1), F)
            k.box(stone, (3.8, 0.5, 0.5), (-4.2 + i * 4.2, 6.4, 0.1), F)
        for y in (5, 9.2, 13, 16.6):
            for e in (-1, 1):
                k.box(stone, (3.0, 0.5, 0.25), (e * 9.4, y, 0.05), F)
        k.box(stone, (17, 0.7, 5.0), (0, 7.4, 2.2), F)
        if ax > 0:
            for i in range(4):
                k.column(stone, F, -7.2 + i * 4.8, 4.0, 0, 7.4, 0.45, 8)
        k.cornice(stone, F, -11.6, 11.6, [(0, 17.6), (0.6, 18.2), (1.0, 18.8), (1.0, 19.4), (0, 19.4)], False)
        # ( The stone round the great window, and the round gable over it. )
        k.box(stone, (15.6, 13, 0.22), (0, 6.6, -0.06), F)
        gable = [F(math.cos(math.pi * i / 18) * 8.6, 13.6 + math.sin(math.pi * i / 18) * 8.6, 0.5) for i in range(19)]
        k.poly(stone, *[F(math.cos(math.pi * i / 18) * 8.4, 13.6 + math.sin(math.pi * i / 18) * 8.4, 0.04) for i in range(19)])
        k.poly(stone, *[F(math.cos(math.pi * i / 18) * 8.4, 13.6 + math.sin(math.pi * i / 18) * 8.4, -0.9) for i in range(19)][::-1])
        k.pipe(stone, gable, 0.62, 6)
        k.poly(dark, *[F(math.cos(math.pi * i / 16) * 6.2, 9.4 + math.sin(math.pi * i / 16) * 6.2, 0.2) for i in range(17)])
        k.ball(stone, 1.0, F(0, 13.2, 0.5), (1, 1, 1), 12, 8)
    k.box(stone, (17, 3.6, 17), (0, 19, Z))
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = Frame((ax * 8.0, 0, Z + az * 8.0), (-az, ax), (ax, az))
        k.poly(dark, *[F(math.cos(math.pi * i / 12) * 5, 22.7 + math.sin(math.pi * i / 12) * 4.2, 0.5) for i in range(13)])
        k.pipe(stone, [F(math.cos(math.pi * i / 12) * 5.3, 22.7 + math.sin(math.pi * i / 12) * 4.5, 0.2) for i in range(13)], 0.55, 6)
        for i in (3, 6, 9):
            k.pipe(stone, [F(0, 22.7, 0.55), F(math.cos(math.pi * i / 12) * 5, 22.7 + math.sin(math.pi * i / 12) * 4.2, 0.55)], 0.12, 4, caps=False)
    k.grid(green, [[(math.copysign(abs(math.cos(TAU * i / 32)) ** 0.6, math.cos(TAU * i / 32)) * q, y, Z + math.copysign(abs(math.sin(TAU * i / 32)) ** 0.6, math.sin(TAU * i / 32)) * q) for i in range(32)] for q, y in ((8.4, 22.6), (8.0, 24.6), (7.0, 26.8), (5.3, 28.8), (3.2, 30.2), (1.4, 30.8))], True, 50)
    k.turned(stone, [(1.5, 30.6), (1.5, 33), (1.9, 33.2), (0.3, 35)], 10, (0, 0, Z))
    k.pipe(stone, [(0, 34.6, Z), (0, 38, Z)], 0.1, 5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 9.6, Z + sz * 9.2
            k.box(brick, (3.2, 5.2, 3.2), (x, 19, z))
            k.box(stone, (3.7, 0.6, 3.7), (x, 24, z))
            dome(k, green, 1.8, (x, 24.6, z), 1.2, 12)
            k.pipe(stone, [(x, 26.6, z), (x, 28.4, z)], 0.12, 4)
    face = mat("cl_face", 0xF2EFE5, 0.6)
    k.poly(face, *[(A + 1.1, 20.6 + math.sin(TAU * i / 20) * 1.1, Z + math.cos(TAU * i / 20) * 1.1) for i in range(20)])
    return k.node("old-seoul-station", 6.0, 0.46, 12)


def cathedral():
    # Myeongdong's cathedral of 1898: red and grey brick, a clock tower with its spire over the door ( -z ), buttresses down the nave.
    k = Kit()
    brick = mat("mc_brick", 0x9B4C39, 0.9)
    grey = mat("mc_grey", 0x77706A, 0.9)
    dark = mat("mc_dark", 0x2E3A44, 0.35)
    roof = mat("mc_roof", 0x5E7F78, 0.6, 0.1)
    N, T = 4.8, 9.4
    k.box(brick, (2 * N, 15.5, 46), (0, 0, 1))
    k.box(brick, (2 * T, 8.6, 46), (0, 0, 1))
    k.box(brick, (28, 15.5, 9), (0, 0, 11))
    k.turned(brick, [(4.8, 0), (4.8, 15.5)], 16, (0, 0, 24), a0=0, a1=math.pi)
    k.turned(roof, [(5.2, 15.5), (0.1, 21.5)], 16, (0, 0, 24), a0=0, a1=math.pi)
    k.turned(brick, [(9.2, 0), (9.2, 7.4)], 20, (0, 0, 22), a0=0, a1=math.pi)
    k.turned(roof, [(9.6, 7.4), (4.8, 11)], 20, (0, 0, 22), a0=0, a1=math.pi)
    for s in (-1, 1):
        k.poly(roof, (s * (N + 0.5), 15.3, -22), (s * (N + 0.5), 15.3, 24), (0, 21.6, 24), (0, 21.6, -22))
        k.poly(roof, (s * (T + 0.5), 8.4, -22), (s * (T + 0.5), 8.4, 24), (s * N, 11.6, 24), (s * N, 11.6, -22))
        k.poly(roof, (0, 21.6, 11), (s * 14.3, 21.6, 11), (s * 14.3, 15.3, 15.9), (0, 15.3, 15.9))
        k.poly(roof, (0, 21.6, 11), (s * 14.3, 21.6, 11), (s * 14.3, 15.3, 6.1), (0, 15.3, 6.1))
        k.poly(brick, (s * 14, 15.5, 6.5), (s * 14, 15.5, 15.5), (s * 14, 21.3, 11))
        F = Frame((s * T, 0, 0), (0, s), (s, 0))
        for i in range(8):
            z = -19 + i * 5.0
            if 4 < z < 18:
                continue
            k.box(dark, (1.5, 4.6, 0.12), (z, 2.2, 0.04), F)
            k.box(grey, (2.1, 0.4, 0.3), (z, 6.8, 0.04), F)
            k.box(grey, (0.9, 8.4, 1.1), (z + 2.5, 0, 0.4), F)
            G = Frame((s * N, 0, 0), (0, s), (s, 0))
            k.box(dark, (1.1, 2.4, 0.12), (z, 12.2, 0.04), G)
            k.box(grey, (0.6, 4.2, 0.4), (z + 2.5, 11.4, 0.1), G)
        G = Frame((s * 14, 0, 11), (0, s), (s, 0))
        k.arch(grey, G, -3.4, 3.4, 5.5, 14.2, 0, 2.4, 10.5, 6.2, 0.4, 10, None, dark)
        for e in (-1, 1):
            k.box(grey, (0.9, 15.5, 0.9), (e * 4.4, 0, 0.2), G)
    # The tower: door, window, clock, bell stage, spire; two small turrets either side.
    k.box(brick, (8.4, 27, 8.4), (0, 0, -25.6))
    for i in range(4):
        F = around(TAU * i / 4, 4.2, 0, 0, -25.6)
        for e in (-1, 1):
            k.box(grey, (1.1, 25, 0.9), (e * 3.8, 0, 0.2), F)
        for y in (8.4, 15.4, 20.0, 26.4):
            k.box(grey, (8.8, 0.5, 0.6), (0, y, 0.05), F)
        k.box(dark, (1.1, 4.2, 0.12), (-1.2, 21.2, 0.05), F)
        k.box(dark, (1.1, 4.2, 0.12), (1.2, 21.2, 0.05), F)
        k.poly(grey, *[F(math.cos(TAU * a / 20) * 1.5, 17.7 + math.sin(TAU * a / 20) * 1.5, 0.1) for a in range(20)])
        k.poly(mat("cl_face", 0xF2EFE5, 0.6), *[F(math.cos(TAU * a / 20) * 1.2, 17.7 + math.sin(TAU * a / 20) * 1.2, 0.16) for a in range(20)])
        k.poly(brick, F(-4.2, 26.9), F(4.2, 26.9), F(0, 31.4, -0.8))
        a = TAU * (i + 0.5) / 4
        x, z = math.cos(a) * 5.6, -25.6 + math.sin(a) * 5.6
        k.pipe(grey, [(x, 25, z), (x, 29, z), (x, 32.6, z)], [0.7, 0.62, 0.05], 8)
    F = Frame((0, 0, -29.8), (1, 0), (0, -1))
    k.arch(grey, F, -2.6, 2.6, 0, 7.6, 0, 1.6, 4.2, None, 0.5, 10, (0.4, 0.2), dark)
    k.arch(grey, F, -2.2, 2.2, 9.2, 15.2, 0, 1.5, 12.4, 9.8, 0.4, 10, None, dark)
    k.turned(roof, [(4.6, 27), (3.9, 29), (0.1, 44)], 8, (0, 0, -25.6), turn=TAU / 16, angle=20)
    k.pipe(grey, [(0, 43.6, -25.6), (0, 47, -25.6)], 0.12, 4)
    k.box(grey, (1.3, 0.2, 0.2), (0, 45.8, -25.6))
    for s in (-1, 1):
        k.box(brick, (5.2, 14, 4), (s * 6.8, 0, -23.6))
        k.pipe(brick, [(s * 8.6, 0, -25), (s * 8.6, 18, -25)], 1.1, 8)
        k.pipe(roof, [(s * 8.6, 18, -25), (s * 8.6, 22.6, -25)], 1.3, 8, 0.05)
        k.box(dark, (1.0, 5, 0.12), (s * 6.4, 5, -25.65))
    return k.node("myeongdong-cathedral", 5.0, 0.45, 12)


def assembly():
    # The National Assembly: a pale box behind twenty-four tall columns, a wide flat roof over them, and the great green-grey dome. ( Front +x. )
    k = Kit()
    stone = mat("na_stone", 0xD6D1C5, 0.9)
    trim = mat("na_trim", 0xE4E0D6, 0.85)
    dark = mat("na_dark", 0x3E4A52, 0.35)
    cap = mat("na_dome", 0x8FA79D, 0.5, 0.2)
    A, B = 40.5, 61.0
    k.box(stone, (2 * A + 10, 2.4, 2 * B + 10), (0, 0, 0))
    k.box(stone, (2 * A - 12, 29, 2 * B - 12), (0, 2.4, 0))
    for ax, az, half, far, n in ((1, 0, B, A, 8), (-1, 0, B, A, 8), (0, 1, A, B, 5), (0, -1, A, B, 5)):
        F = facing(ax * far, az * far, ax, az)
        for i in range(n):
            s = mix(-half + 3.0, half - 3.0, i / (n - 1))
            k.pipe(trim, [F(s, 2.4, -2.2), F(s, 31.4, -2.2)], 1.35, 8, 1.2)
        G = facing(ax * (far - 6), az * (far - 6), ax, az)
        m = n * 3
        for i in range(m):
            s = mix(-half + 6, half - 6, (i + 0.5) / m)
            for y in range(5):
                k.box(dark, ((2 * half - 12) / m * 0.62, 3.6, 0.12), (s, 4.6 + y * 5.2, 0.05), G)
        k.box(trim, (2 * half + 3, 4.2, 6), (0, 31.4, -1.5), F)
        k.box(stone, (2 * half + 4.4, 1.0, 3), (0, 35.0, 0.7), F)
    k.box(trim, (2 * A, 3.4, 2 * B), (0, 32, 0))
    k.box(stone, (62, 3.2, 74), (0, 35.4, 0))
    F = facing(A + 5, 0, 1, 0)
    for i in range(8):
        k.box(stone, (46, 0.3 * (8 - i), 0.9), (0, 0, 0.4 + i * 0.8), F)
    k.turned(trim, [(32.6, 38), (32.6, 41.4), (33.4, 41.6), (33.4, 42.6), (31.8, 42.8)], 48)
    for i in range(32):
        a = TAU * i / 32
        k.box(dark, (3.4, 1.9, 0.2), (0, 39.0, 0), around(a, 32.55))
    prof = [(31.8 * math.cos(t * math.pi / 2 / 12) ** 0.9 if t < 12 else 0.05, 42.8 + 18.2 * math.sin(t * math.pi / 2 / 12)) for t in range(13)]
    k.turned(cap, prof, 48, angle=60)
    for i in range(24):
        a = TAU * i / 24
        k.pipe(trim, [(math.cos(a) * r, y + 0.1, math.sin(a) * r) for r, y in prof[:-2]], 0.22, 4, caps=False)
    return k.node("national-assembly", 9.0, 0.48, 10)


def sejong():
    # King Sejong on his throne in the square, in bronze: a high sloping plinth, a carved throne, his robe spread over his knees,
    # one hand out ( his right, -z ) and a book open on the other knee. ( He looks along -x, south. )
    k = Kit()
    stone = mat("sj_stone", 0xC9C5BB, 0.9)
    joint = mat("sj_joint", 0x97938A, 0.95)
    ink = mat("sj_ink", 0x23262A, 0.6)
    gold = mat("sj_gold", 0x9A7142, 0.45, 0.55)
    deep = mat("sj_deep", 0x7A5630, 0.55, 0.5)
    k.box(joint, (12.6, 0.35, 12.6), (0, 0, 0))
    k.box(stone, (12.2, 4.0, 12.2), (0, 0.35, 0), taper=0.7)
    for f in (0.36, 0.68):
        q = 6.1 * mix(1, 0.7, f) + 0.015
        k.pipe(joint, [(-q, 0.35 + 4 * f, -q), (q, 0.35 + 4 * f, -q), (q, 0.35 + 4 * f, q), (-q, 0.35 + 4 * f, q), (-q, 0.35 + 4 * f, -q)], 0.03, 4, caps=False)
    k.box(stone, (7.2, 0.9, 7.2), (0, 4.35, 0))
    # His name on the front of it, each stroke a bar: ( across, up ) in a letter a metre and a bit square.
    names = (((0.05, 0.1, 0.3, 0.85), (0.3, 0.85, 0.5, 0.1), (0.5, 0.5, 0.7, 0.5), (0.7, 0, 0.7, 1), (0.92, 0, 0.92, 1)),
             ((0.15, 0.95, 0.85, 0.95), (0.5, 0.95, 0.15, 0.6), (0.5, 0.95, 0.85, 0.6), (0, 0.45, 1, 0.45), (0.5, 0.6, 0.5, 0.45), (0.3, 0.05, 0.7, 0.05), (0.3, 0.3, 0.7, 0.3), (0.3, 0.05, 0.3, 0.3), (0.7, 0.05, 0.7, 0.3)),
             ((0.1, 0.85, 0.5, 0.85), (0.1, 0.85, 0.1, 0.2), (0.1, 0.2, 0.55, 0.2), (0.7, 0, 0.7, 1), (0.7, 0.5, 0.92, 0.5), (0.92, 0, 0.92, 1)),
             ((0.15, 0.95, 0.5, 0.95), (0.15, 0.7, 0.5, 0.7), (0.15, 0.95, 0.15, 0.7), (0.5, 0.95, 0.5, 0.7), (0, 0.5, 0.65, 0.5), (0.33, 0.7, 0.33, 0.5), (0.8, 0.4, 0.8, 1), (0.8, 0.7, 1, 0.7), (0.35, 0.05, 0.75, 0.05), (0.35, 0.3, 0.75, 0.3), (0.35, 0.05, 0.35, 0.3), (0.75, 0.05, 0.75, 0.3)))
    for n, name in enumerate(names):
        for a, b, c, d in name:
            P = lambda u, v: (-(6.1 - (2.0 + v * 1.1) * 0.4575 / 1.0) - 0.03 + 0.0, 0.35 + 2.0 + v * 1.1, (n - 2) * 1.5 + 0.22 + u * 1.05)  # noqa: E731
            k.pipe(ink, [P(a, b), P(c, d)], 0.065, 4)
    y = 5.25
    # The throne: a panelled seat and footstep, high sides and back with rails that curl at their ends.
    k.box(deep, (4.4, 0.75, 4.3), (0, y, 0))
    for i in range(4):
        k.box(gold, (0.08, 0.5, 0.8), (-2.2, y + 0.12, -1.5 + i))
    k.box(deep, (2.6, 2.3, 4.3), (0.9, y + 0.7, 0))
    k.box(gold, (0.4, 4.0, 3.6), (2.0, y + 0.7, 0))
    k.pipe(gold, [(2.0, y + 4.8, -2.3), (2.0, y + 4.6, -1.9), (2.0, y + 5.0, -0.9), (2.0, y + 5.0, 0.9), (2.0, y + 4.6, 1.9), (2.0, y + 4.8, 2.3)], [0.16, 0.2, 0.2, 0.2, 0.2, 0.16], 8)
    for s in (-1, 1):
        k.box(gold, (2.7, 1.5, 0.22), (0.9, y + 2.6, s * 2.05))
        for u in (0.25, 1.55):
            k.box(deep, (1.05, 1.0, 0.1), (u, y + 2.85, s * 2.17))
            k.box(gold, (1.05, 1.3, 0.1), (u, y + 1.1, s * 2.17))
        k.pipe(gold, [(2.2, y + 4.3, s * 2.05), (0.6, y + 4.2, s * 2.05), (-0.5, y + 4.0, s * 2.05), (-0.95, y + 4.25, s * 2.05), (-0.85, y + 4.5, s * 2.05)], [0.2, 0.2, 0.2, 0.2, 0.12], 8)
    # The robe: from his lap over both knees to the footstep, in folds.
    rows, side = [], 26
    for x, h, w, knee in ((0.7, 3.0, 1.15, 0), (-0.2, 2.9, 1.35, 0.1), (-1.0, 2.75, 1.5, 0.22), (-1.5, 2.35, 1.6, 0.26), (-1.68, 1.7, 1.68, 0.2), (-1.8, 1.1, 1.78, 0.14), (-1.95, 0.76, 1.85, 0.12)):
        row = []
        for i in range(side + 1):
            t = i / side * 2 - 1
            lift = knee * math.cos(t * math.pi * 1.0 - math.pi) if abs(t) < 1 else -knee
            fold = 0.05 * math.sin(t * 21) * (1 if h < 2 else 0.4)
            drop = 0.9 * max(0, abs(t) - 0.72) ** 1.2 / 0.28 ** 0.2
            row.append((x - lift * (1 if h < 2.6 else 0.2) - fold + max(0, abs(t) - 0.8) * 2.4, y + h + (lift if h > 2 else 0) - (drop if h > 2 else 0), t * w))
        rows.append(row)
    k.grid(gold, rows, False, 60)
    for s in (-1, 1):
        k.ball(gold, 0.36, (-2.05, y + 0.92, s * 0.95), (1.25, 0.6, 0.85), 10, 6)
    # His chest and shoulders, the collar, the belt.
    k.grid(gold, [[(0.55 + math.cos(TAU * i / 20) * a, y + h, math.sin(TAU * i / 20) * b) for i in range(20)] for a, b, h in ((0.95, 1.15, 2.4), (0.98, 1.12, 3.2), (0.92, 1.15, 4.0), (0.85, 1.28, 4.7), (0.7, 1.15, 5.15), (0.5, 0.7, 5.42), (0.36, 0.38, 5.55))], True, 60)
    k.turned(deep, [(1.02, y + 3.3), (1.06, y + 3.42), (1.02, y + 3.54)], 20, (0.55, 0, 0), (0.96, 1.1))
    k.turned(gold, [(0.42, y + 5.45), (0.3, y + 5.7), (0.26, y + 5.9)], 12, (0.45, 0, 0))
    # The right arm, out and up, its wide sleeve hanging; the left on the book.
    k.pipe(gold, [(0.55, y + 4.95, -1.0), (0.2, y + 4.3, -1.7), (-0.6, y + 4.35, -2.0), (-1.2, y + 4.75, -2.05)], [0.5, 0.56, 0.56, 0.5], 12)
    k.pipe(gold, [(0.1, y + 4.1, -1.7), (-0.7, y + 3.9, -1.95), (-1.1, y + 4.2, -2.0)], [0.4, 0.5, 0.3], 10)
    k.pipe(gold, [(-1.1, y + 4.75, -2.05), (-1.5, y + 5.05, -2.06)], [0.22, 0.2], 8)
    k.ball(gold, 0.25, (-1.65, y + 5.22, -2.06), (0.7, 1.0, 1.0), 8, 6)
    for i in range(4):
        k.pipe(gold, [(-1.68, y + 5.35, -2.2 + i * 0.1), (-1.8 - 0.02 * i, y + 5.68, -2.24 + i * 0.13)], [0.06, 0.045], 5)
    k.pipe(gold, [(0.55, y + 4.95, 1.0), (0.3, y + 4.0, 1.6), (-0.5, y + 3.5, 1.45), (-1.0, y + 3.45, 1.15)], [0.5, 0.56, 0.56, 0.42], 12)
    k.grid(gold, [[(-1.75 + 0.95 * u, y + 3.25 + 0.42 * u + 0.16 * math.sin(math.pi * v * 2) ** 2, 0.25 + 1.6 * v) for v in (0, 0.12, 0.25, 0.4, 0.5, 0.6, 0.75, 0.88, 1)] for u in (0, 1)], False, 60)
    k.grid(deep, [[(-1.75 + 0.95 * u, y + 3.2 + 0.42 * u + 0.16 * math.sin(math.pi * v * 2) ** 2, 1.85 - 1.6 * v) for v in (0, 0.12, 0.25, 0.4, 0.5, 0.6, 0.75, 0.88, 1)] for u in (0, 1)], False, 60)
    # His face: brow, nose, cheeks, a beard; the king's cap in two steps, its two wings standing up behind.
    X = 0.42
    k.ball(gold, 0.6, (X, y + 6.35, 0), (0.92, 1.22, 0.82), 18, 12)
    k.pipe(gold, [(X - 0.52, y + 6.55, 0), (X - 0.66, y + 6.24, 0)], [0.06, 0.1], 6)
    for s in (-1, 1):
        k.ball(gold, 0.13, (X - 0.44, y + 6.22, s * 0.22), (0.8, 0.8, 1), 8, 5)
        k.pipe(gold, [(X - 0.56, y + 6.6, s * 0.08), (X - 0.5, y + 6.64, s * 0.3)], 0.045, 5)
        k.ball(gold, 0.15, (X + 0.02, y + 6.3, s * 0.5), (0.7, 1.3, 0.45), 8, 5)
        k.pipe(deep, [(X - 0.57, y + 6.1, s * 0.03), (X - 0.46, y + 6.02, s * 0.24)], 0.045, 5)
    k.pipe(deep, [(X - 0.4, y + 5.86, 0), (X - 0.5, y + 5.6, 0), (X - 0.46, y + 5.25, 0)], [0.24, 0.17, 0.03], 8)
    k.turned(gold, [(0.58, y + 6.66), (0.6, y + 6.72), (0.58, y + 7.05), (0.52, y + 7.1), (0.42, y + 7.42), (0.2, y + 7.6), (0, y + 7.64)], 18, (X, 0, 0), (1.0, 0.92))
    for s in (-1, 1):
        k.ball(gold, 0.2, (X + 0.42, y + 7.5, s * 0.2), (0.4, 2.1, 0.8), 8, 7)
    return k.node("king-sejong", 4.0, 0.5, 14)


def admiral():
    # Admiral Yi Sun-sin on his tall plinth, in armour, a long sword in his right hand, a turtle ship at his feet. ( He looks along -x, south. )
    k = Kit()
    stone = mat("yi_stone", 0xBFB9AC, 0.92)
    bronze = mat("yi_bronze", 0x4B4A3E, 0.5, 0.55)
    k.box(stone, (9, 0.9, 9), (0, 0, 0))
    k.box(stone, (4.8, 8.6, 4.4), (0, 0.9, 0), taper=0.86)
    k.box(stone, (4.7, 0.6, 4.3), (0, 9.4, 0))
    k.box(bronze, (0.12, 4.2, 0.9), (-2.35, 3.6, 0))
    for s in (-1, 1):
        k.box(bronze, (3.0, 2.2, 0.12), (0, 2.4, s * 2.12))
        k.ball(bronze, 0.6, (-4.9, 1.4, s * 3.2), (1, 0.9, 1), 10, 6)
    # The turtle ship.
    k.ball(bronze, 1.0, (-4.2, 1.5, 0), (1.5, 0.75, 1.05), 14, 8)
    k.pipe(bronze, [(-5.4, 1.7, 0), (-6.1, 2.2, 0), (-6.3, 2.7, 0), (-6.8, 2.7, 0)], [0.3, 0.24, 0.26, 0.16], 8)
    y = 10.0
    for s in (-1, 1):
        k.pipe(bronze, [(-0.1, y, s * 0.5), (0, y + 1.5, s * 0.48), (0, y + 3.0, s * 0.4)], [0.36, 0.38, 0.52], 10)
        k.ball(bronze, 0.36, (-0.3, y + 0.15, s * 0.52), (1.5, 0.6, 0.9), 8, 5)
        k.ball(bronze, 0.5, (0, y + 4.75, s * 0.92), (0.95, 0.75, 0.9), 10, 6)
        k.pipe(bronze, [(0, y + 4.7, s * 0.95), (0.05, y + 3.7, s * 1.35), (-0.3, y + 3.0, s * 1.3)], [0.36, 0.3, 0.24], 8)
    k.grid(bronze, [[(math.cos(TAU * i / 18) * a, h, math.sin(TAU * i / 18) * b) for i in range(18)] for a, b, h in ((1.0, 1.25, y + 1.3), (0.8, 1.05, y + 2.4), (0.62, 0.82, y + 3.2), (0.72, 0.98, y + 4.2), (0.62, 0.95, y + 4.9), (0.3, 0.36, y + 5.15))], True, 60)
    k.ball(bronze, 0.46, (-0.05, y + 5.6, 0), (0.95, 1.15, 0.88), 12, 8)
    k.turned(bronze, [(0.62, y + 5.75), (0.52, y + 5.9), (0.46, y + 6.2), (0.12, y + 6.6), (0.06, y + 7.2)], 12)
    k.pipe(bronze, [(-0.45, y + 0.05, 1.35), (-0.4, y + 4.4, 1.35)], 0.09, 6)
    k.box(bronze, (0.42, 0.1, 0.42), (-0.42, y + 3.3, 1.35))
    k.grid(bronze, [[(0.55 + 0.35 * (1 - t) + 0.08 * (i % 2), y + mix(0.6, 4.7, t), mix(-1, 1, i / 8) * mix(1.25, 0.9, t)) for i in range(9)] for t in (0, 0.5, 1)], False, 60)
    return k.node("admiral-yi", 4.0, 0.5, 14)


BUILD = {
    "gwanghwamun": gwanghwamun, "geunjeongjeon": geunjeongjeon, "sungnyemun": sungnyemun, "heunginjimun": heunginjimun, "blue-house": blue_house,
    "lotte-world-tower": lotte_world, "n-seoul-tower": n_seoul_tower, "63-building": building_63, "trade-tower": trade_tower, "jongno-tower": jongno_tower,
    "ddp": ddp, "seoul-library": city_hall_library, "seoul-city-hall": city_hall, "old-seoul-station": seoul_station, "myeongdong-cathedral": cathedral,
    "national-assembly": assembly, "king-sejong": sejong, "admiral-yi": admiral,
}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
