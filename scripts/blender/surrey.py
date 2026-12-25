"""Surrey City Centre for City Drive: the library with its leaning concrete walls, City Hall under its broad timber-lined
roof, and Central City's curved glass tower. Outlines are the city's and the open map's own.
  python surrey.py OUT id...    ( one id a run; x east, z south, metres; icon-places.js, heading 90 )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

# [ east, north ] m from each one's middle
LIBRARY = [(16.3, 17.2), (-27.4, 41.5), (-21.7, 26.6), (-15.6, 0.4), (-13.7, -12.5), (-13.1, -29.8), (-14.2, -41.0), (27.4, -41.4)]
HALL = [(-58.5, 27.2), (58.5, 27.0), (58.3, -17.3), (13.6, -13.5), (4.2, -29.2), (-42.3, -3.0)]
TOWER = [(22.0, 22.1), (21.8, 37.5), (6.2, 30.4), (-7.2, 15.7), (-19.6, -7.1), (-22.0, -26.5), (-15.3, -37.3), (-3.7, -34.4), (8.5, -23.2), (16.3, -11.3)]


def paints():
    return {"concrete": mat("sc_concrete", 0xA7A198, 0.95), "stone": mat("sc_stone", 0xB8B7B2, 0.9), "white": mat("sc_white", 0xE7E7E2, 0.8), "roof": mat("sc_roof", 0x8B8E90, 0.95),
            "wood": mat("sc_wood", 0xB4703A, 0.75), "glass": mat("sc_glass", 0x9FC9C6, 0.2, 0.4), "lit": mat("sc_lit", 0xD9DFA6, 0.25, 0.2), "teal": mat("sc_teal", 0x4F8F8C, 0.18, 0.5), "dark": mat("sc_dark", 0x23343C, 0.25, 0.5)}


def ring(poly, grow=0.0):
    """The outline in the model's frame ( x, z ), spread outward from its middle by `grow` m."""
    cx, cz = sum(p[0] for p in poly) / len(poly), -sum(p[1] for p in poly) / len(poly)
    out = []
    for e, n in poly:
        x, z = e, -n
        d = math.hypot(x - cx, z - cz) or 1
        out.append((x + (x - cx) / d * grow, z + (z - cz) / d * grow))
    return out


def band(k, m, a, b, y0, y1, out=0.0):
    """A strip of wall between two rings at two heights: a and b are the rings at y0 and y1."""
    for i in range(len(a)):
        j = (i + 1) % len(a)
        k.poly(m, (a[i][0], y0, a[i][1]), (a[j][0], y0, a[j][1]), (b[j][0], y1, b[j][1]), (b[i][0], y1, b[i][1]))


def slab(k, m, r, y):
    k.poly(m, *[(x, y, z) for x, z in r])


def library():
    k, p = Kit(), paints()
    base, top = ring(LIBRARY, -1.5), ring(LIBRARY, 3.5)
    heights = [15.0, 21.0, 22.5, 20.0, 17.0, 16.0, 17.5, 16.0]                                  # the roofline rises to the north point
    band(k, p["concrete"], base, ring(LIBRARY, 1.0), -0.8, 8.0)
    a = ring(LIBRARY, 1.0)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        k.poly(p["concrete"], (a[i][0], 8.0, a[i][1]), (a[j][0], 8.0, a[j][1]), (top[j][0], heights[j], top[j][1]), (top[i][0], heights[i], top[i][1]))
        # its windows: long curved slots, proud of the leaning wall
        nx, nz = a[j][1] - a[i][1], a[i][0] - a[j][0]
        L = math.hypot(nx, nz)
        nx, nz = nx / L, nz / L
        if nx * (a[i][0] + a[j][0]) + nz * (a[i][1] + a[j][1]) < 0:
            nx, nz = -nx, -nz

        def at(s, y, d=0.0):
            low = (a[i][0] + (a[j][0] - a[i][0]) * s, a[i][1] + (a[j][1] - a[i][1]) * s)
            high = (top[i][0] + (top[j][0] - top[i][0]) * s, top[i][1] + (top[j][1] - top[i][1]) * s)
            h = heights[i] + (heights[j] - heights[i]) * s
            if y <= 8.0:
                was = (base[i][0] + (base[j][0] - base[i][0]) * s, base[i][1] + (base[j][1] - base[i][1]) * s)
                t = (y + 0.8) / 8.8
                return (was[0] + (low[0] - was[0]) * t + nx * (0.25 + d), y, was[1] + (low[1] - was[1]) * t + nz * (0.25 + d))
            t = (y - 8.0) / (h - 8.0)
            return (low[0] + (high[0] - low[0]) * t + nx * (0.25 + d), y, low[1] + (high[1] - low[1]) * t + nz * (0.25 + d))

        if L < 8:
            continue
        for y, tall, s0, s1, wave in ((1.0, 4.6, 0.08, 0.62, 0.7), (9.6, 3.6, 0.3, 0.93, 1.1)):
            n = 14
            lo = [at(s0 + (s1 - s0) * q / n, y + wave * math.sin(math.pi * q / n * 1.6)) for q in range(n + 1)]
            hi = [at(s0 + (s1 - s0) * q / n, y + tall * (0.55 + 0.45 * math.sin(math.pi * q / n)) + wave * math.sin(math.pi * q / n * 1.6)) for q in range(n + 1)]
            for q in range(n):
                k.poly(p["lit"], lo[q], lo[q + 1], hi[q + 1], hi[q])
            k.pipe(p["white"], lo + hi[::-1] + lo[:1], 0.16, 4)
            for q in range(2, n, 2):
                k.pipe(p["white"], [lo[q], hi[q]], 0.07, 4)
        k.pipe(p["teal"], [(top[i][0], heights[i] + 0.1, top[i][1]), (top[j][0], heights[j] + 0.1, top[j][1])], 0.3, 4)
    k.poly(p["roof"], *[(x, heights[i] - 0.05, z) for i, (x, z) in enumerate(top)])
    return k.node("surrey-library", 5.0)


def hall():
    k, p = Kit(), paints()
    r = ring(HALL)
    band(k, p["glass"], r, r, -0.8, 27.0)
    for y in (0.0, 5.0, 9.4, 13.8, 18.2, 22.6, 26.6):                                          # the floors
        o = ring(HALL, 0.35)
        band(k, p["white"], o, o, y, y + 0.45)
    for i in range(len(r)):                                                                    # mullions
        j = (i + 1) % len(r)
        n = max(1, int(math.dist(r[i], r[j]) / 3.2))
        for q in range(n + 1):
            x, z = r[i][0] + (r[j][0] - r[i][0]) * q / n, r[i][1] + (r[j][1] - r[i][1]) * q / n
            k.pipe(p["dark"], [(x, 0, z), (x, 27.0, z)], 0.09, 4)
    end = ring([(-58.8, 27.6), (-38.0, 27.6), (-38.0, -6.5), (-42.6, -3.4)])                   # the stone end, with its odd windows
    band(k, p["stone"], end, end, -0.8, 30.0)
    slab(k, p["stone"], end, 30.0)
    for x, y, w, h in ((-54, 6, 3, 6), (-47, 14, 5, 2.4), (-52, 20, 2.4, 4), (-44, 4, 2, 9), (-50, 25, 6, 1.6), (-42, 22, 2, 3)):
        for z in (-27.75,):
            k.poly(p["dark"], (x, y, z), (x + w, y, z), (x + w, y + h, z), (x, y + h, z))
    lid = ring([(-40.0, 31.0), (66.0, 31.0), (66.0, -26.0), (10.0, -24.0), (-2.0, -38.0), (-40.0, -12.0)])   # the roof, far out over the walls
    slab(k, p["wood"], lid, 29.2)
    band(k, p["white"], lid, lid, 29.2, 31.0)
    slab(k, p["roof"], lid, 31.0)
    band(k, p["glass"], r, r, 27.0, 29.2)
    return k.node("surrey-hall", 5.0)


def tower():
    k, p = Kit(), paints()
    r = ring(TOWER)
    band(k, p["teal"], r, r, -0.8, 100.0)
    y = 4.0
    while y < 100.0:
        o = ring(TOWER, 0.18)
        band(k, p["white"], o, o, y, y + 0.28)
        y += 3.85
    for i in range(len(r)):
        j = (i + 1) % len(r)
        n = max(1, int(math.dist(r[i], r[j]) / 3.0))
        for q in range(n):
            x, z = r[i][0] + (r[j][0] - r[i][0]) * q / n, r[i][1] + (r[j][1] - r[i][1]) * q / n
            k.pipe(p["dark"], [(x, 0, z), (x, 100.0, z)], 0.07, 4)
    crown, lip = ring(TOWER, -2.0), ring(TOWER, 3.0)
    band(k, p["dark"], crown, crown, 100.0, 106.0)
    heights = [106.0 + 6.0 * max(0.0, 1 - i / 6) for i in range(len(TOWER))]                    # the roof sweeps up to one end
    under = [(x, heights[i], z) for i, (x, z) in enumerate(lip)]
    for i in range(len(lip)):
        j = (i + 1) % len(lip)
        a, b = under[i], under[j]
        k.poly(p["white"], a, b, (b[0], b[1] + 1.2, b[2]), (a[0], a[1] + 1.2, a[2]))
    k.poly(p["white"], *under)
    k.poly(p["roof"], *[(x, y + 1.2, z) for x, y, z in under])
    return k.node("surrey-tower", 6.0)


BUILD = {"surrey-library": library, "surrey-hall": hall, "surrey-tower": tower}


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
