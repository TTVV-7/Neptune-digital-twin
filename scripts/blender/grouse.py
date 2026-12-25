"""The wind turbine with a glass room under its blades, on top of Grouse Mountain, for City Drive.
  python grouse.py OUT id    ( x east, z south, metres; heading 90 in icon-places.js ) Looked up in OpenStreetMap
(65 m tower, 77 m rotor); photos looked at only. No lettering."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def turbine():
    k = Kit()
    white, glass, steel, red = mat("eye_white", 0xEDEFF0, 0.5, 0.2), mat("eye_glass", 0x35505F, 0.2, 0.5), mat("eye_steel", 0x6E767D, 0.5, 0.6), mat("eye_red", 0xB23A30, 0.6)
    k.turned(white, [(3.4, -3.0), (3.4, 0.6), (2.7, 0.7), (1.7, 63.0)], 16)
    # the room you look out from: a deck, a ring of glass and its roof
    k.turned(steel, [(1.9, 48.6), (5.0, 50.2), (5.3, 50.8)], 20)
    k.turned(glass, [(5.3, 50.8), (5.9, 54.2)], 20)
    k.turned(white, [(6.1, 54.2), (5.0, 55.4), (1.8, 56.4)], 20)
    for i in range(20):
        a = TAU * i / 20
        k.pipe(steel, [(5.36 * math.cos(a), 50.8, 5.36 * math.sin(a)), (5.96 * math.cos(a), 54.2, 5.96 * math.sin(a))], 0.09, 4)
    # it faces south-east
    ax = (math.sqrt(0.5), math.sqrt(0.5))
    across = (ax[1], -ax[0])
    at = lambda f, s, y: (ax[0] * f + across[0] * s, y, ax[1] * f + across[1] * s)
    k.pipe(white, [at(-4.6, 0, 65.0), at(-3.0, 0, 65.0), at(3.2, 0, 65.0)], [1.2, 2.1, 1.8], 10)
    k.pipe(white, [at(3.2, 0, 65.0), at(4.6, 0, 65.0), at(5.8, 0, 65.0)], [1.5, 1.2, 0.2], 10)
    for i in range(3):
        a = TAU * i / 3 + 0.35
        up, side = math.cos(a), math.sin(a)

        def p(r, w, f):
            return at(f, side * r + up * w, 65.0 + up * r - side * w)

        for f, order in ((4.75, 1), (4.45, -1)):
            for m, part in ((white, ((1.5, -0.6, 0.6), (9.0, -0.9, 2.4), (34.0, -0.3, 0.8))), (red, ((34.0, -0.3, 0.8), (38.5, 0.0, 0.3)))):
                for (r0, a0, b0), (r1, a1, b1) in zip(part, part[1:]):
                    quad = [p(r0, a0, f), p(r0, b0, f), p(r1, b1, f), p(r1, a1, f)]
                    k.poly(m, *quad[::order])
    return k.node("eye-of-the-wind", 3.0, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [turbine()])
