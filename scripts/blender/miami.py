"""Miami's best-known buildings for City Drive, one file each, which stand wherever a place is built
round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped buildings
each takes the place of).

    ~/bl/bin/python scripts/blender/miami.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, middle, oblong, scaled, wall  # noqa: E402

# Letters as strokes on a square one wide and one high.
GLYPHS = {
    "A": [[(0, 0), (0.5, 1), (1, 0)], [(0.2, 0.36), (0.8, 0.36)]], "B": [[(0, 0), (0, 1), (0.75, 0.95), (0.85, 0.75), (0.7, 0.53), (0, 0.52)], [(0.7, 0.53), (1, 0.28), (0.8, 0.02), (0, 0)]],
    "C": [[(1, 0.85), (0.7, 1), (0.25, 0.95), (0, 0.5), (0.25, 0.05), (0.7, 0), (1, 0.15)]], "E": [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, 0.52), (0.8, 0.52)]], "H": [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, 0.52), (1, 0.52)]], "I": [[(0.5, 0), (0.5, 1)]],
    "K": [[(0, 0), (0, 1)], [(1, 1), (0, 0.42)], [(0.3, 0.6), (1, 0)]], "L": [[(0, 1), (0, 0), (0.95, 0)]], "M": [[(0, 0), (0, 1), (0.5, 0.35), (1, 1), (1, 0)]], "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    "O": [[(0.5, 1), (0.1, 0.8), (0, 0.5), (0.1, 0.2), (0.5, 0), (0.9, 0.2), (1, 0.5), (0.9, 0.8), (0.5, 1)]], "R": [[(0, 0), (0, 1), (0.8, 0.95), (0.95, 0.74), (0.8, 0.5), (0, 0.48)], [(0.5, 0.48), (1, 0)]],
    "S": [[(0.95, 0.85), (0.5, 1), (0.08, 0.8), (0.3, 0.55), (0.75, 0.45), (0.95, 0.2), (0.5, 0), (0.05, 0.15)]], "T": [[(0, 1), (1, 1)], [(0.5, 1), (0.5, 0)]], "W": [[(0, 1), (0.25, 0), (0.5, 0.65), (0.75, 0), (1, 1)]],
    "Y": [[(0, 1), (0.5, 0.5), (1, 1)], [(0.5, 0.5), (0.5, 0)]],
}


def write(k, m, F, word, s, y, size, d=0.12, r=0.09, down=False, step=1.32, thin=0.72):
    """A word in tube on a wall, its middle at ( s, y ): across it, or one letter under another. (Seen from outside, s runs to the left.)"""
    n = len(word)
    for i, ch in enumerate(word):
        a, b = (0, ((n - 1) / 2 - i) * size * step) if down else ((i - (n - 1) / 2) * size * step * 0.82, 0)
        for line in GLYPHS[ch]:
            k.pipe(m, [F(s + WAY * (a + (x - 0.5) * size * thin), y + b + (v - 0.5) * size, d) for x, v in line], r, 5)


# (facing()'s frame runs along ( -az, ax ): to the right as you look out, so to the left as you look at it.)
WAY = -1


def plaster(name, tone):
    return mat("mi_" + name, tone, 0.9)


def neon(name, tone, power=1.0):
    return mat("mi_neon_" + name, tone, 0.4, 0, tone, power)


def windows(k, trim, pane, F, s0, s1, y0, y1, n, sill=0.0, bars=3):
    """A band of n steel casements on a wall, each with bars across it."""
    for i in range(n):
        a, b = mix(s0, s1, (i + 0.08) / n), mix(s0, s1, (i + 0.92) / n)
        k.poly(pane, F(a, y0, 0.03), F(b, y0, 0.03), F(b, y1, 0.03), F(a, y1, 0.03))
        for s in (a, (a + b) / 2, b):
            k.box(trim, (0.09, y1 - y0, 0.09), (s, y0, 0.05), F)
        for j in range(bars + 1):
            k.box(trim, (b - a, 0.07, 0.08), ((a + b) / 2, mix(y0, y1, j / bars) - 0.035, 0.05), F)
    if sill:
        k.box(trim, (s1 - s0, 0.12, sill), ((s0 + s1) / 2, y0 - 0.16, sill / 2), F)


def porch(k, body, floor, F, half, deep, high, posts, steps=True):
    """The terrace before a hotel's door: a floor two steps up, a flat roof on posts."""
    k.box(floor, (2 * half, 0.55, deep), (0, 0, deep / 2), F)
    if steps:
        for j in (0, 1):
            k.box(floor, (4.4, 0.36 - j * 0.18, 0.4), (0, 0, deep + 0.2 + j * 0.4), F)
    for i in range(posts):
        s = mix(-half + 0.4, half - 0.4, i / (posts - 1))
        if abs(s) < 1.4 and steps:
            continue
        k.box(body, (0.32, high - 0.5, 0.32), (s, 0.5, deep - 0.5), F)
        k.box(body, (max(0.4, 2 * half / posts - 0.5), 0.7, 0.14), (s, 0.55, deep - 0.3), F) if i < posts else None
    k.box(body, (2 * half + 0.3, 0.32, deep + 0.2), (0, high, deep / 2), F)


def hotel(k, body, trim, band, pane, a, b, floors, storey, side_bays, base=3.7):
    """A hotel's plain sides and back, its parapet and roof: a ( x ) and b ( z ) its half sizes. The front ( +x ) is its own affair."""
    top = base + (floors - 1) * storey + 1.1
    for ax, az in SIDES:
        half, far = (b, a) if ax else (a, b)
        F = facing(ax * far, az * far, ax, az)
        k.poly(body, F(-half, 0), F(half, 0), F(half, top), F(-half, top))
        k.box(body, (2 * half, 0.5, 0.35), (0, top, -0.17), F)
        if ax > 0:
            continue
        for f in range(floors):
            y = 1.0 if f == 0 else base + (f - 1) * storey + 0.9
            for i in range(side_bays):
                s = mix(-half, half, (i + 0.5) / side_bays)
                windows(k, trim, pane, F, s - 0.75, s + 0.75, y, y + 1.4, 1, bars=2)
    k.poly(mat("mi_roof", 0xCFCBC0, 0.95), (-a, top, -b), (a, top, -b), (a, top, b), (-a, top, b))
    return top


def colony():
    # Ocean Drive's most photographed front: three plain white storeys split by a blue pylon, its name down it in neon.
    k = Kit()
    body, trim, blue = plaster("white", 0xF4F1EA), mat("mi_trim", 0xFBFAF6, 0.7), plaster("colony", 0x5B8FC2)
    pane, tube = glass(0x49616B), neon("blue", 0x5FB8FF, 1.4)
    a, b = 18.6, 5.9
    top = hotel(k, body, trim, blue, pane, a, b, 4, 3.1, 7)
    F = facing(a, 0, 1, 0)
    for sgn in (-1, 1):
        for f in range(1, 4):
            y = 3.7 + (f - 1) * 3.1 + 0.8
            lo, hi = sorted((sgn * 1.5, sgn * 5.5))
            windows(k, trim, pane, F, lo, hi, y, y + 1.6, 2)
            k.box(trim, (4.6, 0.16, 0.75), (sgn * 3.6, y + 1.85, 0.37), F)
            k.box(blue, (4.6, 0.1, 0.08), (sgn * 3.6, y - 0.42, 0.02), F)
            k.pipe(tube, [F(sgn * 1.3, y + 1.8, 0.78), F(sgn * 5.9, y + 1.8, 0.78)], 0.045, 4)
        lo, hi = sorted((sgn * 1.4, sgn * 5.6))
        k.poly(pane, F(lo, 0.6, 0.05), F(hi, 0.6, 0.05), F(hi, 3.0, 0.05), F(lo, 3.0, 0.05))
    k.box(blue, (2.1, top + 3.6, 0.9), (0, 0, 0.3), F)
    k.box(blue, (1.2, top + 4.6, 0.5), (0, 0, 0.3), F)
    k.box(trim, (5.6, 1.9, 0.5), (0, top - 0.9, 0.6), F)
    write(k, tube, F, "HOTEL", 0, 8.7, 1.05, 0.84, 0.085, True, 1.24)
    write(k, tube, F, "COLONY", 0, top + 0.05, 1.05, 0.92, 0.075, False, 0.98)
    for s in (-1.0, 1.0):
        k.pipe(tube, [F(s, 4.6, 0.78), F(s, top + 3.4, 0.78)], 0.05, 4)
    porch(k, body, plaster("floor", 0xC9A79A), F, 5.7, 4.2, 3.35, 5)
    k.pipe(tube, [F(-5.8, 3.55, 4.35), F(5.8, 3.55, 4.35)], 0.05, 4)
    return k.node("colony-hotel", 5.0, 0.45, 14)


def carlyle():
    # Seven bays of curved white ledges between three uprights that rise through the roof.
    k = Kit()
    body, trim, green = plaster("cream", 0xF4EBD3), mat("mi_trim", 0xFBFAF6, 0.7), plaster("mint", 0x86BFA6)
    pane, tube = glass(0x49616B), neon("green", 0x58FFB0, 1.3)
    a, b = 19.5, 11.0
    top = hotel(k, body, trim, green, pane, a, b, 5, 3.15, 7, 3.8)
    F = facing(a, 0, 1, 0)
    for z, w in ((-8.8, 1.0), (0, 1.5), (8.8, 1.0)):
        k.box(body, (w + 0.6, top + (2.4 if z else 3.4), 1.0), (z, 0, 0.45), F)
        for s in (-0.42, 0, 0.42):
            k.box(green, (0.16, top - 2 + (2.4 if z else 3.4), 0.12), (z + s * w, 4.2, 0.97), F)
    for z in (-4.4, 4.4):
        for f in range(1, 5):
            y = 3.8 + (f - 1) * 3.15 + 0.75
            windows(k, trim, pane, F, z - 3.3, z + 3.3, y, y + 1.65, 3)
            k.box(trim, (7.0, 0.2, 0.95), (z, y + 1.9, 0.47), F)
            for j in range(3):
                k.box(green, (7.0, 0.08, 0.07), (z, y - 0.26 - j * 0.16, 0.02), F)
        k.poly(pane, F(z - 3.4, 0.6, 0.05), F(z + 3.4, 0.6, 0.05), F(z + 3.4, 3.1, 0.05), F(z - 3.4, 3.1, 0.05))
        k.pipe(tube, [F(z - 3.5, top - 0.9, 0.98), F(z + 3.5, top - 0.9, 0.98)], 0.05, 4)
    porch(k, body, plaster("floor", 0xC9A79A), F, 10.6, 4.4, 3.4, 8)
    k.box(trim, (9.4, 1.35, 0.25), (0, 3.75, 4.3), F)
    write(k, tube, F, "CARLYLE", 0, 4.45, 0.95, 4.5, 0.07, False, 1.3)
    k.pipe(tube, [F(-10.7, 3.6, 4.55), F(10.7, 3.6, 4.55)], 0.05, 4)
    return k.node("carlyle-hotel", 5.0, 0.45, 14)


def breakwater():
    # The hotel with the mast: a white and blue front in bands, and a two-sided sign on a fin that stands up from the roof like a funnel.
    k = Kit()
    body, trim, blue, gold = plaster("ivory", 0xF6F0DE), mat("mi_trim", 0xFBFAF6, 0.7), plaster("deepblue", 0x3F6FA8), plaster("sand", 0xE8C98A)
    pane, tube, red = glass(0x49616B), neon("blue", 0x5FB8FF, 1.4), neon("red", 0xFF5A48, 1.3)
    a, b = 18.8, 12.6
    top = hotel(k, body, trim, blue, pane, a, b, 4, 3.15, 7, 3.8)
    F = facing(a, 0, 1, 0)
    for sgn in (-1, 1):
        for f in range(1, 4):
            y = 3.8 + (f - 1) * 3.15 + 0.75
            for c in (4.0, 9.3):
                windows(k, trim, pane, F, sgn * c - 1.9, sgn * c + 1.9, y, y + 1.6, 2)
            k.box(trim, (10.4, 0.18, 0.8), (sgn * 6.9, y + 1.85, 0.4), F)
            k.box(gold, (10.4, 0.5, 0.06), (sgn * 6.9, y - 0.62, 0.02), F)
            k.pipe(tube, [F(sgn * 1.8, y + 1.8, 0.83), F(sgn * 12.1, y + 1.8, 0.83)], 0.045, 4)
        k.poly(pane, F(sgn * 6.9 - 5, 0.6, 0.05), F(sgn * 6.9 + 5, 0.6, 0.05), F(sgn * 6.9 + 5, 3.1, 0.05), F(sgn * 6.9 - 5, 3.1, 0.05))
    k.box(body, (3.2, top + 1.6, 1.0), (0, 0, 0.4), F)
    for s in (-1.1, 1.1):
        k.box(blue, (0.35, top + 1.4, 0.2), (s, 0, 0.95), F)
    # The fin, its name down both of its faces.
    k.box(blue, (1.3, 10.4, 3.4), (0, top + 1.0, -1.2), F, 0.9)
    k.box(trim, (1.7, 0.5, 3.9), (0, top + 11.2, -1.2), F)
    k.box(trim, (0.5, 2.4, 0.5), (0, top + 11.6, -1.2), F)
    for way in (-1, 1):
        G = facing(a - 1.2, way * 0.66, 0, way)
        write(k, red, G, "BREAKWATER", 0, top + 6.1, 0.78, 0.1, 0.065, True, 1.24)
    porch(k, body, plaster("floor", 0xC9A79A), F, 12.2, 4.4, 3.4, 9)
    k.pipe(red, [F(-12.3, 3.6, 4.55), F(12.3, 3.6, 4.55)], 0.05, 4)
    return k.node("breakwater-hotel", 5.0, 0.45, 14)


def clay(k, m, pts4, y0, y1, over=0.6, rib=0.6):
    """A hipped roof of clay barrels over an oblong ( x0, x1, z0, z1 ), its ridge along the longer way, every barrel running straight up its slope."""
    x0, x1, z0, z1 = pts4
    cx, cz, a, b = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + over, (z1 - z0) / 2 + over
    turned = b > a
    if turned:
        a, b = b, a

    def at(s, y, d):
        return (cx + d, y, cz + s) if turned else (cx + s, y, cz + d)
    for long, half, far in ((True, a, b), (False, b, a)):
        n = max(4, 2 * round(half / rib))
        for sgn in (-1, 1):
            low, high = [], []
            for i in range(n + 1):
                s = mix(-half, half, i / n)
                t = min(1, (half - abs(s)) / b)
                bump = 0.1 if i % 2 else 0
                for row, q in ((low, 0), (high, t)):
                    d = sgn * (far - b * q)
                    row.append(at(s, mix(y0, y1, q) + bump, d) if long else at(d, mix(y0, y1, q) + bump, s))
            k.grid(m, [low, high], False, 50)
    for s, d, w, e in ((0, 0, 2 * a, 2 * b),):
        k.box(m, (e, 0.22, w) if turned else (w, 0.22, e), (cx, y0 - 0.24, cz))

def villa_casuarina():
    # The mansion on Ocean Drive: coral stone and cream stucco round a court, clay tiles, a great gate with gilded iron.
    k = Kit()
    cream, coral, tile, iron, gold = plaster("cas", 0xE9D8B8), mat("mi_coral", 0xCDBB9C, 0.95), mat("mi_clay", 0xB4664A, 0.85), mat("mi_iron", 0x26241F, 0.5, 0.4), mat("mi_gold", 0xD0A548, 0.35, 0.7)
    pane, wood = glass(0x3E4B4C), mat("mi_door", 0x5A3A26, 0.7)
    for x0, x1, z0, z1, h in ((4.5, 16, -12, 9.5, 10.4), (-16, 4.5, -12, -4.5, 9.2), (-16, -9, -4.5, 12, 9.2)):
        block(k, cream, pane, oblong(x0, x1, z0, z1), 0.9, h, 3.1, 3.2, (0.27, 0.2), 0.3, None, 0)
        block(k, coral, None, oblong(x0 - 0.12, x1 + 0.12, z0 - 0.12, z1 + 0.12), 0, 0.9, lip=0)
        clay(k, tile, (x0, x1, z0, z1), h + 0.2, h + 2.4)
    k.box(coral, (13.5, 0.4, 14), (-2.2, 0, 2.5))
    # The observatory's little round tower, over the court.
    k.turned(cream, [(2.4, 9), (2.4, 14.2), (2.7, 14.4), (2.7, 14.7)], 16, (-12.5, 0, -8))
    k.turned(mat("mi_verd", 0x7FA796, 0.6, 0.1), [(2.6, 14.7), (2.4, 15.8), (1.6, 16.9), (0.5, 17.5), (0.05, 17.9)], 16, (-12.5, 0, -8))
    F = facing(16.05, -1.2, 1, 0)
    k.box(coral, (5.4, 7.0, 0.5), (0, 0, 0.2), F)
    arch = [(-1.3, 0.9), (-1.3, 3.4)] + [(-1.3 * math.cos(math.pi * i / 8), 3.4 + 1.3 * math.sin(math.pi * i / 8)) for i in range(1, 8)] + [(1.3, 3.4), (1.3, 0.9)]
    k.poly(wood, *[F(s, y, 0.5) for s, y in arch])
    for s in (-1.9, 1.9):
        k.column(coral, F, s, 0.65, 0.9, 5.2, 0.24, 8)
    k.box(coral, (5.0, 0.7, 1.0), (0, 5.2, 0.5), F)
    k.box(coral, (4.4, 0.2, 1.2), (0, 6.0, 0.7), F)
    for i in range(15):
        k.box(iron, (0.05, 1.0, 0.05), (mix(-2.1, 2.1, i / 14), 6.2, 1.25), F)
    k.box(iron, (4.3, 0.08, 0.08), (0, 7.2, 1.25), F)
    # Steps, and the fence along the street: stone posts, black bars, gilt tips.
    for j in range(5):
        k.box(coral, (6.4 - j * 0.5, 0.18, 0.36), (0, 0.18 * j, 2.3 - j * 0.36), F)
    G = facing(20.0, -1.2, 1, 0)
    for s in (-10.6, -7, -2.4, 2.4, 7, 10.6):
        k.box(coral, (0.6, 2.3, 0.6), (s, 0, 0), G)
        k.ball(coral, 0.32, G(s, 2.55, 0), (1, 1, 1), 10, 6)
    for s0, s1 in ((-10.6, -7), (-7, -2.4), (2.4, 7), (7, 10.6)):
        k.box(coral, (s1 - s0, 0.55, 0.3), ((s0 + s1) / 2, 0, 0), G)
        k.box(iron, (s1 - s0, 0.07, 0.07), ((s0 + s1) / 2, 1.85, 0), G)
        for i in range(1, 16):
            s = mix(s0, s1, i / 16)
            k.box(iron, (0.05, 1.5, 0.05), (s, 0.5, 0), G)
            k.box(gold, (0.09, 0.2, 0.09), (s, 2.0, 0), G, 0.2)
    return k.node("villa-casuarina", 5.0, 0.42, 14)


def ribbon(k, m, g, inner, outer, y0, y1, floors, frame=0.34, deep=0.6, roof=None):
    """A slab bent in plan, between two runs of ( x, z ): a white band and a band of glass to every floor, right round it."""
    pts = [*outer, *inner[::-1]]
    h = (y1 - y0) / floors
    n = len(pts)

    def pulled(d):
        out = []
        for i, (x, z) in enumerate(pts):
            (ax, az), (bx, bz) = pts[i - 1], pts[(i + 1) % n]
            tx, tz = bx - ax, bz - az
            q = math.hypot(tx, tz) or 1
            out.append((x - tz / q * d * turn, z + tx / q * d * turn))
        return out
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    turn = 1 if area > 0 else -1
    far, near = pts, pulled(deep)
    for f in range(floors):
        y = y0 + f * h
        k.grid(m, [[(x, yy, z) for x, z in ring] for ring, yy in ((near, y), (far, y), (far, y + h * frame), (near, y + h * frame))], True, 25)
        k.grid(g, [[(x, yy, z) for x, z in near] for yy in (y + h * frame, y + h)], True, 25)
    k.grid(m, [[(x, yy, z) for x, z in ring] for ring, yy in ((near, y1), (far, y1), (far, y1 + 1.2), (near, y1 + 1.2))], True, 25)
    c = middle(pts)
    for i in range(len(outer) - 1):
        j = min(len(inner) - 1, round(i * (len(inner) - 1) / (len(outer) - 1)))
        q = min(len(inner) - 1, round((i + 1) * (len(inner) - 1) / (len(outer) - 1)))
        k.poly(roof or m, *[(x, y1 + 0.3, z) for x, z in ((outer[i], outer[i + 1], inner[q], inner[j]) if q != j else (outer[i], outer[i + 1], inner[j]))])
    return c


def fontainebleau():
    # The great white curve of 1954, its floors in bands of glass, over its low halls and pool deck; the slab beside it.
    k = Kit()
    white, deck, roof = plaster("fb", 0xF7F5EF), plaster("deck", 0xDCD6C8), mat("mi_roof", 0xCFCBC0, 0.95)
    pane, tube = glass(0x4F7C8F), neon("aqua", 0x7FE6F0, 0.9)
    outer = [(-58, 72), (-59, 58), (-58, 41), (-55, 25), (-47, 9), (-35, -4), (-22, -13), (-14, -17), (2, -21), (26, -24)]
    inner = [(-37, 70), (-37, 51), (-36, 39), (-34, 32), (-31, 25), (-27, 18), (-20, 12), (-15, 8), (-6, 3), (3, 0), (28, -2)]
    fine = lambda pts: [(mix(a[0], b[0], t), mix(a[1], b[1], t)) for a, b in zip(pts, pts[1:]) for t in (0, 0.5)] + [pts[-1]]  # noqa: E731
    block(k, white, pane, [(-66, -43), (63, -39), (56, 2), (24, 25), (-19, 46), (-37, 54), (-58, 70), (-66, 32)], 0, 9.5, 5.4, 4.75, (0.08, 0.3), 0.9, deck, 1.0, inside=(-25, 5))
    ribbon(k, white, pane, fine(inner), fine(outer), 11, 47, 12, 0.36, 0.8, roof)
    k.box(white, (12, 5, 9), (-42, 48, 24), None)
    ribbon(k, white, pane, [(22.4, -87), (23, -44)], [(10, -87), (11, -43)], 0, 44, 13, 0.36, 0.7, roof)
    block(k, white, pane, oblong(-66, 78, -106, -54), 0, 7.5, 6, 3.7, (0.1, 0.34), 0.7, deck, 0.8)
    # The drive-in canopy at the front door, and its lit edge.
    k.box(white, (15, 1.0, 34), (-70, 5.6, 12))
    for z in (-3, 6, 18, 27):
        k.pipe(white, [(-75, 0, z), (-75, 5.6, z)], 0.35, 8)
    k.box(tube, (15.2, 0.18, 34.2), (-70, 5.5, 12))
    for x, z in ((40, 14), (12, 22)):
        k.box(deck, (16, 0.3, 9), (x, 10.6, z - 26))
    return k.node("fontainebleau", 12.0, 0.45, 8)


def freedom_tower():
    # The Giralda of Biscayne Boulevard, 1925: a pale yellow shaft on a wide block, then a square belfry, two octagons and a cap.
    k = Kit()
    wall_, trim, pane = plaster("freedom", 0xEAD7A6), plaster("freedomtrim", 0xF3E8CB), glass(0x4A5358)
    tile, dark = mat("mi_clay", 0xB4664A, 0.85), mat("mi_dark", 0x332E28, 0.9)
    block(k, wall_, pane, oblong(-27, 27, -17.5, 17.5), 0, 12.5, 3.6, 4.2, (0.24, 0.2), 0.5, mat("mi_roof", 0xCFCBC0, 0.95), 1.4)
    block(k, wall_, pane, oblong(-27, -4, -6, 6), 12.5, 24, 3.4, 3.8, (0.26, 0.22), 0.4, None, 0.8)
    block(k, wall_, pane, oblong(4, 26, -11, 11), 12.5, 25, 3.4, 3.8, (0.26, 0.22), 0.4, None, 1.2)
    # (The tower stands at the front, over the door.)
    cx = 15
    block(k, wall_, pane, oblong(cx - 8.5, cx + 8.5, -8.5, 8.5), 25, 51, 2.8, 3.5, (0.28, 0.24), 0.45, trim, 0)
    for ax, az in SIDES:
        F = facing(cx + ax * 8.5, az * 8.5, ax, az)
        for s in (-8.0, 8.0):
            k.box(trim, (1.2, 26, 0.35), (s, 25, 0.1), F)
        k.cornice(trim, F, -9.2, 9.2, [(0, 49.6), (0.9, 50.4), (0.9, 51.6), (-0.3, 51.6)])
        for i in range(11):
            k.box(trim, (0.22, 1.2, 0.22), (mix(-8.6, 8.6, i / 10), 51.6, 0.4), F)
        k.box(trim, (17.8, 0.25, 0.4), (0, 52.8, 0.4), F)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box(trim, (1.1, 2.6, 1.1), (cx + sx * 8.4, 51.6, sz * 8.4))
            k.box(trim, (0.8, 2.2, 0.8), (cx + sx * 8.4, 54.2, sz * 8.4), None, 0.05)
    k.box(wall_, (11.6, 10.5, 11.6), (cx, 51.4, 0))
    for ax, az in SIDES:
        F = facing(cx + ax * 5.8, az * 5.8, ax, az)
        for s in (-3.2, 0, 3.2):
            pts = [(s - 0.95, 52.6), (s - 0.95, 58)] + [(s - 0.95 * math.cos(math.pi * i / 6), 58 + 0.95 * math.sin(math.pi * i / 6)) for i in range(1, 6)] + [(s + 0.95, 58), (s + 0.95, 52.6)]
            k.poly(dark, *[F(q, y, 0.05) for q, y in pts])
            for d in (-1.35, 1.35):
                k.box(trim, (0.3, 6.4, 0.3), (s + d, 52.6, 0.15), F)
        k.cornice(trim, F, -6.4, 6.4, [(0, 60.6), (0.8, 61.2), (0.8, 62.2), (-0.3, 62.2)])
    y = 62
    for r, h, n in ((4.7, 7.4, 8), (3.1, 5.6, 8)):
        k.turned(wall_, [(r, y), (r, y + h)], n, (cx, 0, 0), turn=TAU / 16)
        for i in range(8):
            t = TAU * i / 8
            F = facing(cx + math.cos(t) * r * 0.925, math.sin(t) * r * 0.925, math.cos(t), math.sin(t))
            w = r * 0.2
            k.poly(dark, F(-w, y + 0.8, 0.05), F(w, y + 0.8, 0.05), F(w, y + h * 0.72, 0.05), F(0, y + h * 0.82, 0.05), F(-w, y + h * 0.72, 0.05))
            t += TAU / 16
            k.pipe(trim, [(cx + math.cos(t) * r, y, math.sin(t) * r), (cx + math.cos(t) * r, y + h, math.sin(t) * r)], 0.3, 6)
        k.turned(trim, [(r, y + h - 0.6), (r + 0.7, y + h - 0.1), (r + 0.7, y + h + 0.5), (r - 0.5, y + h + 0.6)], n, (cx, 0, 0), turn=TAU / 16)
        y += h + 0.5
    k.turned(tile, [(2.9, y), (2.6, y + 1.5), (1.5, y + 3.0), (0.5, y + 3.9), (0.12, y + 4.6), (0.08, y + 8.5)], 12, (cx, 0, 0))
    F = facing(27, 0, 1, 0)
    k.box(trim, (9, 9.5, 0.8), (0, 0, 0.3), F)
    k.poly(dark, F(-2, 0.3, 0.75), F(2, 0.3, 0.75), F(2, 5.4, 0.75), F(0, 7.2, 0.75), F(-2, 5.4, 0.75))
    for s in (-3.2, 3.2):
        k.column(trim, F, s, 0.95, 0.3, 7.6, 0.36, 8)
    return k.node("freedom-tower", 7.0, 0.42, 12)


def miami_tower():
    # Three quarter-rounds of white and glass, each set back behind the last, which light up at night; the car park under them.
    k = Kit()
    white, pane, lit = plaster("mt", 0xEDEFEF), glass(0x6E8E9E), neon("tower", 0x7FD8FF, 0.8)
    corner = (-27, -27)

    def fan(r, n=16):
        return [corner] + [(corner[0] + math.cos(t) * r, corner[1] + math.sin(t) * r) for t in (math.pi / 2 * i / n for i in range(n + 1))]
    block(k, white, None, fan(54), 0, 40, lip=1.0)
    for y in range(5, 39, 4):
        k.grid(mat("mi_shadow", 0x4C5254, 0.9), [[(x, yy, z) for x, z in [(corner[0] + math.cos(t) * 54.05, corner[1] + math.sin(t) * 54.05) for t in (math.pi / 2 * i / 24 for i in range(25))]] for yy in (y, y + 1.6)])
    for r, y0, y1 in ((52, 41, 88), (46, 88, 134), (38, 134, 183)):
        pts = fan(r, 24)
        for y in range(int(y0), int(y1), 4):
            for a, b, m in ((0, 1.3, white), (1.3, 4, pane)):
                k.grid(m, [[(x, min(yy, y1), z) for x, z in pts] for yy in (y + a, y + b)], True, 25)
        k.poly(white, *[(x, y1, z) for x, z in pts])
        k.grid(white, [[(x, yy, z) for x, z in pts] for yy in (y1 - 0.2, y1 + 1.4)], True, 25)
        k.grid(lit, [[(corner[0] + math.cos(t) * (r + 0.12), yy, corner[1] + math.sin(t) * (r + 0.12)) for t in (math.pi / 2 * i / 24 for i in range(25))] for yy in (y1 + 0.4, y1 + 0.9)])
    k.box(white, (16, 8, 16), (-16, 183, -16))
    return k.node("miami-tower", 12.0, 0.5, 8)


def one_thousand_museum():
    # Zaha Hadid's tower: a dark glass shaft inside a skeleton of white, its ribs flowing up from the car park to the crown.
    k = Kit()
    bone, pane, slab = mat("mi_bone", 0xF3F2EE, 0.55), glass(0x3C4F5A), plaster("slab", 0xDDE0DF)
    a, b = 17, 17.5
    cx = 12
    block(k, bone, pane, oblong(-31, 31, -24, 24), 0, 30, 5, 3.6, (0.1, 0.32), 0.8, slab, 1.2)
    y0, y1 = 30, 208
    n = 48
    for f in range(n):
        y = mix(y0, y1, f / n)
        k.box(slab, (2 * a, 0.8, 2 * b), (cx, y, 0))
    k.box(pane, (2 * a - 1.6, y1 - y0, 2 * b - 1.6), (cx, y0, 0))
    k.box(bone, (22, 8, 20), (cx, y1, 0), None, 0.85)
    # The ribs, on each side: up from the corners, in to the middle, out again, and the braces between.
    prof = [(0, 1.0), (30, 0.94), (62, 0.56), (92, 0.94), (120, 0.98), (150, 0.62), (178, 0.93), (208, 0.9), (216, 0.72)]
    prof2 = [(30, 0.12), (62, 0.5), (92, 0.1), (120, 0.06), (150, 0.55), (178, 0.12), (208, 0.35), (216, 0.6)]
    for ax, az in SIDES:
        half, far = (b, a) if ax else (a, b)
        F = facing(cx + ax * far, az * far, ax, az)
        for way in (-1, 1):
            for table_, r0, r1 in ((prof, 1.7, 1.0), (prof2, 1.1, 0.8)):
                ys = [mix(table_[0][0], 216, i / 34) for i in range(35)]
                pts = []
                for y in ys:
                    j = next(i for i in range(len(table_) - 1) if table_[i + 1][0] >= y)
                    (ya, qa), (yb, qb) = table_[j], table_[j + 1]
                    t = (y - ya) / (yb - ya)
                    t = t * t * (3 - 2 * t)
                    pts.append(F(way * half * mix(qa, qb, t), y, 0.6))
                k.pipe(bone, pts, [mix(r0, r1, i / 34) for i in range(35)], 6, squash=1.0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.pipe(bone, [(cx + sx * a, 0, sz * b), (cx + sx * a, 212, sz * b)], 1.1, 6, 0.8)
    return k.node("one-thousand-museum", 10.0, 0.5, 8)


def kaseya_center():
    # The arena on the bay: a white drum of tilted fins with a dark glass front, flat grey roof, and its great electric board.
    k = Kit()
    white, grey, pane, roof = plaster("arena", 0xEDEDE9), mat("mi_grey", 0xA8ADB0, 0.6, 0.2), glass(0x3D5563), mat("mi_arenaroof", 0xD5D6D3, 0.8)
    lit, tube = neon("board", 0xFF8A4A, 0.7), neon("flame", 0xFF5030, 0.9)
    ring = [(71, -10), (74, 17), (71, 42), (58, 52), (39, 62), (9, 69), (-20, 64), (-48, 47), (-65, 26), (-72, 6), (-73, -29), (-60, -50), (-33, -66), (-1, -69), (31, -58), (52, -42)]
    block(k, white, pane, scaled(ring, 0.98), 0, 9, 5, 4.5, (0.08, 0.2), 1.0, None, 0.6)
    k.grid(pane, [[(x * q, y, z * q) for x, z in ring] for q, y in ((0.93, 9), (0.95, 27))], True, 20)
    k.grid(white, [[(x * q, y, z * q) for x, z in ring] for q, y in ((0.93, 26), (1.06, 28), (1.07, 32), (0.98, 33.5), (0.9, 36))], True, 20)
    k.grid(roof, [[(x * q, y, z * q) for x, z in ring] for q, y in ((0.9, 36), (0.5, 41), (0.12, 42.5))], True, 30, True)
    n = 72
    for i in range(n):
        t = i / n * len(ring)
        j = int(t)
        (xa, za), (xb, zb) = ring[j], ring[(j + 1) % len(ring)]
        x, z = mix(xa, xb, t - j), mix(za, zb, t - j)
        k.pipe(white, [(x * 0.96, 9, z * 0.96), (x * 1.03, 27.5, z * 1.03)], 0.42, 4, caps=False)
    for q in (0.72, 0.52, 0.32):
        k.grid(grey, [[(x * (q + d), mix(36, 42.4, (0.9 - q) / 0.78) + 0.5 + e, z * (q + d)) for x, z in ring] for d, e in ((0, 0), (0.012, 0.4), (0.024, 0))], True, 30)
    # The board on its front, over the steps down to the boulevard.
    F = facing(-74, -4, -1, 0)
    k.box(grey, (32, 13, 2.4), (0, 12, 2.4), F)
    k.poly(lit, F(-15, 13, 3.65), F(15, 13, 3.65), F(15, 24, 3.65), F(-15, 24, 3.65))
    k.box(tube, (32.6, 0.5, 2.6), (0, 25.2, 2.4), F)
    for j in range(8):
        k.box(white, (46, 0.5, 1.4), (0, 3.6 - j * 0.5, 2 + j * 1.3), F)
    return k.node("kaseya-center", 14.0, 0.5, 8)


def perez_museum():
    # Three storeys of concrete and glass in the shade of one enormous slatted roof on thin posts, gardens hanging from it.
    k = Kit()
    conc, wood, pane, leaf = mat("mi_conc", 0xBDB9B0, 0.92), mat("mi_slat", 0xA9927A, 0.85), glass(0x4C646C), mat("mi_leaf", 0x4E7A3A, 0.95)
    a, b = 56, 35
    k.box(conc, (2 * a, 3.0, 2 * b), (0, 0, 0))
    for x0, x1, z0, z1, y0, y1 in ((-38, 30, -22, 22, 3, 9), (-44, 34, -26, 18, 9, 16), (-20, 14, -14, 14, 16, 18.6)):
        block(k, conc, pane, oblong(x0, x1, z0, z1), y0, y1, 6.2, 7, (0.12, 0.14), 0.8, None, 0.4)
    for i in range(9):
        for j in range(6):
            x, z = mix(-a + 3, a - 3, i / 8), mix(-b + 3, b - 3, j / 5)
            if -44 < x < 34 and -26 < z < 22:
                continue
            k.pipe(conc, [(x, 3, z), (x, 19.0, z)], 0.36, 7)
    for i in range(29):
        k.box(conc if i % 4 == 0 else wood, (0.5 if i % 4 else 0.9, 1.0, 2 * b), (mix(-a, a, i / 28), 19.4, 0))
    for j in range(8):
        k.box(conc, (2 * a, 1.1, 0.8), (0, 19.2, mix(-b, b, j / 7)))
    for i in range(46):
        x, z = ((i * 37) % 101 / 100 * 2 - 1) * (a - 4), ((i * 53) % 97 / 96 * 2 - 1) * (b - 3)
        if -46 < x < 36 and -28 < z < 24:
            continue
        h = 3.5 + (i * 29 % 11) * 0.45
        k.turned(leaf, [(0.12, 19.2), (0.55, 18.8), (0.8, 19 - h * 0.5), (0.5, 19 - h * 0.85), (0.1, 19 - h)], 7, (x, 0, z))
    # The stairs down to the water, the width of the front.
    for i in range(12):
        k.box(conc, (0.5, 3.0 - i * 0.25, 44), (a + 0.25 + i * 0.5, 0, 0))
    # The science museum beside it: a car park under a deck, two long white blocks, the planetarium's ball and the great cone of the aquarium between them.
    white, lit = plaster("frost", 0xE9EAE7), mat("mi_ball", 0xD9DDDD, 0.45, 0.2)
    k.box(conc, (50, 3.4, 56), (-82, 0, 9))
    block(k, white, pane, oblong(-205, -113, 14, 39), 0, 17, 7, 5.6, (0.1, 0.5), 0.6, None, 0.8)
    block(k, white, pane, oblong(-196, -113, -34, -10), 0, 21, 7, 7, (0.1, 0.6), 0.6, None, 0.8)
    block(k, conc, pane, oblong(-205, -113, -10, 14), 0, 7, 6, 7, (0.06, 0.12), 0.8, None, 0.4)
    k.turned(white, [(6, 6), (7.5, 9), (15.5, 22), (15.5, 23.5), (14.2, 23.5), (13.6, 22.2), (0.1, 22.2)], 32, (-150, 0, 2))
    k.ball(lit, 13.5, (-222, 14.5, -8), (1, 1, 1), 28, 18)
    k.turned(conc, [(12, 0), (12, 6.5), (9, 8)], 24, (-222, 0, -8))
    block(k, conc, pane, [(-205, 14), (-205, 41), (-223, 43), (-248, 24), (-240, 8)], 0, 6, 6, 6, (0.06, 0.12), 0.6, None, 0.4)
    return k.node("perez-museum", 10.0, 0.42, 9)


def bayside_wheel():
    # The big white wheel at the marina, sixty metres high: forty-odd cabins on a rim of tube, its lights on the spokes.
    k = Kit()
    white, cab, pane, lit = mat("mi_white", 0xF4F4F1, 0.5, 0.1), mat("mi_cab", 0xEDEFF0, 0.4, 0.1), glass(0x3F6072), neon("wheel", 0xC86BFF, 1.1)
    c, r = 32.0, 27.0
    for s in (-1, 1):
        for z in (-11, 11):
            k.pipe(white, [(s * 7.5, 1.2, z), (s * 2.2, c, 0)], 0.7, 8, 0.5)
        rim = [(s * 1.5, c + math.cos(TAU * i / 84) * r, math.sin(TAU * i / 84) * r) for i in range(85)]
        k.pipe(white, rim, 0.26, 5, caps=False)
        k.pipe(lit, [(s * 1.75, c + (y - c) * 0.985, z * 0.985) for x, y, z in rim], 0.08, 4, caps=False)
        for i in range(42):
            t = TAU * i / 42
            k.pipe(white, [(s * 1.2, c, 0), (s * 1.5, c + math.cos(t) * r, math.sin(t) * r)], 0.055, 3, caps=False)
    k.pipe(white, [(-3.2, c, 0), (3.2, c, 0)], 1.1, 14)
    for i in range(42):
        t = TAU * i / 42
        k.pipe(white, [(-1.5, c + math.cos(t) * r, math.sin(t) * r), (1.5, c + math.cos(t) * r, math.sin(t) * r)], 0.12, 4, caps=False)
        y, z = c + math.cos(t) * (r + 1.7), math.sin(t) * (r + 1.7)
        k.ball(cab, 1.0, (0, y - 0.35, z), (1.05, 0.75, 0.95), 8, 6)
        k.ball(pane, 1.0, (0, y + 0.1, z), (1.0, 0.95, 0.9), 8, 6)
        k.box(cab, (1.3, 0.25, 1.2), (0, y + 0.85, z))
    k.box(mat("mi_deck", 0xB9B4A9, 0.9), (22, 1.2, 30), (0, 0, 0))
    k.box(white, (6, 3.0, 4), (8, 1.2, 0))
    k.box(lit, (6.4, 0.25, 4.4), (8, 4.2, 0))
    return k.node("bayside-wheel", 6.0, 0.55, 8)


def lincoln_garage():
    # 1111 Lincoln Road: bare concrete floors at all different heights on splayed blades, cars parked in the open air, shops of glass below.
    k = Kit()
    conc, pane, dark = mat("mi_conc", 0xC6C2B9, 0.92), glass(0x557079), mat("mi_dark", 0x6A6D6E, 0.8)
    a, b = 23, 25.5
    block(k, conc, pane, oblong(-a + 2, a - 2, -b + 2, b - 2), 0, 5.6, 4.6, 5.6, (0.04, 0.08), 0.4, None, 0)
    ys = [5.6, 9.0, 11.6, 14.4, 19.8, 23.0, 32.0]
    for i, y in enumerate(ys):
        cut = 0 if i < 5 else 3
        k.box(conc, (2 * a - (6 if i == 6 else 0), 0.45, 2 * b - cut * 2), (0, y, 0))
        if i < 6:
            for z in (-b + cut + 0.1, b - cut - 0.1):
                k.pipe(dark, [(-a, y + 1.2, z), (a, y + 1.2, z)], 0.05, 4, caps=False)
            for x in (-a + 0.1, a - 0.1):
                k.pipe(dark, [(x, y + 1.2, -b + cut), (x, y + 1.2, b - cut)], 0.05, 4, caps=False)
    ys = [0, *ys]
    for i in range(len(ys) - 1):
        y0, y1 = ys[i] + (0.45 if i else 0), ys[i + 1]
        for x in (-16, 0, 16):
            for j, z in enumerate((-19, -7, 7, 19)):
                lean = (1 if (i + j) % 2 else -1) * min(2.6, (y1 - y0) * 0.45)
                F = lambda s, y, d, x=x, z=z, lean=lean, y0=y0, y1=y1: (x + d, y, z + s + lean * ((y - y0) / (y1 - y0) - 0.5))  # noqa: E731
                w0, w1 = 0.9, 2.2
                if (i + j) % 2:
                    w0, w1 = w1, w0
                k.add(conc, [F(s, y, d) for y, w in ((y0, w0), (y1, w1)) for s, d in ((-w, -0.28), (w, -0.28), (w, 0.28), (-w, 0.28))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    # Cars on the open floors.
    tones = [mat("mi_car%d" % i, c, 0.35, 0.3) for i, c in enumerate((0xE9E9E6, 0x2C3238, 0x9C2B2B, 0x3E5F86, 0xB9BCBE))]
    for f, y in enumerate((6.05, 9.45, 12.05, 14.85, 20.25)):
        for i in range(12):
            if (i * 7 + f * 5) % 9 < 3:
                continue
            for z in (-b + 3.4, b - 3.4):
                x = mix(-a + 2.4, a - 2.4, i / 11)
                m = tones[(i * 3 + f + (z > 0)) % 5]
                k.box(m, (1.8, 0.75, 4.3), (x, y + 0.3, z), None, 0.96)
                k.box(pane, (1.6, 0.55, 2.3), (x, y + 1.05, z), None, 0.82)
    k.box(conc, (6, 27, 5), (-a + 4, 5.6, 0))
    block(k, conc, pane, oblong(-8, 12, -12, 12), 23.4, 31.8, 4, 4, (0.06, 0.12), 0.4, None, 0)
    return k.node("lincoln-road-garage", 6.0, 0.4, 14)


def miami_courthouse():
    # The 1928 courthouse: a grey stone temple of two storeys, and a tower on it that steps in to a pyramid.
    k = Kit()
    stone, pane, cap, dark = mat("mi_terracotta", 0xDAD2BF, 0.9), glass(0x4A5358), mat("mi_cap", 0xB9AE98, 0.9), mat("mi_roof", 0xCFCBC0, 0.95)
    block(k, stone, pane, oblong(-25, 25, -27, 27), 0, 6, 3.6, 6, (0.24, 0.2), 0.6, dark, 0)
    block(k, stone, pane, oblong(-22, 22, -23.5, 23.5), 6, 20, 3.8, 14, (0.18, 0.08), 1.4, dark, 1.4)
    for ax, az in SIDES:
        half, far = (23.5, 22) if ax else (22, 23.5)
        F = facing(ax * far, az * far, ax, az)
        for i in range(9):
            k.column(stone, F, mix(-half * 0.8, half * 0.8, i / 8), 1.7, 6, 18.4, 0.85, 10)
        k.box(stone, (half * 1.75, 1.8, 3.2), (0, 18.4, 1.2), F)
    block(k, stone, pane, oblong(-16.5, 16.5, -19, 19), 20, 34, 3.0, 3.8, (0.24, 0.16), 0.5, dark, 1.4)
    block(k, stone, pane, oblong(-13, 13, -15.5, 15.5), 34, 70, 2.9, 3.7, (0.24, 0.16), 0.5, dark, 1.6)
    block(k, stone, pane, oblong(-11, 11, -13, 13), 70, 81, 3.1, 11, (0.18, 0.1), 1.0, dark, 1.6)
    y, a, b = 82.6, 10.4, 12.4
    for i in range(8):
        k.box(cap, (2 * a, 2.0, 2 * b), (0, y, 0))
        y += 2.0
        a, b = a - 1.05, b - 1.25
    k.box(cap, (3.2, 4.4, 3.6), (0, y, 0), None, 0.4)
    F = facing(25, 0, 1, 0)
    for j in range(10):
        k.box(stone, (22, 0.5 * (10 - j), 0.55), (0, 0, 0.27 + j * 0.55), F)
    return k.node("miami-courthouse", 8.0, 0.45, 10)


def cruise_ship():
    # A liner tied up at the port: three hundred metres of white decks and balconies, a blue hull line, slides and a funnel on top. No real line's.
    k = Kit()
    white, blue, pane, orange, teal, red = mat("mi_ship", 0xF6F6F3, 0.5), mat("mi_hull", 0x1D3E6E, 0.45, 0.1), glass(0x33495A), mat("mi_boat", 0xEE7A2A, 0.6), mat("mi_pool", 0x44B9C9, 0.3), mat("mi_slide", 0xE64A5E, 0.5)
    L, B = 150, 18.5

    def plan(q, stern=0.0, bow=1.0, w=1.0):
        out = []
        for i in range(25):
            x = mix(-L + stern, L * bow, i / 24)
            t = (x + L) / (2 * L)
            half = B * w * min(1, 1 - max(0, (t - 0.74) / 0.26) ** 2.2) * (0.9 + 0.1 * min(1, t / 0.08))
            out.append((x, max(0.25, half) * q))
        return [(x, h) for x, h in out] + [(x, -h) for x, h in reversed(out)]
    hull = [(plan(0.9, 4, 0.955), -1.0), (plan(0.96, 1, 0.965), 3.0), (plan(1.0, 0, 0.985), 9.0), (plan(1.0, 0, 1.0), 12.5)]
    rows = [[(x, y, z) for x, z in p] for p, y in hull]
    k.grid(blue, rows[:2], True, 30)
    k.grid(white, rows[1:], True, 30)
    k.poly(white, *rows[-1])
    # Portholes in two rows, then the lifeboats' deck, then decks of balconies.
    for y in (6.6, 9.8):
        for i in range(64):
            x = mix(-L + 10, L * 0.66, i / 63)
            for s in (-1, 1):
                k.box(pane, (1.5, 0.9, 0.12), (x, y, s * (B + 0.02)))
    k.box(pane, (232, 3.2, 2 * B - 4), (-18, 12.5, 0))
    for i in range(14):
        for s in (-1, 1):
            k.box(orange, (10.5, 1.5, 3.0), (mix(-L + 26, 74, i / 13), 13.4, s * (B - 1.4)), None, 0.9)
            k.box(white, (10.5, 0.8, 3.0), (mix(-L + 26, 74, i / 13), 14.9, s * (B - 1.4)), None, 0.7)
    decks = 9
    for d in range(decks):
        y = 16.4 + d * 2.95
        x0, x1 = -L + 6 + d * 0.9, 98 - d * 3.2
        k.box(white, (x1 - x0, 0.35, 2 * B), ((x0 + x1) / 2, y - 0.35, 0))
        k.box(pane, (x1 - x0 - 1, 2.6, 2 * B - 3.4), ((x0 + x1) / 2, y, 0))
        n = 44
        for s in (-1, 1):
            k.box(white, (x1 - x0, 0.95, 0.12), ((x0 + x1) / 2, y, s * (B - 0.05)))
            for i in range(n + 1):
                k.box(white, (0.22, 2.6, 1.7), (mix(x0, x1, i / n), y, s * (B - 0.86)))
    y = 16.4 + decks * 2.95
    k.box(white, (204, 0.5, 2 * B + 1.4), (-40, y - 0.4, 0))
    # The bridge, its wings out over the sides, and what's on the top deck.
    k.box(pane, (7, 2.6, 2 * B + 5), (88, 30, 0))
    k.box(white, (9, 0.7, 2 * B + 6), (88, 32.6, 0))
    for x, w in ((20, 26), (-34, 30)):
        k.box(teal, (w, 0.2, 9), (x, y + 0.1, 0))
        k.box(white, (w + 14, 2.8, 5), (x, y, 14))
        k.box(white, (w + 14, 2.8, 5), (x, y, -14))
    k.box(white, (28, 9, 14), (-86, y, 0), None, 0.86)
    k.box(blue, (18, 10, 9), (-88, y + 9, 0), None, 0.72)
    k.box(red, (18.6, 1.6, 9.4), (-88, y + 11.5, 0), None, 0.95)
    k.turned(white, [(0.1, 0), (6.5, 0), (6.5, 2.2), (4.5, 5.0), (0.1, 5.8)], 16, (62, y, 0))
    k.pipe(white, [(74, y, 0), (70, y + 15, 0)], 0.7, 6, 0.3)
    for z, m in ((-5, red), (5, teal)):
        pts = [(-56 + math.cos(t) * 8 * (1 - t / 40), y + 14 - t * 0.75, z + math.sin(t) * 5) for t in [i * 0.42 for i in range(42)]]
        k.pipe(m, pts, 0.75, 6)
    k.pipe(white, [(-56, y, 0), (-56, y + 14, 0)], 0.9, 8)
    return k.node("cruise-ship", 10.0, 0.5, 6)


def lifeguard_tower():
    # A wooden hut on stilts on the sand, in the stripes of a stick of rock.
    k = Kit()
    pink, aqua, yellow, white, pane = plaster("lg_pink", 0xF46FA0), plaster("lg_aqua", 0x4CC3C0), plaster("lg_yellow", 0xF8D24A), mat("mi_trim", 0xFBFAF6, 0.7), glass(0x40606C)
    for x in (-2.2, 2.2):
        for z in (-1.9, 1.9):
            k.box(white, (0.24, 2.2, 0.24), (x, 0, z))
    for a, b in (((-2.2, -1.9), (2.2, -1.9)), ((-2.2, 1.9), (2.2, 1.9))):
        k.pipe(white, [(a[0], 0.2, a[1]), (b[0], 2.0, b[1])], 0.07, 4)
    k.box(yellow, (6.6, 0.2, 5.6), (0.4, 2.1, 0))
    for i in range(9):
        k.box(pink if i % 2 else aqua, (0.36, 2.5, 3.2), (-1.44 + i * 0.36, 2.3, 0))
    F = facing(1.64, 0, 1, 0)
    k.box(white, (2.4, 1.2, 0.1), (0, 3.2, 0), F)
    k.poly(pane, F(-1.05, 3.3, 0.1), F(1.05, 3.3, 0.1), F(1.05, 4.3, 0.1), F(-1.05, 4.3, 0.1))
    for sgn in (-1, 1):
        k.poly(aqua, (-2.4, 4.7, sgn * 2.4), (3.0, 4.7, sgn * 2.4), (3.0, 6.1, 0), (-2.4, 6.1, 0))
        k.poly(yellow, (-2.4, 4.6, sgn * 2.4), (3.0, 4.6, sgn * 2.4), (3.0, 6.0, 0), (-2.4, 6.0, 0))
        G = facing(0, sgn * 1.62, 0, sgn)
        k.pipe(white, [G(0, 3.55, 0), G(0, 3.55, 0.12)], 0.62, 14)
        k.pipe(pink, [G(0, 3.55, 0.05), G(0, 3.55, 0.16)], 0.4, 14)
    for x, z in ((3.6, -2.7), (3.6, 0), (3.6, 2.7), (0.4, -2.7), (0.4, 2.7), (-2.8, -2.7), (-2.8, 2.7)):
        k.box(white, (0.12, 1.0, 0.12), (x, 2.3, z))
    for a, b in (((3.6, -2.7), (3.6, 2.7)), ((-2.8, -2.7), (3.6, -2.7)), ((-2.8, 2.7), (3.6, 2.7))):
        k.pipe(white, [(a[0], 3.3, a[1]), (b[0], 3.3, b[1])], 0.06, 4)
        k.pipe(white, [(a[0], 2.8, a[1]), (b[0], 2.8, b[1])], 0.04, 4)
    # The ramp down to the sand.
    k.grid(white, [[(-2.8, 2.2, -0.7), (-7.6, 0, -0.7)], [(-2.8, 2.2, 0.7), (-7.6, 0, 0.7)]])
    k.pipe(white, [(0, 6.0, 0), (0, 8.4, 0)], 0.05, 5)
    k.poly(mat("mi_flag", 0xE8322C, 0.8), (0, 8.3, 0), (0, 7.6, 0), (-1.1, 7.75, 0.1), (-1.1, 8.25, 0.1))
    return k.node("lifeguard-tower", 2.5, 0.45, 16)


def loandepot_park():
    # The ballpark: a white lozenge of plaster and glass leaning out over its plaza, the sliding roof in three leaves on tall frames.
    k = Kit()
    white, pane, steel, roof, green = plaster("park", 0xF2F1EC), glass(0x55707C), mat("mi_steel", 0xC3C8CA, 0.5, 0.3), mat("mi_parkroof", 0xE9EAE7, 0.7), mat("mi_green", 0x4F9C6A, 0.7)
    a, b = 82, 98
    ring = [(math.copysign(abs(math.cos(t)) ** 0.72, math.cos(t)), math.copysign(abs(math.sin(t)) ** 0.72, math.sin(t))) for t in [TAU * i / 40 for i in range(40)]]
    k.grid(white, [[(x * a * q, y, z * b * q) for x, z in ring] for q, y in ((0.93, 0), (0.95, 9), (0.97, 9.2), (1.02, 16), (1.03, 20))], True, 30)
    k.grid(pane, [[(x * a * q, y, z * b * q) for x, z in ring] for q, y in ((1.0, 20), (1.03, 33))], True, 30)
    k.grid(white, [[(x * a * q, y, z * b * q) for x, z in ring] for q, y in ((1.05, 33), (1.08, 34.5), (1.08, 38), (1.0, 40))], True, 30)
    for i in range(80):
        t = TAU * i / 80
        x, z = math.copysign(abs(math.cos(t)) ** 0.72, math.cos(t)), math.copysign(abs(math.sin(t)) ** 0.72, math.sin(t))
        k.pipe(white, [(x * a * 1.005, 20, z * b * 1.005), (x * a * 1.05, 33.5, z * b * 1.05)], 0.4, 4, caps=False)
    k.poly(roof, *[(x * a, 39.8, z * b) for x, z in ring])
    # The roof's leaves: shallow vaults one over another across the field.
    for z0, z1, y in ((-86, -28, 52), (-34, 34, 58), (28, 86, 52)):
        rows = []
        for i in range(13):
            t = i / 12
            rows.append([(mix(-90, 90, t), y - 12 + 12 * math.sin(math.pi * mix(0.16, 0.84, t)) - 5.6 + 6, z) for z in (z0, z1)])
        k.grid(roof, rows, False, 30)
        for z in (z0, z1):
            k.grid(steel, [[(x, yy, z) for (x, yy, _), _ in rows], [(x, yy - 3.2, z) for (x, yy, _), _ in rows]], False, 30)
        for j in range(1, 6):
            z = mix(z0, z1, j / 6)
            k.pipe(steel, [(p[0][0], p[0][1] + 0.1, z) for p in rows], 0.35, 4, caps=False)
    for sgn in (-1, 1):
        k.box(steel, (3, 4, 236), (sgn * 90, 42, 0))
        for i in range(9):
            z = mix(-114, 114, i / 8)
            k.pipe(white, [(sgn * 90, 0, z), (sgn * 90, 42, z)], 1.0, 8)
    for i in range(24):
        k.box([green, plaster("p_blue", 0x3E6FA8), plaster("p_yellow", 0xF2C94A), plaster("p_red", 0xD8453C)][i % 4], (1.0, 0.18, 14), (-88 - (i % 12) * 1.6 if i < 12 else 88 + (i % 12) * 1.6, 0.02, 0))
    return k.node("loandepot-park", 16.0, 0.5, 6)


def vizcaya():
    # The villa on the bay, 1916: stone walls, corner towers under clay tiles, an arcade between them, its terrace and stairs to the water.
    k = Kit()
    stucco, coral, tile, pane = plaster("viz", 0xE6D6B6), mat("mi_coral", 0xCDBB9C, 0.95), mat("mi_clay", 0xB4664A, 0.85), glass(0x3E4B4C)
    dark = mat("mi_dark", 0x332E28, 0.9)
    block(k, stucco, pane, oblong(-17, 16, -19, 19), 0.6, 12.4, 3.8, 5.6, (0.27, 0.24), 0.4, mat("mi_roof", 0xCFCBC0, 0.95), 0.6)
    k.box(coral, (44, 0.6, 52), (0, 0, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 15, sz * 18.4
            block(k, stucco, pane, oblong(x - 5.2, x + 5.2, z - 5.2, z + 5.2), 0.6, 17.4, 3.4, 5.6, (0.3, 0.26), 0.4, None, 0)
            k.band(coral, oblong(x - 5.2, x + 5.2, z - 5.2, z + 5.2), [(0, 11.6), (0.3, 11.8), (0.3, 12.2), (0, 12.4)])
            clay(k, tile, (x - 5.2, x + 5.2, z - 5.2, z + 5.2), 17.6, 20.8, 0.9)
    clay(k, tile, (-17, 16, -13, 13), 12.8, 16.2, 0.7)
    # The bay front's five arches.
    F = facing(16.2, 0, 1, 0)
    for i in range(5):
        s = mix(-9.2, 9.2, i / 4)
        pts = [(s - 1.5, 0.7), (s - 1.5, 4.6)] + [(s - 1.5 * math.cos(math.pi * j / 8), 4.6 + 1.5 * math.sin(math.pi * j / 8)) for j in range(1, 8)] + [(s + 1.5, 4.6), (s + 1.5, 0.7)]
        k.poly(dark, *[F(q, y, 0.12) for q, y in pts])
        for d in (-1.9, 1.9):
            k.column(coral, F, s + d, 0.5, 0.6, 6.3, 0.3, 8)
    k.box(coral, (23, 0.8, 1.2), (0, 6.3, 0.5), F)
    for i in range(24):
        k.box(coral, (0.22, 0.9, 0.22), (mix(-11, 11, i / 23), 7.1, 0.9), F)
    k.box(coral, (23, 0.2, 0.4), (0, 8.0, 0.9), F)
    for j in range(6):
        k.box(coral, (30, 0.6 - j * 0.1, 0.8), (0, 0, 6.4 + j * 0.8), F)
    return k.node("vizcaya", 6.0, 0.42, 12)


def biltmore():
    # Coral Gables' grand hotel of 1926: long wings under clay tiles, and in the middle a copy of Seville's Giralda, ninety-six metres high.
    k = Kit()
    stucco, trim, tile, pane, dark = plaster("bil", 0xE9C9A0), plaster("biltrim", 0xF3E3C6), mat("mi_clay", 0xB4664A, 0.85), glass(0x4A5358), mat("mi_dark", 0x332E28, 0.9)
    for x0, x1, z0, z1, h in ((-10, 10, -62, -14, 30), (-10, 10, 14, 62, 30), (-12, 12, -14, 14, 42), (-34, 34, -78, -60, 20), (-34, 34, 60, 78, 20)):
        block(k, stucco, pane, oblong(x0, x1, z0, z1), 0, h, 5.0, 5.0, (0.3, 0.26), 0.35, None, 0)
        k.band(trim, oblong(x0, x1, z0, z1), [(0, h - 1), (0.5, h - 0.5), (0.5, h + 0.1), (0, h + 0.1)])
        clay(k, tile, (x0, x1, z0, z1), h + 0.3, h + 5, 0.8, 1.0)
    y = 42
    for r, h in ((8.4, 26), (6.2, 11)):
        block(k, stucco, pane, oblong(-r, r, -r, r), y, y + h, 3.4, 4.3, (0.3, 0.28), 0.4, trim, 1.2)
        for sx in (-1, 1):
            for sz in (-1, 1):
                k.box(trim, (1.0, 3.4, 1.0), (sx * r, y + h + 0.6, sz * r), None, 0.3)
        y += h
    k.turned(stucco, [(4.4, y), (4.4, y + 6)], 8, turn=TAU / 16)
    for i in range(8):
        t = TAU * i / 8
        F = facing(math.cos(t) * 4.08, math.sin(t) * 4.08, math.cos(t), math.sin(t))
        k.poly(dark, F(-0.8, y + 0.8, 0.05), F(0.8, y + 0.8, 0.05), F(0.8, y + 4, 0.05), F(0, y + 4.9, 0.05), F(-0.8, y + 4, 0.05))
    k.turned(trim, [(4.4, y + 5.6), (5.0, y + 6), (5.0, y + 6.6), (3.0, y + 6.7)], 8, turn=TAU / 16)
    k.turned(tile, [(3.4, y + 6.6), (3.0, y + 8.6), (1.6, y + 10.6), (0.4, y + 11.6), (0.1, y + 16)], 12)
    F = facing(12, 0, 1, 0)
    k.box(trim, (20, 7.5, 5), (0, 0, 2.5), F)
    for s in (-7, 0, 7):
        k.poly(dark, F(s - 2, 0, 5.05), F(s + 2, 0, 5.05), F(s + 2, 4.2, 5.05), F(s, 6.0, 5.05), F(s - 2, 4.2, 5.05))
    return k.node("biltmore-hotel", 9.0, 0.45, 8)


NAMES = {"colony": "colony-hotel", "carlyle": "carlyle-hotel", "breakwater": "breakwater-hotel", "lincoln_garage": "lincoln-road-garage", "biltmore": "biltmore-hotel"}
BUILD = {NAMES.get(f.__name__, f.__name__.replace("_", "-")): f for f in (colony, carlyle, breakwater, villa_casuarina, fontainebleau, freedom_tower, miami_tower, one_thousand_museum, kaseya_center, perez_museum,
                                                                         bayside_wheel, lincoln_garage, miami_courthouse, cruise_ship, lifeguard_tower, loandepot_park, vizcaya, biltmore)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
