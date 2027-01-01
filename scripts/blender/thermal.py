"""The Burrard Thermal station on Port Moody Arm ( 1962, shut in 2016 ): six boilers in open steel frames in two rows of three, each with its
stack and a grey hood towards the water, the long turbine hall behind them. Its plan is from OpenStreetMap and its heights from the public
lidar; the photo was only looked at. python thermal.py OUT id [preview]. x runs north-east along the row, +z is the water's side; y 0 is its yard."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from glasstower import Even, Skin, beam, curtain, gravel, lid, parapet, plain, right, slab, wrap  # noqa: E402
from lib import export, join, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from wharves import sheets  # noqa: E402

UNITS = (-79.0, -54.5, -28.7, 27.4, 52.9, 79.7)
TOPS = (47.5, 47.8, 47.6, 47.4, 48.4, 47.2)


def works(name):
    """What's inside a boiler's frame, seen from outside: its cased walls, pipes and drums in the shade, storey by storey. 20 m by 32 m."""
    rnd = np.random.default_rng(11)
    H, W = 512, 320
    c = np.ones((H, W, 3)) * rgb(0x2c3230)
    y, x = np.mgrid[0:H, 0:W]
    for row in range(5):
        a, b = row * H // 5, (row + 1) * H // 5
        at = 6
        while at < W - 30:
            w, tone = int(rnd.integers(26, 86)), [0x8b8472, 0x9aa09c, 0x6d7672, 0xa39a83, 0xb9bdb9, 0x59655f][int(rnd.integers(0, 6))]
            if rnd.random() < 0.82:
                t, d = a + int(rnd.integers(8, 34)), b - int(rnd.integers(6, 26))
                c[t:d, at:min(W, at + w)] = rgb(tone) * rnd.uniform(0.62, 0.95)
                c[t:d, at:at + 2] *= 0.5
                c[(t + d) // 2:(t + d) // 2 + 2, at:min(W, at + w)] *= 0.6
            at += w + int(rnd.integers(4, 16))
        for _ in range(5):                          # pipes, across and up
            q, tone = int(rnd.integers(a + 4, b - 6)), rgb([0xb7a27a, 0xc4c8c6, 0x9c6a4c, 0x5f7f70][int(rnd.integers(0, 4))])
            p0, p1 = sorted(rnd.integers(0, W, 2))
            c[q:q + 4, p0:p1] = tone
            c[q + 3:q + 5, p0:p1] *= 0.55
        for _ in range(4):
            q, tone = int(rnd.integers(4, W - 8)), rgb([0xb7a27a, 0xc9ccca, 0x9c6a4c][int(rnd.integers(0, 3))])
            c[a:b, q:q + 5] = tone
            c[a:b, q + 4:q + 6] *= 0.5
        c[b - 5:b] = rgb(0x6f8a7e)
        c[b - 9:b - 5] *= 0.4
    c *= (0.9 + 0.12 * noise((H, W), 40, 40, rnd))[..., None]
    return picture(name, np.clip(c, 0, 1), 0.8)


def switch(name):
    """The low house in front: a white frame round dark blue panels, white doors. 12 m by 4.6 m."""
    y, x = np.mgrid[0:128, 0:384]
    c = np.ones((128, 384, 3)) * rgb(0x4d5664)
    c[:, (x[0] % 128) < 6] = rgb(0xdcdeda)
    c[(y[:, 0] > 66)] *= 0.86
    c[:18] = rgb(0xe3e5e1)
    c[18:21] *= 0.5
    c[40:, 150:182] = rgb(0xd6d9d6)
    c[40:42, 150:182] = c[40:, 150:152] = rgb(0x8a8f92)
    c[24:38, 282:322] = rgb(0x23282c)
    return picture(name, np.clip(c, 0, 1), 0.7)


def build(name):
    hall = Skin(sheets("th_hall", 0xc3c8c4, 0x8f948c, 0.2, 5), 24.0)
    white = Skin(sheets("th_white", 0xdfe1dc, 0xa8a99f, 0.15, 6), 24.0)
    hood = Skin(sheets("th_hood", 0xa9adb3, 0x7f8286, 0.25, 7), 20.0)
    stack = Skin(sheets("th_stack", 0xb4b7be, 0x8d857c, 0.45, 8), 16.0)
    inside = Skin(works("th_works"), 1.0)
    low = Skin(switch("th_low"), 1.0)
    office = Skin(curtain("th_office", 0x56646a, 0x343e44, 0x8f979a, 3, 6, 0x8b9294, 0.5, 0.05, 0.1, 0xb9bcb8, 0.05, 0.1, None, 0.2, 3), 1.0)
    green = Even(plain("th_green", 0x5d8372, 0.6, 0.08), 6.0)
    duct = Even(plain("th_duct", 0x3f7a63, 0.6, 0.06), 6.0)
    rust = Even(plain("th_rust", 0x93563c, 0.8, 0.1), 6.0)
    tan = Even(plain("th_tan", 0xb59c74, 0.7, 0.08), 6.0)
    pale = Even(plain("th_pale", 0xd2d5d2, 0.6, 0.05), 6.0)
    dark = Even(plain("th_dark", 0x33393a, 0.8, 0.05), 6.0)
    top = Even(gravel("th_roof", 0xa3a49f), 6.0)

    def block(skin, x0, x1, y0, y1, z0, z1, bay=24.0, tall=24.0, roof=None, under=False):
        ring = right([(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
        wrap(skin, ring, ring, y0, y1, bay, tall)
        lid(roof or skin, ring, y1)
        if under:
            lid(roof or skin, ring, y0, False)

    def drum(skin, x, z, r, y0, y1, n=20, bay=16.0, cap=None, r1=None):
        r1 = r if r1 is None else r1
        a, b = ([(x + q * math.cos(math.tau * i / n), z + q * math.sin(math.tau * i / n)) for i in range(n)] for q in (r, r1))
        a, b = right(a), right(b)
        wrap(skin, a, b, y0, y1, bay, bay)
        if cap:
            lid(cap, b, y1)

    def rail(x0, x1, y, z):
        for h in (0.55, 1.1):
            beam(tan, (x0, y + h, z), (x1, y + h, z), 0.09)

    # the turbine hall, its roof edge and vents; the bay of heaters and tanks between it and the boilers
    ring = right([(-121.0, -69.5), (91.5, -69.5), (91.5, -32.0), (-121.0, -32.0)])
    wrap(hall, ring, ring, -2, 17.0, 24.0, 24.0)
    parapet(pale, top, ring, 17.0, 0.6)
    for i in range(14):
        x = -112 + i * 14.9
        block(pale, x, x + 5.2, 17.0, 19.6, -63, -58.5)
        drum(pale, x + 9, -40, 1.1, 17, 18.6, 10, cap=dark)
    block(hall, -104, -18.8, -1, 13.5, -32, -26, roof=top)
    block(hall, 17.5, 91.0, -1, 13.5, -32, -26, roof=top)
    for i in range(9):                              # its long doors of glass towards the hill
        x = -110 + i * 22
        ring = right([(x, -69.8), (x + 13, -69.8), (x + 13, -69.4), (x, -69.4)])
        wrap(office, ring, ring, 9.5, 14.5, 26, 15)
        lid(pale, ring, 14.5)
    # the workshops at its end, and the offices between the two rows
    block(white, -166, -121, -2, 8.8, -61, -36, roof=top)
    block(white, -164.8, -119, -2, 5.6, -36, -1, roof=top)
    block(white, -119, -103, -2, 5.6, -32, -3.5, roof=top)
    ring = right([(-15.5, -32), (13.5, -32), (13.5, 4.5), (-15.5, 4.5)])
    wrap(office, ring, ring, -1, 10.2, 22, 11.2)
    parapet(pale, top, ring, 10.2, 0.5)

    for unit, (c, high) in enumerate(zip(UNITS, TOPS)):
        x0, x1 = c - 9.4, c + 9.4
        # the boiler: what's inside, and the open frame round it
        ring = right([(c - 8.1, -23.8), (c + 8.1, -23.8), (c + 8.1, -4.4), (c - 8.1, -4.4)])
        wrap(inside, ring, ring, -1, 35.0, 20.0, 34.0, u=unit * 0.37)
        slab(pale, [(x0 - 0.8, -25.6), (x1 + 0.8, -25.6), (x1 + 0.8, -2.6), (x0 - 0.8, -2.6)], 36.7, 37.25)
        slab(green, [(x0 - 0.3, -25.2), (x1 + 0.3, -25.2), (x1 + 0.3, -3.0), (x0 - 0.3, -3.0)], 36.1, 36.7)
        rows, floors = (x0, c - 3.1, c + 3.1, x1), (6.5, 13.5, 20.5, 27.0, 31.5)
        for z in (-25.0, -3.2):
            for i, x in enumerate(rows):
                beam(rust if unit in (0, 3) and z > -10 and i in (0, 2) else green, (x, -1, z), (x, 36.4 + (2.6 if i % 2 == 0 and z > -10 else 0), z), 0.62)
        for x in (x0, x1):
            for z in (-17.7, -10.5):
                beam(green, (x, -1, z), (x, 36.4, z), 0.55)
            for y in floors:
                beam(green, (x, y, -25.0), (x, y, -3.2), 0.4, 0.55)
                for h in (0.55, 1.1):
                    beam(tan, (x, y + h, -25.0), (x, y + h, -3.2), 0.09)
            for y0, y1, z0, z1 in ((6.5, 13.5, -25, -17.7), (13.5, 20.5, -10.5, -3.2), (20.5, 27, -25, -17.7), (27, 36.4, -10.5, -3.2), (27, 36.4, -17.7, -25)):
                beam(green, (x, y0, z0), (x, y1, z1), 0.34)
        for y in floors:
            for z in (-25.0, -3.2):
                beam(green, (x0, y, z), (x1, y, z), 0.4, 0.55)
                rail(x0, x1, y, z)
            slab(dark, [(x0, -4.4), (x1, -4.4), (x1, -3.2), (x0, -3.2)], y, y + 0.12)
        for a, b in ((0, 1), (3, 2)):
            for y0, y1 in ((13.5, 20.5), (27.0, 36.4)):
                beam(green, (rows[a], y0, -3.2), (rows[b], y1, -3.2), 0.36)
        for i in range(7):                          # the steam vents on its roof
            drum(pale, x0 + 1.4 + i * 2.6, -7.0 - 5 * (i % 2), 0.24, 37.2, 39.4 + 0.5 * (i % 3), 7, cap=dark)
        drum(pale, x0 + 2.2, -4.6, 0.75, 37.2, 40.6, 10, cap=dark)
        # the stack: a steel tube with a band where it leaves the roof, and its rusty lip
        drum(stack, c, 0.4, 2.12, 14.0, high - 14.6, 24)
        drum(rust, c, 0.4, 2.24, high - 14.8, high - 14.5, 24, r1=2.24)
        drum(stack, c, 0.4, 2.12, high - 14.6, high - 0.5, 24)
        drum(rust, c, 0.4, 2.2, high - 0.5, high, 24, cap=dark)
        # the hood over its air heaters: a gable end to the west, its roof falling to the water
        h0, h1, z0, z1, zr = 9.6, 21.2, 1.6, 13.4, 4.4
        for z, a, b in ((z1, c + 8.2, c - 8.2), (z0, c - 8.2, c + 8.2)):
            hood.poly((a, h0, z), (b, h0, z), (b, h1 if z == z1 else 25.4, z), (a, h1 if z == z1 else 25.4, z))
        for x, s in ((c - 8.2, 1), (c + 8.2, -1)):
            pts = [(x, h0, z0), (x, h0, z1), (x, h1, z1), (x, 26.0, zr), (x, 25.4, z0)]
            hood.poly(*(pts if s > 0 else pts[::-1]))
        pale.poly((c - 8.2, h1, z1), (c + 8.2, h1, z1), (c + 8.2, 26.0, zr), (c - 8.2, 26.0, zr))
        pale.poly((c - 8.2, 26.0, zr), (c + 8.2, 26.0, zr), (c + 8.2, 25.4, z0), (c - 8.2, 25.4, z0))
        for x in (c - 5.4, c, c + 5.4):             # the ducts and the fans under it
            block(duct, x - 2.3, x + 2.3, 5.0, 9.2, 3.0, 12.6, under=True)
            drum(duct, x, 8, 1.9, -1, 5.0, 12, r1=1.5)
        slab(dark, [(c - 8.2, z0), (c + 8.2, z0), (c + 8.2, z1), (c - 8.2, z1)], 9.2, 9.6)
        # the frame round that
        for z in (2.6, 14.9):
            for x in (x0, c, x1):
                beam(green, (x, -1, z), (x, 18.6, z), 0.5)
            for y in (4.6, 12.0, 18.4):
                beam(green, (x0, y, z), (x1, y, z), 0.36, 0.5)
            rail(x0, x1, 4.8, z)
        for x in (x0, x1):
            for y in (4.6, 12.0, 18.4):
                beam(green, (x, y, -3.2), (x, y, 14.9), 0.36, 0.5)
        for a, b, y0, y1 in ((x0, c, 12.2, 18.2), (x1, c, 12.2, 18.2), (c, x0, 4.8, 11.8), (c, x1, 4.8, 11.8)):
            beam(green, (a, y1, 14.9), (b, y0, 14.9), 0.28)
        slab(dark, [(x0, 13.6), (x1, 13.6), (x1, 14.9), (x0, 14.9)], 4.7, 4.82)
    # pipes from one boiler to the next
    for a, b in zip(UNITS, UNITS[1:]):
        if b - a < 40:
            for y, z, skin in ((15.6, -6, tan), (17.0, -7.4, pale), (24.0, -12, pale), (22.6, -5.2, tan)):
                beam(skin, (a + 8, y, z), (b - 8, y, z), 0.55)
            beam(green, (a + 9.4, 31.5, -20), (b - 9.4, 31.5, -20), 1.6, 0.3)
    # the bridge across the gap between the rows, and the lift's tower it comes from
    x0, x1 = UNITS[2] + 9.4, UNITS[3] - 9.4
    block(white, 4.6, 11.0, 0, 37.0, -25.5, -19.5, under=True)
    block(pale, 5.4, 10.2, 37.0, 38.8, -24.6, -20.4)
    for z in (-21.6, -19.4):
        for y in (27.0, 29.4):
            beam(green, (x0, y, z), (x1, y, z), 0.3)
        n = 14
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            beam(green, (a, 27.0 if i % 2 else 29.4, z), (b, 29.4 if i % 2 else 27.0, z), 0.2)
    slab(dark, [(x0, -21.6), (x1, -21.6), (x1, -19.4), (x0, -19.4)], 26.8, 27.0)
    # the low house in front of the west row, with what's on its roof, and the small ones by it
    ring = right([(-97.4, 26.0), (-48.8, 26.0), (-48.8, 40.2), (-97.4, 40.2)])
    wrap(low, ring, ring, 0, 4.6, 12.2, 4.6)
    parapet(pale, top, ring, 4.6, 0.3)
    wrap(low, ring, ring, -2, 0, 12.2, 90.0, v=0.02)
    for x, z, r, h in ((-90, 30, 0.35, 1.4), (-83, 35, 0.3, 1.8), (-74, 31, 0.3, 1.2), (-66, 36, 0.9, 1.3), (-60, 31, 0.9, 1.6), (-54, 35, 0.4, 1.7)):
        drum(pale, x, z, r, 4.6, 4.6 + h, 10, cap=dark)
    drum(rust, -52.6, 24.2, 0.6, 0, 14.5, 12, cap=dark)
    block(white, -46.4, -34.1, -2, 4.4, 26, 35.4, roof=top)
    block(white, 100, 116, -1, 5, 5, 17, roof=top)
    # where it drew its cooling water: two pods in a green frame on piles, and the walkway out to it
    foot = -7.2
    for x, z in ((5.6, 30), (4.2, 42), (-1.5, 55), (-5.6, 67)):
        for s in (-1, 1):
            beam(dark, (x + s * 1.2, foot - 6, z), (x + s * 1.2, -0.6, z), 0.45)
    walk = [(5.6, 26), (4.2, 42), (-2.6, 58), (-9.0, 80)]
    for (a, b), (c, d) in zip(walk, walk[1:]):
        beam(dark, (a, -0.5, b), (c, -0.5, d), 2.6, 0.3)
        for s in (-1.2, 1.2):
            beam(green, (a + s, 0.6, b), (c + s, 0.6, d), 0.1)
    slab(dark, [(-34, 78), (-1, 78), (-1, 98), (-34, 98)], -0.7, -0.3)
    for i in range(7):
        x = -33.4 + i * 5.3
        for z in (78.6, 88, 97.4):
            beam(rust if z == 97.4 and i % 2 else green, (x, foot - 7, z), (x, 7.0, z), 0.5)
        beam(green, (x, 7.0, 78.6), (x, 7.0, 97.4), 0.35)
    for z in (78.6, 88, 97.4):
        for y in (3.4, 7.0):
            beam(green, (-33.4, y, z), (-1.6, y, z), 0.35)
        rail(-33.4, -1.6, -0.3, z)
    for x in (-26, -9):
        block(tan, x - 5, x + 5, -0.3, 2.6, 82, 94)
        for z in (85, 91):
            drum(duct, x, z, 1.7, 2.6, 5.4, 14, cap=pale)

    skins = (hall, white, hood, stack, inside, low, office, green, duct, rust, tan, pale, dark, top)
    o = join([s.solid("th" + str(i)) for i, s in enumerate(skins)], name)
    shade(o, 5.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-20, 14, 0), 210, ((20, 14),), 1000)
        look(sys.argv[3] + "-near", (-55, 20, 4), 75, ((215, 4), (160, 10)), 1000)
