"""New York pieces for City Drive that the game's own code puts in place (src/drive-app/city/new-york-bridges.js), and the
city's best-known buildings and monuments (src/drive-app/city/icon-places.js says where those stand).

    ~/bl/bin/python scripts/blender/new-york.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its known measures, the city's records and photos anyone may look at (metres, y up, +x along the heading
it's given, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from paris import disc, facing, rail, statue, temple_front  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402


def pointed(mid, half, spring, n=9):
    """The line of a pointed arch whose two sides are each struck from the other's foot."""
    left = [(mid + half - 2 * half * math.cos(math.radians(60) * i / n), spring + 2 * half * math.sin(math.radians(60) * i / n)) for i in range(n + 1)]
    return left + [(2 * mid - s, y) for s, y in reversed(left[:-1])]


def brooklyn_tower():
    """One of the Brooklyn Bridge's towers: 41.5 m across and 84.3 m over the water, two pointed arches 10.3 m wide through it.
    The bridge runs along x; its road is 38.8 m up here."""
    k = Kit()
    stone = mat("granite", 0xBBAB90, 0.95)
    dark = mat("granite_dark", 0x9A8B73, 0.95)
    top, low = 84.3, -5.0
    mids, half, spring = (-8.45, 8.45), 5.15, 63.6
    sill = 36.6
    deep = 7.4      # (half its thickness at the arches; its buttresses stand 1.6 m further out.)
    head = 76.6
    for e in (1, -1):
        F = Frame((e * deep, 0, 0), (0, 1), (e, 0))
        # The wall round the arches, from the road up; solid from there down.
        for m in mids:
            line = pointed(m, half, spring)
            a, b = m - 8.45, m + 8.45
            k.grid(stone, [[F(s, y) for s, y in line], [F(s, head) for s, y in line]])
            for p, q in ((a, m - half), (m + half, b)):
                k.poly(stone, F(p, sill), F(q, sill), F(q, spring), F(q, head), F(p, head), F(p, spring))
            # The arch's own ring of longer stones, standing out from the wall.
            out = pointed(m, half, spring)
            ring = [(m + (s - m) * 1.0 + (1.15 * (s - m) / half if abs(s - m) > 0.01 else 0), y + (1.15 if abs(s - m) < 0.01 else 1.15 * (y - spring) / (half * 1.732))) for s, y in out]
            k.grid(stone, [[F(s, y, 0) for s, y in out], [F(s, y, 0.32) for s, y in out], [F(s, y, 0.32) for s, y in ring], [F(s, y, 0) for s, y in ring]], angle=20)
        k.poly(stone, F(-16.9, 8), F(16.9, 8), F(16.9, sill), F(-16.9, sill))
        k.cornice(stone, F, -20.2, 20.2, [(0, sill - 1.4), (0.5, sill - 1.1), (0.5, sill - 0.3), (0, sill)], False)
    # The arches' sides and heads, right through.
    for m in mids:
        line = [(m - half, sill)] + pointed(m, half, spring) + [(m + half, sill)]
        k.grid(dark, [[(deep, y, s) for s, y in line], [(0, y, s) for s, y in line], [(-deep, y, s) for s, y in line]], angle=40)
        k.poly(dark, (deep, sill, m - half), (deep, sill, m + half), (-deep, sill, m + half), (-deep, sill, m - half))
    # Three buttressed piers, stepping in as they go up; the outer two run on round the ends.
    for z, w in ((0, 3.3), (-18.7, 2.05), (18.7, 2.05)):
        for y0, y1, d, g in ((8, sill - 1.2, 9.6, 0.55), (sill - 1.2, 54.5, 9.0, 0.25), (54.5, head, 8.5, 0.0)):
            k.box(stone, (d * 2, y1 - y0, (w + g) * 2), (0, y0, z))
            # (A sloped shoulder at each step in.)
            k.box(stone, ((d + 0.28) * 2, 0.55, (w + g + 0.28) * 2), (0, y1 - 0.55, z), None, 0.985)
    # The wall over the arches, a course under its cornice, the cornice in three steps, and the flat blocks the cables pass over.
    ends = [(9.0, -20.75), (9.0, 20.75), (-9.0, 20.75), (-9.0, -20.75)]
    k.band(stone, [(x * 0.95, z * 0.985) for x, z in ends][::-1] if False else [(8.5, 20.5), (8.5, -20.5), (-8.5, -20.5), (-8.5, 20.5)], [(0, head), (0.25, head + 0.2), (0.25, head + 1.4), (0.9, head + 2.0), (0.9, head + 2.9), (1.6, head + 3.5), (1.6, head + 4.5), (0.5, head + 4.9), (0.3, top)])
    k.poly(stone, (8.8, top, 20.8), (8.8, top, -20.8), (-8.8, top, -20.8), (-8.8, top, 20.8))
    for e in (1, -1):
        F = Frame((e * 8.5, 0, 0), (0, 1), (e, 0))
        for i in range(27):
            k.box(stone, (0.7, 1.3, 0.7), (mix(-19.8, 19.8, i / 26), head + 1.5, 0.45), F)
    for z in (-13, -3.25, 3.25, 13):
        k.box(stone, (9, 1.7, 2.6), (0, top - 0.1, z))
        k.box(dark, (11, 0.7, 1.4), (0, top - 5.2, z))
    # Its foot in the river, wider in two steps, then the block it stands on.
    k.box(stone, (20.6, 8 - 3.4, 43.6), (0, 3.4, 0), None, 0.985)
    k.box(stone, (22.6, 3.4 - low, 45.6), (0, low, 0), None, 0.99)
    # A flag on each.
    pole, red, white, blue = mat("flag_pole", 0xD8D8D4, 0.5), mat("flag_red", 0xB23A44, 0.8), mat("flag_white", 0xEDEBE4, 0.8), mat("flag_blue", 0x33426F, 0.8)
    k.pipe(pole, [(0, top + 0.3, 0), (0, top + 13.5, 0)], 0.14, 6, 0.07)
    wave = lambda u: 0.35 * math.sin(u * 5.2) * u  # noqa: E731
    for i in range(13):
        y0, y1 = top + 13.2 - 3.6 * i / 13, top + 13.2 - 3.6 * (i + 1) / 13
        n = 6
        k.grid(red if i % 2 == 0 else white, [[(wave(j / n), y, 0.1 + 6.4 * j / n) for j in range(n + 1)] for y in (y0, y1)], angle=60)
    for e in (0.05, -0.05):
        k.grid(blue, [[(wave(j / 6) + e, y, 0.1 + 6.4 * j / 6) for j in range(4)] for y in (top + 13.2, top + 13.2 - 3.6 * 7 / 13)], angle=60)
    return k.node("brooklyn-tower", 9.0, 0.45, 20)


BUILD = {f.__name__.replace("_", "-"): f for f in (brooklyn_tower,)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
