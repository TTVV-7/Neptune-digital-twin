"""The Vancouver Art Gallery for City Drive: Francis Rattenbury's courthouse of 1911, its dome and two great porches, the annex beside it
with a temple front of its own, and the steps up from Robson Square.
  python vangallery.py OUT art-gallery [preview]    ( x north-east to Georgia Street, z south-east to Howe Street; y 0 the street )
Its plan is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import bar, edge, mass as massed, panes, rect, sheet  # noqa: E402
from grand import ashlar, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT = -3.5
BELT, LOW, HIGH, RIDGE, ATTIC = 4.7, 13.6, 16.5, 18.6, 20.1


def build(name):
    k = Painted()
    rnd = np.random.default_rng(19)
    stone = Skin(picture("vag_ash", np.clip(ashlar(512, 512, 64, rnd, 0xdcd6ca), 0, 1), 0.86), 5.6)
    rough = Skin(picture("vag_base", np.clip(ashlar(256, 256, 64, rnd, 0xc4beb2) * (1 + 0.1 * noise((256, 256), 9, 9, rnd))[..., None], 0, 1), 0.94), 3.6)
    trim = Skin(picture("vag_trim", np.clip(np.ones((128, 128, 3)) * rgb(0xe3ddd0) * (1 + 0.07 * noise((128, 128), 20, 20, rnd) + 0.04 * noise((128, 128), 4, 4, rnd))[..., None], 0, 1), 0.82), 4.0)
    green = Skin(copper("vag_copper", 0x8fb8a6, 0x6f9c8c, 5), 5.0)
    dome = Skin(copper("vag_dome", 0x8d9a86, 0x6d8878, 8), 5.0)
    pane = Skin(panes(), 1.0)
    paving = Skin(picture("vag_floor", np.clip(ashlar(256, 256, 64, rnd, 0x9d9a93), 0, 1), 0.93), 5.0)
    top = Skin(picture("vag_top", np.clip(np.ones((64, 64, 3)) * rgb(0xa39e96) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    dark, white = mat("vag_dark", 0x2e3234, 0.6), mat("vag_cloth", 0xe9e6de, 0.85)
    shaft, red = mat("vag_shaft", 0xded8cb, 0.85), mat("vag_red", 0x9c2430, 0.85)
    glass, wood, hedge = mat("vag_glass", 0x6d8288, 0.25), mat("vag_wood", 0x8a6648, 0.8), mat("vag_hedge", 0x3f5a30, 0.95)
    verdi = mat("vag_verdi", 0x7fae9b, 0.75)

    def mass(skin, ring, y0, y1, roof=True, drop=0.0):
        massed(skin, ring, y0, y1, roof, drop, top)

    def window(F, s, y, d=0.0, w=1.35, h=2.1, sill=True):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.03, 0.999)
        if sill:
            bar(trim, F, s - w / 2 - 0.2, s + w / 2 + 0.2, y - h / 2 - 0.25, y - h / 2, d, d + 0.2)

    def tall(F, s, y0, y1, d=0.0, w=1.9):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.03, i / 4, (i + 1) / 4, 0.001, 2 / 3 - 0.002)

    def spots(long, n, at=0.0):
        return [at + long * ((i + 0.5) / n - 0.5) for i in range(n)]

    def cornice(F, s0, s1, y, d=0.0, big=1.0, teeth=True, turn=(0, 0)):
        """An entablature: a plain band, a row of teeth, a shelf standing well out."""
        def band(y0, y1, out):                                 # each runs on past a corner by just what it stands out
            e = out * big - 0.012
            bar(trim, F, s0 - turn[0] * e, s1 + turn[1] * e, y - y0 * big, y - y1 * big, d, d + out * big)

        band(1.5, 1.35, 0.14)
        band(0.8, 0.5, 0.2)
        if teeth:
            n = max(2, round((s1 - s0) / 0.72))
            for i in range(n):
                s = s0 + (s1 - s0) * (i + 0.5) / n
                bar(trim, F, s - 0.17, s + 0.17, y - 0.5 * big, y - 0.28 * big, d, d + 0.42 * big)
        band(0.28, 0, 0.66)

    def parapet(F, s0, s1, y, d=0.0, tall_=1.05):
        """A stone parapet with groups of balusters let into it."""
        bar(trim, F, s0, s1, y, y + tall_, d - 0.45, d)
        bar(trim, F, s0, s1, y + tall_ - 0.18, y + tall_, d, d + 0.14, False)
        n = max(1, round((s1 - s0) / 4.6))
        for s in spots(s1 - s0, n, (s0 + s1) / 2):
            for i in range(6):
                q = s + (i - 2.5) * 0.34
                k.poly(dark, F(q + 0.09, y + 0.2, d + 0.03), F(q - 0.09, y + 0.2, d + 0.03), F(q - 0.09, y + 0.75, d + 0.03), F(q + 0.09, y + 0.75, d + 0.03))

    def column(F, s, d, y0, y1, r=0.62):
        """Ionic: a round base, a shaft drawing in, a scroll at each side of its head."""
        p = F(s, 0, d)
        h = y1 - y0
        k.turned(shaft, [(r * 1.36, y0), (r * 1.36, y0 + 0.2), (r * 1.12, y0 + 0.26), (r * 1.22, y0 + 0.42), (r, y0 + 0.55), (r * 0.99, y0 + h * 0.35), (r * 0.86, y1 - 0.75), (r * 1.02, y1 - 0.62), (r * 1.05, y1 - 0.35)], 18, (p[0], 0, p[2]))
        for q in (-1, 1):
            k.pipe(shaft, [F(s + q * r * 0.98, y1 - 0.52, d - r * 0.95), F(s + q * r * 0.98, y1 - 0.52, d + r * 0.95)], 0.29, 10)
        bar(trim, F, s - r * 1.25, s + r * 1.25, y1 - 0.34, y1, d - r * 1.05, d + r * 1.05)

    def pilaster(F, s, y0, y1, d=0.0, w=1.0, out=0.28):
        bar(trim, F, s - w / 2, s + w / 2, y0, y1 - 0.5, d, d + out, False)
        bar(trim, F, s - w * 0.62, s + w * 0.62, y1 - 0.5, y1, d, d + out + 0.16)
        bar(trim, F, s - w * 0.62, s + w * 0.62, y0, y0 + 0.4, d, d + out + 0.12, False)

    def pediment(F, half, y0, y1, d, deep, eye=True):
        """A gable end: its stone field, and mouldings up both slopes that stand out over it."""
        skin = stone
        skin.poly(F(half, y0, d), F(-half, y0, d), F(0, y1, d))
        for q in (-1, 1):
            n = math.hypot(half, y1 - y0)
            ny = half / n
            for (lo, hi, out) in ((0.0, 0.3, 0.7), (-0.32, 0.0, 0.42)):
                a0, a1 = (q * (half + 0.6), y0 + lo * ny - 0.2), (0, y1 + lo / ny + 0.05)
                b0, b1 = (q * (half + 0.6), y0 + hi * ny - 0.2), (0, y1 + hi / ny + 0.05)
                front = [F(*a0, d + out), F(*a1, d + out), F(*b1, d + out), F(*b0, d + out)]
                trim.poly(*(front if q < 0 else front[::-1]))
                under = [F(*a0, d), F(*a1, d), F(*a1, d + out), F(*a0, d + out)]
                trim.poly(*(under if q < 0 else under[::-1]))
                if hi > 0.1:
                    over = [F(*b0, d + out), F(*b1, d + out), F(*b1, d - deep), F(*b0, d - deep)]
                    green.poly(*(over if q < 0 else over[::-1]))
        if eye:
            for r, m, o in ((0.78, trim, 0.1), (0.5, None, 0.14)):
                pts = [F(r * 1.25 * math.cos(a), y0 + (y1 - y0) * 0.42 + r * math.sin(a), d + o) for a in [math.tau * i / 14 for i in range(14)]][::-1]
                k.poly(dark, *pts) if m is None else m.poly(*pts)

    def gabled(x0, x1, z0, z1, y0, y1, axis):
        """A copper roof of low pitch over a plan, its ridge along x or z."""
        if axis == "z":
            m = (x0 + x1) / 2
            green.poly((m, y1, z0), (m, y1, z1), (x1 + 0.4, y0, z1), (x1 + 0.4, y0, z0))
            green.poly((m, y1, z1), (m, y1, z0), (x0 - 0.4, y0, z0), (x0 - 0.4, y0, z1))
        else:
            m = (z0 + z1) / 2
            green.poly((x1, y1, m), (x0, y1, m), (x0, y0, z1 + 0.4), (x1, y0, z1 + 0.4))
            green.poly((x0, y1, m), (x1, y1, m), (x1, y0, z0 - 0.4), (x0, y0, z0 - 0.4))

    def wall(F, s0, s1, n, base=True, wide=1.35):
        """A plain stretch: windows in the rough foot, a row of tall ones, a row of low ones."""
        for s in spots(s1 - s0, n, (s0 + s1) / 2):
            window(F, s, 2.6, 0.25, wide * 0.9, 2.2, False)
            window(F, s, 7.2, 0, wide, 2.7)
            window(F, s, 10.8, 0, wide, 1.7)

    def footing(F, s0, s1):
        bar(rough, F, s0, s1, FOOT, BELT - 0.4, 0, 0.25)
        bar(trim, F, s0, s1, BELT - 0.4, BELT, 0, 0.42)

    # ---- the courthouse
    X0, X1, Z0, Z1 = -16.8, 16.3, -26.2, 35.5
    C0, C1, D0, D1 = -17.5, 16.9, -4.6, 13.8                   # its middle, under the dome
    MID = (D0 + D1) / 2
    main = rect(X0, X1, Z0, Z1)
    mass(stone, main, FOOT, LOW, drop=0.0)
    for i, (a, b) in enumerate(zip(main, main[1:] + main[:1])):
        F = edge(a, b)
        h = F.long / 2
        footing(F, -h - 0.24, h + 0.24)
        cornice(F, -h, h, LOW, turn=(1, 1))
        if i in (1, 3):                                        # the long sides, left and right of the middle
            sgn = 1 if i == 1 else -1
            for z0, z1, n in ((Z0, D0, 6), (D1, Z1, 6)):
                s0, s1 = sorted(((z0 - (Z0 + Z1) / 2) * sgn, (z1 - (Z0 + Z1) / 2) * sgn))
                wall(F, s0 + 0.6, s1 - 0.6, n)
                parapet(F, s0, s1, LOW)
                for s in (s0 + 0.6, s1 - 0.6):
                    pilaster(F, s, BELT, LOW - 1.5)
        else:
            for q in (-1, 1):
                s0, s1 = sorted((q * h, q * 6.6))
                wall(F, s0 + 0.5, s1 - 0.5, 3)
                parapet(F, s0, s1, LOW)
                for s in (s0 + 0.55, s1 - 0.55):
                    pilaster(F, s, BELT, LOW - 1.5)
            for s in spots(11.5, 5):
                window(F, s, 2.6, 0.25, 1.3, 2.2, False)
                tall(F, s, 5.6, 11.4, 0, 1.6)
            for j in range(6):
                pilaster(F, (j - 2.5) * 2.3, BELT, LOW - 1.5, 0, 0.62)
    mass(stone, rect(-6.2, 6.1, Z0, Z1), LOW, HIGH, False)
    gabled(-6.2, 6.1, Z0, Z1, HIGH, RIDGE, "z")
    for a, b in (((-6.2, Z0), (6.1, Z0)), ((6.1, Z1), (-6.2, Z1))):
        pediment(edge(a, b), 6.15, HIGH, RIDGE, 0, 2.0)
    for a, b in (((6.1, Z0), (6.1, Z1)), ((-6.2, Z1), (-6.2, Z0))):
        F = edge(a, b)
        cornice(F, -F.long / 2, F.long / 2, HIGH, 0, 0.6, False)
        for s in spots(F.long, 14):
            if abs(s - (MID - (Z0 + Z1) / 2) * (1 if a[0] > 0 else -1)) > 9.5:
                window(F, s, 15.0, 0, 2.0, 1.1, False)
    # The middle: a block to the attic, and on both its fronts a porch of columns.
    ring = rect(C0, C1, D0, D1)
    mass(stone, ring, FOOT, ATTIC, True, 0.0)
    for i, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
        F = edge(a, b)
        h = F.long / 2
        bar(trim, F, -h - 0.4, h + 0.4, ATTIC - 0.35, ATTIC + 0.1, -0.3, 0.42)
        bar(trim, F, -h, h, ATTIC - 1.0, ATTIC - 0.8, 0, 0.14)
        cornice(F, -h, h, HIGH - 0.4, 0, 0.9, turn=(1, 1))
        if i in (1, 3):
            footing(F, -h, h)
            for q in (-1, 1):
                window(F, q * 7.9, 7.3, 0, 1.6, 2.9)
                window(F, q * 7.9, 11.3, 0, 1.5, 2.0)
                window(F, q * 7.9, 2.6, 0.25, 1.3, 2.2, False)
                pilaster(F, q * (h - 0.55), BELT, HIGH - 1.75, 0, 1.0)
            P, cols, y0, y1 = 6.5, 6, 5.3, 13.0
            out = 2.9 if i == 3 else 4.1                       # how far the porch stands out
            bar(rough, F, -P, P, FOOT, y0, 0, out + 0.55)
            bar(trim, F, -P - 0.2, P + 0.2, y0 - 0.35, y0, 0, out + 0.8)
            for j in range(cols):
                s = -P + 0.75 + (2 * P - 1.5) * j / (cols - 1)
                column(F, s, out - 0.55, y0, y1)
                pilaster(F, s, y0, y1, 0, 0.95, 0.2)
            for j in range(cols - 1):
                s = -P + 0.75 + (2 * P - 1.5) * (j + 0.5) / (cols - 1)
                if i == 3:                                     # banners hang between the columns
                    tall(F, s, y0 + 0.2, y1 - 1.0, 0, 1.3)
                    bar(trim, F, s - 0.52, s + 0.52, y1 - 0.75, y1 - 0.6, out - 0.7, out - 0.55)
                    k.box(red, (1.05, 6.2, 0.06), (s, y1 - 6.9, out - 0.62), F)
                else:
                    tall(F, s, y0 + 0.1, y0 + 4.4, 0, 1.45)
                    window(F, s, y1 - 1.6, 0, 1.3, 1.6)
            bar(stone, F, -P, P, y1, y1 + 1.0, 0, out)
            bar(trim, F, -P - 0.05, P + 0.05, y1 + 0.35, y1 + 0.5, 0, out + 0.1)
            cornice(F, -P, P, 14.8, out, 0.8, turn=(1, 1))
            for q in (-1, 1):
                E = edge(*((F(q * P, 0, 0)[::2], F(q * P, 0, out)[::2])[::q]))
                bar(trim, E, -out / 2, out / 2, 14.55, 14.8, 0, 0.5)
            pediment(F, P, 14.8, 17.7, out - 0.25, out - 0.3, False)
        else:
            for s in (-12.5, -9.0, 9.0, 12.5):
                window(F, s, 15.0, 0, 1.4, 1.2, False)
    # The drum, square with its corners cut, and the ribbed copper dome.
    cx, cz, w, c_ = -0.2, 4.6, 6.7, 2.4
    drum = [(cx - w, cz + w - c_), (cx - w, cz - w + c_), (cx - w + c_, cz - w), (cx + w - c_, cz - w), (cx + w, cz - w + c_), (cx + w, cz + w - c_), (cx + w - c_, cz + w), (cx - w + c_, cz + w)]
    mass(stone, drum, ATTIC - 0.2, 24.4, [list(range(8))])
    for a, b in zip(drum, drum[1:] + drum[:1]):
        F = edge(a, b)
        h = F.long / 2
        bar(trim, F, -h - 0.2, h + 0.2, 24.0, 24.5, -0.2, 0.55)
        bar(trim, F, -h - 0.08, h + 0.08, 23.3, 23.5, 0, 0.18)
        bar(trim, F, -h - 0.1, h + 0.1, ATTIC, ATTIC + 0.6, 0, 0.24, False)
        if h > 3:
            for q in (-1, 1):
                pilaster(F, q * (h - 0.6), ATTIC + 0.5, 23.4, 0, 0.8, 0.16)
        else:
            window(F, 0, 22.0, 0, 1.1, 1.7, False)
    R, n = 5.95, 32
    arc = [(R + 0.35, 24.4), (R + 0.35, 24.9)] + [(R * math.cos(t), 24.9 + 4.3 * math.sin(t)) for t in [math.radians(74) * i / 8 for i in range(9)]]
    for (r0, y0), (r1, y1) in zip(arc, arc[1:]):
        for i in range(n):
            a, b = math.tau * i / n, math.tau * (i + 1) / n
            P = lambda r, y, t: (cx + r * math.cos(t), y, cz + r * math.sin(t))  # noqa: E731
            j = len(dome.pts)
            dome.pts += [P(r0, y0, a), P(r1, y1, a), P(r1, y1, b), P(r0, y0, b)]
            dome.at += [(i / 8, y0 / 5), (i / 8, y1 / 5), ((i + 1) / 8, y1 / 5), ((i + 1) / 8, y0 / 5)]
            dome.faces.append((j, j + 1, j + 2, j + 3))
    for i in range(n):
        a = math.tau * i / n
        k.pipe(verdi, [(cx + r * math.cos(a), y, cz + r * math.sin(a)) for r, y in arc[2:]], 0.07, 3)
        k.ball(dark, 0.17, (cx + 1.7 * math.cos(a), 29.45, cz + 1.7 * math.sin(a)), (1, 1, 1), 5, 4) if i % 2 == 0 else None
    k.turned(verdi, [(1.85, 28.9), (1.85, 29.25), (1.5, 29.3), (0.9, 29.55), (0, 29.6)], 20, (cx, 0, cz))

    # The rooftop room over the south wing, glass under a timber ceiling.
    k.box(glass, (4.6, 2.9, 17.5), (-11.6, LOW + 0.05, 24.2))
    k.box(wood, (8.4, 0.22, 20), (-12.0, 17.6, 24.2))
    k.box(white, (8.8, 0.25, 20.4), (-12.0, 17.82, 24.2))
    for z in (15.2, 21.2, 27.2, 33.2):
        k.pipe(dark, [(-15.8, LOW, z), (-15.8, 17.6, z)], 0.1, 6)

    # ---- the annex: a temple with a cross roof, low corners round it
    A0, A1, B0, B1 = -69.0, -29.7, -21.2, -7.2
    low = rect(-64.4, A1, -26.0, -1.8)
    mass(stone, low, FOOT, LOW, drop=0.0)
    mass(stone, rect(-64.0, A1, B0, B1), LOW, HIGH, False)
    gabled(A0, A1, B0, B1, HIGH, RIDGE, "x")
    mass(stone, rect(-55.2, -39.6, -26.02, -1.78), LOW - 0.5, HIGH, False)
    gabled(-55.2, -39.6, -26.0, -1.8, HIGH, RIDGE, "z")
    for i, (a, b) in enumerate(zip(low, low[1:] + low[:1])):
        F = edge(a, b)
        h = F.long / 2
        footing(F, -h - 0.24, h + 0.24)
        if i in (0, 2):                                        # the pedimented fronts
            m = (-47.4 - (-64.4 + A1) / 2) * (1 if i == 0 else -1)
            for q in (-1, 1):
                s0, s1 = (-h, m - 7.8) if q < 0 else (m + 7.8, h)
                cornice(F, s0, s1, LOW, turn=(q < 0, q > 0))
                parapet(F, s0, s1, LOW)
                wall(F, s0 + 0.7, s1 - 0.4, 3)
                pilaster(F, s0 + 0.55 if q < 0 else s1 - 0.55, BELT, LOW - 1.5)
            bar(stone, F, m - 7.8, m + 7.8, FOOT, HIGH - 0.2, 0, 0.7, False)
            bar(rough, F, m - 7.9, m + 7.9, FOOT, BELT - 0.4, 0.7, 0.95)
            bar(trim, F, m - 7.95, m + 7.95, BELT - 0.4, BELT, 0.7, 1.1)
            G = lambda s, y, d=0.0, F=F, m=m: F(s + m, y, d + 0.7)  # noqa: E731
            for s in spots(12.6, 5):
                window(G, s, 2.6, 0.25, 1.5, 2.4, False)
                tall(G, s, 5.3, 8.5, 0, 1.75)
                tall(G, s, 9.2, 12.4, 0, 1.75)
                bar(trim, G, s - 0.88, s + 0.88, 8.5, 9.2, 0, 0.16)
            for j in range(6):
                pilaster(G, (j - 2.5) * 2.52, BELT, 13.3, 0, 0.66)
            for q in (-1, 1):
                pilaster(G, q * 7.2, BELT, 13.3, 0, 1.0)
            cornice(G, -7.8, 7.8, HIGH, 0, 1.0, turn=(1, 1))
            pediment(G, 7.8, HIGH, RIDGE + 0.5, 0, 6.0)
        else:
            for q in (-1, 1):
                s0, s1 = sorted((q * h, q * 7.0))
                cornice(F, s0, s1, LOW, turn=(q < 0, q > 0))
                parapet(F, s0, s1, LOW)
                window(F, (s0 + s1) / 2, 2.6, 0.25, 1.3, 2.2, False)
                window(F, (s0 + s1) / 2, 7.2, 0, 1.35, 2.7)
                window(F, (s0 + s1) / 2, 10.8, 0, 1.35, 1.7)
    # Its temple front to Hornby Street: four columns between two piers, a band of letters too small to read from the road.
    F = edge((A0, B1), (A0, B0))
    h = F.long / 2
    deep = A0 + 64.4                                           # negative: back to the wall
    bar(rough, F, -h - 0.4, h + 0.4, FOOT, BELT, deep, 0.7)
    bar(trim, F, -h - 0.5, h + 0.5, BELT, BELT + 0.4, deep, 0.95)
    for q in (-1, 1):
        a, b = sorted((q * h, q * (h - 2.1)))
        bar(stone, F, a, b, BELT + 0.4, 13.0, deep, 0)
        bar(trim, F, a - 0.12, b + 0.12, 12.4, 13.0, -0.4, 0.16)
        bar(trim, F, a - 0.12, b + 0.12, BELT + 0.4, BELT + 0.9, -0.4, 0.16, False)
    for j in range(4):
        column(F, (j - 1.5) * 2.45, -0.8, BELT + 0.4, 13.0, 0.66)
    for j in range(3):
        tall(F, (j - 1) * 2.45, BELT + 0.6, 11.6, deep, 1.5)
    bar(stone, F, -h, h, 13.0, HIGH - 1.0, deep, 0)
    bar(trim, F, -h - 0.05, h + 0.05, 13.4, 13.55, deep, 0.1)
    for i in range(34):
        s = (i - 16.5) * 0.34
        if i % 7 != 5:
            k.box(wood, (0.2, 0.42, 0.05), (s, 14.0, 0.03), F)
    cornice(F, -h, h, HIGH, 0, 1.0, turn=(1, 1))
    pediment(F, h, HIGH, RIDGE + 0.4, 0, 3.0)
    # Two copper-hatted vents on its roof.
    for x, z in ((-57.0, -10.2), (-38.8, -11.4)):
        ring = rect(x - 2.0, x + 2.0, z - 2.0, z + 2.0)
        mass(stone, ring, 15, 20.2, False)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            window(edge(a, b), 0, 18.6, 0, 0.8, 1.7, False)
        o = 2.6
        k.box(verdi, (2 * o, 0.3, 2 * o), (x, 20.2, z))
        hat = rect(x - o, x + o, z - o, z + o)
        for a, b in zip(hat, hat[1:] + hat[:1]):
            green.poly((b[0], 20.5, b[1]), (a[0], 20.5, a[1]), (x, 21.5, z))
    # The link between the two, a stone passage and a long glass vault beside it.
    mass(stone, rect(-29.8, X0 + 0.2, -21.3, -15.4), FOOT, 12.6)
    F = edge((X0, -15.4), (-29.8, -15.4))
    cornice(F, -F.long / 2, F.long / 2, 12.6, 0, 0.7, False)
    mass(stone, rect(-29.8, X0 + 0.2, -15.4, -5.0), FOOT, 5.6)
    vault = [(-29.6 + 1.9 - 1.9 * math.cos(t), 7.4 + 1.6 * math.sin(t)) for t in [math.pi / 2 * i / 5 for i in range(6)]]
    prof = [(-29.6, 5.6)] + vault + [(X0, 9.0)]
    for (x0, y0), (x1, y1) in zip(prof, prof[1:]):
        k.poly(glass, (x0, y0, -5.0), (x1, y1, -5.0), (x1, y1, -15.4), (x0, y0, -15.4))
    k.poly(glass, *[(x, y, -5.0) for x, y in [(X0, 5.6)] + prof][::-1])
    for i in range(9):
        z = -5.0 - 10.4 * i / 8
        k.pipe(dark, [(x - 0.03, y + 0.03, z) for x, y in prof], 0.08, 4)

    # ---- the terrace over the way in, and the wide steps up from Robson Square
    T, Y = -30.6, 5.4
    mass(rough, [(T, 14.2), (T, -5.0), (C0, -5.0), (C0, 14.2)], FOOT, Y, True, 0.0)
    F = edge((T, 14.2), (T, -5.0))
    h = F.long / 2
    k.box(dark, (h * 2 - 5, 3.1, 0.1), (0, 0.1, 0.05), F)
    for s in spots(2 * h - 4, 6):
        p = F(s, 0, 1.7)
        k.turned(shaft, [(0.42, FOOT), (0.42, 3.3)], 14, (p[0], 0, p[2]))
    for s in spots(2 * h - 7, 5):
        sheet(pane, F, s - 1.1, s + 1.1, 0.15, 3.0, 0.12, 0.0, 0.25, 0.3, 0.62)
    bar(rough, F, -h, h, 3.3, 6.1, -0.3, 2.5)
    k.box(hedge, (2 * h - 1, 0.7, 1.1), (0, 6.0, 1.6), F)
    for z, x in ((-1.0, -26.5), (3.4, -26.8), (7.8, -26.4), (11.6, -26.6)):   # white tents on it
        for q in (-1.5, 1.5):
            for p in (-1.5, 1.5):
                k.pipe(dark, [(x + q, Y, z + p), (x + q, Y + 2.2, z + p)], 0.05, 4)
        base = rect(x - 1.8, x + 1.8, z - 1.8, z + 1.8)
        for a, b in zip(base, base[1:] + base[:1]):
            k.poly(white, (b[0], Y + 2.2, b[1]), (a[0], Y + 2.2, a[1]), (x, Y + 3.6, z))
            k.poly(white, (a[0], Y + 1.95, a[1]), (b[0], Y + 1.95, b[1]), (b[0], Y + 2.2, b[1]), (a[0], Y + 2.2, a[1]))
    n = 24
    foot_x, head_x = -39.5, -27.6
    for i in range(n):                                         # each step its own rise and tread, a landing half way
        t0 = foot_x + (head_x - foot_x - 2.2) * i / n + (2.2 if i >= n // 2 else 0)
        t1 = foot_x + (head_x - foot_x - 2.2) * (i + 1) / n + (2.2 if i + 1 >= n // 2 else 0)
        y0, y1 = Y * i / n, Y * (i + 1) / n
        F = edge((t0, 33.0), (t0, 14.2))
        h = F.long / 2
        rough.poly(F(h, y0 if i else FOOT), F(-h, y0 if i else FOOT), F(-h, y1), F(h, y1))
        paving.poly((t0, y1, 14.2), (t0, y1, 33.0), (max(t1, t0 + 0.01), y1, 33.0), (max(t1, t0 + 0.01), y1, 14.2))
    mass(rough, [(head_x, 33.0), (head_x, 14.2), (X0, 14.2), (X0, 33.0)], FOOT, Y, True, 0.02)
    for z in (14.2, 33.0):                                     # the walls beside them
        mass(rough, rect(-33.5, X0 + 0.1, z - 0.35, z + 0.35), FOOT, Y + 0.7)
        mass(rough, rect(foot_x - 0.4, -33.4, z - 0.35, z + 0.35), FOOT, 1.6)
    for z in (20.2, 27.0):
        a, b, c, d = (foot_x + 0.2, 1.0, z), (-34.8, Y / 2 + 1.0, z), (-32.4, Y / 2 + 1.0, z), (head_x, Y + 1.0, z)
        k.pipe(dark, [a, b, c, d], 0.05, 5)
        for p in (a, b, c, d):
            k.pipe(dark, [(p[0], p[1] - 1.05, p[2]), p], 0.04, 4)
    for x, z in ((-29.0, 13.0), (-26.0, 13.0), (-20.4, 16.0), (-20.4, 31.0), (-41.5, 15.0), (-41.5, 32.0)):   # planters
        y = Y if x > -31 else 0
        k.turned(shaft, [(0.62, y - 0.4), (0.72, y + 1.0), (0.6, y + 1.0), (0.5, y + 0.85), (0, y + 0.85)], 12, (x, 0, z))
        k.ball(hedge, 0.75, (x, y + 1.5, z), (1, 0.95, 1), 9, 7)

    # ---- the steps to Georgia Street
    F = edge((C1, D0), (C1, D1))
    for i in range(14):
        y1 = 5.0 * (1 - i / 14)
        d0 = 4.7 + 0.42 * i
        rough.poly(F(5.2, y1 - 0.36 if i < 13 else FOOT, d0 + 0.42), F(-5.2, y1 - 0.36 if i < 13 else FOOT, d0 + 0.42), F(-5.2, y1, d0 + 0.42), F(5.2, y1, d0 + 0.42))
        paving.poly(F(-5.2, y1, d0), F(5.2, y1, d0), F(5.2, y1, d0 + 0.42), F(-5.2, y1, d0 + 0.42))
    for q in (-1, 1):
        a, b = sorted((q * 5.2, q * 7.0))
        bar(rough, F, a, b, FOOT, 3.6, 0, 10.4)
        bar(trim, F, a - 0.1, b + 0.1, 3.6, 3.95, 0, 10.5)

    skins = [skin.solid("vag" + str(i)) for i, skin in enumerate((stone, rough, trim, green, dome, pane, paving, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 7.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-24, 9, 4), 105, ((225, 12), (190, 8), (60, 9), (110, 22)), 760)
