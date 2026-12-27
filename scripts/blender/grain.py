"""The great grain elevator at Second Narrows for City Drive: its ribbed silos in a row, the headhouses over them, and the loading gallery on
its green towers out at the berth.
  python grain.py OUT vancouver-grain [preview]
x along the silos to the north-east, z to the land, from 49.291409, -123.030685; y 0 its ground (3 m over the sea). Metres.
Where each part stands and how high is off Canada's 1 m lidar; what each looks like is off photos, looked at only. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import Kit, shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from sulphur import bar, guard, ribbed  # noqa: E402

GROUND = 3.0
P = lambda x, z: (x - 200.0, z - 250.0)  # noqa: E731                                         # the lidar's own axes to the model's
G = lambda h: h - GROUND  # noqa: E731


def poured(name, colour, dirt, much):
    """Painted concrete, streaked down from its top; 12 m to the tile."""
    rnd = np.random.default_rng(31)
    N = 512
    y, x = np.mgrid[0:N, 0:N]
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + 0.03 * noise((N, N), 80, 80, rnd) + 0.025 * noise((N, N), 5, 5, rnd))[..., None]
    runs = np.clip(noise((N, N), 190, 7, rnd), 0, 2) * 0.22 + np.clip(noise((N, N), 120, 50, rnd), 0, 2) * 0.2
    c += (rgb(dirt) - c) * np.clip(runs * much, 0, 0.75)[..., None]
    c *= np.where(y % 128 < 1.6, 0.93, 1.0)[..., None]
    return picture(name, np.clip(c, 0, 1), 0.9)


def scallop(quad, pitch=7.0, deep=1.25, segs=4):
    """A row of silos' outline: each side of ( x, z ) corners in ribs."""
    out = []
    for a, b in zip(quad, quad[1:] + quad[:1]):
        long = math.dist(a, b)
        n = max(1, round(long / pitch))
        u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
        v = (-u[1], u[0])
        for i in range(n):
            for j in range(segs):
                t = j / segs
                s = (i + t) * long / n
                d = deep * math.sqrt(max(0.0, 1 - (2 * t - 1) ** 2)) if j else 0.0
                out.append((a[0] + u[0] * s + v[0] * d, a[1] + u[1] * s + v[1] * d))
    return out


def elevator(name):
    k, roll = Kit(), random.Random(9)
    m = lambda n, *a: mat("gr_" + n, *a)  # noqa: E731
    green, deckm, dark, grey, yellow = m("green", 0x2f6152, 0.6, 0.1), m("deck", 0x8f8d84, 0.95), m("dark", 0x24282b, 0.75), m("grey", 0x9b9f9f, 0.85), m("yellow", 0xd9ab2b, 0.6)
    light, duct, vat, pane, tar = m("leg", 0x7fb3a4, 0.6, 0.1), m("duct", 0xb9bec0, 0.4, 0.5), m("vat", 0x35507d, 0.5, 0.1), m("pane", 0x3a4850, 0.3, 0.2), m("tar", 0x77797a, 0.95)
    white, tank = m("white", 0xe2e4de, 0.7), m("tank", 0x4d8a72, 0.6, 0.1)
    wet = m("wet", 0x4c4d42, 0.95)
    silo, raw = Skin(poured("gr_silo", 0xd3dce1, 0x8d9291, 0.7), 12.0), Skin(poured("gr_raw", 0xb9b7ae, 0x5f5c54, 1.5), 12.0)
    clad, shed, tube = Skin(ribbed("gr_clad", 0xc3ccd1), 6.0), Skin(ribbed("gr_shed", 0x3f8069), 6.0), Skin(ribbed("gr_tube", 0xa3a69f), 5.0)

    def cap(material, ring, y):
        c = (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
        for a, b in zip(ring, ring[1:] + ring[:1]):
            k.poly(material, (c[0], y, c[1]), (a[0], y, a[1]), (b[0], y, b[1]))

    def hall(s, x0, x1, z0, z1, y0, y1, top=tar, eave=0.35):
        ring = [P(x0, z0), P(x0, z1), P(x1, z1), P(x1, z0)]
        s.walls(ring, y0, y1)
        a, b = P((x0 + x1) / 2, (z0 + z1) / 2)
        k.box(top, (x1 - x0 + eave * 2, 0.4, z1 - z0 + eave * 2), (a, y1, b))

    def rows(x0, x1, z, out, y, n, w=1.5, h=1.1):
        """Windows in a row along a face looking to the sea ( out -1 ) or the land."""
        for i in range(n):
            a, b = P(x0 + (x1 - x0) * (i + 0.5) / n, z)
            k.box(pane, (w, h, 0.16), (a, y, b + out * 0.05))
            k.box(grey, (w + 0.3, 0.15, 0.3), (a, y - 0.15, b + out * 0.08))

    # The silos, four blocks of them, and what's along their tops.
    BLOCKS = [([(-50, 289.5), (-50, 320), (42, 313), (42, 282)], 39.0), ([(68, 283), (68, 316), (163, 309), (163, 277)], 39.2), ([(222, 273.5), (222, 304), (350, 297), (350, 266)], 39.6), ([(359, 266), (359, 294), (452, 312), (457, 282)], 48.8)]
    for quad, h in BLOCKS:
        q = [P(*p) for p in quad]
        tall = h > 45
        ring = scallop(q, 7.0 if not tall else 9.3, 1.25 if not tall else 1.6)
        silo.walls(ring, -2.0, G(h) - 2.6)
        silo.walls(q, G(h) - 2.6, G(h))                                                          # (the band round their heads)
        flat = scallop(q, 7.0 if not tall else 9.3, 1.25 if not tall else 1.6)
        for a, b in zip(flat, flat[1:] + flat[:1]):                                              # its underside, on the ribs' heads
            k.poly(grey, (a[0], G(h) - 2.6, a[1]), (b[0], G(h) - 2.6, b[1]), (sum(p[0] for p in q) / 4, G(h) - 2.6, sum(p[1] for p in q) / 4))
        cap(tar, q, G(h))
        for a, b in zip(q, q[1:] + q[:1]):
            long = math.dist(a, b)
            u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
            v = (-u[1], u[0])
            bar(k, grey, (a[0], G(h) + 0.1, a[1]), (b[0], G(h) + 0.1, b[1]), 0.7, 0.65)
            guard(k, grey, [(a[0], G(h) + 0.4, a[1]), (b[0], G(h) + 0.4, b[1])], 4.0)
            n = int(long / 3.5)
            for i in range(n):                                                                   # small openings under the eave, two to a silo
                s = (i + 0.5) * long / n
                c = (a[0] + u[0] * s, a[1] + u[1] * s)
                F = lambda q0, y, d, c=c, u=u, v=v: (c[0] + u[0] * q0 + v[0] * d, y, c[1] + u[1] * q0 + v[1] * d)  # noqa: E731
                k.box(pane, (1.0, 0.7, 0.14), (0, G(h) - 1.7, 0.03), F)
        # A long low gallery for the belts, down the middle of the roof.
        a, b = [((q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2) for i, j in ((0, 1), (3, 2))]
        if not tall:
            long = math.dist(a, b)
            u = ((b[0] - a[0]) / long, (b[1] - a[1]) / long)
            v = (-u[1], u[0])
            for z0, z1, hi in ((-3.4, 3.4, 2.2),):
                c = [(a[0] + u[0] * s + v[0] * d, a[1] + u[1] * s + v[1] * d) for s, d in ((1, z0), (1, z1), (long - 1, z1), (long - 1, z0))]
                clad.walls(c, G(h), G(h) + hi)
                cap(tar, c, G(h) + hi)
            for i in range(int(long / 9)):                                                       # vents on the roof
                s = 5 + i * 9
                for d in (-9.5, 9.0):
                    k.box(duct, (1.3, roll.uniform(0.8, 1.6), 1.3), (a[0] + u[0] * s + v[0] * d, G(h), a[1] + u[1] * s + v[1] * d))
    # Between them: the taller silo at the headhouse's shoulder, and the bridges from roof to roof.
    for x, z, r, h in ((219, 281, 5.2, 43.5), (64.5, 298, 3.8, 39)):
        a, b = P(x, z)
        n = 18
        ring = [(a + r * math.cos(-t * 2 * math.pi / n), b + r * math.sin(-t * 2 * math.pi / n)) for t in range(n)]
        silo.walls(ring, -2.0, G(h))
        cap(tar, ring, G(h))
    hall(raw, 42, 68, 292, 303, G(33), G(40.5))
    hall(raw, 209, 223, 284, 296, G(30), G(43))
    # The great headhouse: stained concrete to its waist, windows over that, and the steel upper house set back on its shoulders.
    hall(raw, 163, 211, 277, 306, -2.0, G(30))
    hall(silo, 164, 210.5, 279, 305, G(30), G(43.5))
    hall(clad, 169, 209.5, 283, 303.5, G(43.5), G(61.0))
    k.box(tar, (13, 2.2, 6), (P(186, 293)[0], G(61.3), P(186, 293)[1]))
    clad.walls([P(169, 284), P(169, 291), P(175, 291), P(175, 284)], G(61), G(64))
    k.box(tar, (6.4, 0.3, 7.4), (P(172, 287.5)[0], G(64), P(172, 287.5)[1]))
    for z, out, zz, zu in ((277, -1, 279, 283), (306, 1, 305, 303.5)):
        for y, n in ((58.4, 14), (55.6, 14)):
            rows(170, 208.5, zu, out, G(y), n, 1.4, 1.0)
        for y, n in ((40.2, 11), (34.6, 11)):
            rows(166, 209, zz, out, G(y), n, 1.7, 1.7)
        for y in (22, 14, 7):
            for i in range(7):
                if roll.random() < 0.55:
                    a, b = P(167 + i * 6.4, z)
                    k.box(dark, (1.6, 1.8, 0.14), (a, G(y), b + out * 0.05))
        for i in range(8):                                                                       # its ribs, up the steel house
            a, b = P(169.4 + i * 5.7, zu)
            k.box(grey, (0.35, 17.4, 0.3), (a, G(43.5), b + out * 0.1))
        a, b = P(187, zz)                                                                        # a lean-to roof along its waist
        k.poly(tar, (a - 24, G(43.9), b - out * 0.4), (a + 24, G(43.9), b - out * 0.4), (a + 24, G(42.2), b + out * 2.4), (a - 24, G(42.2), b + out * 2.4))
        k.poly(tar, (a - 24, G(42.2), b + out * 2.4), (a + 24, G(42.2), b + out * 2.4), (a + 24, G(43.9), b - out * 0.4), (a - 24, G(43.9), b - out * 0.4))
        a, b = P(187, z)
        k.box(grey, (48, 0.25, 2.0), (a, G(30), b + out * 0.9))
        guard(k, yellow, [(a - 24, G(30.3), b + out * 1.8), (a + 24, G(30.3), b + out * 1.8)], 3.0)
    for x, w in ((162.95, -1), (211.05, 1)):
        for y in (36, 24, 12):
            a, b = P(x, 291)
            k.box(dark, (0.14, 1.7, 9.0), (a, G(y), b))
    # Its ducts: silver pipes that climb the sea face and bend in over the roofs, and the cyclones they serve.
    for x, y0, y1, r in ((176, 31, 60.5, 0.75), (201, 31, 55, 0.55), (205.5, 31, 52, 0.55)):
        a, b = P(x, 281.4)
        k.pipe(duct, [(a - 4, G(y0), b - 2.0), (a - 1.2, G(y0 + 3), b - 1.0), (a, G(y0 + 6), b), (a, G(y1), b), (a + 1.2, G(y1 + 2.4), b + 0.4), (a + 4, G(y1 + 2.9), b + 2), (a + 7, G(y1 + 1.2 if y1 > 60 else y1), b + 3.4)], r, 8)
    for i in range(6):
        a, b = P(168 + i * 7.4, 274.6)
        k.turned(duct, [(0.3, G(24)), (1.5, G(28.5)), (1.5, G(32.0)), (0.9, G(32.8)), (0, G(32.8))], 10, (a, 0, b))
        k.pipe(duct, [(a, G(32.6), b), (a + 0.4, G(35), b + 0.6), (a + 3.4, G(35.6), b + 1.0), (a + 5.4, G(33.4), b + 1.4), (a + 6.2, G(31), b + 2.2)], 0.55, 7)
        bar(k, grey, (a, G(24), b), (a, G(20), b + 2.4), 0.3)
    k.box(grey, (46, 0.3, 4.6), (P(187, 274.9)[0], G(23.7), P(187, 274.9)[1]))
    guard(k, yellow, [(P(164, 272.6)[0], G(24), P(164, 272.6)[1]), (P(210, 272.6)[0], G(24), P(210, 272.6)[1])], 3.0)
    for x in range(166, 211, 11):
        for z in (273.2,):
            a, b = P(x, z)
            bar(k, grey, (a, -1, b), (a, G(23.8), b), 0.45)
    a, b = P(212.5, 300)                                                                          # the lift's mast on its corner
    for dx in (-1.2, 1.2):
        for dz in (-1.2, 1.2):
            bar(k, grey, (a + dx, G(43), b + dz), (a + dx, G(66), b + dz), 0.25)
    for i in range(6):
        y = G(44 + i * 4)
        for s in (-1, 1):
            bar(k, grey, (a - 1.2, y, b + s * 1.2), (a + 1.2, y + 4, b + s * 1.2), 0.15)
            bar(k, grey, (a + s * 1.2, y, b - 1.2), (a + s * 1.2, y + 4, b + 1.2), 0.15)
        k.box(yellow, (4.6, 0.15, 3.6), (a, y, b))
    k.box(dark, (2.8, 3.2, 2.8), (a, G(66), b))
    # The older, narrower headhouse, the tallest, all legs and spouts at its head; and the slim one between the last two blocks.
    hall(raw, 42.5, 58, 282, 312, -2.0, G(45))
    hall(silo, 43, 57.5, 283, 311, G(45), G(55))
    hall(clad, 43.5, 57, 283.5, 302, G(55), G(67.5))
    hall(clad, 45, 56, 286, 298, G(67.5), G(72))
    for y, z0, out in ((64.5, 283.5, -1), (59.5, 283.5, -1), (51, 283, -1), (47.5, 283, -1), (38, 282, -1), (51, 311, 1), (47.5, 311, 1), (38, 312, 1), (30, 312, 1)):
        rows(44.5, 56, z0, out, G(y), 4, 1.5, 1.4)
    for i in range(5):
        a, b = P(60 + i * 3.4, 291 + (i % 3) * 3.0)
        k.turned(duct, [(0.3, G(39.4)), (1.2, G(42)), (1.2, G(45)), (0.0, G(45.8))], 10, (a, 0, b))
        k.pipe(duct, [(a, G(45.6), b), (a - 0.6, G(48.5), b), (P(57.4, 0)[0], G(50 + i), b)], 0.42, 7)
    for i in range(3):
        a, b = P(36 - i * 5, 292 + i * 2)
        k.turned(duct, [(0.3, G(39.0)), (1.2, G(41.5)), (1.2, G(44)), (0.0, G(44.8))], 10, (a, 0, b))
        k.pipe(duct, [(a, G(44.6), b), (a + 0.6, G(47), b), (P(43.2, 0)[0], G(49 + i), b)], 0.42, 7)
    hall(raw, 348.5, 360, 267, 294.5, -2.0, G(49))
    hall(clad, 349, 359.5, 268, 294, G(49), G(56.5))
    for y in (53.6, 46, 41):
        rows(350, 358.6, 268 if y > 50 else 267, -1, G(y), 3)
        rows(350, 358.6, 294 if y > 50 else 294.5, 1, G(y), 3)
    # On the land side: the sheds the grain cars tip in, and the tower that lifts it over.
    hall(clad, 169, 223, 306, 332, -1.0, G(20.5))
    hall(raw, 45, 86, 333, 348, 3.0, G(18.5))
    hall(clad, 82.5, 96, 306, 317, G(39), G(45))
    hall(clad, 83, 95, 333, 346, 3.0, G(41))
    for x in (85, 93):                                                                           # two legs over to the roof
        a, b = P(x, 317), P(x, 334)
        bar(k, duct, (a[0], G(42), a[1]), (b[0], G(38.5), b[1]), 2.4, 2.8)
    for i in range(6):
        a, b = P(173.5 + i * 9, 332)
        k.box(dark, (5.0, 6.2, 0.2), (a, 4.5, b))
    # At the foot of the sea face: the green shed on its bins, the blue vats, a site office.
    hall(shed, 117, 150, 254, 273, 8.0, G(19.0), green)
    for x in range(118, 151, 8):
        for z in (255, 263, 272):
            a, b = P(x, z)
            bar(k, green, (a, -1, b), (a, 8.0, b), 0.4)
    for i in range(4):
        a, b = P(122 + i * 8, 263)
        k.turned(grey, [(0.5, 3.0), (3.4, 8.0)], 4, (a, 0, b), a0=math.pi / 4, a1=math.pi * 2.25)
    for x in (154, 159.6):
        a, b = P(x, 262)
        k.turned(vat, [(2.3, 1.6), (2.3, 9.6), (1.5, 10.6), (0, 10.6)], 16, (a, 0, b))
        for t in range(4):
            bar(k, grey, (a + 1.9 * math.cos(t * 1.57), -1, b + 1.9 * math.sin(t * 1.57)), (a + 1.9 * math.cos(t * 1.57), 2.0, b + 1.9 * math.sin(t * 1.57)), 0.3)
    hall(clad, -26, 4, 235, 250, -1.0, G(9))
    hall(clad, 42, 55, 266, 274, -1.0, G(19))
    for x in range(-48, 350, 14):                                                                 # the bins' loading arches along their foot
        if 42 < x < 68 or 160 < x < 222:
            continue
        z = 289.5 - (x + 50) * 0.077 if x < 165 else 273.5 - (x - 222) * 0.058
        a, b = P(x, z)
        k.box(dark, (3.6, 4.4, 0.4), (a, -0.6, b - 1.25))
        k.box(grey, (4.4, 0.4, 2.4), (a, 3.9, b - 2.0))
    # The berth. Its axis, and the frame along it: s from the west end, d to the land.
    a0, a1 = np.array(P(-37, 80.5)), np.array(P(163, 158.5))
    long = float(np.linalg.norm(a1 - a0))
    u = (a1 - a0) / long
    B = lambda s, y, d: (a0[0] + u[0] * s - u[1] * d, y, a0[1] + u[1] * s + u[0] * d)  # noqa: E731
    SEA = -GROUND
    deck = SEA + 4.4
    k.box(deckm, (long + 6, 1.1, 24), (long / 2, deck - 1.1, 4.5), B)
    n = 11
    for i in range(n):                                                                           # on great square piers, wet to the tide's line
        s = long * i / (n - 1)
        for d in (-4, 5, 14):
            k.box(wet, (5.0, 9.4, 4.4), (s, SEA - 6.0, d), B)
    for s, d, w in ((-52, -4, 15), (-28, -2, 9), (long + 26, -1, 11)):                           # the dolphins off its ends, with their walkways
        k.box(wet, (w, 9.6, 10), (s, SEA - 6, d), B)
        k.box(deckm, (w + 0.4, 0.6, 10.4), (s, SEA + 3.6, d), B)
        for q in (-w / 3, w / 3):
            k.pipe(yellow, [B(s + q, SEA + 4.2, d - 3), B(s + q, SEA + 5.0, d - 3)], [0.3, 0.42], 8)
    for s0, s1 in ((-45, -3), (long + 3, long + 21)):
        bar(k, grey, B(s0, SEA + 3.9, 2), B(s1, SEA + 3.9, 2), 1.6, 0.3)
        for d in (1.2, 2.8):
            guard(k, yellow, [B(s0, SEA + 4.1, d), B(s1, SEA + 4.1, d)], 3.0)
    guard(k, yellow, [B(-3, deck, 16.3), B(long + 3, deck, 16.3)], 3.0)
    guard(k, yellow, [B(-3, deck, 16.3), B(-3, deck, -7)], 3.0)
    for i in range(14):                                                                          # fenders along her side
        k.box(dark, (1.0, 4.2, 0.9), (4 + i * (long - 8) / 13, deck - 4.6, -7.9), B)
    top, floor = G(41.2), G(33.6)
    W = 4.7
    span = 11.0
    bays = round(long / span)
    # Its frame: green columns all along, crossed both ways, with floors between; the clad house on its head.
    levels = [deck, deck + 7.6, deck + 15.0, deck + 22.4, floor]
    for i in range(bays + 1):
        s = long * i / bays
        for d in (-W, W):
            bar(k, green, B(s, deck, d), B(s, floor, d), 0.55)
            k.box(deckm, (1.5, 0.9, 1.5), (s, deck, d), B)
        for y0, y1 in zip(levels, levels[1:]):
            bar(k, green, B(s, y1, -W), B(s, y1, W), 0.4)
            bar(k, green, B(s, y0, -W), B(s, y1, 0), 0.26)
            bar(k, green, B(s, y0, W), B(s, y1, 0), 0.26)
        if i == bays:
            continue
        e = long * (i + 1) / bays
        for d in (-W, W):
            for j, (y0, y1) in enumerate(zip(levels, levels[1:])):
                bar(k, green, B(s, y1, d), B(e, y1, d), 0.4)
                if i % 3 != 1 or j == 3:
                    bar(k, green, B(s, y0, d), B(e, y1, d), 0.22)
                    bar(k, green, B(s, y1, d), B(e, y0, d), 0.22)
        for j in (2, 3):
            k.poly(grey, B(s, levels[j] + 0.2, -W), B(e, levels[j] + 0.2, -W), B(e, levels[j] + 0.2, W), B(s, levels[j] + 0.2, W))
            k.poly(grey, B(s, levels[j] + 0.2, W), B(e, levels[j] + 0.2, W), B(e, levels[j] + 0.2, -W), B(s, levels[j] + 0.2, -W))
    for d in (-W, W):
        for j in (2, 3):
            guard(k, green, [B(0, levels[j] + 0.2, d), B(long, levels[j] + 0.2, d)], 5.5)
    w = W + 0.6
    house = lambda d, y: [(B(-1.5, y, d)[0], B(-1.5, y, d)[2]), (B(long + 1.5, y, d)[0], B(long + 1.5, y, d)[2])]  # noqa: E731
    l0, l1 = house(-w, 0)
    r0, r1 = house(w, 0)
    clad.walls([l0, r0, r1, l1], floor + 0.4, top)
    for h0, h1, m_ in ((0.3, 2.0, green), (2.0, 3.6, white), (3.6, 5.6, green), (5.6, 6.6, white), (6.6, 7.65, green)):       # its face to the land: green, with two white bands
        a_, b_ = B(-1.52, floor + h0, w + 0.05), B(long + 1.52, floor + h0, w + 0.05)
        k.poly(m_, a_, b_, B(long + 1.52, floor + h1, w + 0.05), B(-1.52, floor + h1, w + 0.05))
    for s, f in ((-1.5, 1), (long + 1.5, -1)):                                                   # its gables
        q = [B(s, top, -w), B(s, top, w), B(s, top + 1.4, 0)]
        clad.poly(*(q if f > 0 else q[::-1]))
    for f in (-1, 1):
        q = [B(-2, top - 0.1, f * (w + 0.35)), B(long + 2, top - 0.1, f * (w + 0.35)), B(long + 2, top + 1.5, 0), B(-2, top + 1.5, 0)]
        k.poly(tar, *(q if f > 0 else q[::-1]))
        k.poly(tar, *(q[::-1] if f > 0 else q))
        bar(k, green, B(-1.6, floor + 0.35, f * (w + 0.05)), B(long + 1.6, floor + 0.35, f * (w + 0.05)), 0.5)
    k.poly(grey, B(-1.5, floor + 0.35, -w), B(long + 1.5, floor + 0.35, -w), B(long + 1.5, floor + 0.35, w), B(-1.5, floor + 0.35, w))
    k.poly(grey, B(-1.5, floor + 0.35, w), B(long + 1.5, floor + 0.35, w), B(long + 1.5, floor + 0.35, -w), B(-1.5, floor + 0.35, -w))
    k.box(m("door", 0x5d6a55, 0.8), (0.16, 6.8, 2.2), (-1.55, floor + 0.7, 0.9), B)
    for y in (3.9, 0.7):
        k.box(yellow, (0.3, 0.2, 2.4), (-1.65, floor + y, 0.9), B)
    for i in range(int(long / 6)):                                                               # its windows, along the ship's side
        k.box(pane, (1.8, 1.0, 0.14), (5 + i * 6, floor + 4.6, -w - 0.03), B)
    # The spouts: each a long tube hung from a boom, that swings out over the ship's holds.
    for i in range(7):
        s = 14 + i * (long - 28) / 6
        out = (11.5, 5.0, 12.5, 7.0, 4.0, 12.0, 6.0)[i]
        root, tip = B(s, levels[3] - 1.5, -W), B(s, levels[3] - 5.0 - (12.5 - out) * 0.5, -W - out)
        k.pipe(green, [root, tip], [0.75, 0.6], 8)
        k.pipe(dark, [tip, tuple(np.array(tip) - (0, 1.6, 0) + np.array(B(0, 0, -0.5)) - np.array(B(0, 0, 0))), tuple(np.array(tip) - (0, 6.5, 0) + np.array(B(0, 0, -0.6)) - np.array(B(0, 0, 0)))], 0.55, 8)
        for q in (-1.4, 1.4):
            bar(k, green, B(s + q, levels[3] + 0.2, -W), B(s + q * 0.4, levels[3] + 1.6, -W - out), 0.3)
            bar(k, dark, B(s + q, floor + 0.6, -W), B(s + q * 0.4, levels[3] + 1.7, -W - out), 0.1)
        bar(k, dark, B(s, levels[3] + 1.6, -W - out), tip, 0.1)
        k.box(green, (2.6, 2.4, 2.4), (s, levels[3] + 0.2, -W + 1.2), B)
    for d0, s0, f in ((W + 1.0, -1.0, 1), (W + 1.0, long + 1.0, -1)):                             # stairs, back and forth up each end
        n = 9
        h = (floor - deck) / n
        for i in range(n):
            y = deck + i * h
            p, q = (-3.0, 2.6) if i % 2 else (2.6, -3.0)
            bar(k, dark, B(s0 - f * 1.4, y, d0 + p - 1.0), B(s0 - f * 1.4, y + h, d0 + q - 1.0), 1.0, 0.2)
            bar(k, green, B(s0 - f * 1.9, y + 1.0, d0 + p - 1.0), B(s0 - f * 1.9, y + h + 1.0, d0 + q - 1.0), 0.09)
            k.box(grey, (1.3, 0.12, 1.4), (s0 - f * 1.4, y + h, d0 + q - 1.0), B)
        for d in (-4.6, 2.6):
            bar(k, green, B(s0 - f * 2.0, deck, d0 + d), B(s0 - f * 2.0, floor, d0 + d), 0.28)
    # Its dust pipes, up the landward side to the house, and the green tanks they come down to; the huts on the deck.
    for s, d in ((4.0, 6.8), (7.4, 6.8), (118.0, 6.8), (121.4, 6.8)):
        k.pipe(duct, [B(s + 9, deck + 3.2, d + 2.6), B(s + 4, deck + 3.4, d + 1.4), B(s + 1.0, deck + 6, d + 0.6), B(s, deck + 9, d), B(s, floor - 4, d), B(s - 0.6, floor - 1.6, d - 0.8), B(s - 2, floor - 0.6, d - 2.6)], 0.62, 8)
    for s in (14.0, 20.0, 128.0, 134.0):
        x_, _, z_ = B(s, 0, 9.6)
        k.turned(tank, [(0.5, deck + 0.6), (2.3, deck + 3.4), (2.3, deck + 8.2), (1.5, deck + 9.2), (0, deck + 9.2)], 14, (x_, 0, z_))
        for t in range(4):
            q_, r_ = x_ + 2.0 * math.cos(t * 1.57 + 0.4), z_ + 2.0 * math.sin(t * 1.57 + 0.4)
            bar(k, green, (q_, deck, r_), (q_, deck + 4, r_), 0.25)
        guard(k, yellow, [(x_ + 2.6 * math.cos(t * 0.785), deck + 8.3, z_ + 2.6 * math.sin(t * 0.785)) for t in range(9)], 1.4)
    for s, l_ in ((-0.5, 7.0), (60, 9.0), (176, 6.0)):
        k.box(white, (l_, 2.7, 3.2), (s, deck, 12.8), B)
        k.box(tar, (l_ + 0.5, 0.2, 3.7), (s, deck + 2.7, 12.8), B)
        k.box(pane, (1.3, 0.9, 3.3), (s + 1.2, deck + 1.2, 12.8), B)
    # The tower at its landward corner, and the conveyor's long tube down from it to the headhouse.
    a, b = P(163, 160)
    clad.walls([(a - 4, b - 4), (a - 4, b + 6), (a + 5, b + 6), (a + 5, b - 4)], G(33), G(44))
    k.box(tar, (9.8, 0.35, 10.8), (a + 0.5, G(44), b + 1))
    A, Z = np.array((P(164, 165)[0], G(39.2), P(164, 165)[1])), np.array((P(168, 276)[0], G(15.5), P(168, 276)[1]))
    d = (Z - A) / np.linalg.norm(Z - A)
    side = np.cross(d, (0, 1.0, 0))
    side /= np.linalg.norm(side)
    prof = [(-2.0, 0.0), (2.0, 0.0), (2.0, 2.4), (1.2, 3.5), (-1.2, 3.5), (-2.0, 2.4)]
    for i in range(6):
        p, q = prof[i], prof[(i + 1) % 6]
        c = [tuple(A + side * p[0] + (0, p[1], 0)), tuple(A + side * q[0] + (0, q[1], 0)), tuple(Z + side * q[0] + (0, q[1], 0)), tuple(Z + side * p[0] + (0, p[1], 0))]
        tube.poly(*c[::-1])
    for f in (-1, 1):
        bar(k, dark, A + side * f * 1.9 - (0, 0.3, 0), Z + side * f * 1.9 - (0, 0.3, 0), 0.35, 0.8)
        guard(k, grey, [tuple(A + side * f * 1.6 + (0, 3.1, 0)), tuple(Z + side * f * 1.6 + (0, 3.1, 0))], 5.0)
    for t in (0.2, 0.45, 0.72):
        c = A + (Z - A) * t
        foot = SEA + (0.0 if t < 0.5 else 3.0)
        legs = []
        for f in (-1, 1):
            p = c + side * f * (2.0 + (c[1] - foot) * 0.09)
            p[1] = foot
            q = c + side * f * 1.7 - (0, 0.6, 0)
            bar(k, light, p, q, 0.7)
            if t < 0.5:
                k.box(wet, (3.4, 6.0, 3.4), (p[0], foot - 4.2, p[2]))
            else:
                k.box(deckm, (2.0, 1.0, 2.0), (p[0], foot - 0.5, p[2]))
            legs.append((p, q))
        for h in (0.3, 0.65):
            bar(k, light, *(l[0] + (l[1] - l[0]) * h for l in legs), 0.4)
    # The road out to the berth, on piles.
    a, b = np.array((P(152, 175)[0], P(152, 175)[1])), np.array((P(150, 258)[0], P(150, 258)[1]))
    bar(k, deckm, (a[0], deck - 0.5, a[1]), (b[0], deck - 0.2, b[1]), 7.0, 0.9)
    for f in (-3.4, 3.4):
        guard(k, yellow, [(a[0] + f, deck, a[1]), (b[0] + f, deck + 0.3, b[1])], 3.0)
    for i in range(5):
        c = a + (b - a) * i / 5
        for f in (-2.6, 2.6):
            k.pipe(wet, [(c[0] + f, SEA - 6, c[1]), (c[0] + f, deck - 0.8, c[1])], 0.5, 7)
    o = join([silo.solid("silos"), raw.solid("raw"), clad.solid("clad"), shed.solid("shed"), tube.solid("tube"), k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.5, 10, True)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [elevator(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-60, 20, -30), 230, ((250, 12), (290, 25), (215, 6)), 1100)
        look(sys.argv[3] + "n", (-20, 22, 20), 110, ((270, 14),), 1100)
