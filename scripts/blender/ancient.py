"""Teotihuacan, Tikal, Amritsar's Golden Temple and Easter Island's Ahu Tongariki for City Drive.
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


def golden(k):
    """(Built, then lifted half a metre clear of the ground.)"""
    water = mat("an_water", 0x2f6b73, 0.12, 0.3)
    marble = mat("an_marble", 0xf0ede6, 0.6)
    white = mat("an_white", 0xf5f3ee, 0.85)
    gold = mat("an_gold", 0xe0ab33, 0.28, 0.85)
    dark = mat("an_arch", 0x4a4440, 0.8)
    f = Block(k, 3, 0, 32)
    half = 76

    def dome(x, y, z, r, m=gold):
        k.turned(m, [(r * 0.75, 0), (r * 1.05, r * 0.45), (r * 0.9, r * 0.95), (r * 0.45, r * 1.25), (r * 0.12, r * 1.4), (r * 0.18, r * 1.55), (0.04, r * 2.0)], 12, at=(x, y, z), angle=45)

    def arches(u0, u1, v, y, step, w, h):
        n = int((u1 - u0) / step)
        for i in range(n):
            u = u0 + (u1 - u0) * (i + 0.5) / n
            f.quad(dark, (u - w, y, v), (u + w, y, v), (u + w, y + h * 0.7, v), (u, y + h, v), (u - w, y + h * 0.7, v))

    f.quad(water, (-half, 0.25, -half), (half, 0.25, -half), (half, 0.25, half), (-half, 0.25, half))
    # the marble walk round the water, and the white galleries round that
    for u0, u1, v0, v1 in ((-half - 13, half + 13, -half - 13, -half), (-half - 13, half + 13, half, half + 13), (-half - 13, -half, -half, half), (half, half + 13, -half, half)):
        f.walls(marble, u0, u1, v0, v1, -0.4, 0.55)
        f.quad(marble, (u0, 0.55, v0), (u1, 0.55, v0), (u1, 0.55, v1), (u0, 0.55, v1))
    outer, inner = half + 24, half + 13
    for side in range(4):
        def r(u, v, side=side):
            for _ in range(side):
                u, v = -v, u
            return u, v
        a, b = r(-outer, -outer), r(outer, -inner)
        u0, u1, v0, v1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])
        f.walls(white, u0, u1, v0, v1, -0.4, 8.5)
        f.quad(marble, (u0, 8.5, v0), (u1, 8.5, v0), (u1, 8.5, v1), (u0, 8.5, v1))
        for y in (1.0, 5.0):
            n = 34
            for i in range(n):
                t = -inner + 2 * inner * (i + 0.5) / n
                pts = [(t - 1.5, y), (t + 1.5, y), (t + 1.5, y + 1.8), (t, y + 2.8), (t - 1.5, y + 1.8)]
                f.quad(dark, *[(r(p, -inner + 0.08)[0], q, r(p, -inner + 0.08)[1]) for p, q in pts])
        for t in (-outer + 6, 0):
            p = f.at(*[r(t, -(outer + inner) / 2)[0], 0, r(t, -(outer + inner) / 2)[1]])
            k.turned(white, [(6, 8.5), (6, 13 if t == 0 else 11.5), (0.1, 13 if t == 0 else 11.5)], 8, at=(p[0], 0, p[2]), angle=20)
            dome(p[0], 13 if t == 0 else 11.5, p[2], 4.2 if t == 0 else 3.4, white if t else gold)
    # the causeway from the north-west, with its lamp posts, and the island
    g = Block(k, 3, 0, 32)
    g.walls(marble, -half, -12, -4, 4, 0.0, 0.75)
    g.quad(marble, (-half, 0.75, -4), (-12, 0.75, -4), (-12, 0.75, 4), (-half, 0.75, 4))
    for u in range(-half + 2, -12, 6):
        for v in (-3.7, 3.7):
            k.pipe(gold, [g.at(u, 0.7, v), g.at(u, 3.2, v)], 0.14, 5)
            k.ball(gold, 0.4, g.at(u, 3.4, v), segs=8, rings=5)
    g.walls(marble, -14, 14, -14, 14, 0.0, 0.9)
    g.quad(marble, (-14, 0.9, -14), (14, 0.9, -14), (14, 0.9, 14), (-14, 0.9, 14))
    # the temple: marble below, gold above, a ribbed golden dome
    g.walls(marble, -9, 9, -9, 9, 0.9, 6)
    g.walls(gold, -9.1, 9.1, -9.1, 9.1, 6, 11.5)
    g.walls(gold, -9.5, 9.5, -9.5, 9.5, 11.3, 11.9)
    g.quad(gold, (-9, 11.9, -9), (9, 11.9, -9), (9, 11.9, 9), (-9, 11.9, 9))
    for v in (-9.06, 9.06):
        arches(-8, 8, v, 1.4, 3.2, 0.9, 3.6)
    for u in (-9.06, 9.06):
        for i in range(5):
            c = -8 + 3.2 * i + 1.6
            g.quad(dark, (u, 1.4, c - 0.9), (u, 1.4, c + 0.9), (u, 3.9, c + 0.9), (u, 5, c), (u, 3.9, c - 0.9))
    for u in range(-8, 9, 2):
        for v in (-9, 9):
            p = g.at(u, 11.9, v)
            dome(p[0], p[1], p[2], 0.55)
            q = g.at(v, 11.9, u)
            dome(q[0], q[1], q[2], 0.55)
    for u in (-7.4, 7.4):
        for v in (-7.4, 7.4):
            p = g.at(u, 11.9, v)
            k.turned(gold, [(1.6, 0), (1.6, 2.6)], 8, at=p, angle=20)
            dome(p[0], 14.5, p[2], 1.8)
    g.walls(gold, -4.5, 4.5, -4.5, 4.5, 11.9, 15)
    g.quad(gold, (-4.5, 15, -4.5), (4.5, 15, -4.5), (4.5, 15, 4.5), (-4.5, 15, 4.5))
    p = g.at(0, 15, 0)
    dome(p[0], p[1], p[2], 4.6)
    # the Akal Takht across the way: five white storeys under a golden dome
    t = Block(k, -103, -86, 32)
    t.walls(white, -15, 15, -12, 12, -0.4, 17)
    t.quad(marble, (-15, 17, -12), (15, 17, -12), (15, 17, 12), (-15, 17, 12))
    for y in (1.0, 5.0, 9.0, 13.0):
        t.windows(dark, marble, -15, 15, -12, 12, (y,), 3.6, 1.6, 2.4)
        t.walls(marble, -15.3, 15.3, -12.3, 12.3, y + 3.2, y + 3.5)
    t.walls(gold, -7, 7, -6, 6, 17, 22)
    t.quad(gold, (-7, 22, -6), (7, 22, -6), (7, 22, 6), (-7, 22, 6))
    p = t.at(0, 22, 0)
    dome(p[0], p[1], p[2], 5.5)


def tongariki(k):
    tuff = mat("an_tuff", 0x7d7266, 0.97)
    shade = mat("an_socket", 0x453e36, 0.97)
    basalt = mat("an_basalt", 0x55504a, 0.97)
    red = mat("an_scoria", 0x8a4a34, 0.97)
    # u along the platform, v the way they face ( inland, west-south-west )
    ax, az = 0.516, -0.857
    turn = math.degrees(math.atan2(az, ax))
    f = Block(k, 0, 0, turn)
    front = 1 if (-az) * -0.857 + ax * -0.516 > 0 else -1  # ( +v of the frame is ( -az, ax ) )
    frustum(f, basalt, -50, 50, -4.5, 4.5, -0.5, 3.0, 0.5)
    frustum(f, basalt, -52, 52, -6, 6, -0.5, 1.4, 1.2)
    f.quad(basalt, (-50, 0.05, front * 6), (50, 0.05, front * 6), (50, 1.1, front * 4), (-50, 1.1, front * 4))
    talls = [6.2, 7.0, 6.6, 8.0, 7.2, 8.6, 6.8, 7.8, 9.0, 7.4, 6.4, 8.2, 6.9, 7.6, 5.8]
    for i, tall in enumerate(talls):
        u = -44 + i * 6.3
        w = tall * 0.2

        def box(m, a, b, y0, y1, v0, v1, taper=0.0, u=u):
            lo, hi = sorted((front * v0, front * v1))
            frustum(f, m, u + a, u + b, lo, hi, 3.0 + y0, 3.0 + y1, taper)

        box(tuff, -w, w, 0, tall * 0.16, -w * 0.62, w * 0.62)
        box(tuff, -w * 0.9, w * 0.9, tall * 0.16, tall * 0.55, -w * 0.55, w * 0.55, -w * 0.12)
        for side in (-1, 1):  # arms down the sides
            box(tuff, side * w * 1.12 - w * 0.14, side * w * 1.12 + w * 0.14, tall * 0.14, tall * 0.5, -w * 0.3, w * 0.4)
        box(tuff, -w * 0.62, w * 0.62, tall * 0.55, tall * 0.6, -w * 0.42, w * 0.42)
        box(tuff, -w * 0.78, w * 0.78, tall * 0.6, tall, -w * 0.55, w * 0.55, w * 0.06)
        box(tuff, -w * 0.84, w * 0.84, tall * 0.85, tall * 0.9, -w * 0.45, w * 0.74)  # brow
        box(shade, -w * 0.66, -w * 0.18, tall * 0.81, tall * 0.85, w * 0.45, w * 0.58)
        box(shade, w * 0.18, w * 0.66, tall * 0.81, tall * 0.85, w * 0.45, w * 0.58)
        box(tuff, -w * 0.16, w * 0.16, tall * 0.68, tall * 0.87, w * 0.45, w * 0.92, w * 0.05)  # nose
        box(shade, -w * 0.4, w * 0.4, tall * 0.65, tall * 0.665, w * 0.5, w * 0.6)  # lips
        box(tuff, -w * 0.45, w * 0.45, tall * 0.6, tall * 0.645, w * 0.45, w * 0.68)  # chin
        for side in (-1, 1):
            box(tuff, side * w * 0.84 - w * 0.08, side * w * 0.84 + w * 0.08, tall * 0.66, tall * 0.86, -w * 0.15, w * 0.15)
        if i == 9:
            p = f.at(u, 3.0 + tall, 0)
            k.turned(red, [(w * 0.95, 0), (w * 1.0, tall * 0.16), (w * 0.55, tall * 0.17), (w * 0.5, tall * 0.23), (0.05, tall * 0.23)], 12, at=p, angle=25)


PLACES = {"teo-sun": (teo_sun, 20), "teo-moon": (teo_moon, 16), "teo-platform": (teo_platform, 4), "tikal-temples": (tikal, 14), "golden-temple": (golden, 8), "ahu-tongariki": (tongariki, 5)}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    k = Kit()
    build, reach = PLACES[name]
    build(k)
    if name == "golden-temple":
        for _, verts, _ in k.parts.values():
            verts[:] = [(x, y + 0.6, z) for x, y, z in verts]
    export(os.path.join(out, name + ".glb"), [k.node(name, reach, ground=False)])
