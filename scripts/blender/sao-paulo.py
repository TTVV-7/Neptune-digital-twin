"""Sao Paulo's best-known buildings for City Drive, one file each (src/drive-app/city/icon-places.js says
where they stand and which mapped buildings each takes the place of).

    FILE=sao-paulo bl/bin/python scripts/blender/sao-paulo.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked from their outlines on the open map (metres, y up, +x along the heading icon-places.js gives, +z to the
right of that), their known heights, and photographs, looked at and measured.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from americas import TAU, Kit, SIDES, block, cupola, disc, drum, facing, flagpole, front, glass, hipped, ledge, make, mass, mat, mix, oblong, portico, rail, statue, temple_front, tone  # noqa: E402
from paris import pinnacle, rose  # noqa: E402
from towers import banded, ccw, fins, out_of, oval, prism  # noqa: E402


def lancet(k, m, F, s, half, y0, spring, y1, s0, s1, foot, deep=0.5, back=None, hood=(0.2, 0.15), rise=1.5):
    k.arch(m, F, s0, s1, y0, y1, s, half, spring, foot, deep, 8, hood, back, False, None, rise)


def masp():
    # Lina Bo Bardi's museum, 1968: two floors of glass hung clear of the square from two red beams, nothing
    # under them for 70 metres. x toward Avenida Paulista.
    k = Kit()
    red, pane, grey = tone("ms_red", 0xC22A22, 0.55), glass(0x3E4A50), tone("ms_grey", 0x9A958C)
    frame, stone = tone("ms_frame", 0x3A3D3F, 0.5, 0.3), tone("ms_stone", 0x8D8377)
    X, Z, lo, hi = 14.6, 35.0, 8.0, 22.0
    for x in (-8.6, 8.6):
        for z in (-37.0, 37.0):
            k.box(red, (4.0, 24.7, 2.6), (x, 0, z))
        k.box(red, (2.5, 3.5, 76.6), (x, 21.2, 0))
    # The box: concrete edges above and below, the glass set back between its mullions.
    k.box(grey, (2 * X, 1.1, 2 * Z), (0, lo, 0))
    k.box(grey, (2 * X, 0.8, 2 * Z), (0, hi - 0.8, 0))
    k.box(grey, (2 * X - 0.3, 0.6, 2 * Z - 0.3), (0, lo + 6.6, 0))
    k.box(tone("ms_roof", 0xB9B4A9), (2 * X - 3, 0.3, 2 * Z - 3), (0, hi, 0))
    for ax, az in SIDES:
        half = Z if ax else X
        F = facing(ax * (X - 0.35), az * (Z - 0.35), ax, az)
        for a, b in ((lo + 1.1, lo + 6.6), (lo + 7.2, hi - 0.8)):
            k.poly(pane, F(-half + 0.35, a), F(half - 0.35, a), F(half - 0.35, b), F(-half + 0.35, b))
            n = round(2 * half / 1.95)
            for i in range(n + 1):
                k.box(frame, (0.14, b - a, 0.3), (mix(-half + 0.45, half - 0.45, i / n), a, 0.12), F)
            k.box(frame, (2 * half - 0.7, 0.12, 0.2), (0, mix(a, b, 0.72), 0.08), F)
    # The square beneath: stone, the stair and the glass lift.
    k.box(stone, (30, 0.12, 74), (0, 0, 0))
    for i in range(14):
        k.box(grey, (2.4, 0.18, 0.42), (-9.5, 0.3 + i * 0.57, -22 + i * 0.52))
    for e in (-1, 1):
        k.pipe(frame, [(-9.5 + e * 1.2, 1.3, -22), (-9.5 + e * 1.2, 9.0, -15)], 0.06, 4)
    k.box(pane, (2.6, lo, 2.6), (-8.5, 0, 24))
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.box(frame, (0.14, lo, 0.14), (-8.5 + a * 1.3, 0, 24 + b * 1.3))
    return k.node("masp", 7.0, 0.45, 14)


def copan():
    # Niemeyer's wave of flats, 1966: 115 m high, three blades of concrete before every other floor all along its curve.
    k = Kit()
    fin, pane, wall_, dark, blue = tone("cp_fin", 0xC9C3B7), glass(0x4C5A60), tone("cp_wall", 0xBDB6A9), tone("shade", 0x37332F), tone("cp_tile", 0x7E96A6, 0.5)
    A = [(-61, -20), (-46, -26.5), (-32, -31.5), (-24, -32.4), (-15, -31.4), (-7, -27.6), (0, -21.6), (6, -14), (12, -6), (18, 1.6), (25, 7.2), (34, 10), (47, 10.2), (62, 9.2)]
    B = [(-55, -3.5), (-41, -9.5), (-28, -14), (-21, -14.6), (-14.5, -11.6), (-9, -5), (-3, 3.4), (4, 11.8), (12, 19.4), (21, 24.6), (31, 26.8), (46, 27.2), (62.6, 27)]

    def smooth(p, n):
        out = []
        for i in range(n + 1):
            t = i / n * (len(p) - 1)
            j = min(len(p) - 2, int(t))
            q = t - j
            a, b, c, d = p[max(0, j - 1)], p[j], p[j + 1], p[min(len(p) - 1, j + 2)]
            out.append(tuple(0.5 * (2 * b[e] + (c[e] - a[e]) * q + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * q * q + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * q ** 3) for e in (0, 1)))
        return out
    a, b = smooth(A, 40), smooth(B, 36)
    foot, top = 13.0, 113.0
    plan = a + b[::-1]

    def out(p, i, d):
        q, r = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]
        w = math.dist(q, r)
        return (p[i][0] + (r[1] - q[1]) / w * d, p[i][1] - (r[0] - q[0]) / w * d)
    # The curved front: glass, and the blades that run along it.
    k.grid(pane, [[(x, foot, z) for x, z in a], [(x, top, z) for x, z in a]], angle=60)
    n = 34
    h = (top - foot) / n
    edge, back = [out(a, i, 1.5) for i in range(len(a))], [out(a, i, -0.1) for i in range(len(a))]
    for i in range(n + 1):
        y = foot + i * h
        for j, (dy, t) in enumerate(((0, 0.55), (h * 0.36, 0.22), (h * 0.68, 0.22))):
            if i == n and j:
                break
            k.grid(fin, [[(x, y + dy + s, z) for x, z in line] for s, line in ((0, back), (0, edge), (t, edge), (t, back))], angle=20)
    # The back: windows between bands, the two round stairs.
    far = [out(b[::-1], i, 0.25) for i in range(len(b))]
    bb = b[::-1]
    k.grid(blue, [[(x, foot, z) for x, z in bb], [(x, top, z) for x, z in bb]], angle=60)
    for i in range(n):
        y = foot + i * h
        k.grid(pane, [[(x, y + s, z) for x, z in far] for s in (h * 0.42, h * 0.86)], angle=60)
        k.grid(wall_, [[(x, y + s, z) for x, z in [out(bb, q, d) for q in range(len(bb))]] for s, d in ((h * 0.9, 0.25), (h * 0.9, 0.6), (h * 1.3, 0.6), (h * 1.3, 0.25))], angle=20)
    for x, z in ((-22, -9.5), (12, 24)):
        k.turned(wall_, [(3.4, 0), (3.4, top + 3), (0.1, top + 3)], 14, (x, 0, z))
        for i in range(n):
            k.turned(fin, [(3.45, foot + i * h), (3.8, foot + i * h), (3.8, foot + i * h + 0.9), (3.45, foot + i * h + 0.9)], 14, (x, 0, z), angle=20)
    # Both ends, plain; the roof.
    for p, q in ((a[0], b[0]), (b[-1], a[-1])):
        k.poly(wall_, (p[0], foot, p[1]), (q[0], foot, q[1]), (q[0], top + 1.2, q[1]), (p[0], top + 1.2, p[1]))
    k.grid(wall_, [[(x, top + 0.4, z) for x, z in a], [(x, top + 0.4, z) for x, z in smooth(B, 40)]], angle=60)
    for line in (a, b):
        k.grid(fin, [[(x, top, z) for x, z in line], [(x, top + 1.5, z) for x, z in line]], angle=60)
    for t in (7, 22, 34):
        x, z = (a[t][0] + smooth(B, 40)[t][0]) / 2, (a[t][1] + smooth(B, 40)[t][1]) / 2
        k.box(wall_, (9, 4.4, 6), (x, top, z))
    # The foot: a terrace over the shops, set wide of the tower.
    pod = [out(a, i, 5.0) for i in range(len(a))] + [out(bb, i, 4.0) for i in range(len(bb))]
    prism(k, wall_, pod, 8.6, 10.4, fin, 40)
    prism(k, pane, plan, 0, 8.6, False, 60)
    prism(k, dark, plan, 10.4, foot, False, 60)
    for i in range(0, len(a), 2):
        x, z = out(a, i, 3.6)
        k.pipe(wall_, [(x, 0, z), (x, 8.6, z)], 0.55, 8)
    for i in range(1, len(a), 4):
        x, z = out(a, i, 0.6)
        k.pipe(wall_, [(x, 10.4, z), (x, foot, z)], 0.8, 8)
    return k.node("copan", 8.0, 0.45, 10, broad=True)


def catedral_da_se():
    # The Gothic cathedral of 1954: two towers with green spires, a rose between them, and a green dome over the crossing.
    k = Kit()
    stone, trim, lit = tone("se_stone", 0xC4B7A1), tone("se_trim", 0xD6CBB6), glass(0x3B4652)
    green, dark, gran, wood = tone("se_copper", 0x8FC3AB, 0.7, 0.1), tone("shade", 0x3E3630), tone("se_steps", 0xA79C8C), tone("se_wood", 0x5C3B26)
    # Nave and aisles.
    for e in (-1, 1):
        F = facing(0, e * 22.5, 0, e)
        G = facing(0, e * 13, 0, e)
        for i in range(8):
            s0, s1 = mix(-34, 42, i / 8), mix(-34, 42, (i + 1) / 8)
            s0, s1 = (s0, s1) if e < 0 else (-s1, -s0)
            m = (s0 + s1) / 2
            lancet(k, stone, F, m, 1.7, 0, 9.5, 19, s0, s1, 3.5, 0.7, lit)
            lancet(k, stone, G, m, 1.6, 19, 29.5, 35, s0, s1, 23, 0.6, lit)
            k.box(trim, (1.5, 21, 2.0), (s0, 0, 0.8), F, 0.75)
            pinnacle(k, trim, F, s0, 20.4, 0.8, 1.5, 7)
            k.add(stone, [F(s0 - 0.45, 21, 0.6), F(s0 + 0.45, 21, 0.6), G(s0 + 0.45, 30, 0), G(s0 - 0.45, 30, 0), F(s0 - 0.45, 18.6, 0.2), F(s0 + 0.45, 18.6, 0.2), G(s0 + 0.45, 25.6, 0), G(s0 - 0.45, 25.6, 0)], [(0, 1, 2, 3), (0, 3, 7, 4), (1, 5, 6, 2), (4, 7, 6, 5)], 20)
        k.poly(green, (-34, 19, e * 22.5), (42, 19, e * 22.5), (42, 23, e * 13), (-34, 23, e * 13))
        rail(k, trim, F, -42, 34, 19, 1.4, 0.2, 1.1) if e > 0 else rail(k, trim, F, -34, 42, 19, 1.4, 0.2, 1.1)
        k.poly(green, (-34, 35, e * 13.6), (44, 35, e * 13.6), (44, 43.5, 0), (-34, 43.5, 0))
        rail(k, trim, G, -42, 34, 34.9, 1.2, 0.3, 1.2) if e > 0 else rail(k, trim, G, -34, 42, 34.9, 1.2, 0.3, 1.2)
    # The round end.
    for r, y0, y1, w in ((21, 0, 17, 1.4), (13, 17, 34, 1.4)):
        for i in range(7):
            t = math.pi / 2 + math.pi * (i + 0.5) / 7
            half = r * math.tan(math.pi / 14)
            F = facing(-34 + math.cos(t) * r, math.sin(t) * r, math.cos(t), math.sin(t))
            lancet(k, stone, F, 0, w, y0, mix(y0, y1, 0.58), y1, -half, half, y0 + 3.4, 0.6, lit)
            k.box(trim, (1.2, y1 - y0 + 1, 1.6), (half, y0, 0.5), F, 0.8)
            pinnacle(k, trim, F, half, y1 + 0.8, 0.5, 1.2, 5)
        k.turned(green, [(r + 0.8, y1), (0.2 if r < 20 else 13, y1 + (8 if r < 20 else 3))], 14, (-34, 0, 0), a0=math.pi / 2, a1=math.pi * 1.5, angle=20)
    # The transepts.
    for e in (-1, 1):
        F = facing(2, e * 25, 0, e)
        lancet(k, stone, F, 0, 3.6, 0, 22, 34, -9, 9, 9, 0.9, lit)
        k.poly(stone, F(-9, 34), F(9, 34), F(0, 43))
        for s in (-1, 1):
            H = facing(2 + s * 9, e * 18, s, 0)
            k.poly(stone, H(-7, 0), H(7, 0), H(7, 34), H(-7, 34))
            k.box(trim, (2.6, 36, 2.6), (s * 9, 0, -0.6), F)
            pinnacle(k, trim, F, s * 9, 36, -0.6, 2.4, 10)
            k.poly(green, (2 + s * 9.4, 34, e * 25), (2, 43, e * 25), (2, 43, 0), (2 + s * 9.4, 34, 0))
    # The dome.
    k.turned(stone, [(14, 36), (14, 50)], 16, (2, 0, 0), angle=10)
    for i in range(16):
        t = TAU * (i + 0.5) / 16
        F = facing(2 + math.cos(t) * 13.9, math.sin(t) * 13.9, math.cos(t), math.sin(t))
        k.poly(lit, *[F(s, y, 0.12) for s, y in ((-1.3, 40), (1.3, 40), (1.3, 45.4), (0.8, 47), (0, 48), (-0.8, 47), (-1.3, 45.4))])
        k.box(trim, (0.9, 15, 1.3), (2.75, 36, 0.1), F)
        pinnacle(k, trim, F, 2.75, 50.6, 0.1, 1.0, 4)
    k.turned(trim, [(14, 49.4), (15, 50), (15, 51), (13.6, 51.2)], 16, (2, 0, 0), angle=20)
    cupola(k, green, (2, 0), 13.7, 51, 13.5, 16, green, 6.0, green, 32)
    # The front: portal and rose, gable, the towers.
    F = facing(50.5, 0, 1, 0)
    k.arch(stone, F, -9.6, 9.6, 0, 19.5, 0, 5.2, 7.6, 0, 3.4, 12, (0.7, 0.35), None, False, None, 1.5)
    for j in range(4):
        q = 5.2 - j * 0.75
        k.grid(trim, [[F(-q, 0, -0.5 - j * 0.8)] + [F(-q * math.cos(math.pi * i / 12), 7.6 + q * 1.5 * math.sin(math.pi * i / 12), -0.5 - j * 0.8) for i in range(13)] + [F(q, 0, -0.5 - j * 0.8)], [F(-q + 0.35, 0, -0.5 - j * 0.8)] + [F(-(q - 0.35) * math.cos(math.pi * i / 12), 7.6 + (q - 0.35) * 1.5 * math.sin(math.pi * i / 12), -0.5 - j * 0.8) for i in range(13)] + [F(q - 0.35, 0, -0.5 - j * 0.8)]], angle=50)
        for e in (-1, 1):
            statue(k, trim, (50.5 - 0.9 - j * 0.8, 3.0, e * (q + 0.05)), 3.2, 0)
    k.poly(dark, *[F(s, y, -3.3) for s, y in [(-5.2, 0), (5.2, 0)] + [(5.2 * math.cos(math.pi * i / 12), 7.6 + 7.8 * math.sin(math.pi * i / 12)) for i in range(13)]])
    for e in (-1, 1):
        k.box(wood, (1.9, 6.4, 0.2), (e * 1.15, 0, -3.1), F)
    ledge(k, trim, F, -9.6, 9.6, 19.3, 0.7, 0.8)
    k.poly(stone, F(-9.6, 19.5), F(9.6, 19.5), F(9.6, 34), F(0, 45.5), F(-9.6, 34))
    rose(k, F, trim, lit, 4.3, 28.2, 0.1, 12, 28)
    for e in (-1, 1):
        k.add(trim, [F(e * 9.6, 34, 0.5), F(e * 9.6, 35, 0.5), F(0, 46.5, 0.5), F(0, 45.5, 0.5), F(e * 9.6, 35, -1), F(0, 46.5, -1)], [(0, 1, 2, 3), (1, 4, 5, 2)], 20)
    for i in range(7):
        k.box(gran, (0.45, 0.17 * (7 - i), 46 + i * 0.9), (57.6 + i * 0.45, 0, 0))
    for e in (-1, 1):
        x, z, w = 50.0, e * 15.2, 5.6
        for a, (ax, az) in enumerate(SIDES):
            T = facing(x + ax * w, z + az * w, ax, az)
            lancet(k, stone, T, 0, 1.25, 0, 12, 20, -w, w, 6, 0.7, lit)
            lancet(k, stone, T, 0, 1.5, 20, 31, 40, -w, w, 24, 0.7, lit)
            for y in (19.6, 39.6):
                ledge(k, trim, T, -w - 0.7, w + 0.7, y, 0.7, 0.8)
            for s in (-1, 1):
                k.box(trim, (1.6, 41, 0.9), (s * (w - 0.7), 0, 0.4), T, 0.85)
            pinnacle(k, trim, T, w - 0.4, 40.4, -0.4, 1.8, 11)
            k.poly(trim, T(-2.6, 40.3, 0.3), T(2.6, 40.3, 0.3), T(0, 45.5, 0.3))
        k.poly(stone, *[(x + a * w, 40.2, z + b * w) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        # The open eight-sided belfry and its spire.
        r = 4.3
        for i in range(8):
            t = TAU * (i + 0.5) / 8
            T = facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t))
            half = r * math.tan(math.pi / 8)
            k.arch(stone, T, -half, half, 40.2, 63, 0, 0.95, 55.5, 44, 0.8, 8, (0.16, 0.2), dark, False, None, 1.7)
            k.box(trim, (0.75, 23.4, 0.9), (half, 40.2, 0.15), T)
            pinnacle(k, trim, T, half, 63, 0.1, 0.9, 5.2)
            k.poly(trim, T(-half, 63, 0.25), T(half, 63, 0.25), T(0, 67.4, 0.25))
        k.turned(green, [(r + 0.3, 63), (r * 0.62, 72), (0.16, 90)], 8, (x, 0, z), turn=TAU / 16, angle=10)
        for i in range(8):
            t = TAU * i / 8 + TAU / 16
            k.pipe(green, [(x + math.cos(t) * q, y, z + math.sin(t) * q) for q, y in ((r + 0.4, 63), (r * 0.66, 72), (0.2, 90))], 0.16, 4)
        k.ball(green, 0.55, (x, 90.2, z), (1, 1, 1), 8, 6)
        k.pipe(green, [(x, 90, z), (x, 92.4, z)], 0.1, 4)
    return k.node("catedral-da-se", 7.0, 0.42, 12)


def estacao_da_luz():
    # The station of 1901, shipped from Britain piece by piece: a long front of brick and cream stucco to the park,
    # slate roofs at its corners, the clock tower, and the iron and glass shed over the tracks behind. x toward the park.
    k = Kit()
    brick, cream, pane = tone("lz_brick", 0xB4694A), tone("lz_cream", 0xE8D7AF), glass(0x55676C)
    slate, iron, glazed, dark, face = tone("lz_slate", 0x5B6266), tone("lz_iron", 0x5E3A32, 0.6, 0.2), glass(0x8FA2A4), tone("shade", 0x3D332C), tone("lz_clock", 0xF4EFE0, 0.6)
    x0, x1, H = 12.5, 29.5, 15.0
    F = facing(x1, 0, 1, 0)

    def bays(F, a, b, top=H, step=4.2, m=brick):
        n = max(1, round((b - a) / step))
        w = (b - a) / n
        for i in range(n):
            s0, s1 = a + i * w, a + (i + 1) * w
            m_ = (s0 + s1) / 2
            k.arch(cream, F, s0, s1, 0, 6.6, m_, w * 0.32, 3.6, 0.02, 0.7, 8, (0.2, 0.14), dark if i % 2 else pane)
            k.panels(m, lambda u, v, d, s0=s0, s1=s1: F(mix(s0, s1, u), mix(7.2, 11.4, v), d), 1, 1, (0.29, 0.12), 0.35, pane)
            k.box(cream, (w * 0.5, 0.25, 0.4), (m_, 11.0, 0.1), F)
            for e in (-1, 1):
                k.box(cream, (0.22, 3.4, 0.22), (m_ + e * w * 0.25, 7.6, 0.08), F)
            if top > 13:
                k.panels(cream, lambda u, v, d, s0=s0, s1=s1: F(mix(s0, s1, u), mix(12.0, top, v), d), 2, 1, (0.24, 0.22), 0.3, pane)
            k.box(cream, (0.7, top - 6.6, 0.4), (s0, 6.6, 0.12), F)
        k.box(cream, (0.7, top - 6.6, 0.4), (b, 6.6, 0.12), F)
        ledge(k, cream, F, a, b, 6.6, 0.6, 0.55)
        ledge(k, cream, F, a, b, 11.4, 0.6, 0.35)
        ledge(k, cream, F, a - 0.3, b + 0.3, top, 0.7, 0.9)
    bays(F, -66, 66)
    B = facing(x0, 0, -1, 0)
    bays(B, -66, 66)
    for e in (-1, 1):
        bays(facing((x0 + x1) / 2, e * 66, 0, e), -8.5, 8.5)
    rail(k, cream, F, -66, 66, H + 0.7, 1.1, 0.3, 1.4)
    k.poly(slate, *[(x, H + 0.4, z) for x, z in ((x0, -66), (x1, -66), (x1, 66), (x0, 66))])
    hipped(k, slate, (x0 + 2, x1 - 2, -48, 48), H + 0.4, H + 4.6, 5)
    # The iron canopy along the pavement.
    k.poly(iron, F(-60, 6.0, 0), F(60, 6.0, 0), F(60, 5.3, 4.2), F(-60, 5.3, 4.2))
    k.box(iron, (120, 0.6, 0.12), (0, 4.8, 4.2), F)
    for i in range(25):
        s = mix(-59, 59, i / 24)
        k.pipe(iron, [F(s, 0, 4), F(s, 5.2, 4)], 0.1, 5)
    # The middle and the ends stand forward, taller, under steep slate roofs with iron crests.
    for z, w, hi in ((-58, 8, 18.6), (0, 11, 18.8), (58, 8, 18.6)):
        G = facing(x1 + 1.1, z, 1, 0)
        bays(G, -w, w, hi)
        for s in (-1, 1):
            S = facing(x1 - 4, z + s * w, 0, s)
            k.poly(brick, S(-5.1, 0), S(5.1, 0), S(5.1, hi), S(-5.1, hi))
            hipped(k, slate, (x1 - 9.5, x1 + 0.9, z + s * (w - 3) - 3, z + s * (w - 3) + 3), hi + 0.6, hi + 6.6, 2.1)
            k.pipe(iron, [(x1 - 4.3, hi + 6.4, z + s * (w - 3)), (x1 - 4.3, hi + 9, z + s * (w - 3))], 0.1, 4)
        k.poly(brick, (x1 - 9, 0, z - w), (x1 - 9, 0, z + w), (x1 - 9, hi, z + w), (x1 - 9, hi, z - w))
        k.poly(slate, *[(x, hi + 0.5, z + q) for x, q in ((x1 - 9, -w), (x1 + 1.1, -w), (x1 + 1.1, w), (x1 - 9, w))])
        k.poly(cream, *[G(s, hi + 0.7 + y, 0.1) for s, y in ((-3.4, 0), (3.4, 0), (3.4, 2.2), (2.0, 3.0), (1.6, 4.2), (0, 4.9), (-1.6, 4.2), (-2.0, 3.0), (-3.4, 2.2))])
        k.poly(pane, *disc(G, 0.9, 0.2, 0, hi + 2.9, 14))
    # The clock tower: panelled brick, a face each way, a square lantern with four turrets.
    x, z, w = 25.6, -21.5, 3.7
    for ax, az in SIDES:
        T = facing(x + ax * w, z + az * w, ax, az)
        k.poly(cream, T(-w, 0), T(w, 0), T(w, 16), T(-w, 16))
        k.poly(brick, T(-w, 16), T(w, 16), T(w, 38), T(-w, 38))
        for s in (-1, 1):
            k.box(cream, (1.3, 24, 0.35), (s * (w - 0.6), 14, 0.1), T)
        for y0, y1 in ((17.5, 24), (26, 34)):
            for s in (-1, 1):
                k.poly(pane, *[T(s * 0.95 + a, b, 0.08) for a, b in ((-0.42, y0), (0.42, y0), (0.42, y1 - 0.6), (0, y1), (-0.42, y1 - 0.6))])
            k.box(cream, (4.6, 0.4, 0.4), (0, y1 + 0.4, 0.1), T)
        ledge(k, cream, T, -w - 0.5, w + 0.5, 38, 0.8, 0.9)
        # (The clock's storey.)
        k.poly(cream, T(-w, 38.8), T(w, 38.8), T(w, 47), T(-w, 47))
        k.grid(brick, [disc(T, 2.5, 0.05, 0, 42.8, 24), disc(T, 2.5, 0.4, 0, 42.8, 24), disc(T, 2.1, 0.4, 0, 42.8, 24)], True, 25)
        k.poly(face, *disc(T, 2.12, 0.2, 0, 42.8, 24))
        for i in range(12):
            a = TAU * i / 12
            k.pipe(dark, [T(math.cos(a) * q, 42.8 + math.sin(a) * q, 0.26) for q in (1.65, 1.95)], 0.07, 4)
        for a, q in ((1.15, 1.2), (2.7, 1.7)):
            k.pipe(dark, [T(0, 42.8, 0.3), T(math.cos(a) * q, 42.8 + math.sin(a) * q, 0.3)], 0.08, 4)
        ledge(k, cream, T, -w - 0.7, w + 0.7, 47, 0.8, 1.1)
        rail(k, cream, T, -w, w, 47.8, 1.1, 0.4, 0.8)
        # (The belfry over it.)
        V = facing(x + ax * 2.5, z + az * 2.5, ax, az)
        k.arch(cream, V, -2.5, 2.5, 47.8, 54.4, 0, 1.15, 51.4, 48.6, 0.6, 8, (0.25, 0.2), dark)
        ledge(k, cream, V, -2.9, 2.9, 54.4, 0.6, 0.6)
        k.turned(cream, [(0.75, 47.8), (0.75, 51.2), (0.95, 51.4), (0.7, 52.2), (0.05, 54)], 8, (x + (ax - az) * 3.2, 0, z + (az + ax) * 3.2), angle=40)
    k.turned(cream, [(2.7, 55), (2.6, 56.4), (2.0, 58.2), (1.0, 59.4), (0.7, 59.6), (0.7, 61), (0.9, 61.1), (0.1, 63)], 12, (x, 0, z), angle=40)
    k.pipe(iron, [(x, 62.6, z), (x, 66, z)], 0.08, 4)
    # The shed: a hoop of iron every bay, glass along its crown, dark sheet lower down.
    c, r, spring, rise = -9.5, 20.5, 6.2, 15.4
    ring = [(c + r * math.cos(math.pi * i / 16), spring + rise * math.sin(math.pi * i / 16)) for i in range(17)]
    for a, b, m in ((0, 5, slate), (5, 11, glazed), (11, 16, slate)):
        k.grid(m, [[(x, y, q) for x, y in ring[a:b + 1]] for q in (-72, 72)], angle=50)
    for i in range(19):
        q = mix(-72, 72, i / 18)
        k.pipe(iron, [(x, y + 0.12, q) for x, y in ring[::2]], 0.2, 4)
    for e in (-1, 1):
        k.poly(glazed, *[(x, y, e * 71.6) for x, y in ring[2:15]], (ring[14][0], 9.6, e * 71.6), (ring[2][0], 9.6, e * 71.6))
        for i in range(3, 14):
            k.pipe(iron, [(ring[i][0], 9.6, e * 71.8), (ring[i][0], ring[i][1], e * 71.8)], 0.12, 4)
        k.box(iron, (39, 0.7, 0.5), (c, 9.4, e * 71.8))
        # The towers at the tracks' ends.
        for q in (-30.5, 9.0):
            t = e * 76
            for ax, az in SIDES:
                T = facing(q + ax * 3.8, t + az * 3.8, ax, az)
                k.arch(cream, T, -3.8, 3.8, 0, 8, 0, 1.6, 4.6, 0.02, 0.6, 8, (0.3, 0.2), dark)
                k.panels(brick, lambda u, v, d: T(mix(-3.8, 3.8, u), mix(8, 16, v), d), 2, 1, (0.28, 0.2), 0.4, pane)
                for y in (8, 16):
                    ledge(k, cream, T, -4.2, 4.2, y, 0.6, 0.6)
                for s in (-1, 1):
                    k.box(cream, (0.9, 16, 0.3), (s * 3.4, 0, 0.1), T)
            hipped(k, slate, (q - 4, q + 4, t - 4, t + 4), 16.6, 23, 2.8)
    W = facing(-30, 0, -1, 0)
    bays(W, -68, 68, 12.2)
    k.poly(brick, (-30, 0, -68), (-30, 0, 68), (-29.6, 11, 68), (-29.6, 11, -68))
    return k.node("estacao-da-luz", 7.0, 0.45, 10, broad=True)


def theatro_municipal_sp():
    # 1911, after the Paris Opera: brown sandstone, a loggia of five great arched windows over the doors, bronzes on its corners. x toward the square's steps.
    k = Kit()
    stone, trim, pane = tone("ts_stone", 0xB98F5E), tone("ts_trim", 0xCDA878), glass(0x3C444A)
    bronze, roof, dark, gran = tone("ts_bronze", 0x3F3A34, 0.5, 0.4), tone("ts_roof", 0x8C8478), tone("shade", 0x3A2E24), tone("ts_gran", 0x9A8A78)
    top = 20.5
    rows = [(0, 7.4, "arch"), (7.4, 15.2, "sq"), (15.2, top, "sq")]
    mass(k, stone, trim, pane, (-43, 31, -21, 21), rows, 5.2, 0.4, 0.6, roof, 1.4, (7.4, 19.8, 0.45))
    # The front, forward of the house: rusticated doors, columns in pairs between the windows above, the attic with its name.
    X, H = 36.5, 23.0
    F = facing(X, 0, 1, 0)
    n, w = 5, 6.0
    for i in range(n):
        s = (i - 2) * w
        k.arch(stone, F, s - w / 2, s + w / 2, 1.2, 8.0, s, 1.55, 5.0, 1.2, 1.4, 8, (0.4, 0.2), dark)
        k.arch(stone, F, s - w / 2, s + w / 2, 8.0, 18.2, s, 1.95, 14.0, 9.0, 1.1, 10, (0.45, 0.25), pane)
        for e in (-1, 0, 1):
            k.pipe(bronze, [F(s + e * 0.8, 9.0, -1.0), F(s + e * 0.8, 15.6 if not e else 15.2, -1.0)], 0.08, 4)
        k.pipe(bronze, [F(s - 1.9, 14, -1.0), F(s + 1.9, 14, -1.0)], 0.1, 4)
        rail(k, trim, F, s - 1.9, s + 1.9, 9.0, 1.0, 0.25, 0.5)
        k.ball(trim, 0.6, F(s, 16.6, 0.2), (0.6, 1.3, 1), 8, 6)
    for i in range(6):
        s = (i - 2.5) * w
        for e in (-0.52, 0.52):
            k.column(trim, F, s + e, 1.0, 9.2, 17.6, 0.42, 10)
        k.box(stone, (2.4, 8.0, 1.6), (s, 1.2, 0.8), F)
        k.box(trim, (2.5, 0.5, 1.9), (s, 8.9, 0.9), F)
        k.box(trim, (2.4, 1.5, 1.7), (s, 17.6, 0.8), F)
    ledge(k, trim, F, -16.6, 16.6, 8.2, 0.7, 1.7)
    ledge(k, trim, F, -16.6, 16.6, 19.0, 0.7, 2.0)
    k.box(stone, (31, 3.0, 6), (0, 19.6, -3), F)
    k.box(stone, (31, 2.0, 1.2), (0, 17.7, -0.75), F)
    k.box(trim, (15, 1.2, 0.12), (0, 20.6, 0.05), F)
    for i in range(16):
        k.box(bronze, (0.5, 0.62, 0.1), (mix(-6.2, 6.2, i / 15), 20.9, 0.16), F)
    ledge(k, trim, F, -15.8, 15.8, 22.6, 0.5, 0.6)
    rail(k, trim, F, -9, 9, 23.1, 1.1, 0.1, 0.8)
    for e in (-1, 1):
        # The corner pavilions, each with a curved pediment and its bronzes.
        k.box(stone, (8.4, 20.5, 8), (e * 19.6, 0, -4.0), F)
        G = facing(X + 0.6, e * 19.6, 1, 0)
        S = facing(X - 4, e * 23.8, 0, e)
        for T, q in ((G, 4.2), (S, 4.2)):
            k.arch(stone, T, -q, q, 0, 8, 0, 1.5, 5, 1.0, 0.6, 8, (0.35, 0.2), dark)
            k.arch(stone, T, -q, q, 8, 18.4, 0, 1.6, 14.0, 9.4, 0.6, 10, (0.45, 0.3), pane)
            for s in (-3.3, 3.3):
                k.column(trim, T, s, 0.5, 8.8, 17.6, 0.5, 10)
            for y in (8, 18.4):
                ledge(k, trim, T, -q - 0.5, q + 0.5, y, 0.8, 1.2)
            k.box(stone, (8.4, 3.4, 0.7), (0, 19.2, -0.3), T)
            k.poly(trim, *[T(4.4 * math.cos(math.pi * i / 12), 22.4 + 2.6 * math.sin(math.pi * i / 12), 0.35) for i in range(13)])
            k.poly(pane, *disc(T, 0.9, 0.45, 0, 23.4, 14))
        y = 25.0
        statue(k, bronze, (X - 2.4, y, e * 19.6), 4.2, 0, True)
        for s in (-2.0, 2.0):
            statue(k, bronze, (X - 2.2, y - 1.4, e * 19.6 + s), 2.6, s)
        k.ball(bronze, 1.0, (X - 2.4, y - 0.3, e * 19.6), (1.4, 0.8, 1.8), 8, 6)
    for z in (-4.5, 4.5):
        statue(k, bronze, (X, 24.2, z), 2.8, 0)
    # The steps down to the street, and the terrace's lamps.
    for i in range(7):
        k.box(gran, (30 + i * 0.6, 1.2 - i * 0.17, 0.45), (0, 0, 2.0 + i * 0.45), F)
    k.box(gran, (31, 1.2, 2.2), (0, 0, 0.9), F)
    for z in (-15.5, 15.5):
        k.pipe(bronze, [(X + 5.6, 0, z), (X + 5.6, 4.4, z)], 0.14, 6)
        k.ball(tone("lamp", 0xF6EBCB, 0.4), 0.42, (X + 5.6, 4.7, z), segs=8, rings=6)
    # The great hall's roof and the stage's, over the rest.
    mass(k, stone, trim, pane, (-36, -10, -15.5, 15.5), [(top, 28.4, "sq")], 6, 0.3, 0.4, roof, 1.0)
    hipped(k, roof, (-36, -10, -15.5, 15.5), 29.2, 32.4, 7)
    drum(k, stone, trim, pane, (6, 0), 13.2, top, 25.5, 18)
    cupola(k, roof, (6, 0), 13.4, 26, 4.8, 18, trim, 2.4, bronze, 32)
    return k.node("theatro-municipal-sp", 7.0, 0.45, 12)


def altino_arantes():
    # The white tower of 1947, after the Empire State: 161 m, stepping in to a lantern and the state's flag.
    k = Kit()
    white, pane, shade = tone("aa_white", 0xF1EEE6), glass(0x4E5A60), tone("aa_shade", 0xDAD5CA)

    def tier(x0, x1, z0, z1, y0, y1, bay=2.5, fl=3.5):
        for i, (ax, az) in enumerate(SIDES):
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            k.facade(white, pane, F, -h, h, y0, y1 - 1.2, max(1, round(2 * h / bay)), max(1, round((y1 - y0 - 1.2) / fl)), (0.27, 0.27), 0.35)
            k.poly(white, F(-h, y1 - 1.2), F(h, y1 - 1.2), F(h, y1), F(-h, y1))
            n = max(1, round(2 * h / bay))
            for j in range(n + 1):
                k.box(white, (0.55, y1 - y0 + 0.6, 0.3), (mix(-h, h, j / n), y0, 0.1), F)
            ledge(k, shade, F, -h, h, y1 - 1.1, 0.4, 0.3)
        k.poly(shade, (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))
    tier(-19, 21, -8.4, 8.4, 0, 47.5)
    tier(-15.5, 19.5, -7.6, 7.6, 47.5, 92)
    tier(-11.5, 16, -7, 7, 92, 111.5)
    tier(-8.5, 13, -6, 6, 111.5, 124)
    # (The loggia of long piers round the shoulders.)
    for ax, az in SIDES:
        F = facing(2.2 + ax * 9.4, az * 5.4, ax, az)
        h = 5.4 if ax else 9.4
        n = 4 if ax else 8
        k.poly(pane, F(-h, 124), F(h, 124), F(h, 133), F(-h, 133))
        for i in range(n + 1):
            k.box(white, (0.9, 9, 0.8), (mix(-h, h, i / n), 124, 0), F)
        k.box(white, (2 * h + 1, 1.5, 1.0), (0, 132.4, 0), F)
    k.box(white, (17, 4, 9.4), (2.2, 133.5, 0))
    k.box(white, (12.5, 4, 7.6), (2.2, 137.5, 0))
    k.box(white, (8.6, 3, 6.2), (2.2, 141.5, 0))
    k.turned(white, [(3.0, 144.5), (3.0, 145.6), (2.5, 145.7), (2.5, 152.0), (3.0, 152.2), (3.0, 153), (2.0, 153.4), (1.6, 155.4), (0.5, 157), (0.15, 157.4)], 12, (2.2, 0, 0), angle=30)
    for i in range(8):
        t = TAU * i / 8
        F = facing(2.2 + math.cos(t) * 2.5, math.sin(t) * 2.5, math.cos(t), math.sin(t))
        k.poly(pane, F(-0.55, 146.4, 0.1), F(0.55, 146.4, 0.1), F(0.55, 151.2, 0.1), F(-0.55, 151.2, 0.1))
    k.pipe(tone("pole", 0xD5D5D0, 0.4), [(2.2, 157, 0), (2.2, 171, 0)], 0.16, 6)
    # The flag of Sao Paulo: thirteen stripes, black and white, and a red corner.
    for i in range(13):
        k.box(tone("fl_black", 0x1E1E20) if i % 2 == 0 else white, (6.4, 0.33, 0.06), (5.6, 166 + i * 0.33, 0))
    k.box(tone("fl_red", 0xC22A22), (2.4, 1.7, 0.09), (3.6, 168.6, 0))
    # The street: black granite and bronze doors.
    F = facing(0, -8.4, 0, -1)
    k.box(tone("aa_gran", 0x4A4846, 0.4), (30, 5.6, 0.7), (0, 0, 0.3), F)
    for s in (-6, 0, 6):
        k.box(tone("aa_door", 0x8A6A3A, 0.4, 0.5), (3.2, 4.6, 0.2), (s, 0, 0.7), F)
    return k.node("altino-arantes", 7.0, 0.45, 12)


def martinelli():
    # Sao Paulo's first skyscraper, 1929: pink, thirty floors, light wells cut into its sides, mansards on its shoulders and a villa on its roof.
    k = Kit()
    pink, trim, pane, slate, base = tone("mt_pink", 0xC98A74), tone("mt_trim", 0xE0B8A2), glass(0x4A4F52), tone("mt_slate", 0x5E5A5A), tone("mt_base", 0xA7705C)
    blocks = ((-15.5, 16, -36, -23.4), (-15.5, 16, -14.6, -4.6), (-15.5, 16, 4.6, 13.6), (-15.5, 16, 22.4, 36))
    for x0, x1, z0, z1 in blocks:
        for i, (ax, az) in enumerate(SIDES):
            F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
            h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
            n = max(1, round(2 * h / 3.7))
            k.facade(base, pane, F, -h, h, 0, 13, n, 3, (0.24, 0.2), 0.35)
            k.facade(pink, pane, F, -h, h, 13, 72, n, 15, (0.31, 0.24), 0.3)
            for y in (13, 34, 58, 72):
                ledge(k, trim, F, -h - 0.2, h + 0.2, y, 0.6, 1.1 if y in (72, 58) else 0.5)
            if ax:
                for s in (-h * 0.36, h * 0.36):
                    k.box(pink, (2.0, 40, 0.8), (s, 15, 0.35), F)
                    k.box(trim, (2.6, 0.7, 1.2), (s, 55, 0.4), F)
            k.poly(slate, F(-h, 72.6), F(h, 72.6), F(h - 1.6, 80, -1.8), F(-h + 1.6, 80, -1.8))
            for j in range(n):
                s = mix(-h + 1.4, h - 1.4, (j + 0.5) / n)
                k.box(trim, (1.3, 2.6, 1.6), (s, 73.4, -0.5), F)
                k.box(pane, (0.8, 1.8, 0.1), (s, 73.8, 0.34), F)
        k.poly(slate, (x0 + 1.8, 80, z0 + 1.6), (x1 - 1.8, 80, z0 + 1.6), (x1 - 1.8, 80, z1 - 1.6), (x0 + 1.8, 80, z1 - 1.6))
    core = (-6, 9.6, -33, 33)
    for e, ax in ((core[0], -1), (core[1], 1)):
        F = facing(e, 0, ax, 0)
        k.facade(pink, pane, F, -33, 33, 0, 80, 14, 20, (0.31, 0.24), 0.3)
    k.poly(slate, (core[0], 80, -33), (core[1], 80, -33), (core[1], 80, 33), (core[0], 80, 33))
    mass(k, pink, trim, pane, (-8, 11, -14, 14), [(80, 84, "sq"), (84, 88, "sq")], 3.4, 0.4, 0.3, slate, 1.2)
    mass(k, trim, trim, pane, (-3, 7, -5, 5), [(89, 93, "arch")], 3.3, 0.5, 0.3, slate, 0.8)
    hipped(k, slate, (-3, 7, -5, 5), 93.4, 96.4)
    return k.node("martinelli", 7.0, 0.45, 9, broad=True)


def mercado_municipal():
    # The Mercadao of 1933: a block of sand-coloured halls, great round-headed windows down each side, domed corners and skylights along its roofs.
    k = Kit()
    sand, trim, pane = tone("me_sand", 0xD2AE77), tone("me_trim", 0xE0C391), glass(0x56605F)
    roof, sky, dark, iron, metal = tone("me_roof", 0x9C8F7C), glass(0x92A4A6), tone("shade", 0x3E342A), tone("me_iron", 0x3A3A36), tone("me_dome", 0xA79A82, 0.6, 0.2)
    X, Z, top = 50.5, 75.0, 15.5

    def bay(F, s0, s1, y1, half, door):
        m = (s0 + s1) / 2
        k.arch(sand, F, s0, s1, 0, y1, m, half, 5.4, 1.4 if not door else 0.02, 1.0, 14, (0.9, 0.2), pane)
        for i in range(1, 6):
            q = -half + 2 * half * i / 6
            k.pipe(iron, [F(m + q, 1.4, -0.9), F(m + q, 5.4 + math.sqrt(max(0, half * half - q * q)), -0.9)], 0.07, 4)
        for y in (3.4, 5.4, 7.6):
            r = half if y <= 5.4 else math.sqrt(half * half - (y - 5.4) ** 2)
            k.pipe(iron, [F(m - r, y, -0.9), F(m + r, y, -0.9)], 0.07, 4)
        if door:
            k.box(dark, (half * 1.5, 3.8, 0.3), (m, 0, -0.75), F)
        k.box(trim, (0.9, 1.5, 0.7), (m, 5.4 + half - 0.2, 0.2), F)
        for e in (s0, s1):
            k.box(trim, (1.5, y1 - 0.6, 0.6), (e, 0, 0.1), F)
            k.box(trim, (1.9, 0.6, 0.9), (e, y1 - 2.4, 0.2), F)
    for ax, az in SIDES:
        F = facing(ax * X, az * Z, ax, az)
        h = (Z if ax else X) - 11
        n = 8 if ax else 5
        for i in range(n):
            s0, s1 = mix(-h, h, i / n), mix(-h, h, (i + 1) / n)
            bay(F, s0, s1, top, (s1 - s0) * 0.36, i in ((n - 1) // 2, n // 2))
        k.cornice(trim, F, -h, h, [(0, top - 1), (0.5, top - 0.8), (1.2, top), (1.2, top + 0.5), (0.2, top + 0.6), (0.2, top + 2.0), (-0.4, top + 2.0), (-0.4, top)], False)
        # The middle's tall gable, with the city's arms.
        w = 9.6
        G = lambda s, y, d=0.0, F=F: F(s, y, d + 1.0)  # noqa: E731
        k.box(sand, (2 * w, 4.4, 1.6), (0, top, 0.2), F)
        k.box(trim, (2 * w + 1.2, 0.7, 2.4), (0, top + 4.4, 0.2), F)
        k.relief(trim, G, -4.2, 4.2, top + 1.0, top + 4.2, 22, 9, lambda s, y: 0.05 + 0.6 * max(0, 1 - (s / 3.6) ** 2 - ((y - top - 2.5) / 1.6) ** 2) + 0.16 * abs(math.sin(s * 2.2)) * (abs(s) < 4))
    for a in (-1, 1):
        for b in (-1, 1):
            cx, cz, w = a * (X - 5), b * (Z - 5), 6.6
            for i, (ax, az) in enumerate(SIDES):
                T = facing(cx + ax * w, cz + az * w, ax, az)
                k.arch(sand, T, -w, w, 0, 13, 0, 1.9, 7, 1.2, 0.7, 10, (0.5, 0.25), pane)
                k.panels(sand, lambda u, v, d, T=T: T(mix(-w, w, u), mix(13, 18, v), d), 5, 1, (0.24, 0.18), 0.4, pane)
                for s in (-1, 1):
                    k.box(trim, (1.5, 18, 0.5), (s * (w - 0.6), 0, 0.12), T)
                for y in (13, 18):
                    ledge(k, trim, T, -w - 0.6, w + 0.6, y, 0.7, 1.0)
            k.poly(roof, *[(cx + p * w, 18.4, cz + q * w) for p, q in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
            drum(k, sand, trim, pane, (cx, cz), 4.9, 18.4, 22, 10, False)
            y = cupola(k, metal, (cx, cz), 5.0, 22.4, 4.6, 10, trim, 2.6, metal, 24)
            k.pipe(iron, [(cx, y - 0.2, cz), (cx, y + 2.6, cz)], 0.07, 4)
    # The halls' roofs, each with its skylight.
    k.poly(roof, (-X, top, -Z), (X, top, -Z), (X, top, Z), (-X, top, Z))
    for i in range(5):
        x = mix(-36, 36, i / 4)
        w = 7.8
        for e in (-1, 1):
            k.poly(roof, (x + e * w, top + 0.6, -60), (x + e * w, top + 0.6, 60), (x + e * 3, top + 4.2, 60), (x + e * 3, top + 4.2, -60))
            k.poly(sky, (x + e * 3, top + 4.6, -58), (x + e * 3, top + 4.6, 58), (x, top + 6.6, 58), (x, top + 6.6, -58))
            k.poly(sand, *[(x + p, top + q, e * 60) for p, q in ((-w, 0.1), (w, 0.1), (w, 0.6), (3, 4.2), (-3, 4.2), (-w, 0.6))])
            k.poly(iron, *[(x + p, top + q, e * 58) for p, q in ((-3, 4), (3, 4), (3, 4.6), (0, 6.6), (-3, 4.6))])
        for j in range(21):
            z = mix(-58, 58, j / 20)
            k.pipe(iron, [(x - 3, top + 4.7, z), (x, top + 6.7, z), (x + 3, top + 4.7, z)], 0.08, 4)
    return k.node("mercado-municipal-sp", 7.0, 0.45, 12)


def edificio_italia():
    # The Edificio Italia of 1965: 168 m, a long drop of a plan behind upright blades of concrete, the terrace on top.
    k = Kit()
    conc, pane, band, dark = tone("it_conc", 0xB7A48B), glass(0x3C444A), tone("it_band", 0x8F7C67), tone("shade", 0x35302B)
    a = math.radians(24)
    turn = lambda p: [(-1.5 + x * math.cos(a) - z * math.sin(a), 2.5 + x * math.sin(a) + z * math.cos(a)) for x, z in p]  # noqa: E731
    plan = ccw(turn(oval(26.5, 11.4, 40, 2.5)))
    banded(k, band, pane, plan, 12, 156, 3.6, 0.3, 0.12, conc, 40)
    fins(k, conc, plan, 12, 157, 1.75, 0.34, 0.95)
    for y in (12, 48, 84, 120, 156):
        e = out_of(plan, 1.05)
        k.grid(conc, [[(x, q, z) for x, z in r] for r, q in ((plan, y), (e, y), (e, y + 1.1), (plan, y + 1.1))], True, 25)
    prism(k, pane, out_of(plan, -1.6), 157, 163, None, 40)
    top = out_of(plan, 0.6)
    k.grid(conc, [[(x, q, z) for x, z in r] for r, q in ((out_of(plan, -2), 163), (top, 163), (top, 164.6), (out_of(plan, -2), 164.8))], True, 25)
    k.poly(conc, *[(x, 164.7, z) for x, z in out_of(plan, -2)])
    prism(k, conc, ccw(turn(oval(9, 6, 20))), 164.7, 168.5, None, 40)
    k.pipe(band, [(-1.5, 168, 2.5), (-1.5, 180, 2.5)], 0.18, 5)
    # The lower wings that fill the block round it.
    foot = [(21, 1), (26, 10), (26.5, 16), (22, 21), (-27, 21), (-26, 4), (-27, -8), (-24, -13), (-6, -14.5), (7, -21.5)]
    block(k, conc, pane, ccw(foot), 5.4, 30, 3.2, 3.6, (0.12, 0.3), 0.5, band, 1.0)
    prism(k, dark, out_of(ccw(foot), -2.4), 0, 5.4, False, 25)
    prism(k, conc, out_of(ccw(foot), 1.6), 5.0, 6.0, None, 25)
    p = ccw(foot)
    for i, q in enumerate(p):
        r = p[(i + 1) % len(p)]
        n = max(1, round(math.dist(q, r) / 6.5))
        for j in range(n):
            x, z = mix(q[0], r[0], j / n), mix(q[1], r[1], j / n)
            k.pipe(conc, [(x * 0.97, 0, z * 0.97), (x * 0.97, 5.4, z * 0.97)], 0.45, 8)
    return k.node("edificio-italia", 7.0, 0.45, 9, broad=True)


def museu_paulista():
    # The Ipiranga museum, 1890: an ochre palace on the hill where independence was called, arcaded wings either side of its columned middle. x toward the gardens.
    k = Kit()
    ochre, trim, pane, wood = tone("ip_ochre", 0xE3B760), tone("ip_trim", 0xEFD08C), glass(0x3C4348), tone("ip_wood", 0x5A3222)
    dark, roof, stone = tone("ip_shade", 0x6E4A28), tone("ip_roof", 0x9A8D78), tone("ip_stone", 0xB9AE9C)

    def crest(F, a, b, y):
        ledge(k, trim, F, a - 0.4, b + 0.4, y, 0.8, 1.1)
        n = max(2, round((b - a) / 1.6))
        k.box(trim, (b - a, 0.5, 0.5), ((a + b) / 2, y + 0.8, 0), F)
        for i in range(n + 1):
            k.box(trim, (0.55, 0.9, 0.4), (mix(a, b, i / n), y + 1.3, 0), F, 0.5)

    def bay(F, s0, s1, open_, y=0.0):
        w, m = s1 - s0, (s0 + s1) / 2
        k.arch(ochre, F, s0, s1, 0, 8.4, m, w * 0.27, 4.8, 1.2, 0.7, 10, (0.35, 0.2), pane)
        k.box(wood, (0.16, 5, 0.12), (m, 1.2, -0.6), F)
        if open_:
            k.arch(ochre, F, s0, s1, 9.2, 17.0, m, w * 0.33, 13.4, 9.6, 1.2, 12, (0.35, 0.2), dark)
            k.box(wood, (w * 0.3, 4.2, 0.2), (m, 9.6, -1.1), F)
            rail(k, trim, F, m - w * 0.34, m + w * 0.34, 9.6, 1.0, 0.0, 0.5)
        else:
            k.arch(ochre, F, s0, s1, 9.2, 17.0, m, w * 0.2, 13.2, 10.2, 0.6, 10, (0.35, 0.25), pane)
            k.box(trim, (w * 0.62, 0.45, 0.8), (m, 9.8, 0.2), F)
        for s in (s0, s1):
            k.box(trim, (0.9, 7.8, 0.45), (s, 9.2, 0.15), F)
    # The wings.
    for e in (-1, 1):
        for x, ax in ((8.5, 1), (-9.0, -1)):
            F = facing(x, e * 31, ax, 0)
            n = 7
            for i in range(n):
                bay(F, mix(-18, 18, i / n), mix(-18, 18, (i + 1) / n), ax > 0)
            ledge(k, trim, F, -18, 18, 8.4, 0.8, 0.7)
            crest(F, -18, 18, 17)
        k.poly(roof, (-9, 17.6, e * 13), (8.5, 17.6, e * 13), (8.5, 17.6, e * 49), (-9, 17.6, e * 49))
        # The pavilions at their ends.
        for ax, az in SIDES:
            F = facing(ax * 10.4, e * 54.5 + az * 6.7, ax, az)
            h = 6.7 if ax else 10.4
            n = 3 if ax else 4
            for i in range(n):
                bay(F, mix(-h, h, i / n), mix(-h, h, (i + 1) / n), False)
            ledge(k, trim, F, -h, h, 8.4, 0.8, 0.7)
            ledge(k, trim, F, -h - 0.4, h + 0.4, 17, 0.7, 0.9)
            k.panels(ochre, lambda u, v, d, F=F, h=h: F(mix(-h, h, u), mix(17.7, 21, v), d), n, 1, (0.33, 0.24), 0.3, pane)
            crest(F, -h, h, 21)
        k.poly(roof, *[(x, 21.6, e * 54.5 + z) for x, z in ((-10.4, -6.7), (10.4, -6.7), (10.4, 6.7), (-10.4, 6.7))])
    # The middle: three doors, a giant order in pairs over them, the pediment, and the attic behind.
    for ax, az in SIDES:
        F = facing(ax * 15.5, az * 13, ax, az)
        h = 13 if ax else 15.5
        n = 5 if ax else 6
        for i in range(n):
            bay(F, mix(-h, h, i / n), mix(-h, h, (i + 1) / n), False)
        ledge(k, trim, F, -h, h, 8.4, 0.8, 0.7)
        k.poly(ochre, F(-h, 17), F(h, 17), F(h, 21), F(-h, 21))
        crest(F, -h, h, 21)
    k.poly(roof, (-15.5, 21.6, -13), (15.5, 21.6, -13), (15.5, 21.6, 13), (-15.5, 21.6, 13))
    F = facing(19, 0, 1, 0)
    for i in range(5):
        s0, s1 = (i - 2.5) * 4.2, (i - 1.5) * 4.2
        k.arch(ochre, F, s0, s1, 0, 8.4, (s0 + s1) / 2, 1.35, 5.2, 1.0, 1.0, 10, (0.35, 0.2), dark)
        k.arch(ochre, F, s0, s1, 9.2, 18.4, (s0 + s1) / 2, 1.1, 13.0, 10.2, 0.7, 10, (0.3, 0.2), pane, rise=0.4)
        k.poly(pane, *disc(F, 0.95, 0.12, (s0 + s1) / 2, 15.8, 16))
        k.grid(trim, [disc(F, 1.3, 0.05, (s0 + s1) / 2, 15.8, 16), disc(F, 1.3, 0.35, (s0 + s1) / 2, 15.8, 16), disc(F, 0.95, 0.35, (s0 + s1) / 2, 15.8, 16)], True, 25)
    for i in range(6):
        s = (i - 2.5) * 4.2
        for q in ((-0.55, 0.55) if i in (1, 2, 3, 4) else (0,)):
            k.column(trim, F, s + q, 0.95, 9.4, 18.2, 0.46, 12)
        k.box(ochre, (2.1, 8.4, 1.7), (s, 0, 0.7), F)
    ledge(k, trim, F, -11.6, 11.6, 8.4, 0.9, 1.8)
    k.box(trim, (23, 1.6, 2.0), (0, 18.2, 0.8), F)
    temple_front(k, ochre, trim, lambda s, y, d=0.0: F(s, y, d + 1.4), 11.4, 19.8, 4.2, 5, 0.7)
    for e in (-1, 1):
        S = facing(17, e * 10.5, 0, e)
        k.poly(ochre, S(-2.2, 0), S(2.2, 0), S(2.2, 19), S(-2.2, 19))
    mass(k, ochre, trim, pane, (-6, 12, -8.6, 8.6), [(21.6, 26.4, "sq")], 3.4, 0.4, 0.3, roof, 1.0)
    # The terrace and its stairs down to the gardens.
    k.box(stone, (12, 0.9, 30), (24, 0, 0))
    for i in range(5):
        k.box(stone, (0.45, 0.9 - i * 0.18, 20), (30.2 + i * 0.45, 0, 0))
    for e in (-1, 1):
        rail(k, stone, facing(30, e * 12.6, 1, 0), -2.4, 2.4, 0.9, 1.0, -0.2, 0.6)
        k.pipe(tone("ip_lamp", 0x2E3A36, 0.5, 0.4), [(29.4, 0.9, e * 9.6), (29.4, 5.6, e * 9.6)], 0.14, 6)
        k.ball(tone("lamp", 0xF6EBCB, 0.4), 0.4, (29.4, 5.9, e * 9.6), segs=8, rings=6)
    return k.node("museu-paulista", 7.0, 0.45, 12)


def auditorio_ibirapuera():
    # Niemeyer's hall of 2005: a white wedge rising from the grass, and a red flame of sheet steel over its door. x toward the marquee.
    k = Kit()
    white, red, pane, grey = tone("ai_white", 0xF6F5F1, 0.6), tone("ai_red", 0xC9231C, 0.4), glass(0x2E3336), tone("ai_grey", 0xD3D0C8)
    P = [(-43, -13.4), (45, -26), (45, 26), (-43, 13.4)]
    y = lambda x: mix(27.5, 0.7, (x + 43) / 88)  # noqa: E731
    # The slope, with the notch of the door in it.
    a, b, w = 14.0, 45.0, 6.0
    half = lambda x: mix(13.4, 26, (x + 43) / 88)  # noqa: E731
    k.poly(white, (-43, y(-43), -13.4), (-43, y(-43), 13.4), (a, y(a), half(a)), (a, y(a), -half(a)))
    for e in (-1, 1):
        k.poly(white, (a, y(a), e * w), (a, y(a), e * half(a)), (b, y(b), e * half(b)), (b, y(b), e * w))
        k.poly(white, (a, 0, e * w), (b, 0, e * w), (b, y(b), e * w), (a, y(a), e * w))
        k.poly(white, (-43, 0, e * 13.4), (45, 0, e * 26), (45, y(45), e * 26), (-43, y(-43), e * 13.4))
        k.poly(white, (b, 0, e * w), (b, 0, e * 26), (b, y(b), e * 26), (b, y(b), e * w))
    k.poly(white, (-43, 0, -13.4), (-43, 0, 13.4), (-43, y(-43), 13.4), (-43, y(-43), -13.4))
    # (The stage's red door, that opens the back to the lawn.)
    k.box(red, (0.3, 9.6, 20), (-43.1, 1.0, 0))
    k.poly(pane, (a, 0.1, -w), (a, 0.1, w), (a, 5.6, w), (a, 5.6, -w))
    k.poly(white, (a, 5.6, -w), (a, 5.6, w), (a, y(a), w), (a, y(a), -w))
    k.box(grey, (b + 14 - a, 0.12, 2 * w), ((a + b + 14) / 2, 0, 0))
    # The flame: out of the wall over the door, down, then up and forward in one folded sheet.
    side = [(a - 0.5, 9.4), (a + 7, 8.4), (a + 12, 9.6), (a + 14, 11.6), (a + 21, 25.0), (a + 20.0, 25.4), (a + 12.0, 13.6), (a + 9.6, 11.9), (a + 5, 11.4), (a - 0.5, 13.4)]
    widths = [4.9, 4.7, 4.5, 4.4, 4.3, 4.3, 4.4, 4.5, 4.7, 4.9]
    k.grid(red, [[(x, q, -v) for (x, q), v in zip(side, widths)], [(x, q, v) for (x, q), v in zip(side, widths)]], angle=40)
    k.poly(red, (side[4][0], side[4][1], -4.3), (side[4][0], side[4][1], 4.3), (side[5][0], side[5][1], 4.3), (side[5][0], side[5][1], -4.3))
    for e in (-1, 1):
        for i in range(4):
            p, q, r, s = side[i], side[i + 1], side[8 - i], side[9 - i]
            k.poly(red, *[(x, v, e * 4.6) for x, v in (p, q, r, s)])
    return k.node("auditorio-ibirapuera", 8.0, 0.55, 14)


def oca():
    # The white dome of 1954, a skin over three floors, round windows along its foot.
    k = Kit()
    white, pane, rim = tone("oc_white", 0xF4F2EC, 0.7), glass(0x30373B), tone("oc_rim", 0xE2DED5)
    R, H = 38.2, 18.6
    S = (R * R + H * H) / (2 * H)
    prof = [(S * math.sin(t), H - S * (1 - math.cos(t))) for t in (math.asin(R / S) * (1 - i / 16) if R < S else 0 for i in range(17))]
    prof[-1] = (0.01, H)
    k.turned(white, prof, 64, angle=60)
    for i in range(33):
        t = TAU * (i + 0.5) / 33
        if 10 < i < 13:
            continue
        r = 35.0
        y = H - S + math.sqrt(S * S - r * r) + 0.12
        c, s = math.cos(t), math.sin(t)
        tilt = math.asin(R / S) * 0.94
        F = lambda u, v, d=0.0: (c * (r - v * math.cos(tilt) + d * math.sin(tilt)) - s * u, y + v * math.sin(tilt) + d * math.cos(tilt), s * (r - v * math.cos(tilt) + d * math.sin(tilt)) + c * u)  # noqa: E731
        k.grid(rim, [[F(math.cos(TAU * j / 14) * q, math.sin(TAU * j / 14) * q, d) for j in range(14)] for q, d in ((1.5, -0.3), (1.5, 0.3), (1.2, 0.35), (1.15, 0.14))], True, 30)
        k.poly(pane, *[F(math.cos(TAU * j / 14) * 1.2, math.sin(TAU * j / 14) * 1.2, 0.2) for j in range(14)])
    # The way in, under a flat hood.
    t = TAU * 12 / 33
    F = facing(math.cos(t) * 36, math.sin(t) * 36, math.cos(t), math.sin(t))
    k.box(rim, (12, 0.4, 7), (0, 3.4, 0.5), F)
    k.box(pane, (10.5, 3.4, 0.3), (0, 0, 1.4), F)
    for e in (-1, 1):
        k.box(rim, (0.4, 3.4, 6), (e * 5.6, 0, 0.5), F)
    return k.node("oca", 8.0, 0.6, 12)


def ponte_estaiada():
    # The cable-stayed bridge over the Pinheiros, 2008: one tower like an X, 138 m, two curving roads crossing between its legs one over the other, and 144 yellow stays.
    k = Kit()
    conc, pale, yellow, dark = tone("pe_conc", 0xCFCBC0), tone("pe_pale", 0xDEDACF), tone("pe_yellow", 0xF2C21E, 0.5), tone("shade", 0x3A3D40)
    H, C, B, T = 138.0, 84.0, 37.0, 21.0
    leg = lambda y: B * (1 - y / C) if y < C else T * (y - C) / (H - C)  # noqa: E731
    wide = lambda y: mix(9.0, 5.6, min(1, y / C))  # noqa: E731
    box = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    for e in (-1, 1):
        ys = [-3, 12, 30, 50, 68, C - 5, C + 5, 100, 120, H]
        for a, b in zip(ys, ys[1:]):
            if a == C - 5:
                continue
            v = []
            for y in (a, b):
                z, w, d = e * (leg(y) if y < C else leg(y)), wide(y) / 2, mix(3.0, 1.9, min(1, max(0, y) / H))
                v += [(-w, y, z - d), (w, y, z - d), (w, y, z + d), (-w, y, z + d)]
            k.add(conc, v, box, 20)
        # (Shutter lines round each lift.)
        for i in range(1, 16):
            y = i * 8.4
            if abs(y - C) < 7:
                continue
            z, w, d = e * leg(y), wide(y) + 0.12, mix(3.0, 1.9, y / H) * 2 + 0.12
            k.box(pale, (w, 0.22, d), (0, y, z))
        k.box(pale, (6.4, 1.2, 4.6), (0, H, e * leg(H)))
        k.box(conc, (15, 2.2, 12), (0, -1.4, e * B))
    # Where they cross, and the beam between their tops' feet.
    k.box(conc, (6.6, 12, 9.2), (0, C - 6, 0))
    k.box(conc, (5.6, 1.8, 2 * leg(8.0)), (0, 6.6, 0))
    for e in (-1, 1):
        n, f = 5.2, leg(14.6)
        k.box(conc, (4.6, 1.6, f - n), (0, 13.6, e * (f + n) / 2))
    # The two roads (as the game lays them: along, to the right, over the ground), and the stays from their edges to the arms.
    low = [(116.9, -26.9, 8.2), (93, -26.2, 8.5), (74.1, -24.4, 8.7), (56.3, -19.9, 8.9), (38.4, -15.3, 9.1), (20.5, -10.9, 9.3), (1.3, -1.9, 9.6), (-13.6, 7.7, 9.8), (-28.5, 17.3, 10), (-41.3, 27.5, 10.2), (-54.1, 37.7, 10.4), (-65.3, 49.2, 10.6), (-82, 66.1, 10.8), (-95.4, 84.5, 11.1)]
    high = [(123.5, 30.1, 6), (112.1, 29.8, 6.1), (94.8, 29.2, 7.3), (78.7, 26.2, 8.7), (62.6, 23.2, 10.1), (46.9, 18.4, 11.5), (31.3, 13.6, 12.9), (15.6, 8.8, 14.3), (1.4, 1.2, 15.4), (-12.7, -6.4, 14.4), (-26.7, -13.9, 13.1), (-40.1, -23.5, 11.7), (-53.6, -33, 10.3), (-66.9, -45.6, 8.7), (-80.2, -58.3, 7.2), (-90.3, -69.2, 6), (-100.4, -80, 6)]

    def along(way, far, sign):
        # The spot `far` from the tower on that road, on that side of it, and which way the road runs there.
        pts = [p for p in way if p[0] * sign > 3]
        pts = sorted(pts, key=lambda p: abs(p[0]))
        gone, last = 0.0, (0, 0, way[6][2] if way is low else 15.4)
        for p in pts:
            d = math.hypot(p[0] - last[0], p[1] - last[1])
            if gone + d >= far:
                t = (far - gone) / d
                ux, uz = (p[0] - last[0]) / d, (p[1] - last[1]) / d
                return mix(last[0], p[0], t), mix(last[1], p[1], t), mix(last[2], p[2], t), ux, uz
            gone, last = gone + d, p
        return None
    for way in (low, high):
        for sign in (-1, 1):
            side = 1 if along(way, 90, sign)[1] > 0 else -1
            for i in range(18):
                at = along(way, 17 + i * 5.6, sign)
                if not at:
                    continue
                x, z, h, ux, uz = at
                y = 97 + i * 2.1 + (1.0 if way is high else 0)
                for e in (-1, 1):
                    foot = (x - uz * 4.7 * e, h + 0.75, z + ux * 4.7 * e)
                    k.pipe(yellow, [foot, (sign * wide(y) * 0.45, y, side * leg(y) + e * 0.8)], 0.11, 3, caps=False)
                    k.box(dark, (0.5, 0.9, 0.5), (foot[0], h - 0.1, foot[2]))
    return k.node("ponte-estaiada", 6.0, 0.45, 10)


def obelisco_ibirapuera():
    # The obelisk of 1955 to those who fell in 1932: 72 m of pale marble over their crypt.
    k = Kit()
    stone, joint, shade = tone("ob_stone", 0xE6DAC0), tone("ob_joint", 0xCDBF9F), tone("ob_low", 0xCFC6B4)
    n = 24
    for i in range(n):
        y0, y1 = mix(1.5, 68, i / n), mix(1.5, 68, (i + 1) / n)
        a, b = mix(4.6, 3.35, i / n), mix(4.6, 3.35, (i + 1) / n)
        k.grid(stone if i % 2 else tone("ob_stone2", 0xDDD0B3), [[(q * p, y, w * p) for q, w in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for p, y in ((a, y0), (b, y1))], True, 10)
    k.grid(stone, [[(q * p, y, w * p) for q, w in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for p, y in ((3.35, 68), (0.02, 72))], True, 10)
    for ax, az in SIDES:
        F = facing(ax * 4.55, az * 4.55, ax, az)
        k.relief(joint, F, -2.8, 2.8, 6, 24, 16, 36, lambda s, y: 0.1 + 0.5 * abs(math.sin(s * 1.7 + math.sin(y * 0.7))) * max(0, math.sin((y - 6) / 18 * math.pi)) ** 0.4 * (0.4 + 0.6 * abs(math.sin(y * 1.1))))
    k.box(shade, (15, 1.5, 15), (0, 0, 0))
    k.box(shade, (22, 0.7, 22), (0, 0, 0))
    return k.node("obelisco-ibirapuera", 6.0, 0.55, 14)


def monumento_bandeiras():
    # Brecheret's great procession in granite, 1953: two riders at its head, and forty figures hauling the canoe up the ramp behind them.
    k = Kit()
    gran, base, low = tone("mb_gran", 0xB2A48E), tone("mb_base", 0xA3947E), tone("mb_low", 0x8F8270)
    # The plinth: a long wedge of blocks climbing to the front.
    y = lambda x: mix(2.2, 5.6, max(0, min(1, (x + 22) / 40)))  # noqa: E731
    xs = [mix(-24, 21, i / 12) for i in range(13)]
    for i in range(12):
        a, b = xs[i], xs[i + 1]
        w = 4.9 + 0.2 * (i % 2)
        k.add(base, [(a, 0, -w - 0.8), (b, 0, -w - 0.8), (b, 0, w + 0.8), (a, 0, w + 0.8), (a, y(a), -w), (b, y(b), -w), (b, y(b), w), (a, y(a), w)], [(4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)] + ([(1, 2, 6, 5)] if i == 11 else []) + ([(3, 0, 4, 7)] if i == 0 else []), 15)
    k.box(low, (50, 0.7, 15), (-1.5, 0, 0))

    def person(x, z, tall, lean, arm=0.0, seed=0):
        # Broad, blocky, leaning into the pull.
        f = y(x) - 0.1
        c = lambda t: (x + lean * tall * t * t, f + tall * t * 0.93, z)  # noqa: E731
        r = tall * 0.15
        for e in (-1, 1):
            k.pipe(gran, [(x - lean * 1.7 * (0.5 + 0.5 * e), f, z + e * r * 0.75), (x + lean * 0.3 + 0.25 * e, f + tall * 0.27, z + e * r * 0.8), (c(0.5)[0], c(0.5)[1], z + e * r * 0.45)], [r * 0.62, r * 0.6, r * 0.8], 6, angle=70)
        k.pipe(gran, [c(0.46), c(0.6), c(0.74), c(0.84)], [r * 0.95, r * 1.12, r * 1.4, r * 0.75], 8, squash=1.15, angle=70)
        k.ball(gran, tall * 0.085, (c(0.94)[0] + lean * 0.3, c(0.94)[1], z), (1.05, 1.25, 0.9), 8, 7)
        for e in (-1, 1):
            s = c(0.78)
            k.pipe(gran, [(s[0], s[1], z + e * r * 1.35), (s[0] + 0.6 + arm, s[1] - tall * 0.16, z + e * r * 1.5), (s[0] + 1.3 + arm * 2, s[1] - tall * (0.17 - arm * 0.12), z + e * r * 1.0)], [r * 0.5, r * 0.45, r * 0.38], 6, angle=70)

    def horse(z):
        f = y(16) - 0.1
        k.pipe(gran, [(10.6, f + 3.1, z), (11.6, f + 3.4, z), (13.6, f + 3.2, z), (15.4, f + 3.3, z), (16.4, f + 3.7, z)], [0.75, 1.15, 1.02, 1.2, 0.9], 10, angle=70)
        k.pipe(gran, [(15.7, f + 3.6, z), (16.9, f + 5.0, z), (17.3, f + 6.0, z)], [1.0, 0.75, 0.5], 9, angle=70)
        k.pipe(gran, [(17.0, f + 6.2, z), (17.9, f + 5.6, z), (18.5, f + 4.7, z)], [0.5, 0.42, 0.28], 8, angle=70)
        for e in (-1, 1):
            k.ball(gran, 0.16, (17.0, f + 6.75, z + e * 0.22), (0.7, 1.8, 0.7), 6, 5)
            for x, bend in ((11.3, -0.5), (15.8, 0.6)):
                k.pipe(gran, [(x, f + 3.0, z + e * 0.6), (x + bend, f + 1.6, z + e * 0.62), (x + bend * 0.4, f, z + e * 0.62)], [0.55, 0.36, 0.3], 6, angle=70)
        k.pipe(gran, [(10.6, f + 3.5, z), (9.8, f + 2.6, z), (9.9, f + 1.2, z)], [0.3, 0.34, 0.16], 6, angle=70)
        # Its rider.
        k.pipe(gran, [(13.4, f + 4.0, z), (13.5, f + 5.2, z), (13.7, f + 6.4, z), (13.75, f + 6.9, z)], [0.75, 0.72, 0.95, 0.42], 8, angle=70)
        k.ball(gran, 0.5, (13.95, f + 7.45, z), (1, 1.25, 0.9), 9, 7)
        for e in (-1, 1):
            k.pipe(gran, [(13.6, f + 6.3, z + e * 0.9), (14.4, f + 5.4, z + e * 1.0), (15.5, f + 5.2, z + e * 0.5)], [0.32, 0.28, 0.22], 6, angle=70)
            k.pipe(gran, [(13.5, f + 4.2, z + e * 0.6), (14.4, f + 3.5, z + e * 1.25), (14.1, f + 1.9, z + e * 1.35)], [0.46, 0.4, 0.3], 6, angle=70)
    horse(-1.7)
    horse(1.7)
    seed = 0
    for i in range(9):
        x = mix(-15.5, 8.6, i / 8)
        for z in (-3.0, -1.0, 1.1, 3.1):
            seed += 1
            if abs(z) < 2 and x < -9:
                continue
            j = math.sin(seed * 12.9898) * 43758.5453 % 1
            person(x + j * 1.4, z + (j - 0.5) * 0.5, 4.3 + j * 0.9, 0.16 + 0.22 * j, 0.25 * math.sin(seed), seed)
    # The canoe they drag, and those who push it.
    f = y(-14)
    rows = []
    for i in range(9):
        t = i / 8
        w = 2.1 * math.sin(math.pi * min(1, 0.12 + t * 0.8)) ** 0.6
        x = mix(-22.5, -8.5, t)
        rows.append([(x, f + 3.6 + 1.0 * abs(t - 0.4), -w), (x, f + 1.0, -w * 0.7), (x, f + 0.4, 0), (x, f + 1.0, w * 0.7), (x, f + 3.6 + 1.0 * abs(t - 0.4), w), (x, f + 3.0, 0)])
    k.grid(gran, rows, True, 50, True)
    for z in (-2.6, 0, 2.6):
        person(-21.8, z, 4.0, 0.5, 0.4)
    return k.node("monumento-bandeiras", 4.0, 0.42, 14)


def hotel_unique():
    # Ruy Ohtake's hotel of 2002: a slice of melon in green copper stood between two walls, round windows all over it.
    k = Kit()
    skin, pane, conc, wood, dark = tone("un_skin", 0x9FAFA0, 0.6, 0.25), glass(0x2F393E), tone("un_conc", 0xA7A198), tone("un_wood", 0x7A5638, 0.7), tone("shade", 0x2F2C2A)
    L, W, top = 47.0, 9.0, 26.0
    low = lambda x: 4.6 + (top - 5.4) * (abs(x) / L) ** 2.05  # noqa: E731
    n = 40
    xs = [mix(-L, L, i / n) for i in range(n + 1)]
    for e in (-1, 1):
        k.grid(skin, [[(x, low(x), e * W) for x in xs], [(x, top, e * W) for x in xs]], angle=40)
        for r in range(6):
            y = 6.6 + r * 3.35
            for i in range(-13, 14):
                x = i * 3.35 + (1.6 if r % 2 else 0)
                if abs(x) > L - 2 or low(x) > y - 1.5:
                    continue
                F = lambda u, v, d, x=x, y=y, e=e: (x + u, y + v, e * (W + d))  # noqa: E731
                k.grid(skin, [[F(math.cos(TAU * j / 14) * q, math.sin(TAU * j / 14) * q, d) for j in range(14)] for q, d in ((1.1, 0), (1.1, 0.16), (0.92, 0.16), (0.92, 0.04))], True, 25)
                k.poly(pane, *[F(math.cos(TAU * j / 14) * 0.94, math.sin(TAU * j / 14) * 0.94, 0.07) for j in range(14)])
    k.grid(wood, [[(x, low(x), -W) for x in xs], [(x, low(x), W) for x in xs]], angle=50)
    k.poly(conc, (-L, top, -W), (L, top, -W), (L, top, W), (-L, top, W))
    for e in (-1, 1):
        k.box(skin, (2 * L, 1.1, 0.3), (0, top, e * (W - 0.2)))
        # The walls it hangs from at each end.
        k.box(conc, (1.0, top + 1.1, 2 * W + 1.4), (e * (L + 0.3), 0, 0))
    k.box(skin, (16, 3.6, 10), (8, top, 0))
    k.box(tone("un_pool", 0x9A2A24, 0.2), (22, 0.3, 6), (-18, top, 0))
    # Glass under it, and the foot it rests on.
    k.box(conc, (15, 5.6, 14), (0, 0, 0))
    for e in (-1, 1):
        k.grid(pane, [[(x, 0, e * 6.0) for x in xs[4:-4]], [(x, low(x), e * 6.0) for x in xs[4:-4]]], angle=40)
        for x in xs[4:-4:2]:
            k.pipe(dark, [(x, 0, e * 6.1), (x, low(x), e * 6.1)], 0.1, 4)
    k.box(dark, (3.6, 7.6, 0.5), (0, 0, W - 1.0))
    return k.node("hotel-unique", 7.0, 0.45, 12)


def torii_liberdade():
    # The red gate over Rua Galvao Bueno, in the Japanese quarter. x along the street.
    k = Kit()
    red, black = tone("to_red", 0xC9281E, 0.5), tone("to_black", 0x2A2624)
    for z in (-6.6, 6.6):
        k.pipe(red, [(0, 0, z * 1.05), (0, 8.4, z * 0.98)], [0.52, 0.46], 14)
        k.turned(black, [(0.75, 0), (0.75, 0.9), (0.6, 1.1)], 14, (0, 0, z * 1.05))
    k.box(red, (0.55, 0.85, 15.6), (0, 6.2, 0))
    k.box(red, (0.4, 1.1, 0.7), (0, 7.05, 0))
    n = 14
    for m, w, h, y in ((red, 0.8, 0.6, 8.1), (red, 1.1, 0.55, 8.7), (black, 1.4, 0.22, 9.25)):
        half = 9.0 + (y - 8.1) * 0.8
        rows = []
        for i in range(n + 1):
            z = mix(-half, half, i / n)
            q = y + 0.75 * abs(z / half) ** 3
            rows.append([(-w / 2, q, z), (w / 2, q, z), (w / 2, q + h, z), (-w / 2, q + h, z)])
        k.grid(m, rows, True, 20, True)
    return k.node("torii-liberdade", 4.0, 0.6, 12)


def pinacoteca():
    # The state's gallery, 1900: the old arts school that was never plastered, bare brick to its cornices. x toward Avenida Tiradentes.
    k = Kit()
    brick, trim, pane, roof, sky = tone("pi_brick", 0xA8623F), tone("pi_trim", 0xBE7C55), glass(0x3E474B), tone("pi_roof", 0x8D8478), glass(0x92A4A6)
    top = 17.0
    mass(k, brick, trim, pane, (-26, 24, -39, 39), [(0, 7.6, "arch"), (7.6, top, "arch")], 5.2, 0.36, 0.8, roof, 1.6, (7.6, 16.2, 0.5), out=1.1)
    F = facing(24, 0, 1, 0)
    k.box(brick, (28, 7.6, 5), (0, 0, 2.5), F)
    for i in range(5):
        s = (i - 2) * 5.4
        k.box(pane, (2.2, 5, 0.2), (s, 1.2, 5.0), F)
        k.box(trim, (3.2, 0.5, 0.5), (s, 6.3, 5.1), F)
    portico(k, brick, lambda s, y, d=0.0: F(s, y + 7.6, d), 14, 5, 0, 8.4, 6, 0.62, 1.5, trim=trim)
    for i in range(6):
        k.box(trim, (12 - i * 0.2, 1.1 - i * 0.18, 0.42), (0, 0, 5.2 + i * 0.42), F)
    for z in (-26, 26):
        k.box(brick, (12, top + 1.4, 2.2), (z, 0, 0.6), F)
        for q in (4.6, 11.4):
            k.box(pane, (2.6, 4.4, 0.2), (z, q - 2.4, 1.75), F)
            k.box(trim, (3.8, 0.5, 0.6), (z, q + 2.3, 1.9), F)
    drum(k, brick, trim, pane, (0, 0), 9.4, top, 21.4, 8, False)
    k.turned(sky, [(9.6, 22), (0.1, 25.4)], 8, (0, 0, 0), turn=TAU / 16, angle=10)
    for z in (-22, 22):
        k.box(roof, (22, 1.2, 14), (0, top, z))
        hipped(k, sky, (-10, 10, z - 6, z + 6), top + 1.2, top + 4, 5.8)
    return k.node("pinacoteca", 7.0, 0.45, 12)


BUILD = {
    "masp": masp, "copan": copan, "catedral-da-se": catedral_da_se, "estacao-da-luz": estacao_da_luz, "theatro-municipal-sp": theatro_municipal_sp,
    "altino-arantes": altino_arantes, "martinelli": martinelli, "mercado-municipal-sp": mercado_municipal, "edificio-italia": edificio_italia,
    "museu-paulista": museu_paulista, "auditorio-ibirapuera": auditorio_ibirapuera, "oca": oca, "obelisco-ibirapuera": obelisco_ibirapuera,
    "ponte-estaiada": ponte_estaiada, "monumento-bandeiras": monumento_bandeiras, "hotel-unique": hotel_unique, "torii-liberdade": torii_liberdade,
    "pinacoteca": pinacoteca,
}

if __name__ == "__main__":
    make(BUILD, sys.argv[1:])
