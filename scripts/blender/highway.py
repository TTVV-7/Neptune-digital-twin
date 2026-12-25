"""Two temples on Richmond's Number Five Road for City Drive: a Chinese Buddhist temple round its courtyard and a Tibetan monastery.
  python highway.py OUT id...    ( one id a run; x east, z south, metres; heading 90 in icon-places.js; both face west, to the road ) Footprints from
  OpenStreetMap; photos looked at only. No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def roof(k, p, cx, cz, hx, hz, y, rise, m="tile", m2="tile2", n=10, flick=1.3):
    """A hipped tiled roof with its corners swept up: eaves half-sizes hx (east-west) and hz, the ridge along the longer way."""
    lx = max(0.0, hx - hz * 0.9) if hx >= hz else 0.0
    lz = max(0.0, hz - hx * 0.9) if hz > hx else 0.0

    def up(t):
        return flick * abs(t) ** 4

    sides = [(lambda t, f, s: (cx + t * (hx + (lx - hx) * f), cz + s * (hz + (lz - hz) * f)), 1), (lambda t, f, s: (cx + s * (hx + (lx - hx) * f), cz + t * (hz + (lz - hz) * f)), 0)]
    for at, _ in sides:
        for s in (-1.0, 1.0):
            for i in range(n):
                a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
                for j in range(3):
                    pts = []
                    for t, v in ((a, j), (b, j), (b, j + 1), (a, j + 1)):
                        f = v / 3
                        x, z = at(t, f, s)
                        pts.append((x, y + rise * f ** 1.6 + up(t) * (1 - f) ** 2, z))
                    k.poly(p[m if i % 2 else m2], *pts)
            eave = []
            for i in range(n + 1):
                t = -1 + 2 * i / n
                x, z = at(t, 0, s)
                eave.append((x, y + up(t), z))
            k.pipe(p["edge"], eave, 0.22, 5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(p["edge"], [(cx + sx * (hx + (lx - hx) * f), y + rise * f ** 1.6 + flick * (1 - f) ** 2, cz + sz * (hz + (lz - hz) * f)) for f in (0, 0.33, 0.66, 1)], 0.24, 5)
    ends = [(cx - lx, y + rise, cz - lz), (cx + lx, y + rise, cz + lz)]
    k.pipe(p["edge"], ends, 0.34, 6)
    for x, ry, z in ends:
        k.pipe(p["gold"], [(x, ry, z), (x, ry + 1.2, z)], 0.22, 6, 0.05)


def chinese():
    k = Kit()
    p = {"wall": mat("hw_brick", 0xA9573F, 0.9), "base": mat("hw_base", 0xC8C1B2, 0.9), "red": mat("hw_red", 0xB0281F, 0.6), "white": mat("hw_white", 0xEDE8DC, 0.8),
         "tile": mat("hw_tile", 0xD97B16, 0.5), "tile2": mat("hw_tile2", 0xB9620F, 0.55), "edge": mat("hw_edge", 0x9A3A18, 0.6), "gold": mat("hw_gold", 0xE0B440, 0.35, 0.6),
         "glass": mat("hw_glass", 0x3A4750, 0.25, 0.4), "green": mat("hw_green", 0x3F7A62, 0.7), "court": mat("hw_court", 0xB9AE9C, 0.95)}
    k.box(p["court"], (74.0, 0.25, 79.0), (7.5, 0.0, 8.0))
    # the great hall at the front: a raised terrace, red columns, two swept roofs
    k.box(p["wall"], (24.0, 4.0, 46.0), (-17.0, 0.0, 8.0))
    k.box(p["base"], (25.0, 0.5, 47.0), (-17.0, 4.0, 8.0))
    k.box(p["white"], (18.0, 6.0, 36.0), (-16.0, 4.5, 8.0))
    for z in [8 + -19 + 38 * i / 10 for i in range(11)]:
        for x in (-27.4, -5.6):
            k.pipe(p["red"], [(x, 4.5, z), (x, 10.6, z)], 0.42, 8)
        if z < 8 + 18:
            k.box(p["glass"], (0.3, 4.2, 2.4), (-25.1, 4.7, z + 1.9))
            k.box(p["red"], (0.36, 0.3, 2.8), (-25.15, 8.9, z + 1.9))
    k.box(p["green"], (22.4, 0.8, 40.0), (-16.5, 10.6, 8.0))
    roof(k, p, -16.5, 8.0, 15.0, 23.5, 11.4, 4.2)
    k.box(p["red"], (13.0, 3.6, 30.0), (-16.0, 14.6, 8.0))
    for z in [8 - 13 + 26 * i / 9 for i in range(10)]:
        for x in (-22.6, -9.4):
            k.box(p["glass"], (0.14, 1.8, 1.7), (x, 15.5, z))
    k.box(p["green"], (15.0, 0.7, 32.0), (-16.0, 18.2, 8.0))
    roof(k, p, -16.0, 8.0, 11.5, 19.0, 18.9, 6.0, flick=1.8)
    for i in range(9):                                                                        # the front steps
        k.box(p["base"], (0.8, 4.5 - i * 0.5, 10.0 + i * 0.3), (-29.4 - i * 0.8, 0.0, 8.0))
    for z in (8 - 7.5, 8 + 7.5):                                                              # guardian lions
        k.box(p["base"], (1.6, 1.4, 1.6), (-36.0, 0.0, z))
        k.ball(p["white"], 0.8, (-36.0, 2.1, z), (1, 1.1, 1), 10, 7)
        k.ball(p["white"], 0.55, (-36.3, 3.0, z), (1, 1, 1), 10, 7)
    # the side wings and the back hall round the courtyard
    for z, deep in ((-27.0, 12.0), (42.0, 12.0)):
        k.box(p["wall"], (40.0, 7.0, deep), (15.0, 0.0, z))
        for i in range(12):
            for y in (1.2, 4.4):
                k.box(p["glass"], (1.7, 1.6, deep + 0.3), (-3.0 + i * 3.3, y, z))
        k.box(p["red"], (40.6, 0.5, deep + 1.4), (15.0, 3.3, z))
        roof(k, p, 15.0, z, 22.0, deep / 2 + 2.0, 7.0, 3.6, n=12, flick=0.9)
    k.box(p["wall"], (13.0, 8.0, 56.0), (38.5, 0.0, 8.0))
    for i in range(16):
        for y in (1.4, 5.0):
            k.box(p["glass"], (13.3, 1.8, 1.8), (38.5, y, -17.0 + i * 3.3))
    roof(k, p, 38.5, 8.0, 9.0, 30.0, 8.0, 4.4, n=14, flick=1.0)
    # the little pavilion in the middle
    k.box(p["base"], (7.0, 0.9, 7.0), (10.0, 0.0, 8.0))
    for sx in (-2.4, 2.4):
        for sz in (-2.4, 2.4):
            k.pipe(p["red"], [(10 + sx, 0.9, 8 + sz), (10 + sx, 5.0, 8 + sz)], 0.25, 8)
    roof(k, p, 10.0, 8.0, 4.2, 4.2, 5.0, 2.8, n=6, flick=1.0)
    return k.node("lingyen-temple", 1.0, ground=False)


def tibetan():
    k = Kit()
    p = {"wall": mat("tb_red", 0xC2482A, 0.85), "pink": mat("tb_cream", 0xD9A58E, 0.85), "band": mat("tb_band", 0x3A2420, 0.8), "white": mat("tb_white", 0xEFEAE0, 0.8),
         "tile": mat("tb_gold", 0xD9A625, 0.35, 0.65), "tile2": mat("tb_gold2", 0xB8881A, 0.4, 0.65), "edge": mat("tb_edge", 0x8A2418, 0.6), "gold": mat("tb_finial", 0xF0C848, 0.3, 0.8),
         "glass": mat("tb_glass", 0x33424C, 0.25, 0.4), "blue": mat("tb_blue", 0x2F62B0, 0.8), "green": mat("tb_green", 0x2F8A52, 0.8), "yellow": mat("tb_yellow", 0xE8B820, 0.8), "court": mat("tb_court", 0xB4AA98, 0.95)}
    cz = 2.0
    k.box(p["pink"], (34.0, 5.0, 22.0), (0.0, 0.0, cz))
    k.box(p["wall"], (32.0, 7.6, 20.0), (0.0, 5.0, cz))
    k.box(p["white"], (33.0, 0.4, 21.0), (0.0, 12.6, cz))
    k.box(p["band"], (33.4, 2.0, 21.4), (0.0, 13.0, cz))
    k.box(p["white"], (34.2, 0.45, 22.2), (0.0, 15.0, cz))
    for i in range(7):                                                                        # the gold discs on the dark band
        z = cz - 9.0 + i * 3.0
        for x in (-16.8, 16.8):
            k.pipe(p["gold"], [(x - 0.05, 14.0, z), (x + 0.05, 14.0, z)], 0.55, 10)
    for x in [-13 + 26 * i / 6 for i in range(7)]:
        for z in (cz - 10.1, cz + 10.1):
            for y in (1.4, 6.0, 9.4):
                k.box(p["band"], (2.0, 2.3, 0.25), (x, y - 0.2, z))
                k.box(p["glass"], (1.4, 1.8, 0.3), (x, y, z))
    for z in (cz - 6.5, cz + 6.5):
        for y in (6.0, 9.4):
            k.box(p["band"], (0.25, 2.3, 3.0), (-16.1, y - 0.2, z))
            k.box(p["glass"], (0.3, 1.8, 2.4), (-16.1, y, z))
    # the porch: four red columns under its own gold roof, stairs up to it from both sides
    k.box(p["pink"], (6.0, 4.4, 10.0), (-19.0, 0.0, cz))
    for z in (cz - 4.4, cz - 1.5, cz + 1.5, cz + 4.4):
        k.pipe(p["edge"], [(-21.4, 4.4, z), (-21.4, 9.2, z)], 0.34, 8)
        k.box(p["gold"], (0.9, 0.4, 0.9), (-21.4, 9.2, z))
    k.box(p["band"], (0.3, 3.4, 2.6), (-16.1, 4.4, cz))
    roof(k, p, -19.0, cz, 4.4, 6.6, 9.8, 2.2, n=8, flick=0.8)
    for side in (-1, 1):
        for i in range(8):
            k.box(p["pink"], (3.2, 4.4 - i * 0.55, 0.9), (-20.6, 0.0, cz + side * (5.4 + i * 0.9)))
    # two golden roofs one over the other, the wheel between its two deer over the front
    k.box(p["wall"], (18.0, 2.6, 12.0), (1.0, 15.4, cz))
    roof(k, p, 1.0, cz, 12.0, 8.6, 18.0, 2.6, flick=0.9)
    k.box(p["wall"], (9.0, 2.2, 6.0), (1.0, 20.0, cz))
    roof(k, p, 1.0, cz, 6.8, 4.8, 22.2, 2.4, n=8, flick=0.9)
    k.turned(p["gold"], [(0.3, 0.0), (0.7, 0.6), (0.35, 1.2), (0.5, 1.6), (0.06, 2.8)], 8, (1.0, 24.6, cz))
    k.pipe(p["gold"], [(-16.6, 15.9 + 1.0 * math.sin(a), cz + 1.0 * math.cos(a)) for a in [TAU * i / 14 for i in range(15)]], 0.16, 5)
    for i in range(4):
        a = TAU * i / 8
        k.pipe(p["gold"], [(-16.6, 15.9 - math.sin(a), cz - math.cos(a)), (-16.6, 15.9 + math.sin(a), cz + math.cos(a))], 0.07, 4)
    for side in (-1, 1):
        k.ball(p["gold"], 0.5, (-16.6, 15.7, cz + side * 2.0), (0.8, 0.9, 1.3), 10, 6)
        k.ball(p["gold"], 0.3, (-16.6, 16.4, cz + side * 1.4), (1, 1, 1), 8, 6)
    # the yard, its gate and the strings of prayer flags
    k.box(p["court"], (22.0, 0.15, 24.0), (-33.0, 0.0, cz))
    colours = ["blue", "white", "wall", "green", "yellow"]
    for z in (cz - 12.0, cz + 12.0):
        k.box(p["edge"], (1.4, 4.0, 1.4), (-44.0, 0.0, z * 1.0 + (2.0 if z < cz else -2.0)))
        a, b = (-44.0, 4.2, z + (2.0 if z < cz else -2.0)), (-16.5, 14.6, cz + (z - cz) * 0.3)
        k.pipe(p["band"], [a, b], 0.03, 3)
        for i in range(1, 30):
            t = i / 30
            x, y, zz = (a[q] + (b[q] - a[q]) * t for q in range(3))
            k.box(p[colours[i % 5]], (0.62, 0.55, 0.05), (x, y - 0.6, zz))
    return k.node("thrangu-monastery", 1.0, ground=False)


BUILD = {"lingyen-temple": chinese, "thrangu-monastery": tibetan}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [BUILD[name]()])
