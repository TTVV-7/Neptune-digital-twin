"""Waterfront Station for City Drive: the Canadian Pacific's red brick terminus of 1914, ten white Ionic columns along Cordova Street between two
pavilions, long wings with arched doors, and the hall behind over the tracks.
  python waterfront.py OUT waterfront-station [preview]    ( x north-east to the harbour, z south-east; y 0 Cordova Street, the tracks 8 m below )
Its plan is the open map's, its heights the public lidar's; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from arena import letters  # noqa: E402
from brickwork import arched, bar, edge, mass as massed, panes, sheet  # noqa: E402
from grand import bricks, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT = -9.0
FRONT, WALL, ROW = -17.3, -13.4, -16.55          # the entablature's face, the wall behind the columns, the columns' line
HALF, BAY = 21.75, 43.5 / 11


def build(name):
    k = Painted()
    rnd = np.random.default_rng(31)
    brick = Skin(picture("wfs_brick", np.clip(bricks(512, 512, 16, rnd, 0x9c5344, 0x763d33), 0, 1), 0.88), 2.6)
    trim = Skin(picture("wfs_trim", np.clip(np.ones((64, 64, 3)) * rgb(0xf0ede6) * (1 + 0.05 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.75), 4.0)
    grey = Skin(picture("wfs_panel", np.ones((16, 16, 3)) * rgb(0xc9ccca), 0.8), 4.0)
    green = Skin(copper("wfs_copper", 0xb4d3c0, 0x9cc0ad, 9), 4.6)
    pane = Skin(panes(), 1.0)
    top = Skin(picture("wfs_top", np.clip(np.ones((128, 128, 3)) * rgb(0xa59f94) * (1 + 0.12 * noise((128, 128), 19, 19, rnd))[..., None], 0, 1), 0.95), 12.0)
    white, dark, glass = mat("wfs_white", 0xf0ede6, 0.7), mat("wfs_awning", 0x2a2826, 0.85), mat("wfs_glass", 0x6d8790, 0.25)
    name_ = mat("wfs_letters", 0x8d7b56, 0.6)
    iron = mat("wfs_iron", 0x4c5657, 0.6)

    def window(F, s, y, d=0.0, w=1.3, h=2.1, frame=0.0, sill=True):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.03, 0.999)
        if frame:
            for q in (-1, 1):
                a, b = sorted((q * w / 2, q * (w / 2 + frame)))
                bar(trim, F, s + a, s + b, y - h / 2, y + h / 2 + frame, d, d + 0.14, False)
            bar(trim, F, s - w / 2, s + w / 2, y + h / 2, y + h / 2 + frame, d, d + 0.13)
        elif sill:
            bar(trim, F, s - w / 2 - 0.14, s + w / 2 + 0.14, y - h / 2 - 0.22, y - h / 2, d, d + 0.16)
            bar(trim, F, s - w / 2 - 0.1, s + w / 2 + 0.1, y + h / 2, y + h / 2 + 0.26, d, d + 0.06)

    def tall(F, s, y0, y1, d=0.0, w=1.9):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.03, i / 4, (i + 1) / 4, 0.001, 2 / 3 - 0.002)

    def scroll(F, s, d, y0, y1, r=0.68):
        """An Ionic column: base, shaft drawing in, a scroll each side of its head."""
        p, h = F(s, 0, d), y1 - y0
        bar(trim, F, s - r * 1.4, s + r * 1.4, y0, y0 + 0.28, d - r * 1.4, d + r * 1.4, False)
        k.turned(white, [(r * 1.34, y0 + 0.28), (r * 1.34, y0 + 0.44), (r * 1.1, y0 + 0.52), (r * 1.18, y0 + 0.66), (r, y0 + 0.8), (r * 0.99, y0 + h * 0.35), (r * 0.86, y1 - 0.8), (r * 1.0, y1 - 0.66), (r * 1.04, y1 - 0.36)], 20, (p[0], 0, p[2]))
        for q in (-1, 1):
            k.pipe(white, [F(s + q * r * 1.02, y1 - 0.56, d - r * 0.98), F(s + q * r * 1.02, y1 - 0.56, d + r * 1.02)], 0.33, 12)
            k.pipe(name_, [F(s + q * r * 1.02, y1 - 0.56, d + r * 1.02), F(s + q * r * 1.02, y1 - 0.56, d + r * 1.02 + 0.04)], 0.09, 6)
        bar(trim, F, s - r * 1.3, s + r * 1.3, y1 - 0.34, y1 + 0.02, d - r * 1.05, d + r * 1.1)

    def pilaster(F, s, y0, y1, d=0.0, w=1.2, out=0.3):
        bar(trim, F, s - w / 2, s + w / 2, y0, y1 - 0.55, d, d + out, False)
        bar(trim, F, s - w * 0.6, s + w * 0.6, y1 - 0.55, y1 + 0.01, d, d + out + 0.14)
        bar(trim, F, s - w * 0.6, s + w * 0.6, y0, y0 + 0.6, d, d + out + 0.12, False)

    # The plan, clockwise from the west. Its middle bay stands over the colonnade.
    T = [(-14.4, -59.5), (6.3, -59.6), (6.6, -36.0), (12.0, -14.0), (17.5, 4.0), (21.6, 20.0), (24.8, 38.4), (23.2, 42.6), (6.4, 47.2), (6.4, 58.2), (-14.4, 58.2),
         (-14.4, 34.0), (-17.8, 34.0), (-17.8, HALF)]
    low = T + [(WALL, HALF), (WALL, -HALF), (-17.8, -HALF), (-17.8, -34.2), (-14.4, -34.2)]
    high = T + [(FRONT, HALF), (FRONT, -HALF), (-17.8, -HALF), (-17.8, -34.2), (-14.4, -34.2)]
    massed(brick, low, FOOT, 10.2, False)
    massed(brick, high, 10.2, 17.2, False)
    trim.poly((FRONT, 10.2, HALF), (WALL, 10.2, HALF), (WALL, 10.2, -HALF), (FRONT, 10.2, -HALF))      # the ceiling over the columns
    top.poly(*[(x, 16.9, z) for x, z in reversed(high)])

    # Mouldings that run right round ( mitred at the corners ).
    k.band(white, high, [(0.0, 10.2), (0.1, 10.2), (0.1, 10.55), (0.18, 10.56), (0.18, 10.95), (0.42, 11.15), (0.42, 11.32), (0, 11.38)])
    k.band(white, high, [(0.0, 12.55), (0.18, 12.6), (0.3, 12.85), (0.72, 13.0), (0.72, 13.2), (0.1, 13.42), (0.1, 13.6), (0, 13.6)])
    k.band(white, high, [(0.0, 16.95), (0.2, 17.0), (0.26, 17.3), (0.95, 17.5), (1.02, 17.85), (0.2, 17.98), (-0.55, 17.98)])
    k.band(white, low, [(0.0, -0.6), (0.22, -0.6), (0.22, 0.75), (0.1, 0.86), (0, 0.86)])

    front = edge((FRONT, HALF), (FRONT, -HALF))
    south, north = edge((-17.8, 34.0), (-17.8, HALF)), edge((-17.8, -HALF), (-17.8, -34.2))
    wings = edge((-14.4, 58.2), (-14.4, 34.0)), edge((-14.4, -34.2), (-14.4, -59.5))

    def teeth(F, s0, s1, step=0.42):
        n = round((s1 - s0) / step)
        for i in range(n):
            s = s0 + (s1 - s0) * (i + 0.5) / n
            bar(trim, F, s - 0.1, s + 0.1, 17.02, 17.26, 0.1, 0.42)

    def beads(F, s, n, step=0.52):
        """The row of little white corbels under the cornice."""
        for i in range(n):
            q = s + (i - (n - 1) / 2) * step
            bar(trim, F, q - 0.1, q + 0.1, 16.38, 16.62, 0, 0.16)

    def pier(F, s, w=1.25):
        """The brick strip between two attic windows, two white courses across its head."""
        bar(brick, F, s - w / 2, s + w / 2, 13.6, 16.2, 0, 0.09, False)
        bar(trim, F, s - w / 2 - 0.12, s + w / 2 + 0.12, 16.2, 16.4, 0, 0.16)
        bar(trim, F, s - w / 2 + 0.2, s + w / 2 - 0.2, 16.58, 16.78, 0, 0.12)

    # The colonnade.
    back, deep = edge((WALL, HALF), (WALL, -HALF)), ROW - FRONT
    for i in range(10):
        scroll(front, (i - 4.5) * BAY, -deep, 0.05, 10.2)
    for i in range(11):
        s = (i - 5) * BAY
        window(front, s, 14.75, 0.0, 1.35, 2.2, 0.32)
        beads(front, s, 4)
        if abs(i - 5) > 2:
            bar(grey, front, s - 0.62, s + 0.62, 11.65, 12.3, 0, 0.05)
        tall(back, s, 0.9, 6.7, 0.0, 2.3)
        bar(trim, back, s - 1.32, s + 1.32, 6.7, 7.75, 0, 0.16)
        for y in (0.9, 4.0):
            bar(trim, back, s - 1.15, s + 1.15, y - 0.12, y + 0.1, 0.03, 0.16)
        c = back(s, 8.95, 0.05)
        if i % 2:
            k.poly(white, back(s, 8.3, 0.06), back(s - 0.75, 8.95, 0.06), back(s, 9.6, 0.06), back(s + 0.75, 8.95, 0.06))
        else:
            k.poly(white, *[(c[0] - 0.01, c[1] + 0.58 * math.sin(math.tau * j / 16), c[2] + 0.58 * math.cos(math.tau * j / 16)) for j in range(16)])
    for i in range(12):
        s = (i - 5.5) * BAY
        if 0 < i < 11:
            pier(front, s)
            bar(brick, back, s - 0.62, s + 0.62, 0.86, 9.6, 0, 0.35, False)
            bar(trim, back, s - 0.76, s + 0.76, 9.6, 10.19, 0, 0.5)
    bar(grey, front, -8.6, 8.6, 11.52, 12.42, 0, 0.09)
    letters(k, name_, "CANADIAN  \u00b7  PACIFIC  \u00b7  RAILWAY", 0.52, lambda a, h, o: front(-a, 11.72 + h, 0.1 + o * 0.25))
    teeth(front, -HALF, HALF)
    bar(top, front, -HALF, HALF, -0.6, 0.05, -4.4, 0.55)       # the pavement under it
    # Its balustrade: groups of turned balusters between solid posts.
    for i in range(12):
        s = (i - 5.5) * BAY
        a, b = max(-HALF, s - 0.62), min(HALF, s + 0.62)
        bar(trim, front, a, b, 17.95, 19.5, -0.55, 0.05)
        bar(green, front, a - 0.05, b + 0.05, 19.5, 19.62, -0.65, 0.14)
        if i < 11:
            a, b = s + 0.62, s + BAY - 0.62
            bar(trim, front, a, b, 17.95, 18.18, -0.45, -0.05)
            bar(trim, front, a, b, 19.12, 19.38, -0.5, 0.0)
            if i in (4, 5, 6):                                # ( solid over the name )
                bar(trim, front, a, b, 18.18, 19.12, -0.42, -0.08, False)
                continue
            for j in range(6):
                p = front(a + (b - a) * (j + 0.5) / 6, 0, -0.25)
                k.turned(white, [(0.1, 18.15), (0.16, 18.42), (0.07, 18.8), (0.12, 19.13)], 6, (p[0], 0, p[2]))
    # The awnings over the doors, three black domes in a row.
    for i in range(3):
        s = (i - 1) * 3.5
        rows = []
        for y, r in ((2.75, 1.0), (3.3, 1.0), (3.9, 0.9), (4.4, 0.68), (4.75, 0.36), (4.85, 0.03)):
            rows.append([front(s + 1.72 * r * math.cos(math.tau * j / 18), y, 0.7 + 2.0 * r * math.sin(math.tau * j / 18)) for j in range(18)])
        k.grid(dark, rows, True, 30)
        bar(trim, front, s - 0.6, s + 0.6, 2.85, 3.0, 2.68, 2.72)

    # The pavilions: a pair of columns before an arched door, between white pilasters.
    for F, q in ((south, 1), (north, -1)):
        h = F.long / 2
        for s in (-1, 1):
            pilaster(F, s * (h - 1.75), 0.05, 10.2, 0.0, 1.45, 0.36)
            scroll(F, s * 2.35, 0.28, 0.05, 10.2, 0.66)
            window(F, s * 3.6, 14.75, 0, 0.62, 2.2)
            pier(F, s * 4.75, 1.1)
            pier(F, s * 2.2, 1.1)
            bar(trim, F, s * (h - 1.0) - 0.5, s * (h - 1.0) + 0.5, 11.6, 12.35, 0, 0.07)
        arched(trim, pane, 0.0, F, 0, 0.9, 5.0, 1.25, 0.0, 0.34, 0.2)
        window(F, 0, 8.6, 0, 1.5, 1.7)
        window(F, 0, 14.75, 0, 1.35, 2.2, 0.32)
        beads(F, 0, 4)
        bar(grey, F, -2.6, 2.6, 11.6, 12.35, 0, 0.06)
        teeth(F, -h, h)
        a, b = -h, h
        bar(trim, F, a, b, 17.95, 19.7, -0.6, 0.02)           # a solid parapet with sunk panels, copper on its head
        bar(green, F, a - 0.1, b + 0.1, 19.7, 19.85, -0.7, 0.16)
        for s0, s1 in ((-h + 0.5, -2.6), (-2.1, 2.1), (2.6, h - 0.5)):
            bar(trim, F, s0, s1, 18.3, 19.4, 0.02, 0.1)
        z0, z1 = sorted((q * HALF, q * 34.0))
        for G in (edge((-17.8, z0), (-8.2, z0)), edge((-8.2, z1), (-17.8, z1))):
            bar(trim, G, -G.long / 2 + 0.62, G.long / 2, 17.9, 19.68, -0.6, 0.0)
        # ( The brick lantern behind it, its low gable to the street, copper mouldings up both slopes. )
        z0, z1, x0, x1, lift = z0 + 1.6, z1 - 1.6, -15.2, -6.4, 0.0 if q < 0 else -1.7
        y0, y1, zm = 21.6 + lift, 24.4 + lift, (z0 + z1) / 2
        massed(brick, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 16.5, y0, False)
        for x, turn in ((x0, 1), (x1, -1)):
            tri = [(x, y0, z1), (x, y0, z0), (x, y1, zm)]
            brick.poly(*(tri if turn > 0 else tri[::-1]))
        for zz, sgn in ((z0, -1), (z1, 1)):
            e = zz + sgn * 0.6
            yy = y0 - 0.6 * (y1 - y0) / abs(zz - zm)
            slab = [(x0 - 0.6, yy, e), (x1 + 0.6, yy, e), (x1 + 0.6, y1, zm), (x0 - 0.6, y1, zm)]
            over = [(x, y + 0.32, z) for x, y, z in slab]
            green.poly(*(over if sgn > 0 else over[::-1]))
            green.poly(*(slab[::-1] if sgn > 0 else slab))
            for m, n in ((0, 3), (1, 2)):
                quad = [slab[m], slab[n], over[n], over[m]]
                green.poly(*quad)
                green.poly(*quad[::-1])
            quad = [slab[1], slab[0], over[0], over[1]]
            green.poly(*(quad if sgn < 0 else quad[::-1]))
        k.pipe(white, [((x0 + x1) / 2, y1, zm), ((x0 + x1) / 2, y1 + 7.5, zm)], 0.07, 5)

    # The wings, and every other wall down to the tracks.
    def wing(F, s0, s1, n, doors=True, foot=0.0):
        step = (s1 - s0) / n
        for i in range(n + 1):
            s = min(max(s0 + step * i, s0 + 0.35), s1 - 0.35)
            bar(brick, F, s - 0.34, s + 0.34, 0.86, 9.55, 0, 0.13, False)
            bar(trim, F, s - 0.46, s + 0.46, 9.55, 10.19, 0, 0.26)
            pier(F, s, 0.7)
        for i in range(n):
            s = s0 + step * (i + 0.5)
            if doors:
                arched(trim, pane, 0.25 * int(rnd.integers(4)), F, s, 0.9, 3.7, 1.0, 0.0, 0.28, 0.16)
            else:
                window(F, s, 3.2, 0, 1.7, 2.8)
            bar(trim, F, s - 0.5, s + 0.5, 5.75, 6.25, 0, 0.08)
            for q in (-0.55, 0.55):
                window(F, s + q, 8.2, 0, 0.72, 2.3, 0, False)
                window(F, s + q, 14.9, 0, 0.72, 2.0, 0, False)
            for y in (7.05, 13.9):
                bar(trim, F, s - 1.05, s + 1.05, y - 0.22, y, 0, 0.16)
            bar(trim, F, s - 1.0, s + 1.0, 15.9, 16.14, 0, 0.08)
            bar(grey, F, s - 0.42, s + 0.42, 11.7, 12.3, 0, 0.06)
            if foot < -3:
                window(F, s, -2.6, 0, 1.7, 2.2)
        m = round((s1 - s0) / 1.15)
        for i in range(m):                                    # a crest of leaves along the gutter
            p, a, b, c = (s0 + (s1 - s0) * (i + 0.5) / m), 0.3, 18.0, 0.5
            k.poly(white, F(p + a, b, c), F(p - a, b, c), F(p - 0.12, b + 0.55, c + 0.1), F(p + 0.12, b + 0.55, c + 0.1))
            k.poly(white, F(p - a, b, c - 0.1), F(p + a, b, c - 0.1), F(p + 0.12, b + 0.55, c), F(p - 0.12, b + 0.55, c))

    for F in wings:
        wing(F, -F.long / 2, F.long / 2, 6)
    ring = T[:12]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        F = edge(a, b)
        if i == 10 or F.long < 6:
            continue
        wing(F, -F.long / 2, F.long / 2, max(2, round(F.long / 4.6)), False, 0.0 if i in (0, 7, 8, 9) else FOOT)

    # The hall behind, higher, its long side along the tracks.
    hall = [(-8.0, -58.6), (5.3, -58.6), (5.7, -35.9), (11.1, -13.8), (16.6, 4.2), (20.6, 19.9), (23.6, 37.8), (22.4, 41.8), (5.4, 46.4), (5.4, 53.0), (-8.0, 53.0),
            (-8.0, HALF), (5.8, HALF), (-3.4, -HALF), (-8.0, -HALF)]
    massed(brick, hall, 16.5, 21.0, False)
    top.poly(*[(x, 21.1, z) for x, z in reversed(hall)])
    k.band(white, hall, [(0.0, 20.5), (0.3, 20.6), (0.42, 20.95), (0.42, 21.2), (-0.5, 21.25)])
    for a, b in zip(hall, hall[1:] + hall[:1]):
        F = edge(a, b)
        n = int(F.long / 3.4)
        if F.long < 8 or F(0, 0)[0] < -7.9:
            continue
        for i in range(n):
            window(F, F.long * ((i + 0.5) / n - 0.5), 19.0, 0, 1.6, 1.7)
    for z0, z1 in ((-58.4, -34.6), (34.4, 52.8)):                # the wings' own slope up to it
        green.poly((-14.0, 17.9, z0), (-14.0, 17.9, z1), (-8.0, 20.7, z1), (-8.0, 20.7, z0))
        for z, turn in ((z0, 1), (z1, -1)):
            tri = [(-14.0, 17.0, z), (-14.0, 17.9, z), (-8.0, 20.7, z), (-8.0, 17.0, z)]
            brick.poly(*(tri[::-1] if turn < 0 else tri))
            brick.poly(*(tri if turn < 0 else tri[::-1]))
    # A penthouse, roof lights over the ticket hall, vents.
    massed(brick, [(3.6, 35.6), (8.8, 35.6), (8.8, 43.0), (3.6, 43.0)], 20, 25.2, True, 0.0, top)
    for z in (-14.0, -5.0, 4.0, 13.0):
        x = -9.0
        for q in (-1, 1):
            quad = [(x - 4, 17.6, z + q * 2.2), (x + 3.4, 17.6, z + q * 2.2), (x + 3.4, 19.0, z), (x - 4, 19.0, z)]
            k.poly(glass, *(quad if q > 0 else quad[::-1]))
        for xx, turn in ((x - 4, 1), (x + 3.4, -1)):
            tri = [(xx, 17.6, z + 2.2), (xx, 17.6, z - 2.2), (xx, 19.0, z)]
            k.poly(white, *(tri if turn > 0 else tri[::-1]))
        k.box(white, (7.6, 0.75, 4.6), (x - 0.3, 16.86, z))
        for j in range(5):
            for q in (-1, 1):
                k.pipe(white, [(x - 4 + j * 1.85, 17.65, z + q * 2.2), (x - 4 + j * 1.85, 19.05, z)], 0.05, 4)
    for x, z in ((0.5, -50), (0.0, -42), (14.0, 14.0), (16.0, 27.0), (10, 0)):
        k.box(iron, (2.6, 1.3, 1.9), (x, 21.05, z))

    skins = [skin.solid("wfs" + str(i)) for i, skin in enumerate((brick, trim, grey, green, pane, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 8.0, 0.55, 12, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 9, 0), 120, ((250, 8), (295, 22), (60, 20), (270, 60)), 900)
