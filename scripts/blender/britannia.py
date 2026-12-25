"""Britannia Mine's Mill No. 3 for City Drive: the white concentrator that steps up the mountainside.
  python britannia.py OUT id    ( x east, z south, metres from 49.622669, -123.203746; heading 90 in icon-places.js )
Footprint from OpenStreetMap; photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


def build(name):
    k = Kit()
    wall = mat("bm_wall", 0xd9d6cc, 0.85)
    roof = mat("bm_roof", 0x8d3f32, 0.7)
    glass = mat("bm_glass", 0x2e3a40, 0.35)
    trim = mat("bm_trim", 0x7b746a, 0.9)

    def at(u, y, v):
        """u along the front, v up the hill ( north-east )."""
        return (0.864 * u + 0.504 * v, y, 0.504 * u - 0.864 * v)

    def quad(m, a, b, c, d):
        k.poly(m, at(*a), at(*b), at(*c), at(*d))

    def windows(u0, u1, v, y0, y1, side=None):
        """A sheet of small-paned windows on a face across the hill ( side None ) or up it ( side: its u )."""
        across = u1 - u0
        n, rows = int(across / 2.6), max(1, int((y1 - y0 - 0.6) / 2.6))
        for i in range(n):
            a = u0 + across * (i + 0.18) / n
            b = a + across / n * 0.64
            for j in range(rows):
                c = y0 + 0.7 + j * (y1 - y0 - 0.8) / rows
                d = c + 1.5
                if side is None:
                    quad(glass, (a, c, v), (b, c, v), (b, d, v), (a, d, v))
                else:
                    quad(glass, (side, c, a), (side, c, b), (side, d, b), (side, d, a))

    tiers = [(-34, -25, 41.5, 9), (-25, -16, 41.5, 15), (-16, -7, 38, 21.5), (-7, 3, 38, 28), (3, 13, 33, 35), (13, 23, 33, 42), (23, 33, 24, 49)]
    under = 0.0
    for v0, v1, half, high in tiers:
        eave = high - 1.6
        quad(wall, (-half, -3, v0), (half, -3, v0), (half, eave, v0), (-half, eave, v0))
        quad(wall, (-half, -3, v1), (half, -3, v1), (half, high, v1), (-half, high, v1))
        for u in (-half, half):
            quad(wall, (u, -3, v0), (u, -3, v1), (u, high, v1), (u, eave, v0))
            windows(v0 + 0.5, v1 - 0.5, None, 1.0, eave - 0.3, side=u + (0.06 if u > 0 else -0.06))
        quad(roof, (-half - 0.6, eave, v0 - 0.7), (half + 0.6, eave, v0 - 0.7), (half + 0.6, high + 0.15, v1), (-half - 0.6, high + 0.15, v1))
        windows(-half + 1, half - 1, v0 - 0.06, max(under - 0.4, 0.5), eave - 0.2)
        k.pipe(trim, [at(-half, eave - 0.2, v0 - 0.1), at(half, eave - 0.2, v0 - 0.1)], 0.22, 4)
        under = high
    # the head house at the top, where the ore came in, and its chutes' long shed down the side
    for v0, v1, half, high in ((33, 40, 9, 55),):
        for a, b in (((-half, v0), (half, v0)), ((half, v0), (half, v1)), ((half, v1), (-half, v1)), ((-half, v1), (-half, v0))):
            quad(wall, (a[0], -3, a[1]), (b[0], -3, b[1]), (b[0], high, b[1]), (a[0], high, a[1]))
        windows(-half + 1, half - 1, v0 - 0.06, 49.5, high - 0.5)
        quad(roof, (-half - 0.6, high, v0 - 0.6), (half + 0.6, high, v0 - 0.6), (half + 0.6, high + 2.4, (v0 + v1) / 2), (-half - 0.6, high + 2.4, (v0 + v1) / 2))
        quad(roof, (-half - 0.6, high + 2.4, (v0 + v1) / 2), (half + 0.6, high + 2.4, (v0 + v1) / 2), (half + 0.6, high, v1 + 0.6), (-half - 0.6, high, v1 + 0.6))
    for u in (-half, half):
        k.poly(wall, at(u, high, v0), at(u, high + 2.4, (v0 + v1) / 2), at(u, high, v1))
    return k.node(name, 8, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [build(name)])
