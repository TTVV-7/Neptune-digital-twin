"""Zürich for City Drive, as europe.py: the Grossmünster's two towers, the Fraumünster's green needle, St Peter's great clock, the opera house.
  python europe_zurich.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bern import dial  # noqa: E402
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_frankfurt import pitched, quoins  # noqa: E402
from europe_halls import pane  # noqa: E402
from europe_monaco import arched  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_north import fence  # noqa: E402
from europe_turin import flatcol, order, teeth_row  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


def sides8(cx, cz, r):
    """The eight walls of an octagon: a frame and half a side for each."""
    a8, h = r * math.cos(math.pi / 8), r * math.sin(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        yield i, a, facing(cx + math.cos(a) * a8, cz + math.sin(a) * a8, math.cos(a), math.sin(a)), h


def rounded(k, trim, dark, F, s, y0, y1, w, d=0.0, t=0.22, bars=1, sill=True):
    """A round-headed window with its stone surround."""
    arched(k, trim, F, s, y0 - 0.05, y1 + t, w + t, d + 0.05, 8)
    arched(k, dark, F, s, y0, y1, w, d + 0.11, 8)
    for i in range(bars):
        q = s - w + 2 * w * (i + 1) / (bars + 1)
        upright(k, trim, F, q, y0, y1 - w * 0.4, 0.09, d + 0.1, d + 0.16)
    if sill:
        k.box(trim, (2 * w + 3 * t, 0.2, 0.34), (s, y0 - 0.2, d + 0.12), F)


# ------------------------------------------------------------------------ the Grossmünster
def grossmunster():
    # heading 307: x to the river, z to the north; the church's own middle line is at z -1.
    k = Kit()
    stone, trim, shade = mat("gm_stone", 0xA39A7E, 0.95), mat("gm_trim", 0xB4AB90, 0.93), mat("gm_shade", 0x625C4D, 0.97)
    grey, glass, tile = mat("gm_grey", 0x9A9C96, 0.9), mat("gm_glass", 0x3C4246, 0.35, 0.2), mat("gm_tile", 0x6A5A46, 0.92)
    tile2, dome, gold = mat("gm_tile2", 0x5C5A3A, 0.93), mat("gm_dome", 0x3F474B, 0.7, 0.1), mat("gm_gold", 0xD0A440, 0.4, 0.5)
    red, door = mat("gm_red", 0x8E2F28, 0.75), mat("gm_door", 0x4B4A3A, 0.6, 0.3)
    Z = -1.0
    A, B, C, D = 14.4, 24.4, 34.3, 43.2

    def strips(G, h, y0, y1, w=0.9, d=0.22):
        for s in (-h + w / 2, h - w / 2):
            upright(k, trim, G, s, y0, y1, w, 0, d)

    def teeth(G, s0, s1, y, d=0.0):
        """The row of small round arches under a cornice."""
        for q in spread(s0, s1, 0.85):
            k.box(trim, (0.3, 0.5, 0.3), (q, y, d + 0.1), G, 1.4)

    def string(G, h, y, out=0.35):
        k.cornice(trim, G, -h, h, [(0, y - 0.45), (out * 0.5, y - 0.2), (out, y), (out, y + 0.2), (0, y + 0.35)], True)

    # ---- the two towers.
    for cz in (Z - 9.2, Z + 9.2):
        for name, G, h in onto(20.0, 28.2, cz - 4.1, cz + 4.1):
            wall(k, stone, G, -h, h, 0, D, 0, 2.8)
            k.box(trim, (2 * h + 0.5, 1.0, 0.5), (0, 0, 0), G)
            strips(G, h, 1.0, B - 0.5)
            for y in (A, B, C):
                string(G, h, y, 0.3 if y < 20 else 0.42)
                teeth(G, -h + 1, h - 1, y - 1.0)
            rounded(k, trim, glass, G, 0, 5.2, 8.4, 0.5, bars=0)
            rounded(k, trim, glass, G, 0, 17.6, 20.8, 0.55, bars=0)
            # The bell storeys: corner piers in steps, a pointed window under a round arch, a small balustrade.
            for y0, y1, w, top in ((B, C, 1.45, 33.0), (C, D, 1.1, 41.4)):
                for s, q, d in ((-h + 0.55, 1.1, 0.42), (h - 0.55, 1.1, 0.42), (-h + 1.5, 0.5, 0.24), (h - 1.5, 0.5, 0.24)):
                    upright(k, trim, G, s, y0 + 0.3, y1 - 0.5, q, 0, d)
                arched(k, shade, G, 0, y0 + 1.0, top + 0.35, w + 0.5, 0.05, 9)
                k.grid(trim, [[G(math.cos(math.pi * i / 9) * (w + e), top + 0.35 - w - 0.5 + math.sin(math.pi * i / 9) * (w + e), f) for i in range(10)] for e, f in ((0.5, 0.06), (0.55, 0.4), (0.95, 0.4), (1.0, 0.0))], angle=30)
                for s in (-w - 0.72, w + 0.72):
                    k.pipe(trim, [G(s, y0 + 1.0, 0.2), G(s, top - w - 0.1, 0.2)], 0.2, 6)
                    k.box(trim, (0.6, 0.4, 0.6), (s, top - w - 0.3, 0.2), G)
                lancet(k, trim, glass, G, 0, y0 + 2.3, top - 0.3, w, 0.1, 0.22, 2)
                for q in range(int((top - y0 - 4.5) / 0.7)):
                    ledge(k, grey, G, -w + 0.1, w - 0.1, y0 + 2.6 + q * 0.7, 0.16, 0.12, 0.2)
                rail(k, trim, G, -w - 0.4, w + 0.4, y0 + 1.1, 1.2, 0.3, 0.5)
            k.cornice(trim, G, -h, h, [(0, D - 1.0), (0.4, D - 0.7), (0.9, D - 0.1), (0.9, D + 0.2), (0, D + 0.3)], True)
            teeth_row(k, trim, G, h, D - 1.2, 0.25, 0.8, 0.32, 0.5, 0.45)
            fence(k, trim, G, -h - 0.6, h + 0.6, D + 0.25, 1.35, 0.7, 0.62)
        for sx in (20.0, 28.2):
            for sz in (cz - 4.1, cz + 4.1):
                q = (sx + (0.5 if sx > 24 else -0.5), sz + (0.5 if sz > cz else -0.5))
                k.box(trim, (0.8, 1.9, 0.8), (q[0], D + 0.2, q[1]))
                crocket(k, trim, q[0], D + 1.9, q[1], 0.26, 1.9, 0)
        k.poly(shade, *[(x, D + 0.2, z) for x, z in ((20, cz - 4.1), (28.2, cz - 4.1), (28.2, cz + 4.1), (20, cz + 4.1))])
        # The crown: eight tall windows under steep gables, a dark ribbed cap, a gold star.
        cx, R = 24.1, 3.55
        for i, a, G, h in sides8(cx, cz, R):
            wall(k, grey, G, -h, h, D + 0.2, 54.4, 0, 2.6)
            lancet(k, trim, glass, G, 0, D + 1.8, 51.0, h * 0.62, 0.08, 0.2, 1, (46.6, 49.0))
            for e in (-1, 1):
                k.pipe(trim, [G(e * h * 0.98, 50.0, 0.12), G(e * h * 0.42, 52.4, 0.36), G(0, 55.2, 0.3)], 0.13, 4)
                for t in (0.25, 0.5, 0.75):
                    c = G(e * h * mix(0.9, 0.12, t), mix(50.6, 54.6, t), 0.34)
                    k.box(trim, (0.24, 0.24, 0.24), (c[0], c[1], c[2]))
            k.ball(trim, 0.2, G(0, 55.4, 0.3), segs=5, rings=4)
            u, v = math.cos(a + math.pi / 8), math.sin(a + math.pi / 8)
            k.box(grey, (0.62, 7.0, 0.62), (cx + u * (R + 0.1), D + 0.2, cz + v * (R + 0.1)))
            crocket(k, trim, cx + u * (R + 0.1), 50.0, cz + v * (R + 0.1), 0.27, 4.0, 2)
            k.pipe(dome, [(cx + math.cos(a + math.pi / 8) * r, y, cz + math.sin(a + math.pi / 8) * r) for r, y in ((3.3, 54.6), (3.05, 56.2), (2.3, 57.9), (1.2, 59.1), (0.4, 59.6))], 0.11, 4)
        k.turned(dome, [(3.75, 54.3), (3.75, 54.6), (3.3, 54.7), (3.05, 56.2), (2.3, 57.9), (1.2, 59.1), (0.4, 59.6)], 16, (cx, 0, cz), turn=math.pi / 8, angle=30)
        k.turned(gold, [(0.25, 59.5), (0.5, 60.0), (0.2, 60.4), (0.12, 61.0)], 8, (cx, 0, cz))
        k.ball(gold, 0.42, (cx, 61.2, cz), segs=8, rings=6)
        for i in range(8):
            a = TAU * i / 8
            k.pipe(gold, [(cx, 61.2, cz), (cx, 61.2 + math.sin(a) * 0.95, cz + math.cos(a) * 0.95)], [0.1, 0.02], 4)
        k.pipe(gold, [(cx, 61.2, cz), (cx, 62.6, cz)], 0.07, 4)
    # Charlemagne sits in a niche high on the southern tower, his crown and sword gilt.
    G = facing(24.1, Z - 9.2 - 4.1, 0, -1)
    arched(k, shade, G, 0, 21.2, 24.0, 1.0, 0.3, 8)
    k.box(trim, (2.4, 0.4, 1.0), (0, 20.8, 0.5), G)
    statue(k, trim, G(0, 21.2, 0.6), 2.5, 0, triangles=170)
    k.turned(gold, [(0.32, 23.6), (0.4, 24.0)], 7, G(0, 0, 0.6))
    # ---- the front between them: a tall traceried window, and the door nobody uses.
    W = facing(27.2, Z, 1, 0)
    wall(k, stone, W, -5.1, 5.1, 0, B, 0, 2.6)
    k.cornice(trim, W, -5.1, 5.1, [(0, B - 0.5), (0.3, B - 0.2), (0.6, B + 0.1), (0.6, B + 0.3), (0, B + 0.4)], False)
    string(W, 5.1, 9.6)
    lancet(k, trim, glass, W, 0, 11.4, 21.4, 1.75, 0.08, 0.42, 2, (14.2, 17.0))
    rounded(k, trim, glass, W, -3.2, 5.0, 7.8, 0.55, bars=0)
    rounded(k, trim, glass, W, 3.2, 5.0, 7.8, 0.55, bars=0)
    for j in range(4):
        w = 1.9 - j * 0.24
        arched(k, trim if j % 2 else shade, W, 0, 0, 5.6 - j * 0.24, w, 0.06 + j * 0.05, 9)
    arched(k, door, W, 0, 0, 4.6, 0.98, 0.3, 8)
    # ---- nave, aisles and choir: round-headed windows in threes, brown tiles gone green.
    a, b, c = -10.0, 20.0, -28.0
    N = 5
    for e in (-1, 1):
        G, U = facing((a + b) / 2, Z + e * 12.6, 0, e), facing((c + b) / 2, Z + e * 6.0, 0, e)
        h, hh = (b - a) / 2, (b - c) / 2
        wall(k, stone, G, -h, h, 0, 14.4, 0, 3.0)
        k.box(trim, (2 * h, 1.0, 0.5), (0, 0, 0), G)
        wall(k, stone, U, -hh, hh, 14.0, 23.6, 0, 3.0)
        for F2, w, y in ((G, h, 14.4), (U, hh, 23.6)):
            k.cornice(trim, F2, -w, w, [(0, y - 0.6), (0.3, y - 0.3), (0.55, y), (0.55, y + 0.2), (0, y + 0.3)], False)
            teeth(F2, -w + 0.4, w - 0.4, y - 1.2)
        ledge(k, trim, G, -h, h, 8.4, 0.3, 0, 0.25)
        for i in range(N + 1):
            s = mix(-h + 0.5, h - 0.5, i / N)
            upright(k, trim, G, s, 1.0, 13.2, 0.8, 0, 0.26)
        for i in range(N):
            s = mix(-h + 0.5, h - 0.5, (i + 0.5) / N)
            if not (e > 0 and i == 2):
                rounded(k, trim, glass, G, s, 3.6, 7.0, 0.85)
            for q in (-0.75, 0.75):
                rounded(k, trim, glass, G, s + q, 9.6, 12.4, 0.5, bars=0)
        for s in spread(-hh, hh, 5.2):
            for q in (-1.2, 1.2):
                rounded(k, trim, glass, U, s + q, 17.6, 21.6, 0.72)
            upright(k, trim, U, s + 2.6, 14.6, 22.4, 0.7, 0, 0.2)
        k.grid(tile, [[(x, y, Z + e * z) for x in (a, 0, 10, b)] for y, z in ((14.5, 13.3), (15.7, 9.6), (17.0, 6.0))], angle=20)
        # The choir's own low sides.
        V = facing((c + a) / 2 + 2.0, Z + e * 8.6, 0, e)
        wall(k, stone, V, -7.0, 7.0, 0, 11.0, 0, 3.0)
        for s in (-4.6, 0, 4.6):
            rounded(k, trim, glass, V, s, 5.2, 9.0, 0.7)
        k.poly(tile, (c + 4, 11.0, Z + e * 9.2), (a, 11.0, Z + e * 9.2), (a, 14.4, Z + e * 6.0), (c + 4, 14.4, Z + e * 6.0))
        wall(k, stone, facing(c + 4.0, Z + e * 7.3, -1, 0), -1.4, 1.4, 0, 12.5, 0, 3)
        wall(k, stone, facing(a, Z + e * 10.6, -1, 0), -2.0, 2.0, 0, 15.8, 0, 3)
    for i in range(6):
        p, q = i / 6, (i + 1) / 6
        for e in (-1, 1):
            k.grid((tile, tile2, tile)[i % 3], [[(x, 23.7 + 5.8 * t, Z + e * 6.7 * (1 - t)) for x in (c - 0.4, -14, 0, 14, 26.6 - 4.6 * t)] for t in (p, q)], angle=20)
    k.poly(tile, (26.6, 23.7, Z - 6.7), (26.6, 23.7, Z + 6.7), (22.0, 29.5, Z))
    # The flat east end: three round windows' worth of light, a gable.
    E = facing(c, Z, -1, 0)
    wall(k, stone, E, -6.0, 6.0, 0, 23.6, 0, 3.0)
    k.poly(stone, E(-6.0, 23.6, 0), E(6.0, 23.6, 0), E(0, 29.2, 0))
    for s in (-3.4, 0, 3.4):
        rounded(k, trim, glass, E, s, 6.0, 11.6, 0.95)
        rounded(k, trim, glass, E, s, 15.0, 20.4, 0.95)
    string(E, 6.0, 13.2)
    # The red needle over the choir, a gilt crown round its foot.
    x = -23.5
    k.turned(red, [(1.3, 28.6), (1.3, 32.6), (1.7, 33.0), (1.5, 33.6)], 8, (x, 0, Z), turn=math.pi / 8, angle=20)
    for i, a8, G, h in sides8(x, Z, 1.3):
        arched(k, shade, G, 0, 29.6, 32.2, h * 0.6, 0.04, 6)
        for t in (-1, 1):
            k.pipe(gold, [G(t * h, 33.2, 0.3), G(0, 35.2, 0.2)], 0.09, 4)
        k.ball(gold, 0.15, G(0, 35.4, 0.2), segs=5, rings=4)
    k.turned(red, [(1.35, 33.4), (0.95, 37.0), (0.55, 44.0), (0.12, 54.6)], 8, (x, 0, Z), turn=math.pi / 8, angle=20)
    k.ball(gold, 0.3, (x, 54.8, Z), segs=7, rings=5)
    k.pipe(gold, [(x, 54.8, Z), (x, 56.4, Z)], 0.06, 4)
    # The north porch: a deep round arch in a carved frame, a bronze door.
    G = facing(4.6, Z + 12.6, 0, 1)
    k.box(trim, (8.4, 8.2, 1.6), (0, 0, 0.8), G)
    k.cornice(trim, facing(4.6, Z + 14.2, 0, 1), -4.2, 4.2, [(0, 7.6), (0.3, 7.8), (0.5, 8.2), (0, 8.5)], True)
    for j in range(4):
        w = 2.2 - j * 0.24
        arched(k, (shade, trim)[j % 2], G, 0, 0, 6.4 - j * 0.24, w, 1.62 + j * 0.05, 10)
    arched(k, door, G, 0, 0, 5.3, 1.24, 1.84, 9)
    for s in (-3.2, 3.2):
        for y in (0.6, 3.0, 5.2):
            k.box(stone, (1.1, 1.8, 0.16), (s, y, 1.66), G)
    return k.node("grossmunster", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Fraumünster
def fraumunster():
    # heading 91.25: x to the river, z to the south; its tower stands on the north side of the choir.
    k = Kit()
    stone, trim, shade = mat("fm_stone", 0xA7A08D, 0.95), mat("fm_trim", 0xBBB4A2, 0.93), mat("fm_shade", 0x605B50, 0.97)
    glass, tile, tile2 = mat("fm_glass", 0x394650, 0.35, 0.2), mat("fm_tile", 0x5E4A3E, 0.92), mat("fm_tile2", 0x6E5747, 0.92)
    copper, rib, gold = mat("fm_copper", 0x5FA38E, 0.7, 0.05), mat("fm_rib", 0x4B8776, 0.75, 0.05), mat("fm_gold", 0xD8B04C, 0.4, 0.5)
    black, door = mat("fm_black", 0x23303A, 0.6), mat("fm_door", 0x4B3324, 0.8)

    def string(G, h, y, out=0.35, ends=True):
        k.cornice(trim, G, -h, h, [(0, y - 0.4), (out * 0.5, y - 0.2), (out, y), (out, y + 0.18), (0, y + 0.3)], ends)

    # ---- the tower and its needle.
    x0, x1, z0, z1, Q = 12.2, 20.6, -14.6, -6.2, 46.6
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for name, G, h in onto(x0, x1, z0, z1):
        wall(k, stone, G, -h, h, 0, Q, 0, 2.8)
        k.box(trim, (2 * h + 0.5, 1.2, 0.5), (0, 0, 0), G)
        for y in (13.5, 24.0, 32.6):
            string(G, h, y)
        for s in (-h + 0.6, h - 0.6):
            upright(k, trim, G, s, 1.2, 41.6, 1.2, 0, 0.2)
        for y in (6.0, 17.6, 27.0):
            pane(k, trim, glass, G, 0, y, 0.28, 1.9, 0.18, 0, False)
        for s in (-1.35, 1.35):
            lancet(k, trim, glass, G, s, 34.2, 40.0, 0.85, 0.06, 0.24, 1)
        # A dial under a steep gable on every side.
        string(G, h, 41.8, 0.3)
        k.poly(stone, G(-h, Q, 0.02), G(h, Q, 0.02), G(0, Q + 6.6, 0.02))
        k.grid(trim, [[G(-h - 0.3, Q - 0.3, d), G(0, Q + 7.1, d), G(h + 0.3, Q - 0.3, d)] for d in (-0.3, 0.45)], angle=20)
        k.grid(trim, [[G(-h - 0.3, Q - 0.3, 0.45), G(0, Q + 7.1, 0.45), G(h + 0.3, Q - 0.3, 0.45)], [G(-h + 0.4, Q - 0.3, 0.45), G(0, Q + 6.3, 0.45), G(h - 0.4, Q - 0.3, 0.45)]], angle=20)
        k.grid(copper, [[G(-h, Q + 0.2, 0.3), G(0, Q + 7.1, 0.3), G(h, Q + 0.2, 0.3)], [G(-h * 0.7, Q + 2.4, -2.2), G(0, Q + 7.1, -2.8), G(h * 0.7, Q + 2.4, -2.2)]], angle=20)
        dial(k, G, black, gold, 45.4, 2.75, 0.12, 0, False)
        k.ball(gold, 0.28, G(0, Q + 7.6, 0.1), segs=7, rings=5)
        for s in (-h, h):
            c = G(s, 0, 0)
            k.box(copper, (0.5, 0.5, 1.6), (s * 1.02, Q - 0.4, 0.8), G, 0.7)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.turned(copper, [(0.55, Q - 0.2), (0.6, Q + 0.6), (0.1, Q + 3.2)], 6, (cx + sx * 3.9, 0, cz + sz * 3.9), angle=20)
            k.ball(gold, 0.18, (cx + sx * 3.9, Q + 3.4, cz + sz * 3.9), segs=6, rings=4)
    prof = [(4.5, Q - 0.2), (3.7, Q + 3.6), (2.75, Q + 8.0), (1.75, Q + 16.0), (0.85, Q + 24.6), (0.14, 78.0)]
    k.turned(copper, prof, 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(rib, [(cx + math.cos(a) * r, y, cz + math.sin(a) * r) for r, y in prof], 0.09, 4)
    k.ball(gold, 0.42, (cx, 78.2, cz), segs=8, rings=6)
    k.pipe(gold, [(cx, 78, cz), (cx, 80.4, cz)], 0.06, 4)
    k.poly(gold, (cx - 0.7, 79.7, cz), (cx + 0.9, 79.9, cz), (cx + 0.9, 80.3, cz), (cx - 0.7, 80.3, cz))
    # ---- the choir: a flat end with three tall lights ( Chagall's glass ), buttresses, a steep hip.
    Z = 0.6
    H = 21.8
    E = facing(30.2, Z, 1, 0)
    wall(k, stone, E, -7.6, 7.6, 0, H, 0, 3.0)
    for s, y in ((-3.6, 16.6), (0, 17.8), (3.6, 16.6)):
        lancet(k, trim, glass, E, s, 5.6, y, 0.78, 0.08, 0.34, 0)
    ledge(k, trim, E, -7.6, 7.6, 4.8, 0.35, 0, 0.3)
    for e in (-1, 1):
        S = facing(24.6, Z + e * 7.6, 0, e)
        wall(k, stone, S, -5.6, 5.6, 0, H, 0, 3.0)
        lancet(k, trim, glass, S, -e * -1.0, 7.0, 17.0, 0.8, 0.08, 0.34, 0)
        k.cornice(trim, S, -5.8, 5.6, [(0, H - 0.6), (0.3, H - 0.3), (0.6, H), (0.6, H + 0.2), (0, H + 0.3)], True)
        for F2, s in ((E, e * 6.9), (S, 4.9 * (-1 if S(1, 0, 0)[0] < S(0, 0, 0)[0] else 1))):
            for y0, y1, d in ((0, 8.0, 1.6), (8.0, 14.4, 1.1), (14.4, 18.4, 0.6)):
                k.box(stone, (1.5, y1 - y0, d), (s, y0, d / 2), F2)
                k.box(trim, (1.7, 0.3, d + 0.3), (s, y1 - 0.2, d / 2), F2)
    k.cornice(trim, E, -7.6, 7.6, [(0, H - 0.6), (0.3, H - 0.3), (0.6, H), (0.6, H + 0.2), (0, H + 0.3)], True)
    k.grid(tile, [[(x, H + 0.2, Z - 8.3) for x in (13, 22, 30.9)], [(x, 30.6, Z) for x in (13, 19, 24.6)]], angle=20)
    k.grid(tile, [[(x, 30.6, Z) for x in (13, 19, 24.6)], [(x, H + 0.2, Z + 8.3) for x in (13, 22, 30.9)]], angle=20)
    k.poly(tile2, (30.9, H + 0.2, Z - 8.3), (30.9, H + 0.2, Z + 8.3), (24.6, 30.6, Z))
    # ---- the transept: a gable either side with a tall window.
    a, b = 0.6, 12.2
    m, w = (a + b) / 2, (b - a) / 2
    for e in (-1, 1):
        G = facing(m, e * 13.8, 0, e)
        wall(k, stone, G, -w, w, 0, H, 0, 3.0)
        k.grid(stone, [[G(-w * (1 - t) + 2 * w * (1 - t) * i / 4, H + 8.4 * t, 0) for i in range(5)] for t in (0, 0.33, 0.66, 0.98)], angle=20)
        k.grid(trim, [[G(-w - 0.4, H - 0.3, d), G(0, H + 9.0, d), G(w + 0.4, H - 0.3, d)] for d in (-0.4, 0.4)], angle=20)
        k.grid(trim, [[G(-w - 0.4, H - 0.3, 0.4), G(0, H + 9.0, 0.4), G(w + 0.4, H - 0.3, 0.4)], [G(-w + 0.4, H - 0.3, 0.4), G(0, H + 8.1, 0.4), G(w - 0.4, H - 0.3, 0.4)]], angle=20)
        lancet(k, trim, glass, G, 0, 9.4, 21.6, 1.7, 0.08, 0.4, 2, (13.6, 17.0))
        ledge(k, trim, G, -w, w, 7.6, 0.35, 0, 0.35)
        k.poly(tile2, G(-4.2, 6.9, 0.05), G(4.2, 6.9, 0.05), G(3.9, 5.4, 2.2), G(-3.9, 5.4, 2.2)) if e < 0 else None
        if e < 0:
            k.box(trim, (7.8, 0.35, 0.35), (0, 5.1, 2.0), G)
            for s in (-3.6, 3.6):
                k.box(trim, (0.45, 5.1, 0.45), (s, 0, 2.0), G)
        k.poly(door, *ogive(G, 0, 0, 4.4, 1.35, 0.14, 5))
        k.grid(trim, [ogive(G, 0, 0, 4.4 + q, 1.35 + q, d, 5) for q, d in ((0, 0.14), (0, 0.4), (0.55, 0.4), (0.6, 0))], angle=30)
        for s in (-w + 0.5, w - 0.5):
            for y0, y1, d in ((0, 9.0, 1.3), (9.0, 17.0, 0.8)):
                k.box(stone, (1.2, y1 - y0, d), (s, y0, d / 2), G)
                k.box(trim, (1.4, 0.3, d + 0.3), (s, y1 - 0.2, d / 2), G)
        for x, sx in ((a, -1), (b, 1)):
            S = facing(x, e * 11.0, sx, 0)
            wall(k, stone, S, -2.8, 2.8, 0, H, 0, 3.0)
            k.cornice(trim, S, -2.8, 2.8, [(0, H - 0.5), (0.4, H - 0.1), (0.4, H + 0.2), (0, H + 0.3)], False)
    for x, sx in ((a, -1), (b, 1)):
        S = facing(x, 0, sx, 0)
        wall(k, stone, S, -8.2, 8.2, 10, H, 0, 3.0)
    pitched(k, tile, a - 0.5, b + 0.5, -13.6, 13.6, H + 0.1, H + 8.6, "z")
    # ---- the nave: aisles with pointed windows, small paired round lights above, the west front.
    n0, n1, M = -30.0, 0.6, -1.0
    h = (n1 - n0) / 2
    for e in (-1, 1):
        G, U = facing((n0 + n1) / 2, M + e * 10.8, 0, e), facing((n0 + n1) / 2, M + e * 5.8, 0, e)
        wall(k, stone, G, -h, h, 0, 9.4, 0, 3.0)
        wall(k, stone, U, -h, h, 11.0, 18.2, 0, 3.0)
        for F2, y in ((G, 9.4), (U, 18.2)):
            k.cornice(trim, F2, -h, h, [(0, y - 0.5), (0.3, y - 0.2), (0.5, y), (0.5, y + 0.2), (0, y + 0.3)], False)
        k.grid(tile, [[(x, y, M + e * z) for x in (n0, -20, -10, n1)] for y, z in ((9.4, 11.4), (12.6, 5.8))], angle=20)
        for i in range(6):
            s = mix(-h, h, (i + 0.5) / 6)
            lancet(k, trim, glass, G, s, 3.2, 7.9, 0.95, 0.07, 0.26, 1)
            for q in (-0.7, 0.7):
                rounded(k, trim, glass, U, s + q, 14.2, 16.9, 0.5, bars=0)
        for i in range(7):
            s = mix(-h + 0.4, h - 0.4, i / 6)
            for y0, y1, d in ((0, 5.0, 0.9), (5.0, 8.2, 0.5)):
                k.box(stone, (0.8, y1 - y0, d), (s, y0, d / 2), G)
                k.box(trim, (1.0, 0.25, d + 0.2), (s, y1 - 0.15, d / 2), G)
            upright(k, trim, U, s, 12.4, 17.6, 0.6, 0, 0.2)
    pitched(k, tile, n0 + 0.3, n1 + 2.0, M - 6.6, M + 6.6, 18.2, 24.6)
    W = facing(n0, M, -1, 0)
    wall(k, stone, W, -5.8, 5.8, 0, 18.2, 0, 3.0)
    k.grid(stone, [[W(-5.8 * (1 - t) + 11.6 * (1 - t) * i / 4, 18.2 + 6.0 * t, 0) for i in range(5)] for t in (0, 0.5, 0.98)], angle=20)
    k.grid(trim, [[W(-6.6, 17.9, d), W(0, 25.2, d), W(6.6, 17.9, d)] for d in (-0.5, 0.4)], angle=20)
    k.grid(trim, [[W(-6.6, 17.9, 0.4), W(0, 25.2, 0.4), W(6.6, 17.9, 0.4)], [W(-5.7, 17.9, 0.4), W(0, 24.3, 0.4), W(5.7, 17.9, 0.4)]], angle=20)
    lancet(k, trim, glass, W, 0, 8.6, 20.0, 2.3, 0.08, 0.4, 3, (12.2,))
    for e in (-1, 1):
        S = facing(n0, M + e * 8.3, -1, 0)
        k.poly(stone, *([S(-2.5, 0, 0), S(2.5, 0, 0)] + ([S(2.5, 9.4, 0), S(-2.5, 12.6, 0)] if S(1, 0, 0)[2] * e > S(0, 0, 0)[2] * e else [S(2.5, 12.6, 0), S(-2.5, 9.4, 0)])))
        lancet(k, trim, glass, S, 0, 3.4, 7.8, 0.8, 0.07, 0.26, 1)
        for y0, y1, d in ((0, 8.0, 1.5), (8.0, 15.0, 0.9)):
            k.box(stone, (1.1, y1 - y0, d), (e * 5.6, y0, d / 2), W)
            k.box(trim, (1.3, 0.3, d + 0.3), (e * 5.6, y1 - 0.2, d / 2), W)
        c = W(e * 5.6, 0, 0.3)
        crocket(k, trim, c[0], 15.0, c[2], 0.55, 7.0, 3)
    k.box(trim, (6.4, 7.0, 1.4), (0, 0, 0.7), W)
    k.poly(trim, W(-3.6, 7.0, 1.42), W(3.6, 7.0, 1.42), W(0, 9.4, 1.42))
    for j in range(4):
        q = 1.9 - j * 0.2
        k.poly((shade, trim)[j % 2], *ogive(W, 0, 0, 6.3 - j * 0.3, q, 1.44 + j * 0.05, 6))
    k.poly(door, *ogive(W, 0, 0, 5.1, 1.1, 1.66, 6))
    return k.node("fraumunster", 6.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ St Peter: the widest church clock in Europe
def peter():
    # heading 79.25: x to the river, z to the south; the tower stands over the old choir at x 12 to 22.
    k = Kit()
    stone, trim, shade = mat("sp_stone", 0xA89F87, 0.95), mat("sp_trim", 0xBDB49C, 0.93), mat("sp_shade", 0x5A564C, 0.97)
    wash, glass, tile = mat("sp_wash", 0xCBD9E3, 0.9), mat("sp_glass", 0x45525C, 0.3, 0.2), mat("sp_tile", 0x6B4F40, 0.92)
    tile2, copper, gold = mat("sp_tile2", 0x5B4336, 0.92), mat("sp_copper", 0x5E9884, 0.7, 0.05), mat("sp_gold", 0xDDB24A, 0.4, 0.5)
    black, white, door = mat("sp_black", 0x2B3036, 0.6), mat("sp_face", 0xC9C2AE, 0.85), mat("sp_door", 0x8C2B25, 0.7)
    Z, X0, X1 = 1.0, 12.0, 22.0
    Q = 46.8
    cx = (X0 + X1) / 2
    for name, G, h in onto(X0, X1, Z - 5.0, Z + 5.0):
        wall(k, stone, G, -h, h, 0, Q, 0, 2.6)
        k.box(trim, (2 * h + 0.6, 1.2, 0.6), (0, 0, 0), G)
        for y in (12.6, 27.4, 36.6):
            k.cornice(trim, G, -h, h, [(0, y - 0.4), (0.25, y - 0.2), (0.4, y), (0.4, y + 0.2), (0, y + 0.3)], True)
        rounded(k, trim, glass, G, 0, 30.2, 33.2, 0.5, bars=0)
        for y in (17.4, 6.0):
            rounded(k, trim, glass, G, 0, y, y + 2.4, 0.4, bars=0)
        # The dial, 8.7 m wide, a bell window in its middle.
        dial(k, G, black, gold, 41.7, 4.35, 0.16, 0, False)
        k.poly(white, *disc(G, 2.78, 0.2, 0, 41.7, 24))
        for s in (-0.62, 0.62):
            rounded(k, stone, shade, G, s, 39.6, 43.6, 0.46, 0.2, 0.14, 0, False)
        for i in range(60):
            if i % 5:
                a = TAU * i / 60
                k.poly(gold, *[G(math.cos(a + u) * r, 41.7 + math.sin(a + u) * r, 0.24) for r, u in ((4.1, -0.012), (4.22, -0.012), (4.22, 0.012), (4.1, 0.012))])
        for a, l in ((2.0, 3.9), (0.45, 2.9)):
            u, v = math.sin(a), math.cos(a)
            k.pipe(gold, [G(-u * 0.9, 41.7 - v * 0.9, 0.42), G(u * l, 41.7 + v * l, 0.42)], [0.17, 0.07], 4)
            k.poly(gold, *[G(u * l * 0.74 + math.cos(TAU * j / 8) * 0.42, 41.7 + v * l * 0.74 + math.sin(TAU * j / 8) * 0.42, 0.44) for j in range(8)])
        k.ball(gold, 0.26, G(0, 41.7, 0.42), segs=7, rings=5)
        k.cornice(trim, G, -h, h, [(0, Q - 0.6), (0.35, Q - 0.4), (0.8, Q), (0.8, Q + 0.25), (0, Q + 0.35)], True)
        # A dormer with its own cap on every slope.
        k.box(tile2, (1.5, 1.7, 1.6), (0, 48.6, -1.4), G)
        pane(k, trim, shade, G, 0, 48.9, 0.42, 1.0, 0.1, -0.6, False)
        k.poly(copper, G(-1.0, 50.2, -0.4), G(1.0, 50.2, -0.4), G(0, 51.8, -1.2))
        k.poly(copper, G(1.0, 50.2, -0.4), G(1.0, 50.2, -2.8), G(0, 51.8, -2.6), G(0, 51.8, -1.2))
        k.poly(copper, G(-1.0, 50.2, -2.8), G(-1.0, 50.2, -0.4), G(0, 51.8, -1.2), G(0, 51.8, -2.6))
        c = G(0, 52.0, -1.2)
        k.pipe(gold, [c, (c[0], 53.0, c[2])], 0.05, 4)
        k.ball(gold, 0.16, (c[0], 52.6, c[2]), segs=6, rings=4)
    r2 = math.sqrt(2)
    prof = [(5.9, Q + 0.1), (4.9, Q + 1.4), (3.9, Q + 3.4), (2.6, Q + 7.0), (1.35, Q + 11.4), (0.22, 62.2)]
    rows = [[(cx + math.cos(TAU * (i + 0.5) / 4) * r * r2, y, Z + math.sin(TAU * (i + 0.5) / 4) * r * r2) for i in range(4)] for r, y in prof]
    for i in range(4):
        k.grid(tile, [[mixed(r[i], r[(i + 1) % 4], t) for t in (0, 0.5, 1)] for r in rows], angle=25)
        k.pipe(copper, [r[i] for r in rows], 0.14, 4)
    k.turned(gold, [(0.12, 62.0), (0.2, 62.4)], 6, (cx, 0, Z))
    k.ball(gold, 0.52, (cx, 62.8, Z), segs=9, rings=7)
    k.pipe(gold, [(cx, 63, Z), (cx, 65.0, Z)], 0.06, 4)
    k.poly(gold, (cx, 64.2, Z), (cx, 64.2, Z + 1.3), (cx, 64.8, Z + 1.3), (cx, 64.8, Z))
    # ---- the church: pale blue walls, two rows of windows, stone corners, a big brown roof.
    a, b, w = -22.0, 12.0, 10.4
    h = (b - a) / 2
    H = 12.4
    for e in (-1, 1):
        G = facing((a + b) / 2, Z + e * w, 0, e)
        t = 1 if G(1, 0, 0)[0] > G(0, 0, 0)[0] else -1
        wall(k, wash, G, -h, h, 0, H, 0, 3.0)
        k.box(trim, (2 * h, 0.9, 0.3), (0, 0, 0), G)
        for s, q in ((-h, 1), (h, -1)):
            quoins(k, trim, G, s, 0.9, H - 0.6, q, 1.1, 0.62)
        k.cornice(trim, G, -h - 0.6, h + 0.6, [(0, H - 0.6), (0.25, H - 0.4), (0.6, H), (0.6, H + 0.2), (0, H + 0.3)], True)
        for i in range(6):
            s = mix(-h, h, (i + 0.5) / 6)
            rounded(k, trim, glass, G, s, 7.0, 11.2, 0.85, 0, 0.38, 1)
            if i != (1 if t > 0 else 4):
                k.poly(trim, *[G(s + math.cos(TAU * j / 16) * 1.15, 3.6 + math.sin(TAU * j / 16) * 1.45, 0.06) for j in range(16)])
                k.poly(glass, *[G(s + math.cos(TAU * j / 16) * 0.72, 3.6 + math.sin(TAU * j / 16) * 1.0, 0.1) for j in range(16)])
        # The porch: four stone posts under a swept green roof, a red door.
        s = mix(-h, h, (1.5 if t > 0 else 4.5) / 6)
        k.poly(door, G(s - 1.0, 0.4, 0.1), G(s + 1.0, 0.4, 0.1), G(s + 1.0, 3.6, 0.1), G(s - 1.0, 3.6, 0.1))
        k.box(trim, (4.6, 0.4, 3.6), (s, 0, 1.8), G)
        for u in (-1.8, 1.8):
            for d in (0.4, 3.1):
                c = G(s + u, 0, d)
                k.turned(trim, [(0.3, 0.4), (0.3, 1.2), (0.2, 1.4), (0.18, 4.2), (0.3, 4.5)], 8, (c[0], 0, c[2]))
        k.box(trim, (4.6, 0.4, 3.6), (s, 4.5, 1.7), G)
        k.grid(copper, [[G(s - u, y, d), G(s, y + 0.02, d + 0.02), G(s + u, y, d)] for u, y, d in ((2.6, 4.9, 3.8), (2.0, 5.4, 2.8), (1.5, 6.2, 1.4), (1.2, 6.8, 0.05))], angle=40)
        for u in (-1, 1):
            k.poly(copper, *[G(s + u * p, y, d) for p, y, d in ((2.6, 4.9, 3.8), (2.6, 4.9, 0.0), (1.2, 6.8, 0.05), (1.5, 6.2, 1.4), (2.0, 5.4, 2.8))])
        for i in range(5):
            p, q = i / 5, (i + 1) / 5
            k.grid((tile, tile2)[i % 2], [[(mix(x, x + (6.0 if x < a else 0), v), H + 0.2 + 8.6 * v, Z + e * (w + 0.8) * (1 - v)) for x in (a - 0.7, -8, 2, b)] for v in (p, q)], angle=20)
        for x in (-12, -2, 6):
            k.box(tile2, (1.2, 0.9, 1.4), (x, H + 3.2, Z + e * (w - 3.4)))
    W = facing(a, Z, -1, 0)
    wall(k, wash, W, -w, w, 0, H, 0, 3.0)
    k.cornice(trim, W, -w, w, [(0, H - 0.6), (0.25, H - 0.4), (0.6, H), (0.6, H + 0.2), (0, H + 0.3)], True)
    k.poly(tile, (a - 0.7, H + 0.2, Z - w - 0.8), (a - 0.7, H + 0.2, Z + w + 0.8), (a + 5.3, H + 8.8, Z))
    for s, q in ((-w, 1), (w, -1)):
        quoins(k, trim, W, s, 0.9, H - 0.6, q, 1.1, 0.62)
    for s in (-6.2, 0, 6.2):
        rounded(k, trim, glass, W, s, 7.0, 11.2, 0.85, 0, 0.38, 1)
    k.poly(door, W(-1.2, 0, 0.1), W(1.2, 0, 0.1), W(1.2, 3.8, 0.1), W(-1.2, 3.8, 0.1))
    E = facing(b, Z, 1, 0)
    for e in (-1, 1):
        wall(k, wash, facing(b, Z + e * 7.7, 1, 0), -2.7, 2.7, 0, H, 0, 3.0)
    k.poly(wash, E(-w, H, 0), E(w, H, 0), E(0, H + 8.6, 0))
    return k.node("st-peter-zurich", 6.0, 0.45, 12, broad=True)


def mixed(p, q, t):
    return tuple(mix(a, b, t) for a, b in zip(p, q))


# ------------------------------------------------------------------------ the opera house
def opera():
    # heading 334.25: x to the square, z to the right; porch at x 32, the fly tower at x -25 to -9.
    k = Kit()
    stone, trim, joint = mat("oz_stone", 0xD3BDA6, 0.93), mat("oz_trim", 0xE0CEB9, 0.9), mat("oz_joint", 0xB09A84, 0.95)
    foot, glass, roof = mat("oz_foot", 0x8C8C88, 0.9), mat("oz_glass", 0x47545C, 0.25, 0.25), mat("oz_roof", 0x454B50, 0.75, 0.1)
    iron, shade, gold = mat("oz_iron", 0x24272A, 0.6, 0.3), mat("oz_shade", 0x8F7D6B, 0.95), mat("oz_gold", 0xC79C45, 0.45, 0.5)
    red, blue = mat("oz_red", 0xB3342C, 0.8), mat("oz_blue", 0x4C7FB0, 0.8)
    P, S1, S2, T = 2.6, 8.4, 16.4, 17.8

    def block(G, h, ends=True, high=T):
        """A wall in three parts: a grey foot, a banded ground floor, a smooth storey under the big cornice."""
        wall(k, foot, G, -h, h, 0, P, 0.12, 3)
        wall(k, stone, G, -h, h, P, S2, 0, 3)
        ledge(k, trim, G, -h, h, P - 0.15, 0.3, 0, 0.3)
        for j in range(1, 8):
            ledge(k, joint, G, -h, h, P + j * 0.7, 0.07, 0, 0.012)
        k.cornice(trim, G, -h, h, [(0, S1 - 0.5), (0.25, S1 - 0.3), (0.45, S1), (0.45, S1 + 0.2), (0, S1 + 0.3)], ends)
        k.cornice(trim, G, -h, h, [(0, S2 - 1.2), (0.2, S2 - 1.1), (0.2, S2 - 0.8), (0.5, S2 - 0.6), (1.0, S2 - 0.2), (1.0, S2 + 0.1), (0, S2 + 0.2)], ends)
        teeth_row(k, trim, G, h - 0.2, S2 - 0.9, 0.42, 0.75, 0.3, 0.4, 0.5)
        if high > S2:
            rail(k, trim, G, -h - 0.3, h + 0.3, S2 + 0.2, high - S2 - 0.2, 0.4, 0.5)

    def bay(G, s, w=1.05, bust=True, low=True):
        """An arched window over an arched window; a bust in a round frame above."""
        if low:
            rounded(k, trim, glass, G, s, P + 0.9, 7.0, w * 0.8, 0, 0.34, 1)
        rounded(k, trim, glass, G, s, S1 + 0.9, S1 + 5.0, w, 0.02, 0.36, 1)
        k.box(trim, (0.5, 0.7, 0.4), (s, S1 + 4.8, 0.2), G, 1.3)
        rail(k, trim, G, s - w - 0.3, s + w + 0.3, S1 + 0.25, 0.7, 0.3, 0.42)
        if bust:
            k.grid(trim, [disc(G, r, d, s, S1 + 6.25, 14) for r, d in ((0.8, 0.0), (0.8, 0.2), (0.6, 0.2), (0.55, 0.04))], True, 30)
            k.poly(shade, *disc(G, 0.58, 0.05, s, S1 + 6.25, 14))
            k.ball(trim, 0.22, G(s, S1 + 6.4, 0.16), segs=7, rings=5)
            k.ball(trim, 0.3, G(s, S1 + 5.95, 0.12), (1.1, 0.7, 0.7), 7, 4)

    def group(x, y, z, tall, turn, wings=True):
        """Three figures on a block, the middle one with wings spread."""
        k.box(trim, (2.2, 0.7, 2.8), (x, y, z))
        statue(k, trim, (x, y + 0.7, z), tall, turn, wings, triangles=460 if wings else 200)
        for e in (-1, 1):
            statue(k, trim, (x + 0.2, y + 0.7, z + e * 1.0), tall * 0.55, turn, triangles=150)

    # ---- the front: two side bays, two pavilions with pediments, the loggia between.
    X, XC = 24.6, 28.6
    F0 = facing(X, 0, 1, 0)
    for e in (-1, 1):
        G = facing(X, e * 14.6, 1, 0)
        block(G, 3.3)
        bay(G, 0.0)
        for s in (-2.6, 2.6):
            flatcol(k, trim, G, s, S1 + 0.3, S2 - 1.2, 0.62)
        S = facing(21.4, e * 17.9, 0, e)
        block(S, 3.2)
        bay(S, 0)
        for s in (-2.5, 2.5):
            flatcol(k, trim, S, s, S1 + 0.3, S2 - 1.2, 0.62)
        for x, z in ((X, e * 17.6),):
            group(x - 0.4, T, z, 2.2, 0, False)
        # A pavilion.
        for G, h in ((facing(XC, e * 8.9, 1, 0), 2.5), (facing((X + XC) / 2, e * 11.4, 0, e), 2.0)):
            block(G, h, True, S2)
            if h > 2.2:
                bay(G, 0, 1.15)
                for s in (-1.95, 1.95):
                    flatcol(k, trim, G, s, S1 + 0.3, S2 - 1.2, 0.72, 0.34)
                k.poly(shade, G(-h - 0.7, S2 + 0.2, 0.5), G(h + 0.7, S2 + 0.2, 0.5), G(0, S2 + 2.3, 0.5))
                k.grid(trim, [[G(-h - 1.0, S2 + 0.1, d), G(0, S2 + 2.6, d), G(h + 1.0, S2 + 0.1, d)] for d in (-1.2, 1.0)], angle=20)
                k.grid(trim, [[G(-h - 1.0, S2 + 0.1, 1.0), G(0, S2 + 2.6, 1.0), G(h + 1.0, S2 + 0.1, 1.0)], [G(-h + 0.2, S2 + 0.1, 1.0), G(0, S2 + 2.0, 1.0), G(h - 0.2, S2 + 0.1, 1.0)]], angle=20)
                k.ball(trim, 0.5, G(0, S2 + 1.0, 0.7), (1.3, 0.9, 0.4), 8, 5)
        cube(k, trim, X - 1.6, XC - 0.6, e * 8.9 - 2.4, e * 8.9 + 2.4, S2, 19.3, 3)
        group((X + XC) / 2 + 0.6, 19.3, e * 8.9, 3.9, 0.1 * -e)
        k.pipe(iron, [(XC + 0.8, S1 + 1.0, e * 6.3), (XC + 2.4, 18.6, e * 6.3)], 0.06, 4)
        k.grid((red, None, blue)[e + 1], [[(XC + 2.3 - j * 0.11 - i * 0.05, 18.2 - j * 0.9, e * 6.3 + (0.0, 0.5, 0.75, 0.6)[i] * (0.4 + j * 0.05)) for i in range(4)] for j in range(9)], angle=60)
    # The loggia: a deep wall with three windows behind four great columns.
    B = facing(XC - 2.4, 0, 1, 0)
    wall(k, stone, B, -6.4, 6.4, 0, S2, 0, 3)
    for s in (-3.9, 0, 3.9):
        bay(B, s, 1.15, True, False)
    for e in (-1, 1):
        wall(k, stone, facing(XC - 1.2, e * 6.4, 0, -e), -1.2, 1.2, S1, S2, 0, 3)
    C = facing(XC, 0, 1, 0)
    for s in (-5.85, -1.95, 1.95, 5.85):
        k.box(trim, (1.3, 1.0, 1.3), (s, S1 + 0.1, -0.3), C)
        order(k, trim, C, s, -0.3, S1 + 1.1, S2 - 1.2, 0.48, 12)
    k.box(stone, (12.8, 1.2, 2.4), (0, S2 - 1.2, -1.2), C)
    k.cornice(trim, C, -6.4, 6.4, [(0, S2 - 1.2), (0.2, S2 - 1.1), (0.2, S2 - 0.8), (0.5, S2 - 0.6), (1.0, S2 - 0.2), (1.0, S2 + 0.1), (0, S2 + 0.2)], False)
    teeth_row(k, trim, C, 6.2, S2 - 0.9, 0.42, 0.75, 0.3, 0.4, 0.5)
    k.box(stone, (12.8, 1.2, 1.4), (0, S2 + 0.2, -0.7), C)
    rail(k, trim, C, -6.4, 6.4, S2 + 1.4, 1.3, -0.3, 0.5)
    for i, s in enumerate(spread(-4.8, 4.8, 0.62)):
        if i % 8 != 5:
            k.box(gold, (0.3, 0.42, 0.08), (s, S2 + 0.55, 0.04), C)
    # The porch in front: pairs of columns, big sheets of glass, a terrace on top.
    k.box(foot, (13.6, P, 4.4), (0, 0, 2.2), C)
    for s in (-3.9, 0, 3.9):
        arched(k, iron, C, s, 0, 2.5, 1.25, 4.44, 9)
        k.grid(trim, [[C(s + math.cos(math.pi * i / 9) * r, 1.25 + math.sin(math.pi * i / 9) * r, 4.46) for i in range(10)] for r in (1.02, 1.2)], angle=30)
    k.poly(glass, C(-6.2, P, 3.4), C(6.2, P, 3.4), C(6.2, S1 - 0.8, 3.4), C(-6.2, S1 - 0.8, 3.4))
    for s in spread(-6.2, 6.2, 1.1):
        upright(k, iron, C, s, P, S1 - 0.8, 0.09, 3.4, 3.5)
    for y in (4.4, 6.0):
        ledge(k, iron, C, -6.2, 6.2, y, 0.09, 3.4, 3.5)
    for s in (-6.3, -5.2, -2.6, -1.5, 1.5, 2.6, 5.2, 6.3):
        c = C(s, 0, 3.9)
        k.turned(trim, [(0.42, P), (0.42, P + 0.2), (0.33, P + 0.3), (0.3, S1 - 1.3), (0.44, S1 - 1.05), (0.44, S1 - 0.8)], 10, (c[0], 0, c[2]))
    k.box(trim, (13.6, 0.8, 4.4), (0, S1 - 0.8, 2.2), C)
    k.cornice(trim, facing(XC + 4.4, 0, 1, 0), -6.8, 6.8, [(0, S1 - 0.6), (0.3, S1 - 0.3), (0.4, S1), (0, S1 + 0.05)], True)
    rail(k, trim, C, -6.7, 6.7, S1, 1.05, 4.2, 0.42)
    for e in (-1, 1):
        rail(k, trim, facing(XC + 2.2, e * 6.7, 0, e), -2.1, 2.1, S1, 1.05, 0, 0.42)
        # The broad green-grey steps either side, where people sit.
        for j in range(6):
            k.box(foot, (6.2 + 0.0 * j, 0.42, 4.6 - j * 0.72), (e * 10.2, j * 0.42, (4.6 - j * 0.72) / 2), C)
    # ---- the sides and the back.
    for e in (-1, 1):
        for x0, x1, z, n in ((-2.0, 18.2, 14.2, 5), (-33.0, -2.0, 18.0, 7)):
            G = facing((x0 + x1) / 2, e * z, 0, e)
            h = (x1 - x0) / 2
            block(G, h, False)
            for i in range(n):
                s = mix(-h, h, (i + 0.5) / n)
                bay(G, s, 1.0)
                if i:
                    flatcol(k, trim, G, mix(-h, h, i / n), S1 + 0.3, S2 - 1.2, 0.6)
        for x, ax in ((18.2, -1), (-2.0, 1)):
            block(facing(x, e * 16.0, ax, 0), 2.0, False)
    R = facing(-33.0, 0, -1, 0)
    block(R, 18.0)
    for i in range(7):
        bay(R, mix(-18, 18, (i + 0.5) / 7), 1.0)
    # ---- the roofs: a dark mansard over the hall, the fly tower behind with iron lace.
    k.poly(roof, (-33, S2 + 0.2, -18), (24.6, S2 + 0.2, -18), (24.6, S2 + 0.2, 18), (-33, S2 + 0.2, 18))
    cube(k, stone, -7.6, 18.6, -11.4, 11.4, S2, 18.6, 3)
    lo = [(-8.0, -12.0), (19.2, -12.0), (19.2, 12.0), (-8.0, 12.0)]
    prof = [(0, 18.6), (0.9, 20.2), (2.2, 21.8), (4.2, 23.0)]
    k.grid(roof, [[(x + (d if x < 0 else -d), y, z + (d if z < 0 else -d)) for x, z in lo + lo[:1]] for d, y in prof], angle=25)
    k.poly(roof, *[(x + (4.2 if x < 0 else -4.2), 23.0, z + (4.2 if z < 0 else -4.2)) for x, z in lo])
    for name, G, h in onto(-3.8, 15.0, -7.8, 7.8):
        ledge(k, iron, G, -h, h, 23.0, 0.12, 0, 0.12)
        for s in spread(-h, h, 0.9):
            k.box(iron, (0.09, 0.8, 0.09), (s, 23.0, 0.05), G, 0.3)
    for e in (-1, 1):
        k.pipe(iron, [(15.0, 23.0, e * 3.4), (15.0, 26.6, e * 3.4)], [0.2, 0.03], 5)
    for name, G, h in onto(-25.4, -8.6, -11.4, 11.4):
        wall(k, stone, G, -h, h, S2, 24.4, 0, 3)
        k.cornice(trim, G, -h, h, [(0, 23.4), (0.3, 23.6), (0.8, 24.1), (0.8, 24.4), (0, 24.5)], True)
        for s in spread(-h + 1.5, h - 1.5, 3.2):
            rounded(k, trim, glass, G, s, 19.4, 22.6, 0.7, 0, 0.26, 0)
    lo = [(-26.0, -12.0), (-8.0, -12.0), (-8.0, 12.0), (-26.0, 12.0)]
    prof = [(0, 24.4), (1.0, 27.4), (2.4, 30.0), (4.6, 31.8)]
    m = -17.0
    k.grid(roof, [[(x + (d if x < m else -d), y, z + (d if z < 0 else -d)) for x, z in lo + lo[:1]] for d, y in prof], angle=25)
    k.poly(roof, *[(x + (4.6 if x < m else -4.6), 31.8, z + (4.6 if z < 0 else -4.6)) for x, z in lo])
    for name, G, h in onto(-21.4, -12.6, -7.4, 7.4):
        for s in spread(-h, h, 0.9):
            k.box(iron, (0.09, 0.9, 0.09), (s, 31.8, 0), G, 0.3)
        ledge(k, iron, G, -h, h, 31.8, 0.12, 0, 0.12)
    return k.node("opernhaus-zurich", 6.0, 0.45, 12, broad=True)


BUILD = {"grossmunster": grossmunster, "fraumunster": fraumunster, "st-peter-zurich": peter, "opernhaus-zurich": opera}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        path = os.path.join(out, name + ".glb")
        export(path, [node])
