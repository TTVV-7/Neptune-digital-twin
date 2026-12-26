"""The Hotel Vancouver for City Drive: the railway's last castle, opened 1939. Two stone wings to the street, a tall spine between them,
corner pavilions, and the steep copper roof gone mint green with its chimney like a tower.
  python hotelvan.py OUT hotel-vancouver [preview]    ( x north-east to Georgia Street, z south-east to Hornby Street; y 0 the street )
Its plan is off OpenStreetMap, its heights off the public lidar; its look is from photos looked at only."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import arched, bar, edge, mass as massed, panes, rect, sheet  # noqa: E402
from grand import ashlar, bricks, copper  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

FOOT = -3.0
BASE, STEP, WING, EAVE, TOWER = 18.5, 38.5, 55.6, 74.0, 76.8       # the podium, the wings' two steps, the spine, its corner towers
FLOOR = 3.45


def build(name):
    k = Painted()
    rnd = np.random.default_rng(11)
    stone = Skin(picture("hvn_ash", np.clip(ashlar(512, 512, 43, rnd, 0xe2dacb), 0, 1), 0.86), 6.0)
    trim = Skin(picture("hvn_trim", np.clip(ashlar(256, 256, 64, rnd, 0xe9e2d5), 0, 1), 0.8), 4.0)
    brick = Skin(picture("hvn_brick", np.clip(bricks(512, 512, 8, rnd, 0xbdac93, 0x9d8b75), 0, 1), 0.92), 5.0)
    green = Skin(copper("hvn_copper", 0xa3d6c6, 0x86c1b0, 6), 5.2)
    pane = Skin(panes(), 1.0)
    top = Skin(picture("hvn_top", np.clip(np.ones((64, 64, 3)) * rgb(0x918c84) * (1 + 0.08 * noise((64, 64), 9, 9, rnd))[..., None], 0, 1), 0.95), 9.0)
    dark, bronze, awning = mat("hvn_dark", 0x34383a, 0.6), mat("hvn_bronze", 0x4d4437, 0.5), mat("hvn_awning", 0x3c4a45, 0.7)
    leaf = mat("hvn_leaf", 0x9ccdbd, 0.7)

    def mass(skin, ring, y0, y1, roof=True, drop=0.7):
        massed(skin, ring, y0, y1, roof, drop, top)

    def window(F, s, y, d=0.0, w=1.25, h=1.95):
        i = int(rnd.integers(8))
        sheet(pane, F, s - w / 2, s + w / 2, y - h / 2 - 0.12, y + h / 2, d + 0.03, i / 8 + 0.002, (i + 1) / 8 - 0.002, 2 / 3 + 0.002, 0.999)

    def tall(F, s, y0, y1, d=0.0, w=1.9):
        i = int(rnd.integers(4))
        sheet(pane, F, s - w / 2, s + w / 2, y0, y1, d + 0.03, i / 4, (i + 1) / 4, 0.001, 2 / 3 - 0.002)

    def spots(long, n):
        return [long * ((i + 0.5) / n - 0.5) for i in range(n)]

    def cornice(F, s0, s1, y, d=0.0, big=1.0):
        bar(trim, F, s0, s1, y - 0.75 * big, y - 0.35 * big, d, d + 0.22 * big)
        bar(trim, F, s0, s1, y - 0.35 * big, y + 0.1, d, d + 0.42 * big)

    def corbels(F, s0, s1, y, d, tall_=1.5, out=0.8, every=1.15):
        """A gallery carried on a row of brackets."""
        n = max(2, round((s1 - s0) / every))
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            bar(trim, F, s - 0.24, s + 0.24, y - tall_, y, d, d + out * 0.6)
            bar(trim, F, s - 0.24, s + 0.24, y - tall_ * 0.5, y, d + out * 0.6, d + out)
        bar(trim, F, s0 - 0.24, s1 + 0.24, y, y + 0.9, d, d + out + 0.1)

    def crest(F, s, y, d, w=2.2):
        """A carved shield on a stepped stone, on the skyline."""
        for a, h in ((1.0, 0.9), (0.66, 1.7), (0.3, 2.4)):
            bar(trim, F, s - w * a / 2, s + w * a / 2, y - 0.4, y + h, d - 0.5, d + 0.25 - 0.06 * a)
        p = F(s, y + 0.75, d + 0.22)
        k.ball(dark, 0.42, p, (1, 1.2, 1), 8, 6)

    def beast(x, z, y, ax, az):
        """A stone creature crouching at a corner, looking out."""
        t = math.atan2(ax, az)
        G = lambda a, h, b=0.0: (x + a * math.cos(t) + b * math.sin(t), h, z - a * math.sin(t) + b * math.cos(t))  # noqa: E731
        k.box(horn, (0.9, 0.4, 1.5), (0, y, 0), G)
        k.ball(horn, 0.55, G(0, y + 0.95, -0.25), (0.9, 1.0, 1.2), 8, 6)
        k.ball(horn, 0.38, G(0, y + 1.55, 0.35), (0.9, 1.0, 1.1), 8, 6)
        for q in (-1, 1):
            k.pipe(horn, [G(q * 0.25, y + 0.9, -0.3), G(q * 0.55, y + 1.9, -0.8)], 0.2, 5, 0.04)

    horn = mat("hvn_horn", 0xc9c1b2, 0.85)

    # ---- the foot: the whole block at the street, the hall behind it, the terrace between the wings
    X0, X1, Z0, Z1 = -38.3, 19.3, -35.0, 43.2
    ring = rect(X0, X1, Z0, Z1)
    mass(stone, ring, FOOT, BASE, drop=0.9)
    mass(brick, rect(-60.8, -49.0, -34.6, -9.8), FOOT, 18.6, drop=0.6)
    mass(brick, rect(-55.3, X0 + 0.5, -23.6, 24.9), FOOT, 20.4, drop=0.6)
    mass(brick, rect(-55.0, X0 + 0.5, 23.0, 35.8), FOOT, 17.6, drop=0.6)
    for x, z, w, l, h in ((-47.5, 3.5, 7, 9, 3.4), (-50, -14, 4, 5, 2.0), (-44, 15, 3, 4, 1.8), (-29, 8, 4, 6, 2.4), (-30, -5, 5, 3, 1.6), (12, -8, 3, 3, 1.4)):
        y = 19.6 if x < X0 else 17.5
        k.box(leaf if x == -47.5 else dark, (w, h, l), (x, y, z))

    def foot(F, bays, door=False, back=False):
        """Two storeys of tall round-headed windows on a plinth, a floor of square ones over them, a balustrade."""
        h = F.long / 2
        bar(trim, F, -h, h, FOOT, 1.0, 0, 0.3)
        bar(trim, F, -h, h, 5.0, 5.5, 0, 0.28)
        bar(trim, F, -h, h, 13.6, 14.0, 0, 0.25)
        cornice(F, -h, h, BASE - 1.0, 0, 1.3)
        bar(trim, F, -h, h, BASE - 0.05, BASE + 0.25, -0.35, 0.18)
        for s in spots(F.long, bays):
            if not (door and abs(s) < 9):
                tall(F, s, 1.1, 4.6, 0, 2.7)
                arched(trim, pane, int(rnd.integers(4)) / 4, F, s, 6.2, 10.8, 1.35, 0, 0.34, 0.24)
            for q in (-0.95, 0.95):
                window(F, s + q, 15.6, 0, 1.15, 1.8)

    fronts = [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]
    foot(fronts[0], 12)
    foot(fronts[1], 15, True)
    foot(fronts[2], 12)
    F = fronts[3]
    for s in spots(F.long, 14):
        if abs(s) > 20:
            for y in (4, 8, 12, 15.6):
                window(F, s, y)
    for a, b, n in (((-55.3, 24.9), (-55.3, -9.8), 8), ((-60.8, -9.8), (-60.8, -34.6), 6), ((-60.8, -34.6), (-49, -34.6), 3)):
        F = edge(a, b)
        for s in spots(F.long, n):
            for y in (3.0, 7.0, 11.0, 15.0):
                window(F, s, y, 0, 1.4, 2.0)
        bar(trim, F, -F.long / 2, F.long / 2, 17.4, 17.9, 0, 0.3)
    # The way in from Georgia Street, under its long canopy.
    F = fronts[1]
    bar(trim, F, -9.2, 9.2, 0, 13.0, 0, 0.75)
    cornice(F, -9.4, 9.4, 13.4, 0.75)
    for i in range(3):
        s = (i - 1) * 5.6
        arched(trim, pane, i / 4, F, s, 6.4, 10.2, 1.7, 0.75, 0.42, 0.28)
        tall(F, s, 0.5, 4.6, 0.75, 3.2)
    bar(trim, F, -9.0, 9.0, 4.7, 5.2, 0.75, 1.0)
    k.box(bronze, (13.6, 0.5, 4.6), (0, 4.35, 2.9), F)
    k.box(leaf, (13.8, 0.12, 4.8), (0, 4.85, 2.9), F)
    for q in (-6.2, 6.2):
        k.pipe(bronze, [F(q, 0, 4.7), F(q, 4.4, 4.7)], 0.13, 8)
        k.pipe(bronze, [F(q, 4.8, 4.8), F(q, 8.6, 0.8)], 0.06, 4)

    # ---- the wings: full width to the eleventh floor, then a step in
    for n, (z0, z1) in enumerate(((Z0, -15.6), (22.9, Z1))):
        low = rect(X0, X1, z0, z1)
        far = 0 if n == 0 else 2                               # which side is on the side street
        inz = (z0 + 3.0, z1) if n == 0 else (z0, z1 - 3.0)
        high = rect(X0 + 4.4, X1 - 3.5, *inz)
        mass(stone, low, BASE, STEP, drop=0.5)
        mass(stone, high, STEP - 1, WING, drop=1.0)
        for i, (a, b) in enumerate(zip(low, low[1:] + low[:1])):
            F = edge(a, b)
            h = F.long / 2
            cols = 14 if i in (0, 2) else 4
            inner = i == 2 - far                               # the side to the court
            for j in range(5):
                y = STEP - 3.1 - FLOOR * j - (0.7 if j else 0) * 0
                for s in spots(F.long - 1.6, cols):
                    if inner and (abs(-s if i == 2 else s) < 40) and -21 < ((X0 + X1) / 2 + (s if i == 0 else -s)) < 3.6:
                        continue                               # the spine stands here
                    if i == 3 and abs(s) < 3.2:
                        continue
                    window(F, s, y)
            cornice(F, -h, h, STEP, 0, 0.9)
            if i == 3:                                         # its back: brick between stone corners
                bar(brick, F, -h + 2.0, h - 2.0, BASE + 0.2, STEP - 0.8, 0, 0.05, False)
                for j in range(5):
                    for q in (-3.4, 3.4):
                        window(F, q, STEP - 3.1 - FLOOR * j, 0.06, 1.1, 1.8)
            if i == 1:
                bar(trim, F, -h, h, BASE + 0.1, BASE + 0.9, 0, 0.2)
        for i, (a, b) in enumerate(zip(high, high[1:] + high[:1])):
            F = edge(a, b)
            h = F.long / 2
            cols = 12 if i in (0, 2) else 4
            inner = i == 2 - far
            for j in range(4):
                for s in spots(F.long - 1.0, cols):
                    x = (X0 + 4.4 + X1 - 3.5) / 2 + (s if i == 0 else -s)
                    if (inner and -21.5 < x < 4) or (i == 3 and abs(s) > 0):
                        continue
                    window(F, s, WING - 3.2 - FLOOR * j)
            if i == 3:
                bar(brick, F, -h + 1.8, h - 1.8, STEP + 0.6, WING - 1.4, 0, 0.05, False)
                for j in range(4):
                    for q in (-2.8, 2.8):
                        window(F, q, WING - 3.2 - FLOOR * j, 0.06, 1.05, 1.75)
            cornice(F, -h, h, WING - 0.4, 0, 0.9)
            bar(trim, F, -h, h, WING - 0.1, WING + 0.25, -0.35, 0.12)
            bar(trim, F, -h, h, WING - 5.0, WING - 4.75, 0, 0.1)
            if not inner and i != 3:
                crest(F, 0, WING, 0, 3.0)
                for q in (-h * 0.62, h * 0.62):
                    crest(F, q, WING - 0.3, 0, 1.6)
        # The bay standing out in the middle of the street side, arched windows along its top floor.
        F = edge(low[far], low[far + 1])
        h, mid = F.long / 2, (1.5 if n == 0 else -1.5)
        bar(stone, F, mid - 16.6, mid + 16.6, STEP - 0.5, 45.4, -3.0, -0.3)
        bar(stone, F, mid - 12.0, mid + 12.0, STEP - 0.5, 50.0, -3.0, 0.12)
        for s in spots(23, 6):
            for y in (STEP - 3.1 + 5.4,):
                window(F, mid + s, y, 0.12)
            arched(trim, pane, int(rnd.integers(4)) / 4, F, mid + s, 43.2, 45.9, 0.95, 0.12, 0.26, 0.2)
        for q in (-14.4, 14.4):
            for y in (41.0, 43.6):
                window(F, mid + q, y, -0.3)
        corbels(F, mid - 11.7, mid + 11.7, 42.5, 0.12, 1.0, 0.6)
        cornice(F, mid - 12.1, mid + 12.1, 49.5, 0.12, 0.8)
        cornice(F, mid - 16.7, mid + 16.7, 45.2, -0.3, 0.6)
        crest(F, mid, 50.0, 0.12, 3.4)
        for q in (-12, 12):
            crest(F, mid + q * 0.93, 49.7, 0.12, 1.5)
        for x in (X0 + 0.9, X1 - 0.9):
            beast(x, low[far][1] + (0.9 if n == 0 else -0.9), STEP + 0.05, 1 if x > 0 else -1, -1 if n == 0 else 1)
        for x in (X0 + 5.2, X1 - 4.4):
            beast(x, high[far][1] + (0.8 if n == 0 else -0.8), WING + 0.2, 1 if x > 0 else -1, -1 if n == 0 else 1)

    # ---- the spine, its corner towers toward the back, and a pavilion at each end
    S0, S1, T0, T1 = -21.0, 3.4, -15.6, 23.3
    mass(stone, rect(S0, S1, T0, T1), 16, EAVE, drop=0.4)
    for z0, z1 in ((-23.2, T0 + 0.5), (T1 - 0.5, 30.8)):
        mass(stone, rect(S0 - 0.02, -14.8, z0, z1), 16, TOWER, drop=0.6)
        for i, (a, b) in enumerate(zip(rect(S0 - 0.02, -14.8, z0, z1), rect(S0 - 0.02, -14.8, z0, z1)[1:] + [(S0 - 0.02, z0)])):
            F = edge(a, b)
            h = F.long / 2
            for q in (-1, 1):                                  # battlements stepping up to its corners
                bar(stone, F, *sorted((q * h, q * (h - 1.5))), TOWER - 0.1, TOWER + 0.75, -0.5, 0.0)
            if (i == 0) == (z0 < 0) or i == 3:
                for y in (WING + 3.6, WING + 8.0, WING + 13.0, WING + 17.4):
                    window(F, 0, y, 0, 0.9, 1.9)
            bar(trim, F, -h, h, TOWER - 3.2, TOWER - 2.95, 0, 0.14)
    for side, F in ((3, edge((S0, 30.8), (S0, -23.2))), (1, edge((S1, T0), (S1, T1)))):
        half = 17.6
        mid = 0.0
        # Under the gallery: brick set between two stone piers.
        bar(brick, F, -half + 2.2, half - 2.2, BASE, 57.6, 0, 0.06, False)
        for q in (-1, 1):
            bar(stone, F, *sorted((q * half, q * (half - 2.0))), BASE - 1, 66.0, 0, 0.7)
            crest(F, q * (half - 1.0), 66.2, 0.7, 1.9)
            for a in (0.55,):
                bar(trim, F, *sorted((q * half, q * (half - 2.0))), 62.6, 63.0, 0.7, 0.85)
        for s in spots(30.0, 8):
            for j in range(11):
                window(F, s, 55.4 - FLOOR * j, 0.07)
        corbels(F, -half + 2.6, half - 2.6, 58.6, 0.06, 1.7, 0.9)
        for s in spots(25.0, 6):
            arched(trim, pane, int(rnd.integers(4)) / 4, F, s, 60.0, 63.4, 1.25, 0.0, 0.34, 0.26)
        for s in spots(29.0, 8):
            for q in (-0.7, 0.7):
                window(F, s + q, 68.0, 0, 0.95, 1.7)
        if side == 3:
            for q in (-22.8, 22.8):
                for j in range(11):
                    window(F, q, 55.4 - FLOOR * j)
        h = F.long / 2 if side == 1 else (T1 - T0) / 2
        cornice(F, -h, h, 71.0, 0, 0.7)
        bar(stone, F, -h, h, EAVE - 0.2, EAVE + 0.35, -0.5, 0.06)
        for s in spots(2 * h - 3, 11):                         # the parapet's teeth, each a loop in it
            bar(trim, F, s - 0.16, s + 0.16, 71.9, 73.2, 0, 0.05, False)

    def hip(x0, x1, z0, z1, y0, r0, r1, y1):
        """A steep hipped roof: its eaves, and a ridge along z from r0 to r1."""
        xm = (x0 + x1) / 2
        a, b, c, d, p, q = (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (xm, y1, r0), (xm, y1, r1)
        if r1 - r0 < 0.1:
            green.poly(c, b, p)
            green.poly(a, d, p)
        else:
            green.poly(c, b, p, q)
            green.poly(a, d, q, p)
        green.poly(b, a, p)
        green.poly(d, c, q)
        for e, f in ((a, p), (b, p), (c, q), (d, q)) + (((p, q),) if r1 - r0 > 0.1 else ()):
            k.pipe(leaf, [e, f], 0.17, 4)

    def finial(x, z, y, tall_=5.0, big=1.0):
        k.turned(dark, [(0.42 * big, y - 0.5), (0.42 * big, y + 0.3), (0.2 * big, y + 0.7), (0.34 * big, y + 1.2), (0.16 * big, y + 1.8), (0.26 * big, y + 2.2), (0.07, y + 2.8), (0.02, y + tall_)], 8, (x, 0, z))

    RX0, RX1, RZ0, RZ1, Y0, Y1, G0, G1 = -20.2, 2.8, -15.0, 22.6, EAVE - 0.6, 102.3, -3.6, 11.6
    hip(RX0, RX1, RZ0, RZ1, Y0, G0, G1, Y1)
    for z in (G0, G1):
        finial(-8.7, z, Y1, 6.6, 1.2)

    def dormer(F, run, s, y, w, h, lights, hat=1.6):
        """A copper dormer: its front stands proud of the slope and its flat or pointed top runs back into it."""
        slope = run / (Y1 - Y0)
        d, back = -(y - Y0) * slope + 0.25, -(y + h - Y0) * slope - 0.3
        k.poly(leaf, F(s + w / 2, y, d), F(s - w / 2, y, d), F(s - w / 2, y + h, d), F(s + w / 2, y + h, d))
        for q in (-1, 1):
            t = [F(s + q * w / 2, y - 0.2, d), F(s + q * w / 2, y + h, d), F(s + q * w / 2, y + h, back)]
            k.poly(leaf, *(t if q > 0 else t[::-1]))
        if hat > 0:
            o = w / 2 + 0.2
            tip, far = F(s, y + h + hat, d - w * 0.35), F(s, y + h + hat, -(y + h + hat - Y0) * slope - 0.2)
            a, b, c, e = F(s - o, y + h, d + 0.2), F(s + o, y + h, d + 0.2), F(s + o, y + h, back), F(s - o, y + h, back)
            k.poly(leaf, b, a, tip)
            k.poly(leaf, c, b, tip, far)
            k.poly(leaf, a, e, far, tip)
            k.pipe(leaf, [tip, (tip[0], tip[1] + 0.7, tip[2])], 0.08, 4, 0.02)
        else:
            g = [F(s - w / 2 - 0.2, y + h, d + 0.25), F(s + w / 2 + 0.2, y + h, d + 0.25), F(s + w / 2 + 0.2, y + h + 0.5, back - 0.4), F(s - w / 2 - 0.2, y + h + 0.5, back - 0.4)]
            k.poly(leaf, g[1], g[0], g[3], g[2])
        for i in range(lights):
            q = (i - (lights - 1) / 2) * (w / lights)
            ww = w / lights * 0.62
            k.poly(dark, F(s + q + ww / 2, y + 0.3, d + 0.04), F(s + q - ww / 2, y + 0.3, d + 0.04), F(s + q - ww / 2, y + h - 0.3, d + 0.04), F(s + q + ww / 2, y + h - 0.3, d + 0.04))

    def lucarne(F, s, y0, wide=4.4):
        """The stone gable through the eaves: two storeys of paired windows under a sharp carved top."""
        h = wide / 2
        bar(stone, F, s - h, s + h, y0 - 3, y0 + 7.0, -4.2, 0.35)
        for q in (-1, 1):
            bar(trim, F, *sorted((s + q * h, s + q * (h + 0.55))), y0 - 3, y0 + 5.6, -1.2, 0.5)
            p = F(s + q * (h + 0.28), y0, -0.3)
            k.turned(horn, [(0.42, y0 + 5.6), (0.36, y0 + 6.4), (0.02, y0 + 9.2)], 4, (p[0], 0, p[2]))
        for y in (y0 + 0.2, y0 + 4.0):
            for q in (-0.85, 0.85):
                window(F, s + q, y, 0.36, 1.2, 2.1)
        bar(trim, F, s - h, s + h, y0 + 2.0, y0 + 2.4, 0.35, 0.5)
        for a, b, top_ in ((1.0, 0.72, 1.3), (0.72, 0.4, 2.9), (0.4, 0.2, 4.6)):
            bar(stone, F, s - h * a, s + h * a, y0 + 6.9, y0 + 7.0 + top_, -3.0 + top_ * 0.4, 0.35 - (1 - a) * 0.2)
        p = F(s, 0, -0.2)
        k.turned(horn, [(0.55, y0 + 11.4), (0.4, y0 + 12.6), (0.03, y0 + 15.2)], 6, (p[0], 0, p[2]))

    long_, short = (RX1 - RX0) / 2, G0 - RZ0
    for F in (edge((RX0, RZ1), (RX0, RZ0)), edge((RX1, RZ0), (RX1, RZ1))):
        lucarne(F, 0, EAVE, 4.4)
        for s in (-13.6, -10.2, -6.0, 6.0, 10.2, 13.6):
            dormer(F, long_, s, EAVE + 1.6, 1.5, 1.9, 1)
        for s in (-7.2, 7.2):
            dormer(F, long_, s, EAVE + 7.6, 7.0, 1.9, 5, 0)
        for s in (-7.4, -4.0, 4.0, 7.4):
            dormer(F, long_, s, EAVE + 13.0, 1.4, 1.6, 1)
    for F, r in ((edge((RX0, RZ0), (RX1, RZ0)), short), (edge((RX1, RZ1), (RX0, RZ1)), RZ1 - G1)):
        q = -1 if r == short else 1
        dormer(F, r, q * 5.5, EAVE + 4.4, 5.4, 1.8, 4, 0)
        dormer(F, r, 0, EAVE + 12.4, 1.4, 1.6, 1)
    # The chimney, an eight-sided tower with a gallery of arches.
    c = (-8.4, 0, 3.4)
    r = 2.1
    k.turned(tower := mat("hvn_tower", 0x9b9184, 0.9), [(r + 0.35, 92), (r + 0.35, 97.5), (r, 98.2), (r, 107.6), (r + 0.4, 108.0), (r + 0.4, 108.5), (r - 0.15, 108.6), (r - 0.15, 111.6), (r + 0.3, 111.9), (r + 0.3, 112.4), (r - 0.5, 112.5), (0, 112.2)], 8, c, turn=math.pi / 8, angle=20)
    for i in range(8):
        a = math.pi / 4 * i
        F = lambda s, y, d=0.0, a=a: (c[0] + (r - 0.15) * 0.924 * math.cos(a) - s * math.sin(a) + d * math.cos(a), y, c[2] + (r - 0.15) * 0.924 * math.sin(a) + s * math.cos(a) + d * math.sin(a))
        k.poly(dark, *[F(s, y, 0.03) for s, y in ((0.4, 109), (-0.4, 109), (-0.4, 110.6), (0, 111.1), (0.4, 110.6))])

    # The pavilions: stone, a bay with a copper hat on their outer side, a sharp roof of their own.
    for z0, z1, out in ((-25.9, T0 + 1, -1), (T1 - 1, 33.2, 1)):
        x0, x1 = -14.9, -0.5
        c_ = 2.2
        zo, zi = (z0, z1) if out < 0 else (z1, z0)
        ring = [(x0, zi), (x0, zo - out * c_), (x0 + c_, zo), (x1 - c_, zo), (x1, zo - out * c_), (x1, zi)]
        if out > 0:
            ring = ring[::-1]
        P0 = 67.0
        mass(stone, ring, WING - 1.5, P0, [[0, 1, 2, 3, 4, 5]], 0.2)
        for i, (a, b) in enumerate(zip(ring, ring[1:])):
            F = edge(a, b)
            h = F.long / 2
            corbels(F, -h + 0.25, h - 0.25, P0 - 0.9, 0, 0.7, 0.35, 0.8)
            if h > 3:
                for s in (-3.1, 3.1):
                    window(F, s, 63.6, 0, 1.3, 2.2)
            elif h > 1.6:
                window(F, 0, 63.6, 0, 1.1, 2.2)
        zm = (z0 + z1) / 2 + out * 0.6
        apex = (-7.7, 86.6, zm)
        lip = [(x + (0.35 if x > -7.7 else -0.35), P0 + 0.1, z + 0.35 * (out if abs(z - zi) > 3 else 0)) for x, z in ring]
        for a, b in zip(lip, lip[1:]):
            green.poly(b, a, apex)
            k.pipe(leaf, [a, apex], 0.12, 4)
        green.poly(lip[0], lip[-1], apex)
        finial(-7.7, zm, 86.4, 6.0)
        F = edge(ring[2], ring[3])
        F2 = lambda s, y, d=0.0: F(s, y, d)                    # noqa: E731
        bar(stone, F, -1.35, 1.35, 61, 70.4, -1.5, 0.3)        # a gable with one window, through its eaves
        window(F, 0, 63.6, 0.31, 1.2, 2.2)
        window(F, 0, 68.2, 0.31, 1.1, 2.0)
        for a, y in ((0.75, 71.5), (0.4, 72.8)):
            bar(stone, F, -1.35 * a, 1.35 * a, 70.2, y, -1.2, 0.28)
        p = F(0, 0, -0.2)
        k.turned(horn, [(0.4, 72.7), (0.3, 73.5), (0.02, 75.4)], 6, (p[0], 0, p[2]))
        # The bay: five lights round and a low copper cap.
        zf = zo
        bay = [(-13.0, zf), (-10.4, zf + out * 3.2), (-5.0, zf + out * 3.2), (-2.4, zf)]
        if out > 0:
            bay = bay[::-1]
        for a, b in zip(bay, bay[1:]):
            F = edge(a, b)
            h = F.long / 2
            stone.poly(F(h, WING - 1.2), F(-h, WING - 1.2), F(-h, 61.2), F(h, 61.2))
            for s in spots(F.long, 3 if h > 2.4 else 2):
                window(F, s, 58.7, 0, 1.25, 2.5)
            cornice(F, -h - 0.1, h + 0.1, 61.3, 0, 0.7)
        tips = [(p[0], 61.3, p[1]) for p in bay]
        hub = (-7.7, 63.0, zf)
        for a, b in zip(tips, tips[1:]):
            green.poly(b, a, hub)

    skins = [skin.solid("hvn" + str(i)) for i, skin in enumerate((stone, trim, brick, green, pane, top))]
    o = join(skins + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 9.0, 0.55, 14, False)
    return o


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (-9, 50, 4), 150, ((215, 8), (250, 6), (45, 10), (330, 14)), 760)
