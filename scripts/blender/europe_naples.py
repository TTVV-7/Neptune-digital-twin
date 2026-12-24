"""Naples for City Drive, as europe.py: the Castel Nuovo, San Francesco di Paola and its colonnades, the Royal Palace, the Castel dell'Ovo.
  python europe_naples.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_castles import battled  # noqa: E402
from europe_flanders import cube, gallery, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_towers import edges, inward  # noqa: E402
from europe_west import bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, clamp, mix  # noqa: E402
from paris import disc, facing, rail, statue, temple_front  # noqa: E402
from rome import flat, giant, horse, letters, window  # noqa: E402


def prism(k, m, ring, y0, y1, lean=0.0, step=5.0, rough=0.0, seed=1, top=None, curve=1.0):
    """Walls round an outline, leaning in by `lean` m on their way up; rough: how far (m) a cliff's face strays."""
    rnd = random.Random(seed)
    pts = []
    for a, b in zip(ring, ring[1:] + ring[:1]):
        n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        pts += [(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)) for i in range(n)]
    cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    rows = max(1, round((y1 - y0) / step))
    out = []
    for j in range(rows + 1):
        t = j / rows
        ins = inward(pts, lean * t ** curve) if lean else pts
        q = rough * (1 - t * 0.6)
        out.append([(x + rnd.uniform(-q, q), mix(y0, y1, t) + (rnd.uniform(-q, q) * 0.6 if 0 < j < rows else 0), z + rnd.uniform(-q, q)) for x, z in ins])
    k.grid(m, out, True, 24)
    if top:
        k.poly(top, *out[-1])
    return [(x, z) for x, _, z in out[-1]]


# ------------------------------------------------------------------------ the Castel Nuovo
def castel_nuovo():
    # Its front ( +x ) looks west over the Piazza Municipio: three dark towers in a row, King Alfonso's white arch squeezed between two of them.
    k = Kit()
    rnd = random.Random(5)
    stone, dim = mat("cn_stone", 0x6B625A, 0.95), mat("cn_dim", 0x574F49, 0.95)
    tuff, warm = mat("cn_tuff", 0xC3A878, 0.94), mat("cn_warm", 0xAE935F, 0.95)
    white, soft = mat("cn_white", 0xE6E1D8, 0.8), mat("cn_soft", 0xC9C2B6, 0.88)
    dark, tile, pale = mat("cn_dark", 0x23262A, 0.55, 0.1), mat("cn_tile", 0x9A7B5E, 0.92), mat("cn_pale", 0xBFB5A4, 0.9)
    red, green, wood = mat("cn_red", 0xB23A34, 0.8), mat("cn_green", 0x3B7A4B, 0.8), mat("cn_wood", 0x4A3A2C, 0.8)
    W = ((46.5, 7.6, 36.0, stone), (47.5, -16.6, 38.0, stone), (45.0, 38.0, 34.5, stone), (-19.5, -42.0, 31.0, tuff), (-47.0, 42.0, 33.0, stone))

    def tower(x, z, top, m, r=8.1, look=0.0):
        k.turned(m, [(13.2, -5), (12.9, 0), (11.6, 3.4), (10.2, 6.4), (r + 0.9, 7.6), (r + 1.1, 7.9), (r + 1.1, 8.5), (r + 0.3, 8.9)] + [(r + 0.3 * (1 - i / 5), mix(8.9, top - 8, i / 5)) for i in range(6)] + [(r, top - 5.4)], 28, (x, 0, z), angle=30)
        # (the plinth's grooves run slantwise, as they do on its foot)
        for i in range(28):
            a = TAU * i / 28
            G = around(a, 0, 0, x, z)
            k.pipe(dim if m is stone else warm, [around(a + 0.12 * q, rr + 0.03, y, x, z)(0, 0, 0) for q, rr, y in ((0, 12.9, 0), (0.45, 11.6, 3.4), (0.85, 10.2, 6.4), (1, 9.0, 7.5))], 0.14, 3, caps=False)
            # the brackets that carry its crown, tall and thin with shade between
            k.grid(m, [[G(s, top - 7.0, r - 0.1), G(s, top - 5.4, r + 0.5), G(s, top - 3.4, r + 1.35), G(s, top - 3.0, r + 1.4)] for s in (-0.42, 0.42)], angle=20)
            for s in (-0.42, 0.42):
                k.poly(m, G(s, top - 7.0, r - 0.1), G(s, top - 5.4, r + 0.5), G(s, top - 3.4, r + 1.35), G(s, top - 3.0, r + 1.4), G(s, top - 3.0, r - 0.2))
        k.turned(dark, [(r - 0.02, top - 6.4), (r + 0.02, top - 3.0)], 28, (x, 0, z), angle=30)
        k.turned(m, [(r - 0.2, top - 3.3), (r + 1.0, top - 3.1), (r + 1.5, top - 2.9), (r + 1.5, top), (r + 0.6, top), (r + 0.6, top - 1.6), (0.1, top - 1.5)], 28, (x, 0, z), angle=30)
        for i in range(20):
            G = around(TAU * (i + 0.5) / 20, 0, 0, x, z)
            k.box(m, (1.7, 1.5, 0.9), (0, top, r + 1.05), G)
        for j, y in enumerate((11.4, 16.5, 21.6, 26.0)):
            for i in range(6):
                a = look + TAU * i / 6 + (0.25 if j % 2 else -0.2) + rnd.uniform(-0.12, 0.12)
                if y < top - 8.5 and rnd.random() < 0.85:
                    G = around(a, r + 0.3 * (1 - (y - 8.9) / (top - 17)), 0, x, z)
                    w, h = rnd.choice(((0.6, 1.5), (0.45, 1.0), (0.7, 1.7)))
                    pane(k, pale, dark, off(G, 0.03), 0, y, w, h, 0.22, 0, False)

    for i, (x, z, top, m) in enumerate(W):
        tower(x, z, top, m)
    for (x, z, top, _), flags in ((W[0], (green, white, red)), (W[1], (mat("cn_blue", 0x2B4C9B, 0.8),))):
        k.pipe(wood, [(x, top - 2, z), (x, top + 8, z)], 0.09, 5)
        for j, m in enumerate(flags):
            w = 3.4 / len(flags)
            for e in (0, 0.02):
                q = ((0, 0), (1, 0), (1, 1), (0, 1))
                k.poly(m, *[(x + 0.05 + (j + u) * w, top + 5.6 + v * 2.2, z + e) for u, v in (q if e else q[::-1])])
    # --- the walls of yellow stone between them, a row of blind arches under their tops
    def curtain(a, b, high, m=tuff, arcade=True, rows=(6.5, 11.0)):
        long = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = -(b[1] - a[1]) / long, (b[0] - a[0]) / long
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if nx * mx + nz * mz < 0:
            nx, nz = -nx, -nz
        G = facing(mx, mz, nx, nz)
        h = long / 2
        n, foot = max(1, round(long / 4.5)), [(-5, 3.4), (0, 2.8), (3.6, 1.2), (6.4, 0.2), (10, 0), (high - 4.0, 0)]
        k.grid(m, [[G(mix(-h, h, i / n), y, d) for i in range(n + 1)] for y, d in foot], angle=20)
        k.pipe(pale, [G(-h, 6.5, 0.2), G(h, 6.5, 0.2)], 0.3, 6)
        if arcade:
            ledge(k, pale, G, -h, h, high - 4.2, 0.5, 0, 0.4)
            gallery(k, m, dark, G, h, high - 3.7, 2.6, 2.1, 0.1, 0.4)
            wall(k, m, G, -h, h, high - 1.1, high + 0.2, 0.1, 4.5)
        else:
            wall(k, m, G, -h, h, high - 4, high + 0.2, 0, 4.5)
        ledge(k, pale, G, -h, h, high, 0.4, 0, 0.4)
        for s in spread(-h, h, 3.0):
            k.box(m, (2.0, 1.2, 0.8), (s, high + 0.4, -0.3), G)
        for j, y in enumerate(rows):
            for s in spread(-h + 4, h - 4, 8.5):
                if rnd.random() < 0.8:
                    pane(k, pale, dark, off(G, 0.03), s + rnd.uniform(-1, 1), y + 1.5, 0.55 + 0.25 * j, 1.5 + 0.9 * j, 0.25, 0, False)

    curtain((-12, -43.5), (41, -23.4), 20.5)
    curtain((50.5, 13), (49.5, 33), 21.5, rows=(9.0,))
    curtain((38, 41.0), (-40, 42.0), 22)
    curtain((-55, 36), (-55, -21), 23, warm, False, (6.5, 11, 15.5))
    curtain((-55, -20), (-27, -40), 19, warm, False)
    # --- the ranges behind them round the court, the Barons' Hall with its low lantern, the chapel
    outer = [(40, -22), (51, -8), (50, 12), (49, 34), (-3, 41), (-54, 34), (-54.5, -20), (-14, -42)]
    inner = [(24, -14), (28, -8), (28, 10), (26, 24), (0, 24), (-26, 22), (-27, -12), (-10, -22)]
    k.grid(tile, [[(x, 20.4, z) for x, z in outer], [(x, 20.4, z) for x, z in inner], [(x, 2, z) for x, z in inner]], True, 20)
    k.poly(pale, *[(x, 2.2, z) for x, z in inner])
    cube(k, tuff, -54.5, -24, 8, 40, 19, 28.5, 5)
    for nm, G, h in onto(-54.5, -24, 8, 40):
        for s in spread(-h, h, 7):
            pane(k, pale, dark, G, s, 23.4, 0.9, 2.2, 0.3)
        ledge(k, pale, G, -h - 0.3, h + 0.3, 28.2, 0.5, 0, 0.5)
        battled(k, tuff, G, h, 28.6, 0.8, 1.5, 0.9, 0.6)
    k.turned(tuff, [(9.0, 28), (9.0, 30.6), (9.6, 30.8), (9.6, 31.3), (8.6, 31.5)], 8, (-39, 0, 24), turn=math.pi / 8, angle=20)
    k.turned(pale, [(8.6 * math.cos(t), 31.4 + 3.6 * math.sin(t)) for t in [math.pi / 2 * i / 5 for i in range(5)]] + [(0.1, 35)], 16, (-39, 0, 24), angle=40)
    cube(k, tuff, -53, -26, -8, 6, 19, 25, 5, False)
    slated(k, tile, -53.6, -25.4, -8.7, 6.7, 25, 28.4)
    for e in (-1, 1):
        G = facing(-39.5 + e * 13.5, -1, e, 0)
        k.poly(tuff, G(-7, 25), G(7, 25), G(0, 28.1))
        k.poly(white, *disc(off(G, 0.1), 2.0, 0, 0, 22.4, 14))
        k.poly(dark, *disc(off(G, 0.16), 1.6, 0, 0, 22.4, 14))
    # --- the arch: two great openings one over the other, twin columns, a procession carved between them, four figures in niches, a saint on top
    F, H = facing(53.2, -4.5, 1, 0), 5.4
    k.arch(white, F, -H, H, -1, 11.4, 0, 2.5, 6.6, -1, 3.0, 12, (0.7, 0.3), dark, inside=soft)
    k.poly(wood, F(-2.4, -1, -2.8), F(2.4, -1, -2.8), F(2.4, 5.4, -2.8), F(-2.4, 5.4, -2.8))
    k.arch(white, F, -H, H, 17.8, 26.4, 0, 2.3, 22.2, 18.6, 2.4, 12, (0.6, 0.28), dark, inside=soft)
    wall(k, white, F, -H, H, 11.4, 17.8, 0, 1.8)
    k.relief(soft, off(F, 0.08), -H + 0.4, H - 0.4, 12.9, 16.6, 64, 10, lambda s, y: 0.5 * (0.25 + 0.75 * abs(math.sin(s * 2.3 + 0.7 * math.sin(y * 1.4)))) * (1 if y < 16.0 - 0.6 * abs(math.sin(s * 2.3)) else 0.25))
    k.relief(soft, off(F, 0.06), -1.9, 1.9, 9.4, 11.0, 24, 6, lambda s, y: 0.3 * abs(math.sin(s * 3 + y)))
    for y0, y1, base in ((0.6, 9.6, -1), (19.0, 25.4, 17.8)):
        for e in (-1, 1):
            k.box(white, (2.0, y0 - base, 1.3), (e * 4.2, base, 0.5), F)
            for q in (3.7, 4.75):
                giant(k, white, F, e * q, 0.72, y0, y1, 0.34, 10)
            k.box(white, (2.1, 1.0, 1.3), (e * 4.2, y1, 0.5), F)
    for y, h, d in ((11.0, 0.5, 0.9), (11.6, 0.6, 1.25), (16.9, 0.4, 0.6), (17.3, 0.6, 1.1), (26.2, 0.4, 0.8), (26.6, 0.5, 1.2), (31.2, 0.6, 0.8)):
        ledge(k, white, F, -H - 0.2, H + 0.2, y, h, 0, d)
    wall(k, white, F, -H, H, 26.4, 31.4, 0, 2.5)
    for i in range(4):
        s = -3.9 + 2.6 * i
        k.poly(soft, F(s - 0.85, 27.2, 0.06), F(s + 0.85, 27.2, 0.06), *[F(s + 0.85 * math.cos(math.pi * j / 6), 29.9 + 0.85 * math.sin(math.pi * j / 6), 0.06) for j in range(7)])
        statue(k, white, F(s, 27.2, 0.35), 3.2, 0, triangles=170)
    for i in range(5):
        k.box(white, (0.4, 4.0, 0.5), (-5.2 + 2.6 * i, 27.1, 0.2), F)
    k.poly(white, *[F(H * math.cos(math.pi * j / 12), 31.7 + 3.0 * math.sin(math.pi * j / 12), 0.1) for j in range(13)])
    k.grid(white, [[F(H * q * math.cos(math.pi * j / 12), 31.7 + 3.0 * q * math.sin(math.pi * j / 12), d) for j in range(13)] for q, d in ((0.9, 0.1), (0.9, 0.7), (1.04, 0.7), (1.04, -1.5))], angle=30)
    k.relief(white, off(F, 0.12), -4.2, 4.2, 31.8, 33.2, 30, 5, lambda s, y: 0.5 * abs(math.sin(s * 1.3)) * (1 if abs(s) < 4.0 - (y - 31.8) * 1.2 else 0.1))
    k.poly(white, F(-H, 26, -2.4), F(H, 26, -2.4), F(H, 34, -1.5), F(-H, 34, -1.5))
    for e in (-1, 1):
        S = facing(52, -4.5 + e * H, 0, e)
        wall(k, white, S, -1.4, 1.2, -1, 31.6, 0, 3)
    statue(k, white, F(0, 34.6, -0.3), 3.6, 0, triangles=260)
    for e in (-1, 1):
        statue(k, white, F(e * 5.0, 31.8, -0.2), 2.6, 0, triangles=160)
    # the bridge over the dry moat to it
    k.box(pale, (17, 1.6, 7.0), (61.5, -1.7, -4.5))
    for e in (-1, 1):
        k.box(pale, (15, 1.1, 0.5), (62.5, -0.1, -4.5 + e * 3.3))
    return k.node("castel-nuovo", 7.0, 0.42, 14)


# ------------------------------------------------------------------------ San Francesco di Paola
def san_francesco():
    # Its front ( +x ) looks over the Piazza del Plebiscito; two arms of columns reach round the square. After the Pantheon, 1816 to 1846.
    k = Kit()
    stone, trim = mat("sf_stone", 0xCFC8BC, 0.92), mat("sf_trim", 0xDCD7CD, 0.88)
    grey, floor = mat("sf_grey", 0x8E8B86, 0.94), mat("sf_floor", 0xA8A49B, 0.93)
    lead, dark = mat("sf_lead", 0xA5AAAB, 0.72, 0.12), mat("sf_dark", 0x2A2B2D, 0.7)
    field, bronze = mat("sf_field", 0xE9E6DF, 0.9), mat("sf_bronze", 0x4F6B60, 0.6, 0.3)
    ink, gold = mat("sf_ink", 0x55524C, 0.9), mat("sf_gold", 0xB9994E, 0.5, 0.4)
    # --- the porch: six Ionic columns between two square piers, up a flight of steps
    X, HW, Y0, Y1 = 12.0, 17.6, 2.2, 14.6
    F = facing(X, 0, 1, 0)
    for i in range(8):
        k.box(floor, (12 + 0.75 * (8 - i), 0.3, 2 * HW + 0.7 * (8 - i)), (X - 6 + 0.36 * (8 - i), -0.2 + 0.3 * i, 0))
    k.box(floor, (24, 4.4, 2 * HW + 2), (X - 11, -4.0, 0))
    r, step = 0.82, 2 * HW / 7
    for i in range(1, 7):
        s = -HW + step * i
        k.box(trim, (r * 2.7, 0.4, r * 2.7), (s, Y0, -1.0), F)
        k.turned(trim, [(r * 1.3, Y0 + 0.4), (r * 1.3, Y0 + 0.75), (r * 1.05, Y0 + 1.0), (r, Y0 + 1.1), (r * 0.98, mix(Y0, Y1, 0.4)), (r * 0.84, Y1 - 1.1), (r * 0.98, Y1 - 0.95), (r * 1.05, Y1 - 0.5)], 16, F(s, 0, -1.0), angle=45)
        k.box(trim, (r * 2.4, 0.4, r * 2.2), (s, Y1 - 0.45, -1.0), F)
        for e in (-1, 1):
            k.pipe(trim, [F(s + e * r * 1.15, Y1 - 0.66, q) for q in (-1.0 - r * 1.05, -1.0 + r * 1.05)], 0.42, 8, angle=40)
    for e in (-1, 1):
        for q in (0, -9.4):
            k.box(trim, (2.3, Y1 - Y0, 2.3), (e * (HW - 0.3), Y0, -1.1 + q), F)
            k.box(trim, (2.8, 0.8, 2.8), (e * (HW - 0.3), Y1 - 0.8, -1.1 + q), F)
            k.box(trim, (2.8, 0.8, 2.8), (e * (HW - 0.3), Y0, -1.1 + q), F)
        S = facing(X - 5.8, e * (HW - 0.3), 0, e)
        k.arch(stone, S, -4.2, 4.2, Y0, Y1, 0, 2.4, 9.2, Y0, 0.8, 10, (0.5, 0.15), None, rear=True)
    # what they carry: a beam with its inscription, the gable
    k.box(stone, (2.4, 1.5, 2 * HW + 2.0), (X - 1.1, Y1, 0))
    k.box(trim, (2.6, 1.7, 2 * HW + 2.2), (X - 1.1, Y1 + 1.5, 0))
    for e in (-1, 1):
        k.box(stone, (11, 3.2, 2.4), (X - 6.6, Y1, e * (HW - 0.3)))
    k.box(stone, (12, 0.4, 2 * HW), (X - 6, Y1 + 0.6, 0))
    letters(k, ink, facing(X + 0.22, 0, 1, 0), "D.O.M.D. FRANCISCO DE PAVLA FERDINANDVS I EX VOTO A MDCCCXVI", 0, Y1 + 1.85, 0.95, 0.02, 2 * HW - 1.5)
    for y, h, d in ((Y1 + 3.2, 0.5, 0.8), (Y1 + 3.7, 0.5, 1.3)):
        ledge(k, trim, F, -HW - 1.6, HW + 1.6, y, h, -0.6, d)
    for s in spread(-HW, HW, 0.95):
        k.box(trim, (0.45, 0.4, 0.5), (s, Y1 + 2.85, 0.35), F)
    top = Y1 + 4.2
    temple_front(k, field, trim, off(F, 0.1), HW + 0.8, top, 6.2, 11, 1.1, False)
    for e in (-1, 1):
        k.poly(lead, F(e * (HW + 1.6), top, 0.4), F(0, top + 6.6, 0.4), F(0, top + 6.6, -16), F(e * (HW + 1.6), top, -16))
    for s, y, t in ((0, top + 6.6, 5.2), (-HW - 0.4, top + 0.3, 5.0), (HW + 0.4, top + 0.3, 5.0)):
        k.box(trim, (1.6, 1.0, 1.6), (s, y, -0.4), F)
        statue(k, trim, F(s, y + 1.0, -0.4), t, 0, triangles=260)
    k.pipe(gold, [F(1.4, top + 9, -0.2), F(1.4, top + 14.2, -0.2)], 0.09, 5)
    k.box(gold, (0.1, 0.12, 1.5), (X - 0.2, top + 13.2, 1.4) if F(1.4, 0)[2] > 0 else (X - 0.2, top + 13.2, -1.4))
    # the wall behind the columns, its three doors
    B = facing(X - 10.6, 0, 1, 0)
    wall(k, stone, B, -HW - 1, HW + 1, 0, 20, 0, 3.6)
    for s, w, h in ((0, 2.0, 7.0), (-9.6, 1.5, 5.6), (9.6, 1.5, 5.6)):
        k.poly(dark, B(s - w, Y0, 0.08), B(s + w, Y0, 0.08), B(s + w, Y0 + h, 0.08), B(s - w, Y0 + h, 0.08))
        for e in (-1, 1):
            k.box(trim, (0.5, h, 0.4), (s + e * (w + 0.25), Y0, 0.15), B)
        k.box(trim, (2 * w + 1.8, 0.7, 0.8), (s, Y0 + h, 0.3), B)
    for s in (-14.4, -5, 5, 14.4):
        flat(k, trim, B, s, Y0, Y1, 1.4, 0.3)
    # --- the church's body, the round wall, the low dome in rings, its glass-topped eye
    cx, R = -31.0, 21.6
    cube(k, stone, -12, X - 10.6, -HW - 1, HW + 1, -2, 20.6, 4)
    k.turned(stone, [(R + 3.0, -6), (R + 3.0, 4), (R + 3.0, 12), (R + 3.0, 19.0), (R + 3.6, 19.4), (R + 3.6, 20.2), (R, 20.4)], 40, (cx, 0, 0), angle=25)
    k.turned(stone, [(R, 20.0), (R, 23.2), (R + 0.3, 23.3), (R + 0.3, 23.8), (R, 23.9), (R, 28.0), (R, 32.4), (R + 0.3, 32.5), (R + 0.3, 33.0), (R, 33.1), (R, 36.6)], 48, (cx, 0, 0), angle=25)
    k.turned(trim, [(R, 36.4), (R + 0.6, 36.7), (R + 0.7, 37.2), (R + 1.4, 37.5), (R + 1.5, 38.0), (R + 0.2, 38.3), (R - 0.6, 38.4)], 48, (cx, 0, 0), angle=25)
    for i in range(72):
        G = around(TAU * i / 72, R + 0.75, 0, cx, 0)
        k.box(trim, (0.7, 0.45, 0.8), (0, 36.9, 0.1), G)
    for i in range(48):     # (the little upright tiles along its edge)
        k.box(trim, (0.55, 0.7, 0.3), (0, 38.2, 0), around(TAU * i / 48, R + 1.0, 0, cx, 0))
    rings = [(R - 0.6, 38.4), (R - 0.6, 39.6), (R - 1.6, 39.7), (R - 1.6, 40.8), (R - 2.6, 40.9), (R - 2.6, 41.9), (R - 3.4, 42.0)]
    k.turned(stone, rings, 48, (cx, 0, 0), angle=25)
    bowl = [(18.2 * math.cos(t), 42.0 + 9.2 * math.sin(t)) for t in [math.radians(a) for a in (0, 10, 21, 33, 46, 60, 74)]]
    k.turned(lead, bowl, 48, (cx, 0, 0), angle=40)
    for i in range(32):
        a = TAU * i / 32
        k.pipe(stone, [(cx + math.cos(a) * (q + 0.05), y + 0.05, math.sin(a) * (q + 0.05)) for q, y in bowl], 0.14, 3, caps=False)
    k.turned(stone, [(5.4, 50.6), (5.4, 51.4), (4.6, 51.5), (4.4, 52.0), (0.6, 53.6)], 24, (cx, 0, 0), angle=30)
    for i in range(20):
        G = around(TAU * i / 20, 5.1, 0, cx, 0)
        k.box(dark, (0.12, 1.4, 0.12), (0, 51.4, 0), G)
    k.pipe(dark, [around(TAU * i / 20, 5.1, 52.7, cx, 0)(0, 0, 0) for i in range(21)], 0.07, 4)
    k.turned(gold, [(0.5, 53.4), (0.9, 54.2), (0.5, 55.0), (0.1, 55.4), (0.07, 58.6)], 8, (cx, 0, 0))
    k.box(gold, (0.14, 0.16, 1.8), (cx, 57.4, 0))
    # two lesser domes either side of the porch
    for e in (-1, 1):
        c, q = (-5.0, 0, e * 26.4), 8.6
        k.turned(stone, [(q + 0.8, -4), (q + 0.8, 5), (q + 0.8, 15.4), (q + 1.3, 15.8), (q + 1.3, 16.4), (q, 16.6), (q, 19.0), (q, 21.6), (q + 0.8, 22.0), (q + 0.9, 22.6), (q - 0.3, 22.9), (q - 0.3, 23.5), (q - 1.0, 23.6)], 28, c, angle=25)
        k.turned(lead, [((q - 1.0) * math.cos(t), 23.6 + 4.4 * math.sin(t)) for t in [math.radians(a) for a in (0, 15, 32, 50, 70)]] + [(0.3, 28.2)], 28, c, angle=40)
        for i in range(16):
            a = TAU * i / 16
            k.pipe(stone, [(c[0] + math.cos(a) * (q - 0.95) * math.cos(t), 23.65 + 4.4 * math.sin(t), c[2] + math.sin(a) * (q - 0.95) * math.cos(t)) for t in [math.radians(b) for b in (0, 25, 48, 72)]], 0.1, 3, caps=False)
        k.turned(gold, [(0.7, 27.9), (0.8, 28.8), (0.2, 29.6), (0.06, 31.6)], 8, c)
        k.box(gold, (0.1, 0.12, 1.0), (c[0], 31.0, c[2]))
    # --- the arms: Doric columns two deep on a curve, a frieze of blocks, a terrace over them
    def curve(t, d):
        """A spot on the arm's front line ( 0 by the porch, 1 at its end ), d m back from it."""
        a = t * math.pi / 2
        x, z = 60 - 50.5 * math.cos(a), 22 + 43.5 * math.sin(a)
        nx, nz = -math.cos(a) / 50.5, math.sin(a) / 43.5
        l = math.hypot(nx, nz)
        return x + nx / l * d, z + nz / l * d, nx / l, nz / l

    fine = [curve(i / 200, 0) for i in range(201)]
    run = [0]
    for a, b in zip(fine, fine[1:]):
        run.append(run[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

    def even(n):
        out, j = [], 0
        for i in range(n + 1):
            want = run[-1] * i / n
            while j < 199 and run[j + 1] < want:
                j += 1
            out.append((j + (want - run[j]) / (run[j + 1] - run[j])) / 200)
        return out

    for e in (-1, 1):
        def at(t, d, y):
            x, z, _, _ = curve(t, d)
            return x, y, e * z
        many = even(40)
        for prof, m in (([(-1.5, -7), (-1.5, 0.0), (-0.9, 0.0), (-0.9, 0.35), (-0.3, 0.35), (-0.3, 0.7), (7.6, 0.7)], floor),
                        ([(7.6, 0.7), (7.6, 4.0), (7.6, 9.4)], stone),
                        ([(1.9, 9.0), (0.1, 9.0), (0.1, 9.9), (0.0, 10.0), (0.0, 11.1), (-0.8, 11.3), (-0.9, 11.8), (0.3, 12.0), (0.3, 12.9), (6.0, 12.9), (6.0, 15.4), (5.4, 15.6), (5.4, 16.1), (12.0, 16.2)], stone),
                        ([(7.6, 9.1), (1.9, 9.1)], stone),
                        ([(12.0, 16.2), (12.0, 8), (12.0, 0), (12.0, -8)], grey)):
            k.grid(m, [[at(t, d, y) for t in many] for d, y in prof], angle=25)
        for i, t in enumerate(even(19)):
            for d in (1.0, 4.2):
                x, y, z = at(t, d, 0)
                k.turned(grey if i % 3 else stone, [(0.62, 0.7), (0.61, 3.4), (0.5, 8.3), (0.74, 8.6)], 10 if d < 2 else 7, (x, 0, z), angle=50)
                _, _, nx, nz = curve(t, d)
                G = facing(x, z, -nx, -e * nz)
                k.box(stone, (1.5, 0.45, 1.5), (0, 8.6, 0), G)
        for t in even(76):
            x, _, z = at(t, 0, 0)
            _, _, nx, nz = curve(t, 0)
            k.box(trim, (0.55, 0.95, 0.24), (0, 10.05, 0.08), facing(x, z, -nx, -e * nz))
        for i, t in enumerate(even(19)[:-1]):
            t = min(1, t + 0.5 / 19)
            x, _, z = at(t, 7.6, 0)
            _, _, nx, nz = curve(t, 0)
            G = facing(x, z, -nx, -e * nz)
            pane(k, trim, dark, off(G, 0.03), 0, 0.8 if i % 2 else 1.8, 0.9, 3.4 if i % 2 else 1.7, 0.25, 0, False)
            pane(k, trim, dark, off(G, 0.03), 0, 6.2, 0.7, 1.4, 0.2, 0, False)
        # its end: a plain square house with a niche
        x0, x1, z0, z1 = 60, 70, 64.6, 77.4
        cube(k, stone, x0, x1, *sorted((e * z0, e * z1)), -7, 12.9, 4)
        for nm, G, h in onto(x0, x1, *sorted((e * z0, e * z1))):
            for s in (-h + 0.8, h - 0.8):
                k.box(trim, (1.4, 9.0, 0.3), (s, 0.4, 0.1), G)
            ledge(k, trim, G, -h - 0.1, h + 0.1, 9.0, 0.9, 0, 0.25)
            ledge(k, trim, G, -h - 0.9, h + 0.9, 11.2, 0.7, 0, 0.9)
            bowed(k, dark, trim, G, 0, 1.0, 6.4, 1.4, 0.3, False, 8)
        k.box(trim, (2.6, 1.4, 5.0), ((x0 + x1) / 2, 12.9, e * (z0 + z1) / 2))
    # --- the two kings on horseback in the square
    for e, turn in ((-1, 0), (1, 0)):
        x, z = 54.0, e * 27.0
        k.turned(floor, [(5.2, -4), (5.2, 0.3), (4.6, 0.3), (4.6, 0.7), (0.1, 0.7)], 24, (x, 0, z), angle=25)
        k.box(trim, (5.4, 0.8, 3.2), (x, 0.7, z))
        k.box(trim, (4.6, 3.0, 2.4), (x, 1.5, z))
        k.box(trim, (5.2, 0.5, 2.9), (x, 4.5, z))
        horse(k, bronze, (x, 5.0, z), 5.4, turn, True, 0.0, 420)
        for i in range(16):
            G = around(TAU * i / 16, 4.8, 0, x, z)
            k.box(dark, (0.12, 1.1, 0.12), (0, 0.4, 0), G)
        k.pipe(dark, [around(TAU * i / 16, 4.8, 1.2, x, z)(0, 0, 0) for i in range(17)], 0.05, 4)
    return k.node("san-francesco-di-paola", 9.0, 0.42, 12)


# ------------------------------------------------------------------------ the Royal Palace
def palazzo_reale():
    # Its long front ( +x ) faces the church over the square: arches with eight kings below, two rows of windows in warm brick and dark stone, a clock.
    k = Kit()
    brick, stone = mat("pr_brick", 0xD39A72, 0.93), mat("pr_stone", 0x7F7A74, 0.94)
    light, white = mat("pr_light", 0x9B958C, 0.92), mat("pr_white", 0xDAD6CE, 0.88)
    tile, dark = mat("pr_tile", 0xA98468, 0.93), mat("pr_dark", 0x2B3036, 0.35, 0.25)
    shade, bell, iron = mat("pr_shade", 0x4A4540, 0.95), mat("pr_bell", 0x4C5348, 0.55, 0.4), mat("pr_iron", 0x4F6A5E, 0.7, 0.25)
    whole = k.mark()
    X, Z0, Z1 = 116.0, -68.4, 68.8
    H = (Z1 - Z0) / 2
    F = facing(X, (Z0 + Z1) / 2, 1, 0)
    n = 21
    gap = 2 * H / n
    for i in range(n):
        s = -H + gap * (i + 0.5)
        a, b = s - gap / 2, s + gap / 2
        niche = i % 2 == 0 and i != 10
        k.arch(light, F, a, b, -5, 10.4, s, 2.05, 5.4, -5, 0.9 if niche else 2.6, 8, (0.45, 0.14), brick if niche else shade, inside=stone)
        if niche:
            k.box(white, (2.2, 1.6, 1.4), (s, -1, 0.0), F)
            statue(k, white, F(s, 0.6, 0.0), 4.8, 0, triangles=260)
        elif i != 10:
            k.poly(dark, F(s - 1.5, 0, -2.5), F(s + 1.5, 0, -2.5), F(s + 1.5, 4.6, -2.5), F(s - 1.5, 4.6, -2.5))
        flat(k, stone, F, a, -1, 10.4, 1.1, 0.34)
        for (y0, y1, wy, wh, ww), head in (((12.6, 20.6, 13.6, 4.4, 1.05), 2 if i % 2 else 1), ((22.2, 30.0, 23.2, 3.6, 1.0), 2)):
            wall(k, brick, F, a, b, y0 - 0.6, y1 + 0.4, 0, 3.4)
            flat(k, stone, F, a, y0, y1, 0.9, 0.3)
            window(k, stone, dark, F, s, wy, ww if i % 2 else ww * 0.85, wh if i % 2 else wh * 0.86, head, 0, 0.26)
            for e in (-1, 1):
                k.box(white, (0.09, wh * 0.86, 0.08), (s + e * ww * 0.45, wy, 0.1), F)
            k.box(white, (ww * 1.8, 0.1, 0.08), (s, wy + wh * 0.55, 0.1), F)
    for y0, y1 in ((-1, 10.4), (12.6, 20.6), (22.2, 30.0)):
        flat(k, stone, F, H, y0, y1, 1.1, 0.34)
    for y, h, d in ((10.4, 0.8, 0.35), (11.2, 0.7, 0.9), (20.6, 0.6, 0.35), (21.2, 0.6, 0.8), (30.0, 0.7, 0.35), (30.7, 0.8, 1.3)):
        ledge(k, stone, F, -H - 0.3, H + 0.3, y, h, 0, d)
    for y, step in ((11.9, 1.7), (21.8, 1.9)):
        rail(k, iron, F, -H, H, y, 0.95, 0.7, step)
    # the gate: two pairs of dark columns either side, a balcony on them, the arms over it
    for e in (-1, 1):
        for q in (3.0, 4.6):
            giant(k, stone, F, e * q, 1.5, 0, 9.4, 0.5, 12)
        k.box(stone, (3.4, 6, 2.6), (e * 3.8, -6, 1.2), F)
    k.box(stone, (12.0, 1.1, 3.0), (0, 9.4, 1.0), F)
    k.box(stone, (12.8, 0.5, 3.6), (0, 10.5, 1.0), F)
    rail(k, iron, F, -6.2, 6.2, 11.0, 1.2, 2.6, 0.8)
    k.relief(white, off(F, 0.3), -2.0, 2.0, 18.9, 22.6, 14, 10, lambda s, y: 0.7 * max(0, 1 - (s / 2.0) ** 2 - ((y - 20.7) / 1.9) ** 2) ** 0.5 + 0.08 * math.sin(s * 7) * math.cos(y * 6))
    for s in (-6.4, -3.6, 3.6, 6.4):
        k.relief(white, off(F, 0.3), s - 0.8, s + 0.8, 19.4, 21.2, 8, 6, lambda q, y, s=s: 0.4 * max(0, 1 - ((q - s) / 0.8) ** 2 - ((y - 20.3) / 0.9) ** 2) ** 0.5)
    # --- the front range's tiled roof, and the clock with its bells
    slated(k, tile, 92.4, X + 0.9, Z0 - 0.8, Z1 + 0.8, 31.5, 36.6, 8, "z")
    C = facing(X - 3.4, 0.2, 1, 0)
    k.box(stone, (6.4, 1.4, 4.0), (0, 32.4, 0), C)
    k.box(brick, (4.4, 5.0, 3.2), (0, 33.8, 0), C)
    clockface(k, white, stone, dark, off(C, 1.62), 36.4, 1.6, 0.1)
    for e in (-1, 1):
        k.box(stone, (0.7, 5.0, 3.5), (e * 2.2, 33.8, 0), C)
        k.add(stone, [C(e * 2.5, 33.8, 1.4), C(e * 4.4, 33.8, 1.4), C(e * 2.5, 36.6, 1.4), C(e * 2.5, 33.8, -1.4), C(e * 4.4, 33.8, -1.4), C(e * 2.5, 36.6, -1.4)], [(0, 1, 2), (3, 4, 5), (1, 4, 5, 2)], 20)
    k.box(stone, (5.6, 0.6, 4.4), (0, 38.8, 0), C)
    for y0, y1, w in ((39.4, 43.0, 1.8), (43.6, 46.4, 1.35)):
        for d in (0.9, -0.9):
            k.arch(stone, off(C, d), -w, w, y0, y1, 0, w * 0.5, mix(y0, y1, 0.55), y0 + 0.4, 0.5, 6)
        for e in (-1, 1):
            k.poly(stone, C(e * w, y0, 0.9), C(e * w, y1, 0.9), C(e * w, y1, -0.9), C(e * w, y0, -0.9))
        k.box(stone, (2 * w + 0.8, 0.5, 2.6), (0, y1, 0), C)
        k.turned(bell, [(0.62 * w / 1.8, y0 + 1.1), (0.45 * w / 1.8, y0 + 1.5), (0.36 * w / 1.8, y0 + 2.0), (0.06, y0 + 2.2)], 8, C(0, 0, 0), angle=50)
    k.poly(stone, C(-1.7, 46.9, 1.2), C(1.7, 46.9, 1.2), C(0, 48.2, 1.2))
    for e in (-1, 1):
        k.poly(stone, C(e * 1.7, 46.9, 1.2), C(0, 48.2, 1.2), C(0, 48.2, -1.2), C(e * 1.7, 46.9, -1.2))
    # --- the rest of it, plainer: brick walls, dark bands and frames, to its garden front over the harbour
    def range_(x0, x1, z0, z1, top, faces, step=6.6):
        for nm, G, h in onto(x0, x1, z0, z1):
            if nm not in faces:
                continue
            wall(k, brick, G, -h, h, 10.6, top, 0, 5)
            wall(k, light, G, -h, h, -9, 10.6, 0.15, 5)
            for y, hh, d in ((10.4, 0.8, 0.6), (20.6, 0.7, 0.45), (top - 0.6, 0.9, 1.0)):
                ledge(k, stone, G, -h - d, h + d, y, hh, 0, d)
            for s in spread(-h, h, step):
                bowed(k, shade, stone, off(G, 0.16), s, 0.6, 6.4, 1.5, 0.3, False, 6)
                for y, w, hh in ((13.4, 0.95, 3.8), (23.0, 0.9, 3.0)):
                    pane(k, stone, dark, G, s, y, w, hh, 0.26)
                    k.box(stone, (2 * w + 1.0, 0.24, 0.5), (s, y + hh + 0.5, 0.2), G)
                    k.box(white, (0.09, hh, 0.06), (s, y, 0.08), G)
            for s in [-h] + [(a + b) / 2 for a, b in zip(spread(-h, h, step), spread(-h, h, step)[1:])] + [h]:
                k.box(stone, (0.8, top - 11, 0.24), (s, 11, 0.06), G)

    names = {(1, 0): None, (-1, 0): None, (0, 1): None, (0, -1): None}
    for nm, G, _ in onto(-1, 1, -1, 1):
        p, q = G(0, 0, 0), G(0, 0, 1)
        names[(round(q[0] - p[0]), round(q[2] - p[2]))] = nm
    west, east, right, left = names[(1, 0)], names[(-1, 0)], names[(0, 1)], names[(0, -1)]
    range_(93.4, X, Z0, Z1, 31.0, (right, left))
    range_(93.4, X, 46, Z1, 31.0, (east,))
    range_(93.4, X, Z0, -48.4, 31.0, (east,))
    range_(23, 93.4, -48.6, 50, 28.0, (right, east, left))
    range_(-87, 23, -48.6, 10, 28.0, (right, left))
    range_(-116, -87, -69, 10, 28.0, (right, left, east, west))
    for x0, x1, z0, z1, y in ((23, 93.4, -48.6, 50, 28.4), (-87, 23, -48.6, 10, 28.4), (-116, -87, -69, 10, 28.4)):
        g = 6.5
        a, b = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(x0 + g, z0 + g), (x1 - g, z0 + g), (x1 - g, z1 - g), (x0 + g, z1 - g)]
        c = [(x0 + 2 * g, z0 + 2 * g), (x1 - 2 * g, z0 + 2 * g), (x1 - 2 * g, z1 - 2 * g), (x0 + 2 * g, z1 - 2 * g)]
        k.grid(tile, [[(p, y, q) for p, q in a], [(p, y + 2.8, q) for p, q in b], [(p, y - 0.2, q) for p, q in c]], True, 12)
        k.poly(light, *[(p, y - 0.1, q) for p, q in c])
    k.bent(whole, lambda x, y, z: (x - X, y, z))      # (its middle in the game is its front's, where the square's level counts)
    return k.node("palazzo-reale-naples", 5.0, 0.45, 10)


# ------------------------------------------------------------------------ the Castel dell'Ovo
def castel_ovo():
    # On its own rock in the bay, joined to the shore at its north end ( +x ); the open sea is to the west ( -z ).
    k = Kit()
    rnd = random.Random(8)
    tuff, warm, worn = mat("co_tuff", 0xBB9D66, 0.96), mat("co_warm", 0xA98B58, 0.96), mat("co_worn", 0xCDB27C, 0.95)
    rock, dark, cap = mat("co_rock", 0x8E7A56, 0.97), mat("co_dark", 0x2C2A28, 0.8), mat("co_cap", 0xAFA184, 0.94)
    pale, red = mat("co_pale", 0xE2DACA, 0.92), mat("co_red", 0xA9694A, 0.92)
    low = [(106, 15), (99, 23.5), (84, 14), (74, 24), (52, 27.5), (0, 27), (-29, 24), (-56, 19.5), (-81, 9), (-83, 21.5), (-106.5, 21.5), (-106.5, -1), (-70, -8), (-27, -9), (-9, -12), (8, -18), (15, -24), (28, -26.5), (50, -24.5), (67, -20.5), (83, -26), (99, -23.5), (103, -17), (97, 3)]
    # the rock and the lower walls that rise out of the sea: dressed stone at the north end, a cliff along the rest
    north = [p for p in low if p[0] > 48]
    rest = [p for p in low if p[0] < 55]
    prism(k, warm, [(106, 15), (99, 23.5), (84, 14), (74, 24), (50, 27), (50, -24.5), (67, -20.5), (83, -26), (99, -23.5), (103, -17), (97, 3)], -6, 17, 2.4, 4.2, 0.12, 2, cap)
    prism(k, tuff, rest + [(56, -24), (56, 27)][:0], -6, 20, 4.0, 4.6, 1.5, 3, cap)
    for G, h in edges(inward([(106, 15), (99, 23.5), (84, 14), (74, 24), (50, 27), (50, -24.5), (67, -20.5), (83, -26), (99, -23.5), (103, -17), (97, 3)], 2.4)):
        p, q = G(0, 0, 0), G(0, 0, 1)
        if q[0] - p[0] < -0.9:
            continue
        battled(k, warm, G, h, 16.8, 1.1, 1.5, 0.9, 0.9)
        ledge(k, worn, G, -h, h, 13.6, 0.5, -0.1, 0.55)
        for s in spread(-h, h, 7.5):
            if h > 4 and rnd.random() < 0.8:
                pane(k, worn, dark, off(G, 0.55), s, 8.6 + rnd.uniform(-1, 1), 0.5, 1.2, 0.2, 0, False)
    # --- the great blocks over it, their faces leaning back, gun ports in a row under the top
    def bulk(ring, y0, y1, lean, m, seed, ports=0, rough=0.25):
        top = prism(k, m, ring, y0, y1, lean, 4.6, rough, seed)
        k.poly(cap, *[(x, y1 - 1.0, z) for x, z in inward(top, 0.7)])
        k.grid(m, [[(x, y1, z) for x, z in top], [(x, y1, z) for x, z in inward(top, 0.8)], [(x, y1 - 1.1, z) for x, z in inward(top, 0.8)]], True, 20)
        for G, h in edges(inward(ring, lean * 0.9)):
            if h < 3:
                continue
            for s in spread(-h + 1.5, h - 1.5, 6.4):
                if ports and rnd.random() < ports:
                    y = y1 - 3.4
                    k.poly(dark, G(s - 0.8, y, 0.35), G(s + 0.8, y, 0.35), G(s + 0.8, y + 1.5, 0.35), G(s, y + 1.9, 0.35), G(s - 0.8, y + 1.5, 0.35))
                    k.grid(worn, [[G(s + a * 0.9, y + b, 0.4) for a, b in q] for q in (((-1, 0), (-1, 1.6), (0, 2.1), (1, 1.6), (1, 0)), ((-1.35, 0), (-1.35, 1.8), (0, 2.6), (1.35, 1.8), (1.35, 0)))], angle=30)
            for y in (y0 + 6, y0 + 12):
                for s in spread(-h + 2, h - 2, 9.0):
                    if y < y1 - 6 and rnd.random() < 0.55:
                        d = lean * (0.9 - (y - y0) / (y1 - y0)) + 0.35
                        pane(k, worn, dark, off(G, d), s + rnd.uniform(-1.5, 1.5), y + rnd.uniform(-1, 1), 0.5, 1.3, 0.2, 0, False)
        return top

    bulk([(76, 9), (68, 19), (46, 22), (8, 22), (6, -14), (20, -21), (48, -20.5), (68, -15), (77, -14)], 15, 41, 3.4, tuff, 11, 0.75)
    bulk([(12, 22), (-28, 19), (-58, 14.5), (-60, -5.5), (-26, -6), (-6, -9), (12, -15)], 17, 35, 2.0, warm, 12, 0.5, 0.5)
    bulk([(-56, 14), (-80, 6), (-82, 17), (-101, 17), (-102, 1), (-70, -5), (-56, -6)], 17, 33, 2.0, tuff, 13, 0.4, 0.5)
    # its towers: the Master Tower by the gate, the Norman one at the seaward end, and the houses on its terraces
    bulk([(74, 6), (74, 17), (62, 18.5), (61, 6)], 34, 48, 0.8, warm, 14, 0, 0.1)
    bulk([(-88, 15), (-101, 15.5), (-101, 2.5), (-88, 2.5)], 28, 40, 0.8, warm, 15, 0, 0.1)
    for ring, y in (([(74, 6), (74, 17), (62, 18.5), (61, 6)], 48), ([(-88, 15), (-101, 15.5), (-101, 2.5), (-88, 2.5)], 40)):
        for G, h in edges(inward(ring, 0.8)):
            battled(k, tuff, G, h, y - 0.2, 1.1, 1.5, 1.0, 0.8)
            ledge(k, worn, G, -h, h, y - 1.4, 0.5, -0.1, 0.4)
            for s in (-h * 0.45, h * 0.45):
                pane(k, worn, dark, off(G, 0.12), s, y - 6.4, 0.6, 1.8, 0.25, 0, False)
    for x0, x1, z0, z1, y0, y1, m in ((14, 40, -8, 8, 39, 45.5, tuff), (42, 58, -14, 0, 39, 44, worn), (-20, 6, -3, 8, 33, 40.5, pale), (-46, -24, 0, 11, 33, 38.5, tuff), (-78, -62, -1, 7, 31, 37, worn), (-4, 8, 12, 19, 33, 38.6, warm)):
        cube(k, m, x0, x1, z0, z1, y0, y1, 4.5)
        for nm, G, h in onto(x0, x1, z0, z1):
            for s in spread(-h, h, 4.4):
                pane(k, cap, dark, G, s, y1 - 3.4, 0.6, 1.5, 0.18, 0, False)
            ledge(k, cap, G, -h - 0.2, h + 0.2, y1 - 0.3, 0.5, 0, 0.3)
    # the gate by the causeway, under two square towers
    G = facing(100.6, 6.6, 0.82, -0.57)
    bowed(k, dark, worn, off(G, 0.7), 0, -1, 6.4, 1.9, 0.5, False, 8)
    # rocks round its feet on the sea's side
    for i in range(60):
        x = rnd.uniform(-118, 104)
        ring = [z for (a, z), (b, w) in zip(low, low[1:] + low[:1]) if min(a, b) - 6 <= x <= max(a, b) + 6 and z < 6]
        z = min(ring) - rnd.uniform(0, 5) if ring else rnd.uniform(-8, 14)
        s = rnd.uniform(1.4, 3.8)
        k.ball((rock, cap)[i % 3 == 0], s, (x, -0.6 + rnd.uniform(-0.8, 0.6), z), (1.3, rnd.uniform(0.5, 0.8), rnd.uniform(0.7, 1.2)), 6, 4, 25)
    # the mole that runs on out to sea
    k.box(rock, (30, 4.0, 10), (-120, -2.6, 9))
    k.box(warm, (24, 2.4, 1.0), (-118, 1.4, 5))
    return k.node("castel-dell-ovo", 9.0, 0.42, 12, broad=True)


BUILD = {"castel-nuovo": castel_nuovo, "san-francesco-di-paola": san_francesco, "palazzo-reale-naples": palazzo_reale, "castel-dell-ovo": castel_ovo}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
