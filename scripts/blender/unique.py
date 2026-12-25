"""Metro Vancouver buildings that are like nowhere else, for City Drive: Chinatown's gate over Pender Street and Richmond's skating oval.
  python unique.py OUT id...    ( one id a run; metres; icon-places.js ) Shapes from OpenStreetMap; photos looked at only. No names or logos."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def roof(k, p, cx, y, half, deep, rise):
    """A tiled gate roof lying along x: two slopes off a ridge, its eaves and ridge ends turned up, the tile rows standing proud."""
    n = 12

    def lift(t):                                                                              # the upward flick toward the ends, t -1..1
        return 0.9 * abs(t) ** 4

    for side in (-1.0, 1.0):
        for i in range(n):
            a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            for j in range(3):
                pts = []
                for t, v in ((a, j), (b, j), (b, j + 1), (a, j + 1)):
                    f = v / 3                                                                 # 0 at the eave, 1 at the ridge
                    pts.append((cx + t * half * (1 - 0.14 * f), y + rise * f ** 1.5 + lift(t) * (1 - 0.6 * f), side * deep * (1 - f)))
                k.poly(p["tile" if i % 2 else "tile2"], *pts)
            k.pipe(p["edge"], [(cx + a * half, y + lift(a), side * deep), (cx + b * half, y + lift(b), side * deep)], 0.14, 5)
    ridge = [(cx + t * half * 0.86, y + rise + lift(t) * 0.55, 0.0) for t in (-1, -0.8, -0.4, 0, 0.4, 0.8, 1)]
    k.pipe(p["edge"], ridge, 0.24, 6)
    for x, ry, _ in (ridge[0], ridge[-1]):
        k.pipe(p["edge"], [(x, ry, 0), (x, ry + 0.8, 0)], 0.2, 6, 0.04)


def gate():
    """Four stone posts across the street, three tiled roofs on painted beams, the tall middle one over the traffic."""
    k = Kit()
    p = {"stone": mat("un_stone", 0xC9C6BC, 0.85), "tile": mat("un_tile", 0xD98A1F, 0.55), "tile2": mat("un_tile2", 0xC07414, 0.6), "edge": mat("un_edge", 0xA86A20, 0.6),
         "green": mat("un_green", 0x2F7A63, 0.7), "blue": mat("un_blue", 0x1F3F8F, 0.6), "red": mat("un_red", 0xA3382B, 0.65), "gold": mat("un_gold", 0xD8B24A, 0.4, 0.5), "cream": mat("un_cream", 0xE6DCC0, 0.8)}
    posts = (-9.6, -4.4, 4.4, 9.6)
    for x in posts:
        k.box(p["stone"], (1.3, 1.1, 1.8), (x, 0.0, 0.0))
        k.pipe(p["stone"], [(x, 1.1, 0), (x, 12.6 if abs(x) < 5 else 11.2, 0)], 0.36, 10)
        k.ball(p["stone"], 0.42, (x, 12.9 if abs(x) < 5 else 11.5, 0), (1, 1.3, 1), 10, 6)
    for x0, x1, y in ((-9.6, -4.4, 6.2), (-4.4, 4.4, 7.2), (4.4, 9.6, 6.2)):
        mid, wide = (x0 + x1) / 2, x1 - x0
        for dy, high, m in ((0.0, 0.55, "green"), (0.55, 0.3, "gold"), (0.85, 0.9, "blue"), (1.75, 0.25, "gold"), (2.0, 0.6, "green"), (2.6, 0.5, "red")):
            k.box(p[m], (wide, high, 0.5), (mid, y + dy, 0.0))
        i = x0 + 0.7
        while i < x1 - 0.4:                                                                   # the bracket sets under the eaves
            k.box(p["cream"], (0.22, 0.45, 0.9), (i, y + 3.1, 0.0))
            k.box(p["red"], (0.4, 0.25, 1.2), (i, y + 3.55, 0.0))
            k.box(p["green"], (0.16, 0.6, 0.56), (i + 0.35, y + 1.0, 0.0))
            i += 0.8
        roof(k, p, mid, y + 3.8, wide / 2 + 0.55, 1.5, 1.35)
    for z in (-0.3, 0.3):                                                                     # the name board over the middle
        k.box(p["gold"], (2.9, 1.15, 0.06), (0.0, 7.9, z))
        k.box(p["blue"], (2.6, 0.9, 0.06), (0.0, 8.02, z * 1.15))
        for x in (-0.75, 0.0, 0.75):
            k.box(p["gold"], (0.4, 0.45, 0.04), (x, 8.25, z * 1.3))
    for x in (-10.8, 10.8):                                                                   # a guardian lion on its plinth at each side
        k.box(p["stone"], (1.1, 1.1, 1.1), (x, 0.0, 1.6))
        k.ball(p["stone"], 0.5, (x, 1.55, 1.6), (0.9, 1.0, 1.1), 10, 7)
        k.ball(p["stone"], 0.36, (x, 2.15, 1.9), (1, 1, 1), 10, 7)
        for dx in (-0.25, 0.25):
            k.pipe(p["stone"], [(x + dx, 1.1, 2.05), (x + dx, 1.7, 1.95)], 0.13, 6)
    return k.node("chinatown-gate", 1.5, ground=False)


def oval():
    """The oval: a long hall by the river under one great arched roof, rippled like water, on glass walls and slanting struts."""
    k = Kit()
    p = {"roof": mat("un_roof", 0xC3CBD1, 0.35, 0.6), "roof2": mat("un_roof2", 0xAAB4BC, 0.4, 0.6), "glass": mat("un_glass", 0x5E87A0, 0.15, 0.5), "bar": mat("un_bar", 0xE4E6E6, 0.6),
         "base": mat("un_base", 0xA9A69F, 0.9), "wood": mat("un_wood", 0xB58A58, 0.8)}
    cu, cv = 0.981, -0.193
    c = (3.0, 18.0)
    long, half = 100.0, 52.0

    def at(a, y, s):                                                                          # a along the hall, s across it (south +)
        return (c[0] + cu * a - cv * s, y, c[1] + cv * a + cu * s)

    def high(s):
        return 14.0 + 11.0 * (1 - (s / (half + 4)) ** 2)
    n, m = 40, 12
    for i in range(n):
        a0, a1 = -long - 4 + (2 * long + 8) * i / n, -long - 4 + (2 * long + 8) * (i + 1) / n
        r0, r1 = 0.9 * (i % 2), 0.9 * ((i + 1) % 2)                                           # the ripples, crest and trough by turns
        for j in range(m):
            s0, s1 = -(half + 4) + 2 * (half + 4) * j / m, -(half + 4) + 2 * (half + 4) * (j + 1) / m
            k.poly(p["roof" if i % 4 < 2 else "roof2"], at(a0, high(s0) + r0, s0), at(a1, high(s0) + r1, s0), at(a1, high(s1) + r1, s1), at(a0, high(s1) + r0, s1))
        for side in (-1, 1):
            s = side * (half + 4)
            k.poly(p["wood"], at(a0, high(s) - 1.4, s), at(a1, high(s) - 1.4, s), at(a1, high(s) + r1, s), at(a0, high(s) + r0, s))
    for side in (-1.0, 1.0):
        s = side * half
        k.poly(p["base"], at(-long, 0, s), at(long, 0, s), at(long, 4.0, s), at(-long, 4.0, s))
        k.poly(p["glass"], at(-long, 4.0, s), at(long, 4.0, s), at(long, high(s), s), at(-long, high(s), s))
        a = -long + 6
        while a < long - 3:
            k.pipe(p["bar"], [at(a, 4.0, s + side * 0.2), at(a, high(s), s + side * 0.2)], 0.18, 4)
            k.pipe(p["wood"], [at(a + 4, 0.0, side * (half + 9)), at(a, high(side * (half + 3)) - 0.8, side * (half + 3))], 0.45, 6)
            a += 12.0
    for end in (-long, long):                                                                  # the arched ends, glazed
        arc = [at(end, high(-half + 2 * half * j / m), -half + 2 * half * j / m) for j in range(m + 1)]
        k.poly(p["base"], at(end, 0, -half), at(end, 0, half), at(end, 4.0, half), at(end, 4.0, -half))
        k.poly(p["glass"], at(end, 4.0, -half), *arc, at(end, 4.0, half))
        for j in range(1, m):
            s = -half + 2 * half * j / m
            k.pipe(p["bar"], [at(end + (0.2 if end > 0 else -0.2), 4.0, s), at(end + (0.2 if end > 0 else -0.2), high(s) - 0.2, s)], 0.18, 4)
    return k.node("richmond-oval", 6.0, ground=False)


BUILD = {"chinatown-gate": gate, "richmond-oval": oval}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
