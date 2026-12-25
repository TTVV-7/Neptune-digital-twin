"""Borobudur for City Drive: the stepped square terraces, the three round ones with their bell stupas, the great stupa.
  python borobudur.py OUT id    ( x east, z south, metres from -7.607977, 110.20385; heading 90 in icon-places.js )
Shapes from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def build(name):
    k = Kit()
    stone = mat("bb_stone", 0x6f6a62, 0.95)
    dark = mat("bb_dark", 0x45413c, 0.95)
    top = mat("bb_top", 0x8b857a, 0.92)

    def box(m, x0, x1, y0, y1, z0, z1):
        k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))

    def redented(m, h, y0, y1):
        for a, b in ((h, h * 0.62), (h * 0.62, h), (h * 0.9, h * 0.82), (h * 0.82, h * 0.9)):
            box(m, -a, a, y0, y1, -b, b)

    def edge(h):
        """Points and outward faces round a terrace of half width h."""
        for i in range(4):
            def turn(u, v, i=i):
                for _ in range(i):
                    u, v = -v, u
                return u, v
            n = int(h * 1.6 / 4.2)
            for j in range(n + 1):
                u = -h * 0.8 + h * 1.6 * j / n
                v = h if abs(u) < h * 0.62 else h * 0.9 if abs(u) < h * 0.82 else h * 0.82
                yield turn(u, v - 0.6), turn(u, v + 0.03), turn(1, 0)

    def spire(x, y, z, r, tall):
        k.turned(stone, [(r, 0), (r * 0.7, tall * 0.4), (r * 0.25, tall * 0.5), (0.03, tall)], 6, at=(x, y, z), angle=25)

    redented(stone, 59, -1, 2.2)
    redented(top, 60, 2.2, 2.7)
    y = 2.7
    for h in (52, 46.5, 41, 36, 31.5):
        redented(stone, h, y, y + 2.9)
        redented(top, h + 0.5, y + 2.9, y + 3.4)
        for (x, z), (fx, fz), (ax, az) in edge(h):
            box(stone, x - 0.7, x + 0.7, y + 3.4, y + 4.9, z - 0.7, z + 0.7)
            spire(x, y + 4.9, z, 0.75, 2.0)
            out = math.hypot(fx - x, fz - z)
            ox, oz = (fx - x) / out, (fz - z) / out
            px, pz = fx + ox * 0.5, fz + oz * 0.5
            k.poly(dark, (px - oz * 0.6, y + 0.8, pz + ox * 0.6), (px + oz * 0.6, y + 0.8, pz - ox * 0.6), (px + oz * 0.6, y + 2.3, pz - ox * 0.6), (px - oz * 0.6, y + 2.3, pz + ox * 0.6))
        y += 3.4

    for r, ring, count in ((26.5, 22.0, 32), (20.0, 16.5, 24), (14.5, 11.2, 16)):
        k.turned(stone, [(r, 0), (r, 1.5)], 48, at=(0, y, 0), angle=20)
        k.turned(top, [(r + 0.3, 1.5), (r + 0.3, 1.9), (0.1, 1.9)], 48, at=(0, y, 0), angle=20)
        y += 1.9
        for i in range(count):
            a = TAU * i / count
            x, z = math.cos(a) * ring, math.sin(a) * ring
            k.turned(top, [(1.7, 0), (1.75, 0.35), (1.45, 0.5), (1.4, 1.4), (1.1, 2.2), (0.55, 2.55), (0.4, 2.55), (0.4, 2.95), (0.22, 2.95), (0.05, 4.2)], 10, at=(x, y, z), angle=40)
            for j in range(5):
                b = TAU * j / 5 + a
                cx, cz, ux, uz = x + math.cos(b) * 1.47, z + math.sin(b) * 1.47, -math.sin(b) * 0.28, math.cos(b) * 0.28
                k.poly(dark, (cx - ux, y + 1.0, cz - uz), (cx, y + 0.65, cz), (cx + ux, y + 1.0, cz + uz), (cx, y + 1.35, cz))
    k.turned(top, [(7.6, 0), (7.8, 1.0), (6.6, 1.4), (6.4, 3.4), (5.0, 5.4), (2.6, 6.6), (2.0, 6.6), (2.0, 8.0), (1.0, 8.0), (0.75, 10), (0.1, 13)], 24, at=(0, y, 0), angle=40)

    # the four stairways, each up through a carved gate on every terrace
    for i in range(4):
        def p(u, yy, v, i=i):
            for _ in range(i):
                u, v = -v, u
            return (u, yy, v)
        steps = [(60, 0.0, 2.7)] + [(h + 0.5, 2.7 + 3.4 * j, 6.1 + 3.4 * j) for j, h in enumerate((52, 46.5, 41, 36, 31.5))] + [(26.8, 19.7, 21.6)]
        for v, y0, y1 in steps:
            for s in range(5):
                a, b = y0 + (y1 - y0) * s / 5, y0 + (y1 - y0) * (s + 1) / 5
                v0, v1 = v + 3.2 - s * 0.62, v + 3.2 - (s + 1) * 0.62
                k.poly(dark, p(-2.2, a, v0), p(2.2, a, v0), p(2.2, b, v0), p(-2.2, b, v0))
                k.poly(top, p(-2.2, b, v0), p(2.2, b, v0), p(2.2, b, v1), p(-2.2, b, v1))
            for u in (-2.6, 2.6):
                k.pipe(stone, [p(u, y0, v + 3.4), p(u, y1 + 0.3, v - 0.2)], 0.45, 4)
        for j, h in enumerate((52, 46.5, 41, 36, 31.5)):
            yy = 6.1 + 3.4 * j
            for u in (-2.6, 2.6):
                k.pipe(stone, [p(u, yy, h - 0.3), p(u, yy + 3.2, h - 0.3)], 0.55, 4)
            k.pipe(top, [p(-3.3, yy + 3.3, h - 0.3), p(3.3, yy + 3.3, h - 0.3)], 0.55, 4)
            x, _, z = p(0, 0, h - 0.3)
            spire(x, yy + 3.6, z, 1.3, 2.2)
    return k.node(name, 6, ground=False)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
