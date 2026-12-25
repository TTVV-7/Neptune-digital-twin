"""New Westminster's quay for City Drive: the tin soldier, and the sternwheeler Samson V at her berth.
  python newwest.py OUT id...    ( one id a run; x along the heading, z to its right; metres; icon-places.js )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import cube, wall  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from paris import disc, facing  # noqa: E402
from rome import letters  # noqa: E402


def paints():
    return {
        "red": mat("nw_red", 0xC0182A, 0.45, 0.2), "gold": mat("nw_gold", 0xF2B824, 0.45, 0.3), "navy": mat("nw_navy", 0x1B2440, 0.45, 0.2), "black": mat("nw_black", 0x141518, 0.35, 0.3),
        "skin": mat("nw_skin", 0xE9C9A6, 0.7), "steel": mat("nw_steel", 0xB9BEC4, 0.35, 0.7), "white": mat("nw_white", 0xEDEDE6, 0.8), "grey": mat("nw_grey", 0x8E979C, 0.85),
        "wheel": mat("nw_wheel", 0xB4251E, 0.7), "deck": mat("nw_deck", 0x9C3327, 0.85), "hull": mat("nw_hull", 0x23262B, 0.8), "glass": mat("nw_glass", 0x2A3A44, 0.25, 0.4), "stone": mat("nw_stone", 0xA9A49A, 0.95),
    }


def tube(k, m, pts, r, sides=16, r1=None):
    k.pipe(m, pts, r, sides, r1, True, angle=40)


def soldier():
    k, p = Kit(), paints()
    cube(k, p["stone"], -1.5, 1.5, -1.8, 1.8, -1.0, 0.35, 4.0)
    for z in (-0.5, 0.5):
        k.ball(p["black"], 0.52, (0.25, 0.6, z), (1.45, 0.9, 1.0), 16, 10)                   # boots
        tube(k, p["navy"], [(0, 0.6, z), (0, 2.6, z), (0, 4.7, z * 0.92)], 0.4, 16, 0.46)    # legs
    # the tunic: flaring at its skirt, broad at the shoulders
    rows = []
    for y, a, b in ((4.3, 0.8, 1.15), (5.2, 0.68, 0.98), (5.5, 0.66, 0.96), (7.0, 0.74, 1.18), (7.6, 0.72, 1.22), (7.85, 0.45, 0.8)):
        rows.append([(math.cos(TAU * i / 24) * a, y, math.sin(TAU * i / 24) * b) for i in range(24)])
    k.grid(p["red"], rows, True, 45, True)
    k.grid(p["gold"], [[(math.cos(TAU * i / 24) * 0.71, y, math.sin(TAU * i / 24) * 1.02) for i in range(24)] for y in (5.32, 5.64)], True, 40)    # belt
    k.box(p["steel"], (0.1, 0.4, 0.55), (0.72, 5.28, 0))
    for y in (6.0, 6.45, 6.9, 7.35):
        k.ball(p["gold"], 0.11, (0.76, y, 0))
    k.ball(p["gold"], 0.2, (0.72, 7.15, 0.55), (0.5, 1.0, 1.0))                              # the heart he wears
    for side in (-1, 1):
        tube(k, p["red"], [(0, 7.45, side * 1.3), (0, 6.2, side * 1.45), (0.05, 5.0, side * 1.45)], 0.33, 12, 0.27)
        tube(k, p["gold"], [(0.05, 5.0, side * 1.45), (0.06, 4.75, side * 1.45)], 0.29, 12)
        k.ball(p["skin"], 0.26, (0.07, 4.45, side * 1.45), (0.9, 1.3, 0.8))
        for i in range(3):                                                                   # a sergeant's stripes
            y = 6.95 - i * 0.2
            k.pipe(p["gold"], [(-0.25, y + 0.15, side * 1.75), (0, y - 0.05, side * 1.8), (0.25, y + 0.15, side * 1.75)], 0.05, 4)
    tube(k, p["skin"], [(0, 7.8, 0), (0, 8.1, 0)], 0.28)
    tube(k, p["skin"], [(0, 8.05, 0), (0, 8.55, 0), (0, 9.0, 0)], 0.56, 20)                  # head
    for side in (-1, 1):
        k.ball(p["black"], 0.07, (0.54, 8.68, side * 0.2))
        k.ball(p["red"], 0.11, (0.5, 8.42, side * 0.35), (0.4, 0.8, 0.8))
        k.pipe(p["black"], [(0.57, 8.38, 0), (0.56, 8.34, side * 0.16), (0.52, 8.42, side * 0.3)], 0.045, 6)
    k.ball(p["skin"], 0.11, (0.57, 8.52, 0))
    tube(k, p["red"], [(0, 9.0, 0), (0, 9.35, 0), (0, 9.75, 0)], 0.6, 20)                    # pillbox cap
    for y in (9.02, 9.68):
        tube(k, p["gold"], [(0, y, 0), (0, y + 0.1, 0)], 0.63, 20)
    k.ball(p["gold"], 0.13, (0, 9.86, 0))
    return k.node("newwest-soldier", 3.0)


def rail(k, m, pts, post=1.6, tall=1.0):
    for (x0, y, z0), (x1, _, z1) in zip(pts, pts[1:]):
        n = max(1, round(math.hypot(x1 - x0, z1 - z0) / post))
        for i in range(n + 1):
            x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n
            k.pipe(m, [(x, y, z), (x, y + tall, z)], 0.045, 4)
        for h in (0.55, tall):
            k.pipe(m, [(x0, y + h, z0), (x1, y + h, z1)], 0.05, 4)


def house(k, p, x0, x1, half, y0, y1, step):
    cube(k, p["white"], x0, x1, -half, half, y0, y1, 3.0)
    x = x0 + 1.2
    while x < x1 - 0.8:
        for side in (-1, 1):
            wall(k, p["glass"], facing(x, side * half, 0, side), -0.35, 0.35, y0 + 0.9, y1 - 0.35, 0.03)
        x += step


def samson():
    k, p = Kit(), paints()
    # her hull: square at the stern, drawn in to a blunt bow (+x); 0 is the water
    plan = [(-13.0, -4.4), (10.0, -4.4), (14.0, -3.2), (16.0, -1.2), (16.0, 1.2), (14.0, 3.2), (10.0, 4.4), (-13.0, 4.4)]
    k.grid(p["hull"], [[(x * s, y, z * q) for x, z in plan] for y, s, q in ((-1.0, 0.95, 0.85), (0.6, 1.0, 1.0), (1.2, 1.0, 1.02))], True, 30)
    k.poly(p["deck"], *[(x, 1.2, z * 1.02) for x, z in plan])
    k.pipe(p["wheel"], [(x, 1.12, z * 1.04) for x, z in plan + plan[:1]], 0.1, 4)
    house(k, p, -12.0, 8.0, 3.7, 1.2, 4.0, 1.9)
    cube(k, p["grey"], -12.8, 9.4, -4.5, 4.5, 4.0, 4.2, 6.0)
    house(k, p, -10.5, 4.0, 3.0, 4.2, 6.5, 1.8)
    cube(k, p["grey"], -11.3, 5.4, -3.8, 3.8, 6.5, 6.66, 6.0)
    house(k, p, -0.5, 3.5, 1.7, 6.66, 8.8, 1.2)                                              # pilothouse
    cube(k, p["hull"], -0.9, 4.0, -2.1, 2.1, 8.8, 8.98, 4.0)
    rail(k, p["hull"], [(-12.8, 4.2, -4.4), (9.3, 4.2, -4.4), (9.3, 4.2, 4.4), (-12.8, 4.2, 4.4), (-12.8, 4.2, -4.4)])
    rail(k, p["hull"], [(-11.2, 6.66, -3.7), (5.3, 6.66, -3.7), (5.3, 6.66, 3.7), (-11.2, 6.66, 3.7), (-11.2, 6.66, -3.7)])
    # the funnel: buff with a black top
    tube(k, p["gold"], [(-3.5, 6.6, 0), (-3.5, 9.5, 0), (-3.5, 11.4, 0)], 0.75, 18)
    tube(k, p["black"], [(-3.5, 11.35, 0), (-3.5, 12.4, 0)], 0.8, 18)
    # the derrick at her bow, its two legs leaning out, and the stays
    for side in (-1, 1):
        k.pipe(p["white"], [(11.0, 1.2, side * 3.2), (14.6, 11.0, side * 0.9)], 0.22, 8)
        k.pipe(p["black"], [(14.6, 11.0, side * 0.9), (1.5, 9.0, side * 1.6)], 0.04, 4)
    k.pipe(p["white"], [(14.6, 11.0, -0.9), (14.6, 11.0, 0.9)], 0.2, 8)
    k.pipe(p["black"], [(14.6, 11.0, 0), (15.8, 1.3, 0)], 0.05, 4)
    k.pipe(p["white"], [(2.0, 8.9, 0), (2.0, 13.0, 0)], 0.08, 6)                             # mast
    # the red wheel at her stern, and the arms that carry it
    cx, cy, r, half = -16.0, 1.7, 2.6, 3.6
    for z in (-half, -half / 3, half / 3, half):
        for q in (r, r * 0.55):
            k.pipe(p["wheel"], [(cx + math.cos(TAU * i / 16) * q, cy + math.sin(TAU * i / 16) * q, z) for i in range(17)], 0.09, 4)
        for i in range(12):
            a = TAU * i / 12
            k.pipe(p["wheel"], [(cx, cy, z), (cx + math.cos(a) * r, cy + math.sin(a) * r, z)], 0.07, 4)
    for i in range(12):                                                                      # the buckets
        a = TAU * i / 12
        u, v = math.cos(a), math.sin(a)
        k.poly(p["wheel"], (cx + u * (r - 0.1), cy + v * (r - 0.1), -half - 0.1), (cx + u * (r + 0.45), cy + v * (r + 0.45), -half - 0.1), (cx + u * (r + 0.45), cy + v * (r + 0.45), half + 0.1), (cx + u * (r - 0.1), cy + v * (r - 0.1), half + 0.1))
    k.pipe(p["black"], [(cx, cy, -half - 0.5), (cx, cy, half + 0.5)], 0.22, 8)
    for z in (-4.1, 4.1):
        k.pipe(p["white"], [(-12.0, 1.8, z), (cx, cy, z)], 0.25, 6)
    for side in (-1, 1):
        letters(k, p["black"], facing(1.0, side * 3.72, 0, side), "SAMSON V", 0, 3.35, 0.42, 0.04)
    return k.node("newwest-samson", 5.0)


BUILD = {"newwest-soldier": soldier, "newwest-samson": samson}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
