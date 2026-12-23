"""Vienna's City Hall, Budapest's Matthias Church and Fisherman's Bastion, and Moscow's Cathedral of Christ the Saviour,
  for City Drive, as europe.py.
  python europe_crowns.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_halls import clockface  # noqa: E402
from europe_neva import spread  # noqa: E402
from europe_squares import steep  # noqa: E402
from europe_towers import pinnacle  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import slated  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402
from rome import horse  # noqa: E402



def lancet(k, dark, trim, F, s, y0, y1, w, t=0.16, d=0.0, rise=1.35, lights=1, sill=True):
    """A pointed window laid on a wall: the glass, a flat moulding round it, a bar or two (about 25 triangles)."""
    spring = y1 - w * rise
    head = lambda q: [(s - q, spring), (s - q * 0.8, spring + (y1 - spring) * 0.52), (s, y1 + (q - w) * 1.2), (s + q * 0.8, spring + (y1 - spring) * 0.52), (s + q, spring)]  # noqa: E731
    k.poly(dark, F(s - w, y0, d + 0.05), F(s + w, y0, d + 0.05), *[F(a, b, d + 0.05) for a, b in reversed(head(w))])
    if trim:
        i, o = [(s - w, y0)] + head(w) + [(s + w, y0)], [(s - w - t, y0)] + head(w + t) + [(s + w + t, y0)]
        k.grid(trim, [[F(a, b, d + 0.16) for a, b in i], [F(a, b, d + 0.16) for a, b in o]])
        for q in range(1, lights):
            x = mix(s - w, s + w, q / lights)
            k.poly(trim, F(x - 0.07, y0, d + 0.1), F(x + 0.07, y0, d + 0.1), F(x + 0.07, mix(spring, y1, 0.35), d + 0.1), F(x - 0.07, mix(spring, y1, 0.35), d + 0.1))
        if sill:
            k.box(trim, (2 * w + 3 * t, t * 1.3, 0.36), (s, y0 - t * 1.3, d + 0.15), F)


def rail(k, m, F, a, b, y, h=1.1, step=1.1, d=0.3):
    """A pierced parapet: its two bars, its posts."""
    for q in (0, h - 0.2):
        k.box(m, (b - a, 0.22, 0.26), ((a + b) / 2, y + q, d), F)
    for s in spread(a, b, step):
        k.box(m, (0.24, h - 0.2, 0.2), (s, y + 0.1, d), F)


# ------------------------------------------------------------------------ Vienna: the City Hall
def wien_rathaus():
    # +x faces its square and the Ring. The tower stands out of the front's middle with two lesser ones either side; seven courts behind.
    k = Kit()
    stone, trim, dark = mat("wr_stone", 0xA89F8A, 0.93), mat("wr_trim", 0xC2B9A4, 0.92), mat("wr_dark", 0x262A30, 0.4, 0.2)
    slate, iron, shade = mat("wr_slate", 0x474C54, 0.8), mat("wr_iron", 0x33363B, 0.7, 0.3), mat("wr_shade", 0x6D6658, 0.95)
    lit = mat("wr_dial", 0xE9E4D2, 0.6)

    def range_(x0, x1, z0, z1, along, h, ridge, hip=0.0):
        block(k, stone, x0, x1, z0, z1, h)
        slated(k, slate, x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, h + 0.2, ridge, hip, along)

    # The front, its lower wings, the sides, the back, and the ranges between the courts.
    range_(46.5, 62, -45, 45, "z", 28.5, 40.5)
    range_(44.5, 57.5, -66, -45, "z", 23.5, 31)
    range_(44.5, 57.5, 45, 66, "z", 23.5, 31)
    range_(-58, 45, -77, -65, "x", 23.5, 31)
    range_(-58, 45, 65, 77, "x", 23.5, 31)
    range_(-67, -54, -65, 65, "z", 23.5, 31)
    range_(-54, 46.5, -30, -18, "x", 23.5, 31)
    range_(-54, 46.5, 18, 30, "x", 23.5, 31)
    range_(-42, -30, -18, 18, "z", 23.5, 31)
    for z in (-1, 1):
        range_(-14, -2, 30 if z > 0 else -65, 65 if z > 0 else -30, "z", 23.5, 31)

    def storeys(F, a, b, h, step=5.0, arcade=True):
        n = max(1, round((b - a) / step))
        bay = (b - a) / n
        for i in range(n):
            s = a + (i + 0.5) * bay
            lancet(k, dark, trim, F, s, 0.4 if arcade else 1.4, 6.2, 1.35, 0.3, lights=1, sill=not arcade)
            for q in (-1.05, 1.05):
                lancet(k, dark, trim, F, s + q, 8.8, 12.6, 0.7, 0.16)
                lancet(k, dark, trim, F, s + q, 14.6, 18.0, 0.66, 0.16)
            for q in (-1.3, 0, 1.3):
                lancet(k, dark, trim, F, s + q, 19.6, 21.9, 0.42, 0.12, sill=False)
            k.box(stone, (0.8, h, 0.5), (a + i * bay, 0, 0.2), F)
        for y in (7.3, 13.6, 18.9):
            k.cornice(trim, F, a, b, [(0, y - 0.2), (0.35, y), (0.35, y + 0.2), (0, y + 0.3)], False)
        k.cornice(trim, F, a - 0.3, b + 0.3, [(0, h - 0.9), (0.6, h - 0.2), (0.6, h + 0.2), (0, h + 0.2)])
        rail(k, trim, F, a, b, h + 0.2, 1.2, 1.5, 0.3)

    for z in (-1, 1):
        storeys(facing(57.5, z * 55.5, 1, 0), -10.5, 10.5, 23.5)
        storeys(facing(-8, z * 77, 0, z), -36, 36, 23.5)
        storeys(facing(-67, z * 42, -1, 0), -23, 23, 23.5)
    storeys(facing(-73, 0, -1, 0), -19, 19, 28)
    # The pavilions: the four corners, the middles of the sides and the back, each with a tall roof cut off flat and a railing round it.
    for x0, x1, z0, z1, h, r in ((44, 58.5, -78, -65.5, 26, 40), (44, 58.5, 65.5, 78, 26, 40), (-68, -54.5, -78, -65, 26, 40), (-68, -54.5, 65, 78, 26, 40), (-73, -58, -19, 19, 28, 40),
                                 (-20, 11.5, -78.6, -65, 27, 40), (-20, 11.5, 65, 78.6, 27, 40)):
        block(k, stone, x0, x1, z0, z1, h)
        steep(k, slate, x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, h + 0.4, r, 3.6)
        cx, cz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
        for F, half in ((facing(x1, cz, 1, 0), hz), (facing(x0, cz, -1, 0), hz), (facing(cx, z1, 0, 1), hx), (facing(cx, z0, 0, -1), hx)):
            k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, h - 0.9), (0.6, h - 0.2), (0.6, h + 0.3), (0, h + 0.3)])
            rail(k, trim, F, -half, half, h + 0.3, 1.3, 1.6, 0.3)
            rail(k, iron, off(F, -3.7), -half + 3.7, half - 3.7, r, 1.1, 1.6, 0.0)
        for sx in (x0, x1):
            for sz in (z0, z1):
                pinnacle(k, trim, sx, h, sz, 7.5, 0.6)
        for F, half in ((facing(x1, cz, 1, 0), hz), (facing(x0, cz, -1, 0), hz), (facing(cx, z1, 0, 1), hx), (facing(cx, z0, 0, -1), hx)):
            if (x1 < 0 and F(0, 0, 1)[0] > x1) or (cz < -60 and F(0, 0, 1)[2] > z1) or (cz > 60 and F(0, 0, 1)[2] < z0) or half > 18 or x0 < -70:
                continue
            n = max(2, round(2 * half / 4.6))
            for i in range(n):
                s = mix(-half, half, (i + 0.5) / n)
                lancet(k, dark, trim, F, s, 0.8, 6.2, 1.2, 0.26, d=0.04)
                for y, y1, w in ((8.8, 12.6, 1.1), (14.6, 18.4, 1.1), (20.4, 24.0, 0.9)):
                    lancet(k, dark, trim, F, s, y, y1, w, 0.2, d=0.04, lights=2)
            for y in (7.3, 13.6, 19.3):
                k.cornice(trim, F, -half, half, [(0, y - 0.2), (0.4, y), (0.4, y + 0.2), (0, y + 0.3)], False)

    # The front: an open arcade on the ground, the great hall's tall traceried windows behind a balcony, a row of small ones, a parapet with statues.
    F = facing(62, 0, 1, 0)
    n = 18
    bay = 90 / n
    for i in range(n):
        s = -45 + (i + 0.5) * bay
        if abs(s) < 5:
            continue
        k.arch(trim, off(F, 2.2), s - bay / 2, s + bay / 2, 0, 9.4, s, bay * 0.36, 4.6, 0, 1.2, 6, (0.3, 0.2), shade, rise=1.35)
        k.poly(trim, F(s - bay / 2, 9.4, 0), F(s + bay / 2, 9.4, 0), F(s + bay / 2, 9.4, 2.2), F(s - bay / 2, 9.4, 2.2))
        lancet(k, dark, trim, F, s, 10.2, 19.6, 1.55, 0.34, rise=1.3, lights=3)
        k.poly(dark, *[F(s + 0.55 * math.cos(TAU * j / 8), 21.0 + 0.55 * math.sin(TAU * j / 8), 0.08) for j in range(8)])
        for q in (-1.35, 0, 1.35):
            lancet(k, dark, trim, F, s + q, 23.4, 26.4, 0.46, 0.14, sill=False)
    for i in range(n + 1):
        s = -45 + i * bay
        if abs(s) < 5:
            continue
        k.box(trim, (0.9, 28.5, 0.9), (s, 0, 0.3), F)
        k.box(trim, (0.9, 9.6, 0.9), (s, 0, 2.3), F)
        statue(k, trim, F(s, 10.7, 2.1), 2.1, triangles=60)
        pinnacle(k, trim, *F(s, 28.5, 0.4), 5.4, 0.42)
    for a, b in ((-45, -5), (5, 45)):
        rail(k, trim, F, a, b, 9.5, 1.2, 1.0, 2.1)
        k.cornice(trim, F, a, b, [(0, 21.9), (0.5, 22.2), (0.5, 22.6), (0, 22.7)], False)
        k.cornice(trim, F, a, b, [(0, 27.4), (0.8, 28.2), (0.8, 28.7), (0, 28.8)])
        rail(k, trim, F, a, b, 28.7, 1.4, 1.1, 0.5)
        # Dormers in two rows and the ironwork along the ridge.
        for i in range(8):
            s = mix(a, b, (i + 0.5) / 8)
            for y, d, w in ((30.6, -1.4, 0.75), (34.6, -4.0, 0.55)):
                k.box(trim, (2 * w, 1.9, 1.8), (s, y, d - 0.7), F)
                k.poly(dark, F(s - w * 0.6, y + 0.3, d + 0.24), F(s + w * 0.6, y + 0.3, d + 0.24), F(s + w * 0.6, y + 1.6, d + 0.24), F(s - w * 0.6, y + 1.6, d + 0.24))
                k.add(slate, [F(s - w - 0.2, y + 1.9, d + 0.4), F(s + w + 0.2, y + 1.9, d + 0.4), F(s, y + 3.3, d + 0.4), F(s, y + 3.3, d - 2.2)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 20)
    rail(k, iron, facing(54.4, 0, 1, 0), -44, 44, 40.4, 1.1, 1.4, 0.0)

    def turret(x, z, w, y0, y1, y2, y3, big=False):
        """A square tower: its shaft to y1, an eight-sided open storey to y2, a spire full of crockets to y3."""
        k.box(stone, (2 * w, y1, 2 * w), (x, 0, z))
        for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            G = facing(x + ax * w, z + az * w, ax, az)
            for s in (-w + 0.35, w - 0.35):
                k.box(trim, (1.0, y1 + 0.6, 0.9), (s, 0, 0.15), G)
            k.cornice(trim, G, -w - 0.5, w + 0.5, [(0, y1 - 1.0), (0.8, y1 - 0.2), (0.8, y1 + 0.3), (0, y1 + 0.4)])
            rail(k, trim, G, -w - 0.5, w + 0.5, y1 + 0.3, 1.3, 0.9, 0.6)
        r = w * 0.86
        k.turned(stone, [(r, y1), (r, y2), (r + 0.5, y2 + 0.4), (r + 0.5, y2 + 0.8), (r - 0.3, y2 + 0.9)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for i in range(8):
            G = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
            lancet(k, dark, trim, G, 0, y1 + 1.4, y2 - 0.4, r * 0.24, 0.14, sill=False)
            k.poly(trim, G(-r * 0.36, y2 + 0.4, 0.4), G(r * 0.36, y2 + 0.4, 0.4), G(0, y2 + r * 1.2, 0.2))
            J = around(TAU * (i + 0.5) / 8, r + 0.15, 0, x, z)
            k.box(trim, (0.45, y2 - y1, 0.5), (0, y1, 0), J)
            pinnacle(k, trim, *J(0, y2 + 0.5, 0), r * 0.95, 0.24 if not big else 0.36)
        for sx in (-1, 1):
            for sz in (-1, 1):
                pinnacle(k, trim, x + sx * (w - 0.1), y1 + 0.4, z + sz * (w - 0.1), (y2 - y1) * 0.95, 0.42 if not big else 0.62)
        k.turned(stone, [(r * 0.86, y2 + 0.7), (r * 0.52, mix(y2, y3, 0.36)), (r * 0.26, mix(y2, y3, 0.68)), (0.16, y3)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        for q in (0.12, 0.24, 0.36, 0.5, 0.64, 0.78):
            y = mix(y2 + 0.7, y3, q)
            R_ = r * (mix(0.86, 0.52, q / 0.36) if q < 0.36 else mix(0.52, 0.26, (q - 0.36) / 0.32) if q < 0.68 else mix(0.26, 0.05, (q - 0.68) / 0.32))
            for i in range(8):
                a = TAU * (i + 0.5) / 8
                k.box(trim, (0.3 if not big else 0.5,) * 3, (x + math.cos(a) * (R_ + 0.1), y, z + math.sin(a) * (R_ + 0.1)))

    for z in (-41.5, -20.6, 20.6, 41.5):
        turret(60.4, z, 3.0, 0, 42, 48.5, 61)
        G = facing(63.4, z, 1, 0)
        for y, y1, w in ((11, 17, 0.7), (23.4, 27.6, 0.6), (31, 36, 0.7), (37.2, 40.4, 0.5)):
            for t, H in ((0, G),) + (((1, facing(60.4, z + 3, 0, 1)), (2, facing(60.4, z - 3, 0, -1))) if y > 30 else ()):
                lancet(k, dark, trim, H, 0, y, y1, w, 0.18, d=0.02, lights=2)
    # The great tower: square to its gallery, eight-sided above, a spire of open stonework, and the iron knight on the top.
    x, w = 64.6, 4.9
    turret(x, 0, w, 0, 60, 73, 96, True)
    for ax, az in ((1, 0), (0, 1), (0, -1), (-1, 0)):
        G = facing(x + ax * w, az * w, ax, az)
        if ax == 1:
            k.arch(trim, off(G, 0.7), -3.6, 3.6, 0, 9.6, 0, 2.1, 4.8, 0, 0.6, 8, (0.45, 0.3), dark, rise=1.4)
            lancet(k, dark, trim, G, 0, 11.4, 26, 2.1, 0.4, lights=3)
        for y, y1, q, l in ((31, 43.5, 1.9, 3), (44.6 + 7.2, 58.4, 1.3, 2)):
            lancet(k, dark, trim, G, 0, y, y1, q, 0.36, lights=l)
        clockface(k, lit, trim, dark, G, 47.6, 1.75)
        for y in (29.5, 44.6, 51.0):
            k.cornice(trim, G, -w, w, [(0, y - 0.3), (0.6, y), (0.6, y + 0.3), (0, y + 0.4)], False)
        for s in (-3.4, 3.4):
            for y in (13, 32, 53):
                statue(k, trim, G(s, y, 0.7), 2.3, triangles=60)
                k.box(trim, (0.9, 0.5, 0.9), (s, y - 0.5, 0.6), G)
                k.box(trim, (0.9, 2.2, 0.9), (s, y + 2.6, 0.6), G, 0.1)
    k.ball(iron, 0.55, (x, 96.4, 0), segs=8, rings=6)
    k.box(iron, (0.8, 1.7, 0.6), (x, 98.4, 0), taper=1.2)
    k.box(iron, (0.35, 1.6, 0.55), (x, 96.8, 0))
    k.ball(iron, 0.36, (x, 100.5, 0), segs=8, rings=6)
    k.pipe(iron, [(x + 0.3, 97, 0.8), (x + 0.3, 103.2, 0.8)], 0.07, 4)
    k.poly(iron, (x + 0.3, 101.6, 0.8), (x + 0.3, 103, 0.8), (x - 1.2, 102.8, 1.1), (x - 1.2, 101.8, 1.1))
    return k.node("wien-rathaus", 6.0, 0.48, 14, broad=True)


def tiled(k, tiles, P, nu, nv, pattern):
    """Glazed tiles in diamonds on a slope: P( u, v ) a point of it (0 to 1 each way), pattern( i, j ) which of the tiles, or None."""
    for j in range(nv):
        for i in range(nu + j % 2):
            u, v = (i + (0 if j % 2 else 0.5)) / nu, (j + 0.5) / nv
            t = pattern(i, j)
            if t is None:
                continue
            a, b = 0.5 / nu, 1.0 / nv
            q = [(max(u - a, 0), v), (u, max(v - b, 0)), (min(u + a, 1), v), (u, min(v + b, 1))]
            k.poly(tiles[t], *[P(*c) for c in q])


# ------------------------------------------------------------------------ Budapest: the Matthias Church
def matthias_church():
    # x east-north-east to its apse, z south; the tall tower on the west front's south corner, the tiled one on its north.
    k = Kit()
    stone, trim, dark = mat("mc_stone", 0xC3B8A2, 0.93), mat("mc_trim", 0xD6CCB7, 0.92), mat("mc_dark", 0x2C2F36, 0.4, 0.2)
    base, copper = mat("mc_roof", 0xB9782F, 0.55), mat("mc_copper", 0x5E8C7A, 0.6, 0.2)
    tiles = [mat("mc_t%d" % i, c, 0.45) for i, c in enumerate((0xE0A437, 0x7A3A22, 0xE9DFC4, 0x3F5A3C))]
    gold = mat("mc_gold", 0xD9AE45, 0.35, 0.5)
    H = 16.5

    # The hall: one long roof over the nave, a short one across every bay of the aisles.
    block(k, stone, -29, 24, -13, 13.4, H)
    for z in (-1, 1):
        a, b = (-29, 9.5 * z), (26, 9.5 * z)
        P = lambda u, v, z=z: (mix(-28.6, 25.6 - 5 * v, u), mix(H, 27.6, v) + 0.06, mix(9.6, 0, v) * z)  # noqa: E731
        k.poly(base, *[P(*c) for c in ((0, 0), (1, 0), (1, 1), (0, 1))])
        tiled(k, tiles, lambda u, v, P=P, z=z: tuple(a + b for a, b in zip(P(u, v), (0, 0.08, 0.06 * z))), 26, 7, lambda i, j: (i * 2 + j) // 2 % 2 if (i + j) % 3 else 2)
    k.poly(base, (25.6, H, -9.6), (25.6, H, 9.6), (20.6, 27.6, 0))
    k.pipe(copper, [(-28.6, 27.7, 0), (20.6, 27.7, 0)], 0.24, 5)
    for i in range(24):
        k.box(copper, (0.18, 0.8, 0.18), (mix(-28, 20, i / 23), 27.8, 0))
    for x in (-15.6, -7.4, 0.8, 9.0):
        for z in (-1, 1):
            # A gable over each bay, its roof running in to the nave's.
            F = facing(x, 13.4 * z, 0, z)
            k.poly(stone, F(-3.7, H, 0), F(3.7, H, 0), F(0, 23.2, 0))
            for q in (-1, 1):
                R = lambda u, v, q=q, x=x, z=z: (x + q * mix(4.1, 0, v), mix(H - 0.2, 23.0, v), z * mix(13.6, mix(9.4, 3.8, v), u))  # noqa: E731
                k.poly(base, *[R(*c) for c in ((0, 0), (1, 0), (1, 1), (0, 1))])
                tiled(k, tiles, lambda u, v, R=R: tuple(a + b for a, b in zip(R(u, v), (0, 0.09, 0))), 3, 4, lambda i, j: (i + j) % 2 if j % 3 else 3)
                k.pipe(trim, [F(q * 3.9, H, 0.15), F(0, 23.4, 0.15)], 0.24, 4)
            pinnacle(k, trim, *F(0, 23.2, 0.1), 2.6, 0.26)
            lancet(k, dark, trim, F, 0, 5.2, 15.4, 1.7, 0.3, lights=3)
            k.poly(dark, *[F(0.8 * math.cos(TAU * j / 10), 18.3 + 0.8 * math.sin(TAU * j / 10), 0.08) for j in range(10)])
            for s in (-4.1, 4.1):
                k.box(stone, (1.1, 13, 1.7), (s, 0, 0.5), F)
                k.box(stone, (0.9, H - 12.4, 1.0), (s, 12.4, 0.2), F)
                pinnacle(k, trim, *F(s, H - 0.6, 0.4), 5.6, 0.42)
            k.cornice(trim, F, -4.1, 4.1, [(0, 4.0), (0.35, 4.3), (0.35, 4.6), (0, 4.8)], False)
    # The apse: seven sides, tall windows, a tiled roof of its own; the lower chapels beside it.
    k.turned(stone, [(9.2, 0), (9.2, H)], 10, (23.6, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    k.turned(base, [(9.7, H), (0.2, 27.4)], 10, (21.4, 0, 0), a0=-math.pi / 2, a1=math.pi / 2, angle=20)
    for i in range(10):
        G = around(-math.pi / 2 + math.pi * (i + 0.5) / 10, 9.2 * math.cos(math.pi / 20), 0, 23.6, 0)
        lancet(k, dark, trim, G, 0, 5.0, 14.6, 0.85, 0.2, lights=2)
        J = around(-math.pi / 2 + math.pi * i / 10, 9.3, 0, 23.6, 0)
        k.box(stone, (0.7, 14.6, 1.2), (0, 0, 0.2), J)
        pinnacle(k, trim, *J(0, 14.4, 0.3), 4.6, 0.32)
        for j in range(4):
            y, r = mix(H, 27.4, (j + 0.5) / 4.6), mix(9.7, 0.2, (j + 0.5) / 4.6)
            a = -math.pi / 2 + math.pi * (i + 0.5) / 10
            c = lambda da, dr, dy: (21.4 + math.cos(a + da) * (r + dr) * 0.99, y + dy + 0.14, math.sin(a + da) * (r + dr) * 0.99)  # noqa: E731
            k.poly(tiles[(i + j) % 2], c(-0.13, 0, 0), c(0, 1.05, -1.2), c(0.13, 0, 0), c(0, -1.05, 1.2))
    k.cornice(trim, facing(24, 0, 1, 0), -0.1, 0.1, [(0, H), (0.1, H)], False)
    for x0, x1, z0, z1, h, r in ((-20.5, 2.4, -20.5, -13, 9.4, 13.6), (2.4, 10.4, -20.5, -13, 15.6, 21.0), (12.2, 26, -20.0, -12, 9.6, 13.4), (12.4, 18.8, 6, 13, 10.0, 13.6)):
        block(k, stone, x0, x1, z0, z1, h)
        slated(k, base, x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, h, r, 2.4)
        F = facing((x0 + x1) / 2, z0, 0, -1)
        n = max(1, round((x1 - x0) / 4.4))
        for i in range(n):
            s = mix(-(x1 - x0) / 2, (x1 - x0) / 2, (i + 0.5) / n)
            if z0 < 0:
                lancet(k, dark, trim, F, s, 2.6, h - 1.6, 0.8, 0.2, lights=2)
                k.box(stone, (0.7, h - 1, 0.8), (s + (x1 - x0) / n / 2, 0, 0.3), F)
        k.cornice(trim, F, -(x1 - x0) / 2, (x1 - x0) / 2, [(0, h - 0.6), (0.4, h - 0.2), (0.4, h + 0.1), (0, h + 0.1)])
    # The west front: a portal, a rose, a gable full of lancets.
    F = facing(-29, -0.4, -1, 0)
    k.poly(stone, F(-5.0, H, 0.02), F(5.0, H, 0.02), F(5.0, 19.6, 0.02), F(0, 27.8, 0.02), F(-5.0, 19.6, 0.02))
    k.arch(trim, off(F, 1.0), -3.4, 3.4, 0, 8.0, 0, 1.7, 3.4, 0, 0.9, 8, (0.7, 0.35), dark, rise=1.35)
    k.poly(trim, F(-3.4, 8, 1.0), F(3.4, 8, 1.0), F(0, 11.4, 1.0))
    k.grid(trim, [disc(F, r, d, 0, 14.4, 20) for r, d in ((2.7, 0.05), (2.7, 0.5), (2.2, 0.5), (2.2, 0.15))], True, 30)
    k.poly(dark, *disc(F, 2.2, 0.16, 0, 14.4, 20))
    for i in range(8):
        a = TAU * i / 8
        k.pipe(trim, [F(0, 14.4, 0.24), F(2.2 * math.cos(a), 14.4 + 2.2 * math.sin(a), 0.24)], 0.09, 4, caps=False)
    for s, y in ((-2.6, 21.6), (-1.3, 23.4), (0, 24.8), (1.3, 23.4), (2.6, 21.6)):
        lancet(k, dark, trim, F, s, 18.4, y, 0.42, 0.14, sill=False)
    for q in (-1, 1):
        k.pipe(trim, [F(q * 5.0, 19.6, 0.2), F(0, 28, 0.2)], 0.26, 4)
    k.ball(stone, 0.5, F(0, 28.6, 0), segs=6, rings=4)
    # The great south porch, a gable over a deep arch with a rose of its own.
    F = facing(-19.2, 19.6, 0, 1)
    block(k, stone, -23.6, -14.8, 13, 19.2, 9.6)
    k.arch(trim, off(F, 0.5), -4.4, 4.4, 0, 10.4, 0, 2.9, 5.0, 0, 1.6, 10, (0.6, 0.3), dark, rise=1.25)
    k.poly(stone, F(-4.4, 10.4, 0.5), F(4.4, 10.4, 0.5), F(0, 14.6, 0.5))
    k.box(trim, (0.5, 4.8, 0.5), (0, 0, -0.9), F)
    k.grid(trim, [disc(F, r, d, 0, 6.6, 16) for r, d in ((1.5, -1.0), (1.5, -0.7), (1.15, -0.7), (1.15, -1.0))], True, 30)
    for q in (-1, 1):
        k.pipe(trim, [F(q * 4.5, 10.4, 0.6), F(0, 14.9, 0.6)], 0.24, 4)
        k.poly(base, F(q * 4.6, 10.2, 0.4), F(0, 14.6, 0.4), F(0, 14.6, -7), F(q * 4.6, 10.2, -7))
        pinnacle(k, trim, *F(q * 4.6, 9.8, 0.2), 6.4, 0.5)
    # The tall tower: square to 35 m, eight-sided above, a gallery of gables, a spire of open stonework.
    x, z, w = -24.9, 8.9, 4.7
    k.box(stone, (2 * w, 35, 2 * w), (x, 0, z))
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        G = facing(x + ax * w, z + az * w, ax, az)
        for s in (-w + 0.4, w - 0.4):
            for y1, d in ((14, 0.9), (26, 0.6), (35, 0.35)):
                k.box(stone, (1.7, y1, 1.0), (s, 0, d - 0.4), G)
            pinnacle(k, trim, *G(s, 34.6, 0.1), 8.5, 0.6)
        for y, y1, q, l in ((3.4, 10.0, 0.9, 2), (13.6, 21.0, 1.1, 2), (24.4, 33.2, 1.5, 3)):
            lancet(k, dark, trim, G, 0, y, y1, q, 0.26, lights=l)
        for y in (12, 22.8, 34.4):
            k.cornice(trim, G, -w - 0.4, w + 0.4, [(0, y - 0.4), (0.5, y), (0.5, y + 0.4), (0, y + 0.5)], False)
        rail(k, trim, G, -w, w, 35, 1.2, 0.9, 0.4)
    r = 4.0
    k.turned(stone, [(r, 35), (r, 57.4), (r + 0.5, 57.9), (r + 0.5, 58.4), (r - 0.4, 58.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for i in range(8):
        G = around(TAU * i / 8, r * math.cos(math.pi / 8), 0, x, z)
        lancet(k, dark, trim, G, 0, 37.2, 45.4, 0.86, 0.2, lights=2)
        lancet(k, dark, trim, G, 0, 47.6, 55.6, 0.86, 0.2, lights=2)
        k.poly(trim, G(-1.4, 56.6, 0.45), G(1.4, 56.6, 0.45), G(0, 61.4, 0.3))
        k.cornice(trim, G, -1.6, 1.6, [(0, 46.0), (0.35, 46.3), (0.35, 46.7), (0, 46.8)], False)
        J = around(TAU * (i + 0.5) / 8, r + 0.15, 0, x, z)
        k.box(stone, (0.6, 23, 0.8), (0, 35, 0), J)
        pinnacle(k, trim, *J(0, 57.6, 0), 6.6, 0.4)
    k.turned(stone, [(3.5, 58.4), (1.9, 66), (0.9, 72), (0.14, 77.4)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
    for j in range(9):
        y = mix(59.4, 75.8, j / 8)
        q = mix(3.5, 1.9, (y - 58.4) / 7.6) if y < 66 else mix(1.9, 0.9, (y - 66) / 6) if y < 72 else mix(0.9, 0.14, (y - 72) / 5.4)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            k.box(trim, (0.36, 0.36, 0.36), (x + math.cos(a) * (q + 0.08), y, z + math.sin(a) * (q + 0.08)))
    k.ball(gold, 0.34, (x, 77.8, z), segs=8, rings=5)
    k.box(gold, (0.12, 1.7, 0.12), (x, 78, z))
    # King Béla's tower: square, a row of arches, a steep eight-sided roof of red and white tiles, a little one on each corner.
    x, z, w = -24.9, -9.4, 5.0
    k.box(stone, (2 * w, 20.4, 2 * w), (x, 0, z))
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        G = facing(x + ax * w, z + az * w, ax, az)
        for s in (-2.4, 0, 2.4):
            lancet(k, dark, trim, G, s, 15.2, 18.6, 0.75, 0.2)
        lancet(k, dark, trim, G, 0, 5.4, 11.4, 0.9, 0.22, lights=2)
        for y in (4.2, 13.4, 20.0):
            k.cornice(trim, G, -w - 0.3, w + 0.3, [(0, y - 0.4), (0.45, y), (0.45, y + 0.4), (0, y + 0.5)], False)
        k.poly(stone, G(-2.6, 20.4, 0.05), G(2.6, 20.4, 0.05), G(0, 25.4, 0.05))
        lancet(k, dark, trim, G, 0, 20.9, 23.8, 0.5, 0.14, d=0.06, sill=False)
    for cx, cz, r, y0, y1, n in [(x, z, 4.4, 20.4, 35.6, 6)] + [(x + a * 4.1, z + b * 4.1, 1.25, 23.0, 29.4, 4) for a in (-1, 1) for b in (-1, 1)]:
        if r < 2:
            k.turned(stone, [(1.1, 20.4), (1.1, 23.0), (1.35, 23.1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        k.turned(tiles[1], [(r, y0), (0.08, y1)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
        for i in range(8):
            a = TAU * i / 8
            for j in range(n):
                t = (j + 0.5) / (n + 0.6)
                q, y, h = mix(r, 0.08, t) * math.cos(math.pi / 8) + 0.08, mix(y0, y1, t), (y1 - y0) / (n + 0.6) * 0.5
                b = q * 0.36
                T = around(a, q, 0, cx, cz)
                k.poly(tiles[2 if (i + j) % 2 else 0], T(-b, y, 0), T(0, y - h, r / (y1 - y0) * h), T(b, y, 0), T(0, y + h, -r / (y1 - y0) * h))
        k.ball(gold, 0.14 + r * 0.04, (cx, y1 + 0.2, cz), segs=6, rings=4)
        k.box(gold, (0.08, r * 0.45, 0.08), (cx, y1 + 0.3, cz))
    # The slim copper spire on the ridge.
    k.turned(copper, [(1.5, 25.5), (1.5, 30.0), (1.9, 30.4), (0.9, 32.4), (0.06, 42)], 8, (7.2, 0, 0), angle=20)
    return k.node("matthias-church", 6.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ Budapest: the Fisherman's Bastion
def fishermans_bastion():
    # x down the hill to the river, z south; 0 is the level of the square behind it, and its walls go down the hillside in front.
    k = Kit()
    stone, trim, shade = mat("fb_stone", 0xCFC5B2, 0.94), mat("fb_trim", 0xDDD4C3, 0.92), mat("fb_shade", 0x8E8676, 0.96)
    dark, paving, bronze = mat("fb_dark", 0x57534A, 0.96), mat("fb_paving", 0xA9A294, 0.97), mat("fb_bronze", 0x4F8C7C, 0.55, 0.35)
    DEEP = -20.0

    def fleurs(F, a, b, y, step=1.9, d=-0.2):
        """The parapet: a low wall, and a stone lily on it every couple of metres."""
        k.box(trim, (b - a, 1.0, 0.5), ((a + b) / 2, y, d), F)
        k.box(trim, (b - a, 0.2, 0.7), ((a + b) / 2, y + 1.0, d), F)
        for s in spread(a, b, step):
            k.box(trim, (0.26, 0.7, 0.26), (s, y + 1.2, d), F, 0.7)
            k.ball(trim, 0.24, F(s, y + 2.05, d), (1.25, 1, 0.8), 6, 4)

    def arcade(F, a, b, y0, y1, step=2.7, deep=2.4, back=dark):
        """A gallery of round arches on pairs of columns, a dark back to it."""
        n = max(1, round((b - a) / step))
        for i in range(n):
            s0, s1 = mix(a, b, i / n), mix(a, b, (i + 1) / n)
            m = (s0 + s1) / 2
            k.arch(stone, F, s0, s1, y0, y1, m, (s1 - s0) * 0.36, mix(y0, y1, 0.52), y0 + 1.0, 0.7, 8, (0.22, 0.1), None, rise=1.0, inside=trim)
        k.poly(back, F(a, y0, -deep), F(b, y0, -deep), F(b, y1, -deep), F(a, y1, -deep))
        k.poly(shade, F(a, y1 - 0.05, -deep), F(b, y1 - 0.05, -deep), F(b, y1 - 0.05, -0.6), F(a, y1 - 0.05, -0.6))
        k.poly(paving, F(a, y0 + 0.02, -deep), F(b, y0 + 0.02, -deep), F(b, y0 + 0.02, -0.6), F(a, y0 + 0.02, -0.6))

    def corbels(F, a, b, y):
        k.cornice(trim, F, a, b, [(0, y - 0.7), (0.55, y - 0.15), (0.55, y + 0.15), (0, y + 0.2)])
        for s in spread(a, b, 1.1):
            k.box(trim, (0.34, 0.6, 0.45), (s, y - 0.8, 0.2), F)

    def drum(x, z, r, y0, y1, y2, n=12, low=None):
        """A round tower: a wall from low to y0, an open gallery to y1, a cone of stone scales to y2."""
        low = y0 if low is None else low
        k.turned(stone, [(r * 1.12, low), (r * 1.02, y0 - 0.9), (r * 1.14, y0 - 0.2), (r * 1.14, y0 + 0.9), (r, y0 + 0.9)], 2 * n, (x, 0, z), angle=35)
        k.turned(dark, [(r * 0.72, y0 + 0.5), (r * 0.72, y1)], n, (x, 0, z), angle=35)
        for i in range(n):
            a = TAU * i / n
            c, s = math.cos(a), math.sin(a)
            k.pipe(trim, [(x + c * r * 0.93, y0 + 0.9, z + s * r * 0.93), (x + c * r * 0.93, y1 - r * 0.3, z + s * r * 0.93)], r * 0.07, 5)
            w = r * 0.93 * math.sin(math.pi / n)
            G = around(a + math.pi / n, r * 0.93 * math.cos(math.pi / n), 0, x, z)
            top = [(-w * 0.78 * math.cos(math.pi * j / 6), y1 - r * 0.42 + w * 0.78 * math.sin(math.pi * j / 6)) for j in range(7)]
            k.grid(stone, [[G(p, q, 0.12) for p, q in top], [G(p, y1, 0.12) for p, q in top]])
            k.poly(stone, G(-w, y1 - r * 0.42, 0.12), G(-w * 0.78, y1 - r * 0.42, 0.12), G(-w * 0.78, y1, 0.12), G(-w, y1, 0.12))
            k.poly(stone, G(w * 0.78, y1 - r * 0.42, 0.12), G(w, y1 - r * 0.42, 0.12), G(w, y1, 0.12), G(w * 0.78, y1, 0.12))
        k.turned(trim, [(r, y1 - 0.1), (r * 1.16, y1 + 0.35), (r * 1.16, y1 + 0.7), (r * 1.02, y1 + 0.8)], 2 * n, (x, 0, z), angle=35)
        # The cone, course on course, each a little proud of the one above.
        c = max(6, round((y2 - y1) / 1.1))
        rows = []
        for j in range(c):
            a, b = mix(r * 1.04, 0.16, j / c), mix(r * 1.04, 0.16, (j + 1) / c)
            rows += [(a, mix(y1 + 0.8, y2, j / c)), (b + 0.07, mix(y1 + 0.8, y2, (j + 1) / c))]
        k.turned(stone, rows, 2 * n, (x, 0, z), angle=25)
        k.ball(trim, 0.26 + r * 0.03, (x, y2 + 0.2, z), (1, 1.5, 1), 8, 5)

    # The great tower at the north corner: a round bulwark, a gallery on it, a storey of arches, the big cone and a small one beside.
    x, z = 24.0, -65.0
    k.turned(stone, [(12.6, DEEP), (11.0, -1.0), (10.9, 5.6), (11.6, 6.2), (11.6, 6.6)], 28, (x, 0, z), angle=30)
    k.turned(paving, [(11.6, 6.5), (0.1, 6.5)], 28, (x, 0, z))
    for i in range(14):
        G = around(TAU * (i + 0.5) / 14, 10.95, 0, x, z)
        k.box(shade, (1.9, 3.4, 0.3), (0, 0.6, 0.02), G)
        k.grid(trim, [[G(1.25 * math.cos(math.pi * j / 8), 3.4 + 1.25 * math.sin(math.pi * j / 8), d) for j in range(9)] for d in (0.0, 0.35)] + [[G(0.95 * math.cos(math.pi * j / 8), 3.4 + 0.95 * math.sin(math.pi * j / 8), 0.35) for j in range(9)]], angle=30)
        fleurs(around(TAU * (i + 0.5) / 14, 11.4 * math.cos(math.pi / 14), 0, x, z), -2.5, 2.5, 6.6, 1.7)
    k.turned(stone, [(7.8, 6.5), (7.6, 12.4), (8.3, 13.0), (8.3, 13.4)], 24, (x, 0, z), angle=30)
    k.turned(paving, [(8.3, 13.3), (0.1, 13.3)], 24, (x, 0, z))
    for i in range(12):
        G = around(TAU * (i + 0.5) / 12, 7.7 * math.cos(math.pi / 12), 0, x, z)
        lancet(k, dark, trim, G, 0, 7.4, 11.2, 0.75, 0.24, rise=1.0, sill=False)
        fleurs(around(TAU * (i + 0.5) / 12, 8.2 * math.cos(math.pi / 12), 0, x, z), -2.1, 2.1, 13.4, 1.7)
    drum(x + 0.6, z + 0.6, 4.9, 14.6, 19.6, 32.0, 12, 13.0)
    drum(x - 6.4, z - 2.6, 2.4, 13.2, 17.0, 24.5, 8, 6.5)

    # The north arm along the square to its round tower.
    F = facing(8, -72.0, 0, 1)
    block(k, stone, -2.5, 15, -77.6, -72.0, 5.2, DEEP / 3)
    arcade(F, -10, 5, 0, 4.4, 2.5, 0.75)
    corbels(F, -10.4, 5, 5.2)
    fleurs(F, -10.4, 5, 5.3)
    fleurs(facing(6, -77.6, 0, -1), -9, 8.5, 5.3)
    drum(-2.6, -76.4, 3.4, 6.4, 10.2, 18.8, 10, DEEP / 3)

    # The south arm: a terrace on a high wall over the hillside, an open gallery along its edge.
    a, b = (22.6, -55.5), (10.6, -20.0)
    l = math.hypot(b[0] - a[0], b[1] - a[1])
    ax, az = (b[0] - a[0]) / l, (b[1] - a[1]) / l
    cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    out = facing(cx + az * -4.4 * -1, cz + ax * -4.4, -az * -1, -ax)
    inn = facing(cx - az * 4.4, cz + ax * 4.4, -az, ax)
    half = l / 2
    k.add(stone, [out(-half, DEEP, 1.4), out(half, DEEP, 1.4), out(half, 5.2, 0), out(-half, 5.2, 0), inn(-half, DEEP / 3, 0), inn(half, DEEP / 3, 0), inn(half, 0.1, 0), inn(-half, 0.1, 0)], [(0, 1, 2, 3), (4, 5, 6, 7)], 20)
    k.poly(paving, out(-half, 5.2, 0), out(half, 5.2, 0), out(half, 5.2, -4.0), out(-half, 5.2, -4.0))
    k.poly(paving, inn(-half, 0.1, 0), inn(half, 0.1, 0), out(-half, 0.1, -4.0), out(half, 0.1, -4.0))
    arcade(off(out, -3.2), -half, half, 0.1, 5.2, 2.9, 1.0, dark)
    I = lambda s, y, d=0.0: out(-s, y, -4.0 - d)  # noqa: E731
    arcade(I, -half, half, 0.1, 5.1, 2.9, 2.2)
    for G, d in ((out, 0.0), (I, 0.0)):
        corbels(G, -half, half, 5.2)
        fleurs(G, -half, half, 5.3)
    for s in spread(-half + 2, half - 2, 6.2):
        k.box(stone, (1.5, 24, 1.2), (s, DEEP, 0.7), out, 0.75)
        lancet(k, dark, trim, out, s + 3.1, -3.6, -0.2, 0.7, 0.24, d=0.35, rise=1.0)

    # The gate tower over the great stairs, and the stairs down the hill between their walls.
    x, z = 9.4, -16.0
    k.box(stone, (9.6, 26, 8.4), (x, DEEP, z))
    for ax_, az_, w in ((1, 0, 4.2), (-1, 0, 4.2), (0, 1, 4.8), (0, -1, 4.8)):
        G = facing(x + ax_ * 4.8, z + az_ * 4.2, ax_, az_)
        k.arch(stone, off(G, 0.35), -w, w, 0, 6.0, 0, 2.0, 2.4, 0, 0.6, 10, (0.4, 0.2), dark)
        corbels(off(G, 0.35), -w, w, 6.0)
        fleurs(off(G, 0.35), -w, w, 6.1)
    drum(x + 0.6, z + 0.2, 3.3, 8.4, 12.4, 21.5, 10, 6.0)
    for j in range(40):
        k.box(paving, (0.92, 16, 6.4), (14.6 + j * 0.9, -0.1 - j * 0.4 - 16, z))
    for q in (-1, 1):
        k.add(trim, [(x_, y_, z + q * d) for d in (3.2, 3.9) for x_, y_ in ((14.2, DEEP), (50.6, DEEP - 8), (50.6, -14.8), (14.2, 1.2))], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 6, 7), (1, 5, 6, 2)], 20)
        k.ball(trim, 0.6, (50.3, -14.3, z + q * 3.55), segs=8, rings=5)

    # The long straight arcade to the south, with a gabled lodge in its middle.
    F, B = facing(-0.6, 0, 1, 0), facing(-4.2, 0, -1, 0)
    block(k, stone, -4.2, -0.6, -13, 13, 5.4, DEEP * 0.7)
    for G in (F, B):
        for a, b in ((-13, -7.6), (0.2, 13)) if G is F else ((-13, -0.2), (7.6, 13)):
            arcade(off(G, 0.75), a, b, 0, 4.7, 2.6, 0.7)
            corbels(off(G, 0.75), a, b, 5.4)
            fleurs(off(G, 0.75), a, b, 5.5)
        k.arch(stone, off(G, 1.2), (-7.6 if G is F else -0.2), (0.2 if G is F else 7.6), 0, 7.0, -3.7 if G is F else 3.7, 2.2, 2.8, 0, 1.1, 10, (0.5, 0.25), dark)
        c = -3.7 if G is F else 3.7
        k.poly(stone, G(c - 3.9, 7.0, 1.2), G(c + 3.9, 7.0, 1.2), G(c, 12.4, 1.2))
        lancet(k, dark, trim, off(G, 1.2), c, 7.4, 9.8, 0.5, 0.18, rise=1.0, sill=False)
        for q in (-1, 1):
            k.pipe(trim, [G(c + q * 4.0, 6.9, 1.3), G(c, 12.6, 1.3)], 0.26, 4)
            pinnacle(k, trim, *G(c + q * 3.7, 6.8, 1.0), 4.4, 0.42)
    for q in (-1, 1):
        k.poly(shade, (0.7, 6.9, -3.7 + q * 4.1), (-5.5, 6.9, -3.7 + q * 4.1), (-5.5, 12.4, -3.7), (0.7, 12.4, -3.7))
    drum(-2.2, 15.6, 3.5, 6.4, 10.4, 19.6, 10, DEEP * 0.7)

    # Saint Stephen on horseback, on his carved base in the square.
    x, z = -14.3, 35.0
    for w, y0, y1 in ((9.0, -1, 0.5), (8.0, 0.5, 1.0), (6.4, 1.0, 2.6), (7.0, 2.6, 3.0), (3.6, 3.0, 6.0), (4.4, 6.0, 6.5)):
        k.box(trim, (w * 0.72, y1 - y0, w), (x, y0, z))
    for a in (-1, 1):
        for b in (-1, 1):
            k.pipe(trim, [(x + a * 1.35, 3.0, z + b * 1.9), (x + a * 1.35, 6.0, z + b * 1.9)], 0.24, 6)
            k.box(trim, (1.1, 1.5, 1.6), (x + a * 2.0, 3.0, z + b * 2.9), taper=0.6)
    horse(k, bronze, (x, 6.5, z), 4.4, math.pi / 2, rider=True, triangles=520)
    return k.node("fishermans-bastion", 5.0, 0.5, 14)


# ------------------------------------------------------------------------ Moscow: the Cathedral of Christ the Saviour
def christ_the_saviour():
    # A Greek cross on a broad terrace, x towards the river and the footbridge, -x to its great stairs; 10 is the terrace.
    k = Kit()
    stone, trim, dark = mat("cs_stone", 0xE6E3DB, 0.88), mat("cs_trim", 0xF1EEE7, 0.88), mat("cs_dark", 0x2B2F36, 0.35, 0.2)
    gold, bronze, roof = mat("cs_gold", 0xE0A93A, 0.26, 0.75), mat("cs_bronze", 0x6E5334, 0.5, 0.5), mat("cs_roof", 0x8E7A4C, 0.6, 0.3)
    granite, paving = mat("cs_granite", 0x8C6F62, 0.85), mat("cs_paving", 0xB9B3A8, 0.95)

    # The terrace and its balustrade, the stairs on the city's side, four little lodges.
    ring = [(-80, -41), (-67, -41), (-67, -61), (-60, -79), (-24, -79), (-22, -90), (22, -90), (24, -80), (66, -80), (78, -66), (78, -44), (110, -44), (110, 40), (79, 41), (79, 78), (62, 92), (24, 100), (-24, 100), (-53, 80), (-66, 60), (-67, 43), (-80, 43)]
    k.poly(paving, *[(x, 10, z) for x, z in ring])
    for (ax, az), (bx, bz) in zip(ring, ring[1:] + ring[:1]):
        l = math.hypot(bx - ax, bz - az)
        G = facing((ax + bx) / 2, (az + bz) / 2, (bz - az) / l, -(bx - ax) / l)
        k.poly(granite, G(-l / 2, -6, 0), G(l / 2, -6, 0), G(l / 2, 9.4, 0), G(-l / 2, 9.4, 0))
        if ax == bx == -80:
            continue
        k.cornice(trim, G, -l / 2, l / 2, [(0, 9.0), (0.4, 9.4), (0.4, 9.9), (-0.5, 9.9)])
        k.box(trim, (l, 0.24, 0.5), (0, 11.0, -0.1), G)
        for s in spread(-l / 2, l / 2, 2.4):
            k.box(trim, (0.5, 1.1, 0.4), (s, 9.9, -0.1), G)
        for s in spread(-l / 2 + 3, l / 2 - 3, 7.0) if l > 14 else ():
            bowed(k, dark, trim, G, s, 1.0, 6.6, 1.5, 0.3, False, 6)
    for j in range(20):
        k.box(paving, (1.0, 14, 56), (-80.5 - j, 9.5 - j * 0.5 - 14, 1))
    for x, z in ((-77, 18), (-77, -16), (-58, -58), (-56, 57), (58, 57), (58, -58)):
        k.box(stone, (4.4, 3.4, 4.4), (x, 10, z))
        k.box(trim, (5.0, 0.5, 5.0), (x, 13.4, z))
        k.turned(gold, [(1.9, 13.9), (2.1, 14.8), (1.4, 16), (0.2, 17.2), (0.1, 18.4)], 10, (x, 0, z), angle=40)

    def cross(x, y, z, h):
        k.ball(gold, h * 0.09, (x, y, z), segs=8, rings=5)
        k.box(gold, (h * 0.05, h, h * 0.05), (x, y, z))
        for t, w in ((0.7, 0.46), (0.86, 0.22)):
            k.box(gold, (h * 0.05, h * 0.05, h * w), (x, y + h * t, z))
        k.box(gold, (h * 0.05, h * 0.05, h * 0.2), (x, y + h * 0.36, z))

    # The body: the arms, the corners between them, each a cube of white stone; stairs all round.
    for w, y in ((51, 10.4), (49, 10.8), (47, 11.2), (45.5, 11.7), (44, 12.2)):
        k.box(granite, (2 * w, y - 9.6, 34 + (y - 10) * 0), (0, 9.6, 0))
        k.box(granite, (34, y - 9.6, 2 * w), (0, 9.6, 0))
        k.box(granite, (2 * w - 30, y - 9.6, 2 * w - 30), (0, 9.6, 0))
    k.box(stone, (74, 38, 34), (0, 10, 0))
    k.box(stone, (34, 38, 74), (0, 10, 0))
    k.box(stone, (63, 38, 63), (0, 10, 0))
    k.box(stone, (42, 7, 42), (0, 48, 0))
    k.grid(roof, [[(-21, 55, -21), (21, 55, -21), (21, 55, 21), (-21, 55, 21)], [(-17, 58, -17), (17, 58, -17), (17, 58, 17), (-17, 58, 17)]], True, 20)
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        F = facing(ax * 37, az * 37, ax, az)
        # Three great round gables on each arm, the middle one the highest, a roof running back behind each.
        for s, r, y in ((0, 7.0, 48.2), (-12.2, 4.9, 47.8), (12.2, 4.9, 47.8)):
            arc = [(s + r * math.cos(math.pi * j / 14), y + r * math.sin(math.pi * j / 14)) for j in range(15)]
            k.poly(stone, *[F(a, b, 0) for a, b in arc])
            k.grid(roof, [[F(a, b, 0.5) for a, b in arc], [F(a, b, -16) for a, b in arc]], angle=40)
            k.grid(trim, [[F(s + q * math.cos(math.pi * j / 14), y + q * math.sin(math.pi * j / 14), d) for j in range(15)] for q, d in ((r, 0.7), (r - 0.9, 0.7), (r - 0.9, 0.05))], angle=30)
            q = r * 0.42
            k.grid(trim, [disc(F, e, d, s, y + r * 0.36, 18) for e, d in ((q, 0.05), (q, 0.45), (q * 0.82, 0.45), (q * 0.82, 0.1))], True, 30)
            k.poly(bronze if s else dark, *disc(F, q * 0.82, 0.12, s, y + r * 0.36, 18))
        k.cornice(trim, F, -17.6, 17.6, [(0, 46.2), (0.5, 46.6), (1.1, 47.6), (1.1, 48.2), (0, 48.3)])
        for s in (-16.4, -7.6, 7.6, 16.4):
            k.box(trim, (1.5, 36, 0.9), (s, 12, 0.3), F)
            k.box(trim, (1.9, 1.4, 1.3), (s, 45, 0.4), F)
        # The doors in their arches, the band of figures over them, a row of narrow windows between little columns.
        for s, w, h in ((0, 2.9, 9.0), (-12, 1.7, 6.6), (12, 1.7, 6.6)):
            bowed(k, bronze, trim, F, s, 12.2, 12.2 + h + w, w, 0.45, False, 10)
            k.grid(trim, [[F(s + e * math.cos(math.pi * j / 10), 12.2 + h + e * math.sin(math.pi * j / 10), d) for j in range(11)] for e, d in ((w + 0.8, 0.1), (w + 0.8, 0.9), (w + 1.7, 0.9), (w + 1.7, 0.1))], angle=30)
            for q in (-1, 1):
                k.column(trim, F, s + q * (w + 1.2), 0.7, 12.2, 12.2 + h, 0.42, 8)
        k.cornice(trim, F, -17.4, 17.4, [(0, 27.2), (0.7, 27.7), (0.7, 28.2), (0, 28.3)], False)
        for s, n in ((-12, 4), (0, 7), (12, 4)):
            for i in range(n):
                t = s + (i - (n - 1) / 2) * 1.75
                statue(k, bronze, F(t, 23.0 if s else 24.2, 0.35), 3.2 if s else 2.8, triangles=40)
        for s, n, w in ((0, 5, 0.85), (-12, 3, 0.8), (12, 3, 0.8)):
            for i in range(n):
                bowed(k, dark, trim, F, s + (i - (n - 1) / 2) * 2.7, 30.4, 42.4, w, 0.3, True, 8)
            for i in range(n + 1):
                k.column(trim, F, s + (i - n / 2) * 2.7, 0.6, 29.4, 41.0, 0.26, 6)
        # The corner blocks' walls, either side of the arm.
        for q in (-1, 1):
            C = facing(ax * 31.5 + (1 - abs(ax)) * q * 24.4, az * 31.5 + (1 - abs(az)) * q * 24.4, ax, az)
            for y in (27.4, 46.8):
                k.cornice(trim, C, -7.2, 7.2, [(0, y - 0.6), (0.7, y), (0.7, y + 0.6), (0, y + 0.8)])
            bowed(k, dark, trim, C, 0, 14.0, 23.6, 1.8, 0.45, True, 10)
            for t in (-2.7, 0, 2.7):
                bowed(k, dark, trim, C, t, 30.4, 42.4, 0.85, 0.3, True, 8)
            for t in (-6.2, 6.2):
                k.box(trim, (1.3, 36, 0.8), (t, 11, 0.25), C)
    # The four belfries, eight-sided, a gold dome on each.
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = a * 23.6, b * 23.6
            k.box(trim, (12.6, 1.4, 12.6), (x, 48, z))
            k.turned(stone, [(5.5, 49.2), (5.5, 51.6), (4.7, 51.6)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            k.turned(dark, [(3.7, 51.6), (3.7, 63)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i in range(8):
                G = around(TAU * i / 8, 4.9 * math.cos(math.pi / 8), 0, x, z)
                k.arch(stone, G, -1.88, 1.88, 51.6, 63.4, 0, 1.15, 59.8, 52.6, 0.9, 8, (0.3, 0.16))
                k.box(trim, (2.3, 0.9, 0.2), (0, 51.8, 0.05), G)
                k.column(trim, around(TAU * (i + 0.5) / 8, 5.0, 0, x, z), 0, 0, 51.6, 63, 0.36, 6)
            k.turned(trim, [(4.9, 63.2), (5.7, 63.9), (5.7, 64.7), (4.5, 65.0), (4.4, 67.2), (4.9, 67.5)], 16, (x, 0, z), angle=30)
            k.turned(gold, [(4.7, 67.4), (5.35, 69.2), (5.3, 71.2), (4.5, 73.6), (3.0, 75.8), (1.4, 77.6), (0.6, 79.2), (0.3, 80.6)], 24, (x, 0, z), angle=50)
            for i in range(12):
                c, s_ = math.cos(TAU * i / 12), math.sin(TAU * i / 12)
                k.pipe(gold, [(x + c * r, y, z + s_ * r) for r, y in ((4.75, 67.6), (5.42, 69.2), (5.38, 71.2), (4.58, 73.6), (3.06, 75.8), (1.44, 77.6))], 0.12, 4, caps=False)
            cross(x, 80.4, z, 5.0)
    # The drum under the great dome: sixteen tall windows, columns between, and the dome itself, ribbed.
    k.turned(stone, [(19.6, 55), (19.6, 58.6), (18.6, 59.4), (17.4, 59.6), (16.6, 60), (16.6, 77)], 48, angle=30)
    for i in range(16):
        G = around(TAU * i / 16, 16.55, 0)
        bowed(k, dark, trim, G, 0, 62.0, 73.4, 1.35, 0.4, True, 10)
        J = around(TAU * (i + 0.5) / 16, 16.9, 0)
        k.column(trim, J, -0.75, 0.1, 60.2, 74.4, 0.5, 8)
        k.column(trim, J, 0.75, 0.1, 60.2, 74.4, 0.5, 8)
        k.box(trim, (2.8, 0.9, 1.2), (0, 74.2, 0), J)
    k.turned(trim, [(16.6, 75), (17.9, 75.8), (18.6, 76.9), (18.6, 78.0), (17.0, 78.4), (16.6, 78.6), (16.6, 80.6), (17.0, 81.0)], 48, angle=30)
    dome = [(16.4, 80.8), (17.1, 83.4), (17.2, 86.0), (16.5, 89.2), (14.8, 92.6), (12.0, 96.0), (8.4, 99.2), (4.9, 102.0), (2.4, 104.6), (1.2, 107.0), (0.7, 109.2)]
    k.turned(gold, dome, 48, angle=50)
    for i in range(24):
        c, s_ = math.cos(TAU * i / 24), math.sin(TAU * i / 24)
        k.pipe(gold, [(c * (r + 0.1), y, s_ * (r + 0.1)) for r, y in dome[:-2]], 0.2, 4, caps=False)
    cross(0, 109.0, 0, 9.0)
    return k.node("christ-the-saviour", 6.0, 0.5, 14, broad=True)


BUILD = {"christ-the-saviour": christ_the_saviour, "wien-rathaus": wien_rathaus, "matthias-church": matthias_church, "fishermans-bastion": fishermans_bastion}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
