"""The Kinsol Trestle ( Vancouver Island ) for City Drive: the curved timber railway trestle over the Koksilah River.
  python kinsol.py OUT id    ( x east, z south, metres from 48.66872, -123.69404; heading 90 in icon-places.js ) Line
from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402

LAT, LON = 48.66872, -123.69404
LINE = [(48.66951, -123.6942249), (48.6693172, -123.6940887), (48.6691026, -123.6940211), (48.6688498, -123.6939554), (48.6687092, -123.6939351),
        (48.6685679, -123.6939273), (48.6683849, -123.6939502), (48.668091, -123.6940303), (48.6678956, -123.6940976)]
DECK = 38.0


def build(name):
    k = Kit()
    timber = mat("kt_timber", 0x8a5a38, 0.9)
    dark = mat("kt_dark", 0x5e3d28, 0.95)
    plank = mat("kt_plank", 0xb08a62, 0.9)
    pts = [((lon - LON) * 111320 * math.cos(math.radians(LAT)), -(lat - LAT) * 110540) for lat, lon in LINE]
    lengths = [0.0]
    for a, b in zip(pts, pts[1:]):
        lengths.append(lengths[-1] + math.dist(a, b))
    total = lengths[-1]

    def at(s):
        """A point on the line and the unit vector across it."""
        s = max(0.0, min(total, s))
        i = next(i for i in range(len(pts) - 1) if lengths[i + 1] >= s)
        (x0, z0), (x1, z1) = pts[i], pts[i + 1]
        t = (s - lengths[i]) / (lengths[i + 1] - lengths[i])
        d = math.dist(pts[i], pts[i + 1])
        return (x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), ((z1 - z0) / d, -(x1 - x0) / d)

    def p(s, o, y):
        (x, z), (nx, nz) = at(s)
        return (x + nx * o, y, z + nz * o)

    n = int(total / 3)
    stations = [total * i / n for i in range(n + 1)]
    for a, b in zip(stations, stations[1:]):
        k.poly(plank, p(a, -2.4, DECK), p(a, 2.4, DECK), p(b, 2.4, DECK), p(b, -2.4, DECK))
        for o in (-2.4, 2.4):
            k.poly(dark, p(a, o, DECK), p(b, o, DECK), p(b, o, DECK - 0.8), p(a, o, DECK - 0.8))
            for h in (0.55, 1.15):
                k.pipe(timber, [p(a, o, DECK + h), p(b, o, DECK + h)], 0.09, 4, caps=False)
            k.pipe(timber, [p(a, o, DECK), p(a, o, DECK + 1.2)], 0.12, 4)

    # the middle span over the river: a timber truss between two towers
    gap0, gap1 = total * 0.46, total * 0.46 + 34
    bents = [s for s in (i * 5.6 for i in range(int(total / 5.6) + 1)) if not gap0 + 1 < s < gap1 - 1] + [gap0, gap1]
    levels = [0, 9.5, 19, 28.5, DECK - 0.8]
    wide = lambda y: 2.2 + (DECK - y) * 0.17
    for s in bents:
        for f in (-1, -0.34, 0.34, 1):
            k.pipe(timber, [p(s, f * wide(0), -2), p(s, f * 2.2, DECK - 0.8)], 0.32, 4)
        k.pipe(dark, [p(s, -2.8, DECK - 0.95), p(s, 2.8, DECK - 0.95)], 0.3, 4)
        for y0, y1 in zip(levels, levels[1:]):
            k.pipe(dark, [p(s, -wide(y1) - 0.3, y1), p(s, wide(y1) + 0.3, y1)], 0.2, 4)
            k.pipe(dark, [p(s, -wide(y0), y0), p(s, wide(y1), y1)], 0.14, 4, caps=False)
            k.pipe(dark, [p(s, wide(y0), y0), p(s, -wide(y1), y1)], 0.14, 4, caps=False)
    bents.sort()
    for a, b in zip(bents, bents[1:]):
        if b - a > 9:
            continue
        for y in levels[1:-1]:
            for o in (-wide(y), wide(y)):
                k.pipe(timber, [p(a, o, y), p(b, o, y)], 0.14, 4, caps=False)

    top, low = DECK - 1.0, DECK - 11.0
    for o in (-2.4, 2.4):
        k.pipe(timber, [p(gap0, o, low), p(gap1, o, low)], 0.42, 4)
        k.pipe(timber, [p(gap0, o, top), p(gap1, o, top)], 0.35, 4)
        for i in range(8):
            a, b = gap0 + (gap1 - gap0) * i / 8, gap0 + (gap1 - gap0) * (i + 1) / 8
            k.pipe(dark, [p(a, o, low), p(a, o, top)], 0.16, 4, caps=False)
            u, v = (a, b) if i < 4 else (b, a)
            k.pipe(timber, [p(u, o, low), p(v, o, top)], 0.25, 4, caps=False)
    return k.node(name, 6, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [build(name)])
