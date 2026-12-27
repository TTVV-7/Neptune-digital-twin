"""The Horseshoe Bay ferry terminal for City Drive: the raised deck the cars wait on, the lattice frames that lift the three car ramps, the waiting halls and their glazed walkways,
the fender walls, and the white floating fenders beside the first berth.
  python horseshoe.py OUT horseshoe-berths [preview]    ( x east, z south of 49.3760, -123.2730; y 0 the water )
Plan and heights are from OpenStreetMap and Canada's public lidar; the look is from photos looked at only. The roads and the marina's floats are the game's own."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from glasstower import lid, out, right, slab, wrap  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from painted import look  # noqa: E402
from tsawwassen import steps, tools  # noqa: E402

DECK = ((48, 76, 105, 132, 164, 172), (12.6, 13.0, 13.4, 14.2, 15.7, 15.8))


def terminal(name):
    t = tools(5.0)
    k, conc, clad, top, hall, tar, steel, face = t.k, t.conc, t.clad, t.top, t.hall, t.tar, t.steel, t.face
    white, grey, frame, yellow, red = t.white, t.grey, t.frame, t.yellow, t.red
    rust = t.pile

    def lattice(x, z, high, w=3.0, foot=5.0):
        """A square tower of white steel tubes, braced crosswise on every side."""
        c = [(x - w / 2, z - w / 2), (x + w / 2, z - w / 2), (x + w / 2, z + w / 2), (x - w / 2, z + w / 2)]
        for a, b in c:
            k.pipe(white, [(a, foot, b), (a, high, b)], 0.2, 7)
        lv = np.linspace(foot, high, max(2, round((high - foot) / 3.0)) + 1)
        for n, (y0, y1) in enumerate(zip(lv, lv[1:])):
            for i in range(4):
                a, b = c[i], c[(i + 1) % 4]
                k.pipe(white, [(a[0], y1, a[1]), (b[0], y1, b[1])], 0.12, 5)
                p, q = (a, b) if n % 2 else (b, a)
                k.pipe(white, [(p[0], y0, p[1]), (q[0], y1, q[1])], 0.09, 5)

    def portal(x0, x1, z, high):
        """What lifts a ramp's outer end: a lattice tower each side on a cell of sheet steel, a braced walkway across the top with the winches on it."""
        for x in (x0 + 1.7, x1 - 1.7):
            ring = right([(x - 2.8, z - 4.6), (x + 2.8, z - 4.6), (x + 2.8, z + 4.6), (x - 2.8, z + 4.6)])
            wrap(steel, ring, ring, -1.6, 5.0, 5.6, 8.0)
            slab(conc, out(ring, 0.15), 5.0, 5.4)
            lattice(x, z - 2.2, high - 1.4, 2.8, 5.3)
            lattice(x, z + 2.2, high - 1.4, 2.8, 5.3)
            k.box(grey, (2.0, 1.3, 1.6), (x, high, z + 1.4))
            k.pipe(red, [(x - 0.9, high + 0.7, z - 1.2), (x + 0.9, high + 0.7, z - 1.2)], 0.65, 10)
            k.pipe(rust, [(x + (1.5 if x < (x0 + x1) / 2 else -1.5), high - 1.4, z - 1.2), (x + (1.8 if x < (x0 + x1) / 2 else -1.8), 10.6, z - 1.2)], 0.07, 4)
        for s in (-1.7, 1.7):
            for y in (high - 1.6, high - 0.1):
                k.pipe(white, [(x0, y, z + s), (x1, y, z + s)], 0.17, 6)
            n = round((x1 - x0) / 2.6)
            for i in range(n):
                a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
                k.pipe(white, [(a, high - (1.6 if i % 2 else 0.1), z + s), (b, high - (0.1 if i % 2 else 1.6), z + s)], 0.08, 5)
                k.pipe(white, [(a, high, z + s), (a, high + 1.05, z + s)], 0.04, 4)
            k.pipe(white, [(x0, high + 1.05, z + s), (x1, high + 1.05, z + s)], 0.05, 4)
        k.box(grey, (x1 - x0, 0.12, 3.4), ((x0 + x1) / 2, high - 0.12, z))

    def flap(x, z, dx, dz, y0, y1, w=6.6, long=6.0):
        """A ramp's last leaf, lifted clear when there's no ship: brown ribbed steel."""
        n = math.hypot(dx, dz)
        ux, uz = dx / n, dz / n
        q = lambda s, v, up: (x + ux * s - uz * v, y0 + (y1 - y0) * s / long + up, z + uz * s + ux * v)  # noqa: E731
        k.poly(brown, *[q(s, v, 0.25) for s, v in ((0, -w / 2), (0, w / 2), (long, w / 2), (long, -w / 2))])
        k.poly(brown, *[q(s, v, 0.0) for s, v in ((long, -w / 2), (long, w / 2), (0, w / 2), (0, -w / 2))])
        for i in range(7):
            v = -w / 2 + w * i / 6
            k.pipe(brown, [q(0, v, -0.15), q(long, v, -0.15)], 0.13, 4)

    def raft(a, b, side):
        """A floating fender: white tubes a ship's length of them, with a rust-streaked panel on a strut every few metres, facing `side` of the way from a to b."""
        long = math.dist(a, b)
        ux, uz = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        nx, nz = -uz * side, ux * side
        for v, r in ((0.0, 0.62), (-3.4, 0.62)):
            k.pipe(white, [(a[0] + nx * v, 0.35, a[1] + nz * v), (b[0] + nx * v, 0.35, b[1] + nz * v)], r, 10)
        for x, z, _, _ in steps([a, b], 4.6):
            c = lambda s, v: (x + ux * s + nx * v, z + uz * s + nz * v)  # noqa: E731,B023
            slab(face, right([c(-0.75, -0.3), c(0.75, -0.3), c(0.75, 0.7), c(-0.75, 0.7)]), -0.4, 4.3)
            p, q = c(0, -0.3), c(0, -3.4)
            k.pipe(white, [(p[0], 3.4, p[1]), (q[0], 0.7, q[1])], 0.3, 8)
            k.pipe(white, [(p[0], 0.5, p[1]), (q[0], 0.5, q[1])], 0.26, 7)
            m = c(2.3, -3.4)
            k.pipe(white, [(p[0], 0.5, p[1]), (m[0], 0.5, m[1])], 0.14, 5)

    brown = mat("tsw_brown", 0x5d4a40, 0.8)

    # ---- The deck, just under the roads on it, and the first ramp's own.
    over = lambda x, z: float(np.interp(z, *DECK)) - 0.14  # noqa: E731
    t.floor([(94, 47), (124, 44), (133, 58), (137, 100), (135, 130), (129, 150), (125, 172), (117.6, 172), (109, 150), (103, 132), (96, 82), (89, 84), (84, 80)], over)
    t.floor([(61.6, 50), (71.4, 50), (72, 78), (80, 89), (88, 98), (88, 120), (79, 120), (74, 102), (62, 84)], 12.42)
    for line in ([(133.4, 58), (137.4, 100), (135.4, 130), (129.4, 150), (125.4, 172)], [(108.6, 150), (102.6, 132), (95.6, 84)]):
        for (a, b), (c, d) in zip(line, line[1:]):                          # a rail along its open edges
            ya, yb = over(a, b), over(c, d)
            for h in (0.6, 1.1):
                k.pipe(white, [(a, ya + h, b), (c, yb + h, d)], 0.06, 4)
        for x, z, _, _ in steps(line, 3.0):
            k.pipe(white, [(x, over(x, z), z), (x, over(x, z) + 1.1, z)], 0.05, 4)
    for x, z in ((98, 88), (106, 128), (118, 84), (121, 116), (132, 84), (131, 126)):   # lamps
        y = over(x, z)
        k.pipe(grey, [(x, y, z), (x, y + 9, z)], [0.16, 0.1], 7)
        k.box(grey, (2.6, 0.18, 0.5), (x, y + 9, z))

    # ---- The three ramps.
    portal(54.5, 79.0, 45.5, 18.7)
    portal(88.0, 112.0, 9.5, 17.2)
    portal(125.4, 150.4, -19.0, 16.7)
    flap(143, -29, 5, -28, 9.6, 12.8)
    for x in (55.0, 79.0):
        ring = right([(x - 3, 26), (x + 3, 26), (x + 3, 40.4), (x - 3, 40.4)])
        wrap(steel, ring, ring, -1.6, 6.6, 5.6, 8.0)
        slab(conc, out(ring, 0.15), 6.6, 7.0)

    # ---- The waiting halls, the walkways, the towers people board by.
    t.room([(95, 28), (92, 46), (88, 48), (73, 61), (72, 60), (72, 52), (76, 49), (79, 27)], 9.8, 17.3, legs=[(80, 32), (91, 32), (79, 46), (88, 44), (75, 56)])
    t.room([(106, 35), (119, 35), (127, 15), (128, 0), (116, -1), (114, 21), (107, 21)], 9.8, 16.3, legs=[(109, 25), (117, 31), (122, 18), (118, 4), (125, 4)])
    t.walkway([(88, 27), (88, 6)], 13.2, 3.3)
    t.tower(87, 1.6, 0, 19.0, (93.5, -1))
    t.walkway([(123, -1), (129, -29)], [12.0, 14.0], 3.2)
    t.tower(129.4, -34, 0, 22.2, (137, -36))
    t.walkway([(75, 60), (71.6, 66), (71.6, 73), (59, 73), (59, 78), (70, 145), (75, 185), (62, 197)], [9.6, 9.0, 8.9, 8.9, 8.9, 13.0, 15.4, 15.6], 3.1, base=3.0, gap=13)
    ring = right([(146, 3), (157, 3), (157, 38), (146, 38)])
    wrap(clad, ring, ring, 3.0, 11.6, 6.0, 6.0)
    wrap(hall, ring, ring, 11.6, 15.7, 9.0, 4.1)
    slab(clad, out(ring, 0.6), 15.7, 16.3, over=False)
    lid(top, out(ring, 0.6), 16.3)
    # The foot passengers' building in the village.
    ring = right([(26, 200), (25, 214), (38, 227), (51, 239), (58, 243), (66, 236), (57, 217), (49, 208), (41, 201)])
    wrap(clad, ring, ring, 3.0, 10.2, 6.0, 6.0)
    wrap(hall, ring, ring, 10.2, 18.4, 9.0, 8.2)
    slab(clad, out(ring, 1.3), 18.4, 19.0, over=False)
    lid(top, out(ring, 1.3), 19.0)
    for x, z, w in ((36, 212, 5), (49, 226, 6)):
        slab(clad, [(x - w / 2, z - 2), (x + w / 2, z - 2), (x + w / 2, z + 2), (x - w / 2, z + 2)], 19.0, 20.6, under=False)
    # The control tower beside the way in.
    sq = lambda r: right([(113.4 - r, 163 - r), (113.4 + r, 163 - r), (113.4 + r, 163 + r), (113.4 - r, 163 + r)])  # noqa: E731
    wrap(conc, sq(2.4), sq(2.4), 5.0, 18.6, 6.0, 6.0)
    slab(clad, sq(3.6), 18.2, 19.2)
    wrap(hall, sq(3.2), sq(3.5), 19.2, 21.9, 9.0, 2.7)
    slab(clad, sq(4.1), 21.9, 22.4, over=False)
    lid(top, sq(4.1), 22.4)
    k.pipe(white, [(113.4, 22.4, 163), (113.4, 27, 163)], [0.12, 0.05], 5)

    # ---- What the ships slide in against.
    t.fender([(81, 20), (83, -15), (87, -37), (83, -62), (84, -90)], y=6.2, gap=15)
    t.fender([(121, -20), (126, -46), (130, -70), (134, -97)], y=6.2, gap=15)
    t.cell(84, -95, 4.2, 6.0, lamp=True)
    t.cell(138, -103, 5.0, 6.0, lamp=True)
    raft((29, -66), (36, -40), -1)
    raft((30, -35), (41, -10), -1)
    raft((37, -8), (46, 18), -1)
    for x, z in ((26, -70), (34.5, -37.5), (39, -9), (45, 22)):             # the piles that hold them
        k.pipe(rust, [(x, -3, z), (x, 6.4, z)], 0.5, 10)
        k.pipe(yellow, [(x, 6.4, z), (x, 6.7, z)], 0.52, 10)
    for x, z in ((167, -63), (175, -90), (186, -116), (195, -143), (206, -165), (216, -192)):
        t.cell(x, z, 2.6, 5.0)
    return t.finish(name)


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [terminal(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (100, 5, 60), 130, ((200, 35), (140, 30), (320, 30), (20, 30)), 1200)
