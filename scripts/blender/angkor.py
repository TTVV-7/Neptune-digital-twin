"""Angkor Wat for City Drive: the three galleried terraces, the five lotus towers, causeway, gates and outer wall.
  python angkor.py OUT id    ( x east, z south, metres from 13.412452, 103.866940; heading 90 in icon-places.js ) Shapes
from OpenStreetMap; photos looked at only."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from mason import Kit  # noqa: E402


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
        k.poly(dark, p(a0, h0, o0), p(a1, h0, o0), p(a1, h1, o1), p(a0, h1, o1))
    for a in (a0, a1):
        k.poly(trim, *[p(a, hh, oo) for oo, hh in profile])
    k.pipe(trim, [p(a0, y + rise + 0.15, 0), p(a1, y + rise + 0.15, 0)], 0.25, 4)


def gallery(k, mats, axis, a0, a1, c, y, out, width=5.0, wall=3.6, bay=4.0, both=False):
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
    crown = height - body - 0.5
    shares = [0.2, 0.18, 0.16, 0.13, 0.11, 0.09]
    radii = [1.08, 1.04, 0.96, 0.84, 0.68, 0.5, 0.32]
    at = y + body + 0.5
    for i, share in enumerate(shares):
        t = crown * 0.87 * share / 0.87
        a, b = r * radii[i], r * radii[i + 1]
        k.turned(stone, [(a * 0.92, 0), (a, t * 0.3), (b * 0.98, t * 0.82)], 12, at=(x, at, z), angle=25)
        k.turned(trim, [(b * 1.12, t * 0.82), (b * 0.9, t)], 12, at=(x, at, z), angle=25)
        # the ring of leaf-shaped stones standing round each tier
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1), (0.71, 0.71), (-0.71, 0.71), (0.71, -0.71), (-0.71, -0.71)):
            px, pz, w = x + dx * a * 1.05, z + dz * a * 1.05, a * 0.17
            k.poly(trim, (px - dz * w, at, pz + dx * w), (px + dz * w, at, pz - dx * w), (px - dx * a * 0.07, at + t * 0.7, pz - dz * a * 0.07))
        at += t
    k.turned(trim, [(r * 0.3, 0), (r * 0.36, crown * 0.05), (r * 0.14, crown * 0.09), (0.05, crown * 0.13)], 10, at=(x, at, z))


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
        for m, q in ((dark, ((o0, a), (o0, b))), (trim, ((o0, b), (o1, b)))):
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
    k = Kit()
    mats = (mat("aw_stone", 0x80786a, 0.95), mat("aw_dark", 0x544e46, 0.95), mat("aw_trim", 0x9e9482, 0.9))
    laterite = mat("aw_laterite", 0x84624c, 0.97)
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
            k.pipe(trim, [(x0, 2.2, z), (x1, 2.2, z)], 0.4, 5)
            for i in range(int((x1 - x0) / 9) + 1):
                slab(k, trim, x0 + i * 9 - 0.3, x0 + i * 9 + 0.3, 1.3, 2.1, z - 0.3, z + 0.3)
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
    return k.node(name, 30, ground=False)


if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:]:
        reset()
        export(os.path.join(out, name + ".glb"), [build(name)])
