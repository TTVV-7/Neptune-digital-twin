"""Teotihuacan and Tikal for City Drive.
  python ancient.py OUT id    ( one a run; x east, z south, metres from each one's own middle; heading 90 in
icon-places.js ) Shapes from OpenStreetMap; photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from island import Block  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402


def frustum(f, m, u0, u1, v0, v1, y0, y1, inset):
    low = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    high = [(u0 + inset, v0 + inset), (u1 - inset, v0 + inset), (u1 - inset, v1 - inset), (u0 + inset, v1 - inset)]
    for i in range(4):
        j = (i + 1) % 4
        f.quad(m, (low[i][0], y0, low[i][1]), (low[j][0], y0, low[j][1]), (high[j][0], y1, high[j][1]), (high[i][0], y1, high[i][1]))
    f.quad(m, *[(u, y1, v) for u, v in high])


def steps(f, tread, riser, u0, u1, v0, v1, y0, y1, n=None):
    """A stair from ( v0, y0 ) up to ( v1, y1 )."""
    n = n or max(4, int((y1 - y0) / 1.2))
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        p, q = v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n
        f.quad(riser, (u0, a, p), (u1, a, p), (u1, b, p), (u0, b, p))
        f.quad(tread, (u0, b, p), (u1, b, p), (u1, b, q), (u0, b, q))
    for u in (u0, u1):
        f.quad(riser, (u, y0, v0), (u, y1, v1), (u, y0, v1), (u, y0, v1))


# Teotihuacan, one model a thing, each standing at its own ground's height with footings going down into the slope.
def teo(k):
    stone = mat("an_tezontle", 0x8e6f5c, 0.97)
    top = mat("an_earth", 0xa89074, 0.97)
    dark = mat("an_shadow", 0x5e4a3e, 0.97)

    def pyramid(turn, half_u, half_v, tiers):
        f = Block(k, 0, 0, turn)
        frustum(f, stone, -half_u, half_u, -half_v, half_v, -14, 0.4, 0)
        y, hu, hv = 0.4, half_u, half_v
        for rise, inset, ledge in tiers:
            frustum(f, stone, -hu, hu, -hv, hv, y, y + rise, inset)
            y += rise
            hu, hv = hu - inset, hv - inset
            f.quad(top, (-hu, y + 0.05, -hv), (hu, y + 0.05, -hv), (hu, y + 0.05, hv), (-hu, y + 0.05, hv))
            hu, hv = hu - ledge, hv - ledge
        return f

    return stone, top, dark, pyramid


def teo_sun(k):
    stone, top, dark, pyramid = teo(k)
    # five great slopes, its stair on the west face
    f = pyramid(15.5 - 90, 112, 112, ((17, 17, 6), (15, 16, 9), (11, 12, 5), (11, 13, 6), (10, 13, 0)))
    for y0, y1, v0, v1, w in ((0, 17, -126, -95, 16), (17, 32, -95, -73, 9), (32, 43, -73, -55, 9), (43, 54, -55, -36, 7), (54, 64, -36, -19, 7)):
        steps(f, top, dark, -w, w, v0, v1, y0, y1 + 0.7)


def teo_moon(k):
    stone, top, dark, pyramid = teo(k)
    pyramid(15.5, 74, 66, ((12, 10, 6), (11, 10, 7), (10, 10, 6), (10, 12, 0)))
    f = Block(k, 0, 0, 15.5)
    for i, (hu, hv, h) in enumerate(((27, 20, 7), (22, 15, 13), (17, 11, 19))):
        frustum(f, stone, -hu, hu, 62 - hv + i * 2, 62 + hv - i * 3, -10, h, 4)
    steps(f, top, dark, -7, 7, 92, 76, 0, 19)
    steps(f, top, dark, -8, 8, 52, 24, 19, 44)


def teo_platform(k):
    """One of the small stepped platforms of the avenue, its stair toward +x."""
    stone, top, dark, pyramid = teo(k)
    f = Block(k, 0, 0, 0)
    frustum(f, stone, -13, 13, -13, 13, -8, 3.6, 2.5)
    frustum(f, top, -9, 9, -9, 9, 3.6, 6.2, 1.5)
    for i in range(6):
        u = 13.2 - i * 0.55
        f.quad(dark, (u, i * 0.7 - 0.4, -3), (u, i * 0.7 - 0.4, 3), (u, i * 0.7 + 0.3, 3), (u, i * 0.7 + 0.3, -3))


def tikal(k):
    stone = mat("an_lime", 0xb4ab98, 0.95)
    weathered = mat("an_moss", 0x8b8672, 0.97)
    dark = mat("an_door", 0x2e2a24, 0.9)

    def temple(x, z, turn, half, high, tiers, comb):
        """front: toward -v of the frame."""
        f = Block(k, x, z, turn)
        body = high - 14 - comb * 0.4
        y, hu, hv = -0.5, half, half * 0.86
        each = (body + 0.5) / tiers
        inset = half * 0.6 / tiers
        for i in range(tiers):
            frustum(f, stone if i % 2 else weathered, -hu, hu, -hv + (half * 0.86 - hv) * 0.3, hv, y, y + each, inset * 0.45)
            y += each
            hu, hv = hu - inset, hv - inset * 0.8
        steps(f, stone, weathered, -half * 0.2, half * 0.2, -half * 1.12, -hv, 0, y, 24)
        frustum(f, stone, -hu * 0.92, hu * 0.92, -hv * 0.8, hv * 0.92, y, y + 2, 0.6)
        frustum(f, weathered, -hu * 0.75, hu * 0.75, -hv * 0.6, hv * 0.8, y + 2, y + 9, 0.5)
        f.quad(dark, (-1.3, y + 2, -hv * 0.6 - 0.05), (1.3, y + 2, -hv * 0.6 - 0.05), (1.2, y + 5.6, -hv * 0.6 + 0.2), (-1.2, y + 5.6, -hv * 0.6 + 0.2))
        frustum(f, stone, -hu * 0.8, hu * 0.8, -hv * 0.64, hv * 0.84, y + 9, y + 10.4, 0.2)
        frustum(f, weathered, -hu * 0.68, hu * 0.68, -hv * 0.2, hv * 0.72, y + 10.4, y + 14, 1.2)
        frustum(f, stone, -hu * 0.56, hu * 0.56, 0, hv * 0.62, y + 14, y + 14 + comb * 0.6, 1.4)
        frustum(f, weathered, -hu * 0.34, hu * 0.34, hv * 0.12, hv * 0.5, y + 14 + comb * 0.6, y + 14 + comb, 0.8)

    # ( Block: front -v; turn 90: front faces east; -90: west; 0: north; 180: south )
    temple(46, 27, -90, 22, 47, 9, 12)
    temple(-70, 10, 90, 23, 38, 3, 9)
    temple(-272, 34, 90, 21, 55, 9, 11)
    temple(-25, 286, 0, 27, 57, 7, 11)
    f = Block(k, 0, 0, 0)
    for u0, u1, v0, v1, high in ((-40, 46, -93, -40, 6), (-26, 30, -80, -52, 11), (-20, -2, -40, -12, 9), (4, 26, -36, -12, 13), (-48, 100, 62, 92, 5), (-40, 60, 68, 86, 10), (80, 150, 100, 150, 5), (-140, -100, 230, 290, 9)):
        frustum(f, stone, u0, u1, v0, v1, -0.5, high, 3)
        frustum(f, weathered, u0 + 5, u1 - 5, v0 + 5, v1 - 5, high, high + 2.5, 1)
        for u in range(int(u0) + 9, int(u1) - 6, 9):
            f.quad(dark, (u - 1, high, v0 + 4.9), (u + 1, high, v0 + 4.9), (u + 1, high + 1.8, v0 + 5.2), (u - 1, high + 1.8, v0 + 5.2))


PLACES = {"teo-sun": (teo_sun, 20), "teo-moon": (teo_moon, 16), "teo-platform": (teo_platform, 4), "tikal-temples": (tikal, 14)}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    build, reach = PLACES[name]
    build(k)
    export(os.path.join(out, name + ".glb"), [k.node(name, reach, ground=False)])
