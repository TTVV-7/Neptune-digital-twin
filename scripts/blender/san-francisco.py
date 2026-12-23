"""San Francisco's best-known buildings for City Drive, one file each, which stand wherever a place is
built round them from the open map (src/drive-app/city/icon-places.js says where, and which mapped
buildings each takes the place of).

    ~/bl/bin/python scripts/blender/san-francisco.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its own footprint on the open map (metres, y up, +x along the heading
icon-places.js gives it, +z to the right of that), its known height, and what it's known to look like.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from vancouver import block, glass, middle, oblong, scaled, wall  # noqa: E402

SIDES = ((1, 0), (0, 1), (-1, 0), (0, -1))


def disc(F, r, d, s=0.0, y=0.0, n=20):
    return [F(s + math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n) * r, d) for i in range(n)]


def clock(k, F, r, rim, face, hand, at=0.0):
    """A clock's face on a wall, its middle on the frame's own height."""
    k.grid(rim, [disc(F, r, at), disc(F, r, at + 0.35), disc(F, r * 0.88, at + 0.35), disc(F, r * 0.88, at + 0.18)], True, 30)
    k.poly(face, *disc(F, r * 0.89, at + 0.18))
    for i in range(12):
        a = TAU * i / 12
        k.pipe(hand, [F(math.sin(a) * r * q, math.cos(a) * r * q, at + 0.24) for q in (0.66, 0.82)], r * 0.028, 4)
    k.pipe(hand, [F(0, 0, at + 0.26), F(-r * 0.3, r * 0.42, at + 0.26)], r * 0.035, 4)
    k.pipe(hand, [F(0, 0, at + 0.28), F(r * 0.45, r * 0.5, at + 0.28)], r * 0.028, 4)


def transamerica_pyramid():
    # 260 m of white quartz on a cage of leaning struts, a fin up two of its sides from the 29th
    # floor, and a hollow aluminium spire.
    k = Kit()
    quartz = mat("cast", 0xE9E5DB, 0.8)
    strut = mat("tp_strut", 0xDEDACF, 0.8)
    dark = glass(0x4A5B66)
    spire = mat("tp_spire", 0xDFE2E3, 0.45, 0.35)
    TOP = 258.0
    half = lambda y: 27.0 * (1 - y / (TOP + 3))  # noqa: E731
    lift = 13.5
    # The lobby behind the struts, and the struts: rows of leaning triangles carrying the edge.
    block(k, quartz, dark, oblong(-20, 20, -20, 20), 0, lift, 4.0, 6.6, (0.05, 0.06), 0.2, None, 0)
    for ax, az in SIDES:
        F = lambda s, y, d=0.0, ax=ax, az=az: (ax * (half(y) + d) - az * s, y, az * (half(y) + d) + ax * s)  # noqa: E731
        n = 5
        w = half(lift) * 2 / n
        for i in range(n):
            peak = -half(lift) + w * (i + 0.5)
            for foot in (-1, 1):
                k.pipe(strut, [F(peak + foot * w * 0.5 * 1.03, 0, 0.2), F(peak, lift + 0.6, -0.4)], [0.85, 0.75], 4, angle=20)
                k.pipe(strut, [F(peak + foot * w * 0.5, 0, 0.2), F(peak + foot * w * 0.42, lift + 0.6, -4.2)], [0.7, 0.6], 4, angle=20)
        # Its floors: rows of windows, fewer the higher, each band's own panels between.
        y, f = lift, 3.86
        while y < 188:
            rows = 4
            y1 = min(188.2, y + rows * f)
            bays = max(3, round((half(y) + half(y1)) / 3.4))
            at = lambda u, v, d, F=F, y=y, y1=y1: F(mix(-half(mix(y, y1, v)), half(mix(y, y1, v)), u), mix(y, y1, v), d)  # noqa: E731
            k.panels(quartz, at, bays, rows, (0.2, 0.24), 0.55, dark)
            y = y1
        # The spire: louvred, then its glass cap.
        for i in range(15):
            a, b = 188.2 + i * 3.9, 188.2 + (i + 1) * 3.9
            k.poly(spire, F(-half(a), a), F(half(a), a), F(half(b - 0.5), b - 0.5), F(-half(b - 0.5), b - 0.5))
            k.poly(dark, F(-half(b - 0.5), b - 0.5, -0.3), F(half(b - 0.5), b - 0.5, -0.3), F(half(b), b, -0.3), F(-half(b), b, -0.3))
        k.poly(mat("tp_cap", 0xF4F0D8, 0.3, 0.2), F(-half(246.7), 246.7), F(half(246.7), 246.7), F(half(TOP), TOP), F(-half(TOP), TOP))
    # The fins: the lift shaft on one side, the stairs on the other, upright where the pyramid leans away.
    for ax in (1, -1):
        out = half(112) + 0.4
        w = 4.6
        F = lambda z, y, d, ax=ax: (ax * d, y, z)  # noqa: E731
        top = 203 if ax > 0 else 196
        for z in (-w, w):
            k.poly(quartz, F(z, 112, half(112) - 0.4), F(z, 112, out), F(z, top - 5, out), F(z, top, out - 3), F(z, top, half(top) - 0.6))
        k.poly(quartz, F(-w, 112, out), F(w, 112, out), F(w, top - 5, out), F(-w, top - 5, out))
        k.poly(quartz, F(-w, top - 5, out), F(w, top - 5, out), F(w, top, out - 3), F(-w, top, out - 3))
        k.poly(quartz, F(-w, top, out - 3), F(w, top, out - 3), F(w, top, half(top) - 0.6), F(-w, top, half(top) - 0.6))
        k.poly(quartz, F(-w, 112, out), F(w, 112, out), F(w, 112, half(112) - 0.4), F(-w, 112, half(112) - 0.4))
        for z in (-w * 0.5, 0, w * 0.5):
            k.box(dark, (0.12, top - 122, 0.5), (ax * (out + 0.02), 115, z))
    return k.node("transamerica-pyramid", 6.0, 0.55, 12, True)


def coit_tower():
    # A fluted white column on Telegraph Hill, arches round its top, and a smaller ring of them over that.
    k = Kit()
    cast = mat("cast", 0xE9E3D3, 0.88)
    dark = glass(0x39444A)
    shade = mat("ct_dark", 0x4C4A45, 0.95)
    # The low building its foot stands in, and its steps.
    for i, (r, y) in enumerate(((13.2, 0.0), (12.8, 0.45), (12.4, 0.9))):
        k.box(cast, (r * 2, 1.2, r * 2), (0, y - 0.6, 0))
    base = [(9.6, -6), (9.6, 6), (6, 9.6), (-6, 9.6), (-9.6, 6), (-9.6, -6), (-6, -9.6), (6, -9.6)]
    for i, p in enumerate(base):
        F, h = wall(p, base[(i + 1) % 8], (0, 0))
        if h > 4:
            k.facade(cast, dark, F, -h, h, 1.5, 8.2, 5, 1, (0.26, 0.2), 0.5)
        else:
            k.poly(cast, F(-h, 1.5), F(h, 1.5), F(h, 8.2), F(-h, 8.2))
        k.cornice(cast, F, -h - 0.15, h + 0.15, [(0, 7.6), (0.35, 7.9), (0.35, 9.2), (-0.5, 9.2), (-0.5, 8.4)], False)
    k.poly(cast, *[(x, 8.4, z) for x, z in base])
    F = Frame((9.6, 0, 0), (0, 1), (1, 0))
    k.box(cast, (4.4, 6.6, 0.8), (0, 1.2, 0.2), F)
    k.poly(shade, F(-1.2, 1.4, 0.63), F(1.2, 1.4, 0.63), F(1.2, 5.6, 0.63), F(-1.2, 5.6, 0.63))
    # The column: 24 shallow flutes, drawing in a little as it goes up.
    n = 24
    row = lambda r, y, deep: [(math.cos(TAU * (i + j / 5) / n) * q, y, math.sin(TAU * (i + j / 5) / n) * q) for i in range(n) for j, q in ((0, r), (1, r - deep), (2.5, r - deep * 1.5), (4, r - deep))]  # noqa: E731
    k.grid(cast, [row(6.0, 8.2, 0.05), row(5.5, 9.6, 0.32), row(5.3, 30, 0.32), row(5.05, 50.4, 0.32)], True, 25)
    k.turned(cast, [(5.05, 50.2), (5.5, 50.6), (5.5, 51.4), (5.2, 51.6)], 48)
    # The look-out: an arch between each pair of flutes, open to the sky.
    m = 12
    r = 5.25
    w = math.tan(math.pi / m) * r
    for i in range(m):
        F = around(TAU * (i + 0.5) / m, r)
        k.arch(cast, F, -w, w, 51.4, 58.8, 0, w * 0.6, 56.0, 52.6, 0.9, 8, (0.16, 0.1), None, True)
        k.box(cast, (0.42, 7.4, 0.35), (w, 51.4, 0.0), F)
        k.poly(shade, F(-w * 0.62, 52.6, -1.1), F(w * 0.62, 52.6, -1.1), F(w * 0.62, 57.4, -1.1), F(-w * 0.62, 57.4, -1.1))
    k.turned(cast, [(5.35, 58.6), (5.75, 58.9), (5.75, 59.6), (4.2, 59.7)], 36)
    r = 3.7
    w = math.tan(math.pi / m) * r
    for i in range(m):
        F = around(TAU * (i + 0.5) / m, r)
        k.arch(cast, F, -w, w, 59.6, 63.0, 0, w * 0.55, 61.6, 60.2, 0.5, 6, None, shade)
    k.turned(cast, [(3.8, 62.9), (4.1, 63.1), (4.1, 63.7), (3.3, 63.8), (3.1, 64.3), (0.05, 64.5)], 30)
    return k.node("coit-tower", 5.0, 0.5, 18)


def ferry_building():
    # Two hundred metres of grey stone arches along the Embarcadero, and a clock tower after Seville's.
    k = Kit()
    stone = mat("stone", 0xC6C2B6, 0.88)
    trim = mat("granite", 0xD5D1C6, 0.85)
    dark = glass(0x44535C)
    roof = mat("fb_roof", 0x8E908C, 0.95)
    sky = mat("fb_skylight", 0xB9CDD3, 0.25, 0.2)
    shade = mat("fb_dark", 0x45423C, 0.95)
    L, D = 100.9, 23.6
    H = 15.0

    def front(F, s0, s1, n, d=0.0, tall=False):
        """n bays of an arcade under a row of windows between piers."""
        w = (s1 - s0) / n
        G = lambda s, y, e=0.0: F(s, y, e + d)  # noqa: E731
        for i in range(n):
            a = s0 + i * w
            mid = a + w / 2
            k.arch(stone, G, a, a + w, 0, 8.4, mid, w * 0.33, 5.2, 0, 1.3, 8, (0.35, 0.18), dark if i % 3 else shade)
            k.box(trim, (w * 0.62, 0.35, 0.25), (mid, 4.6, -1.15), G)
            # Upstairs: a pair of round-headed windows to a bay.
            for b in (0, 1):
                q = a + w * b / 2
                k.arch(stone, G, q, q + w / 2, 8.4, 13.4, q + w / 4, w * 0.15, 11.4, 9.5, 0.45, 5, (0.16, 0.1), dark)
            k.box(trim, (0.55, 5.0, 0.4), (a, 8.4, 0.1), G)
        k.cornice(trim, G, s0, s1, [(0, 7.9), (0.35, 8.1), (0.35, 8.6), (0, 8.75)], True)
        k.poly(stone, G(s0, 13.4), G(s1, 13.4), G(s1, 14), G(s0, 14))
        k.cornice(trim, G, s0 - 0.3, s1 + 0.3, [(0, 13.6), (0.5, 13.9), (1.0, 14.3), (1.0, 14.8), (0.1, 15.0), (0.1, 15.9), (-0.4, 15.9), (-0.4, 14.6)], True)

    west = Frame((D, 0, 0), (0, 1), (1, 0))
    east = Frame((-D, 0, 0), (0, -1), (-1, 0))
    front(west, -L, -21.7, 15)
    front(west, 21.7, L, 15)
    front(east, -L, L, 36)
    for z in (-1, 1):
        F = Frame((0, 0, z * L), (z * -1, 0), (0, z))
        front(F, -D, D, 9)
    # The middle, brought forward, with three great arches.
    P = 8.8
    k.poly(roof, (D + P, H, -21.7), (D + P, H, 21.7), (D, H, 21.7), (D, H, -21.7))
    for s in (-1, 1):
        F = Frame((D + P / 2, 0, s * 21.7), (-s, 0), (0, s))
        front(F, -P / 2, P / 2, 2)
    front(west, -21.7, -10.6, 2, P)
    front(west, 10.6, 21.7, 2, P)
    for i in (-1, 0, 1):
        G = lambda s, y, e=0.0: west(s, y, e + P)  # noqa: E731
        k.arch(stone, G, i * 7.07 - 3.53, i * 7.07 + 3.53, 0, 14, i * 7.07, 2.5, 8.6, 0, 1.6, 10, (0.45, 0.25), dark)
        for q in (-3.0, 3.0):
            k.column(trim, G, i * 7.07 + q, 0.45, 0, 12.4, 0.42, 10)
    k.cornice(trim, lambda s, y, e=0.0: west(s, y, e + P), -10.9, 10.9, [(0, 12.4), (0.9, 12.6), (1.1, 13.4), (1.5, 14.2), (1.5, 14.9), (0.1, 15.1), (0.1, 16.8), (-0.5, 16.8), (-0.5, 14.6)], True)
    # Its roofs: flat along the edges, the long hall's skylight down the middle.
    k.poly(roof, (D, H, -L), (D, H, L), (-D, H, L), (-D, H, -L))
    k.grid(roof, [[(x, y, z) for x, y in ((9.5, H), (9.5, H + 2.8), (6.5, H + 3.6))] for z in (-94, 94)], angle=15)
    k.grid(roof, [[(x, y, z) for x, y in ((-6.5, H + 3.6), (-9.5, H + 2.8), (-9.5, H))] for z in (-94, 94)], angle=15)
    k.grid(sky, [[(x, y, z) for x, y in ((6.5, H + 3.6), (0, H + 6.4), (-6.5, H + 3.6))] for z in (-94, 94)], angle=15)
    for z in (-94, 94):
        k.poly(stone, (9.5, H, z), (9.5, H + 2.8, z), (6.5, H + 3.6, z), (0, H + 6.4, z), (-6.5, H + 3.6, z), (-9.5, H + 2.8, z), (-9.5, H, z))
    for i in range(33):
        z = mix(-94, 94, i / 32)
        k.pipe(trim, [(6.6, H + 3.7, z), (0, H + 6.5, z), (-6.6, H + 3.7, z)], 0.12, 4)
    # The tower: a square shaft, a clock to each side, then three open stages and a cupola.
    cx = D + P - 7.0
    t = 5.1

    def stage(half, y0, y1, n, foot, spring, pier=0.26):
        w = 2 * half / n
        for ax, az in SIDES:
            F = Frame((cx + ax * half, 0, az * half), (-az, ax), (ax, az))
            for i in range(n):
                a = -half + i * w
                k.arch(stone, F, a, a + w, y0, y1, a + w / 2, w * (0.5 - pier), spring, foot, 0.7, 6, (0.16, 0.12), shade)
            for i in range(n + 1):
                k.box(trim, (0.36, y1 - y0, 0.36), (-half + i * w, y0, 0.08), F)

    def lip(half, y, out, tall):
        k.band(trim, [(cx + half, -half), (cx + half, half), (cx - half, half), (cx - half, -half)], [(0, y), (out, y + tall * 0.45), (out, y + tall), (-0.6, y + tall)])
        k.poly(roof, *[(cx + a * half, y + tall - 0.02, b * half) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])

    for ax, az in SIDES:
        F = Frame((cx + ax * t, 0, az * t), (-az, ax), (ax, az))
        k.poly(stone, F(-t, H), F(t, H), F(t, 45), F(-t, 45))
        for s in (-t + 0.7, t - 0.7):
            k.box(trim, (1.3, 45 - H, 0.3), (s, H, 0.08), F)
        for y in (20, 26, 32, 38):
            k.box(shade, (0.7, 2.6, 0.1), (0, y, 0.02), F)
            k.box(trim, (1.2, 0.3, 0.25), (0, y - 0.35, 0.05), F)
        k.poly(stone, F(-t, 45), F(t, 45), F(t, 53), F(-t, 53))
        clock(k, Frame((cx + ax * t, 49.2, az * t), (-az, ax), (ax, az)), 3.35, trim, mat("fb_clock", 0xF2EFE4, 0.6), shade, 0.1)
    lip(t, 44.4, 0.7, 1.0)
    lip(t, 53, 0.9, 1.1)
    stage(4.0, 54.1, 60.6, 5, 55.0, 58.6)
    lip(4.0, 60.4, 0.6, 0.8)
    stage(3.0, 61.2, 66.2, 3, 61.8, 64.4)
    lip(3.0, 66.0, 0.5, 0.7)
    k.turned(stone, [(2.4, 66.6), (2.4, 67.2), (2.0, 67.4), (2.0, 69.8), (2.35, 70.0), (2.35, 70.4), (1.9, 70.6), (1.75, 71.4), (1.2, 72.4), (0.4, 73.1), (0.1, 73.3)], 16, (cx, 0, 0))
    for i in range(8):
        F = around(TAU * (i + 0.5) / 8, 2.02, 0, cx, 0)
        k.poly(shade, F(-0.45, 67.7), F(0.45, 67.7), F(0.45, 69.4), F(-0.45, 69.4))
    k.pipe(trim, [(cx, 73, 0), (cx, 82, 0)], 0.12, 5, 0.05)
    red = mat("fb_flag", 0xB5382F, 0.8)
    k.grid(red, [[(cx + 0.2 * math.sin(i * 1.3), y, 0.1 + i * 0.75) for i in range(5)] for y in (79.6, 81.6)], angle=60)
    return k.node("ferry-building", 6.0, 0.45, 12)


def palace_of_fine_arts():
    # The rotunda by the lagoon: eight great arches between clusters of columns, urns and friezes over
    # them, a salmon dome, and the colonnades that curve away to either side.
    k = Kit()
    stone = mat("stone", 0xD2B08F, 0.9)
    column = mat("carved", 0xC08F70, 0.88)
    frieze = mat("carved", 0xD9BC9E, 0.9)
    dome = mat("copper", 0xC98B62, 0.8)
    inner = mat("pf_inside", 0xD9B592, 0.95)
    shade = mat("pf_dark", 0x8A6B55, 0.95)
    R = 18.6
    w = math.tan(math.pi / 8) * R
    for i in range(8):
        F = around(TAU * i / 8, R)
        k.arch(stone, F, -w, w, 0.6, 25.4, 0, 5.0, 14.6, 0.6, 4.6, 12, (0.7, 0.35), None, True, inner)
        # The frieze and the panels over it.
        k.cornice(frieze, F, -w - 0.4, w + 0.4, [(0, 24.6), (0.8, 25.0), (0.8, 26.6), (1.5, 27.2), (1.6, 28.0), (0.2, 28.3), (0, 28.3)], False)
        k.poly(stone, F(-w, 25.4), F(w, 25.4), F(w, 35.6), F(-w, 35.6))
        k.relief(frieze, F, -w * 0.78, w * 0.78, 29.4, 34.0, 22, 8, lambda s, y: 0.22 + 0.2 * abs(math.sin(s * 1.9 + math.sin(y * 1.7) * 0.8)) * (1 if 29.8 < y < 33.6 else 0.3))
        k.cornice(frieze, F, -w - 0.3, w + 0.3, [(0, 34.4), (0.5, 34.8), (1.0, 35.4), (1.0, 36.2), (-1.2, 36.4)], False)
    # At each corner: four columns on a tall foot, an urn-topped block over them.
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        q = R / math.cos(math.pi / 8)
        F = around(a, q)
        k.box(stone, (6.4, 2.8, 4.6), (0, 0, 0.8), F)
        for s, d in ((-2.1, 2.0), (2.1, 2.0), (-2.4, 0.0), (2.4, 0.0)):
            k.column(column, F, s, d, 2.8, 23.4, 0.92, 12)
        k.box(frieze, (6.9, 3.3, 4.9), (0, 23.4, 0.8), F)
        k.box(stone, (5.0, 1.4, 3.4), (0, 26.7, 0.7), F)
        k.turned(frieze, [(0.7, 28.1), (0.5, 28.6), (1.2, 29.8), (1.35, 30.7), (0.9, 31.2), (0.2, 31.9)], 10, (math.cos(a) * (q + 0.8), 0, math.sin(a) * (q + 0.8)))
    k.turned(dome, [(17.8, 36.0), (17.8, 37.8), (17.0, 38.0), (16.4, 40.2), (14.9, 42.8), (12.4, 45.4), (8.8, 47.6), (4.6, 48.9), (0.05, 49.4)], 48)
    k.turned(inner, [(15.6, 25), (15.4, 34), (13, 40), (9, 44.5), (4.5, 47), (0.05, 47.8)], 32)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        k.pipe(frieze, [(math.cos(a) * r, y + 0.1, math.sin(a) * r) for r, y in ((16.9, 38.2), (16.4, 40.2), (14.9, 42.8), (12.4, 45.4), (8.8, 47.6), (4.6, 48.9))], 0.35, 4)
    k.poly(stone, *[(math.cos(TAU * i / 32) * 22.5, 0.62, math.sin(TAU * i / 32) * 22.5) for i in range(32)])
    k.turned(stone, [(23.6, -0.6), (23.6, 0.2), (22.5, 0.24), (22.5, 0.62)], 32)
    # The colonnades: a double row of columns under a deep beam, round the back of the rotunda on both sides.
    C, r0, r1 = (28.0, 0.0), 72.5, 78.5
    for side in (-1, 1):
        a0, a1 = 24, 71
        n = 9
        at = lambda r, a: (C[0] - math.cos(math.radians(a)) * r, C[1] + side * math.sin(math.radians(a)) * r)  # noqa: E731
        pts = [mix(a0, a1, i / n) for i in range(n + 1)]
        section = [(r0 - 1.0, 14.6), (r0 - 1.4, 15.4), (r0 - 1.4, 17.4), (r0 - 0.4, 17.8), (r1 + 0.4, 17.8), (r1 + 1.4, 17.4), (r1 + 1.4, 15.4), (r1 + 1.0, 14.6)]
        fine = [mix(a0 - 1.0, a1 + 1.0, i / 24) for i in range(25)]
        k.grid(frieze, [[(at(r, a)[0], y, at(r, a)[1]) for r, y in section] for a in fine], angle=30)
        k.grid(shade, [[(at(r, a)[0], 14.6, at(r, a)[1]) for r in (r0 - 1.0, r1 + 1.0)] for a in fine], angle=30)
        for a in (fine[0], fine[-1]):
            k.poly(frieze, *[(at(r, a)[0], y, at(r, a)[1]) for r, y in section])
        for i, a in enumerate(pts):
            for r in (r0, r1):
                x, z = at(r, a)
                t = math.radians(a)
                F = Frame((x, 0, z), (math.sin(t), side * math.cos(t)), (-math.cos(t), side * math.sin(t)))
                k.box(stone, (2.0, 0.8, 2.0), (0, -0.4, 0), F)
                k.column(column, F, 0, 0, 0.4, 14.6, 0.78, 10)
            if i % 3 == 0:
                x, z = at((r0 + r1) / 2, a)
                t = math.radians(a)
                F = Frame((x, 0, z), (math.sin(t), side * math.cos(t)), (-math.cos(t), side * math.sin(t)))
                k.box(stone, (4.4, 4.2, 5.4), (0, 17.8, 0), F, 0.94)
                k.box(frieze, (5.0, 0.7, 6.0), (0, 21.7, 0), F)
    return k.node("palace-of-fine-arts", 7.0, 0.5, 14)


def city_hall():
    # San Francisco City Hall: two city blocks of pale granite, colonnaded fronts, and a dome taller
    # than the Capitol's, slate blue with gold.
    k = Kit()
    stone = mat("granite", 0xD3CFC4, 0.85)
    trim = mat("stone", 0xE1DDD2, 0.85)
    dark = glass(0x3F4C55)
    roof = mat("ch_roof", 0x9A9B97, 0.95)
    slate = mat("copper", 0x64757F, 0.55, 0.15)
    gold = mat("sf_gold", 0xD9B04A, 0.35, 0.65)
    X, Z, H = 40.5, 60.0, 25.5

    def face(F, h, n):
        # A rusticated ground floor, tall windows between columns or pilasters, a balustrade.
        k.facade(stone, dark, F, -h, h, 0, 6.6, n, 1, (0.28, 0.24), 0.6)
        k.cornice(trim, F, -h, h, [(0, 6.4), (0.4, 6.6), (0.4, 7.2), (0, 7.4)], False)
        k.facade(stone, dark, F, -h, h, 7.4, 20.2, n, 2, (0.26, 0.12), 0.7)
        for i in range(n + 1):
            k.box(trim, (0.95, 12.8, 0.5), (mix(-h, h, i / n), 7.4, 0.15), F, 0.95)
        k.cornice(trim, F, -h - 0.6, h + 0.6, [(0, 20.0), (0.5, 20.4), (0.5, 21.6), (1.4, 22.2), (1.5, 22.9), (0.2, 23.1), (0.2, H), (-0.5, H), (-0.5, 22.6)], False)

    for ax, az, h, far, n in ((0, 1, X, Z, 17), (0, -1, X, Z, 17), (1, 0, Z, X, 27), (-1, 0, Z, X, 27)):
        face(Frame((ax * far, 0, az * far), (-az, ax), (ax, az)), h, n)
    k.poly(roof, (X, 22.8, Z), (-X, 22.8, Z), (-X, 22.8, -Z), (X, 22.8, -Z))
    # The porticoes on Polk Street and Van Ness: six columns two storeys high, a carved pediment, steps.
    for s in (1, -1):
        F = Frame((s * (X + 5.2), 0, 0), (0, s), (s, 0))
        w = 17.5
        k.facade(stone, dark, F, -w, w, 0, 6.6, 7, 1, (0.24, 0.22), 1.0)
        k.box(trim, (w * 2 + 0.6, 0.8, 6.6), (0, 6.6, -2.6), F)
        for i in range(8):
            q = mix(-w + 1.1, w - 1.1, i / 7)
            k.column(trim, F, q, -0.7, 7.4, 20.2, 0.85, 12)
        for e in (-w, w):
            k.poly(stone, F(e, 0, 0), F(e, 0, -5.2), F(e, 6.6, -5.2), F(e, 6.6, 0))
        k.cornice(trim, F, -w - 0.5, w + 0.5, [(0, 20.2), (0.3, 20.4), (0.3, 21.6), (1.2, 22.2), (1.3, 23.0), (0, 23.1)], True)
        k.poly(stone, F(-w, 23.0, 0), F(w, 23.0, 0), F(0, 28.6, 0))
        k.relief(trim, F, -w * 0.62, w * 0.62, 23.4, 26.0, 28, 6, lambda q, y: 0.5 * max(0, 1 - abs(q) / (w * 0.66) - (y - 23.4) / 6.5) * (0.4 + abs(math.sin(q * 2.1))))
        for e in (-1, 1):
            k.box(trim, (0.1, 0.1, 0.1), (0, 0, 0), F)
            k.add(trim, [F(e * (w + 1.3), 22.8, 1.2), F(e * (w + 1.3), 23.6, 1.2), F(0, 29.6, 1.2), F(0, 28.8, 1.2), F(e * (w + 1.3), 22.8, -5.2), F(e * (w + 1.3), 23.6, -5.2), F(0, 29.6, -5.2), F(0, 28.8, -5.2)], [(0, 1, 2, 3), (1, 5, 6, 2), (0, 4, 7, 3)], 20)
        for i in range(8):
            k.box(trim, (26 + i * 0.8, 0.4, 0.7), (0, 2.8 - i * 0.4, 0.4 + i * 0.6), F)
        for i in (-1.7, 0, 1.7):
            k.poly(gold, F(i * 5 - 1.4, 2.8, 0.05), F(i * 5 + 1.4, 2.8, 0.05), F(i * 5 + 1.4, 6, 0.05), F(i * 5 - 1.4, 6, 0.05))
    # The dome's foot, its drum in a ring of columns, the dome itself and the lantern with its gold.
    block(k, stone, None, oblong(-20, 20, -20, 20), 22.6, 33, lip=1.0, roof=roof)
    k.turned(stone, [(17.8, 33), (17.8, 37.6), (18.3, 37.8), (18.3, 38.6), (14.4, 38.7)], 48)
    n = 24
    for i in range(n):
        F = around(TAU * i / n, 14.2)
        w = math.tan(math.pi / n) * 14.2
        k.arch(stone, F, -w, w, 38.6, 52.4, 0, w * 0.52, 47.6, 41, 0.6, 6, (0.25, 0.15), dark)
        k.column(trim, around(TAU * (i + 0.5) / n, 16.6), 0, 0, 38.6, 51.4, 0.62, 10)
    k.turned(trim, [(14.4, 51.4), (17.5, 51.4), (17.7, 52.2), (18.4, 52.8), (18.4, 53.6), (15.6, 53.8), (15.6, 58.2), (16.2, 58.6), (16.2, 59.2), (15.0, 59.4)], 48)
    for i in range(n):
        F = around(TAU * i / n, 15.65)
        k.box(dark, (1.7, 2.4, 0.2), (0, 54.8, 0), F)
    curve = [(15.0, 59.3), (14.8, 61.5), (14.0, 65.0), (12.4, 69.0), (10.0, 72.6), (7.2, 75.4), (4.6, 77.0)]
    k.turned(slate, curve, 48)
    for i in range(16):
        a = TAU * i / 16
        k.pipe(gold, [(math.cos(a) * (r + 0.05), y, math.sin(a) * (r + 0.05)) for r, y in curve], 0.3, 4)
        F = around(TAU * (i + 0.5) / 16, 14.0)
        k.turned(gold, [(0.9, 0), (0.7, 0.5), (0.05, 0.7)], 8, F(0, 63.2, 0.4))
    k.turned(gold, [(4.8, 76.8), (5.2, 77.2), (5.2, 78.0), (3.4, 78.1)], 24)
    for i in range(8):
        F = around(TAU * i / 8, 3.0)
        w = math.tan(math.pi / 8) * 3.0
        k.arch(trim, F, -w, w, 78, 84, 0, w * 0.6, 82.2, 78.5, 0.4, 6, None, dark)
        k.column(gold, around(TAU * (i + 0.5) / 8, 3.6), 0, 0, 78, 83.8, 0.22, 6)
    k.turned(gold, [(3.0, 83.8), (4.0, 84.0), (4.0, 84.6), (2.9, 85.0), (2.4, 86.6), (1.2, 88.2), (0.5, 89.4), (0.35, 91.2), (0.7, 91.6), (0.3, 92.4), (0.05, 94.0)], 16)
    return k.node("sf-city-hall", 7.0, 0.45, 12)


def grace_cathedral():
    # A French Gothic cathedral in bare concrete on top of Nob Hill: twin towers, a rose window, a
    # long nave with buttresses, and a thin copper spire over the crossing.
    k = Kit()
    stone = mat("cast", 0xC3BBAB, 0.9)
    trim = mat("stone", 0xD0C9BA, 0.9)
    dark = glass(0x33414F)
    rose = mat("gc_rose", 0x3F5F9A, 0.3, 0.1)
    lead = mat("gc_roof", 0x7E8788, 0.85)
    copper = mat("copper", 0x7C9C8D, 0.6, 0.1)
    bronze = mat("gc_doors", 0xB08A45, 0.45, 0.5)

    def lancet(F, s, half, y0, spring, y1, s0, s1, foot, deep=0.7):
        k.arch(stone, F, s0, s1, y0, y1, s, half, spring, foot, deep, 8, (0.22, 0.16), dark, rise=1.7)

    # The nave: from the towers back to the crossing, side aisles below, tall windows above.
    x0, x1 = -14.0, 34.0
    n = 7
    for s in (-1, 1):
        F = Frame(((x0 + x1) / 2, 0, s * 13.2), (-s, 0), (0, s))
        U = Frame(((x0 + x1) / 2, 0, s * 7.4), (-s, 0), (0, s))
        h = (x1 - x0) / 2
        w = 2 * h / n
        for i in range(n):
            a = -h + i * w
            lancet(F, a + w / 2, 1.35, 0, 7.0, 11.6, a, a + w, 3.0)
            lancet(U, a + w / 2, 1.5, 13.6, 20.8, 25.4, a, a + w, 15.0)
        for i in range(n + 1):
            q = -h + i * w
            k.box(trim, (1.1, 14.6, 2.2), (q, 0, 0.9), F, 0.72)
            k.box(trim, (0.9, 27.4, 0.9), (q, 0, 0.2), U, 0.9)
            k.pipe(stone, [F(q, 13.4, 0.4), F(q, 16.6, -2.6), U(q, 18.6, 0.2)], 0.42, 4)
        k.poly(lead, F(-h, 11.6), F(h, 11.6), U(h, 14.2), U(-h, 14.2))
        k.cornice(trim, U, -h, h, [(0, 25.0), (0.5, 25.3), (0.5, 26.6), (-0.3, 26.6)], False)
        k.cornice(trim, F, -h, h, [(0, 11.2), (0.4, 11.5), (0.4, 12.6), (-0.3, 12.6)], False)
    k.grid(lead, [[(x, 25.8, -7.6), (x, 34.2, 0), (x, 25.8, 7.6)] for x in (-38, 38)], angle=15)
    hip = [(-38, 7.8), (-44.3, 4.6), (-47, 0), (-44.3, -4.6), (-38, -7.8)]
    for a, b in zip(hip, hip[1:]):
        k.poly(lead, (a[0], 25.8, a[1]), (-38, 34.2, 0), (b[0], 25.8, b[1]))
    # The transepts and the choir.
    for s in (-1, 1):
        F = Frame((-13, 0, s * 22.0), (-s, 0), (0, s))
        k.arch(stone, F, -5.4, 5.4, 0, 26, 0, 2.6, 15.0, 6.0, 0.8, 10, (0.4, 0.3), dark, rise=1.5)
        k.poly(stone, F(-5.4, 26), F(5.4, 26), F(0, 33))
        for q in (-5.4, 5.4):
            k.box(trim, (1.5, 28, 1.6), (q, 0, 0.1), F, 0.75)
            G = Frame((-13 + (-s) * q, 0, s * 15.5), (0, 1), (math.copysign(1, -s * q), 0))
            k.poly(stone, G(-6.5, 0), G(6.5, 0), G(6.5, 26), G(-6.5, 26))
        k.grid(lead, [[(-13 - 5.7, 25.8, z), (-13, 33.4, z), (-13 + 5.7, 25.8, z)] for z in (0, s * 22.2)], angle=15)
    apse = [(-18.4, 7.4), (-38, 7.4), (-44, 4.4), (-46.6, 0), (-44, -4.4), (-38, -7.4), (-18.4, -7.4)]
    for p, q in zip(apse, apse[1:]):
        F, h = wall(p, q, (-30, 0))
        m = max(1, round(h / 3))
        for i in range(m):
            a, b = mix(-h, h, i / m), mix(-h, h, (i + 1) / m)
            lancet(F, (a + b) / 2, min(1.3, (b - a) * 0.3), 0, 18, 25.8, a, b, 8)
        for e in (-h, h):
            k.box(trim, (1.0, 25, 1.8), (e, 0, 0.6), F, 0.7)
    # The west front: rose window over gold doors, between the towers.
    F = Frame((41, 0, 0), (0, 1), (1, 0))
    k.arch(stone, F, -5.6, 5.6, 0, 14, 0, 3.0, 6.6, 0, 2.2, 12, (0.8, 0.5), bronze, rise=1.5)
    k.poly(stone, F(-5.6, 14), F(5.6, 14), F(5.6, 33), F(-5.6, 33))
    k.grid(trim, [disc(F, r, d, 0, 22, 28) for r, d in ((4.7, 0), (4.7, 0.6), (3.9, 0.6), (3.9, 0.1))], True, 25)
    k.poly(rose, *disc(F, 3.95, 0.12, 0, 22, 28))
    for i in range(12):
        a = TAU * i / 12
        k.pipe(trim, [F(math.cos(a) * 1.0, 22 + math.sin(a) * 1.0, 0.25), F(math.cos(a) * 3.9, 22 + math.sin(a) * 3.9, 0.25)], 0.13, 4)
    k.grid(trim, [disc(F, r, d, 0, 22, 16) for r, d in ((1.15, 0.12), (1.15, 0.4), (0.85, 0.4), (0.85, 0.12))], True, 25)
    k.poly(stone, F(-5.6, 33, 0), F(5.6, 33, 0), F(0, 39.6, 0))
    k.box(trim, (0.3, 3.4, 0.3), (0, 39.4, -0.2), F)
    k.box(trim, (1.7, 0.3, 0.3), (0, 41.4, -0.2), F)
    for s in (-1, 1):
        cx, cz, h = 41.6, s * 10.6, 5.0
        for ax, az in SIDES:
            G = Frame((cx + ax * h, 0, cz + az * h), (-az, ax), (ax, az))
            k.arch(stone, G, -h, h, 0, 14, 0, 1.7 if ax > 0 else 1.1, 6.4, 0 if ax > 0 else 3, 1.2, 8, (0.4, 0.3), bronze if ax > 0 else dark, rise=1.6)
            for y0, y1, foot, spring, half in ((14, 27, 16.5, 22.6, 1.0), (27, 46, 29.5, 40.5, 1.15)):
                for a, b in ((-h, 0), (0, h)):
                    k.arch(stone, G, a, b, y0, y1, (a + b) / 2, half, spring, foot, 0.8, 6, (0.24, 0.2), dark, rise=1.7)
            for y in (14, 27):
                k.cornice(trim, G, -h - 0.4, h + 0.4, [(0, y - 0.4), (0.4, y), (0.4, y + 0.5), (0, y + 0.8)], False)
            for e in (-h + 0.4, h - 0.4):
                k.box(trim, (1.7, 47, 1.7), (e, 0, 0.1), G, 0.72)
            k.cornice(trim, G, -h - 0.3, h + 0.3, [(0, 45.6), (0.6, 46), (0.6, 47.6), (-0.4, 47.6), (-0.4, 46.2)], False)
            for i in range(5):
                k.box(trim, (0.9, 1.5, 0.5), (mix(-h + 0.5, h - 0.5, i / 4), 47.4, 0.1), G, 0.6)
        k.poly(lead, *[(cx + a * h, 46.4, cz + b * h) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
        for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            k.turned(trim, [(0.95, 46.5), (0.85, 49.2), (1.05, 49.4), (0.05, 53.2)], 8, (cx + a * (h - 0.3), 0, cz + b * (h - 0.3)))
    # The flèche.
    k.turned(copper, [(2.0, 32), (1.8, 37), (2.2, 37.3), (1.5, 38), (1.4, 44), (1.8, 44.4), (1.1, 45.2), (0.08, 72)], 8, (-13, 0, 0))
    k.box(copper, (0.22, 3.4, 0.22), (-13, 71.6, 0))
    k.box(copper, (0.22, 0.22, 1.7), (-13, 73.5, 0))
    for i in range(9):
        k.box(trim, (0.7, 0.35, 18 + i * 1.1), (46.6 + i * 0.65, 2.9 - i * 0.35, 0))
    return k.node("grace-cathedral", 6.0, 0.45, 12)


def saints_peter_and_paul():
    # North Beach's white church on Washington Square, its two lacy spires.
    k = Kit()
    white = mat("cast", 0xEDE8DB, 0.88)
    trim = mat("stone", 0xF4F0E5, 0.85)
    dark = glass(0x46555F)
    rose = mat("pp_rose", 0x5B6E9A, 0.3, 0.1)
    door = mat("pp_door", 0x6B4A33, 0.8)
    roof = mat("pp_roof", 0xA0785F, 0.9)
    hall = mat("pp_hall", 0xE0D8C6, 0.9)

    x0, x1 = -23.5, 20.0
    for s in (-1, 1):
        F = Frame(((x0 + x1) / 2, 0, s * 12.0), (-s, 0), (0, s))
        U = Frame(((x0 + x1) / 2, 0, s * 7.2), (-s, 0), (0, s))
        h, n = (x1 - x0) / 2, 7
        w = 2 * h / n
        for i in range(n):
            a = -h + i * w
            k.arch(white, F, a, a + w, 0, 11, a + w / 2, 1.1, 7.0, 3.0, 0.5, 8, (0.22, 0.14), dark)
            k.arch(white, U, a, a + w, 12.6, 20, a + w / 2, 1.0, 17.2, 14.2, 0.5, 8, (0.22, 0.14), dark)
            k.box(trim, (0.8, 11.6, 0.8), (a, 0, 0.2), F, 0.85)
        k.poly(roof, F(-h, 11), F(h, 11), U(h, 12.8), U(-h, 12.8))
        k.cornice(trim, U, -h, h, [(0, 19.4), (0.4, 19.7), (0.4, 20.6), (0, 20.6)], False)
        k.cornice(trim, F, -h, h, [(0, 10.6), (0.35, 10.9), (0.35, 11.6), (-0.2, 11.6)], False)
    k.grid(roof, [[(x, 20.2, -7.5), (x, 26.0, 0), (x, 20.2, 7.5)] for x in (x0, x1 + 1)], angle=15)
    k.poly(white, (x0, 0, -12), (x0, 0, 12), (x0, 11, 12), (x0, 12.8, 7.2), (x0, 20.2, 7.2), (x0, 26, 0), (x0, 20.2, -7.2), (x0, 12.8, -7.2), (x0, 11, -12))
    # The front: three doors, a big round-headed gallery, the rose window, a gable.
    F = Frame((22.6, 0, 0), (0, 1), (1, 0))
    k.arch(white, F, -5.4, 5.4, 1.4, 12.4, 0, 2.4, 6.6, 1.4, 1.6, 12, (0.7, 0.35), door)
    k.poly(white, F(-5.4, 12.4), F(5.4, 12.4), F(5.4, 24.6), F(-5.4, 24.6))
    k.grid(trim, [disc(F, r, d, 0, 18.4, 24) for r, d in ((3.7, 0), (3.7, 0.5), (3.0, 0.5), (3.0, 0.1))], True, 25)
    k.poly(rose, *disc(F, 3.05, 0.12, 0, 18.4, 24))
    for i in range(10):
        a = TAU * i / 10
        k.pipe(trim, [F(math.cos(a) * 0.7, 18.4 + math.sin(a) * 0.7, 0.22), F(math.cos(a) * 3.0, 18.4 + math.sin(a) * 3.0, 0.22)], 0.11, 4)
    k.poly(white, F(-5.4, 24.6), F(5.4, 24.6), F(0, 31.0))
    for y in (12.4, 24.4):
        k.cornice(trim, F, -5.4, 5.4, [(0, y - 0.4), (0.45, y), (0.45, y + 0.5), (0, y + 0.7)], False)
    for i in range(9):
        a = mix(-4.6, 4.6, i / 8)
        k.column(trim, F, a, 0.3, 13.0, 14.9, 0.13, 6)
    for s in (-1, 1):
        cx, cz, h = 21.6, s * 8.9, 3.5
        for ax, az in SIDES:
            G = Frame((cx + ax * h, 0, cz + az * h), (-az, ax), (ax, az))
            if ax > 0:
                k.arch(white, G, -h, h, 1.4, 12.4, 0, 1.4, 6.0, 1.4, 1.0, 10, (0.45, 0.25), door)
            else:
                k.poly(white, G(-h, 0), G(h, 0), G(h, 12.4), G(-h, 12.4))
            k.arch(white, G, -h, h, 12.4, 24.4, 0, 1.0, 20.4, 15, 0.5, 8, (0.28, 0.18), dark)
            for a, b in ((-h, 0), (0, h)):
                k.arch(white, G, a, b, 24.4, 36.0, (a + b) / 2, 0.85, 32.4, 27.0, 0.7, 8, (0.22, 0.16), dark)
            for y in (12.4, 24.4, 35.6):
                k.cornice(trim, G, -h - 0.4, h + 0.4, [(0, y - 0.4), (0.45, y), (0.45, y + 0.6), (0, y + 0.8)], False)
            for e in (-h, h):
                k.box(trim, (0.9, 36, 0.9), (e, 0, 0.0), G, 0.9)
        # The spire: an eight-sided lantern with pinnacles at its foot, then the needle with its crockets.
        for i in range(8):
            G = around(TAU * i / 8, 2.7, 0, cx, cz)
            w = math.tan(math.pi / 8) * 2.7
            k.arch(white, G, -w, w, 36.0, 42.0, 0, w * 0.55, 39.8, 37.0, 0.5, 6, (0.12, 0.1), dark)
        k.turned(trim, [(2.95, 41.8), (3.2, 42.1), (3.2, 42.6), (2.6, 42.8)], 8, (cx, 0, cz), turn=TAU / 16)
        k.turned(white, [(2.7, 42.6), (1.55, 49.6), (0.12, 57.6)], 8, (cx, 0, cz), turn=TAU / 16, angle=20)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            for j in range(7):
                y = 43.6 + j * 1.9
                r = mix(2.75, 0.2, (y - 42.6) / 15) + 0.1
                k.box(trim, (0.3, 0.55, 0.3), (cx + math.cos(a) * r, y, cz + math.sin(a) * r), None, 0.4)
        for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            k.turned(trim, [(0.55, 36), (0.5, 39.4), (0.68, 39.6), (0.05, 43.0)], 8, (cx + a * (h - 0.35), 0, cz + b * (h - 0.35)))
        k.box(trim, (0.16, 2.0, 0.16), (cx, 57.4, cz))
        k.box(trim, (0.16, 0.16, 1.0), (cx, 58.5, cz))
    for i in range(7):
        k.box(trim, (0.55, 0.22, 25 + i * 0.6), (23.2 + i * 0.5, 1.2 - i * 0.2, 0))
    return k.node("saints-peter-and-paul", 5.0, 0.5, 14)


def salesforce_tower():
    # 326 m of glass in white metal bands, its corners rounded, drawing in to an open crown.
    k = Kit()
    white = mat("sf_bands", 0xDCE1E2, 0.45, 0.3)
    pane = mat("glass_salesforce", 0x7E9FB4, 0.1, 0.55)
    dark = glass(0x54707F)
    H, n = 326.0, 48

    def half(y):
        t = y / H
        return 25.5 - 1.2 * t - 9.6 * max(0.0, (t - 0.28) / 0.72) ** 2.1

    def plan(r, soft):
        out = []
        for i in range(n):
            a = TAU * i / n
            c, s = math.cos(a), math.sin(a)
            q = 2 / soft
            out.append((math.copysign(abs(c) ** q, c) * r, math.copysign(abs(s) ** q, s) * r))
        return out

    ring = lambda y, d=0.0: [(x, y, z) for x, z in plan(half(y) + d, mix(5.0, 3.6, y / H))]  # noqa: E731
    k.grid(dark, [ring(0, -2.4), ring(9, -2.4)], True, 30)
    for i in range(16):
        x, _, z = ring(0, -0.6)[i * 3]
        k.pipe(white, [(x, 0, z), (x, 9.2, z)], 0.7, 8)
    floors = 62
    top = 291.0
    for f in range(floors):
        y0, y1 = mix(9, top, f / floors), mix(9, top, (f + 1) / floors)
        k.grid(pane, [ring(y0 + 0.9, 0), ring(y1, 0)], True, 40)
        k.grid(white, [ring(y0, 0), ring(y0, 0.5), ring(y0 + 0.9, 0.42), ring(y0 + 0.9, 0)], True, 25)
    # Upright fins, and the crown: the same bands with the sky between them.
    for i in range(n):
        k.pipe(white, [ring(mix(9, H - 2, j / 14), 0.2)[i] for j in range(15)], 0.2, 4)
    for f in range(9):
        y0 = mix(top, H - 1.5, f / 8)
        k.grid(white, [ring(y0, -0.3), ring(y0, 0.5), ring(y0 + 1.1, 0.42), ring(y0 + 1.1, -0.3)], True, 25)
    k.grid(pane, [ring(top + 0.5, -3.0), ring(H - 7, -3.2)], True, 40)
    k.poly(white, *ring(H - 7, -3.2))
    return k.node("salesforce-tower", 3.0, 0.65, 8, True)


def sutro_tower():
    # Three red and white legs, pinched at the waist, trussed together, with masts on top.
    k = Kit()
    red = mat("st_red", 0xC4472E, 0.6, 0.1)
    white = mat("st_white", 0xE9E6DE, 0.6, 0.1)
    # How far each leg stands from the middle, by its height.
    rows = [(0, 26.5), (57, 20.0), (120, 14.0), (172, 11.2), (200, 12.6), (232, 17.6)]

    def reach(y):
        for (y0, r0), (y1, r1) in zip(rows, rows[1:]):
            if y <= y1:
                return mix(r0, r1, (y - y0) / (y1 - y0))
        return rows[-1][1]

    legs = [math.pi, math.pi + TAU / 3, math.pi - TAU / 3]
    at = lambda a, y, d=0.0: (math.cos(a) * (reach(y) + d), y, math.sin(a) * (reach(y) + d))  # noqa: E731
    paint = lambda y: red if int(y // 33) % 2 == 0 else white  # noqa: E731
    step = 11.0
    for a in legs:
        side = (-math.sin(a), math.cos(a))
        corner = lambda y, u, v, a=a, side=side: tuple(p + q for p, q in zip(at(a, y, v * 1.9), (side[0] * u * 1.9, 0, side[1] * u * 1.9)))  # noqa: E731
        y = 0.0
        while y < 231.9:
            y1 = min(232.0, y + step)
            m = paint(y)
            quad = ((-1, -1), (1, -1), (1, 1), (-1, 1))
            for i, (u, v) in enumerate(quad):
                p, q = quad[(i + 1) % 4]
                k.pipe(m, [corner(y, u, v), corner(y1, u, v)], 0.42, 4, angle=20, caps=False)
                k.pipe(m, [corner(y, u, v), corner(y1, p, q)], 0.16, 3, angle=20, caps=False)
                k.pipe(m, [corner(y1, u, v), corner(y1, p, q)], 0.18, 3, angle=20, caps=False)
            y = y1
        # Its mast.
        for i, (y0, y1, r) in enumerate(((232, 252, 0.95), (252, 270, 0.8), (270, 286, 0.6), (286, 298, 0.3))):
            k.pipe(white if i % 2 else red, [at(a, y0), (at(a, 232)[0], y1, at(a, 232)[2])], r, 6)
        k.box(white, (8, 4.5, 8), (at(a, 0, 1)[0], 0, at(a, 0, 1)[2]))
    # The trusses that tie them, one under another.
    for y, tall in ((57, 6), (120, 6), (172, 5), (200, 5), (229, 6)):
        for i in range(3):
            a, b = legs[i], legs[(i + 1) % 3]
            m = paint(y)
            P, Q = at(a, y), at(b, y)
            lift = lambda t, d: tuple(mix(p, q, t) for p, q in zip(P, Q))[:1] + (y + d,) + (mix(P[2], Q[2], t),)  # noqa: E731
            for d in (0, tall):
                k.pipe(m, [lift(0, d), lift(1, d)], 0.4, 4, angle=20)
            for j in range(6):
                k.pipe(m, [lift(j / 6, 0), lift((j + 0.5) / 6, tall), lift((j + 1) / 6, 0)], 0.2, 3, angle=20)
    return k.node("sutro-tower", 3.0, 0.7, 8, False)


def dragon_gate():
    # Chinatown's gate over Grant Avenue: three passages between stone piers, three tiers of green
    # tiles with turned-up corners, dragons along the ridge, lions at its feet.
    k = Kit()
    stone = mat("stone", 0xD6CDBA, 0.88)
    tile_ = mat("dg_tile", 0x2E7A5C, 0.45)
    under = mat("dg_red", 0xA8322A, 0.7)
    gold = mat("dg_gold", 0xE0B044, 0.4, 0.5)
    green = mat("dg_paint", 0x2F6E63, 0.6)
    lion = mat("dg_lion", 0x9A968C, 0.9)
    # (Its middle passage is for cars: 7.4 m wide and 5 m high.)
    piers = [(-7.7, 0.9), (-4.35, 1.1), (4.35, 1.1), (7.7, 0.9)]
    F = Frame((0, 0, 0), (0, 1), (1, 0))
    for s, w in piers:
        k.box(stone, (w * 1.35, 0.9, 1.9), (s, -0.3, 0), F)
        k.box(stone, (w, 5.7, 1.3), (s, 0.4, 0), F, 0.96)

    def eave(s0, s1, y, deep, rise, up=0.55, n=14):
        """A tiled roof along the gate: hipped, its eaves curling up at the corners, rows of round tiles."""
        mid, half = (s0 + s1) / 2, (s1 - s0) / 2
        over = 0.55
        curl = lambda t: up * abs(t) ** 4  # noqa: E731
        for d in (1, -1):
            rows = []
            for q in (0.0, 0.35, 0.7, 1.0):
                # (Steep at the ridge, flatter at the eave.)
                h = rise * (1 - q) ** 1.5
                rows.append([F(mid + t * mix(half - rise * 0.35, half + over, q), y + h + curl(t) * q, d * (0.12 + (deep + over) * q)) for t in [mix(-1, 1, i / n) for i in range(n + 1)]])
            k.grid(tile_, rows, angle=40)
            k.grid(gold, [rows[-1], [(x, yy - 0.16, z) for x, yy, z in rows[-1]]], angle=40)
            k.grid(under, [[(x, yy - 0.16, z) for x, yy, z in rows[-1]], [F(mid + mix(-1, 1, i / n) * half, y - 0.1, d * deep * 0.5) for i in range(n + 1)]], angle=40)
            m = round(half * 2 / 0.34)
            for i in range(m + 1):
                t = mix(-1, 1, i / m)
                k.pipe(tile_, [F(mid + t * mix(half - rise * 0.35, half + over, q), y + rise * (1 - q) ** 1.5 + curl(t) * q + 0.03, d * (0.12 + (deep + over) * q)) for q in (0.05, 0.4, 0.72, 1.0)], 0.075, 4, angle=80, caps=False)
        for t in (-1, 1):
            k.poly(tile_, F(mid + t * (half - rise * 0.35), y + rise, 0.12), F(mid + t * (half - rise * 0.35), y + rise, -0.12), F(mid + t * (half + over), y + up, -(deep + over + 0.12)), F(mid + t * (half + over), y + up, deep + over + 0.12))
        k.pipe(tile_, [F(mid + mix(-1, 1, i / 8) * (half - rise * 0.35 - 0.1), y + rise + 0.08 + 0.14 * abs(mix(-1, 1, i / 8)) ** 3, 0) for i in range(9)], 0.14, 6)

    # Beams, painted, and the brackets under each roof.
    def beam(s0, s1, y, tall):
        k.box(green, (s1 - s0, tall, 1.0), ((s0 + s1) / 2, y, 0), F)
        for d in (0.52, -0.52):
            k.box(gold, (s1 - s0, 0.09, 0.06), ((s0 + s1) / 2, y + tall - 0.12, d), F)
            k.box(gold, (s1 - s0, 0.09, 0.06), ((s0 + s1) / 2, y + 0.04, d), F)
        m = max(2, round((s1 - s0) / 0.55))
        for i in range(m):
            k.box(under, (0.26, 0.4, 1.7), (mix(s0, s1, (i + 0.5) / m), y + tall, 0), F, 0.75)

    for s0, s1 in ((-8.3, -3.9), (3.9, 8.3)):
        beam(s0, s1, 4.7, 0.9)
        eave(s0, s1, 6.05, 0.9, 1.0)
    beam(-4.9, 4.9, 5.2, 1.5)
    for d in (0.53, -0.53):
        k.box(gold, (3.6, 0.95, 0.05), (0, 5.5, d), F)
        for i in range(4):
            k.box(under, (0.45, 0.6, 0.05), (mix(-1.3, 1.3, i / 3), 5.68, d + math.copysign(0.04, d)), F)
    eave(-5.4, 5.4, 7.1, 1.2, 1.5, 0.75, 18)
    # The dragons along the top, chasing a pearl.
    k.ball(gold, 0.3, (0, 9.25, 0))
    for s in (-1, 1):
        n = 26
        body = [(0, 8.92 + 0.3 * math.sin(i / n * TAU * 1.75 + 1.2) - 0.1 * i / n, s * (0.75 + i / n * 4.0)) for i in range(n + 1)]
        k.pipe(gold, body, [0.17 * (1 - 0.8 * (i / n) ** 2) for i in range(n + 1)], 6)
        k.ball(gold, 0.24, (0, 9.24, s * 0.66), (0.75, 0.8, 1.3))
        for e in (-0.1, 0.1):
            k.pipe(gold, [(e, 9.38, s * 0.8), (e * 2.4, 9.78, s * 1.15)], 0.045, 4, 0.012)
        for i in range(3, n - 2, 2):
            x, y, z = body[i]
            k.box(under, (0.03, 0.2, 0.13), (x, y + 0.08, z), None, 0.3)
    # The lions.
    for s in (-1, 1):
        z = s * 9.3
        k.box(stone, (1.5, 1.1, 1.0), (0.6, -0.1, z))
        k.ball(lion, 0.42, (0.35, 1.45, z), (1.0, 1.0, 0.8))
        k.ball(lion, 0.36, (0.75, 1.75, z), (0.8, 1.2, 0.85))
        k.ball(lion, 0.36, (0.95, 2.25, z), (0.95, 0.95, 0.95))
        k.ball(lion, 0.17, (1.25, 2.15, z), (1.1, 0.8, 1.1))
        for e in (-0.18, 0.18):
            k.pipe(lion, [(0.95, 1.7, z + e), (1.05, 1.05, z + e)], 0.12, 6)
    return k.node("dragon-gate", 2.5, 0.45, 18)


def sentinel_building():
    # Kearny and Columbus's narrow point: seven storeys of white tile clad in green copper bays, a
    # little dome on its sharp corner. (Its +x is north, +z east.)
    k = Kit()
    copper = mat("copper", 0x6F9F88, 0.6, 0.1)
    deep = mat("copper", 0x55826E, 0.6, 0.1)
    tile_ = mat("sb_tile", 0xE9E6DA, 0.6)
    dark = glass(0x40505A)
    roof = mat("sb_roof", 0x8F8D86, 0.95)
    maroon = mat("sb_shop", 0x4B2E2A, 0.7)
    # Its corners: Kearny Street's side, Columbus Avenue's, and the party wall at the back.
    ring = [(6.4, -6.5), (-7.1, -4.6), (-4.1, 11.0), (7.4, -2.4)]
    c = middle(ring)
    p = (7.3, 0, -4.8)
    for i, blank in ((0, False), (1, True), (2, False)):
        F, h = wall(ring[i], ring[i + 1], c)
        if blank:
            k.poly(tile_, F(-h, 0), F(h, 0), F(h, 26.2), F(-h, 26.2))
            continue
        n = max(1, round(2 * h / 3.2))
        k.facade(maroon, dark, F, -h, h, 0, 4.2, n, 1, (0.1, 0.14), 0.4)
        k.facade(tile_, dark, F, -h, h, 5.0, 23.8, n * 2, 6, (0.24, 0.2), 0.35)
        # The bays: three-sided, copper, right up the front.
        for j in range(0, n, 2):
            m = mix(-h, h, (j + 0.5 + (n % 2 == 0) * 0.5) / n)
            q = [(m - 1.5, 0.0), (m - 0.85, 0.9), (m + 0.85, 0.9), (m + 1.5, 0.0)]
            for (s0, d0), (s1, d1) in zip(q, q[1:]):
                G = lambda s, y, d=0.0, s0=s0, d0=d0, s1=s1, d1=d1: F(mix(s0, s1, s), y, mix(d0, d1, s) + d)  # noqa: E731
                k.panels(copper, lambda u, v, d, G=G: G(u, mix(5.0, 23.8, v), d), 1, 6, (0.14, 0.2), 0.12, dark)
                for f in range(6):
                    k.poly(deep, G(0.12, 5.1 + f * 3.133, 0.03), G(0.88, 5.1 + f * 3.133, 0.03), G(0.88, 5.55 + f * 3.133, 0.03), G(0.12, 5.55 + f * 3.133, 0.03))
            k.poly(copper, *[F(s, 5.0, d) for s, d in q])
        # (Mouldings stop at the turret, and at the party wall.)
        e = 0.0
        k.cornice(copper, F, -h - e, h + e, [(0, 3.9), (0.5, 4.2), (0.5, 4.8), (0, 5.0)])
        k.cornice(copper, F, -h - e, h + e, [(0, 23.4), (0.4, 23.8), (0.5, 24.6), (1.5, 25.2), (1.6, 26.0), (0.2, 26.2), (0.2, 26.9), (-0.4, 26.9), (-0.4, 25.0)])
        for j in range(round(h * 1.6)):
            k.box(copper, (0.3, 0.6, 0.9), (mix(-h, h, (j + 0.5) / round(h * 1.6)), 24.6, 0.6), F)
    k.poly(roof, *[(x, 25.6, z) for x, z in ring])
    # The round corner at the point, and its dome.
    k.turned(maroon, [(2.2, 0), (2.2, 4.2)], 16, p)
    for f in range(6):
        y = 5.0 + f * 3.133
        for i in range(9):
            G = around(TAU * i / 9, 2.3, 0, p[0], p[2])
            w = math.tan(math.pi / 9) * 2.3
            k.facade(copper, dark, G, -w, w, y, y + 3.14, 1, 1, (0.16, 0.2), 0.12)
    k.turned(copper, [(2.2, 4.2), (2.8, 4.3), (2.8, 4.9), (2.3, 5.0)], 18, p)
    k.turned(copper, [(2.3, 23.6), (2.8, 24.0), (3.5, 25.2), (3.5, 26.0), (2.6, 26.3), (2.6, 27.4), (2.9, 27.6), (2.75, 28.6), (2.15, 29.8), (1.15, 30.7), (0.35, 31.2), (0.22, 32.4), (0.05, 33.4)], 18, p)
    return k.node("sentinel-building", 4.0, 0.45, 18)


BUILD = {f.__name__.replace("_", "-"): f for f in (transamerica_pyramid, coit_tower, ferry_building, palace_of_fine_arts, grace_cathedral, saints_peter_and_paul, salesforce_tower, sutro_tower, dragon_gate, sentinel_building)}
BUILD["sf-city-hall"] = city_hall

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
