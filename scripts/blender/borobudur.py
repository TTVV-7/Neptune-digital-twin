"""Borobudur for City Drive: the stepped square terraces, the three round ones with their bell stupas, the great stupa.
  python borobudur.py OUT id [preview]    ( x east, z south, metres from -7.607977, 110.20385; heading 90 in icon-places.js )
Shapes from OpenStreetMap; photos looked at only, the dark lava stone is painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from chichen import blocks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402


def reliefs():
    """The carved panels: a crowd of small figures between a moulded foot and a moulded top. 5 m by 2.9 m."""
    W, H = 768, 448
    rnd = np.random.default_rng(825)
    x, y = np.meshgrid((np.arange(W) + 0.5) / W * 5.0, (H - np.arange(H) - 0.5) / H * 2.9)
    lift = np.zeros((H, W))
    for i in range(30):                                                                         # people: a head, shoulders, a body
        cx, foot, tall = (i + rnd.uniform(0.2, 0.8)) / 30 * 5.0, 0.72 + rnd.uniform(0, 0.25), rnd.uniform(0.7, 1.15)
        for px, py, rx, ry, up in ((0, 0.90, 0.065, 0.085, 1.0), (0, 0.62, 0.10, 0.20, 0.8), (rnd.uniform(-0.05, 0.05), 0.25, 0.09, 0.28, 0.65), (rnd.choice([-1, 1]) * 0.13, 0.6, 0.09, 0.05, 0.6)):
            dx = np.abs(x - cx - px)
            dx = np.minimum(dx, 5.0 - dx)
            lift = np.maximum(lift, up * np.sqrt(np.clip(1 - (dx / rx) ** 2 - ((y - foot - py * tall) / (ry * max(1, tall))) ** 2, 0, 1)))
    lift *= (y > 0.62) & (y < 2.2)
    bands = 0.5 * ((y < 0.2) | (y > 2.62)) + 0.35 * ((y > 0.34) & (y < 0.52)) + 0.4 * ((y > 2.3) & (y < 2.48))
    h = lift + bands + 0.10 * noise((H, W), 2, 2, rnd)
    light = np.roll(h, 2, 0) - h + 0.5 * (np.roll(h, 2, 1) - h)
    c = rgb(0x7d766c) * (0.72 + 0.36 * h - 0.55 * np.clip(light, -0.8, 0.8))[..., None]
    c *= (1 + 0.10 * noise((H, W), 20, 20, rnd) - 0.35 * ((x % 1.0) < 0.016))[..., None]
    c += (rgb(0x46443f) - c) * (0.6 * np.clip(noise((H, W), 60, 30, rnd), 0, 1))[..., None]
    return picture("bb_reliefs", np.clip(c, 0, 1), 0.95)


def build(name):
    k = Painted()
    stone, top = Skin(blocks("bb_andesite", 0x716b62, 12, 1.0, 41, 0.35), 4.5), Skin(blocks("bb_edging", 0x89837a, 10, 0.8, 42, 0.3, 512), 4.0)
    carved = Skin(reliefs(), 5.0)
    dark = mat("bb_shade", 0x2c2a27, 0.98)
    bell = mat("bb_bell", 0x777167, 0.95)

    def box(m, x0, x1, y0, y1, z0, z1):
        k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))

    def outline(h):
        """A terrace seen from above: its corners stepped in twice."""
        steps = [(h, h * 0.62), (h * 0.9, h * 0.62), (h * 0.9, h * 0.82), (h * 0.82, h * 0.82), (h * 0.82, h * 0.9), (h * 0.62, h * 0.9), (h * 0.62, h)]
        return [(a * c - b * d, a * d + b * c) for c, d in ((1, 0), (0, 1), (-1, 0), (0, -1)) for a, b in steps]

    def redented(m, h, y0, y1):
        ring = outline(h)
        for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
            m.poly((c, y0, d), (a, y0, b), (a, y1, b), (c, y1, d))
        e = h * 0.62
        for q in (((-h, -e), (-h, e), (h, e), (h, -e)), ((-e, e), (-e, h), (e, h), (e, e)), ((-e, -h), (-e, -e), (e, -e), (e, -h))):
            m.poly(*[(x, y1, z) for x, z in q])
        for a in (-1, 1):
            for b in (-1, 1):
                for u0, u1, v0, v1 in ((0.62, 0.82, 0.62, 0.9), (0.82, 0.9, 0.62, 0.82)):
                    xs, zs = sorted((a * h * u0, a * h * u1)), sorted((b * h * v0, b * h * v1))
                    m.poly((xs[0], y1, zs[0]), (xs[0], y1, zs[1]), (xs[1], y1, zs[1]), (xs[1], y1, zs[0]))

    def panels(h, y, high):
        """The carved band round a terrace, following its stepped corners."""
        steps = [(h * 0.62, h), (h * 0.62, h * 0.9), (h * 0.82, h * 0.9), (h * 0.82, h * 0.82), (h * 0.9, h * 0.82), (h * 0.9, h * 0.62), (h, h * 0.62)]
        path = [(a * c - b * d, a * d + b * c) for c, d in ((1, 0), (0, 1), (-1, 0), (0, -1)) for a, b in reversed(steps)]
        run = 0.0
        for i, (a, b) in enumerate(path):
            c, d = path[(i + 1) % len(path)]
            long = math.dist((a, b), (c, d))
            ox, oz = (d - b) / long * 0.06, -(c - a) / long * 0.06
            j = len(carved.pts)
            carved.pts += [(c + ox, y, d + oz), (a + ox, y, b + oz), (a + ox, y + high, b + oz), (c + ox, y + high, d + oz)]
            carved.at += [(-(run + long) / 5, 0), (-run / 5, 0), (-run / 5, 1), (-(run + long) / 5, 1)]
            carved.faces.append((j, j + 1, j + 2, j + 3))
            run += long

    def edge(h):
        """Points and outward faces round a terrace of half width h."""
        for i in range(4):
            def turn(u, v, i=i):
                for _ in range(i):
                    u, v = -v, u
                return u, v
            n = int(h * 1.6 / 3.0)
            for j in range(n + 1):
                u = -h * 0.8 + h * 1.6 * j / n
                v = h if abs(u) < h * 0.62 else h * 0.9 if abs(u) < h * 0.82 else h * 0.82
                yield turn(u, v - 0.6), turn(u, v + 0.03), turn(1, 0)

    def spire(x, y, z, r, tall):
        k.turned(bell, [(r, 0), (r * 0.7, tall * 0.4), (r * 0.25, tall * 0.5), (0.03, tall)], 6, at=(x, y, z), angle=25)

    redented(stone, 59, -1, 2.2)
    redented(top, 60, 2.2, 2.7)
    y = 2.7
    for h in (52, 46.5, 41, 36, 31.5):
        redented(stone, h, y, y + 2.9)
        panels(h, y + 0.02, 2.86)
        redented(top, h + 0.5, y + 2.9, y + 3.4)
        for (x, z), (fx, fz), (ax, az) in edge(h):
            box(stone, x - 0.7, x + 0.7, y + 3.4, y + 4.9, z - 0.7, z + 0.7)
            spire(x, y + 4.9, z, 0.75, 2.0)
            out = math.hypot(fx - x, fz - z)                                                    # a niche for the Buddha that sits in it
            ox, oz = (fx - x) / out, (fz - z) / out
            px, pz = x + ox * 0.73, z + oz * 0.73
            k.poly(dark, *[(px + oz * u, y + 3.5 + v, pz - ox * u) for u, v in ((-0.36, 0), (0.36, 0), (0.36, 0.75), (0, 1.12), (-0.36, 0.75))])
        y += 3.4

    for r, ring, count in ((26.5, 22.0, 32), (20.0, 16.5, 24), (14.5, 11.2, 16)):
        k.turned(stone, [(r, 0), (r, 1.5)], 48, at=(0, y, 0), angle=20)
        k.turned(top, [(r + 0.3, 1.5), (r + 0.3, 1.9), (0.1, 1.9)], 48, at=(0, y, 0), angle=20)
        y += 1.9
        for i in range(count):
            a = TAU * i / count
            x, z = math.cos(a) * ring, math.sin(a) * ring
            k.turned(bell, [(1.7, 0), (1.75, 0.35), (1.45, 0.5), (1.4, 1.4), (1.1, 2.2), (0.55, 2.55), (0.4, 2.55), (0.4, 2.95), (0.22, 2.95), (0.05, 4.2)], 10, at=(x, y, z), angle=40)
            for j in range(6):
                b = TAU * j / 6 + a
                cx, cz, ux, uz = x + math.cos(b) * 1.47, z + math.sin(b) * 1.47, -math.sin(b) * 0.28, math.cos(b) * 0.28
                k.poly(dark, (cx - ux, y + 1.0, cz - uz), (cx, y + 0.65, cz), (cx + ux, y + 1.0, cz + uz), (cx, y + 1.35, cz))
    k.turned(top, [(7.8, 0), (7.8, 0.8), (7.2, 0.8), (7.2, 1.5), (6.5, 1.7), (6.6, 3.2), (6.2, 4.4), (5.2, 5.5), (3.6, 6.2), (2.5, 6.4), (2.5, 7.4), (2.1, 7.4), (1.45, 10.4), (1.2, 11.2), (0.1, 11.3)], 24, at=(0, y, 0), angle=40)

    # the four stairways, each up through a carved gate on every terrace
    for i in range(4):
        def p(u, yy, v, i=i):
            for _ in range(i):
                u, v = -v, u
            return (u, yy, v)
        steps = [(60, 0.0, 2.7)] + [(h + 0.5, 2.7 + 3.4 * j, 6.1 + 3.4 * j) for j, h in enumerate((52, 46.5, 41, 36, 31.5))] + [(26.8, 19.7, 21.6)]
        for v, y0, y1 in steps:
            for s in range(9):
                a, b = y0 + (y1 - y0) * s / 9, y0 + (y1 - y0) * (s + 1) / 9
                v0, v1 = v + 3.2 - s * 0.35, v + 3.2 - (s + 1) * 0.35
                k.poly(stone, p(-2.2, a, v0), p(2.2, a, v0), p(2.2, b, v0), p(-2.2, b, v0))
                k.poly(top, p(-2.2, b, v0), p(2.2, b, v0), p(2.2, b, v1), p(-2.2, b, v1))
            for u in (-2.6, 2.6):
                k.pipe(bell, [p(u, y0, v + 3.4), p(u, y1 + 0.3, v - 0.2)], 0.45, 4)
        for j, h in enumerate((52, 46.5, 41, 36, 31.5)):
            yy = 6.1 + 3.4 * j
            for u in (-2.6, 2.6):
                k.pipe(bell, [p(u, yy, h - 0.3), p(u, yy + 3.2, h - 0.3)], 0.55, 4)
            k.pipe(bell, [p(-3.3, yy + 3.3, h - 0.3), p(3.3, yy + 3.3, h - 0.3)], 0.55, 4)
            x, _, z = p(0, 0, h - 0.3)
            spire(x, yy + 3.6, z, 1.3, 2.2)
    return together(name, [stone.solid("stone"), top.solid("top"), carved.solid("carved"), k.node("solid", ground=False)], 4.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/bb", (0, 10, 0), 58, [(330, 5), (315, 24)], 1000)
    export(os.path.join(out, name + ".glb"), [node])
