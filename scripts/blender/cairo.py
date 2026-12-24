"""Cairo's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/cairo.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
The mosques all turn to Mecca, south-east: that's +z here.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, oblong  # noqa: E402
from india import battlements, dome, niches, recess, solid  # noqa: E402
from shanghai import loft, metal, stone, windows  # noqa: E402

LIME, PALE = 0xC9B48C, 0xDDCCA8


def S():
    return {"m": stone("cairo_lime", LIME), "pale": stone("cairo_pale", PALE), "red": stone("cairo_course", 0xA98368), "dark": mat("cn_dark", 0x2A1D17, 0.9), "lead": mat("cairo_lead", 0x9CA3A6, 0.5, 0.35),
            "wood": mat("cairo_wood", 0x5A3B26, 0.8), "gold": mat("cn_gold", 0xD2A23C, 0.35, 0.7), "glass": glass(0x47535A), "white": stone("cairo_white", 0xEDE7DA)}


def crescent(k, m, at, y, s=1.0):
    x, z = at
    k.pipe(m, [(x, y, z), (x, y + 2.4 * s, z)], 0.09 * s, 5)
    for h, r in ((0.4, 0.3), (1.0, 0.22)):
        k.ball(m, r * s, (x, y + h * s, z), (1, 1, 1), 8, 6)
    k.pipe(m, [(x, y + 2.9 * s + math.sin(t) * 0.6 * s, z + math.cos(t) * 0.6 * s) for t in [math.pi / 2 + 0.6 + (TAU - 1.2) * i / 12 for i in range(13)]], 0.08 * s, 4)


def balcony(k, m, at, y, r, out, h=1.6, n=16, turn=0.0):
    """A minaret's gallery on its stalactites."""
    x, z = at
    k.turned(m, [(r, y - out * 1.5), (r + out * 0.35, y - out * 1.0), (r + out * 0.45, y - out * 0.6), (r + out * 0.8, y - out * 0.45), (r + out, y), (r + out, y + 0.35), (r + out, y + h), (r + out - 0.22, y + h), (r + out - 0.22, y + 0.3), (r * 0.5, y + 0.3)], n, (x, 0, z), turn=turn, angle=15)


def mamluk(k, P, at, y0, parts, tip=True, scale=1.0):
    """A Mamluk minaret: a square stage, an eight-sided one, a round one, a pavilion of thin columns with a bulb on top.
    parts: ( half the width of the square, where each of the three stages ends )."""
    a, y1, y2, y3 = parts
    x, z = at
    m = P["m"]
    solid(k, m, x - a, x + a, z - a, z + a, y0, y1 - a * 0.5)
    k.grid(m, [[(x + sx * a, y1 - a * 0.5, z + sz * a) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))], [(x + sx * a * 0.72, y1, z + sz * a * 0.72) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))]], True, 10)
    for ax, az in SIDES:
        F = facing(x + ax * (a + 0.05), z + az * (a + 0.05), ax, az)
        h = y1 - y0
        niches(k, P["pale"], P["dark"], F, -a * 0.6, a * 0.6, y0 + h * 0.5, y0 + h * 0.84, 1, 0.5, 0.3, 0.05)
        k.box(P["red"], (2 * a + 0.1, 0.5, 0.1), (0, y0 + h * 0.4, 0), F)
    r = a * 0.86
    balcony(k, P["pale"], at, y1, r, a * 0.36, 1.3, 8, TAU / 16)
    k.turned(m, [(r, y1), (r, y2)], 8, (x, 0, z), turn=TAU / 16, angle=10)
    for i in range(8):
        t = TAU * i / 8
        F = facing(x + math.cos(t) * r * 0.93, z + math.sin(t) * r * 0.93, math.cos(t), math.sin(t))
        niches(k, P["pale"], P["dark"] if i % 2 else P["pale"], F, -r * 0.3, r * 0.3, mix(y1, y2, 0.2), mix(y1, y2, 0.72), 1, 0.7, 0.22, 0.02)
    balcony(k, P["pale"], at, y2, r * 0.9, a * 0.34, 1.2, 16)
    q = r * 0.74
    k.turned(m, [(q, y2), (q, y3)], 16, (x, 0, z))
    for i in range(2):
        k.turned(P["red"], [(q + 0.05, mix(y2, y3, 0.3 + i * 0.3)), (q + 0.05, mix(y2, y3, 0.4 + i * 0.3))], 16, (x, 0, z))
    balcony(k, P["pale"], at, y3, q * 0.9, a * 0.3, 1.1, 16)
    h = a * 2.1
    for i in range(8):
        t = TAU * i / 8
        k.pipe(P["pale"], [(x + math.cos(t) * q * 0.72, y3, z + math.sin(t) * q * 0.72), (x + math.cos(t) * q * 0.72, y3 + h, z + math.sin(t) * q * 0.72)], q * 0.09, 5)
    y = y3 + h
    k.turned(P["pale"], [(q * 0.5, y - 0.2), (q * 1.05, y), (q * 1.1, y + 0.4), (q * 0.4, y + 0.7), (q * 0.36, y + 1.2), (q * 0.66, y + a * 0.75), (q * 0.72, y + a * 1.1), (q * 0.5, y + a * 1.6), (q * 0.16, y + a * 2.0), (0.06, y + a * 2.2)], 12, (x, 0, z), angle=50)
    if tip:
        crescent(k, P["gold"], at, y + a * 2.15, 0.8)
    return y + a * 2.2


def ottoman(k, m, lead, gold, at, y0, y1, r, balconies=(0.55, 0.78)):
    """A pencil: a slim many-sided shaft, two galleries, a lead cone."""
    x, z = at
    k.turned(m, [(r * 1.5, y0), (r * 1.5, mix(y0, y1, 0.16)), (r, mix(y0, y1, 0.2)), (r * 0.94, mix(y0, y1, balconies[0]))], 16, (x, 0, z), angle=15)
    k.turned(m, [(r * 0.84, mix(y0, y1, balconies[0])), (r * 0.8, mix(y0, y1, balconies[1])), (r * 0.7, mix(y0, y1, balconies[1])), (r * 0.68, mix(y0, y1, 0.87))], 16, (x, 0, z), angle=15)
    for i, b in enumerate(balconies):
        balcony(k, m, at, mix(y0, y1, b), r * (0.86 - i * 0.12), r * 0.55, 1.2, 16)
    y = mix(y0, y1, 0.87)
    k.turned(lead, [(r * 0.86, y), (r * 0.8, y + 0.4), (0.12, y1 - 1.8)], 16, (x, 0, z), angle=30)
    crescent(k, gold, at, y1 - 2.0, 0.7)


def arcade(k, m, F, s0, s1, y0, y1, n, thick=1.2, inside=None, fill=0.36, back=None):
    """Pointed arches on piers along a wall."""
    w = (s1 - s0) / n
    for i in range(n):
        a = s0 + i * w
        recess(k, m, back, F, a, a + w, y0, y1, a + w / 2, w * fill, y0 + (y1 - y0) * 0.5, min(w * fill * 1.1, (y1 - y0) * 0.32), thick)


def courtyard(k, P, out, inn, y, n_out, n_in, roof=None, crest=1.6, door=None, win=0.3, doorway=()):
    """A mosque round a court. out, inn: ( x0, x1, z0, z1 ) of the walls and of the court; y the wall's height."""
    m = P["m"]
    x0, x1, z0, z1 = out
    X0, X1, Z0, Z1 = inn
    for ax, az in SIDES:
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        n = n_out if az else round(n_out * (z1 - z0) / (x1 - x0))
        k.poly(m, F(-h, 0), F(h, 0), F(h, y * 0.52), F(-h, y * 0.52))
        niches(k, m, P["dark"], F, -h, h, y * 0.52, y * 0.94, n, win, 0.35, 0.05)
        k.poly(m, F(-h, y * 0.94), F(h, y * 0.94), F(h, y), F(-h, y))
        for q in (0.16, 0.34):
            k.box(P["red"], (2 * h, y * 0.05, 0.08), (0, y * q, 0), F)
        if crest:
            battlements(k, m, F, -h, h, y, crest * 0.8, crest, 0.5)
        G = facing((X0 + X1) / 2 + ax * (X1 - X0) / 2, (Z0 + Z1) / 2 + az * (Z1 - Z0) / 2, -ax, -az)
        g = (Z1 - Z0) / 2 if ax else (X1 - X0) / 2
        arcade(k, m, G, -g, g, 0, y - 1, n_in if az else round(n_in * (Z1 - Z0) / (X1 - X0)), 1.4)
        k.poly(P["dark"], G(-g, 0, -3), G(g, 0, -3), G(g, y - 1, -3), G(-g, y - 1, -3))
        k.poly(m, G(-g, y - 1), G(g, y - 1), G(g, y), G(-g, y))
        battlements(k, m, G, -g, g, y, 0.9, 1.1, 0.4)
    top = roof or P["pale"]
    for a, b, c, d in ((x0, x1, z0, Z0), (x0, x1, Z1, z1), (x0, X0, Z0, Z1), (X1, x1, Z0, Z1)):
        k.poly(top, (a, y, c), (b, y, c), (b, y, d), (a, y, d))
    k.poly(stone("court", 0xE2DBCB, 0.7), (X0, 0.2, Z0), (X1, 0.2, Z0), (X1, 0.2, Z1), (X0, 0.2, Z1))


def portal(k, P, F, s, w, h, deep=2.0, proud=1.2):
    """A tall doorway: a deep niche with a hood of stalactites, a frame standing out round it, bands of red and white."""
    m = P["m"]
    k.box(m, (w * 0.14, h, proud), (s - w * 0.43, 0, proud / 2), F)
    k.box(m, (w * 0.14, h, proud), (s + w * 0.43, 0, proud / 2), F)
    recess(k, m, P["pale"], lambda a, b, d=0: F(a, b, d + proud * 0.8), s - w * 0.37, s + w * 0.37, 0, h, s, w * 0.24, h * 0.56, h * 0.3, deep)
    k.box(P["pale"], (w, h * 0.045, proud + 0.5), (s, h - h * 0.02, proud / 2), F)
    for i in range(7):
        k.box(P["red"], (w * 0.15, h * 0.035, proud + 0.06), (s - w * 0.43, h * (0.06 + i * 0.13), proud / 2), F)
        k.box(P["red"], (w * 0.15, h * 0.035, proud + 0.06), (s + w * 0.43, h * (0.06 + i * 0.13), proud / 2), F)
    d = proud * 0.8 - deep
    k.box(P["dark"], (w * 0.22, h * 0.27, 0.2), (s, 0, d + 0.15), F)
    for i in range(3):
        k.box(P["pale"], (w * (0.46 - i * 0.12), h * 0.05, deep * (0.75 - i * 0.2)), (s, h * (0.5 + i * 0.07), d + deep * (0.37 - i * 0.1)), F)
    battlements(k, m, lambda a, b, q=0: F(a, b, q + proud), s - w / 2, s + w / 2, h * 1.02, h * 0.05, h * 0.06, 0.4)


# ------------------------------------------------------------------ the river and downtown

def cairo_tower():
    # 1961: 187 m of open concrete net in the shape of a lotus stem, splitting into petals round the deck at the top.
    k = Kit()
    m, core, pane, base_ = stone("tower_net", 0xD8CDB6), stone("tower_core", 0x9A8E7C), glass(0x47535A), stone("tower_granite", 0xA98C78)
    H = 187
    R = lambda y: 7.6 + 1.9 * math.exp(-y / 22) + (3.0 * ((y - 128) / 27) ** 2 if y > 128 else 0)  # noqa: E731
    k.turned(core, [(5.6, 0), (4.6, 20), (4.4, 160)], 20)
    k.turned(base_, [(14, 0), (14, 4.6), (12.6, 5), (12.4, 6)], 28)
    k.turned(pane, [(13.4, 0.8), (13.4, 3.8)], 28)
    n, rows = 16, 34
    top = 155
    for i in range(n):
        for sg in (-1, 1):
            pts = []
            for j in range(rows + 1):
                y = 5 + (top - 5) * j / rows
                t = TAU * (i + 0.5 * (sg * (1 if j % 2 else 0) + 0)) / n
                pts.append((math.cos(t) * R(y), y, math.sin(t) * R(y)))
            k.pipe(m, pts, 0.42, 4, caps=False)
    for j in range(0, rows + 1, 2):
        y = 5 + (top - 5) * j / rows
        k.turned(m, [(R(y) - 0.4, y - 0.18), (R(y) + 0.1, y - 0.18), (R(y) + 0.1, y + 0.18), (R(y) - 0.4, y + 0.18)], 32)
    # The head: petals opening, two glass decks, a mast.
    for i in range(n):
        t = TAU * i / n
        k.pipe(m, [(math.cos(t) * r, y, math.sin(t) * r) for r, y in ((R(150), 150), (12.2, 157), (12.6, 161), (11.6, 164.5))], 0.55, 5, 0.3)
    k.turned(m, [(5, 154), (10.6, 156.5), (10.8, 157.2), (5, 157.2)], 32)
    k.turned(pane, [(9.4, 157.2), (9.8, 160.8)], 32)
    k.turned(m, [(9.9, 160.8), (11.0, 161.2), (11.0, 162.6), (10.8, 162.6), (10.8, 161.6), (5, 161.6)], 32)
    k.turned(pane, [(6.6, 161.6), (6.8, 165)], 28)
    k.turned(m, [(7.6, 165), (7.8, 166), (3, 167), (2.2, 170), (1.6, 174)], 24)
    k.pipe(metal("mast", 0xC23A2E), [(0, 172, 0), (0, H, 0)], 0.55, 6, 0.12)
    return k.node("cairo-tower", 8.0, 0.45, 8)


def egyptian_museum():
    # 1902: a long pink front with a triumphal arch in its middle, two storeys, a flat dome behind the arch. ( +z the front, south. )
    k = Kit()
    m, trim, pane, tile = stone("museum_pink", 0xC4705A), stone("museum_white", 0xEDE3D2), glass(0x47535A), stone("museum_roof", 0xB98F78)

    def body(x0, x1, z0, z1, top, n=6.0, plain=False):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            q = max(1, round(2 * h / n))
            w = 2 * h / q
            k.box(trim, (2 * h + 0.5, 1.2, 0.5), (0, 0, 0), F)
            for i in range(q):
                s = -h + (i + 0.5) * w
                if plain:
                    k.poly(m, F(s - w / 2, 0), F(s + w / 2, 0), F(s + w / 2, top - 1), F(s - w / 2, top - 1))
                    k.box(pane, (w * 0.4, 2.6, 0.14), (s, top - 5.4, 0.02), F)
                else:
                    k.arch(m, F, s - w / 2, s + w / 2, 0, top - 1, s, w * 0.3, top * 0.56, 1.8, 0.8, 8, (0.4, 0.3), pane)
                k.box(trim, (0.7, top - 1, 0.5), (s - w / 2, 0, 0.1), F)
            k.cornice(trim, F, -h, h, [(0, top - 1.2), (0.8, top - 0.9), (0.8, top - 0.3), (0.1, top - 0.3), (0.1, top + 0.9), (-0.4, top + 0.9)], False)
        k.poly(tile, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    body(-60, 60, 28, 58, 14)
    for s in (-1, 1):
        body(s * 54 - 8.5, s * 54 + 8.5, -60, 60, 16)
    body(-46, 46, -62, -36, 13, plain=True)
    solid(k, m, -46, 46, -36, 28, 0, 11, tile)
    solid(k, m, -11, 11, -38, 40, 11, 17, tile)
    for ax in (-1, 1):
        F = facing(ax * 11, 0, ax, 0)
        k.facade(m, pane, F, -36, 26, 12, 16.4, 14, 1, (0.2, 0.2), 0.3)
    # Behind the arch, the dome on its square.
    solid(k, m, -12, 14, 33, 58, 14, 20, trim)
    k.turned(m, [(10.6, 20), (10.6, 23), (11.2, 23.4), (11.2, 24.2), (10.4, 24.4)], 28, (1, 0, 45), angle=20)
    k.turned(trim, [(10.4 * math.cos(i / 8 * math.pi / 2) + 0.02, 24.2 + 5.8 * math.sin(i / 8 * math.pi / 2)) for i in range(9)], 28, (1, 0, 45), angle=60)
    k.turned(trim, [(1.0, 29.8), (1.0, 31), (0.1, 32)], 10, (1, 0, 45))
    # The arch.
    F = facing(1, 63, 0, 1)
    k.arch(m, F, -10.5, 10.5, 0, 18, 0, 4.6, 9.4, None, 4.0, 14, (0.9, 0.5), pane)
    for s in (-1, 1):
        for q in (6.2, 9.2):
            k.box(trim, (1.6, 1.8, 1.6), (s * q, 0, 0.9), F)
            k.column(trim, F, s * q, 1.0, 1.8, 13.4, 0.6, 12)
        k.poly(m, (1 + s * 10.5, 0, 57), (1 + s * 10.5, 0, 63), (1 + s * 10.5, 18, 63), (1 + s * 10.5, 18, 57))
        # A goddess each side of the arch, in a niche.
        k.box(trim, (1.8, 5.4, 0.4), (s * 7.7, 3, 0.1), F)
    k.box(trim, (21.6, 1.4, 2.6), (0, 13.4, 0.9), F)
    k.box(trim, (22.4, 1.0, 2.4), (0, 17.6, 0.5), F)
    k.poly(tile, F(-10.5, 18, 0), F(10.5, 18, 0), F(10.5, 18, -6), F(-10.5, 18, -6))
    k.box(m, (15, 2.4, 1.6), (0, 18.4, 0), F)
    k.turned(trim, [(0.1, 14.8), (0.9, 15), (1.1, 16), (0.8, 17), (0.1, 17.3)], 12, F(0, 0, 0.9))
    return k.node("egyptian-museum", 6.0, 0.45, 8)


def mogamma():
    # 1951: fourteen storeys of government offices bent round the square's end, sand-coloured, stepped up to its middle. ( +x the front, hollow. )
    k = Kit()
    m, trim, pane = stone("mogamma", 0xC9BBA0), stone("mogamma_trim", 0xDBD0B9), glass(0x4D585C)
    R = 118
    C = (R + 6, 0)

    def arc(t, d):
        a = math.pi + t
        return (C[0] + math.cos(a) * (R + d), C[1] + math.sin(a) * (R + d))

    def slab(t0, t1, d0, d1, top, floors, bays):
        for d, sg in ((d0, 1), (d1, -1)):
            n = max(1, bays // 5)
            for i in range(n):
                p, q = arc(mix(t0, t1, i / n), d), arc(mix(t0, t1, (i + 1) / n), d)
                c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
                l = math.dist(p, q)
                u = (C[0] - c[0], C[1] - c[1])
                g = math.hypot(*u)
                F = facing(c[0], c[1], sg * u[0] / g, sg * u[1] / g)
                k.facade(m, pane, F, -l / 2, l / 2, 5, top - 1.4, 5, floors, (0.26, 0.26), 0.5)
                k.poly(m, F(-l / 2, 0), F(l / 2, 0), F(l / 2, 5), F(-l / 2, 5))
                k.poly(m, F(-l / 2, top - 1.4), F(l / 2, top - 1.4), F(l / 2, top + 0.8), F(-l / 2, top + 0.8))
                k.box(trim, (l + 0.3, 0.7, 0.9), (0, top - 0.4, 0.1), F)
                k.box(trim, (0.9, top - 1, 0.6), (-l / 2, 0, 0.1), F)
                for j in range(5):
                    k.box(pane, (l / 5 * 0.5, 3, 0.1), (-l / 2 + (j + 0.5) * l / 5, 1, 0.02), F)
        for t in (t0, t1):
            p, q = arc(t, d0), arc(t, d1)
            k.poly(m, (p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], top, q[1]), (p[0], top, p[1]))
        n = 12
        k.grid(trim, [[(arc(mix(t0, t1, i / n), d)[0], top, arc(mix(t0, t1, i / n), d)[1]) for i in range(n + 1)] for d in (d0, d1)])

    slab(-0.55, 0.55, -8, 14, 45, 11, 40)
    slab(-0.26, 0.26, -11, 17, 55, 13, 20)
    slab(-0.1, 0.1, -14, 19, 58, 14, 10)
    F = facing(arc(0, -14)[0], 0, 1, 0)
    for i in range(5):
        k.box(trim, (1.6, 16, 1.4), (mix(-9, 9, i / 4), 0, 0.6), F)
    k.box(trim, (22, 1.4, 5), (0, 9, 2), F)
    k.box(glass(0x3E484C), (17, 8.6, 0.3), (0, 0, 0.2), F)
    return k.node("mogamma", 8.0, 0.45, 8)


def abdeen():
    # 1874: the kings' palace on its square: a cream front of two storeys, 300 m long, a columned middle and end blocks standing forward. ( -z the front. )
    k = Kit()
    m, trim, pane, tile = stone("abdeen", 0xE0CDA2), stone("abdeen_white", 0xF0E9D8), glass(0x4D585C), stone("abdeen_roof", 0xB7A27C)

    def body(x0, x1, z0, z1, top, n=5.0):
        for ax, az in SIDES:
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            q = max(1, round(2 * h / n))
            k.facade(m, pane, F, -h, h, 1.0, 7.0, q, 1, (0.3, 0.2), 0.5)
            k.facade(m, pane, F, -h, h, 7.8, top - 1.5, q, 1, (0.3, 0.18), 0.5)
            k.box(trim, (2 * h, 0.7, 0.8), (0, 7.0, 0.1), F)
            k.box(trim, (2 * h, 1.0, 0.4), (0, 0, 0), F)
            w = 2 * h / q
            for i in range(q):
                s = -h + (i + 0.5) * w
                k.box(trim, (w * 0.56, 0.4, 0.6), (s, top - 3.1, 0.1), F)
                k.box(trim, (0.5, top - 9.2, 0.35), (s - w / 2, 7.7, 0.05), F)
            k.cornice(trim, F, -h, h, [(0, top - 1.5), (0.9, top - 1.1), (0.9, top - 0.4), (0.1, top - 0.4), (0.1, top + 0.9), (-0.4, top + 0.9)], False)
        k.poly(tile, (x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1))

    body(-128, 128, -66, -44, 16)
    for s in (-1, 1):
        body(s * 140 - 15, s * 140 + 15, -76, -30, 18)
        body(s * 62 - 12, s * 62 + 12, -44, 30, 15, 6)
    body(-24, 24, -72, -40, 20)
    body(-74, 74, 30, 52, 15, 6)
    F = facing(0, -72, 0, -1)
    k.box(trim, (34, 7.4, 6), (0, 0, 3), F)
    for i in range(3):
        k.box(mat("cn_dark", 0x2A1D17, 0.9), (4.6, 5.8, 0.2), ((i - 1) * 9, 0, 6.05), F)
    for i in range(8):
        k.column(trim, F, mix(-15.6, 15.6, i / 7), 5, 7.4, 16.6, 0.62, 10)
    k.box(trim, (34, 1.8, 6.6), (0, 16.6, 3), F)
    k.poly(trim, F(-17, 18.4, 6.2), F(17, 18.4, 6.2), F(0, 23.6, 6.2))
    k.grid(tile, [[F(-17, 18.4, d), F(0, 23.6, d), F(17, 18.4, d)] for d in (6.2, -8)], angle=10)
    return k.node("abdeen-palace", 6.0, 0.45, 6)


def ramses():
    # Cairo's main station: a long hall in the Moorish style, striped and arched, a great horseshoe door between two towers. ( +z the front. )
    k = Kit()
    P = S()
    m, pale, pane = P["pale"], P["white"], P["glass"]
    red = stone("ramses_red", 0xB07A5C)
    for ax, az in SIDES:
        F = facing(ax * 94, az * 24, ax, az)
        h = 24 if ax else 94
        n = 7 if ax else 25
        w = 2 * h / n
        for i in range(n):
            s = -h + (i + 0.5) * w
            recess(k, m, pane, F, s - w / 2, s + w / 2, 0, 9, s, w * 0.27, 5.0, w * 0.27, 0.8, 1.0)
        niches(k, m, pane, F, -h, h, 9.8, 15.6, n * 2, 0.5, 0.5, 0.08)
        for y in (1.2, 3.4, 9.0, 15.6):
            k.box(red, (2 * h + 0.1, 0.7, 0.2), (0, y, 0.0), F)
        battlements(k, pale, F, -h, h, 16.4, 1.2, 1.6, 0.4)
    k.poly(stone("ramses_roof", 0xB8AC96), (-94, 16.3, -24), (94, 16.3, -24), (94, 16.3, 24), (-94, 16.3, 24))
    F = facing(0, 27, 0, 1)
    k.box(m, (44, 22, 10), (0, 0, -5), F)
    G = lambda s, y, d=0: F(s, y, d + 0.1)  # noqa: E731
    recess(k, m, pane, G, -13, 13, 0, 21, 0, 7.6, 9.6, 8.6, 3.0)
    k.pipe(red, [G(8.4 * math.cos(math.pi * i / 16), 9.4 + 9.6 * math.sin(math.pi * i / 16), 0.2) for i in range(17)], 0.4, 6)
    for i in range(-3, 4):
        k.box(pale, (0.3, 17, 0.3), (i * 2.1, 0, -2.6), F)
    for y in (5, 9.6, 13):
        k.box(pale, (15, 0.3, 0.3), (0, y, -2.6), F)
    battlements(k, pale, F, -22, 22, 22, 1.3, 1.8, 0.5)
    for s in (-1, 1):
        x, z = s * 18.5, 25.5
        solid(k, m, x - 4.2, x + 4.2, z - 4.2, z + 4.2, 0, 29, pale)
        for ax, az in SIDES:
            H = facing(x + ax * 4.26, z + az * 4.26, ax, az)
            niches(k, pale, P["dark"], H, -2.6, 2.6, 22, 28, 2, 0.6, 0.3, 0.05)
            niches(k, m, pane, H, -2, 2, 10, 16, 1, 0.55, 0.3, 0.05)
            for y in (3, 8, 19, 20.6):
                k.box(red, (8.6, 0.6, 0.1), (0, y, 0), H)
            battlements(k, pale, H, -4.2, 4.2, 29, 1.0, 1.4, 0.4)
        k.turned(pale, [(2.6, 29), (2.6, 32), (3.0, 32.2), (3.0, 32.6)], 12, (x, 0, z))
        dome(k, pale, (x, 32.4, z), 2.6, 4.2, tip=P["gold"], n=16)
    return k.node("ramses-station", 6.0, 0.45, 8)


def maspero():
    # 1960: the television building on the Nile: a round drum of offices eleven storeys high and a slab of twenty-eight on top of it, a mast over that. ( -z the river. )
    k = Kit()
    m, trim, pane = stone("maspero", 0xD6CDB9), stone("maspero_trim", 0xBFB49C), glass(0x54626A)
    n = 44
    rows = [(math.cos(math.pi + math.pi * i / n) * 90, 18 + math.sin(math.pi + math.pi * i / n) * 64) for i in range(n + 1)]
    pts = rows + [(90, 44), (-90, 44)]
    for i in range(n):
        p, q = rows[i], rows[i + 1]
        c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        l = math.dist(p, q)
        u = ((q[1] - p[1]) / l, -(q[0] - p[0]) / l)
        F = facing(c[0], c[1], u[0], u[1])
        k.facade(m, pane, F, -l / 2, l / 2, 5, 42, 2, 10, (0.16, 0.24), 0.6)
        k.poly(pane, F(-l / 2, 0, -1.5), F(l / 2, 0, -1.5), F(l / 2, 5, -1.5), F(-l / 2, 5, -1.5))
        k.box(trim, (1.0, 5, 1.0), (-l / 2, 0, -0.4), F)
        k.poly(m, F(-l / 2, 42), F(l / 2, 42), F(l / 2, 44), F(-l / 2, 44))
    for (ax, az, far, half, mid) in ((1, 0, 90, 13, 31), (-1, 0, 90, 13, 31), (0, 1, 44, 90, 0)):
        F = facing(ax * far, mid if ax else 44, ax, az)
        k.facade(m, pane, F, -half, half, 0, 44, round(half / 2.2), 11, (0.2, 0.26), 0.5)
    k.poly(trim, *[(x, 43, z) for x, z in pts])
    block(k, m, pane, oblong(-34, 34, 4, 24), 43, 118, 4.8, 4.4, (0.16, 0.26), 0.6)
    block(k, trim, pane, oblong(-20, 20, 8, 20), 118, 126, 4, 4, (0.2, 0.3), 0.3)
    for y0, y1, a, b in ((126, 150, 2.4, 1.2), (150, 168, 1.2, 0.3)):
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.pipe(metal("mast", 0xC23A2E), [(sx * a, y0, 14 + sz * a), (sx * b, y1, 14 + sz * b)], 0.22, 4)
        for i in range(6):
            t = (i + 0.5) / 6
            q = mix(a, b, t)
            k.box(metal("mast", 0xC23A2E), (2 * q, 0.2, 2 * q), (0, mix(y0, y1, t), 14))
    return k.node("maspero", 14.0, 0.5, 6)


def foreign_ministry():
    # 1994: 143 m of pale pink stone by the Nile, a square shaft that opens at its head like a lotus column.
    k = Kit()
    m, trim, pane = stone("mfa", 0xD9C3A6), stone("mfa_trim", 0xE8DAC4), glass(0x4F5F6A)
    a = 17
    block(k, m, pane, oblong(-a, a, -a, a), 8, 116, 4.2, 4.0, (0.26, 0.24), 0.6, None, 0)
    for ax, az in SIDES:
        F = facing(ax * a, az * a, ax, az)
        arcade(k, trim, facing(ax * (a + 3), az * (a + 3), ax, az), -a - 3, a + 3, 0, 9, 5, 2.4)
        for s in (-1, -0.34, 0.34, 1):
            k.box(trim, (2.4 if abs(s) == 1 else 1.4, 108, 1.4), (s * (a - 1), 8, 0.4), F)
        # The petals: ribs that lean out as they rise.
        for i in range(9):
            s = mix(-1, 1, i / 8)
            k.grid(trim, [[F(s * (a + d) + o, y, d) for o in (-0.7, 0.7)] for d, y in ((0.6, 112), (1.2, 120), (2.8, 128), (5.6, 135), (6.0, 138))], False, 60)
        k.grid(pane, [[F(-(a + d) * 0.98, y, d - 0.5), F((a + d) * 0.98, y, d - 0.5)] for d, y in ((0.6, 112), (1.2, 120), (2.8, 128), (5.6, 135))], False, 60)
        k.box(trim, (2 * a + 13, 2.6, 1.4), (0, 135.6, 5.8), F)
    k.box(m, (46, 1.8, 46), (0, 8, 0))
    k.box(trim, (44, 1, 44), (0, 134.6, 0))
    solid(k, m, -9, 9, -9, 9, 135, 142, trim)
    return k.node("cairo-foreign-ministry", 12.0, 0.5, 6)


def baron():
    # 1911: a Hindu palace in Heliopolis, all of concrete the colour of terracotta: a carved tower like a temple's, elephants and dancers on every edge. ( +x the front. )
    k = Kit()
    m, dark, trim = stone("baron", 0xB07550), mat("cn_dark", 0x2A1D17, 0.9), stone("baron_trim", 0xC48B64)
    rnd = random.Random(4)
    for i, a in enumerate((25, 21.5)):
        k.box(m, (2 * a, 2.4, 2 * a), (0, i * 2.4, 0))
        for ax, az in SIDES:
            F = facing(ax * a, az * a, ax, az)
            n = 9
            for j in range(n):
                s = mix(-a, a, j / (n - 1))
                k.box(trim, (1.2, 1.6, 1.2), (s, (i + 1) * 2.4, -0.7), F)
                k.ball(trim, 0.6, F(s, (i + 1) * 2.4 + 2.0, -0.7), (1, 1.1, 1), 8, 6)
            k.box(trim, (2 * a, 0.8, 0.4), (0, (i + 1) * 2.4, -0.7), F)
    y = 4.8

    def tier(x, z, a, b, y0, y1, n, deep=0.7):
        solid(k, m, x - a, x + a, z - b, z + b, y0, y1)
        for ax, az in SIDES:
            F = facing(x + ax * a, z + az * b, ax, az)
            h = b if ax else a
            w = 2 * h / n
            for i in range(n):
                s = -h + (i + 0.5) * w
                q = w * 0.26
                k.poly(dark, F(s - q, y0 + 0.5, 0.05), F(s + q, y0 + 0.5, 0.05), F(s + q, mix(y0, y1, 0.6), 0.05), F(s, mix(y0, y1, 0.78), 0.05), F(s - q, mix(y0, y1, 0.6), 0.05))
                k.column(trim, F, s - w / 2 + 0.25, 0.3, y0, y1 - 0.6, 0.24, 6)
            for d, t, h1 in ((deep, 0.5, 0), (deep * 0.55, 0.5, 0.5), (deep * 0.2, 0.4, 1.0)):
                k.box(trim, (2 * h + 2 * d, t, 2 * d + 0.3), (0, y1 - 0.4 + h1, 0), F)
            for i in range(n + 2):
                k.ball(trim, 0.4, F(mix(-h, h, (i + 0.5) / (n + 2)), y1 + 1.2, 0), (1, 1.7, 1), 5, 4)

    tier(0, 0, 14, 12, y, y + 6.4, 6)
    tier(0, 0, 12.4, 10.4, y + 6.8, y + 12, 6)
    tier(7, 0, 5.6, 8, y + 12.4, y + 15.4, 4)
    F = facing(14, 0, 1, 0)
    k.box(m, (9, 5.6, 6), (0, y, 3), F)
    k.box(dark, (3, 4.2, 0.2), (0, y, 6.05), F)
    k.box(trim, (10.4, 0.8, 7), (0, y + 5.6, 3), F)
    for j in range(9):
        k.box(trim, (7, 4.8 - j * 0.53, 0.8), (0, 0, 6.3 + j * 0.8), F)

    def sikhara(x, z, r, y0, h):
        """A temple's tower: ribs of little towers, closing in on a curve to a cushion and a vase."""
        rows = []
        n = 12 if r > 3 else 6
        for i in range(n):
            t = i / n
            q = r * (1 - t ** 1.9 * 0.72)
            Y, d = y0 + h * 0.84 * t, h * 0.84 / n
            rows += [(q, Y), (q * 1.05, Y + d * 0.25), (q * 0.95, Y + d * 0.45)]
        ring = lambda q: [(x + cx * q, z + cz * q) for cx, cz in ((1, -0.4), (1.08, -0.2), (1.08, 0.2), (1, 0.4), (0.8, 0.45), (0.8, 0.8), (0.45, 0.8), (0.4, 1), (0.2, 1.08), (-0.2, 1.08), (-0.4, 1), (-0.45, 0.8), (-0.8, 0.8), (-0.8, 0.45), (-1, 0.4), (-1.08, 0.2), (-1.08, -0.2), (-1, -0.4), (-0.8, -0.45), (-0.8, -0.8), (-0.45, -0.8), (-0.4, -1), (-0.2, -1.08), (0.2, -1.08), (0.4, -1), (0.45, -0.8), (0.8, -0.8), (0.8, -0.45))]  # noqa: E731
        loft(k, m, [(Y, ring(q)) for q, Y in rows] + [(y0 + h * 0.85, ring(r * 0.2))], 18)
        k.turned(trim, [(r * 0.2, 0), (r * 0.42, h * 0.02), (r * 0.42, h * 0.05), (r * 0.18, h * 0.07), (r * 0.24, h * 0.1), (0.05, h * 0.16)], 14, (x, y0 + h * 0.84, z))
        for ax, az in SIDES:
            G = facing(x + ax * r * 1.1, z + az * r * 1.1, ax, az)
            k.box(trim, (r * 0.6, h * 0.26, r * 0.3), (0, y0, 0), G)
            k.box(dark, (r * 0.3, h * 0.16, 0.1), (0, y0 + 0.2, r * 0.16), G)
            k.poly(trim, G(-r * 0.36, y0 + h * 0.26, r * 0.15), G(r * 0.36, y0 + h * 0.26, r * 0.15), G(0, y0 + h * 0.36, r * 0.15))

    sikhara(-7.4, 0, 5.4, y + 12.6, 20)
    for z in (-5.4, 5.4):
        sikhara(7, z, 1.9, y + 16.4, 6)
    for sx in (-1, 1):
        for sz in (-1, 1):
            sikhara(sx * 18.4, sz * 18.4, 1.7, 4.8, 6)
    # Elephants under the balconies.
    for s in (-1, 1):
        for q in (-6, 6):
            G = facing(q, s * 12, 0, s)
            k.box(m, (4.6, 4.2, 2.4), (0, y + 6.6, 1.2), G)
            k.box(dark, (2.2, 2.8, 0.1), (0, y + 7, 2.45), G)
            sikhara(q, s * 13.2, 1.9, y + 10.8, 5)
            for e in (-1, 1):
                k.ball(trim, 0.8, G(e * 1.5, y + 6, 1.8), (1, 1.1, 1), 8, 6)
                k.pipe(trim, [G(e * 1.5, y + 6, 2.4), G(e * 1.5, y + 5, 2.9), G(e * 1.5, y + 4.2, 2.6)], 0.28, 5, 0.14)
    return k.node("baron-palace", 4.0, 0.42, 10)


# ------------------------------------------------------------------ the old city

def muhammad_ali():
    # 1848: the alabaster mosque on the Citadel: a great silver dome among half domes and four small ones, two pencil minarets 82 m high, a court before it.
    k = Kit()
    P = S()
    m, lead, gold, pane = stone("alabaster", 0xD9CCB0, 0.75), P["lead"], P["gold"], P["glass"]
    cz = 26
    solid(k, m, -26, 26, cz - 25, cz + 25, 0, 20, lead)
    for ax, az in SIDES:
        F = facing(ax * 26, cz + az * 25, ax, az)
        h = 25 if ax else 26
        niches(k, m, pane, facing(ax * 26.1, cz + az * 25.1, ax, az), -h + 1, h - 1, 1.2, 8.6, 9, 0.44, 0.5, 0.08)
        niches(k, m, pane, facing(ax * 26.1, cz + az * 25.1, ax, az), -h + 1, h - 1, 10.4, 17.4, 9, 0.44, 0.5, 0.08)
        for y in (9.3, 18.6):
            k.box(m, (2 * h + 1.2, 0.8, 1.4), (0, y, 0.1), F)
        # A great arch of windows under each half dome.
        G = facing(ax * 15.4, cz + az * 15.4, ax, az)
        arc = [(12.4 * math.cos(math.pi * i / 16), 20 + 11.5 * math.sin(math.pi * i / 16)) for i in range(17)]
        k.poly(m, *[G(s, y, 0) for s, y in arc])
    # Four half domes, a small dome at each corner, the great one over them.
    for ax, az in SIDES:
        t = math.atan2(az, ax)
        r = 11.6
        rows = [[(ax * 14 + math.cos(t - math.pi / 2 + math.pi * j / 18) * r * math.cos(q), 20.5 + r * 0.98 * math.sin(q), cz + az * 14 + math.sin(t - math.pi / 2 + math.pi * j / 18) * r * math.cos(q)) for j in range(19)] for q in [math.pi / 2 * i / 8 for i in range(9)]]
        k.grid(lead, rows, False, 60)
        k.grid(m, [[(ax * 14 + math.cos(t - math.pi / 2 + math.pi * j / 18) * (r + 0.5), y, cz + az * 14 + math.sin(t - math.pi / 2 + math.pi * j / 18) * (r + 0.5)) for j in range(19)] for y in (19.8, 21.4)], False, 60)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 18.4, cz + sz * 18.2
            k.turned(m, [(5.8, 20), (5.8, 23.4), (6.2, 23.6), (6.2, 24.2), (5.4, 24.3)], 20, (x, 0, z), angle=20)
            k.turned(lead, [(5.6 * math.cos(q), 24.2 + 5.4 * math.sin(q)) for q in [math.pi / 2 * i / 7 * 0.999 for i in range(8)]], 20, (x, 0, z), angle=60)
            crescent(k, gold, (x, z), 29.4, 0.8)
            # The turrets that hold the piers down.
            x, z = sx * 12.2, cz + sz * 12.2
            k.turned(m, [(1.8, 20), (1.8, 36), (2.1, 36.2), (1.6, 37)], 8, (x, 0, z), angle=10)
            k.turned(lead, [(1.8, 36.8), (1.5, 38), (0.1, 40)], 8, (x, 0, z), angle=40)
    k.box(m, (24, 14, 24), (0, 20, cz))
    k.turned(m, [(12.4, 33), (12.4, 38.4), (13.0, 38.7), (13.0, 39.6), (11.8, 39.8)], 40, (0, 0, cz), angle=20)
    for i in range(24):
        t = TAU * (i + 0.5) / 24
        niches(k, m, pane, facing(math.cos(t) * 12.44, cz + math.sin(t) * 12.44, math.cos(t), math.sin(t)), -1.1, 1.1, 33.8, 38.2, 1, 0.6, 0.3, 0.05)
    k.turned(lead, [(12.2 * math.cos(q), 39.6 + 11.4 * math.sin(q)) for q in [math.pi / 2 * i / 11 * 0.999 for i in range(12)]], 40, (0, 0, cz), angle=60)
    for i in range(20):
        t = TAU * i / 20
        k.pipe(lead, [(math.cos(t) * 12.3 * math.cos(q), 39.6 + 11.5 * math.sin(q), cz + math.sin(t) * 12.3 * math.cos(q)) for q in (0, 0.4, 0.8, 1.2, 1.45)], 0.16, 3, caps=False)
    crescent(k, gold, (0, cz), 50.8, 1.4)
    for s in (-1, 1):
        ottoman(k, m, lead, gold, (s * 23, 1), 0, 82, 2.0)
    # The court: arches on slim columns all round, little domes over them, the fountain and the clock tower.
    x0, x1, z0, z1 = -27, 27, -54, 0
    for ax, az in ((1, 0), (-1, 0), (0, -1)):
        F = facing(ax * 27, -27 if ax else -54, ax, az)
        h = 27
        niches(k, m, pane, F, -h, h, 0, 9.4, 11, 0.42, 0.6, 0.12)
        k.box(m, (2 * h + 1, 0.8, 1.2), (0, 9.2, 0.1), F)
    for ax, az in SIDES:
        G = facing(ax * 20, -27 + az * 20, -ax, -az)
        arcade(k, m, G, -20, 20, 0, 9.4, 10, 0.7, fill=0.4)
        for i in range(11):
            s = mix(-23.5, 23.5, i / 10)
            x, z = (ax * 23.5, -27 + s) if ax else (s, -27 + az * 23.5)
            if az == 1:
                continue
            k.turned(lead, [(2.1 * math.cos(q), 9.9 + 1.9 * math.sin(q)) for q in (0, 0.4, 0.8, 1.2, 1.55)], 12, (x, 0, z), angle=60)
    for a, b, c, d in ((-27, 27, -54, -47), (-27, 27, -7, 0), (-27, -20, -47, -7), (20, 27, -47, -7)):
        k.poly(m, (a, 9.8, c), (b, 9.8, c), (b, 9.8, d), (a, 9.8, d))
    k.poly(stone("court", 0xE2DBCB, 0.7), (-20, 0.2, -47), (20, 0.2, -47), (20, 0.2, -7), (-20, 0.2, -7))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(m, [(math.cos(t) * 4.4, 0, -27 + math.sin(t) * 4.4), (math.cos(t) * 4.4, 5, -27 + math.sin(t) * 4.4)], 0.26, 8)
    k.turned(lead, [(6.6, 4.9), (6.4, 5.3), (4.4, 5.8), (4.4, 6.4), (4.0, 8), (2.8, 9.6), (1.2, 10.5), (0.05, 10.8)], 8, (0, 0, -27), angle=40)
    iron = mat("clock_iron", 0x8C6B48, 0.6, 0.2)
    solid(k, iron, -2, 2, -56, -52, 9, 19)
    for ax, az in SIDES:
        F = facing(ax * 2, -54 + az * 2, ax, az)
        k.poly(stone("clock", 0xF1EFE6, 0.5), *[F(math.cos(TAU * i / 16) * 1.2, 16.4 + math.sin(TAU * i / 16) * 1.2, 0.06) for i in range(16)])
    k.turned(lead, [(2.8, 19), (2.2, 21), (0.8, 22.4), (0.1, 25)], 8, (0, 0, -54), angle=40)
    return k.node("mosque-of-muhammad-ali", 7.0, 0.45, 8)


def sultan_hassan():
    # 1363: sheer walls 36 m high with windows in tall slots, a doorway as high as the wall, a brick dome over the tomb between two minarets, the taller 81 m.
    k = Kit()
    P = S()
    m = P["m"]
    H = 33
    # ( Its plan: the tomb at +z, the long front to the street at +x, which bends at the door. )
    plan = [(-30, -70), (26, -76), (42, -66), (36, -46), (32, 44), (16, 44), (16, 76), (-18, 76), (-18, 44), (-34, 44), (-36, -20)]
    c = (0, 0)
    from vancouver import wall
    for i, p in enumerate(plan):
        q = plan[(i + 1) % len(plan)]
        F, h = wall(p, q, (0, 10) if i in (6, 5, 7) else c)
        n = max(1, round(h / 3.4))
        w = 2 * h / n
        for j in range(n):
            s = -h + (j + 0.5) * w
            k.poly(m, F(s - w / 2, 0), F(s + w / 2, 0), F(s + w / 2, 3.4), F(s - w / 2, 3.4))
            if h > 4:
                # The slot, eight windows deep.
                recess(k, m, m, F, s - w / 2, s + w / 2, 3.4, H - 5, s, w * 0.22, H - 9, 1.6, 0.8, 5.0)
                for f in range(6):
                    k.box(P["dark"], (w * 0.24, 2.2, 0.1), (s, 6.2 + f * 3.1, -0.72), F)
            else:
                k.poly(m, F(s - w / 2, 3.4), F(s + w / 2, 3.4), F(s + w / 2, H - 5), F(s - w / 2, H - 5))
        k.poly(m, F(-h, H - 5), F(h, H - 5), F(h, H - 2.2), F(-h, H - 2.2))
        k.grid(P["pale"], [[F(-h, y, d), F(h, y, d)] for d, y in ((0, H - 2.4), (0.5, H - 1.8), (0.5, H - 1.4), (1.1, H - 0.8), (1.1, H - 0.2), (0.2, H))], angle=10)
        battlements(k, m, F, -h, h, H, 1.5, 2.2, 0.5)
        for y in (3.0, H - 6):
            k.box(P["red"], (2 * h, 0.5, 0.12), (0, y, 0), F)
    # The roof round its court.
    k.poly(P["pale"], (-36, H, -20), (-30, H, -70), (26, H, -76), (42, H, -66), (36, H, -46), (32, H, 44), (-34, H, 44))
    k.poly(P["pale"], (-18, H, 44), (16, H, 44), (16, H, 76), (-18, H, 76))
    for x0, x1, z0, z1, h in ((-15, 13, 20, 44, 6), (-15, 13, -40, -22, 5), (15, 26, -12, 10, 5), (-28, -17, -12, 10, 5)):
        solid(k, m, x0, x1, z0, z1, H, H + h, P["pale"])
    dark = P["dark"]
    k.poly(stone("court", 0xE2DBCB, 0.7), (-16, H + 0.1, -20), (14, H + 0.1, -20), (14, H + 0.1, 18), (-16, H + 0.1, 18))
    # The tomb's dome.
    x, z = -1, 60
    solid(k, m, x - 13, x + 13, z - 13, z + 13, H, H + 5, P["pale"])
    k.turned(m, [(12.6, H + 5), (12.0, H + 5.6), (12.0, H + 11), (12.5, H + 11.2), (12.5, H + 12)], 32, (x, 0, z), angle=20)
    for i in range(16):
        t = TAU * i / 16
        niches(k, m, dark, facing(x + math.cos(t) * 12.04, z + math.sin(t) * 12.04, math.cos(t), math.sin(t)), -1.7, 1.7, H + 6, H + 10.8, 1, 0.5, 0.3, 0.05)
    dome(k, stone("hassan_dome", 0xA79272), (x, H + 12, z), 12.2, 17, 1.0, 0.06, 32, P["gold"], 5)
    mamluk(k, P, (12.6, 73), 0, (4.3, 44, 57, 66))
    mamluk(k, P, (-15, 73), 0, (3.6, 38, 45, 50))
    # The door, 38 m of it.
    a, b = (42, -66), (36, -46)
    F, h = wall(a, b, c)
    portal(k, P, F, 0, 17, 37.5, 5.5, 1.6)
    for j in range(8):
        k.box(P["pale"], (10 + j, 3 - j * 0.38, 0.8), (0, 0, 2.2 + j * 0.8), F)
    return k.node("mosque-of-sultan-hassan", 7.0, 0.45, 8)


def rifai():
    # 1912, but built to match it across the lane: walls as high, tall recesses between giant columns, two minarets over the door, a carved dome. ( -x faces the other. )
    k = Kit()
    P = S()
    m, H = P["m"], 29
    solid(k, m, -36, 36, -43, 43, 0, H, P["pale"])
    for ax, az in SIDES:
        F = facing(ax * 36, az * 43, ax, az)
        h = 43 if ax else 36
        n = 8 if ax else 7
        w = 2 * h / n
        for i in range(n):
            s = -h + (i + 0.5) * w
            G = facing(ax * 36.1, az * 43.1, ax, az)
            recess(k, m, P["pale"], G, s - w / 2, s + w / 2, 0, H - 3, s, w * 0.3, H * 0.68, w * 0.3, 0.9, 2.0)
            for y, t in ((3.4, 4.2), (10, 4.4), (16.4, 3)):
                k.box(P["dark"], (w * 0.26, t, 0.12), (s, y, -0.7), F)
            k.column(P["pale"], F, s - w / 2, 0.6, 2, H - 3.6, 0.6, 10)
            k.box(P["pale"], (1.7, 2, 1.7), (s - w / 2, 0, 0.5), F)
        k.box(P["red"], (2 * h, 0.7, 0.3), (0, H * 0.33, 0), F)
        k.grid(P["pale"], [[F(-h, y, d), F(h, y, d)] for d, y in ((0.2, H - 3), (0.9, H - 2.2), (0.9, H - 1.6), (1.5, H - 1), (1.5, H), (0, H))], angle=10)
        battlements(k, m, F, -h, h, H, 1.6, 2.2, 0.5)
    x, z = 6, 6
    solid(k, m, x - 11, x + 11, z - 11, z + 11, H, H + 5, P["pale"])
    k.turned(m, [(10.4, H + 5), (10.4, H + 10), (10.9, H + 10.2), (10.9, H + 11)], 28, (x, 0, z), angle=20)
    for i in range(16):
        t = TAU * i / 16
        niches(k, m, P["dark"], facing(x + math.cos(t) * 10.44, z + math.sin(t) * 10.44, math.cos(t), math.sin(t)), -1.6, 1.6, H + 5.6, H + 9.8, 1, 0.5, 0.3, 0.05)
    dome(k, m, (x, H + 11, z), 10.4, 14, 1.0, 0.1, 32, P["gold"], 5)
    for i in range(20):
        t = TAU * i / 20
        k.pipe(P["pale"], [(x + math.cos(t) * 10.5 * math.cos(q), H + 12.4 + 11.4 * math.sin(q), z + math.sin(t) * 10.5 * math.cos(q)) for q in (0, 0.4, 0.8, 1.15)], 0.24, 4, caps=False)
    for x, z, r in ((-20, -24, 5.2), (-20, 30, 5.2)):
        k.turned(m, [(r, H), (r, H + 4)], 20, (x, 0, z))
        dome(k, m, (x, H + 4, z), r, r * 1.4, 1.0, 0.1, 20, P["gold"], 3)
    for z in (-9, 15):
        mamluk(k, P, (-33, z), 0, (3.4, H + 7, H + 17, H + 24))
    F = facing(-36, 3, -1, 0)
    portal(k, P, F, 0, 15, 27, 4.5, 2.0)
    for j in range(6):
        k.box(P["pale"], (13 + j, 2.4 - j * 0.4, 0.8), (0, 0, 2.6 + j * 0.8), F)
    return k.node("al-rifai-mosque", 7.0, 0.45, 8)


def azhar():
    # 970 and every century since: a court of keel arches with a crest like lace, three minarets of stone at its corner, one with two heads. ( The street's at -z. )
    k = Kit()
    P = S()
    courtyard(k, P, (-50, 50, -60, 61), (-22, 20, -40, 6), 11.5, 18, 11, crest=1.5)
    m = P["m"]
    F = facing(0, -60, 0, -1)
    # The Barbers' Gate: a double door under two carved arches.
    k.box(m, (22, 14.5, 4), (0, 0, 0), F)
    for s in (-4.4, 4.4):
        recess(k, P["pale"], P["dark"], lambda a, b, d=0: F(a, b, d + 2.1), s - 4.2, s + 4.2, 0, 13, s, 2.6, 6.5, 2.8, 2.0)
    battlements(k, m, lambda a, b, d=0: F(a, b, d + 2), -11, 11, 14.5, 1.2, 1.6, 0.5)
    mamluk(k, P, (-14, -47), 11.5, (2.7, 24, 33, 39))
    mamluk(k, P, (-3, -43.5), 11.5, (2.4, 21, 29, 34))
    # The tall one of al-Ghuri, with two bulbs.
    x, z, a = 24, -46, 3.2
    solid(k, m, x - a, x + a, z - a, z + a, 11.5, 27)
    balcony(k, P["pale"], (x, z), 28, a, 1.2, 1.3, 8, TAU / 16)
    k.turned(m, [(2.8, 27), (2.8, 40)], 8, (x, 0, z), turn=TAU / 16, angle=10)
    balcony(k, P["pale"], (x, z), 40.6, 2.8, 1.1, 1.3, 16)
    for s in (-1, 1):
        solid(k, m, x + s * 1.35 - 1, x + s * 1.35 + 1, z - 1, z + 1, 40, 47)
        k.turned(P["pale"], [(1.5, 46.8), (1.6, 47.4), (0.5, 47.8), (0.5, 48.4), (1.0, 49.6), (0.9, 51), (0.2, 52.4), (0.05, 53)], 10, (x + s * 1.35, 0, z), angle=50)
        crescent(k, P["gold"], (x + s * 1.35, z), 52.6, 0.6)
    for x, z, r, h in ((-32, -50, 5.4, 9), (0, 9, 4.4, 6), (0, 52, 4.4, 6)):
        k.turned(m, [(r, 11.4), (r, 14.6)], 20, (x, 0, z))
        dome(k, m, (x, 14.6, z), r, h, 1.0, 0.1, 20, P["gold"], 2.5)
    mamluk(k, P, (-44, 40), 11.5, (2.4, 20, 27, 31))
    return k.node("al-azhar-mosque", 6.0, 0.45, 8)


def hussein():
    # 1873: Gothic windows in red-and-cream stone, a slim Ottoman minaret at the back and a dome over the tomb. ( -x to the square. )
    k = Kit()
    P = S()
    m, H = P["pale"], 14
    solid(k, m, -50, 50, -27, 27, 0, H, P["m"])
    for ax, az in SIDES:
        F = facing(ax * 50.1, az * 27.1, ax, az)
        h = 27 if ax else 50
        n = 7 if ax else 13
        niches(k, m, P["glass"], F, -h, h, 1.4, 11.4, n, 0.42, 0.8, 0.08)
        for i in range(n):
            s = mix(-h, h, (i + 0.5) / n)
            k.pipe(P["white"], [F(s, 3, -0.6), F(s, 9, -0.6)], 0.16, 4)
            k.box(P["pale"], (0.8, 12, 0.5), (mix(-h, h, i / n), 0, 0.1), F)
        for y in (0.9, 12.2):
            k.box(P["pale"], (2 * h, 0.6, 0.3), (0, y, 0), F)
        battlements(k, m, F, -h, h, H, 1.3, 1.7, 0.4)
    k.turned(m, [(7.4, H), (7.4, H + 5), (7.8, H + 5.2), (7.8, H + 5.8)], 24, (30, 0, -12), angle=20)
    dome(k, m, (30, H + 5.8, -12), 7.4, 10, 1.0, 0.1, 28, P["gold"], 3.5)
    ottoman(k, m, P["lead"], P["gold"], (44, -21), 0, 58, 2.0)
    ottoman(k, m, P["lead"], P["gold"], (-45, 22), 0, 44, 1.6)
    F = facing(-50, 0, -1, 0)
    for s in (-14, 0, 14):
        portal(k, P, F, s, 7.6, 15.5, 1.8, 0.9)
    return k.node("al-hussein-mosque", 6.0, 0.45, 8)


def ibn_tulun():
    # 879: plain brick walls, a vast court of pointed arches, a domed fountain in the middle, and a stone minaret with its stair wound round the outside.
    k = Kit()
    P = S()
    P["m"] = stone("tulun", 0xC6AE86)
    P["red"] = P["m"]
    courtyard(k, P, (-60, 60, -58, 70), (-46, 46, -40, 50), 11.5, 24, 13, crest=2.6, win=0.34)
    m = P["m"]
    # The fountain house in the court.
    solid(k, m, -7, 7, -2, 12, 0, 10.5)
    for ax, az in SIDES:
        F = facing(ax * 7.05, 5 + az * 7.05, ax, az)
        recess(k, m, P["dark"], F, -7, 7, 0, 10.5, 0, 2.6, 5.0, 2.8, 1.6)
        battlements(k, m, F, -7, 7, 10.5, 0.9, 1.1, 0.4)
    k.turned(m, [(5.6, 10.5), (5.6, 14)], 8, (0, 0, 5), turn=TAU / 16, angle=10)
    dome(k, m, (0, 14, 5), 5.4, 7.4, 1.0, 0.1, 24, P["gold"], 2.5)
    # The minaret: square, then round, its stair outside; a ribbed cap.
    x, z, a = -8, -69, 6.4
    solid(k, m, x - a, x + a, z - a, z + a, 0, 21)
    for i, (ax, az) in enumerate(((0, 1), (1, 0), (0, -1), (-1, 0))):
        F = facing(x + ax * a, z + az * a, ax, az)
        y0, y1 = 1 + i * 5, 6 + i * 5
        k.grid(m, [[F(-a - 1.6, y0, 1.6), F(a + 1.6, y1, 1.6)], [F(-a - 1.6, y0 + 1.1, 1.6), F(a + 1.6, y1 + 1.1, 1.6)], [F(-a - 1.6, y0 + 1.1, 1.3), F(a + 1.6, y1 + 1.1, 1.3)]], angle=10)
        k.poly(m, F(-a - 1.6, 0, 1.6), F(a + 1.6, 0, 1.6), F(a + 1.6, y1, 1.6), F(-a - 1.6, y0, 1.6)) if i == 0 else k.box(m, (2 * a, 0.5, 1.6), (0, y0 + 2.2, 0.8), F)
        niches(k, m, P["dark"], facing(x + ax * (a + 0.05), z + az * (a + 0.05), ax, az), -3, 3, 11, 17, 2, 0.6, 0.4, 0.05)
    k.turned(m, [(4.6, 21), (4.6, 30)], 24, (x, 0, z))
    pts = [(x + math.cos(t) * 5.6, 21.6 + 8 * i / 20, z + math.sin(t) * 5.6) for i, t in enumerate([TAU * 0.8 * i / 20 for i in range(21)])]
    k.grid(m, [[(p[0], p[1] + h, p[2]) for p in pts] for h in (-0.6, 1.0)], angle=50)
    k.turned(m, [(5.0, 30), (5.0, 30.6), (2.6, 30.6)], 24, (x, 0, z))
    for y0, y1, r in ((30.6, 34.6, 2.5), (35, 38.4, 1.9)):
        k.turned(m, [(r, y0), (r, y1), (r + 0.6, y1 + 0.2), (r + 0.6, y1 + 0.6), (0.1, y1 + 0.7)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        for i in range(8):
            t = TAU * i / 8
            niches(k, m, P["dark"], facing(x + math.cos(t) * r * 0.945, z + math.sin(t) * r * 0.945, math.cos(t), math.sin(t)), -r * 0.36, r * 0.36, y0 + 0.4, y1 - 0.2, 1, 0.7, 0.2, 0.02)
    dome(k, m, (x, 39, z), 1.7, 2.8, 1.05, 0.05, 12, P["gold"], 1.6)
    # The bridge to the mosque's roof.
    k.box(m, (3.6, 2.4, 9), (x + 8, 9.6, -61))
    return k.node("mosque-of-ibn-tulun", 6.0, 0.45, 8)


def hakim():
    # 1013: a fortress of a front with a great gate standing out of it, a minaret on a huge square salient at each end, a white marble court. ( -z the front. )
    k = Kit()
    P = S()
    courtyard(k, P, (-59, 59, -58, 64), (-40, 40, -40, 28), 11.5, 16, 13, crest=1.7)
    m = P["m"]
    F = facing(0, -58, 0, -1)
    k.box(m, (15, 13.6, 6.4), (0, 0, 3.2), F)
    recess(k, P["pale"], P["dark"], lambda a, b, d=0: F(a, b, d + 6.5), -5, 5, 0, 13, 0, 2.6, 6.6, 3.0, 4.4)
    battlements(k, m, lambda a, b, d=0: F(a, b, d + 6.4), -7.5, 7.5, 13.6, 1.2, 1.6, 0.5)
    for s in (-1, 1):
        x, z = s * 52, -57
        for a, y0, y1 in ((8.6, 0, 11), (7.2, 11, 20)):
            k.box(m, (2 * a, y1 - y0, 2 * a), (x, y0, z), None, 0.94)
            for ax, az in SIDES:
                battlements(k, m, facing(x + ax * a * 0.94, z + az * a * 0.94, ax, az), -a * 0.94, a * 0.94, y1, 1.3, 1.7, 0.5)
        k.turned(m, [(4.2, 20), (4.2, 28), (4.8, 28.4), (4.8, 29), (3.4, 29.2), (3.4, 34), (3.9, 34.4), (3.9, 35), (2.6, 35.2), (2.6, 38)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        for i in range(8):
            t = TAU * i / 8
            for r, y0, y1 in ((4.2, 21.6, 27), (3.4, 29.8, 33.6)):
                niches(k, P["pale"], P["dark"], facing(x + math.cos(t) * r * 0.94, z + math.sin(t) * r * 0.94, math.cos(t), math.sin(t)), -r * 0.34, r * 0.34, y0, y1, 1, 0.66, 0.25, 0.03)
        dome(k, m, (x, 38, z), 2.6, 5.0, 1.06, 0.1, 16, P["gold"], 2)
    for x, r in ((0, 5.0), (-48, 4), (48, 4)):
        k.turned(m, [(r, 11.4), (r, 14.4)], 8, (x, 0, 57), turn=TAU / 16, angle=10)
        dome(k, m, (x, 14.4, 57), r * 0.95, r * 1.2, 1.0, 0.1, 20, P["gold"], 2.4)
    return k.node("al-hakim-mosque", 6.0, 0.45, 8)


def zuweila():
    # 1092: the south gate of the old city: two round-faced towers of stone with an arch between, and a tall minaret growing out of each. ( +x the way out. )
    k = Kit()
    P = S()
    m = P["m"]
    solid(k, m, -8, 4, -13, 13, 0, 20, P["pale"])
    F = facing(4.4, 0, 1, 0)
    recess(k, m, None, F, -4.6, 4.6, 0, 20, 0, 2.5, 6.2, 2.7, 12.4)
    k.poly(P["dark"], F(-2.4, 0, -11), F(2.4, 0, -11), F(2.4, 8.4, -11), F(-2.4, 8.4, -11))
    for s in (-1, 1):
        z = s * 8.6
        k.turned(m, [(4.7, 0), (4.6, 20)], 20, (4, 0, z), a0=-math.pi / 2, a1=math.pi / 2, angle=60)
        k.turned(P["red"], [(4.74, 12.4), (4.72, 13.2)], 20, (4, 0, z), a0=-math.pi / 2, a1=math.pi / 2, angle=60)
        k.turned(P["pale"], [(4.9, 19.2), (4.9, 20), (0.1, 20)], 20, (4, 0, z), a0=-math.pi / 2, a1=math.pi / 2)
        for i in range(7):
            t = -math.pi / 2 + math.pi * (i + 0.5) / 7
            battlements(k, m, facing(4 + math.cos(t) * 4.6, z + math.sin(t) * 4.6, math.cos(t), math.sin(t)), -0.95, 0.95, 20, 1.2, 1.6, 0.5)
        k.box(P["dark"], (0.6, 2.2, 0.1), (0, 8, 4.72), facing(4, z, 1, 0))
        mamluk(k, P, (0.6, z), 20, (2.3, 31, 40, 46))
    for az in (-1, 1):
        battlements(k, m, facing(-2, az * 13, 0, az), -6, 6, 20, 1.2, 1.6, 0.5)
    battlements(k, m, F, -4, 4, 20, 1.2, 1.6, 0.5)
    return k.node("bab-zuweila", 4.0, 0.42, 12)


def nasir():
    # 1335: the sultans' mosque in the Citadel: a square court of two-tiered striped arches, a green dome, minarets capped in green and blue tiles like nowhere else here.
    k = Kit()
    P = S()
    m, green = P["m"], mat("nasir_green", 0x3E7F63, 0.4, 0.1)
    courtyard(k, P, (-33, 33, -30, 30), (-18, 18, -16, 14), 12, 12, 7, crest=1.6)
    solid(k, m, -9, 9, 15, 29, 12, 17, P["pale"])
    k.turned(m, [(7.6, 17), (7.6, 21)], 20, (0, 0, 22))
    dome(k, green, (0, 21, 22), 7.4, 9.6, 1.0, 0.08, 28, P["gold"], 3)
    for x, z, h in ((-30, 8, 0), (2, -28, 2)):
        solid(k, m, x - 2.6, x + 2.6, z - 2.6, z + 2.6, 0, 20 + h)
        balcony(k, P["pale"], (x, z), 21 + h, 2.6, 1.0, 1.2, 8, TAU / 16)
        k.turned(m, [(2.1, 20 + h), (2.0, 29 + h)], 16, (x, 0, z))
        balcony(k, P["pale"], (x, z), 29.6 + h, 1.8, 0.8, 1.1, 12)
        k.turned(m, [(1.3, 29 + h), (1.3, 33 + h)], 12, (x, 0, z))
        k.turned(green, [(1.6, 33 + h), (1.9, 34 + h), (1.9, 35 + h), (1.3, 36.4 + h), (0.4, 37.6 + h), (0.05, 38.4 + h)], 14, (x, 0, z), angle=50)
        crescent(k, P["gold"], (x, z), 38.2 + h, 0.6)
    portal(k, P, facing(-33, -4, -1, 0), 0, 7, 12.6, 1.8, 0.8)
    return k.node("mosque-of-al-nasir-muhammad", 5.0, 0.45, 8)


def muayyad():
    # 1421: against the gate itself: striped walls, one of the city's great doors, a carved stone dome. ( +x and +z run to the gate's corner. )
    k = Kit()
    P = S()
    courtyard(k, P, (-37, 37, -42, 42), (-20, 20, -26, 18), 15, 11, 7, crest=1.9)
    m = P["m"]
    x, z = 27, -30
    solid(k, m, x - 8.4, x + 8.4, z - 8.4, z + 8.4, 15, 21, P["pale"])
    k.turned(m, [(7.8, 21), (7.8, 26)], 24, (x, 0, z))
    dome(k, m, (x, 26, z), 7.6, 11, 1.0, 0.1, 28, P["gold"], 3.5)
    for i in range(16):
        t = TAU * i / 16
        k.pipe(P["pale"], [(x + math.cos(t + q * 0.4) * 7.75 * math.cos(q), 27 + 9 * math.sin(q), z + math.sin(t + q * 0.4) * 7.75 * math.cos(q)) for q in (0, 0.35, 0.7, 1.05, 1.3)], 0.17, 4, caps=False)
    portal(k, P, facing(37, 4, 1, 0), 0, 11, 19.5, 3.4, 1.2)
    return k.node("mosque-of-al-muayyad", 5.0, 0.45, 8)


NAMES = {"ramses": "ramses-station", "foreign_ministry": "cairo-foreign-ministry", "baron": "baron-palace", "abdeen": "abdeen-palace", "muhammad_ali": "mosque-of-muhammad-ali", "sultan_hassan": "mosque-of-sultan-hassan", "rifai": "al-rifai-mosque", "azhar": "al-azhar-mosque",
         "hussein": "al-hussein-mosque", "ibn_tulun": "mosque-of-ibn-tulun", "hakim": "al-hakim-mosque", "zuweila": "bab-zuweila", "nasir": "mosque-of-al-nasir-muhammad", "muayyad": "mosque-of-al-muayyad"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (cairo_tower, egyptian_museum, mogamma, abdeen, ramses, maspero, foreign_ministry, baron, muhammad_ali, sultan_hassan, rifai, azhar, hussein, ibn_tulun, hakim, zuweila, nasir, muayyad)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
