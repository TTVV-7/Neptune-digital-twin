"""White Rock's waterfront for City Drive: the pier's arches, lamps and timber bents, the white rock, and the old station.
  python whiterock.py OUT id...    ( one id a run; x along the heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from paris import facing  # noqa: E402
from rome import letters  # noqa: E402

DECK = 6.12                                                                                  # the game's pier deck, over the water


def paints():
    return {
        "iron": mat("wr_iron", 0x17191D, 0.45, 0.5), "timber": mat("wr_timber", 0x5A5148, 0.9), "lamp": mat("wr_lamp", 0xF6EFD2, 0.4), "sign": mat("wr_sign", 0x1C2433, 0.6),
        "white": mat("wr_white", 0xECEBE2, 0.85), "rock": mat("wr_rock", 0xF1F0EA, 0.95), "shade": mat("wr_shade", 0xD9D8D0, 0.95), "green": mat("wr_green", 0x2F6B57, 0.7),
        "blue": mat("wr_blue", 0x2C8FD6, 0.5), "board": mat("wr_board", 0x88847D, 0.85),
        "roof": mat("wr_roof", 0x55585C, 0.9), "glass": mat("wr_glass", 0x2A3A44, 0.25, 0.4), "bronze": mat("wr_bronze", 0x5C5A4A, 0.5, 0.6), "brick": mat("wr_brick", 0x9C8A7C, 0.95),
    }


def arch(k, p, x, sign=False):
    for z in (-2.45, 2.45):
        k.pipe(p["iron"], [(x, DECK - 0.7, z), (x, DECK + 3.7, z)], 0.11, 6)
        k.pipe(p["iron"], [(x, DECK + 3.7, z), (x, DECK + 4.0, z)], 0.04, 5)
        k.ball(p["lamp"], 0.24, (x, DECK + 4.1, z), (1, 1.15, 1), 8, 6)
        k.pipe(p["iron"], [(x, DECK + 4.36, z), (x, DECK + 4.55, z)], 0.12, 6, 0.01)
    top = [(x, DECK + 3.3 + 0.75 * math.sin(math.pi * i / 12), -2.45 + 4.9 * i / 12) for i in range(13)]
    k.pipe(p["iron"], top, 0.07, 5)
    for side in (-1, 1):                                                                     # the scrolls at its crown
        k.pipe(p["iron"], [(x, DECK + 4.05 + 0.22 * math.sin(TAU * i / 10), side * 0.28 + 0.22 * math.cos(TAU * i / 10)) for i in range(11)], 0.03, 4)
    if not sign:
        k.box(p["timber"], (0.3, 0.2, 4.1), (x, DECK - 0.8, 0))
    if sign:
        k.box(p["sign"], (0.1, 0.55, 4.5), (x, DECK + 2.75, 0))
        k.box(p["sign"], (0.1, 0.34, 2.6), (x, DECK + 2.32, 0))
        for side in (-1, 1):
            letters(k, p["lamp"], facing(x + side * 0.11, 0, side, 0), "WHITE ROCK B.C.", 0, DECK + 2.87, 0.34, 0.02, wide=4.2)
            letters(k, p["lamp"], facing(x + side * 0.11, 0, side, 0), "CANADA", 0, DECK + 2.39, 0.22, 0.02)


def lamp(k, p, x, z, face):
    """One of the pier's lamp posts: square, bright blue, a black lantern on it."""
    k.box(p["blue"], (0.34, 0.5, 0.34), (x, DECK, z))
    k.box(p["blue"], (0.17, 4.3, 0.17), (x, DECK, z))
    k.box(p["blue"], (0.24, 0.55, 0.07), (x, DECK + 2.7, z + face * 0.11))
    top = DECK + 4.3
    k.turned(p["iron"], [(0.07, 0), (0.14, 0.05), (0.14, 0.09), (0.09, 0.12)], 6, (x, top, z))
    k.turned(p["lamp"], [(0.12, 0.12), (0.18, 0.42)], 6, (x, top, z))
    for i in range(6):
        a = TAU * i / 6
        k.pipe(p["iron"], [(x + 0.125 * math.cos(a), top + 0.12, z + 0.125 * math.sin(a)), (x + 0.185 * math.cos(a), top + 0.42, z + 0.185 * math.sin(a))], 0.014, 4)
    k.turned(p["iron"], [(0.0, 0.42), (0.27, 0.42), (0.26, 0.46), (0.12, 0.58), (0.05, 0.62), (0.03, 0.70), (0.0, 0.72)], 6, (x, top, z))


def bench(k, p, x, z, face):
    """A bench of grey boards on blue iron, its back to the railing. ( face: +1, looking to +z. )"""
    for i in range(4):
        k.box(p["board"], (1.8, 0.045, 0.10), (x, DECK + 0.43, z + face * (0.12 + i * 0.12)))
    for i in range(3):
        k.box(p["board"], (1.8, 0.10, 0.045), (x, DECK + 0.55 + i * 0.13, z + face * (0.03 - i * 0.03)))
    for s in (-0.65, 0.65):
        for d in (0.12, 0.46):
            k.box(p["blue"], (0.06, 0.43, 0.06), (x + s, DECK, z + face * d))
        k.pipe(p["blue"], [(x + s, DECK + 0.42, z + face * 0.06), (x + s, DECK + 0.92, z - face * 0.05)], 0.025, 5)
        k.pipe(p["blue"], [(x + s, DECK + 0.64, z), (x + s, DECK + 0.68, z + face * 0.44), (x + s, DECK + 0.43, z + face * 0.48)], 0.022, 5)


def pier():
    """What stands on the pier and what it stands on; the deck and its railings are the game's (build.js's foot-pier), 4.8 m wide along the map's own line."""
    k, p = Kit(), paints()
    mid = lambda x: 0.1 + 1.1 * (x + 237) / 463  # noqa: E731
    for i in range(16):                                                                      # lamps, a side about
        x = -214.0 + i * 27.5
        s = -1 if i % 2 else 1
        lamp(k, p, x, mid(x) + s * 2.18, -s)
        bench(k, p, x + 9.0, mid(x) + s * 2.2, -s)
    x = -186.0
    while x <= 222.0:                                                                        # the bents under the deck
        c = mid(x)
        for z in (-2.1, 0.0, 2.1):
            k.pipe(p["timber"], [(x, -1.5, c + z * 1.18), (x, DECK - 0.8, c + z)], 0.18, 7)
        k.box(p["timber"], (0.35, 0.3, 5.2), (x, DECK - 0.88, c))
        k.pipe(p["timber"], [(x + 0.2, 0.6, c - 2.4), (x + 0.2, DECK - 1.1, c + 2.1)], 0.07, 4)
        k.pipe(p["timber"], [(x - 0.2, 0.6, c + 2.4), (x - 0.2, DECK - 1.1, c - 2.1)], 0.07, 4)
        if x < 216:
            for z in (-1.7, 0.0, 1.7):
                k.box(p["timber"], (8.0, 0.24, 0.16), (x + 4.0, DECK - 0.72, c + z))
        x += 8.0
    for z in (-9.0, -16.0, -23.0):                                                           # the arm out to the float
        for d in (-2.1, 2.1):
            k.pipe(p["timber"], [(204.5 + d * 1.15, -1.5, z), (204.5 + d, DECK - 0.6, z)], 0.18, 7)
        k.box(p["timber"], (5.2, 0.3, 0.35), (204.5, DECK - 0.88, z))
    for y in (0.08, 0.5, 0.95):                                                              # the rails across the two ends
        k.box(p["board"], (0.07, 0.13, 4.8), (225.9, DECK + y, mid(226)))
        k.box(p["board"], (4.8, 0.13, 0.07), (204.5, DECK + y, -23.5))
    for d in (-2.38, -0.8, 0.8, 2.38):
        k.box(p["board"], (0.11, 1.08, 0.11), (225.9, DECK, mid(226) + d))
        k.box(p["board"], (0.11, 1.08, 0.11), (204.5 + d, DECK, -23.5))
    return k.node("whiterock-pier", 2.0, ground=False)


def sign():
    """The arch a walker starts under, with its board; by itself, so that its letters stay sharp."""
    k, p = Kit(), paints()
    arch(k, p, 0.0, True)
    return k.node("whiterock-sign", 2.0, ground=False)


def rock():
    """The boulder itself: an erratic some five metres high, painted white."""
    k, p, roll = Kit(), paints(), random.Random(7)
    rows, n = [], 14
    for y, r in ((-0.4, 2.5), (0.5, 2.95), (1.6, 3.15), (2.7, 2.95), (3.7, 2.45), (4.5, 1.6), (4.9, 0.6)):
        rows.append([(math.cos(TAU * i / n) * r * roll.uniform(0.84, 1.1) * 1.08, y + roll.uniform(-0.25, 0.25), math.sin(TAU * i / n) * r * roll.uniform(0.84, 1.1) * 0.9) for i in range(n)])
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for j in range(n):
            m = p["shade"] if roll.random() < 0.22 else p["rock"]
            k.poly(m, a[j], b[j], b[(j + 1) % n])
            k.poly(m, a[j], b[(j + 1) % n], a[(j + 1) % n])
    k.poly(p["rock"], *rows[-1])
    return k.node("whiterock-rock", 3.0)


def window(k, p, x, z, side, y=1.0, w=1.1, h=1.7):
    F = facing(x, z, 0, side)
    wall(k, p["green"], F, -w / 2 - 0.14, w / 2 + 0.14, y - 0.14, y + h + 0.16, 0.03)
    wall(k, p["glass"], F, -w / 2, w / 2, y, y + h, 0.06)
    k.pipe(p["white"], [F(0, y, 0.09), F(0, y + h, 0.09)], 0.035, 4)
    k.pipe(p["white"], [F(-w / 2, y + h * 0.55, 0.09), F(w / 2, y + h * 0.55, 0.09)], 0.035, 4)


def station():
    """The Great Northern's station of 1913, now the museum: long, white and low, deep eaves on brackets, a gambrel gable on the sea side."""
    k, p = Kit(), paints()
    L, W, H = 22.0, 4.6, 3.7
    cube(k, p["white"], -L, L, -W, W, -0.6, H, 2.5)
    e, o, r = 1.1, W + 1.0, 6.3                                                              # eaves' overhang, their edge, the ridge
    for side in (-1, 1):
        k.poly(p["roof"], (-L - e, H - 0.12, side * o), (L + e, H - 0.12, side * o), (L - 2.0, r, 0), (-L + 2.0, r, 0))
        k.pipe(p["green"], [(-L - e, H - 0.16, side * o), (L + e, H - 0.16, side * o)], 0.09, 4)
        x = -L + 0.4
        while x < L:
            k.pipe(p["green"], [(x, H - 1.0, side * (W + 0.05)), (x, H - 0.15, side * (W + 0.75))], 0.07, 4)
            x += 2.6
        for x in (-19.0, -15.6, -12.2, -8.8, 8.8, 12.2, 19.0):
            window(k, p, x, side * W, side)
        wall(k, p["green"], facing(15.6, side * W, 0, side), -0.75, 0.75, 0, 2.7, 0.04)       # a freight door
        wall(k, p["white"], facing(15.6, side * W, 0, side), -0.62, 0.62, 0.05, 2.55, 0.07)
    for end in (-1, 1):
        k.poly(p["roof"], (end * (L + e), H - 0.12, -o), (end * (L + e), H - 0.12, o), (end * (L - 2.0), r, 0))
    # the gambrel gable over the doors, facing the sea (+z)
    gable = [(-4.2, H - 0.3), (-4.2, 4.6), (-2.7, 6.4), (0, 7.2), (2.7, 6.4), (4.2, 4.6), (4.2, H - 0.3)]
    front = W + 0.5
    k.poly(p["white"], *[(x, y, front) for x, y in gable])
    for (x0, y0), (x1, y1) in zip(gable[1:-1], gable[2:-1]):
        k.poly(p["roof"], (x0 * 1.08, y0 + 0.12, front + 0.45), (x1 * 1.08, y1 + 0.12, front + 0.45), (x1 * 1.08, y1 + 0.12, 0), (x0 * 1.08, y0 + 0.12, 0))
        k.pipe(p["green"], [(x0 * 1.08, y0 + 0.1, front + 0.45), (x1 * 1.08, y1 + 0.1, front + 0.45)], 0.09, 4)
    for x in (-4.2, 4.2):
        k.poly(p["white"], (x, H - 0.3, front), (x, 4.6, front), (x, 4.6, W - 0.6), (x, H - 0.3, W - 0.6))
    wall(k, p["white"], facing(0, front, 0, 1), -4.2, 4.2, 0, H - 0.3, 0.0, 2.0)
    for x in (-3.0, 3.0):
        window(k, p, x, front, 1)
        window(k, p, x, -W, -1)
    wall(k, p["glass"], facing(0, front, 0, 1), -1.3, 1.3, 0.02, 2.6, 0.06)                   # the doors
    for x in (-1.3, 0.0, 1.3):
        k.pipe(p["green"], [(x, 0, front + 0.08), (x, 2.6, front + 0.08)], 0.05, 4)
    F = facing(0, front, 0, 1)
    wall(k, p["green"], F, -2.6, 2.6, 3.55, 4.35, 0.08)
    letters(k, p["white"], F, "WHITE ROCK", 0, 3.72, 0.46, 0.12, wide=4.8)
    for x in (-1.0, 0.0, 1.0):
        window(k, p, x, front, 1, 4.95, 0.62, 0.8)
    cube(k, p["brick"], -9.5, -8.5, -0.5, 0.5, 4.8, 7.4, 2.0)                                  # chimney
    # the station agent in bronze, waiting with his case, and a bench
    z = front + 3.2
    for s in (-0.14, 0.14):
        k.pipe(p["bronze"], [(-3.6 + s, 0, z), (-3.6 + s * 0.6, 0.95, z)], 0.11, 6)
    k.pipe(p["bronze"], [(-3.6, 0.9, z), (-3.6, 1.55, z)], 0.24, 8, 0.29)
    for s in (-0.34, 0.34):
        k.pipe(p["bronze"], [(-3.6 + s * 0.8, 1.5, z), (-3.6 + s * 1.1, 0.85, z)], 0.075, 5)
    k.ball(p["bronze"], 0.16, (-3.6, 1.76, z), (1, 1.15, 1), 8, 6)
    k.pipe(p["bronze"], [(-3.6, 1.88, z), (-3.6, 1.99, z)], 0.18, 8)
    k.box(p["bronze"], (0.5, 0.36, 0.2), (-4.25, 0.18, z))
    for y, d in ((0.5, 0.0), (0.95, -0.25)):
        k.box(p["iron"], (1.9, 0.08 if d == 0 else 0.3, 0.45 if d == 0 else 0.06), (-1.8, y, z + d))
    for x in (-2.7, -0.9):
        k.box(p["iron"], (0.08, 0.5, 0.45), (x, 0.25, z))
    return k.node("whiterock-station", 4.0)


BUILD = {"whiterock-pier": pier, "whiterock-sign": sign, "whiterock-rock": rock, "whiterock-station": station}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
