"""Vancouver's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped
buildings each takes the place of).

    ~/bl/bin/python scripts/blender/vancouver.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint and storey heights on the open map (metres, y up, +x along the
heading icon-places.js gives it, +z to the right of that), and from what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mathutils import Vector  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402


def cement_silos():
    # The cement works on Granville Island: six silos 22 m tall in a row, painted all round, a conveyor along their heads, the grey
    # bins past them, the batching tower and its steel silos behind. (Theirs is a mural by two artists; these patterns are our own.)
    # x runs south-east along the row, z to the south-west; measured off lidar.
    k = Kit()
    paint = [mat("cs_p%d" % i, c, 0.82) for i, c in enumerate((0x1F8A8C, 0xE3A72F, 0x7A3C6E, 0xD9603B, 0x24406B, 0x5E9A47, 0xEFE4C8, 0x2B2A2E))]
    TEAL, OCHRE, PLUM, CORAL, NAVY, LEAF, CREAM, INK = paint
    con, dark = mat("cs_concrete", 0xA7A399, 0.9), mat("cs_dark", 0x3A3936, 0.95)
    clad, rib = mat("cs_clad", 0xA5A89F, 0.7, 0.1), mat("cs_rib", 0x8E9189, 0.7, 0.1)
    steel, pale = mat("cs_steel", 0x6B6F6E, 0.6, 0.3), mat("cs_pale", 0xD6D8D4, 0.55, 0.1)
    R, foot, top, zc, n = 4.05, 4.3, 22.0, 4.7, 40
    tri = lambda a, m: 2 * abs((a * m / TAU) % 1 - 0.5)  # noqa: E731 a zigzag, 0 to 1, m times round
    wave = lambda a, m, p=0.0: 0.5 + 0.5 * math.sin(a * m + p)  # noqa: E731
    flat = lambda y: lambda a: y  # noqa: E731
    # Each silo: its colours upward, and the lines between them, a height for every way round.
    looks = [
        ((NAVY, CREAM, TEAL, OCHRE, CORAL, OCHRE), (lambda a: 7 + 1.6 * tri(a, 8), lambda a: 7.9 + 1.6 * tri(a, 8), lambda a: 15 + 1.1 * wave(a, 4), flat(18.4), flat(19.3))),
        ((LEAF, OCHRE, PLUM, CREAM, PLUM, INK), (flat(6.6), lambda a: 7.6 + 0.8 * wave(a, 9), lambda a: 12 + 2.4 * tri(a, 5), lambda a: 12.9 + 2.4 * tri(a, 5), lambda a: 18 + 1.4 * tri(a, 14))),
        ((CORAL, CREAM, NAVY, TEAL, CREAM, OCHRE), (lambda a: 8.2 + 1.2 * wave(a, 5), lambda a: 9 + 1.2 * wave(a, 5), lambda a: 13.4 + 1.2 * wave(a, 5, 1.6), lambda a: 17 + 1.2 * wave(a, 5, 3.2), lambda a: 17.8 + 1.2 * wave(a, 5, 3.2))),
        ((TEAL, LEAF, OCHRE, CORAL, PLUM, CREAM), (lambda a: 6.4 + 2.6 * tri(a, 6), lambda a: 9.2 + 2.6 * tri(a, 6), lambda a: 12 + 2.6 * tri(a, 6), lambda a: 14.8 + 2.6 * tri(a, 6), flat(19.4))),
        ((INK, CREAM, INK, CREAM, CORAL, TEAL), (flat(5.6), flat(6.9), flat(8.2), lambda a: 9.6 + 3.4 * wave(a, 3), lambda a: 15.6 + 2.2 * wave(a, 3, 2.0))),
        ((PLUM, OCHRE, LEAF, CREAM, LEAF, NAVY), (lambda a: 7.4 + 1.0 * tri(a, 12), flat(10), lambda a: 14 + 1.6 * tri(a, 7), lambda a: 14.8 + 1.6 * tri(a, 7), lambda a: 18.2 + 0.8 * wave(a, 10))),
    ]
    spots = [((10.8, OCHRE, 7), (12.9, CREAM, 7)), ((9.8, CREAM, 9), (16.6, OCHRE, 9)), ((5.8, OCHRE, 10), (12, CREAM, 8)), ((18.6, CREAM, 11),), ((13.6, OCHRE, 6), (19.8, CREAM, 9)), ((8.8, PLUM, 10), (20.4, OCHRE, 8))]
    ring = [TAU * j / n for j in range(n)]
    for i, (colours, lines) in enumerate(looks):
        x = -36.6 + 8.15 * i
        at = lambda a, y, r=R: (x + math.cos(a) * r, y, zc + math.sin(a) * r)  # noqa: E731, B023
        edges = [flat(foot), *lines, flat(top)]
        for c, lo, hi in zip(colours, edges, edges[1:]):
            k.grid(c, [[at(a, lo(a)) for a in ring], [at(a, hi(a)) for a in ring]], True, 60)
        for y, c, m in spots[i]:
            for j in range(m):
                a = TAU * (j + 0.5) / m
                k.poly(c, *[at(a + 0.17 * math.cos(TAU * q / 10), y + 0.17 * R * math.sin(TAU * q / 10), R + 0.05) for q in range(10)])
        # Their feet: four thick legs under a ring, dark between them where the trucks load; a low cone for a roof, a rail round it.
        k.turned(con, [(R, foot), (R, foot - 0.7), (R - 0.5, foot - 0.7)], n, (x, 0, zc))
        k.turned(dark, [(R - 1.6, 0), (R - 1.6, foot)], 16, (x, 0, zc))
        for q in range(4):
            a = TAU * (q + 0.5) / 4
            k.box(colours[0], (1.9, foot - 0.6, 1.9), (x + math.cos(a) * (R - 0.95), 0, zc + math.sin(a) * (R - 0.95)))
        k.turned(con, [(R, top), (R + 0.12, top + 0.05), (R + 0.12, top + 0.3), (R - 0.2, top + 0.3), (0.7, top + 1.1), (0, top + 1.1)], n, (x, 0, zc))
        k.box(steel, (1.1, 1.6, 1.1), (x, top + 1, zc))
    # The gallery along their heads: an open truss, its belt under a hood, past the row and on over the grey bins.
    z0, y0, a, b = 2.0, top + 2.2, -41.0, 41.0
    for z in (z0 - 1.3, z0 + 1.3):
        for y in (y0, y0 + 2.3):
            k.pipe(steel, [(a, y, z), (b, y, z)], 0.11, 4)
        m = 26
        for j in range(m):
            p, q = mix(a, b, j / m), mix(a, b, (j + 1) / m)
            k.pipe(steel, [(p, y0, z), (p, y0 + 2.3, z)], 0.07, 4, caps=False)
            k.pipe(steel, [(p, y0 + 2.3 * (j % 2), z), (q, y0 + 2.3 * (1 - j % 2), z)], 0.06, 4, caps=False)
    k.box(rib, (b - a, 0.14, 2.4), ((a + b) / 2, y0 + 0.1, z0))
    k.box(dark, (b - a - 2, 0.5, 1.1), ((a + b) / 2, y0 + 0.6, z0))
    k.box(clad, (4.2, 3.4, 3.6), (a + 1.2, y0 - 0.1, z0))
    for x in (-36, -20, -4, 8):
        for z in (z0 - 1.2, z0 + 1.2):
            k.pipe(steel, [(x, top - 0.2 if z > z0 else 13, z), (x, y0, z)], 0.12, 4)
    # The grey bins past the row, ribbed, the head house at their far end.
    x0, x1, z0b, z1b = 5.5, 38.0, -11.0, 0.6
    k.box(con, (x1 - x0, 18.0, z1b - z0b), ((x0 + x1) / 2, 0, (z0b + z1b) / 2))
    for j in range(14):
        x = mix(x0 + 0.5, x1 - 0.5, j / 13)
        for z in (z0b - 0.15, z1b + 0.15):
            k.box(rib, (0.5, 18.0, 0.35), (x, 0, z))
    k.box(rib, (x1 - x0 + 0.8, 0.5, z1b - z0b + 0.9), ((x0 + x1) / 2, 18.0, (z0b + z1b) / 2))
    k.box(clad, (8.0, 26.4, 12.6), (x1 + 0.6, 0, -4.6))
    k.box(rib, (8.6, 0.5, 13.2), (x1 + 0.6, 26.4, -4.6))
    for y in (8, 14, 20):
        k.box(dark, (0.1, 1.5, 2.2), (x1 + 4.62, y, -4.6))
    # On the water side the belt that brings gravel up from the barges, in a white tube on trestles.
    p, q = Vector((-46, 2.6, -6.2)), Vector((x1 - 2, 19.6, -7.2))
    k.pipe(pale, [tuple(p), tuple(mix(p, q, 0.999))], 1.15, 8, squash=1.0)
    for t in (0.12, 0.27, 0.42, 0.53):
        c = mix(p, q, t)
        for z in (-1.5, 1.5):
            k.pipe(steel, [(c.x, 0, c.z + z * 1.3), (c.x, c.y - 0.7, c.z + z * 0.5)], 0.14, 4)
        k.pipe(steel, [(c.x, c.y * 0.5, c.z - 1.5), (c.x, c.y * 0.5, c.z + 1.5)], 0.09, 4)
    # The batching tower: a clad shaft stepped at the head, a stair in a frame up one side, round steel silos against it.
    k.box(clad, (7.6, 25.0, 7.4), (0.2, 0, 29.4))
    k.box(rib, (8.0, 0.4, 7.8), (0.2, 25.0, 29.4))
    k.box(clad, (5.4, 4.4, 5.4), (0.6, 25.4, 29.2))
    k.box(rib, (5.8, 0.3, 5.8), (0.6, 29.8, 29.2))
    for y in (3.6, 9, 14.4, 19.8):
        k.box(rib, (7.75, 0.35, 7.55), (0.2, y, 29.4))
    for y in (5.4, 16.2, 26.4):
        k.box(dark, (0.08, 1.6, 1.2), (0.2 + (3.86 if y < 25 else 3.16), y, 29.4))
    for i, (x, z, r, h) in enumerate(((-6.6, 32.4, 2.3, 24.5), (-6.6, 27.6, 2.3, 24.5), (-11.4, 30.0, 2.3, 21.0))):
        k.turned(pale, [(0.5, 4.2), (r, 7.2), (r, h), (r * 0.4, h + 1.0), (0, h + 1.0)], 18, (x, 0, z))
        for y in (12, 17):
            k.turned(rib, [(r + 0.06, y), (r + 0.06, y + 0.2)], 18, (x, 0, z))
        for a in range(4):
            t = TAU * (a + 0.5) / 4
            k.box(steel, (0.3, 7.6, 0.3), (x + math.cos(t) * r * 0.95, 0, z + math.sin(t) * r * 0.95))
    for x, z in ((-2.8, 34.6), (0.2, 34.6), (-2.8, 37.2), (0.2, 37.2)):
        k.box(steel, (0.16, 25.0, 0.16), (x, 0, z))
    for j in range(9):
        y = 2.7 * j
        k.box(rib, (3.0, 0.08, 1.0), (-1.3, y + 2.7, 33.8 if j % 2 else 37.0))
        k.pipe(rib, [(-2.0 if j % 2 else -0.6, y, 34.2), (-2.0 if j % 2 else -0.6, y + 2.7, 37.0)] if j % 2 == 0 else [(-2.0, y, 37.0), (-2.0, y + 2.7, 34.2)], 0.3, 4, squash=2.0)
    # The belt across from the tower's head to the gallery.
    p, q = (3.0, 26.4, 25.6), (11.0, y0 + 1.0, z0 + 1.2)
    k.pipe(rib, [p, q], 1.0, 4)
    k.box(steel, (0.3, 22.0, 0.3), (7.0, 0, 14.6))
    k.box(steel, (0.3, 22.0, 0.3), (8.6, 0, 15.2))
    # The works' low walls of concrete blocks for sand and gravel.
    sand, grey = mat("cs_sand", 0xB9A684, 0.98), mat("cs_gravel", 0x8B8A86, 0.98)
    for i in range(2):
        x = 26 + i * 8.0
        k.box(con, (0.8, 2.6, 8.0), (x, 0, 20))
        k.turned((sand, grey)[i], [(3.5, 0.0), (1.6, 1.5), (0.0, 2.3)], 14, (x + 4.0, 0, 20.4))
    k.box(con, (0.8, 2.6, 8.0), (42, 0, 20))
    k.box(con, (16.8, 2.6, 0.8), (34, 0, 24.4))
    # The wharf the bins stand on, out over the water on piles.
    k.box(con, (94.0, 0.7, 13.2), (-1.0, -0.68, -6.2))
    k.box(rib, (94.4, 0.35, 0.4), (-1.0, 0.02, -12.7))
    for j in range(24):
        for z in (-12.2, -7.5):
            k.pipe(dark, [(-46.5 + j * 4, -8.0, z), (-46.5 + j * 4, -0.6, z)], 0.28, 6, caps=False)
    return k.node("cement-silos", 8.0, 0.5, 12)


BUILD = {f.__name__.replace("_", "-"): f for f in (cement_silos,)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
