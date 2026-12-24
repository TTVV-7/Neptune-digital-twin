"""York for City Drive, as europe.py: the Minster with its chapter house, Clifford's Tower on its mound, two of the gates in the city's walls.
  python europe_york.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import crocket, cube, lancet, ogive, wall  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_strasbourg import peak  # noqa: E402
from europe_zurich import sides8  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, spike, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, rose, statue  # noqa: E402


def moulded(k, m, F, s, y0, y1, half, d=0.0, w=0.5, proud=0.35, n=5):
    """The deep stone frame round a big window, standing out of the wall."""
    k.grid(m, [ogive(F, s, y0, y1 + g * 1.4, half + g, d + e, n) for g, e in ((0.0, 0.05), (0.0, proud), (w, proud), (w + 0.25, 0.0))], angle=30)


def great(k, trim, dark, F, s, y0, y1, half, lights=4, d=0.06, cross=(), n=6):
    """A big traceried window: the glass, its bars, two arches side by side in the head and a round between them."""
    k.poly(dark, *ogive(F, s, y0, y1, half, d, n))
    spring, e = y1 - half * 1.75, d + 0.1
    for i in range(1, lights):
        q = s - half + 2 * half * i / lights
        w = 0.13 if i * 2 == lights else 0.08
        top = spring + (half * 0.35 if i * 2 == lights else half * 0.15)
        k.poly(trim, F(q - w, y0, e), F(q + w, y0, e), F(q + w, top, e), F(q - w, top, e))
    for y in cross:
        k.poly(trim, F(s - half, y - 0.1, e), F(s + half, y - 0.1, e), F(s + half, y + 0.1, e), F(s - half, y + 0.1, e))
    part = half / 2
    for c in (s - part, s + part):
        k.grid(trim, [ogive(F, c, spring - 0.1, spring + part * 1.75, part, e, 4), ogive(F, c, spring - 0.1, spring + part * 1.75 - 0.3, part - 0.16, e, 4)], angle=20)
        for q in ((c - part / 2, c + part / 2) if lights > 3 else ()):
            k.grid(trim, [ogive(F, q, spring - 0.1, spring + part * 0.85, part / 2, e, 3), ogive(F, q, spring - 0.1, spring + part * 0.85 - 0.2, part / 2 - 0.1, e, 3)], angle=20)
    r = half * 0.42
    k.grid(trim, [disc(F, r, e, s, y1 - half * 0.78, 12), disc(F, r * 0.72, e, s, y1 - half * 0.78, 12)], True, 20)


def crested(k, m, F, h0, h1, y, high=1.5, step=1.9, d=0.0):
    """A Gothic parapet: a band, and teeth along it."""
    ledge(k, m, F, h0, h1, y, 0.35, 0, d + 0.35)
    k.grid(m, [[F(s, q, e) for q, e in ((y + 0.35, d + 0.15), (y + high * 0.6, d + 0.15), (y + high * 0.6, d - 0.25), (y, d - 0.25))] for s in (h0, h1)], angle=20)
    n = max(1, round((h1 - h0) / step))
    for i in range(n):
        s, w = mix(h0, h1, (i + 0.5) / n), (h1 - h0) / n * 0.28
        k.grid(m, [[F(a, y + high * 0.6, d + 0.15), F(a, y + high, d + 0.15), F(a, y + high * 0.6, d - 0.25)] for a in (s - w, s + w)], angle=20)


def buttress(k, m, F, s, w, steps):
    """A buttress that steps back as it goes up: [ ( foot, top, how far out ) ]."""
    for y0, y1, d in steps:
        k.box(m, (w, y1 - y0 - d * 0.5, d), (s, y0, d / 2), F)
        k.add(m, [F(s - w / 2, y1 - d * 0.5, d), F(s + w / 2, y1 - d * 0.5, d), F(s + w / 2, y1 + d * 0.35, 0), F(s - w / 2, y1 + d * 0.35, 0), F(s - w / 2, y1 - d * 0.5, 0), F(s + w / 2, y1 - d * 0.5, 0)], [(0, 1, 2, 3), (0, 3, 4), (1, 5, 2)], 20)


def swept(k, m, F, s, y, half, rise):
    """The curved gable over a tower's window."""
    k.pipe(m, [F(s - half, y, 0.6), F(s - half * 0.55, y + rise * 0.42, 0.6), F(s, y + rise, 0.6), F(s + half * 0.55, y + rise * 0.42, 0.6), F(s + half, y, 0.6)], 0.2, 4, caps=False)
    k.box(m, (0.7, 0.9, 0.6), (s, y + rise - 0.1, 0.6), F, 0.4)


def round_head(F, s, y0, y1, half, d, n=8):
    """A round-headed opening's outline, `y1` its top."""
    c = y1 - half
    return [F(s - half, y0, d)] + [F(s - math.cos(math.pi * i / n) * half, c + math.sin(math.pi * i / n) * half, d) for i in range(n + 1)] + [F(s + half, y0, d)]


# ------------------------------------------------------------------------ York Minster
def minster():
    # heading 268.25: x to the west front, z to the north (the chapter house's side). The middle of the church runs along z = Z.
    k = Kit()
    stone, pale, shade = mat("ym_stone", 0xD3C3A0, 0.94), mat("ym_pale", 0xE0D3B4, 0.92), mat("ym_shade", 0xB7A683, 0.96)
    dark, lead, silver = mat("ym_dark", 0x2B3136, 0.32, 0.25), mat("ym_lead", 0x7F888D, 0.7, 0.2), mat("ym_silver", 0xA7B1B7, 0.65, 0.25)
    louvre, door = mat("ym_louvre", 0x4A4438, 0.92), mat("ym_door", 0x5B3A28, 0.85)
    Z, AH, CH, RIDGE = -9.5, 15.4, 28.6, 35.6      # its middle line; the aisles' and the clerestory's tops; the ridge
    HALF, AISLE = 8.6, 18.6

    def pin(x, z, y, r, tall, knobs=3):
        crocket(k, pale, x, y, z, r, tall, knobs)

    def flank(x0, x1, e, bays, lights=5, east=False):
        """One side of an arm of the church: its aisle, the buttresses with their pinnacles and flying arches, the windows above."""
        xm, h = (x0 + x1) / 2, (x1 - x0) / 2
        G, U = facing(xm, Z + e * AISLE, 0, e), facing(xm, Z + e * HALF, 0, e)
        to = lambda x: -e * (x - xm)  # noqa: E731
        wall(k, stone, G, -h, h, 0, AH, 0, 3.9)
        k.box(shade, (2 * h, 1.3, 0.4), (0, 0, 0.1), G)
        ledge(k, pale, G, -h, h, 3.9, 0.3, 0, 0.25)
        crested(k, pale, G, -h, h, AH, 1.5, 1.8)
        k.grid(lead, [[(x, y, z) for x in (x0, xm, x1)] for y, z in ((AH - 0.1, Z + e * (AISLE - 0.3)), (AH + 2.6, Z + e * HALF))], angle=20)
        wall(k, stone, U, -h, h, AH + 1, CH, 0, 3.9)
        crested(k, pale, U, -h, h, CH, 1.7, 1.8)
        for i in range(len(bays) - 1):
            s, w = to((bays[i] + bays[i + 1]) / 2), abs(bays[i + 1] - bays[i])
            half = min(2.5, w * 0.31)
            great(k, pale, dark, G, s, 4.4, 13.7, half, 3 if not east else 4)
            moulded(k, pale, G, s, 4.4, 13.7, half)
            great(k, pale, dark, U, s, AH + 3.2, CH - 1.0, half + 0.35, lights - 1)
            moulded(k, pale, U, s, AH + 3.2, CH - 1.0, half + 0.35, 0, 0.4, 0.25)
        for x in bays:
            s = to(x)
            buttress(k, stone, G, s, 1.5, [(0, 5.0, 2.3), (5.0, 11.5, 1.9), (11.5, AH + 1.6, 1.5)])
            p = G(s, 0, 0.55)
            k.box(stone, (1.45, 5.2, 1.5), (s, AH, 0.5), G)
            pin(p[0], p[2], AH + 5.0, 0.62, 7.4)
            # the flying arch over the aisle's roof
            a, b = G(s, 0, -0.2), U(s, 0, 0.0)
            arc = [(a[0], mix(AH + 3.2, CH - 3.4, t) - 0.66 * math.sin(math.pi * t), mix(a[2], b[2], t)) for t in (0, 0.33, 0.66, 1)]
            top = [(a[0], mix(AH + 4.6, CH - 1.6, t), mix(a[2], b[2], t)) for t in (0, 0.33, 0.66, 1)]
            k.grid(stone, [[(p_[0] + q, p_[1], p_[2]) for p_ in row] for row, q in ((arc, -0.32), (top, -0.32), (top, 0.32), (arc, 0.32), (arc, -0.32))], angle=20)
            upright(k, pale, U, s, AH + 2, CH + 0.4, 0.8, 0, 0.55)
            q = U(s, 0, 0.1)
            k.turned(pale, [(0.42, CH + 1.2), (0.42, CH + 2.6), (0.04, CH + 4.4)], 4, (q[0], 0, q[2]), turn=math.pi / 4, angle=20)

    def roof(x0, x1, y=CH + 0.5, top=RIDGE):
        for e in (-1, 1):
            k.grid(lead, [[(x, yy, z) for x in spread(x0, x1, 9.0)] for yy, z in ((y, Z + e * (HALF - 0.5)), (mix(y, top, 0.5), Z + e * (HALF - 0.5) / 2), (top, Z))], angle=20)
            for x in spread(x0, x1, 2.4):
                k.poly(lead, *[(x + a, yy + 0.09, z) for a, yy, z in ((-0.07, y, Z + e * (HALF - 0.5)), (0.07, y, Z + e * (HALF - 0.5)), (0.07, top, Z), (-0.07, top, Z))])

    # ---- the nave west of the crossing, the choir east of it, and the small transepts that light the high altar.
    nave = [mix(20.5, 66.0, i / 7) for i in range(8)]
    choir = [-79.0, -70.7, -62.4, -54.1, -45.8]
    for e in (-1, 1):
        flank(15.0, 66.5, e, nave)
        flank(-80.0, -45.8, e, choir, 5, True)
        flank(-28.2, -6.0, e, [-28.2, -20.6, -13.0], 5, True)
        out = Z + e * (AISLE + 4.4)
        T = facing(-37.0, out, 0, e)
        cube(k, stone, -45.8, -28.2, min(Z, out), max(Z, out), 0, CH + 1.2, 4.4)
        great(k, pale, dark, T, 0, 3.4, 26.2, 3.6, 5, 0.06, (8.5, 14.0, 19.4))
        moulded(k, pale, T, 0, 3.4, 26.2, 3.6)
        crested(k, pale, T, -8.8, 8.8, CH + 1.2, 1.7)
        for s in (-7.9, 7.9):
            buttress(k, stone, T, s, 1.8, [(0, 9, 1.7), (9, 19, 1.3), (19, CH, 0.9)])
            p = T(s, 0, -0.6)
            pin(p[0], p[2], CH + 1.4, 0.75, 9.0)
        for sx in (-1, 1):
            lancet(k, pale, dark, facing(-37.0 + sx * 8.8, Z + e * (AISLE + 2.0), sx, 0), 0, AH + 3, CH - 1.5, 1.2, 0.06, 0.2, 1)
    roof(12.0, 79.0)
    roof(-79.4, -4.0)

    # ---- the east front: a window as tall as the church between two high pinnacled buttresses.
    E = facing(-80.0, Z, -1, 0)
    wall(k, stone, E, -AISLE, AISLE, 0, AH + 1, 0, 3.9)
    wall(k, stone, E, -HALF, HALF, AH, CH + 5.2, 0, 3.6)
    great(k, pale, dark, E, 0, 5.2, 29.4, 5.0, 8, 0.08, (9.6, 14.0, 18.4))
    moulded(k, pale, E, 0, 5.2, 29.4, 5.0, 0, 0.7, 0.6, 6)
    for s in spread(-5.0, 5.0, 1.25):
        upright(k, pale, E, s, 1.0, 4.4, 0.16, 0, 0.2)
    ledge(k, pale, E, -HALF, HALF, CH + 2.4, 0.4, 0, 0.45)
    for s in spread(-HALF + 0.7, HALF - 0.7, 1.15):
        upright(k, pale, E, s, CH + 2.8, CH + 5.0, 0.18, 0, 0.18)
    for i in range(-3, 4):      # the stepped battlement, its tallest step in the middle
        y = CH + 5.0 + (3 - abs(i)) * 0.8
        k.box(pale, (2.3, y - CH - 4.8, 0.7), (i * 2.35, CH + 5.0, -0.2), E)
        spike(k, pale, E, i * 2.35 + 1.15, y, -0.2, 0.42, 2.4)
    p = E(0, 0, -0.2)
    pin(p[0], p[2], CH + 7.6, 0.5, 6.4, 2)
    for e in (-1, 1):
        great(k, pale, dark, E, e * 13.4, 4.4, 14.2, 2.7, 4)
        moulded(k, pale, E, e * 13.4, 4.4, 14.2, 2.7)
        crested(k, pale, E, *sorted((e * HALF, e * AISLE)), AH + 1, 1.6)
        for s, w, high, tall in ((HALF - 0.2, 2.3, CH + 4.0, 15.0), (AISLE - 0.6, 2.0, AH + 6.0, 11.0)):
            buttress(k, stone, E, e * s, w, [(0, 8, 2.4), (8, 17, 2.0), (17, high, 1.6)])
            k.box(stone, (w, high + 1.5, 1.6), (e * s, 0, -0.4), E)
            p = E(e * s, 0, 0.2)
            for y, d in ((3.0, 2.4), (10.0, 2.0), (18.5, 1.6)):
                if y + 6 < high:
                    k.poly(shade, *ogive(E, e * s, y, y + 4.6, w * 0.3, d + 0.03, 3))
            pin(p[0], p[2], high + 1.2, w * 0.52, tall, 5)

    # ---- the two arms of the great transept.
    X, TA = 4.5, 15.0
    for e, end in ((-1, -46.2), (1, 26.2)):
        zc, h = (Z + e * 9 + end) / 2, abs(end - Z - e * 9) / 2
        for sx in (-1, 1):
            G, U = facing(X + sx * TA, zc, sx, 0), facing(X + sx * HALF, zc, sx, 0)
            wall(k, stone, G, -h, h, 0, AH, 0, 3.9)
            crested(k, pale, G, -h, h, AH, 1.4)
            k.poly(lead, (X + sx * TA, AH, zc - h), (X + sx * TA, AH, zc + h), (X + sx * HALF, AH + 2.6, zc + h), (X + sx * HALF, AH + 2.6, zc - h))
            wall(k, stone, U, -h, h, AH, CH, 0, 3.9)
            crested(k, pale, U, -h, h, CH, 1.6)
            for i in range(3):
                s = mix(-h, h, (i + 0.5) / 3)
                for q in (-1.0, 1.0):
                    lancet(k, pale, dark, G, s + q, 5.0, 12.6, 0.7, 0.06, 0.2, 0)
                for q in (-1.9, 0, 1.9):
                    lancet(k, pale, dark, U, s + q, AH + 4, CH - (2.4 if q else 1.2), 0.75, 0.06, 0.2, 0)
            for i in range(4):
                s = mix(-h + 0.6, h - 0.6, i / 3)
                buttress(k, stone, G, s, 1.3, [(0, 7, 1.5), (7, AH + 0.6, 1.1)])
                upright(k, pale, U, s, AH + 2, CH + 0.3, 0.8, 0, 0.5)
            k.grid(lead, [[(X + sx * a, y, z) for z in spread(min(Z, end), max(Z, end), 9.0)] for a, y in ((HALF - 0.4, CH + 0.5), (HALF / 2, (CH + RIDGE) / 2), (0, RIDGE))], angle=20)
        F = facing(X, end, 0, e)
        wall(k, stone, F, -TA, TA, 0, AH + 1, 0, 3.9)
        wall(k, stone, F, -HALF, HALF, AH + 1, CH, 0, 3.6)
        k.grid(stone, [[F(HALF * u * (1 - t), mix(CH, RIDGE + 1.6, t), 0) for u in (-1, -0.5, 0, 0.5, 1)] for t in (0, 0.25, 0.5, 0.75, 1)], angle=20)
        for q in (-1, 1):
            k.pipe(pale, [F(q * (HALF + 0.2), CH + 0.2, 0.1), F(0, RIDGE + 2.0, 0.1)], 0.36, 4)
            for i in range(1, 6):
                t = i / 6
                k.box(pale, (0.5, 0.75, 0.5), (q * HALF * (1 - t), mix(CH, RIDGE + 1.6, t) + 0.2, 0.1), F)
            crested(k, pale, F, *sorted((q * HALF, q * TA)), AH + 1, 1.5)
            for s, high, tall, r in ((HALF - 0.4, CH + 1.4, 12.5, 1.0), (TA - 0.6, AH + 2.4, 8.0, 0.7)):
                buttress(k, stone, F, q * s, 1.8, [(0, 9, 1.6), (9, high - 2, 1.45)])
                p = F(q * s, 0, 0.1)
                k.turned(stone, [(1.25, 0), (1.25, high)], 8, (p[0], 0, p[2]), turn=math.pi / 8, angle=20)
                pin(p[0], p[2], high, r, tall, 4)
            for y0, y1 in ((3.6, 8.2), (9.6, 14.8)):
                for d in (-1.0, 1.0):
                    lancet(k, pale, dark, F, q * 11.6 + d, y0, y1, 0.72, 0.06, 0.22, 0)
        p = F(0, 0, 0.1)
        pin(p[0], p[2], RIDGE + 1.6, 0.6, 7.0, 3)
        if e < 0:       # the south front: a porch up its steps, three rows of tall narrow lights, the Rose Window in the gable
            for i in range(6):
                k.box(shade, (11.5 - i * 0.7, 0.26, 4.6 - i * 0.6), (0, i * 0.26, 2.3 - i * 0.3), F)
            k.box(stone, (9.0, 9.0, 1.2), (0, 0, 0.6), F)
            for s, hd, y1 in ((0, 1.9, 7.6), (-3.6, 0.8, 6.4), (3.6, 0.8, 6.4)):
                k.poly(door if s == 0 else shade, *ogive(F, s, 1.5, y1 - 0.3, hd, 1.24, 4))
                moulded(k, pale, F, s, 1.5, y1 - 0.3, hd, 1.2, 0.45, 0.5, 4)
            peak(k, pale, F, 0, 3.0, 7.0, 12.0, 1.4, 0.3, 4, stone)
            for s in (-5.0, 0, 5.0):
                for d in (-0.95, 0.95) if s else (0,):
                    lancet(k, pale, dark, F, s + d, 10.2 if s else 12.6, 17.4, 0.7, 0.06, 0.24, 0)
            for s in (-4.6, 0, 4.6):
                for d in (-0.95, 0.95):
                    lancet(k, pale, dark, F, s + d, 19.4, 26.0 if s else 26.6, 0.72, 0.06, 0.24, 0)
            for y in (9.2, 18.4, CH - 1.0):
                ledge(k, pale, F, -HALF, HALF, y, 0.35, 0, 0.3)
            rose(k, F, pale, dark, 2.5, CH + 2.4, 0.05, 12, 24)
        else:           # the north front: the Five Sisters, and a stepped five above them
            for i in range(-2, 3):
                lancet(k, pale, dark, F, i * 2.75, 4.6, 21.6, 0.92, 0.08, 0.34, 0, spread(6.4, 19.0, 2.1))
                lancet(k, pale, dark, F, i * 1.75, 24.6, CH + 3.4 - abs(i) * 1.9, 0.6, 0.06, 0.24, 0)
            for y in (3.4, 23.2):
                ledge(k, pale, F, -HALF, HALF, y, 0.35, 0, 0.3)
    # the vestries and chapels in the corners behind the south arm
    for x0, x1, z, lights in ((19.4, 34.0, -43.0, (-4.8, 0, 4.8)), (-27.0, -10.5, -38.4, (-5.4, 0, 5.4))):
        cube(k, stone, x0, x1, z, Z - AISLE, 0, 8.4, 4.0)
        V = facing((x0 + x1) / 2, z, 0, -1)
        crested(k, pale, V, (x0 - x1) / 2, (x1 - x0) / 2, 8.4, 1.4)
        for s in lights:
            great(k, pale, dark, V, s, 2.2, 7.4, 1.4, 2)

    # ---- the lantern tower over the crossing: broad, flat-topped, two tall windows a side.
    T0, T1, A = 27.0, 69.4, 10.2
    for _, G, h in onto(X - A, X + A, Z - A, Z + A):
        wall(k, stone, G, -h, h, T0, T1, 0, 4.0)
        for y in (37.0, 44.0, 66.6):
            ledge(k, pale, G, -h, h, y, 0.45, 0, 0.4)
        for s in (-3.55, 3.55):
            great(k, pale, dark, G, s, 45.6, 64.6, 1.95, 3, 0.08, (54.4,))
            moulded(k, pale, G, s, 45.6, 64.6, 1.95, 0, 0.5, 0.45)
            k.pipe(pale, [G(s - 2.5, 62.0, 0.5), G(s, 67.6, 0.5), G(s + 2.5, 62.0, 0.5)], 0.16, 3, caps=False)
        for s in spread(-6.6, 6.6, 1.65):
            k.poly(shade, *ogive(G, s, 38.0, 43.0, 0.52, 0.04, 3))
        for s in (-7.0, 0, 7.0):
            upright(k, pale, G, s, 37.4, T1, 0.7 if s else 0.9, 0, 0.55)
        crested(k, pale, G, -h, h, T1, 2.3, 1.5)
    k.poly(lead, (X - A, T1, Z - A), (X + A, T1, Z - A), (X + A, T1, Z + A), (X - A, T1, Z + A))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = X + sx * (A - 0.2), Z + sz * (A - 0.2)
            k.turned(stone, [(2.05, T0), (2.05, 37), (1.9, 37.2), (1.9, 54), (1.75, 54.2), (1.75, T1)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for y in (37.0, 44.0, 54.0, 66.6):
                k.turned(pale, [(1.8, y - 0.1), (2.3, y + 0.1), (2.3, y + 0.4), (1.8, y + 0.7)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            k.turned(pale, [(2.1, T1), (2.1, T1 + 2.2), (1.7, T1 + 2.2), (1.7, T1 + 1.0), (0, T1 + 1.0)], 8, (x, 0, z), turn=math.pi / 8, angle=20)
            for i, a, G, h in sides8(x, z, 1.85):
                if math.cos(a) * sx + math.sin(a) * sz > 0.3:
                    for y0, y1 in ((46.0, 53.0), (56.0, 65.5)):
                        k.poly(shade, *ogive(G, 0, y0, y1, h * 0.5, 0.08, 2))

    # ---- the two west towers.
    H1, H2, H3, TOP = 18.4, 33.4, 50.6, 53.6
    for e in (-1, 1):
        cx, cz, a = 72.6, Z + e * 13.4, 5.9
        for name, G, h in onto(cx - a, cx + a, cz - a, cz + a):
            wall(k, stone, G, -h, h, 0, TOP, 0, 4.0)
            out = name == "E" or (name == "S" and e > 0) or (name == "N" and e < 0)
            for y0, y1 in ((5.6, 16.0), (20.6, 31.4)) if out else ():
                great(k, pale, dark, G, 0, y0, y1, 2.3, 3)
                moulded(k, pale, G, 0, y0, y1, 2.3, 0, 0.6, 0.5)
            if out:
                swept(k, pale, G, 0, 28.0, 3.1, 5.6)
            great(k, pale, louvre, G, 0, 36.4, 48.6, 2.25, 3, 0.06, (41.5,))
            moulded(k, pale, G, 0, 36.4, 48.6, 2.25, 0, 0.6, 0.5)
            swept(k, pale, G, 0, 45.4, 3.0, 5.6)
            for y in (H1, H2, H3):
                ledge(k, pale, G, -h, h, y, 0.45, 0, 0.45)
            crested(k, pale, G, -h, h, H3 + 1.4, 1.9, 1.5, 0.25)
            for s in spread(-h + 1.2, h - 1.2, 0.85):
                upright(k, pale, G, s, H3 + 0.4, H3 + 1.5, 0.16, 0, 0.3)
            for s in (-3.35, 3.35):
                for y0, y1 in ((36.6, 42.6), (43.4, 49.4)) + (((6.0, 11.4), (12.2, 17.4), (20.6, 26.0), (26.8, 32.2)) if out else ()):
                    k.poly(shade, *ogive(G, s, y0, y1, 0.42, 0.05, 2))
            for s in (-h + 0.75, h - 0.75):
                buttress(k, stone, G, s, 1.7, [(0, H1, 2.0), (H1, H2, 1.55), (H2, H3 - 1, 1.05)])
                for y0, y1, d in ((3.0, 8.6, 2.0), (10.0, 15.6, 2.0), (20.6, 25.4, 1.55), (26.4, 31.4, 1.55), (35.6, 40.6, 1.05), (41.6, 46.8, 1.05)):
                    if out or y0 > 34:
                        k.poly(shade, *ogive(G, s, y0, y1, 0.46, d + 0.03, 2))
                for y, d in ((H1 - 0.8, 1.9), (H2 - 0.8, 1.45)) if out else ():
                    q = G(s, 0, d - 0.3)
                    k.turned(pale, [(0.5, y), (0.5, y + 1.6), (0.04, y + 4.6)], 4, (q[0], 0, q[2]), turn=math.pi / 4, angle=20)
            q = G(0, 0, 0.0)
            pin(q[0], q[2], H3 + 2.4, 0.42, 6.0, 2)
            for s in (-h / 2, h / 2):
                spike(k, pale, G, s, H3 + 2.6, 0, 0.5, 3.0)
        k.poly(lead, (cx - a, TOP - 0.6, cz - a), (cx + a, TOP - 0.6, cz - a), (cx + a, TOP - 0.6, cz + a), (cx - a, TOP - 0.6, cz + a))
        for sx in (-1, 1):
            for sz in (-1, 1):
                pin(cx + sx * a, cz + sz * a, H3 + 0.4, 0.8, 10.4, 4)

    # ---- between them: the great west door under its gable, and the window with a heart in its tracery.
    W = facing(78.2, Z, 1, 0)
    wall(k, stone, W, -7.6, 7.6, 0, 31.0, 0, 3.8)
    great(k, pale, dark, W, 0, 11.4, 27.6, 4.0, 8, 0.08)
    moulded(k, pale, W, 0, 11.4, 27.6, 4.0, 0, 0.8, 0.7, 6)
    for e in (-1, 1):
        k.grid(pale, [[W(e * s, y, 0.24) for s, y in line] for line in (((0, 21.2), (1.9, 23.2), (1.5, 24.9), (0.5, 25.2), (0, 24.3)), ((0, 21.7), (1.55, 23.3), (1.25, 24.6), (0.55, 24.8), (0, 23.8)))], angle=20)
    peak(k, pale, W, 0, 5.2, 27.2, 35.4, 0.9, 0.4, 6)
    ledge(k, pale, W, -7.6, 7.6, 10.0, 0.45, 0, 0.5)
    crested(k, pale, W, -7.6, 7.6, 30.2, 1.8, 1.7)
    k.grid(stone, [[W(HALF * u * (1 - t), mix(CH, RIDGE + 0.6, t), -1.0) for u in (-1, 0, 1)] for t in (0, 0.5, 1)], angle=20)
    k.poly(shade, *ogive(W, 0, 0, 8.4, 3.0, 0.06, 5))
    for g, d in ((0.0, 0.2), (0.5, 0.55), (1.0, 0.9)):
        moulded(k, pale, W, 0, 0, 8.4 + g, 3.0 + g, 0, 0.35, d, 5)
    for s in (-1.4, 1.4):
        k.poly(door, *ogive(W, s, 0.3, 5.4, 1.1, 0.14, 4))
        k.grid(pale, [ogive(W, s, 0.3, 5.4, 1.1, 0.2, 4), ogive(W, s, 0.3, 5.7, 1.36, 0.2, 4)], angle=20)
    k.grid(pale, [disc(W, 1.05, 0.2, 0, 6.5, 12), disc(W, 0.8, 0.2, 0, 6.5, 12)], True, 20)
    peak(k, pale, W, 0, 4.6, 7.6, 14.2, 1.2, 0.35, 5)
    for s in (-5.6, 5.6):
        for y0, y1 in ((1.4, 5.2), (5.9, 9.4), (12.0, 16.6), (17.4, 22.0), (22.8, 27.4)):
            k.poly(shade, *ogive(W, s, y0, y1, 0.75, 0.05, 3))
            k.grid(pale, [ogive(W, s, y0, y1, 0.75, 0.16, 3), ogive(W, s, y0, y1 + 0.3, 0.98, 0.16, 3)], angle=20)
    for e in (-1, 1):
        k.poly(door, *ogive(facing(78.5, Z + e * 13.4, 1, 0), 0, 0.2, 4.0, 1.1, 0.14, 4))

    # ---- the chapter house: eight sides, a window filling each, a lead roof like a tent.
    cx, cz, R = -33.0, 34.8, 12.0
    k.turned(stone, [(R, 0), (R, 7), (R, 14), (R, 20.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    for i, a, G, h in sides8(cx, cz, R):
        great(k, pale, dark, G, 0, 5.0, 18.6, 2.9, 5)
        moulded(k, pale, G, 0, 5.0, 18.6, 2.9)
        ledge(k, pale, G, -h, h, 3.8, 0.35, 0, 0.3)
        crested(k, pale, G, -h, h, 20.2, 1.6)
        c = a + TAU / 16
        for q, w, y1 in ((R + 0.7, 0.9, 13.0), (R + 0.2, 0.8, 21.5)):
            k.turned(stone, [(w, 0), (w, y1), (w * 0.6, y1 + 0.8)], 4, (cx + math.cos(c) * q, 0, cz + math.sin(c) * q), turn=c + math.pi / 4, angle=20)
        pin(cx + math.cos(c) * (R + 0.2), cz + math.sin(c) * (R + 0.2), 21.4, 0.62, 7.0, 3)
        k.pipe(lead, [(cx + math.cos(c) * q, y, cz + math.sin(c) * q) for q, y in ((R - 0.5, 20.7), (R * 0.36, 34.3), (0.12, 42.5))], 0.13, 3, caps=False)
    k.turned(silver, [(R - 0.5, 20.6), (R * 0.72, 26.6), (R * 0.36, 34.2), (0.12, 42.4)], 8, (cx, 0, cz), turn=math.pi / 8, angle=20)
    k.ball(silver, 0.4, (cx, 42.8, cz), segs=6, rings=4)
    k.pipe(lead, [(cx, 42.6, cz), (cx, 45.0, cz)], 0.06, 4)
    for x0, x1, z0, z1 in ((-23.0, -9.0, 27.4, 34.0), (-16.6, -10.0, 8.0, 34.0)):
        cube(k, stone, x0, x1, z0, z1, 0, 14.0, 4.0)
        for _, G, h in onto(x0, x1, z0, z1):
            crested(k, pale, G, -h, h, 14.0, 1.4)
            for s in spread(-h + 2.6, h - 2.6, 5.0) if h > 4 else (0,):
                great(k, pale, dark, G, s, 4.0, 12.4, 1.5, 2)
    return k.node("york-minster", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ Clifford's Tower
def clifford():
    # heading 144.75: x to the gatehouse and its stair; 0 is the top of the mound, which icon-places.js `lift` puts back.
    k = Kit()
    stone, worn, pale = mat("ct_stone", 0xC9B48A, 0.96), mat("ct_worn", 0xA9956F, 0.97), mat("ct_pale", 0xD8C8A4, 0.94)
    dark, roof, step = mat("ct_dark", 0x26241F, 0.9), mat("ct_roof", 0x5A4636, 0.9), mat("ct_step", 0xA39A88, 0.93)
    iron, deck = mat("ct_iron", 0x3A3D3F, 0.6, 0.4), mat("ct_deck", 0x8B7253, 0.9)
    H, R, at, N = 10.6, 6.9, 4.9, 96
    lobes = [(sx * at, sz * at * 0.94) for sx in (-1, 1) for sz in (-1, 1)]
    ring = []
    for i in range(N):         # the clover's outline: the farthest lobe in every direction
        c, s, far = math.cos(TAU * i / N), math.sin(TAU * i / N), 0
        for x, z in lobes:
            b = c * x + s * z
            q = b * b - (x * x + z * z - R * R)
            if q > 0:
                far = max(far, b + math.sqrt(q))
        ring.append((TAU * i / N, far))
    top = lambda a: H + 0.35 * math.sin(a * 3 + 1) + 0.25 * math.sin(a * 7)  # noqa: E731
    reach = lambda a: ring[round((a % TAU) / TAU * N) % N][1]  # noqa: E731
    rows = [(-1.6, 1.05), (0.0, 1.035), (2.6, 1.012), (5.4, 1.0), (8.0, 0.997), (None, 0.995), (None, 0.86), (9.2, 0.86)]
    k.grid(stone, [[(math.cos(a) * f * g, top(a) if y is None else y, math.sin(a) * f * g) for a, f in ring + ring[:1]] for y, g in rows], angle=32)
    k.poly(deck, *[(math.cos(a) * f * 0.87, 9.3, math.sin(a) * f * 0.87) for a, f in ring[::3]])

    def on(b, a, y, out=0.05):
        """A frame on a lobe's round face, `a` its direction from that lobe's middle."""
        x, z = b
        g = R * (1.035 - 0.035 * min(1, y / 5.4)) + out + (0.35 if y < 2.6 else 0.12 if y < 5.4 else 0)
        return facing(x + math.cos(a) * g, z + math.sin(a) * g, math.cos(a), math.sin(a))

    # blocks of other shades here and there, the arrow slits, the turrets corbelled out between the lobes.
    rnd = random.Random(7)
    for b in lobes:
        mid = math.atan2(b[1], b[0])
        for i in range(56):
            y, w, h = 0.4 + rnd.random() * 9.4, 0.3 + rnd.random() * 0.4, 0.16 + rnd.random() * 0.12
            G = on(b, mid + (rnd.random() * 2 - 1) * 1.05, y, 0.03)
            k.poly((worn, pale)[i % 2], G(-w, y - h), G(w, y - h), G(w, y + h), G(-w, y + h))
        for t, y, tall, cross in ((0.0, 6.4, 2.0, 1), (0.8, 3.0, 1.0, 0), (-0.8, 3.0, 1.0, 0), (0.9, 7.4, 1.2, 0), (-0.9, 7.4, 1.2, 0)):
            G = on(b, mid + t, y, 0.06)
            k.poly(dark, G(-0.13, y), G(0.13, y), G(0.13, y + tall), G(-0.13, y + tall))
            if cross:
                k.poly(dark, G(-0.42, y + tall * 0.6), G(0.42, y + tall * 0.6), G(0.42, y + tall * 0.6 + 0.26), G(-0.42, y + tall * 0.6 + 0.26))
    for a in (math.pi / 2, math.pi, -math.pi / 2):
        f = reach(a)
        x, z = math.cos(a) * (f + 0.1), math.sin(a) * (f + 0.1)
        k.turned(pale, [(0.2, 3.6), (0.9, 4.4), (1.5, 5.2), (1.55, H + 0.5), (1.2, H + 0.5), (1.2, H - 0.6), (0, H - 0.6)], 14, (x, 0, z), angle=35)
        G = facing(math.cos(a) * (f + 1.7), math.sin(a) * (f + 1.7), math.cos(a), math.sin(a))
        k.poly(dark, G(-0.12, 7.0), G(0.12, 7.0), G(0.12, 8.6), G(-0.12, 8.6))
    # ---- the gatehouse, its brown tiled hat, two coats of arms over the door.
    x0, x1, h = 5.0, 12.4, 3.7
    cube(k, pale, x0, x1, -h, h, -1.0, 11.0, 2.4)
    tip, eave = (x0 + 3.4, 13.2, 0), [(x0, 10.9, -h - 0.2), (x1 + 0.2, 10.9, -h - 0.2), (x1 + 0.2, 10.9, h + 0.2), (x0, 10.9, h + 0.2)]
    for i in range(4):
        k.poly(roof, eave[i], eave[(i + 1) % 4], tip)
    F = facing(x1, 0, 1, 0)
    ledge(k, worn, F, -h, h, 10.6, 0.3, 0, 0.25)
    for s in (-3.1, 3.1):
        for y0, y1, d in ((-1, 6.0, 1.0), (6.0, 9.6, 0.6)):
            k.box(stone, (1.1, y1 - y0, d), (s, y0, d / 2), F)
            k.box(worn, (1.2, 0.35, d + 0.1), (s, y1 - 0.2, d / 2), F, 0.3)
    k.poly(dark, *round_head(F, 0, 0.0, 2.9, 1.0, 0.05))
    k.grid(worn, [round_head(F, 0, 0, y, w, d) for y, w, d in ((2.9, 1.0, 0.06), (2.9, 1.0, 0.3), (3.3, 1.35, 0.3), (3.3, 1.35, 0.0))], angle=30)
    for y in (4.6, 6.4):
        k.box(worn, (1.7, 1.6, 0.16), (0, y, 0.06), F)
        k.box(pale, (1.35, 1.25, 0.14), (0, y + 0.17, 0.14), F)
        k.poly(worn, F(-0.4, y + 1.2, 0.23), F(0.4, y + 1.2, 0.23), F(0.4, y + 0.7, 0.23), F(0, y + 0.3, 0.23), F(-0.4, y + 0.7, 0.23))
    for s, y in ((0, 9.0), (-2.1, 5.2), (2.1, 5.2)):
        k.poly(dark, F(s - 0.14, y, 0.04), F(s + 0.14, y, 0.04), F(s + 0.14, y + 0.9, 0.04), F(s - 0.14, y + 0.9, 0.04))
    # ---- the long stair straight up the mound and its rails; the rail round the roof.
    L, D, n, a0 = 23.0, -12.6, 34, x1 + 1.2
    run = lambda t: (a0 + L * t, D * t)  # noqa: E731
    k.poly(step, (x1, -0.05, -1.9), (a0, -0.05, -1.9), (a0, -0.05, 1.9), (x1, -0.05, 1.9))
    tread = [p for i in range(n) for p in ((a0 + L * i / n, D * i / n - 0.05), (a0 + L * i / n, D * (i + 1) / n - 0.05))] + [(a0 + L, D - 0.05)]
    k.grid(step, [[(x, y, z) for x, y in tread] for z in (-1.7, 1.7)], angle=20)
    for e in (-1, 1):
        k.grid(pale, [[(run(t)[0], run(t)[1] + q, e * w) for t in (0, 0.25, 0.5, 0.75, 1)] for q, w in ((-2.4, 2.1), (0.25, 2.1), (0.25, 1.7), (-0.6, 1.7))], angle=20)
        k.pipe(iron, [(run(t)[0], run(t)[1] + 1.15, e * 1.9) for t in (0, 1)], 0.05, 4)
        for i in range(13):
            x, y = run(i / 12)
            k.pipe(iron, [(x, y + 0.1, e * 1.9), (x, y + 1.15, e * 1.9)], 0.04, 4)
        for t in (0.34, 0.66):
            x, y = run(t)
            k.box(pale, (2.6, 1.5, 3.0), (x, y - 1.4, e * 3.5))
            k.box(step, (2.2, 0.12, 2.4), (x, y + 0.1, e * 3.5))
    k.pipe(iron, [(run(t)[0], run(t)[1] + 1.1, 0) for t in (0, 1)], 0.05, 4)
    pts = [(math.cos(a) * f * 0.93, H + 1.25, math.sin(a) * f * 0.93) for a, f in ring[6:-5:3]]
    k.pipe(iron, pts, 0.045, 4)
    for x, y, z in pts:
        k.pipe(iron, [(x, H - 0.4, z), (x, y, z)], 0.035, 3)
    k.pipe(iron, [(6, 11.0, 4), (6, 16.4, 4)], 0.05, 4)
    return k.node("cliffords-tower", 4.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ the gates in the walls
def gate(name, wide, deep, H, arch, arms, slits):
    """A bar: a tall square gatehouse over the street, round turrets on its corners. x is out of the city; the street runs along it."""
    k = Kit()
    stone, worn, pale = mat("yb_stone", 0xC4B490, 0.96), mat("yb_worn", 0x9E9074, 0.97), mat("yb_pale", 0xD6C9A8, 0.94)
    dark, gold, red = mat("yb_dark", 0x232220, 0.92), mat("yb_gold", 0xC79A3C, 0.5, 0.4), mat("yb_red", 0x9A2A2A, 0.7)
    blue, lead, white = mat("yb_blue", 0x27427A, 0.7), mat("yb_lead", 0x7A8285, 0.8), mat("yb_white", 0xE6E1D2, 0.85)
    glass = mat("yb_glass", 0x2A3036, 0.35, 0.2)
    half, X, (ha, ya), n = wide / 2, deep / 2, arch, 10
    rnd = random.Random(len(name))
    # ---- front and back, each a wall with the arch cut out of it, and the passage between.
    head = [(-ha, 0.0)] + [(-math.cos(math.pi * i / n) * ha, ya - ha + math.sin(math.pi * i / n) * ha) for i in range(n + 1)] + [(ha, 0.0)]
    outer = [(-half, 0.0), (-half, ya - ha)] + [(mix(-half, half, i / n), ya + 1.2) for i in range(1, n)] + [(half, ya - ha), (half, 0.0)]
    for e in (1, -1):
        F, outside = facing(e * X, 0, e, 0), e > 0
        k.grid(stone, [[F(s, y, 0) for s, y in outer], [F(s, y, 0) for s, y in head]], angle=20)
        for q in (-1, 1):
            k.poly(stone, F(q * half, ya - ha, 0), F(q * half * (1 - 2 / n), ya + 1.2, 0), F(q * half, ya + 1.2, 0))
        wall(k, stone, F, -half, half, ya + 1.2, H, 0, 2.2)
        k.grid(pale, [[F(s * g, (y - (ya - ha)) * g + (ya - ha) if y > 0 else 0, d) for s, y in head] for g, d in ((1.0, 0.0), (1.0, 0.3), (1.16, 0.3), (1.16, 0.0))], angle=30)
        shut = [(s, y + w * 0.7, w * 0.95, w * 1.3) for s, y, w, _ in arms] if outside else [(-1.7, ya + 2.9, 1.0, 1.3), (1.7, ya + 2.9, 1.0, 1.3)]
        shut += [(0, ya + 1.1, half, 0.3), (0, H * 0.7 + 0.1, half, 0.4)] + [(s, y + tall / 2, 0.4, tall / 2 + 0.2) for s, y, tall, _ in slits]
        for i in range(int(H * wide * 1.5)):
            s, y = (rnd.random() * 2 - 1) * (half - 1.5), rnd.random() * (H - 0.8) + 0.4
            w, h = 0.2 + rnd.random() * 0.3, 0.12 + rnd.random() * 0.08
            if (abs(s) > ha * 1.25 + 0.5 or y > ya + 0.9) and not any(abs(s - a) < c + w and abs(y - b) < d + h for a, b, c, d in shut):
                k.poly((worn, pale)[i % 2], F(s - w, y - h, 0.02), F(s + w, y - h, 0.02), F(s + w, y + h, 0.02), F(s - w, y + h, 0.02))
        for y in (ya + 1.0, H * 0.7):
            ledge(k, worn, F, -half, half, y, 0.28, 0, 0.28)
        for s in (-half + 0.55, half - 0.55):       # the buttresses the turrets stand on
            for y0, y1, w, d in ((0, 2.0, 1.7, 1.35), (2.0, ya + 1.0, 1.5, 1.1), (ya + 1.0, H * 0.7, 1.25, 0.8)):
                k.box(stone, (w, y1 - y0, d), (s, y0, d / 2), F)
                k.box(worn, (w + 0.1, 0.25, d + 0.1), (s, y1 - 0.15, d / 2), F, 0.35)
        for s, y, tall, cross in slits:
            k.poly(dark, F(s - 0.1, y, 0.05), F(s + 0.1, y, 0.05), F(s + 0.1, y + tall, 0.05), F(s - 0.1, y + tall, 0.05))
            if cross:
                k.poly(dark, F(s - 0.35, y + tall * 0.62, 0.05), F(s + 0.35, y + tall * 0.62, 0.05), F(s + 0.35, y + tall * 0.62 + 0.18, 0.05), F(s - 0.35, y + tall * 0.62 + 0.18, 0.05))
        # the parapet, and on its two corners the turrets on their corbels
        T, base = H + (1.6 if outside else 0.9), H * 0.7
        k.box(stone, (wide - 1.6, 1.1, 0.5), (0, H, -0.25), F)
        for s in spread(-half + 2.2, half - 2.2, 1.5) if outside else ():
            k.box(stone, (0.8, 0.75, 0.5), (s, H + 1.1, -0.25), F)
        for q in (-1, 1):
            p, r, ahead = F(q * (half - 0.2), 0, 0.1), 1.35, 0 if outside else math.pi
            k.turned(stone, [(0.5, base - 1.0), (1.0, base - 0.5), (r + 0.14, base), (r + 0.14, base + 0.3), (r, base + 0.35), *[(r, mix(base + 0.35, T, j / 6)) for j in range(1, 7)], (r + 0.12, T), (r + 0.12, T + 0.25), (r - 0.4, T + 0.25), (r - 0.4, T - 0.6), (0, T - 0.6)], 14, (p[0], 0, p[2]), angle=35)
            for a in (0, 0.9, -0.9) if outside else (0,):
                b, y = ahead + a, base + 1.4
                G = facing(p[0] + math.cos(b) * (r + 0.04), p[2] + math.sin(b) * (r + 0.04), math.cos(b), math.sin(b))
                k.poly(dark, G(-0.09, y), G(0.09, y), G(0.09, y + 1.5), G(-0.09, y + 1.5))
                k.poly(dark, G(-0.3, y + 0.9), G(0.3, y + 0.9), G(0.3, y + 1.06), G(-0.3, y + 1.06))
            if outside:
                for i in range(6):
                    b = TAU * i / 6
                    k.box(stone, (0.75, 0.8, 0.4), (0, T + 0.2, 0), facing(p[0] + math.cos(b) * (r - 0.1), p[2] + math.sin(b) * (r - 0.1), math.cos(b), math.sin(b)))
                statue(k, pale, (p[0], T + 0.9, p[2]), 1.7, 0, pose="god", triangles=260)
        if not outside:
            for s in (-1.7, 1.7):
                k.box(pale, (1.5, 1.9, 0.14), (s, ya + 2.0, 0.05), F)
                for a in (-0.33, 0.33):
                    k.poly(glass, F(s + a - 0.26, ya + 2.2, 0.14), F(s + a + 0.26, ya + 2.2, 0.14), F(s + a + 0.26, ya + 3.6, 0.14), F(s + a - 0.26, ya + 3.6, 0.14))
            continue
        for s, y, w, kind in arms:      # painted shields: the city's red cross, the kingdom's four quarters
            k.box(pale, (w * 1.5, w * 1.75, 0.16), (s, y - w * 0.15, 0.06), F)
            for m, f, d in ((gold, 1.0, 0.16), (white if kind == "city" else red, 0.86, 0.19)):
                k.poly(m, *[F(s + u * w * f, y + v * w * f + w * (1 - f) * 0.7, d) for u, v in ((-0.5, 1.2), (0.5, 1.2), (0.5, 0.5), (0.3, 0.12), (0, -0.08), (-0.3, 0.12), (-0.5, 0.5))])
            patch = ((red, -0.08, 0.2, 0.08, 1.08), (red, -0.42, 0.62, 0.42, 0.78)) if kind == "city" else ((blue, -0.42, 0.69, -0.02, 1.05), (blue, 0.02, 0.26, 0.38, 0.62))
            for m, a, b, c, d in patch:
                k.poly(m, F(s + a * w, y + b * w, 0.21), F(s + c * w, y + b * w, 0.21), F(s + c * w, y + d * w, 0.21), F(s + a * w, y + d * w, 0.21))
            k.poly(worn, F(s - w * 0.85, y + w * 1.65, 0.5), F(s + w * 0.85, y + w * 1.65, 0.5), F(s, y + w * 2.3, 0.12))
    k.grid(worn, [[(x, y, s) for s, y in head] for x in (-X, 0, X)], angle=30)
    for e in (-1, 1):
        G = facing(0, e * half, 0, e)
        wall(k, stone, G, -X, X, 0, H, 0, 2.4)
        k.box(stone, (deep, 1.0, 0.5), (0, H, -0.25), G)
        ledge(k, worn, G, -X, X, H * 0.7, 0.28, 0, 0.28)
        for i in range(int(H * deep * 0.7)):
            s, y, w, h = (rnd.random() * 2 - 1) * (X - 1.4), rnd.random() * (H - 0.8) + 0.4, 0.2 + rnd.random() * 0.3, 0.12 + rnd.random() * 0.08
            if abs(y - H * 0.7 - 0.1) > 0.4:
                k.poly((worn, pale)[i % 2], G(s - w, y - h, 0.02), G(s + w, y - h, 0.02), G(s + w, y + h, 0.02), G(s - w, y + h, 0.02))
    k.poly(lead, (-X, H + 0.1, -half), (X, H + 0.1, -half), (X, H + 0.1, half), (-X, H + 0.1, half))
    return k.node(name, 4.0, 0.5, 12, broad=True)


def bootham():
    # heading 310.5: x out of the city, towards the art gallery's square.
    return gate("bootham-bar", 9.4, 8.6, 12.4, (2.15, 5.4), [(-1.7, 7.4, 1.0, "city"), (1.7, 7.4, 1.0, "city")], [(-1.2, 9.8, 1.0, False), (1.2, 9.8, 1.0, False)])


def micklegate():
    # heading 214.5: x out of the city, down the road to the south.
    return gate("micklegate-bar", 9.6, 7.8, 14.8, (2.2, 5.0), [(0, 8.4, 1.45, "royal"), (-2.3, 7.4, 1.0, "city"), (2.3, 7.4, 1.0, "city")], [(-1.3, 11.9, 1.2, True), (1.3, 11.9, 1.2, True)])


BUILD = {"york-minster": minster, "cliffords-tower": clifford, "bootham-bar": bootham, "micklegate-bar": micklegate}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        path = os.path.join(out, name + ".glb")
        export(path, [node])
