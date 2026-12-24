"""Granada for City Drive, as europe.py: the Alhambra's palaces on their hill, the Alcazaba beside them, Charles V's palace with its round court.
  python europe_granada.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, wall  # noqa: E402
from europe_monaco import arched, hoop  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_siena import between  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import Kit, mix  # noqa: E402
from paris import disc, facing  # noqa: E402

TAU = math.tau
E, W, S, N = "E", "W", "S", "N"        # a block's walls: +x, -x, +z, -z


def paints():
    return {
        "clay": mat("gr_clay", 0xB67C58, 0.95), "red": mat("gr_red", 0xAF6E4D, 0.95), "tan": mat("gr_tan", 0xB4906A, 0.95), "grey": mat("gr_grey", 0xA5967B, 0.95),
        "pale": mat("gr_pale", 0xC5A17B, 0.94), "cream": mat("gr_cream", 0xDCC6A4, 0.92), "lace": mat("gr_lace", 0xD2B48A, 0.92), "marble": mat("gr_marble", 0xE4DED0, 0.7),
        "tile": mat("gr_tile", 0x84705F, 0.94), "tile2": mat("gr_tile2", 0x8E6E58, 0.94), "dark": mat("gr_dark", 0x2A2523, 0.6, 0.1), "wood": mat("gr_wood", 0x5C4433, 0.85),
        "green": mat("gr_hedge", 0x4B6136, 0.95), "water": mat("gr_water", 0x3F5F52, 0.15, 0.2), "pave": mat("gr_pave", 0xCFC3AE, 0.9), "earth": mat("gr_earth", 0xB79F7E, 0.95),
    }


def stained(k, ms, F, s0, s1, y0, y1, rnd, many=1.0, size=2.2, d=0.07):
    """Rammed clay mended over seven hundred years: patches of other shades, no two alike, on a wall; the lifts it was rammed in."""
    area, size = (s1 - s0) * (y1 - y0), size * 0.56
    y = y0 + 0.8
    while many and y < y1 - 0.3:
        k.poly(mat("gr_course", 0x9A7052, 0.96), F(s0, y, d - 0.03), F(s1, y, d - 0.03), F(s1, y + 0.06, d - 0.03), F(s0, y + 0.06, d - 0.03))
        y += 1.7
    for _ in range(int(area / (size * size * 7) * many)):
        s, y, r = rnd.uniform(s0, s1), rnd.uniform(y0, y1), rnd.uniform(0.4, 1.6) * size
        n = 8
        pts = []
        for i in range(n):
            q = r * rnd.uniform(0.65, 1.15)
            pts.append(F(min(s1, max(s0, s + math.cos(TAU * i / n) * q * 1.9)), min(y1, max(y0, y + math.sin(TAU * i / n) * q * 0.62)), d))
        k.poly(rnd.choice(ms), *pts)
        d += 0.0015


def merlons(k, m, F, half, y, wide=1.05, gap=0.75, high=1.0, thick=0.7, d=0.0):
    """Battlements with a little pyramid on each, as the Moors built them."""
    n = max(1, round(2 * half / (wide + gap)))
    w = (2 * half / n - gap) / 2
    for i in range(n):
        s = mix(-half, half, (i + 0.5) / n)
        foot = [F(s - w, y, d), F(s + w, y, d), F(s + w, y, d - thick), F(s - w, y, d - thick)]
        head = [F(s - w, y + high, d), F(s + w, y + high, d), F(s + w, y + high, d - thick), F(s - w, y + high, d - thick)]
        k.add(m, foot + head + [F(s, y + high + 0.42, d - thick / 2)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)], 20)


def keep(k, m, x0, x1, z0, z1, y0, y1, ms=None, rnd=None, teeth=True, many=1.0, batter=0.0, sides="EWSN", roof=None, size=2.2):
    """A tower: four plain walls (leaning in by `batter` as they rise), patched, a floor on top within its battlements."""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    n = max(2, round((y1 - y0) / 4))
    for name, F, half in onto(x0, x1, z0, z1):
        c = max(2, round(half / 2))
        lean = lambda t: batter * (1 - t) ** 2.2  # noqa: E731
        k.grid(m, [[F(mix(-half - lean(j / n), half + lean(j / n), i / c), mix(y0, y1, j / n), lean(j / n)) for i in range(c + 1)] for j in range(n + 1)], angle=20)
        if ms and name in sides:
            stained(k, ms, F, -half, half, mix(y0, y1, 0.3) if batter else y0, y1 - 0.2, rnd, many, size)
        if teeth:
            merlons(k, m, F, half, y1)
    lid = y1 - (0.02 if not teeth else 0.0)
    k.poly(roof or m, (x0, lid, z0), (x1, lid, z0), (x1, lid, z1), (x0, lid, z1))
    return cx, cz


def hipped(k, p, x0, x1, z0, z1, y0, y1, over=0.7, hip=None, tile="tile", soffit=True):
    """A tiled roof reaching out over its walls, boards under it, its ridge the long way."""
    a0, a1, b0, b1 = x0 - over, x1 + over, z0 - over, z1 + over
    along = "x" if a1 - a0 >= b1 - b0 else "z"
    narrow = min(a1 - a0, b1 - b0)
    slated(k, p[tile], a0, a1, b0, b1, y0, y1, narrow / 2 if hip is None else hip, along)
    if soffit:
        k.poly(p["wood"], (a0, y0 - 0.02, b0), (a1, y0 - 0.02, b0), (a1, y0 - 0.02, b1), (a0, y0 - 0.02, b1))
    for name, F, half in onto(a0, a1, b0, b1):
        k.poly(p["tile2"], F(-half, y0 - 0.16, 0), F(half, y0 - 0.16, 0), F(half, y0 + 0.05, 0), F(-half, y0 + 0.05, 0))


def leanto(k, p, F, s0, s1, y0, y1, deep, tile="tile"):
    """A roof of one slope: its low edge out at the frame's front, its high edge `deep` behind it."""
    n = max(1, round((s1 - s0) / 4))
    k.grid(p[tile], [[F(mix(s0, s1, i / n), y, d) for i in range(n + 1)] for y, d in ((y0, 0.6), (y1, -deep))], angle=20)
    k.poly(p["tile2"], F(s0, y0 - 0.18, 0.6), F(s1, y0 - 0.18, 0.6), F(s1, y0, 0.6), F(s0, y0, 0.6))
    k.poly(p["wood"], F(s0, y0 - 0.18, 0.6), F(s1, y0 - 0.18, 0.6), F(s1, y0 - 0.18, -0.3), F(s0, y0 - 0.18, -0.3))


def house(k, p, x0, x1, z0, z1, base, eave, peak, rnd, m="clay", many=0.7, over=0.7, hip=None, patches=("pale", "red", "tan"), tile="tile"):
    cube(k, p[m], x0, x1, z0, z1, base, eave, 4.0, False)
    for _, F, half in onto(x0, x1, z0, z1):
        stained(k, [p[q] for q in patches], F, -half, half, base, eave - 0.3, rnd, many, 1.7)
    hipped(k, p, x0, x1, z0, z1, eave, peak, over, hip, tile)


def lights(k, p, F, ss, y, w, h, d=0.1, head=True, sill=True, frame=None):
    """Small windows, round-headed or square, each in a thin frame."""
    for s in ss:
        if frame:
            k.box(p[frame], (w + 0.5, h + 0.45, 0.12), (s, y - 0.2, d - 0.05), F)
        if head:
            arched(k, p["dark"], F, s, y, y + h, w / 2, d + 0.03, 6)
        else:
            k.poly(p["dark"], F(s - w / 2, y, d + 0.03), F(s + w / 2, y, d + 0.03), F(s + w / 2, y + h, d + 0.03), F(s - w / 2, y + h, d + 0.03))


def arcade(k, p, F, s0, s1, y0, spring, top, n, wide=None, wallm="lace", col=0.13, thick=0.5, back=True, deep=2.6):
    """Slender marble columns under a wall of stucco lace, its arches a little stilted; wide: the middle one's width."""
    bays = [(s1 - s0) / n] * n
    if wide:
        rest = (s1 - s0 - wide) / (n - 1)
        bays = [rest] * n
        bays[n // 2] = wide
    a = s0
    for i, b in enumerate(bays):
        half = b / 2 - 0.22
        big = wide and i == n // 2
        k.arch(p[wallm], F, a, a + b, spring + (0.5 if big else 0), top, a + b / 2, half, spring + (0.5 if big else 0) + 0.02, None, thick, 6, inside=False)
        if big:
            for q in (a, a + b):
                k.poly(p[wallm], F(q - 0.3, spring, 0), F(q + 0.3, spring, 0), F(q + 0.3, spring + 0.6, 0), F(q - 0.3, spring + 0.6, 0))
        for j in range(3):
            y = top - 0.5 - j * 0.42
            k.poly(p["cream"], F(a + 0.1, y, 0.05), F(a + b - 0.1, y, 0.05), F(a + b - 0.1, y + 0.12, 0.05), F(a + 0.1, y + 0.12, 0.05))
        a += b
    a = s0
    for i in range(n + 1):
        k.column(p["marble"], F, a, -thick / 2, y0, spring + 0.05, col, 6)
        if i < n:
            a += bays[i]
    if back:
        wall(k, p["cream"], F, s0, s1, y0, top, -deep, 4)


# ------------------------------------------------------------------------ the Nasrid palaces
def alhambra():
    # heading 0: x north over the Darro to the Albaicín, z east. Laid out round the Comares tower, then moved so that the middle of the Court of the Myrtles is the model's own.
    k, p, rnd = Kit(), paints(), random.Random(1238)
    clay, red, tan, grey, pale, cream, dark, wood = (p[q] for q in ("clay", "red", "tan", "grey", "pale", "cream", "dark", "wood"))
    marble = p["marble"]
    # ---- the Comares tower: 45 m from its foot on the slope to its battlements.
    x0, x1, z0, z1 = -8.2, 7.9, -8.0, 8.2
    keep(k, tan, x0, x1, z0, z1, -21, 21.2, (grey, pale, red, tan, grey), rnd, True, 1.6, 1.5, size=2.6)
    for name, F, half in onto(x0, x1, z0, z1):
        if name == "W":
            lights(k, p, F, (-3.6, 0, 3.6), 9.2, 0.9, 1.3)
            continue
        lights(k, p, F, [q * 2.0 for q in (-2, -1, 0, 1, 2)], 9.0, 0.95, 1.7, 0.16, True, True)
        for q in (-3.4, 0, 3.4):
            k.box(p["pale"], (2.6, 3.3, 0.5), (q, 1.0, 0.12), F)
            k.poly(wood, F(q - 0.95, 1.4, 0.4), F(q + 0.95, 1.4, 0.4), F(q + 0.95, 3.6, 0.4), F(q - 0.95, 3.6, 0.4))
            k.poly(dark, F(q - 0.72, 1.55, 0.44), F(q + 0.72, 1.55, 0.44), F(q + 0.72, 3.45, 0.44), F(q - 0.72, 3.45, 0.44))
            upright(k, wood, F, q, 1.5, 3.5, 0.12, 0.44, 0.5)
        lights(k, p, F, [q * 1.5 for q in (-2.6, -1.7, -0.9, 0, 0.9, 1.7, 2.6)], 4.7, 0.35, 0.6, 0.24)
        for y in (7.6, 13.6, -0.8):
            ledge(k, grey if y > 0 else red, F, -half, half, y, 0.18, 0, 0.1)
    # ---- the wall-walk on brackets against its west side, and the clay wall under the Golden Room.
    F = facing(0.6, -12.6, 1, 0)
    corbels(k, wood, facing(1.2, -12.4, 1, 0), 4.4, -0.3, 0.55, 1.1, 1.3, 0.28)
    k.box(red, (9, 1.0, 0.5), (0, -0.3, 0.55), facing(1.2, -12.4, 1, 0))
    cube(k, red, -8, 1.2, -17, -8, -16, -0.3, 4)
    stained(k, (grey, pale, tan), facing(1.2, -12.5, 1, 0), -4.4, 4.4, -15, -0.8, rnd, 1.2)
    # ---- west of it: the Golden Room, the Mexuar, its oratory, the long wing over Machuca's court.
    house(k, p, -14.5, -5.2, -36.0, -17.0, -16, 5.6, 8.0, rnd, "clay", 0.8)
    F = facing(-5.2, -26.5, 1, 0)                                       # seen from the Albaicín: s runs west to east as z does
    lights(k, p, F, [4.0 + 1.0 * i for i in range(5)], 2.0, 0.55, 1.2, 0.1, True)
    lights(k, p, F, (8.6, ), 1.6, 1.5, 2.2, 0.1, False, frame="pale")
    hoop(k, p["pale"], F, 5.6, -1.6, 1.3, 0.3, 0.02, 0.14)
    lights(k, p, F, (-1.5, -4.5, 1.2), -1.2, 0.7, 0.9, 0.1, False)
    house(k, p, -11.6, -3.6, -34.6, -26.2, -16, 3.4, 5.0, rnd, "clay", 0.6, 0.6)
    F = facing(-3.6, -30.4, 1, 0)
    arched(k, dark, F, 1.0, -0.6, 2.2, 0.95, 0.1)
    hoop(k, p["pale"], F, 1.0, 1.25, 0.98, 0.25, 0.02, 0.14)
    lights(k, p, F, (-2.6, 3.2), 0.4, 0.55, 1.0, 0.1)
    house(k, p, -12.4, -4.4, -58.0, -34.6, -15, 2.6, 4.7, rnd, "red", 0.9, 0.7, patches=("pale", "grey", "clay"))
    F = facing(-4.4, -46.3, 1, 0)
    lights(k, p, F, (-9.4, ), 0.0, 1.4, 1.7, 0.1, False)
    for s in (-5.4, -2.6, 0.2):
        lights(k, p, F, (s, ), -0.2, 1.15, 1.8, 0.1, True, frame="red")
    lights(k, p, F, (6.0, 9.0), -0.4, 0.8, 0.9, 0.1, False)
    house(k, p, -44.8, -24.4, -25.6, -17.5, -6, 9.8, 12.8, rnd, "clay", 0.4, 0.8)
    F = facing(-24.4, -21.5, 1, 0)
    lights(k, p, F, (-2.4, 0, 2.4), 5.4, 0.8, 2.6, 0.1, False)
    F = facing(-34.6, -25.6, 0, -1)
    lights(k, p, F, (-7, -3, 1, 5), 5.6, 0.8, 2.2, 0.1, False)
    house(k, p, -45.3, -14.0, -36.4, -25.6, -6, 6.6, 9.4, rnd, "clay", 0.5, 0.7)
    lights(k, p, facing(-14.0, -31, 1, 0), (-3, 0, 3), 3.6, 0.7, 1.4, 0.1, False)
    lights(k, p, facing(-29.6, -36.4, 0, -1), (-12, -8, -4, 0, 4, 8, 12), 3.4, 0.9, 1.7, 0.1, True)
    # Machuca's court: its garden behind the battlements, a hedge cut into arches, the tower at its corner, the wall on toward the Alcazaba.
    k.poly(p["earth"], (-40, 0, -84), (-6, 0, -84), (-6, 0, -36), (-40, 0, -36))
    cube(k, red, -40, -5.0, -84, -57.9, -15, 0, 4, False)
    F = facing(-5.0, -68, 1, 0)
    stained(k, (grey, pale, clay), F, -10, 10, -14, -0.3, rnd, 1.3)
    merlons(k, clay, F, 10, 0, 1.0, 0.8, 1.0, 0.6)
    k.box(dark, (1.9, 2.8, 0.1), (6.6, -4.6, 0.05), F)
    for z in spread(-76, -61, 3.0):
        k.box(p["green"], (1.2, 3.0, 2.2), (-11.5, 0, z))
    k.box(p["green"], (1.3, 1.1, 16), (-11.5, 2.6, -68.5))
    for x in spread(-36, -16, 5):
        k.box(p["green"], (2.6, 0.9, 13), (x, 0, -68))
    keep(k, tan, -10.6, 0.6, -88.6, -77.0, -17, 6.0, (grey, pale, clay), rnd, True, 1.2)
    F = facing(0.6, -82.8, 1, 0)
    lights(k, p, F, (-2.4, 2.4), -1.5, 0.6, 1.4, 0.1)
    lights(k, p, facing(-5, -88.6, 0, -1), (-2, 2), -1.5, 0.6, 1.4, 0.1)
    F, half = between((-3.0, -88.6), (-9.0, -128.0), (-20, -100))
    wall(k, clay, F, -half, half, -16, -1.2)
    stained(k, (grey, pale, red), F, -half, half, -14, -1.5, rnd, 1.1)
    k.box(clay, (2 * half, 0.7, 0.8), (0, -1.2, -0.4), F)
    k.grid(p["earth"], [[F(s, y, d) for s in (-half, half)] for y, d in ((-1.2, -0.7), (-1.3, -7), (-8, -8))], angle=20)
    # ---- the hall of the boat and the towers' little brothers either end of it, the north portico.
    cube(k, clay, -14.9, -7.8, -16.8, 14.0, -2, 6.6, 4, False)
    hipped(k, p, -14.9, -8.4, -13.4, 10.6, 6.6, 8.0, 0.4)
    for a, b in ((-17.0, -13.0), (10.2, 14.2)):
        keep(k, clay, -15.2, -9.6, a, b, -2, 9.4, None, None, True)
        for name, F, half in onto(-15.2, -9.6, a, b):
            lights(k, p, F, (0, ), 7.0, 0.7, 1.2, 0.08)
    F = facing(-19.6, -0.4, -1, 0)
    arcade(k, p, F, -9.9, 9.9, 0.1, 3.2, 5.4, 7, 3.6, deep=4.6)
    k.poly(wood, F(-9.9, 5.3, -0.2), F(9.9, 5.3, -0.2), F(9.9, 5.3, -4.7), F(-9.9, 5.3, -4.7))
    k.box(p["red"], (2.2, 4.0, 0.2), (0, 0.1, -4.6), F)
    arched(k, dark, F, 0, 0.1, 3.9, 0.95, -4.35)
    leanto(k, p, F, -10.4, 10.4, 5.5, 7.2, 4.6)
    # ---- the Court of the Myrtles: the long pool, its clipped hedges, white walls with their doors in pairs.
    k.poly(p["pave"], (-55.2, 0.08, -10.6), (-14.8, 0.08, -10.6), (-14.8, 0.08, 9.8), (-55.2, 0.08, 9.8))
    k.poly(p["water"], (-50.6, 0.16, -3.9), (-23.6, 0.16, -3.9), (-23.6, 0.16, 3.1), (-50.6, 0.16, 3.1))
    for z in (-3.9, 3.1):
        k.box(marble, (27.6, 0.2, 0.4), (-37.1, 0.04, z))
    for x in (-50.6, -23.6):
        k.box(marble, (0.4, 0.2, 7.2), (x, 0.04, -0.4))
    for z in (-7.0, 6.2):
        k.box(p["green"], (26.6, 0.95, 1.7), (-37.1, 0.05, z))
    for a, b, face, fz in ((-17.6, -10.6, 1, -10.6), (9.8, 17.0, -1, 9.8)):
        cube(k, clay, -55.0, -15.0, a, b, -3, 7.4, 4, False)
        hipped(k, p, -55.0, -15.0, a, b, 7.4, 9.7, 0.8)
        F = facing(-35, fz, 0, face)
        wall(k, cream, F, -19.8, 19.8, 0, 7.35, 0.06)
        for s in (-14, 14):
            k.box(p["lace"], (2.7, 6.4, 0.1), (s, 0.1, 0.08), F)
            arched(k, dark, F, s, 0.1, 3.1, 0.85, 0.2)
            lights(k, p, F, (s - 0.45, s + 0.45), 4.4, 0.6, 1.4, 0.2)
        for s in (-6, 6):
            arched(k, wood, F, s, 0.1, 2.3, 0.55, 0.12)
            lights(k, p, F, (s - 0.4, s + 0.4), 4.6, 0.5, 1.1, 0.1)
        lights(k, p, F, (-0.4, 0.4), 4.6, 0.5, 1.1, 0.1)
    # ---- its south end against the emperor's palace: portico, a row of small windows, a gallery over all.
    F = facing(-54.8, -0.4, 1, 0)
    arcade(k, p, F, -10.0, 10.0, 0.1, 3.2, 5.6, 7, 3.6, deep=3.6)
    cube(k, clay, -65.0, -58.4, -18.2, 15.6, -3, 14.2, 4, False)
    k.poly(wood, F(-10, 5.55, 0), F(10, 5.55, 0), F(10, 5.55, -3.7), F(-10, 5.55, -3.7))
    wall(k, cream, F, -10.0, 10.0, 5.6, 10.6, 0.0)
    for a in (-10.0, 10.0):
        wall(k, clay, facing(-56.7, -0.4 + a, 0, 1 if a > 0 else -1), -1.9, 1.9, -1, 14.0)
    lights(k, p, F, [q * 2.7 for q in range(-3, 4)], 7.0, 1.1, 1.9, 0.08, False, frame="lace")
    arcade(k, p, F, -10.0, 10.0, 10.6, 12.2, 14.0, 7, 3.4, "clay", 0.11, 0.4, deep=3.4)
    k.box(wood, (20, 0.85, 0.08), (0, 10.6, -0.15), F)
    hipped(k, p, -65.0, -54.4, -18.2, 15.6, 14.2, 16.6, 0.7)
    # ---- the Court of the Lions: a wood of columns, two pavilions, the hall of the two sisters, the Abencerrajes, the kings.
    cx, cz = -53.7, 37.7
    cube(k, clay, -78.0, -63.6, 18.4, 61.4, -4, 6.8, 4, False)
    cube(k, clay, -45.0, -26.6, 16.4, 54.6, -4, 6.4, 4, False)
    cube(k, clay, -67.7, -40.0, 52.4, 62.0, -4, 6.8, 4, False)
    cube(k, clay, -63.6, -45.0, 14.4, 22.6, -4, 6.0, 4, False)
    hipped(k, p, -78.0, -63.6, 18.4, 61.4, 6.8, 9.4, 0.6)
    hipped(k, p, -45.0, -26.6, 16.4, 54.6, 6.4, 9.0, 0.6)
    hipped(k, p, -67.7, -40.0, 54.6, 62.0, 6.8, 9.2, 0.6)
    hipped(k, p, -63.6, -45.0, 14.4, 20.4, 6.0, 7.8, 0.6)
    k.poly(p["pave"], (-63.6, 0.08, 22.6), (-45, 0.08, 22.6), (-45, 0.08, 52.4), (-63.6, 0.08, 52.4))
    for F, a, n in ((facing(-47.0, cz, -1, 0), 12.9, 12), (facing(-60.6, cz, 1, 0), 12.9, 12), (facing(cx, 24.9, 0, 1), 6.8, 7), (facing(cx, 50.5, 0, -1), 6.8, 7)):
        arcade(k, p, F, -a, a, 0.1, 2.5, 4.4, n, None, deep=2.0)
        leanto(k, p, F, -a - 0.4, a + 0.4, 4.5, 6.0, 2.4)
    for z, face in ((27.6, 1), (47.8, -1)):
        for name, F, half in onto(cx - 2.3, cx + 2.3, z - 2.3, z + 2.3):
            arcade(k, p, F, -2.3, 2.3, 0.1, 2.6, 4.9, 3, 1.9, back=False)
        hipped(k, p, cx - 2.3, cx + 2.3, z - 2.3, z + 2.3, 5.0, 7.4, 0.6)
    k.turned(marble, [(1.75, 0.95), (1.95, 1.1), (2.0, 1.5), (1.8, 1.55), (1.7, 1.25), (0, 1.2)], 12, (cx, 0, cz))
    k.turned(marble, [(0.5, 0.1), (0.4, 1.2), (0.16, 1.4), (0.14, 1.9), (0, 1.9)], 8, (cx, 0, cz))
    for i in range(12):
        F = facing(cx + 1.75 * math.cos(TAU * i / 12), cz + 1.75 * math.sin(TAU * i / 12), math.cos(TAU * i / 12), math.sin(TAU * i / 12))
        k.pipe(marble, [F(0, 0.72, -0.5), F(0, 0.78, 0.1), F(0, 0.86, 0.35)], [0.22, 0.24, 0.24], 6)
        k.ball(marble, 0.2, F(0, 1.0, 0.45), (1, 1, 1), 6, 4)
        for a in (-0.13, 0.13):
            k.box(marble, (0.13, 0.62, 0.14), (a, 0.08, 0.28), F)
            k.box(marble, (0.13, 0.62, 0.14), (a, 0.08, -0.35), F)
    for x0_, z0_, r, eave, peak in ((-37.4, 37.7, 5.4, 12.0, 15.8), (-70.4, 37.7, 5.0, 12.4, 16.4)):
        ring = lambda q, y: [(x0_ + math.cos(TAU * (i + 0.5) / 8) * q, y, z0_ + math.sin(TAU * (i + 0.5) / 8) * q) for i in range(8)]  # noqa: E731,B023
        k.grid(clay, [ring(r, y) for y in (6, 9, eave)], True, 20)
        k.grid(p["tile"], [ring(r + 0.7, eave), ring(0.05, peak)], True, 20)
        k.grid(p["tile2"], [ring(r + 0.7, eave - 0.2), ring(r + 0.7, eave)], True, 20)
        k.poly(wood, *ring(r + 0.7, eave - 0.2))
        for i in range(8):
            a = TAU * i / 8
            F = facing(x0_ + math.cos(a) * r * 0.924, z0_ + math.sin(a) * r * 0.924, math.cos(a), math.sin(a))
            lights(k, p, F, (-0.75, 0.75), eave - 2.6, 0.8, 1.6, 0.08)
    for z in (55.6, 58.2, 60.8):
        pass
    for x in (-62, -53.8, -45.6):
        house(k, p, x - 2.2, x + 2.2, 55.8, 60.6, 7, 10.2, 12.0, rnd, "clay", 0, 0.5)
    # ---- the emperor's rooms round Lindaraja's garden, the galleries over the slope, the queen's dressing room on its tower.
    k.poly(p["green"], (-27, -0.1, 24), (-5, -0.1, 24), (-9, -0.1, 52), (-27, -0.1, 52))
    house(k, p, -6.2, 1.4, 22.9, 38.6, -14, 5.3, 7.6, rnd, "clay", 1.0, 0.7)
    F = facing(1.4, 30.7, 1, 0)
    k.box(p["pale"], (14.6, 1.1, 0.1), (0, 4.0, 0.05), F)
    for s in spread(-7.2, 7.2, 1.1):
        lights(k, p, F, (s, ), 4.1, 0.8, 0.9, 0.12, True)
    arched(k, dark, F, -1.2, -2.4, 1.0, 0.85, 0.1)
    lights(k, p, F, (-5.8, ), -0.8, 1.2, 1.5, 0.1, False, frame="pale")
    lights(k, p, F, (4.8, ), -0.6, 0.9, 1.0, 0.1, False)
    # The two galleries of dark wood between it and the great tower.
    cube(k, clay, -8.2, 0.4, 8.2, 22.9, -14, -1.4, 4)
    stained(k, (grey, pale, red), facing(0.4, 15.5, 1, 0), -7.2, 7.2, -13, -1.8, rnd, 1.1)
    cube(k, clay, -8.2, -3.0, 8.2, 22.9, -1.4, 4.6, 4, False)
    F = facing(0.2, 15.5, 1, 0)
    for y in (-1.4, 1.5):
        k.box(wood, (14.7, 0.28, 0.5), (0, y - 0.1, -0.2), F)
        k.box(wood, (14.7, 0.14, 0.12), (0, y + 1.05, -0.1), F)
        for s in spread(-7.3, 7.3, 0.55):
            upright(k, wood, F, s, y + 0.1, y + 1.05, 0.07, -0.14, -0.06)
        for s in (-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2):
            k.box(p["pale"] if y > 0 else wood, (0.2, 2.6, 0.2), (s, y + 0.1, -0.15), F)
    k.poly(wood, (-3, 1.45, 8.2), (0.2, 1.45, 8.2), (0.2, 1.45, 22.9), (-3, 1.45, 22.9))
    leanto(k, p, F, -7.35, 7.35, 4.4, 6.2, 5.0)
    leanto(k, p, facing(-8.2, 15.5, -1, 0), -7.35, 7.35, 4.8, 6.2, 3.4)
    house(k, p, -28.4, -7.0, 47.0, 57.0, -10, 5.7, 7.8, rnd, "clay", 0.9)
    lights(k, p, facing(-7.0, 52, 1, 0), (-2.6, 0.4, 3.2), 1.6, 1.0, 1.7, 0.1, False)
    lights(k, p, facing(-17.7, 57.0, 0, 1), (-7, -3, 1, 5), 1.8, 1.0, 1.7, 0.1, False)
    house(k, p, -7.0, -0.6, 38.6, 47.5, -12, 4.6, 6.4, rnd, "clay", 0.8)
    x0, x1, z0, z1 = 1.4, 9.8, 36.8, 43.8
    keep(k, clay, x0, x1, z0, z1, -20, 2.6, (pale, red, clay), rnd, False, 0.5, 0.8)
    for name, F, half in onto(x0, x1, z0, z1):
        k.box(p["pale"], (2 * half + 0.3, 0.2, 0.3), (0, 2.5, 0), F)
        for s in spread(-half, half, 1.25):
            lights(k, p, F, (s, ), -1.4, 0.7, 1.0, 0.1, False)
        n = max(3, round(2 * half / 1.35))
        for i in range(n + 1):
            k.box(marble, (0.17, 1.5, 0.17), (mix(-half + 0.1, half - 0.1, i / n), 2.7, -0.1), F)
        for i in range(n):
            a, b = mix(-half, half, i / n), mix(-half, half, (i + 1) / n)
            k.arch(p["pale"], F, a, b, 4.0, 4.9, (a + b) / 2, (b - a) / 2 - 0.1, 4.0, None, 0.2, 5, inside=False)
    cube(k, dark, x0 + 1.6, x1 - 1.6, z0 + 1.6, z1 - 1.6, 2.6, 4.9, 4, False)
    hipped(k, p, x0, x1, z0, z1, 4.9, 7.4, 0.8)
    # ---- the baths under their domes, by the court.
    k.poly(p["tile2"], (-26.6, 3.4, 17.2), (-9, 3.4, 17.2), (-9, 3.4, 26), (-26.6, 3.4, 26))
    cube(k, clay, -26.6, -9.0, 17.0, 26.0, -3, 3.4, 4, False)
    for x, z, r in ((-23, 21.5, 2.2), (-17.6, 21.5, 2.6), (-12.6, 21.5, 1.8)):
        k.turned(p["pale"], [(r, 3.4), (r * 0.9, 4.1), (r * 0.6, 4.7), (0, 5.0)], 12, (x, 0, z))
    # ---- the gardens' wall on to the Partal, hedges along it.
    pts = [(-0.6, 47.0), (-9.6, 60.0), (-14.0, 78.6)]
    for a, b in zip(pts, pts[1:]):
        F, half = between(a, b, (-40, 65))
        wall(k, tan, F, -half, half, -17, -2.0)
        stained(k, (grey, pale, clay, grey), F, -half, half, -16, -2.4, rnd, 1.6)
        k.box(p["green"], (2 * half - 1, 1.7, 1.2), (0, -2.0, -1.4), F)
        for s in spread(-half, half, 7):
            k.box(tan, (1.5, 15, 1.3), (s, -17, 0.5), F)
    k.poly(p["earth"], (-0.6, -2, 47), (-9.6, -2, 60), (-14, -2, 78.6), (-36, -2, 78.6), (-36, -2, 57), (-20, -2, 47))
    # ---- the Partal: a long low house on the wall, its tower and lantern, the porch of five arches over the pool.
    house(k, p, -21.4, -13.4, 78.6, 112.8, -16, 3.6, 5.6, rnd, "clay", 0.8, 0.7, patches=("pale", "red", "red"))
    F = facing(-13.4, 95.7, 1, 0)
    for s in (-14, -11, -7.6, 11.4, 14.4):
        lights(k, p, F, (s, ), 0.9, 1.0, 1.4, 0.1, False)
    for s in spread(-16, 16, 1.6):
        lights(k, p, F, (s, ), -1.6, 0.6, 1.0, 0.1)
    house(k, p, -14.8, -8.0, 98.2, 107.6, -16, 4.0, 6.0, rnd, "clay", 0.8, 0.6)
    F = facing(-8.0, 102.9, 1, 0)
    for s in (-3.2, 0, 3.2):
        k.box(p["pale"], (2.3, 2.5, 0.1), (s, -1.6, 0.05), F)
        lights(k, p, F, (s - 0.55, s + 0.55), -1.3, 0.8, 1.8, 0.12)
    lights(k, p, F, [q * 0.9 for q in range(-3, 4)], 1.9, 0.5, 0.9, 0.1)
    house(k, p, -18.4, -12.4, 99.6, 106.2, 4, 8.2, 10.4, rnd, "clay", 0, 0.6)
    for name, F, half in onto(-18.4, -12.4, 99.6, 106.2):
        for s in (-1.9, 0, 1.9):
            lights(k, p, F, (s, ), 5.9, 1.2, 1.7, 0.1, False, frame="marble")
    house(k, p, -33.0, -20.4, 78.6, 84.6, -8, 3.2, 5.0, rnd, "clay", 0.6, 0.6)
    house(k, p, -20.4, -12.6, 112.8, 118.0, -14, 2.2, 3.6, rnd, "red", 0.8, 0.6)
    F = facing(-21.4, 98.0, -1, 0)
    arcade(k, p, facing(-24.6, 98.0, -1, 0), -8.2, 8.2, -1.9, 1.3, 3.2, 5, 4.2, deep=3.1)
    leanto(k, p, facing(-24.6, 98.0, -1, 0), -8.6, 8.6, 3.3, 5.0, 3.6)
    cube(k, p["pave"], -43.0, -20.0, 86.0, 112.0, -9, -1.9, 6)
    k.poly(p["water"], (-41.0, -1.82, 88.6), (-29.0, -1.82, 88.6), (-29.0, -1.82, 107.4), (-41.0, -1.82, 107.4))
    house(k, p, -36.4, -30.4, 118.6, 124.4, -9, 2.0, 3.8, rnd, "clay", 0.4, 0.5)
    for a, b in (((-13.0, 118.0), (-16.0, 128.0)), ):
        F, half = between(a, b, (-40, 110))
        wall(k, clay, F, -half, half, -16, -2)
    k.bent({}, lambda x, y, z: (x + 43.0, y, z))
    return k.node("alhambra", 6.0, 0.45, 14)


# ------------------------------------------------------------------------ the Alcazaba
def filled(k, m, ring, y0, y1, floor, inside, ms=None, rnd=None, many=1.0, rim=0.0, step=5.0):
    """A walled terrace: its walls round, its floor; rim: the parapet standing over that."""
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F, half = between(a, b, inside)
        wall(k, m, F, -half, half, y0, y1 + rim, 0, step)
        if rim:
            k.grid(m, [[F(s, y1 + rim, 0) for s in (-half, half)], [F(s, y1 + rim, -0.7) for s in (-half, half)], [F(s, y1, -0.7) for s in (-half, half)]], angle=20)
        if ms:
            stained(k, ms, F, -half, half, y0, y1 + rim - 0.2, rnd, many, 2.4)
    k.poly(floor, *[(x, y1, z) for x, z in ring])


def alcazaba():
    # heading 0: x north, z east; the Vela tower at its west end over the city, three towers in its east wall over the cistern square.
    k, p, rnd = Kit(), paints(), random.Random(1492)
    red, tan, grey, pale, clay, dark, earth = (p[q] for q in ("red", "tan", "grey", "pale", "clay", "dark", "earth"))
    stone = mat("gr_keep", 0xC4A27A, 0.95)
    mid = (0, 0)
    # The outer wall down the slope, a walk behind it.
    outer = [(-27, -52), (6, -57.5), (18.6, -57), (34, -29), (36, -16), (37, 14), (43.5, 40), (43.5, 50), (-26, 50), (-27, 35)]
    filled(k, red, outer, -20, -0.8, earth, mid, (grey, tan, clay, pale), rnd, 1.2, 0.9)
    # The main wall, and the parade ground it holds up.
    inner = [(-21, -43), (4.6, -43), (5.4, -13), (13.6, 6), (27, 27), (29, 44.6), (-20, 44.6)]
    filled(k, clay, inner, -3, 9.6, earth, mid, (red, grey, tan, red), rnd, 1.3, 1.5)
    # The high stretch toward the great towers.
    high = [(6.6, -8), (13.6, 6), (27, 27), (28.4, 40), (0, 40), (0, 24), (4, 10)]
    filled(k, red, high, 9, 12.4, earth, (14, 24), (clay, grey, tan), rnd, 1.0, 1.1)
    for a, b in ((-38, -30), (-28, -20), (-18, -10), (-8, 0), (4, 12), (16, 24)):          # what's left of the soldiers' quarters: low walls of rooms
        for x in (-14, -8, -2):
            k.box(clay, (0.5, 0.9, 7), (x, 9.6, (a + b) / 2))
        k.box(clay, (12, 0.9, 0.5), (-8, 9.6, b))
    # ---- the watch tower, its bell.
    x0, x1, z0, z1 = -8.0, 8.4, -59.8, -43.4
    keep(k, stone, x0, x1, z0, z1, -12, 22, (tan, pale, grey, pale), rnd, False, 1.5, 0.9, size=2.8)
    for name, F, half in onto(x0, x1, z0, z1):
        k.box(stone, (2 * half + 0.24, 1.0, 0.6), (0, 21.6, -0.2), F)
        lights(k, p, F, (0, ), 14.6, 1.1, 1.7, 0.16)
        lights(k, p, F, (-3.4, 3.4), 7.5, 0.5, 1.1, 0.16)
        ledge(k, grey, F, -half, half, 12.2, 0.16, 0, 0.1)
    F = facing(5.4, -57.6, 1, 0)
    for s in (-1.15, 1.15):
        k.box(stone, (0.7, 3.6, 0.8), (s, 22, 0), F)
    k.arch(stone, facing(5.8, -57.6, 1, 0), -1.5, 1.5, 24.4, 27.0, 0, 0.8, 25.0, None, 0.8, 8, rear=True)
    k.poly(stone, F(-1.6, 27, 0.42), F(1.6, 27, 0.42), F(0, 28.4, 0.42))
    k.poly(stone, F(-1.6, 27, -0.42), F(1.6, 27, -0.42), F(0, 28.4, -0.42))
    k.grid(p["tile"], [[F(-1.75, 26.95, d), F(0, 28.5, d), F(1.75, 26.95, d)] for d in (0.5, -0.5)], angle=20)
    k.turned(mat("gr_bronze", 0x6A6148, 0.5, 0.5), [(0.62, 23.4), (0.5, 23.8), (0.4, 24.5), (0.16, 24.9), (0, 24.95)], 12, F(0, 0, 0))
    # ---- the tower of arms, half way along the north wall; the turret behind it; the knights' tower at the corner.
    keep(k, tan, 25.6, 36.6, -31.0, -18.6, -20, 7.6, (grey, clay, pale), rnd, False, 1.3)
    for name, F, half in onto(25.6, 36.6, -31.0, -18.6):
        k.box(tan, (2 * half + 0.1, 0.9, 0.5), (0, 7.4, -0.25), F)
    lights(k, p, facing(36.6, -24.8, 1, 0), (0, ), 1.5, 1.5, 2.6, 0.12)
    lights(k, p, facing(31, -31.0, 0, -1), (0, ), 1.5, 1.0, 1.8, 0.12)
    keep(k, tan, -1.2, 5.6, -33.0, -26.4, 9, 15.4, (clay, pale), rnd, False, 1.0)
    lights(k, p, facing(5.6, -29.7, 1, 0), (-1.6, 1.6), 12.4, 0.6, 1.1, 0.12)
    keep(k, tan, 5.8, 18.6, -67.4, -56.0, -20, 1.4, (grey, clay, pale), rnd, False, 1.3)
    # ---- the three over the square: homage, the broken tower with its crack, the hollow one.
    for x0, x1, z0, z1, top, y0 in ((28.4, 40.6, 39.4, 51.4, 26.6, -18), (1.4, 14.6, 37.6, 49.6, 24.0, -12), (-25.6, -14.6, 35.0, 46.0, 19.6, -12)):
        keep(k, stone, x0, x1, z0, z1, y0, top, (tan, pale, grey, pale), rnd, True, 1.4, 0.5, size=2.7)
        for name, F, half in onto(x0, x1, z0, z1):
            lights(k, p, F, (0, ), top - 4.6, 0.8, 1.2, 0.14, False)
            lights(k, p, F, (-half * 0.45, half * 0.45), top - 11, 0.45, 1.0, 0.14)
            ledge(k, grey, F, -half, half, top - 6.6, 0.16, 0, 0.1)
    F = facing(8.0, 49.6, 0, 1)
    crack = [(1.2, 24.0), (0.5, 21.0), (1.4, 18.6), (0.6, 15.0), (1.1, 12.2), (0.7, 9.0)]
    for a, b in zip(crack, crack[1:]):
        k.poly(dark, F(a[0] - 0.28, a[1], 0.2), F(a[0] + 0.28, a[1], 0.2), F(b[0] + 0.2, b[1], 0.2), F(b[0] - 0.2, b[1], 0.2))
    for a, b, top in ((14.6, 28.4, 13.4), (-14.6, 1.4, 12.2)):                              # the curtain between them
        F = facing((a + b) / 2, 46.4, 0, 1)
        half = (b - a) / 2
        wall(k, clay, F, -half, half, -10, top)
        stained(k, (red, grey, tan, pale), F, -half, half, -6, top - 0.3, rnd, 1.4)
        merlons(k, clay, F, half, top)
        k.poly(earth, F(-half, top, -0.7), F(half, top, -0.7), F(half, top, -6), F(-half, top, -6))
    # The brick house with its row of arches on the walls by the tower of homage.
    cube(k, clay, 15.2, 28.4, 29.6, 38.0, 12.4, 17.6, 4)
    F = facing(28.4, 33.8, 1, 0)
    for s in (-3.0, -1.0, 1.0, 3.0):
        arched(k, dark, F, s, 13.2, 16.4, 0.72, 0.1)
        hoop(k, pale, F, s, 15.68, 0.74, 0.22, 0.02, 0.14)
    F = facing(21.8, 29.6, 0, -1)
    for s in (-5.0, -2.5, 0, 2.5, 5.0):
        arched(k, dark, F, s, 13.2, 16.4, 0.85, 0.1)
        hoop(k, pale, F, s, 15.55, 0.87, 0.22, 0.02, 0.14)
    # ---- the round bastion at the foot of it all, by the wood.
    k.turned(red, [(7.6, -20), (7.0, -6), (6.8, 2.6), (6.8, 3.6), (6.1, 3.6), (6.1, 2.7), (0, 2.7)], 20, (47.6, 0, 54.4))
    for i in range(20):
        a = TAU * i / 20
        F = facing(47.6 + math.cos(a) * 6.9, 54.4 + math.sin(a) * 6.9, math.cos(a), math.sin(a))
        if i % 3 == 0:
            stained(k, (grey, tan, clay), F, -0.9, 0.9, -14, 2, rnd, 1.5, 1.2, 0.1)
    return k.node("alcazaba", 6.0, 0.45, 14)


# ------------------------------------------------------------------------ Charles V's palace, Santa María beside it
def round_window(k, p, F, s, y, r, stone, glass, d=0.0):
    k.poly(glass, *disc(F, r, d + 0.1, s, y, 12))
    k.grid(stone, [[F(s + math.cos(TAU * i / 12) * q, y + math.sin(TAU * i / 12) * q, d + e) for i in range(12)] for q, e in ((r + 0.42, 0.02), (r + 0.34, 0.24), (r + 0.04, 0.2), (r, 0.1))], True, 30)


def carlos_v():
    # heading 280.7: x west to the cistern square, z north to the older palaces; the round court in the middle, its west door open to drive in by.
    k, p, rnd = Kit(), paints(), random.Random(1527)
    stone, rough, trim = mat("cv_stone", 0xC79A62, 0.93), mat("cv_rough", 0xB9864F, 0.95), mat("cv_trim", 0xCFA670, 0.92)
    marble, glass, deep = mat("cv_marble", 0xB9B6AC, 0.8), mat("cv_glass", 0x6D7C7C, 0.25, 0.2), mat("cv_deep", 0x2B2826, 0.6, 0.1)
    tile, tile2, door, floor = mat("cv_tile", 0xB08A68, 0.94), mat("cv_tile2", 0x9C7656, 0.94), mat("cv_door", 0x5A3A26, 0.8), mat("cv_floor", 0xB3ADA2, 0.93)
    speck, inner = mat("cv_speck", 0xC2B7A4, 0.85), mat("cv_inner", 0xBE9D74, 0.94)
    H, HX, HZ = 17.0, 31.3, 31.0
    MID, TOP = 7.4, 8.1
    way, head = 2.6, 5.4                                                # the west door
    fancy = {}
    for name, F, half in onto(-HX, HX, -HZ, HZ):
        west, south, north, east = name == "E", name == "N", name == "S", name == "W"     # the walls' names are the model's, the comments the compass's
        gap = 7.6 if west else 5.2 if south else 0.0
        # The plain wall behind it all; a doorway through the west one.
        if west:
            for a, b in ((-half, -way), (way, half)):
                wall(k, rough, F, a, b, -9, MID)
            wall(k, rough, F, -way, way, head, MID, 0, 3)
        else:
            wall(k, rough, F, -half, half, -9, MID)
        wall(k, stone, F, -half, half, MID, H - 1.6)
        n = 6
        side = 1 if west else -1                                        # the north wall is dressed only by its west corner, plain beside the old palaces
        spans = [(-half + 1.7, -gap), (gap, half - 1.7)] if gap else [(-half + 1.7, half - 1.7)]
        if north:
            spans = [(-half + 1.7, -half + 1.7 + 6 * 3.9)] if F(half, 0, 0)[0] < 0 else [(half - 1.7 - 6 * 3.9, half - 1.7)]
        for a, b in spans:
            n = 6 if gap or north else 14
            bay = (b - a) / n
            for i in range(n):
                s = a + bay * (i + 0.5)
                # Below: cushions of stone in courses, a square window, a round one.
                for j in range(8):
                    y = 0.35 + j * 0.86
                    if 2 <= j < 4 or j == 7 and False:
                        cuts = [(-bay / 2 + 0.36, -0.75), (0.75, bay / 2 - 0.36)]
                    elif j in (5, 6):
                        cuts = [(-bay / 2 + 0.36, -0.86), (0.86, bay / 2 - 0.36)]
                    else:
                        cuts = [(-bay / 2 + 0.36, -0.12 if j % 2 else -0.6), (-0.12 if j % 2 else -0.6, bay / 2 - 0.36)]
                    for q, r in cuts:
                        k.add(rough, [F(s + q + 0.03, y + 0.03, 0), F(s + r - 0.03, y + 0.03, 0), F(s + r - 0.03, y + 0.83, 0), F(s + q + 0.03, y + 0.83, 0), F(s + q + 0.17, y + 0.17, 0.2), F(s + r - 0.17, y + 0.17, 0.2), F(s + r - 0.17, y + 0.69, 0.2), F(s + q + 0.17, y + 0.69, 0.2)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 45)
                k.poly(deep, F(s - 0.6, 2.1, 0.09), F(s + 0.6, 2.1, 0.09), F(s + 0.6, 3.75, 0.09), F(s - 0.6, 3.75, 0.09))
                round_window(k, p, F, s, 5.55, 0.55, rough, deep)
                # Above: a tall window under a pediment or a carved shelf by turns, the round one over it.
                k.box(trim, (1.95, 0.24, 0.3), (s, TOP + 0.1, 0.12), F)
                k.box(trim, (1.75, 3.1, 0.14), (s, TOP + 0.3, 0.07), F)
                k.poly(glass, F(s - 0.6, TOP + 0.4, 0.17), F(s + 0.6, TOP + 0.4, 0.17), F(s + 0.6, TOP + 3.0, 0.17), F(s - 0.6, TOP + 3.0, 0.17))
                k.box(trim, (1.9, 0.5, 0.22), (s, TOP + 3.3, 0.1), F)
                k.box(trim, (2.2, 0.16, 0.5), (s, TOP + 3.8, 0.2), F)
                if i % 2:
                    k.add(trim, [F(s - 1.1, TOP + 3.96, 0.4), F(s + 1.1, TOP + 3.96, 0.4), F(s, TOP + 4.6, 0.4), F(s - 1.1, TOP + 3.96, 0), F(s + 1.1, TOP + 3.96, 0), F(s, TOP + 4.6, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
                else:
                    for q in (-0.8, -0.3, 0.3, 0.8):
                        k.ball(trim, 0.2, F(s + q, TOP + 4.12, 0.18), (1, 1.1, 1), 5, 4)
                round_window(k, p, F, s, TOP + 5.55, 0.5, trim, glass)
            for i in range(n + 1):
                s = a + bay * i
                for j in range(8):                                      # the piers: blocks below, a slim pilaster on a carved foot above
                    y = 0.35 + j * 0.86
                    k.add(rough, [F(s - 0.36, y + 0.03, 0), F(s + 0.36, y + 0.03, 0), F(s + 0.36, y + 0.83, 0), F(s - 0.36, y + 0.83, 0), F(s - 0.34, y + 0.1, 0.36), F(s + 0.34, y + 0.1, 0.36), F(s + 0.34, y + 0.76, 0.36), F(s - 0.34, y + 0.76, 0.36)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 45)
                k.box(trim, (0.95, 1.75, 0.36), (s, TOP, 0.18), F)
                k.poly(rough, F(s - 0.3, TOP + 0.35, 0.38), F(s + 0.3, TOP + 0.35, 0.38), F(s + 0.3, TOP + 1.4, 0.38), F(s - 0.3, TOP + 1.4, 0.38))
                upright(k, trim, F, s, TOP + 1.75, H - 1.9, 0.62, 0, 0.26)
                k.box(trim, (0.86, 0.32, 0.36), (s, H - 1.95, 0.14), F)
        for s in (-half + 0.55, half - 0.55):                            # the corners
            if north and F(s, 0, 0)[0] < 0:
                continue
            for j in range(8):
                y = 0.35 + j * 0.86
                k.box(rough, (1.1, 0.8, 0.36), (s, y + 0.03, 0.18), F)
            k.box(trim, (1.15, 1.75, 0.36), (s, TOP, 0.18), F)
            upright(k, trim, F, s, TOP + 1.75, H - 1.7, 0.95, 0, 0.28)
        # The bands between and over.
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, MID - 0.25), (0.34, MID - 0.1), (0.4, MID + 0.25), (0.75, MID + 0.42), (0.75, MID + 0.6), (0, TOP)])
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, H - 1.65), (0.3, H - 1.6), (0.3, H - 0.85), (0.42, H - 0.8), (0.95, H - 0.35), (1.0, H), (0, H + 0.1)])
        for s in spread(-half, half, 0.95):
            k.box(trim, (0.34, 0.34, 0.5), (s, H - 0.72, 0.5), F)
        k.box(stone, (2 * half + 0.6, 1.4, 1.1), (0, -1.05, 0.05), F) if not west else [k.box(stone, (half - way - 0.3, 1.4, 1.1), (q * (half + way + 0.3) / 2, -1.05, 0.05), F) for q in (-1, 1)]
        fancy[name] = F
    # ---- the west doorway in grey marble: three doors between pairs of columns, three windows, three roundels.
    F = fancy["E"]
    for a, b, y0, y1 in ((-7.5, -way, 0, MID), (way, 7.5, 0, MID), (-way, way, head, MID), (-7.5, 7.5, TOP, H - 1.6)):
        wall(k, marble, F, a, b, y0, y1, 0.3, 4)
    for s in (-7.5, 7.5):
        for y0, y1 in ((0, MID), (TOP, H - 1.6)):
            k.poly(marble, F(s, y0, 0), F(s, y0, 0.3), F(s, y1, 0.3), F(s, y1, 0))
    for s in (-7.0, -5.95, -3.55, 3.55, 5.95, 7.0):
        k.box(marble, (0.95, 1.5, 1.0), (s, 0, 0.8), F)
        k.column(marble, F, s, 0.8, 1.5, MID - 0.3, 0.34, 10)
        k.box(marble, (0.8, 1.2, 0.8), (s, TOP, 0.7), F)
        k.column(marble, F, s, 0.7, TOP + 1.2, H - 1.7, 0.29, 10)
    k.box(marble, (15.6, 0.7, 1.3), (0, MID - 0.3, 0.65), F)
    k.box(marble, (15.6, 0.26, 1.6), (0, MID + 0.4, 0.8), F)
    k.box(marble, (15.4, 0.8, 1.1), (0, H - 1.7, 0.55), F)
    k.cornice(marble, F, -7.9, 7.9, [(1.0, H - 0.9), (1.2, H - 0.8), (1.6, H - 0.35), (1.65, H), (0, H + 0.1)])
    for s in (-4.75, 4.75):
        k.poly(door, F(s - 0.62, 0.1, 0.36), F(s + 0.62, 0.1, 0.36), F(s + 0.62, 2.9, 0.36), F(s - 0.62, 2.9, 0.36))
        k.add(marble, [F(s - 0.95, 3.1, 0.6), F(s + 0.95, 3.1, 0.6), F(s, 3.8, 0.6), F(s - 0.95, 3.1, 0.3), F(s + 0.95, 3.1, 0.3), F(s, 3.8, 0.3)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)
        round_window(k, p, F, s, 5.2, 0.6, marble, trim, 0.3)
    k.add(marble, [F(-3.1, head + 0.3, 0.8), F(3.1, head + 0.3, 0.8), F(0, head + 1.6, 0.8), F(-3.1, head + 0.3, 0.3), F(3.1, head + 0.3, 0.3), F(0, head + 1.6, 0.3)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)
    k.box(marble, (6.2, 0.34, 0.6), (0, head, 0.5), F)
    for s in (-way - 0.24, way + 0.24):
        k.box(marble, (0.46, head, 0.4), (s, 0, 0.4), F)
    for s in (-4.75, 0, 4.75):
        k.box(marble, (2.0, 3.4, 0.2), (s, TOP + 0.3, 0.36), F)
        k.poly(glass, F(s - 0.68, TOP + 0.5, 0.5), F(s + 0.68, TOP + 0.5, 0.5), F(s + 0.68, TOP + 3.3, 0.5), F(s - 0.68, TOP + 3.3, 0.5))
        k.add(marble, [F(s - 1.2, TOP + 3.7, 0.75), F(s + 1.2, TOP + 3.7, 0.75), F(s, TOP + 4.45, 0.75), F(s - 1.2, TOP + 3.7, 0.3), F(s + 1.2, TOP + 3.7, 0.3), F(s, TOP + 4.45, 0.3)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)
        round_window(k, p, F, s, TOP + 5.7, 0.72, marble, speck, 0.3)
        k.ball(marble, 0.42, F(s, TOP + 5.7, 0.42), (1, 1.1, 0.5), 8, 6)
    # ---- the south doorway: one door under a pediment, an arched window between columns over it.
    F = fancy["N"]
    for y0, y1 in ((0, MID), (TOP, H - 1.6)):
        wall(k, marble, F, -5.1, 5.1, y0, y1, 0.3, 4)
        for s in (-5.1, 5.1):
            k.poly(marble, F(s, y0, 0), F(s, y0, 0.3), F(s, y1, 0.3), F(s, y1, 0))
    for s in (-4.5, -3.4, 3.4, 4.5):
        k.box(marble, (1.0, 1.6, 1.0), (s, 0, 0.8), F)
        k.column(marble, F, s, 0.8, 1.6, MID - 0.3, 0.34, 10)
        k.box(marble, (0.8, 1.2, 0.8), (s, TOP, 0.7), F)
        k.column(marble, F, s, 0.7, TOP + 1.2, H - 1.7, 0.29, 10)
    k.box(marble, (10.8, 0.7, 1.3), (0, MID - 0.3, 0.65), F)
    k.box(marble, (10.8, 0.26, 1.6), (0, MID + 0.4, 0.8), F)
    k.box(marble, (10.6, 0.8, 1.1), (0, H - 1.7, 0.55), F)
    k.cornice(marble, F, -5.5, 5.5, [(1.0, H - 0.9), (1.2, H - 0.8), (1.6, H - 0.35), (1.65, H), (0, H + 0.1)])
    k.box(marble, (3.3, 4.6, 0.24), (0, 0, 0.36), F)
    k.poly(door, F(-1.2, 0.1, 0.5), F(1.2, 0.1, 0.5), F(1.2, 4.0, 0.5), F(-1.2, 4.0, 0.5))
    for i in range(2):
        for j in range(4):
            k.box(door, (0.85, 0.72, 0.1), (-0.6 + 1.2 * i, 0.3 + j * 0.93, 0.52), F)
    k.add(marble, [F(-2.3, 4.7, 0.95), F(2.3, 4.7, 0.95), F(0, 5.8, 0.95), F(-2.3, 4.7, 0.3), F(2.3, 4.7, 0.3), F(0, 5.8, 0.3)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], 20)
    arched(k, glass, F, 0, TOP + 0.4, TOP + 6.0, 1.15, 0.42)
    hoop(k, marble, F, 0, TOP + 4.85, 1.17, 0.35, 0.3, 0.62)
    for s in (-2.1, 2.1):
        k.poly(glass, F(s - 0.45, TOP + 0.6, 0.42), F(s + 0.45, TOP + 0.6, 0.42), F(s + 0.45, TOP + 3.7, 0.42), F(s - 0.45, TOP + 3.7, 0.42))
        k.box(marble, (1.3, 0.35, 0.5), (s, TOP + 3.9, 0.4), F)
    # ---- the way in, its doors folded back.
    R, C = 20.6, 15.1
    for s in (-1, 1):
        F = facing((HX + 20.4) / 2, s * way, 0, -s)
        wall(k, inner, F, -(HX - 20.4) / 2 - 0.3, (HX - 20.4) / 2 + 0.3, 0, head, 0, 3)
        k.box(door, (2.5, head - 0.3, 0.12), (-s * 3.4, 0.05, 0.1), F)
    k.poly(inner, (HX + 0.3, head, -way), (20.0, head, -way), (20.0, head, way), (HX + 0.3, head, way))
    k.poly(floor, (HX + 1.2, 0.06, -way), (C, 0.06, -way), (C, 0.06, way), (HX + 1.2, 0.06, way))
    # ---- the round court: thirty-two columns below and above, a wall of doors and niches behind them, the eave running round.
    gate = math.asin(way / R)
    turn = [gate + (TAU - 2 * gate) * i / 72 for i in range(73)]
    at = lambda a, r, y: (math.cos(a) * r, y, math.sin(a) * r)  # noqa: E731
    k.grid(inner, [[at(a, R, y) for a in turn] for y in (0, 3.6, 7.3)], angle=30)
    k.grid(inner, [[at(a, R, y) for a in (-gate, 0, gate)] for y in (head, 7.3)], angle=30)
    k.grid(inner, [[at(TAU * i / 72, R, y) for i in range(72)] for y in (7.3, 11, 15.6)], True, 30)
    k.poly(floor, *[at(TAU * i / 48, R + 0.3, 0.05) for i in range(48)])
    k.grid(speck, [[at(TAU * i / 48, r, 0.09) for i in range(48)] for r in (5.4, 4.2)], True)
    for i in range(6):
        a = TAU * (i + 0.5) / 6
        F = facing(0, 0, math.cos(a), math.sin(a))
        k.poly(speck, F(-0.6, 0.09, 5.2), F(0.6, 0.09, 5.2), F(0.6, 0.09, 14.4), F(-0.6, 0.09, 14.4))
    edge = math.asin(2.35 / C)
    cols = [edge + (TAU - 2 * edge) * i / 31 for i in range(32)]
    for a in cols:
        F = facing(math.cos(a) * C, math.sin(a) * C, math.cos(a), math.sin(a))
        k.column(speck, F, 0, 0, 0.05, 6.1, 0.4, 10)
        k.column(speck, F, 0, 0, 8.6, 13.2, 0.27, 8)
        k.box(marble, (0.7, 1.15, 0.6), (0, 7.4, 0), F)
    ring = lambda prof, m, n=64: k.grid(m, [[at(TAU * i / n, r, y) for i in range(n)] for r, y in prof], True, 25)  # noqa: E731
    ring([(C + 0.45, 6.1), (C - 0.42, 6.1), (C - 0.42, 6.9), (C - 0.75, 7.1), (C - 0.8, 7.4), (C - 0.3, 7.45)], speck)
    ring([(C + 0.5, 6.12), (R, 6.3)], inner)
    ring([(C - 0.3, 7.45), (R, 7.45)], floor)
    ring([(C - 0.24, 7.45), (C - 0.24, 8.5), (C + 0.24, 8.5), (C + 0.24, 7.45)], speck)
    ring([(C + 0.4, 13.2), (C - 0.38, 13.2), (C - 0.38, 14.0), (C - 0.9, 14.4), (C - 1.0, 14.75)], speck)
    ring([(C + 0.4, 13.25), (R, 13.6)], mat("cv_wood", 0x5E3B2A, 0.85))
    for i in range(24):
        a = gate + (TAU - 2 * gate) * (i + 0.5) / 24
        F = facing(math.cos(a) * R, math.sin(a) * R, -math.cos(a), -math.sin(a))
        if i % 3 == 1:
            k.poly(door, F(-0.7, 0.05, 0.12), F(0.7, 0.05, 0.12), F(0.7, 3.0, 0.12), F(-0.7, 3.0, 0.12))
            k.box(trim, (1.9, 0.25, 0.25), (0, 3.1, 0.05), F)
        else:
            arched(k, deep if i % 3 == 0 else trim, F, 0, 0.05, 4.4, 1.15, 0.16)
            hoop(k, trim, F, 0, 3.25, 1.17, 0.24, 0.05, 0.24)
        if i % 2:
            arched(k, deep, F, 0, 7.5, 11.4, 0.95, 0.16)
            hoop(k, trim, F, 0, 10.45, 0.97, 0.22, 0.05, 0.24)
    # ---- the tiles: up from the four eaves, down again to the round one.
    n = 64

    def square(a, hx, hz):
        c, s = math.cos(a), math.sin(a)
        q = min(hx / max(1e-6, abs(c)), hz / max(1e-6, abs(s)))
        return c * q, s * q
    angles = sorted({TAU * i / n for i in range(n)} | {math.atan2(b * HZ, a * HX) % TAU for a in (-1, 1) for b in (-1, 1)})
    rows = []
    for hx, hz, y in ((HX + 1.05, HZ + 1.05, H + 0.02), (HX + 1.05, HZ + 1.05, H + 0.16), (25.6, 25.3, 19.6)):
        rows.append([(square(a, hx, hz)[0], y, square(a, hx, hz)[1]) for a in angles])
    rows.append([at(a, C - 1.05, 15.0) for a in angles])
    rows.append([at(a, C - 1.05, 14.72) for a in angles])
    k.grid(tile, rows, True, 20)
    # The chapel's eight sides at the north-east corner, its roof over the rest.
    cx, cz, r = -20.6, 22.0, 9.6
    oct_ = lambda q, y: [(cx + math.cos(TAU * (i + 0.5) / 8) * q, y, cz + math.sin(TAU * (i + 0.5) / 8) * q) for i in range(8)]  # noqa: E731
    k.grid(stone, [oct_(r, y) for y in (15.5, 18.5, 21.2)], True, 20)
    k.grid(trim, [oct_(q, y) for q, y in ((r, 20.7), (r + 0.5, 21.0), (r + 0.55, 21.3), (r, 21.3))], True, 20)
    k.grid(tile, [oct_(r + 0.6, 21.3), oct_(0.05, 25.4)], True, 20)
    # Stairs and terrace where the hill has been cut away along the north wall.
    cube(k, rough, -31.0, 2.0, 30.6, 37.0, -9, 4.4, 5)
    # ---- Santa María de la Alhambra: a plain church in pale plaster and brick up its steps, a tower with a slate cap.
    pl, br, slate = mat("sm_plaster", 0xD3BC9C, 0.93), mat("sm_brick", 0xB98E6A, 0.94), mat("sm_slate", 0x55606A, 0.7, 0.1)
    y = 7.5
    pq = {**p, "clay": pl}
    house(k, pq, -63.4, -49.7, -33.0, -20.0, y - 9, y + 11.4, y + 14.6, rnd, "clay", 0, 0.7, tile="tile2")
    house(k, pq, -80.6, -63.4, -39.0, -14.2, y - 9, y + 12.6, y + 16.4, rnd, "clay", 0, 0.7, tile="tile2")
    house(k, pq, -86.0, -80.6, -33.6, -22.3, y - 9, y + 9.0, y + 11.0, rnd, "clay", 0, 0.6, tile="tile2")
    F = facing(-49.7, -26.5, 1, 0)
    k.box(br, (3.0, 4.4, 0.24), (0, y, 0.1), F)
    k.poly(door, F(-0.95, y, 0.26), F(0.95, y, 0.26), F(0.95, y + 3.3, 0.26), F(-0.95, y + 3.3, 0.26))
    hoop(k, br, F, 0, y + 4.6, 4.0, 0.35, 0.02, 0.16, 16)
    arched(k, glass, F, 0, y + 8.2, y + 10.2, 0.75, 0.12)
    for s in (-2.3, 2.3):
        k.box(br, (1.5, 2.0, 0.1), (s, y + 8.1, 0.05), F)
        k.poly(deep, F(s - 0.45, y + 8.3, 0.14), F(s + 0.45, y + 8.3, 0.14), F(s + 0.45, y + 9.8, 0.14), F(s - 0.45, y + 9.8, 0.14))
    for x0, x1, z0, z1 in ((-63.4, -49.7, -33.0, -20.0), (-80.6, -63.4, -39.0, -14.2)):
        for name, F, half in onto(x0, x1, z0, z1):
            for s in (-half, half):
                for i in range(12):
                    w = 0.9 if i % 2 else 0.5
                    a, b = sorted((s, s - math.copysign(w, s)))
                    k.poly(br, F(a, y + i * 0.95, 0.09), F(b, y + i * 0.95, 0.09), F(b, y + i * 0.95 + 0.9, 0.09), F(a, y + i * 0.95 + 0.9, 0.09))
            if name in "SN":
                lights(k, {**p, "dark": deep}, F, (-half * 0.5, half * 0.5), y + 7.2, 1.3, 2.4, 0.1)
    for i in range(13):
        k.box(floor, (1.0, 0.7, 9 + 0.4 * (12 - i)), (-48.8 + 0.72 * i, y - 0.7 - 0.5 * i, -26.5))
    k.box(rough, (11, 9, 26), (-54.5, y - 9.1, -26.5))
    cx, cz = -73.2, -17.6
    for name, F, half in onto(cx - 3.5, cx + 3.5, cz - 3.5, cz + 3.5):
        wall(k, pl, F, -half, half, y - 6, y + 21.5)
        for s in (-half + 0.35, half - 0.35):
            upright(k, br, F, s, y, y + 21.5, 0.7, 0, 0.16)
        for q in (9.2, 13.4, 16.0, 21.2):
            k.box(br, (2 * half + 0.6, 0.35, 0.5), (0, y + q, 0.05), F)
        lights(k, {**p, "dark": deep}, F, (-1.0, 1.0), y + 14.0, 0.75, 1.3, 0.1, False)
        for s in (-1.3, 1.3):
            arched(k, deep, F, s, y + 17.0, y + 20.4, 0.75, 0.1)
            hoop(k, br, F, s, y + 19.65, 0.77, 0.2, 0.02, 0.16)
    for a in (-1, 1):
        for b in (-1, 1):
            k.box(br, (0.6, 1.0, 0.6), (cx + a * 3.4, y + 21.5, cz + b * 3.4))
            k.turned(br, [(0.3, y + 22.5), (0.34, y + 22.8), (0.05, y + 23.9), (0, y + 23.9)], 6, (cx + a * 3.4, 0, cz + b * 3.4))
    eight = lambda q, h: [(cx + math.cos(TAU * (i + 0.5) / 8) * q, h, cz + math.sin(TAU * (i + 0.5) / 8) * q) for i in range(8)]  # noqa: E731
    k.poly(br, (cx - 3.7, y + 21.55, cz - 3.7), (cx + 3.7, y + 21.55, cz - 3.7), (cx + 3.7, y + 21.55, cz + 3.7), (cx - 3.7, y + 21.55, cz + 3.7))
    k.grid(pl, [eight(2.7, y + 21.5), eight(2.7, y + 24.2)], True, 20)
    for i in range(8):
        a = TAU * i / 8
        arched(k, deep, facing(cx + math.cos(a) * 2.5, cz + math.sin(a) * 2.5, math.cos(a), math.sin(a)), 0, y + 22.2, y + 23.8, 0.45, 0.06, 6)
    k.grid(slate, [eight(3.1, y + 24.2), eight(2.5, y + 25.2), eight(0.06, y + 31.0)], True, 20)
    k.pipe(mat("cv_iron", 0x2D2D2D, 0.6), [(cx, y + 31, cz), (cx, y + 33.2, cz)], 0.06, 4)
    return k.node("carlos-v", 6.0, 0.45, 14)


BUILD = {"alhambra": alhambra, "alcazaba": alcazaba, "carlos-v": carlos_v}

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:]
    for each in names or BUILD:
        reset()
        import lib
        lib._mats.clear()
        node = BUILD[each]()
        export(os.path.join(out, f"{each}.glb"), [node])
