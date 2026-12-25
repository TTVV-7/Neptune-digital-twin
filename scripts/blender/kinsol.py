"""The Kinsol Trestle ( Vancouver Island ) for City Drive: the curved timber railway trestle over the Koksilah River.
  python kinsol.py OUT id [preview]    ( x east, z south, metres from 48.66872, -123.69404; heading 90 in icon-places.js ) Line
from OpenStreetMap; photos looked at only, the old and new timbers are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

LAT, LON = 48.66872, -123.69404
LINE = [(48.66951, -123.6942249), (48.6693172, -123.6940887), (48.6691026, -123.6940211), (48.6688498, -123.6939554), (48.6687092, -123.6939351),
        (48.6685679, -123.6939273), (48.6683849, -123.6939502), (48.668091, -123.6940303), (48.6678956, -123.6940976)]
DECK = 38.0
GROUND = [(-110, 40), (-80, 36), (-60, 32), (-40, 27), (-20, 21), (0, 15), (20, 8), (32, 0), (62, 0), (80, 13), (100, 30)]       # by z


def wood(name, colour, dark, seed):
    """A sawn beam, its grain along the picture's height."""
    H, W = 512, 256
    rnd = np.random.default_rng(seed)
    grain = 0.6 * noise((H, W), 160, 5, rnd) + 0.4 * noise((H, W), 60, 2, rnd)
    c = np.ones((H, W, 3)) * rgb(colour)
    c *= (1 + 0.16 * grain + 0.10 * noise((H, W), 120, 60, rnd))[..., None]
    c += (rgb(dark) - c) * (0.55 * np.clip(noise((H, W), 140, 30, rnd) + 0.8 * (grain < -0.75), 0, 1))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.95)


def ground_at(z):
    for (a, h), (b, i) in zip(GROUND, GROUND[1:]):
        if z <= b:
            return h + (i - h) * max(0, (z - a) / (b - a))
    return GROUND[-1][1]


def build(name):
    k = Kit()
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

    rnd = np.random.default_rng(1920)
    fresh, old, grey = Skin(wood("kt_fresh_fir", 0xb98550, 0x8a5c36, 1), 3.0), Skin(wood("kt_old_fir", 0x5a4638, 0x2e2520, 2), 3.0), Skin(wood("kt_weathered", 0x9a8672, 0x5d5046, 3), 3.0)
    steel = mat("kt_weathering", 0x5a3426, 0.8)

    def beam(m, a, b, w=0.32, h=0.32, up=(0, 1, 0), ends=False):
        """A sawn timber from a to b."""
        a, b = np.array(a, float), np.array(b, float)
        t = b - a
        long = np.linalg.norm(t)
        t /= long
        u = np.cross(t, up)
        u /= np.linalg.norm(u)
        v = np.cross(u, t)
        ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        low, high = [[e + u * (x * w / 2) + v * (y * h / 2) for x, y in ring] for e in (a, b)]
        for i in range(4):
            j = (i + 1) % 4
            q = (low[j], low[i], high[i], high[j])
            if isinstance(m, Skin):
                o, off = len(m.pts), (rnd.uniform(0, 1), rnd.uniform(0, 1))
                m.pts += [tuple(x) for x in q]
                m.at += [(off[0] + x, off[1] + y) for x, y in ((0.12, 0), (0, 0), (0, long / m.size), (0.12, long / m.size))]
                m.faces.append((o, o + 1, o + 2, o + 3))
            else:
                k.poly(m, *q)
        if ends:
            for q in (low, high[::-1]):
                m.poly(*q) if isinstance(m, Skin) else k.poly(m, *q)

    def any_wood(new=0.45):
        x = rnd.uniform()
        return fresh if x < new else grey if x < new + 0.22 else old

    # the walkway: planks, a leaning rail with cables
    n = int(total / 3)
    stations = [total * i / n for i in range(n + 1)]
    for a, b in zip(stations, stations[1:]):
        grey.poly(p(a, -2.2, DECK), p(a, 2.2, DECK), p(b, 2.2, DECK), p(b, -2.2, DECK))
        old.poly(p(b, -2.2, DECK - 0.15), p(b, 2.2, DECK - 0.15), p(a, 2.2, DECK - 0.15), p(a, -2.2, DECK - 0.15))
        for o in (-1, 1):
            beam(old, p(a, o * 2.2, DECK - 0.2), p(b, o * 2.2, DECK - 0.2), 0.3, 0.5)
            beam(old, p(a, o * 2.05, DECK - 0.5), p(a, o * 2.75, DECK + 1.35), 0.12, 0.2, up=(0.3, 0.2, 1))
            beam(grey, p(a, o * 2.75, DECK + 1.4), p(b, o * 2.75, DECK + 1.4), 0.2, 0.14)
            beam(fresh, p(a, o * 2.35, DECK + 0.45), p(b, o * 2.35, DECK + 0.45), 0.08, 0.26)
            for h in (0.75, 1.0, 1.2):
                k.pipe(steel, [p(a, o * (2.2 + h * 0.38), DECK + h), p(b, o * (2.2 + h * 0.38), DECK + h)], 0.02, 3, caps=False)

    # bents: leaning posts in tiers, a cap across each, braces crossed on both faces
    gap0, gap1 = total * 0.62, total * 0.62 + 27.5
    count = round(total / 4.9)
    bents = sorted([s for s in (total * i / count for i in range(count + 1)) if not gap0 - 2 < s < gap1 + 2] + [gap0, gap1])
    top = DECK - 3.0
    levels = [-2.0, 5.6, 13.0, 20.4, 27.8, top]
    wide = lambda y: 2.3 + (DECK - y) * 0.2
    posts = (-1, -0.6, -0.2, 0.2, 0.6, 1)
    for s in bents:
        floor = ground_at(p(s, 0, 0)[2])
        for y0, y1 in zip(levels, levels[1:]):
            if y1 < floor - 3:
                continue
            w0, w1 = wide(y0), wide(y1)
            new = rnd.uniform(0.2, 0.75)
            for f in posts:
                beam(any_wood(new), p(s, f * w0, y0), p(s, f * w1, y1), 0.34, 0.34, up=(0.2, 0, 1))
            for e in (-0.24, 0.24):
                beam(any_wood(0.3), p(s + e, -w1 - rnd.uniform(0.4, 1.0), y1), p(s + e, w1 + rnd.uniform(0.4, 1.0), y1), 0.2, 0.42, ends=True)
            beam(any_wood(new), p(s + 0.26, -w0, y0 + 0.4), p(s + 0.26, w1 * 0.55, y1 - 0.3), 0.12, 0.3, up=(0.2, 0, 1))
            beam(any_wood(new), p(s - 0.26, w0, y0 + 0.4), p(s - 0.26, -w1 * 0.55, y1 - 0.3), 0.12, 0.3, up=(0.2, 0, 1))
    for a, b in zip(bents, bents[1:]):
        if b - a > 9:
            continue
        floor = max(ground_at(p(a, 0, 0)[2]), ground_at(p(b, 0, 0)[2]))
        for i, y in enumerate(levels[1:-1]):
            if y < floor:
                continue
            for f in (-1, -0.2, 0.6, 1):
                beam(any_wood(), p(a, f * wide(y) * 1.03, y + 0.35), p(b, f * wide(y) * 1.03, y + 0.35), 0.24, 0.3)
            if rnd.uniform() < 0.45:
                o = rnd.choice([-1, 1])
                beam(any_wood(0.7), p(a, o * wide(y) * 1.04, y), p(b, o * wide(levels[i + 2]) * 1.04, levels[i + 2]), 0.12, 0.28)

    # steel trusses under the walk from bent to bent; one long timber span over the river
    def truss(a, b, high, m, parts, thick):
        lo, hi = DECK - 0.6 - high, DECK - 0.6
        for o in (-1.7, 1.7):
            for y in (lo, hi):
                beam(m, p(a, o, y), p(b, o, y), thick, thick)
            for i in range(parts):
                u, v = a + (b - a) * i / parts, a + (b - a) * (i + 1) / parts
                beam(m, p(u, o, lo), p(u, o, hi), thick * 0.7, thick * 0.7, up=(0.2, 0, 1))
                beam(m, p(u, o, lo if i % 2 else hi), p(v, o, hi if i % 2 else lo), thick * 0.7, thick * 0.7)

    for a, b in zip(bents, bents[1:]):
        if b - a < 9:
            truss(a, b, 2.2, steel, 2, 0.2)
    truss(gap0, gap1, 7.6, fresh, 7, 0.42)
    for i in range(8):
        s = gap0 + (gap1 - gap0) * i / 7
        beam(old, p(s, -2.6, DECK - 8.4), p(s, 2.6, DECK - 8.4), 0.35, 0.35, ends=True)
    return together(name, [fresh.solid("fresh"), old.solid("old"), grey.solid("grey"), k.node("steel", ground=False)], 5.0, 0.5, 14)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/kt", (0, 14, 10), 90, [(290, 12), (235, 6)], 1100)
    export(os.path.join(out, name + ".glb"), [node])
