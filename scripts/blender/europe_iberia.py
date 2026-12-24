"""Seville's great timber parasols and Lisbon's tower in the river for City Drive, as europe.py.
  python europe_iberia.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_castles import battled  # noqa: E402,F401
from europe_neva import spread  # noqa: E402
from europe_west import block, bowed, off  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402

# The edge of the parasols, seen from above (the map's own).
LEAF = [(-9.5, 26), (-10.5, 28.5), (-12, 29), (-41.5, 23.5), (-43, 20), (-46, 14.5), (-45, 2), (-41.5, -9), (-33.5, -10), (-27, -11.5), (-26, -16), (-30.5, -18), (-35.5, -19), (-36.5, -21.5), (-31, -33.5), (-29, -35.5), (-22, -35.5), (-21, -37),
        (-21.5, -39), (-34, -42), (-36, -52), (-33.5, -64.5), (-24.5, -65.5), (-14.5, -62.5), (-7, -65.5), (1, -64), (7, -58.5), (9, -55), (12, -56), (12.5, -69), (17, -74.5), (23, -75.5), (30, -69), (38.5, -68.5), (39.5, -61), (37.5, -57.5), (34, -58), (32.5, -51.5), (34, -48),
        (33.5, -37), (30, -31.5), (27, -20.5), (25.5, -7), (21, 4), (15, 7.5), (7.5, 7.5), (1, 2.5), (-4.5, 8.5), (-10, 13), (-7.5, 17), (-9.5, 23)]
STEMS = [(-27, 6, 3.4), (13, -12, 3.6), (19, -38, 2.6), (-24, -53, 3.2), (2, -50, 2.8), (25, -63, 3.0)]


def inside(x, z):
    hit = False
    for (ax, az), (bx, bz) in zip(LEAF, LEAF[1:] + LEAF[:1]):
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax:
            hit = not hit
    return hit


def shore(x, z):
    """How far a spot is from the parasols' edge."""
    best = 1e9
    for (ax, az), (bx, bz) in zip(LEAF, LEAF[1:] + LEAF[:1]):
        l = (bx - ax) ** 2 + (bz - az) ** 2
        t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l))
        best = min(best, math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)))
    return best


def parasols():
    k = Kit()
    wood, base, paving = mat("se_wood", 0xE0CFA8, 0.75), mat("se_base", 0xD9D5CB, 0.9), mat("se_paving", 0x9C968B, 0.95)
    rail_, dark = mat("se_rail", 0xC9CCCE, 0.5, 0.5), mat("se_dark", 0x3A3D42, 0.5, 0.2)

    def heights(x, z):
        """The canopy's top and its underside there: high and thick over the stems, thin and lifted at the edge."""
        near = min(max(0.0, math.hypot(x - a, z - b) - r) for a, b, r in STEMS)
        rim = min(1.0, shore(x, z) / 7.0)
        top = 22.6 + 3.4 * math.sin(x * 0.052 + 0.6) * math.cos(z * 0.047 + 0.5) + 2.2 * (1 - min(near / 16, 1)) - 1.4 * (1 - rim)
        deep = 1.3 + 2.2 * rim + 15.0 * max(0.0, 1 - near / 7.5) ** 2.6
        return top, max(5.6, top - deep)

    step, fine = 2.4, 1.6
    for way in (0, 1):
        for i in range(-23, 24):
            u = i * step + (-24 if way else -3)
            run = []
            for j in range(-34, 35):
                v = j * fine + (-3 if way else -24)
                x, z = (v, u) if way else (u, v)
                if inside(x, z):
                    run.append((x, z))
                elif run:
                    sheet(k, wood, run, heights)
                    run = []
            if run:
                sheet(k, wood, run, heights)
    # The stems: fins of timber round a core, on white concrete feet; the raised square they stand on, and its stairs.
    for a, b, r in STEMS:
        k.turned(base, [(r + 1.3, 0), (r + 0.7, 2.6), (r + 0.5, 5.6), (r - 0.4, 5.9), (0.1, 5.9)], 24, (a, 0, b), angle=40)
        k.turned(dark, [(r * 0.62, 5.6), (r * 0.62, 20)], 16, (a, 0, b), angle=40)
        for i in range(14):
            q = TAU * i / 14
            c, s = math.cos(q), math.sin(q)
            for d in (-0.09, 0.09):
                k.poly(wood, *[(a + c * m - s * d, y, b + s * m + c * d) for m, y in ((r * 0.5, 5.8), (r * 0.98, 5.8), (r * 0.92, 11), (r * 1.25, 15.5), (r * 2.1, 19), (r * 0.5, 20))])
    # The walk along the top.
    path = [(-24, 10), (-32, 2), (-28, -8), (-29, -24), (-27, -34), (-26, -48), (-12, -56), (0, -52), (10, -44), (22, -46), (26, -60)]
    pts = []
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        for t in range(3):
            pts.append((mix(ax, bx, t / 3), mix(az, bz, t / 3)))
    pts.append(path[-1])
    rows = [[], [], [], []]
    for i, (x, z) in enumerate(pts):
        p, q = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        l = math.hypot(q[0] - p[0], q[1] - p[1])
        nx, nz = -(q[1] - p[1]) / l, (q[0] - p[0]) / l
        y = heights(x, z)[0] + 0.7
        for g, (d, h) in enumerate(((-1.4, 1.3), (-1.4, 0), (1.4, 0), (1.4, 1.3))):
            rows[g].append((x + nx * d, y + h, z + nz * d))
        for d in (-1.4, 1.4):
            k.pipe(rail_, [(x + nx * d, y - 0.4, z + nz * d), (x + nx * d * 1.2, y + 1.3, z + nz * d * 1.2)], 0.06, 4)
    k.grid(paving, rows[1:3], angle=20)
    for g in (0, 3):
        k.pipe(rail_, rows[g], 0.08, 5)
        k.pipe(rail_, [(x, y - 0.55, z) for x, y, z in rows[g]], 0.04, 4)
    return k.node("setas", 9.0, 0.5, 12)


def sheet(k, m, run, heights):
    """One board of the lattice, on edge: its top and its bottom follow the canopy."""
    if len(run) < 2:
        return
    top, low = [], []
    for x, z in run:
        a, b = heights(x, z)
        top.append((x, a, z))
        low.append((x, b, z))
    dx, dz = (0.0, 0.07) if abs(run[1][0] - run[0][0]) > 0.1 else (0.07, 0.0)
    for s in (-1, 1):
        k.grid(m, [[(x + s * dx, y, z + s * dz) for x, y, z in top], [(x + s * dx, y, z + s * dz) for x, y, z in low]], angle=60)


# ------------------------------------------------------------------------ Lisbon: the tower of Belém
def belem_tower():
    # x landwards ( north ), z east; 0 is the water. A six-sided bulwark into the river, the tower standing behind it.
    k = Kit()
    stone, trim, dark = mat("bt_stone", 0xCFC3AC, 0.93), mat("bt_trim", 0xDED4C0, 0.92), mat("bt_dark", 0x34332F, 0.7)
    wet, cross_, wood = mat("bt_wet", 0x7E7868, 0.95), mat("bt_cross", 0xB7A78B, 0.93), mat("bt_wood", 0x6A5138, 0.9)
    bulwark = [(10.5, 10.4), (-14.5, 10.5), (-20.6, 3.4), (-20.4, -6.8), (-14.4, -13.9), (10.5, -13.8)]

    def rope(F, a, b, y, r=0.2, d=0.12):
        """The carved rope that runs round every storey."""
        k.pipe(trim, [F(a, y, d), F(b, y, d)], r, 6, caps=False)

    def shields(F, a, b, y, w=1.5):
        """Battlements cut as shields, a cross on each."""
        n = max(1, round((b - a) / (w * 1.32)))
        for i in range(n):
            s = mix(a, b, (i + 0.5) / n)
            pts = [(-w / 2, 1.7), (-w / 2, 0.55), (-w * 0.3, 0.12), (0, -0.05), (w * 0.3, 0.12), (w / 2, 0.55), (w / 2, 1.7)]
            for d in (0.16, -0.3):
                k.poly(stone, *[F(s + p, y + q, d) for p, q in pts])
            k.grid(stone, [[F(s + p, y + q, d) for p, q in pts] for d in (0.16, -0.3)], True, 20)
            k.box(cross_, (0.2, 1.05, 0.1), (s, y + 0.4, 0.17), F)
            k.box(cross_, (0.8, 0.2, 0.1), (s, y + 0.85, 0.17), F)

    def pepperpot(x, z, y, r=1.25, h=2.6, low=3.4):
        """A little round watchtower on a cone of mouldings, its ribbed cap like half a melon."""
        k.turned(stone, [(0.12, y - low), (r * 0.5, y - low * 0.55), (r * 0.8, y - low * 0.2), (r * 1.14, y), (r * 1.14, y + 0.25), (r, y + 0.35), (r, y + h), (r * 1.2, y + h + 0.2), (r * 1.2, y + h + 0.45), (r, y + h + 0.5)], 12, (x, 0, z), angle=35)
        rows = []
        for j in range(6):
            a = math.pi / 2 * j / 5.4
            rows.append([(x + math.cos(TAU * i / 24) * r * (1.04 if i % 2 else 0.92) * math.cos(a), y + h + 0.5 + r * 1.15 * math.sin(a), z + math.sin(TAU * i / 24) * r * (1.04 if i % 2 else 0.92) * math.cos(a)) for i in range(24)])
        k.grid(trim, rows, True, 50)
        k.turned(trim, [(r * 0.24, y + h + 0.5 + r * 1.1), (r * 0.34, y + h + 0.7 + r * 1.2), (r * 0.12, y + h + 0.9 + r * 1.3), (r * 0.26, y + h + 1.1 + r * 1.4), (0.04, y + h + 1.6 + r * 1.5)], 8, (x, 0, z), angle=40)
        for i in range(4):
            G = around(TAU * (i + 0.5) / 4, r, 0, x, z)
            k.poly(dark, G(-0.22, y + 0.9, 0.05), G(0.22, y + 0.9, 0.05), G(0.22, y + 1.9, 0.05), G(-0.22, y + 1.9, 0.05))

    # The bulwark: a battered foot, round gunports low down, the shields along the top, a watchtower on every corner.
    n = len(bulwark)
    cx, cz = -5.0, -1.6
    grow = lambda p, q: (cx + (p[0] - cx) * q, cz + (p[1] - cz) * q)  # noqa: E731
    k.poly(stone, *[(x, 6.4, z) for x, z in bulwark])
    for i in range(n):
        a, b = bulwark[i], bulwark[(i + 1) % n]
        A, B = grow(a, 1.06), grow(b, 1.06)
        k.poly(wet, (A[0], -4, A[1]), (B[0], -4, B[1]), (B[0], 1.6, B[1]), (A[0], 1.6, A[1]))
        k.poly(stone, (A[0], 1.6, A[1]), (B[0], 1.6, B[1]), (b[0], 2.2, b[1]), (a[0], 2.2, a[1]))
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, nz = (b[1] - a[1]) / l, -(b[0] - a[0]) / l
        if nx * ((a[0] + b[0]) / 2 - cx) + nz * ((a[1] + b[1]) / 2 - cz) < 0:
            nx, nz = -nx, -nz
        F = facing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz)
        k.poly(stone, F(-l / 2, 2, 0), F(l / 2, 2, 0), F(l / 2, 7.4, 0), F(-l / 2, 7.4, 0))
        k.poly(stone, F(-l / 2, 6.4, -0.5), F(l / 2, 6.4, -0.5), F(l / 2, 7.4, -0.5), F(-l / 2, 7.4, -0.5))
        k.poly(stone, F(-l / 2, 7.4, -0.5), F(l / 2, 7.4, -0.5), F(l / 2, 7.4, 0), F(-l / 2, 7.4, 0))
        rope(F, -l / 2, l / 2, 6.0)
        rope(F, -l / 2, l / 2, 2.3, 0.16)
        if nx < 0.5:
            shields(F, -l / 2 + 1.2, l / 2 - 1.2, 7.4)
            for s in spread(-l / 2 + 2.4, l / 2 - 2.4, 4.4):
                bowed(k, dark, trim, F, s, 3.2, 4.9, 0.6, 0.18, False, 8)
    for (x, z) in bulwark[1:5] + [(9.4, 10.6), (9.4, -14.0)]:
        pepperpot(*grow((x, z), 1.02), 6.2)
    k.box(stone, (9.0, 1.2, 7.0), (-6, 6.4, -1.8))
    for F, w in ((facing(-1.5, -1.8, 1, 0), 3.5), (facing(-10.5, -1.8, -1, 0), 3.5), (facing(-6, 1.7, 0, 1), 4.5), (facing(-6, -5.3, 0, -1), 4.5)):
        for s in spread(-w + 0.3, w - 0.3, 1.5):
            k.box(trim, (0.3, 1.1, 0.3), (s, 7.6, -0.2), F)
        k.box(trim, (2 * w, 0.26, 0.4), (0, 8.7, -0.2), F)
    statue(k, trim, (-1.9, 7.6, -1.8), 2.4, math.pi, triangles=120)
    k.box(trim, (1.4, 0.4, 1.4), (-1.4, 10.4, -1.8), taper=0.3)

    # The tower: four storeys, a gallery on brackets round its terrace, a smaller storey above with a watchtower on each corner.
    x0, x1, z0, z1 = 10.2, 21.2, -8.6, 5.4
    block(k, stone, x0, x1, z0, z1, 22, -4)
    mx, mz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    walls = [(facing(x0, mz, -1, 0), hz, "river"), (facing(x1, mz, 1, 0), hz, "land"), (facing(mx, z1, 0, 1), hx, "east"), (facing(mx, z0, 0, -1), hx, "west")]
    for F, w, side in walls:
        k.box(wet, (2 * w + 0.5, 5.6, 0.3), (0, -4, 0.1), F)
        for y in (6.4, 12.6, 18.0):
            rope(F, -w - 0.15, w + 0.15, y)
        for s in (-w * 0.5, w * 0.5):
            bowed(k, dark, trim, F, s, 14.0, 16.4, 0.55, 0.2, True, 8)
            if side != "river":
                bowed(k, dark, trim, F, s, 8.4, 10.6, 0.5, 0.2, True, 8)
        # The arms of the kingdom, between two spheres.
        k.box(trim, (1.8, 2.2, 0.3), (0, 15.2, 0.1), F)
        for q in (-1.9, 1.9):
            k.ball(trim, 0.42, F(q, 16.2, 0.3), segs=8, rings=6)
        # A small balcony on brackets, or the long one of seven arches towards the river.
        if side == "river":
            k.box(trim, (11.4, 0.4, 1.7), (0, 9.2, 0.8), F)
            k.box(stone, (11.4, 0.5, 2.0), (0, 13.2, 0.9), F)
            k.poly(dark, F(-5.6, 9.6, 0.06), F(5.6, 9.6, 0.06), F(5.6, 13.2, 0.06), F(-5.6, 13.2, 0.06))
            for i in range(7):
                s = -5.6 + (i + 0.5) * 1.6
                k.arch(stone, off(F, 1.55), s - 0.8, s + 0.8, 9.6, 13.2, s, 0.62, 11.9, 9.6, 0.25, 8, (0.12, 0.08))
                k.box(trim, (1.3, 0.16, 0.2), (s, 10.7, 1.5), F)
            for i in range(9):
                k.box(trim, (0.4, 1.0, 1.4), (-5.4 + i * 1.35, 8.2, 0.7), F, 1.0)
        else:
            k.box(trim, (3.0, 0.4, 1.3), (0, 8.0, 0.6), F)
            k.box(stone, (3.0, 1.1, 1.3), (0, 8.4, 0.6), F)
            for s in (-1.2, 0, 1.2):
                k.box(trim, (0.35, 0.9, 1.0), (s, 7.1, 0.5), F)
                bowed(k, dark, trim, off(F, 1.25), s, 9.5, 11.0, 0.34, 0.12, False, 6)
            k.box(stone, (3.0, 1.9, 1.3), (0, 9.5, 0.6), F)
            k.add(trim, [F(-1.7, 11.4, 1.5), F(1.7, 11.4, 1.5), F(1.7, 11.4, 0), F(-1.7, 11.4, 0), F(0, 12.6, 0)], [(0, 1, 4), (1, 2, 4), (0, 4, 3)], 20)
        # The gallery: brackets, a walk, the shields.
        for s in spread(-w - 0.6, w + 0.6, 1.15):
            k.box(trim, (0.45, 1.5, 0.9), (s, 20.4, 0.4), F)
        k.box(stone, (2 * w + 2.2, 0.7, 1.1), (0, 21.8, 0.55), F)
        k.poly(stone, F(-w - 1.1, 23.2, 0.6), F(w + 1.1, 23.2, 0.6), F(w + 1.1, 23.2, 1.1), F(-w - 1.1, 23.2, 1.1))
        for d in (0.6, 1.1):
            k.poly(stone, F(-w - 1.1, 22.4, d), F(w + 1.1, 22.4, d), F(w + 1.1, 23.2, d), F(-w - 1.1, 23.2, d))
        shields(off(F, 0.95), -w - 0.9, w + 0.9, 23.2, 1.3)
    k.poly(stone, (x0 - 1, 22.45, z0 - 1), (x1 + 1, 22.45, z0 - 1), (x1 + 1, 22.45, z1 + 1), (x0 - 1, 22.45, z1 + 1))
    q = 1.7
    block(k, stone, x0 + q, x1 - q, z0 + q, z1 - q, 29.6, 22)
    for F, w, d in ((facing(x0 + q, mz, -1, 0), hz - q, 0), (facing(x1 - q, mz, 1, 0), hz - q, 0), (facing(mx, z1 - q, 0, 1), hx - q, 0), (facing(mx, z0 + q, 0, -1), hx - q, 0)):
        rope(F, -w, w, 28.6)
        for s in (-w * 0.45, w * 0.45):
            bowed(k, dark, trim, F, s, 24.4, 27.0, 0.6, 0.2, True, 8)
        n = max(2, round(2 * w / 1.7))
        for i in range(n):
            s = mix(-w, w, (i + 0.5) / n)
            k.box(stone, (1.0, 0.9, 0.45), (s, 29.6, -0.2), F)
            k.add(stone, [F(s - 0.5, 30.5, 0.02), F(s + 0.5, 30.5, 0.02), F(s + 0.5, 30.5, -0.42), F(s - 0.5, 30.5, -0.42), F(s, 31.4, -0.2)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 20)
    for x in (x0 + q, x1 - q):
        for z in (z0 + q, z1 - q):
            pepperpot(x, z, 28.8, 0.85, 2.0, 2.0)
    # The footbridge from the shore.
    k.box(wood, (3.0, 0.25, 34), (17, 3.4, z1 + 17))
    for i in range(10):
        for s in (-1.45, 1.45):
            k.box(wood, (0.16, 6.4, 0.16), (17 + s, -2.0, z1 + 1 + i * 3.6))
    for s in (-1.45, 1.45):
        k.box(wood, (0.12, 0.14, 34), (17 + s, 4.5, z1 + 17))
    k.arch(trim, off(facing(mx, z1, 0, 1), 0.35), -0.1, 3.7, 3.4, 7.6, 1.5, 1.0, 5.2, 3.5, 0.5, 8, (0.35, 0.2), dark)
    return k.node("belem-tower", 5.0, 0.5, 14)


BUILD = {"setas": parasols, "belem-tower": belem_tower}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
