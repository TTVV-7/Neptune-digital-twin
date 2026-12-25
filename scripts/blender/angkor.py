"""Angkor Wat for City Drive: the three galleried terraces, the five lotus towers, causeway, gates and outer wall.
  python angkor.py OUT id [preview]    ( x east, z south, metres from 13.412452, 103.866940; heading 90 in icon-places.js ) Shapes
from OpenStreetMap; photos looked at only, the weathered sandstone is painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from chichen import blocks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

ROOF = []


class Painted(Kit):
    """A kit whose flat faces and boxes can wear a painted picture."""

    def poly(self, m, *pts):
        m.poly(*pts) if isinstance(m, Skin) else super().poly(m, *pts)

    def box(self, m, size, at, F=None, taper=1.0):
        if not isinstance(m, Skin):
            return super().box(m, size, at, F, taper)
        (w, h, d), (x, y, z) = size, at
        low, top = [[(x + a * w / 2 * t, q, z + b * d / 2 * t) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for q, t in ((y, 1), (y + h, taper))]
        for i in range(4):
            j = (i + 1) % 4
            m.poly(low[i], low[j], top[j], top[i])
        m.poly(*top)

    def turned(self, m, profile, n=24, at=(0, 0, 0), **more):
        if not isinstance(m, Skin):
            return super().turned(m, profile, n, at, **more)
        x, y, z = at
        spot = lambda i, r, h: (x + r * math.cos(i * math.tau / n), y + h, z - r * math.sin(i * math.tau / n))
        for (r0, h0), (r1, h1) in zip(profile, profile[1:]):
            for i in range(n):
                q = [spot(i, r0, h0), spot(i + 1, r0, h0), spot(i + 1, r1, h1), spot(i, r1, h1)]
                m.poly(*(q[:3] if r1 < 0.12 else q))


def vault():
    """Stone roofs carved like rows of round tiles, black with age."""
    N = 512
    rnd = np.random.default_rng(1150)
    x, y = np.meshgrid((np.arange(N) + 0.5) / N, (np.arange(N) + 0.5) / N)
    rib = np.abs(np.sin(x * 12 * np.pi))
    c = np.ones((N, N, 3)) * rgb(0x7d7567) * (0.62 + 0.5 * rib ** 0.7)[..., None]
    c *= (1 - 0.3 * (((y * 5) % 1) < 0.07) + 0.13 * noise((N, N), 40, 40, rnd) + 0.08 * noise((N, N), 5, 5, rnd))[..., None]
    c += (rgb(0x4d4a44) - c) * (0.7 * np.clip(noise((N, N), 70, 30, rnd), 0, 1))[..., None]
    return picture("aw_vaults", np.clip(c, 0, 1), 0.95)


def slab(k, m, x0, x1, y0, y1, z0, z1):
    k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))


def terrace(k, mats, x0, x1, z0, z1, y0, y1, steps=2):
    """A stepped stone platform: each course drawn in a little, with a moulding along its top."""
    stone, dark, trim = mats
    each = (y1 - y0) / steps
    for i in range(steps):
        d = (steps - 1 - i) * 1.4
        a, b = y0 + i * each, y0 + (i + 1) * each
        slab(k, stone, x0 - d, x1 + d, a, b - 0.5, z0 - d, z1 + d)
        slab(k, trim, x0 - d - 0.4, x1 + d + 0.4, b - 0.5, b, z0 - d - 0.4, z1 + d + 0.4)


def ridge(k, mats, axis, a0, a1, c, width, y, rise):
    """A vaulted stone roof along x (axis 0) or z (axis 1): a bulging pitch with a crest."""
    stone, dark, trim = mats
    p = (lambda a, h, o: (a, h, c + o)) if axis == 0 else (lambda a, h, o: (c + o, h, a))
    h = width / 2
    profile = [(-h - 0.5, y), (-h * 0.72, y + rise * 0.55), (-h * 0.3, y + rise * 0.92), (0, y + rise), (h * 0.3, y + rise * 0.92), (h * 0.72, y + rise * 0.55), (h + 0.5, y)]
    for (o0, h0), (o1, h1) in zip(profile, profile[1:]):
        q = [p(a0, h0, o0), p(a1, h0, o0), p(a1, h1, o1), p(a0, h1, o1)]
        k.poly(ROOF[0], *(q[::-1] if axis == 0 else q))
    for a in (a0, a1):
        k.poly(trim, *[p(a, hh, oo) for oo, hh in profile])
    k.pipe(ROOF[1], [p(a0, y + rise + 0.15, 0), p(a1, y + rise + 0.15, 0)], 0.25, 4)


def gallery(k, mats, axis, a0, a1, c, y, out, width=5.0, wall=3.6, bay=5.0, both=False):
    """A colonnaded gallery: a solid wall on the inner side, square pillars facing `out` (+1 or -1)."""
    stone, dark, trim = mats

    def put(m, b0, b1, y0, y1, o0, o1):
        o0, o1 = sorted((c + o0, c + o1))
        if axis == 0:
            slab(k, m, b0, b1, y0, y1, o0, o1)
        else:
            slab(k, m, o0, o1, y0, y1, b0, b1)

    h = width / 2
    if both:
        put(dark, a0, a1, y, y + wall, -0.5, 0.5)
    else:
        put(stone, a0, a1, y, y + wall, -out * h, -out * (h - 1.2))
        put(dark, a0, a1, y, y + wall - 0.3, -out * (h - 1.2), -out * (h - 1.35))
    n = max(1, int((a1 - a0) / bay))
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        for side in ((1, -1) if both else (out,)):
            put(trim, a - 0.35, a + 0.35, y, y + wall, side * (h - 0.7), side * h)
    put(trim, a0, a1, y + wall, y + wall + 0.6, -h - 0.2, h + 0.2)
    ridge(k, mats, axis, a0, a1, c, width, y + wall + 0.6, width * 0.42)


def lotus(k, mats, x, z, y, r, height, body):
    """A lotus-bud tower: a square-cornered body with doors, then diminishing crowns of antefixes."""
    stone, dark, trim = mats
    slab(k, stone, x - r, x + r, y, y + body, z - r, z + r)
    slab(k, stone, x - r * 1.18, x + r * 1.18, y, y + body * 0.8, z - r * 0.55, z + r * 0.55)
    slab(k, stone, x - r * 0.55, x + r * 0.55, y, y + body * 0.8, z - r * 1.18, z + r * 1.18)
    for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ux, uz = abs(dz), abs(dx)
        e = r * 1.18 + 0.03
        cx, cz = x + dx * e, z + dz * e
        w = r * 0.28
        k.poly(dark, (cx - ux * w, y + 0.2, cz - uz * w), (cx + ux * w, y + 0.2, cz + uz * w), (cx + ux * w, y + body * 0.55, cz + uz * w), (cx - ux * w, y + body * 0.55, cz - uz * w))
        w = r * 0.5
        k.poly(trim, (cx - ux * w, y + body * 0.8, cz - uz * w), (cx + ux * w, y + body * 0.8, cz + uz * w), (cx, y + body * 1.08, cz))
    slab(k, trim, x - r * 1.1, x + r * 1.1, y + body, y + body + 0.5, z - r * 1.1, z + r * 1.1)
    # its bud: storeys one inside the next, corners stepped in, a fringe of leaf-shaped stones standing round each
    crown = height - body - 0.5
    plan = [(1, 0.42), (0.86, 0.42), (0.86, 0.66), (0.66, 0.66), (0.66, 0.86), (0.42, 0.86), (0.42, 1)]
    plan = [(a * c - b * d, a * d + b * c) for c, d in ((1, 0), (0, 1), (-1, 0), (0, -1)) for a, b in plan]

    def tier(m, r0, y0, r1, y1):
        for i, (a, b) in enumerate(plan):
            c, d = plan[(i + 1) % len(plan)]
            k.poly(m, (x + c * r0, y0, z + d * r0), (x + a * r0, y0, z + b * r0), (x + a * r1, y1, z + b * r1), (x + c * r1, y1, z + d * r1))

    n = 9 if r > 6.5 else 7 if r > 4.8 else 5
    share = [0.86 ** i for i in range(n)]
    share = [a / sum(share) * 0.93 for a in share]
    wide = lambda t: r * 1.06 * (1 - 0.88 * max(0, t) ** 1.75)
    at, t = y + body + 0.5, 0.0
    for a in share:
        h, now, then = a * crown, wide(t), wide(t + a)
        tier(stone, now * 0.90, at, now * 0.86, at + h * 0.52)
        tier(ROOF[0], now * 0.86, at + h * 0.52, now * 1.02, at + h * 0.60)
        tier(trim, now * 1.02, at + h * 0.60, then * 0.88, at + h + 0.02)
        for i, (u, v) in enumerate(plan):
            if i % 7 in (0, 3) or (i % 7 in (1, 5) and r > 4.8):
                c, e = (u, v) if i % 7 else (1.0 * (u if abs(u) > abs(v) else 0), 1.0 * (v if abs(v) > abs(u) else 0))
                l = math.hypot(c, e)
                dx, dz, w = c / l, e / l, now * (0.13 if i % 7 else 0.24)
                q = now * l * 0.97
                px, pz, lift = x + dx * q, z + dz * q, h * (0.62 if i % 7 else 0.85)
                for f in (1, -1) if r > 4.8 else (1,):
                    trim.poly((px + dz * w * f, at + h * 0.78, pz - dx * w * f), (px - dz * w * f, at + h * 0.78, pz + dx * w * f), (px - dx * now * 0.06, at + h * 0.78 + lift, pz - dz * now * 0.06))
        at += h
        t += a
    k.turned(ROOF[1], [(r * 0.24, 0), (r * 0.30, crown * 0.02), (r * 0.12, crown * 0.045), (0.05, crown * 0.075)], 8, at=(x, at, z))


def pavilion(k, mats, x, z, y, w, d, wall, porch=True):
    """A gate or corner pavilion: a cross-shaped room under two crossing roofs."""
    stone, dark, trim = mats
    slab(k, stone, x - w / 2, x + w / 2, y, y + wall, z - d * 0.3, z + d * 0.3)
    slab(k, stone, x - w * 0.3, x + w * 0.3, y, y + wall, z - d / 2, z + d / 2)
    ridge(k, mats, 0, x - w / 2, x + w / 2, z, d * 0.6, y + wall, d * 0.25)
    ridge(k, mats, 1, z - d / 2, z + d / 2, x, w * 0.6, y + wall, w * 0.25)
    if porch:
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            e = (w / 2 if dx else d / 2) + 0.04
            cx, cz = x + dx * e, z + dz * e
            ux, uz = abs(dz), abs(dx)
            k.poly(dark, (cx - ux * 1.1, y + 0.1, cz - uz * 1.1), (cx + ux * 1.1, y + 0.1, cz + uz * 1.1), (cx + ux * 1.1, y + wall * 0.75, cz + uz * 1.1), (cx - ux * 1.1, y + wall * 0.75, cz - uz * 1.1))


def stair(k, mats, x, z, dx, dz, width, y0, y1, run):
    """Steps climbing toward ( -dx, -dz ) and arriving at ( x, z ) at height y1."""
    stone, dark, trim = mats
    n = max(3, int((y1 - y0) / 0.7))
    ux, uz = abs(dz), abs(dx)
    h = width / 2
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        o0, o1 = run * (n - i) / n, run * (n - i - 1) / n
        for m, q in ((stone, ((o0, a), (o0, b))), (trim, ((o0, b), (o1, b)))):
            (p, ya), (r, yb) = q
            k.poly(m, (x + dx * p - ux * h, ya, z + dz * p - uz * h), (x + dx * p + ux * h, ya, z + dz * p + uz * h), (x + dx * r + ux * h, yb, z + dz * r + uz * h), (x + dx * r - ux * h, yb, z + dz * r - uz * h))
    for s in (-1, 1):
        ex, ez = x + ux * s * (h + 0.5), z + uz * s * (h + 0.5)
        k.poly(stone, (ex + dx * run, y0, ez + dz * run), (ex, y1 + 0.5, ez), (ex, y0, ez))


def ring(k, mats, x0, x1, z0, z1, y, width, wall, gate=None):
    """A gallery all round a rectangle, broken for a gate pavilion in the middle of each side."""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    g = gate or width * 1.4
    for z, out in ((z0, -1), (z1, 1)):
        gallery(k, mats, 0, x0, cx - g, z, y, out, width, wall)
        gallery(k, mats, 0, cx + g, x1, z, y, out, width, wall)
        pavilion(k, mats, cx, z, y, g * 2.1, width * 2.3, wall + 1.2)
    for x, out in ((x0, -1), (x1, 1)):
        gallery(k, mats, 1, z0, cz - g, x, y, out, width, wall)
        gallery(k, mats, 1, cz + g, z1, x, y, out, width, wall)
        pavilion(k, mats, x, cz, y, width * 2.3, g * 2.1, wall + 1.2)


def build(name):
    k = Painted()
    mats = (Skin(blocks("aw_sandblocks", 0xa09480, 14, 0.95, 31, 0.3), 7.0), mat("aw_dark", 0x38332d, 0.98), Skin(blocks("aw_carved", 0xb3a78f, 9, 0.8, 32, 0.25, 512), 4.0))
    laterite = Skin(blocks("aw_laterite", 0x8f6a52, 12, 0.7, 33, 0.35, 256), 6.0)
    ROOF[:] = [Skin(vault(), 4.0), mat("aw_finial", 0x857b6b, 0.95)]
    stone, dark, trim = mats

    # the outer terrace and first gallery ( the long walls of carvings )
    terrace(k, mats, -122, 87, -87, 87, 0, 3.4, 2)
    ring(k, mats, -117, 82, -82, 82, 3.4, 6.0, 4.2, gate=9)
    for x in (-117, 82):
        for z in (-82, 82):
            pavilion(k, mats, x, z, 3.4, 13, 13, 5.6)
    for x, z in ((-90, -67), (-90, 66)):
        slab(k, stone, x - 16, x + 16, 3.4, 4.6, z - 8, z + 8)
        slab(k, stone, x - 12, x + 12, 4.6, 8.4, z - 4.5, z + 4.5)
        ridge(k, mats, 0, x - 13, x + 13, z, 10, 8.4, 3.0)
    # the cross-shaped cloister up from the west gate
    for z in (-21, 0, 21):
        gallery(k, mats, 0, -108, -70, z, 3.4, 1, 3.6, 3.4, both=True)
    for x in (-105, -90, -73):
        gallery(k, mats, 1, -21, 21, x, 3.4, 1, 3.6, 3.4, both=True)

    # the second terrace, its gallery and four corner towers
    terrace(k, mats, -68, 51, -52, 52, 3.4, 11.5, 3)
    ring(k, mats, -64, 47, -48, 48, 11.5, 5.0, 3.8, gate=7)
    for x in (-64, 47):
        for z in (-48, 48):
            lotus(k, mats, x, z, 11.5, 4.6, 19, 6.5)
    for x, z in ((-49, -15), (-49, 14)):
        slab(k, stone, x - 8, x + 8, 11.5, 15.2, z - 5, z + 5)
        ridge(k, mats, 0, x - 9, x + 9, z, 11, 15.2, 2.6)
    for z in (-24, 0, 24):
        stair(k, mats, -68, z, -1, 0, 7, 3.4, 11.5, 7)
    for x, z, dx, dz in ((51, 0, 1, 0), (-8, -52, 0, -1), (-8, 52, 0, 1)):
        stair(k, mats, x, z, dx, dz, 7, 3.4, 11.5, 7)

    # the top terrace: steep stairs on every side, a gallery, four towers and the great one
    terrace(k, mats, -27, 25, -26, 26, 11.5, 24, 4)
    ring(k, mats, -23.5, 21.5, -22.5, 22.5, 24, 4.0, 3.4, gate=3.5)
    for t in (-19, 0, 19):
        stair(k, mats, -27.3, t, -1, 0, 4.2, 11.5, 24, 8.5)
        stair(k, mats, 25.3, t, 1, 0, 4.2, 11.5, 24, 8.5)
        stair(k, mats, t - 1, -26.3, 0, -1, 4.2, 11.5, 24, 8.5)
        stair(k, mats, t - 1, 26.3, 0, 1, 4.2, 11.5, 24, 8.5)
    for x in (-23.5, 21.5):
        for z in (-22.5, 22.5):
            lotus(k, mats, x, z, 24, 5.0, 23, 8)
    gallery(k, mats, 0, -22, 20, 0, 24, 1, 4.0, 3.4, both=True)
    gallery(k, mats, 1, -21, 21, -1, 24, 1, 4.0, 3.4, both=True)
    slab(k, trim, -9, 7, 24, 28, -8, 8)
    lotus(k, mats, -1, 0, 28, 6.8, 37, 12)

    # the west causeway, with its serpent balustrades, out across the moat
    for x0, x1, w in ((-556, -122, 10), (-900, -566, 12)):
        slab(k, stone, x0, x1, -0.5, 1.3, -w / 2, w / 2)
        for z in (-w / 2 + 0.3, w / 2 - 0.3):
            k.pipe(ROOF[1], [(x0, 2.2, z), (x1, 2.2, z)], 0.4, 5)
            for i in range(int((x1 - x0) / 15) + 1):
                slab(k, trim, x0 + i * 15 - 0.3, x0 + i * 15 + 0.3, 1.3, 2.1, z - 0.3, z + 0.3)
    for x in (-270, -200):  # the two libraries beside it
        for z in (-48, 48):
            slab(k, stone, x - 15, x + 15, 0, 1.6, z - 9, z + 9)
            slab(k, stone, x - 11, x + 11, 1.6, 6, z - 5, z + 5)
            ridge(k, mats, 0, x - 12, x + 12, z, 11, 6, 3.0)

    # the west entrance: a long gallery with three towers
    gallery(k, mats, 1, -115, -28, -561, 0, -1, 7, 4.5)
    gallery(k, mats, 1, 28, 115, -561, 0, -1, 7, 4.5)
    for z, r, h in ((0, 6.0, 22), (-21, 4.6, 16), (21, 4.6, 16)):
        lotus(k, mats, -561, z, 1.3, r, h, 8)
    gallery(k, mats, 1, -15, 15, -561, 1.3, -1, 7, 4.5, both=True)
    for z in (-118, 118):
        pavilion(k, mats, -561, z, 0, 14, 14, 5)

    # the other three gates and the outer wall of red laterite
    for x, z in ((478, 8), (-1, 404), (1, -404)):
        pavilion(k, mats, x, z, 0, 24, 24, 5.5)
        lotus(k, mats, x, z, 6, 4.0, 11, 3)
    for z in (-404, 404):
        slab(k, laterite, -558, -12, 0, 3.6, z - 0.9, z + 0.9)
        slab(k, laterite, 12, 478, 0, 3.6, z - 0.9, z + 0.9)
    slab(k, laterite, -561.9, -560.1, 0, 3.6, -404, -125)
    slab(k, laterite, -561.9, -560.1, 0, 3.6, 125, 404)
    slab(k, laterite, 477.1, 478.9, 0, 3.6, -404, -5)
    slab(k, laterite, 477.1, 478.9, 0, 3.6, 21, 404)
    skins = [m.solid("s%d" % i) for i, m in enumerate((mats[0], mats[2], laterite, ROOF[0]))]
    return together(name, skins + [k.node("solid", ground=False)], 8.0, 0.5)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/aw", (-20, 24, 0), 90, [(285, 6), (300, 28)], 1000)
    export(os.path.join(out, name + ".glb"), [node])
