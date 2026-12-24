"""The East Village for City Drive (new-york.py makes it): the brownstone at the head of the Bowery, the city's free school of 1859.

On its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's given in
src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from new_york_cathedral import flat  # noqa: E402
from new_york_harbor import words  # noqa: E402
from new_york_round import heads, pierce  # noqa: E402
from new_york_squares import clock  # noqa: E402

g = GROUND


def y(v):
    return g + v


def cooper_union():
    k = Kit()
    stone, trim, deep = mat("cu_stone", 0x94695A, 0.93), mat("cu_trim", 0xA3786A, 0.88), mat("cu_shade", 0x6F4D42, 0.94)
    pane, shop, bar = mat("cu_pane", 0x2A3136, 0.2, 0.2), mat("cu_shop_door_beam_w", 0x5B6460, 0.22, 0.1), mat("cu_bar", 0x3C4A45, 0.6)
    roof, sky, face, ink = mat("cu_roof", 0x6C6A66, 0.95), mat("cu_sky_moon_beam_w", 0x8FB4AC, 0.2, 0.1), mat("cu_dial", 0xE4DFD0, 0.6), mat("cu_ink", 0x2B2622, 0.7)
    white, blue, red, pole = mat("cu_white", 0xE8E6E0, 0.8), mat("cu_blue", 0x2B3566, 0.8), mat("cu_red", 0xA8343A, 0.8), mat("cu_pole", 0xB7B9BA, 0.5, 0.3)
    A, B, C, D, E, Fv, G, H = (-29.89, 13.54), (28.63, 13.6), (25.49, 2.41), (28.72, 1.64), (22.25, -21.08), (18.24, -19.88), (16.06, -27.48), (-30.21, -12.14)

    def side(p, q):
        """A wall from p to q, its outside on the right as one walks it: its frame about its middle, and half its length."""
        long = math.dist(p, q)
        ax, az = (q[0] - p[0]) / long, (q[1] - p[1]) / long
        return Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), (ax, az), (-az, ax)), long / 2

    TOP = 23.2        # Under the great cornice.

    def band(F, a, b, v, out=0.3, tall=0.45, m=trim):
        k.cornice(m, F, a, b, [(0, y(v)), (out * 0.5, y(v + 0.08)), (out, y(v + tall * 0.45)), (out, y(v + tall)), (0, y(v + tall + out * 0.5))])

    def bars(F, s, w, v0, v1, d, across=()):
        k.box(bar, (0.09, v1 - v0, 0.08), (s, y(v0), d), F)
        for v in across:
            k.box(bar, (w * 2, 0.09, 0.08), (s, y(v), d), F)

    def arcade(F, a, b, n, lit=True):
        """The street floor: arch after arch, a pier between each two."""
        w = (b - a) / n
        for i in range(n):
            s = a + w * (i + 0.5)
            pierce(k, stone, F, s - w / 2, s + w / 2, y(-1), y(5.3), s, w * 0.35, y(0.35), y(3.35), "round", 0.55, shop if lit else pane, 10, (trim, 0.24, 0.14))
            bars(F, s, w * 0.35, 0.35, 3.4 + w * 0.33, -0.5, (3.35,))
            k.box(trim, (w * 0.2, 0.28, 0.24), (s - w / 2, y(3.2), 0.1), F)
        k.box(trim, (w * 0.2, 0.28, 0.24), (b - w * 0.1, y(3.2), 0.1), F)

    def bay(F, a, b, kind=2):
        """One bay from the first floor's band to the cornice: a square window, a tall arch over two floors, a group of small ones."""
        s, w = (a + b) / 2, (b - a) / 2
        q = min(1.05, w * 0.52)
        k.box(trim, (q * 2 + 0.6, 0.25, 0.4), (s, y(5.95), 0.12), F)
        pierce(k, stone, F, a, b, y(5.3), y(9.6), s, q, y(6.2), y(8.9), "square", 0.4, pane, 4, (trim, 0.24, 0.12))
        bars(F, s, q, 6.2, 8.9, -0.34, (7.55,))
        # (The tall one: two lights side by side on each floor, a round one over them, in a deep frame on little columns.)
        r = min(1.36, w * 0.62)
        pierce(k, stone, F, a, b, y(9.6), y(18.2), s, r, y(10.5), y(15.6), "round", 0.62, pane, 12, (trim, 0.36, 0.24))
        for e in (-1, 1):
            k.column(trim, F, s + e * (r + 0.02), -0.12, y(10.5), y(15.6), 0.16, 6)
        k.box(trim, (r * 2, 0.85, 0.3), (s, y(12.9), -0.42), F)
        k.box(trim, (0.24, 6.2, 0.26), (s, y(10.5), -0.46), F)
        for e in (-1, 1):
            k.pipe(trim, [F(p, y(v), -0.44) for p, v in heads("round", s + e * r / 2, r / 2 - 0.04, 15.2, 0, 6)], 0.09, 4, None, False)
            k.box(bar, (r - 0.14, 0.09, 0.08), (s + e * r / 2, y(11.7), -0.52), F)
            k.box(bar, (r - 0.14, 0.09, 0.08), (s + e * r / 2, y(14.5), -0.52), F)
        k.grid(trim, [[F(s + math.cos(t) * p, y(16.15) + math.sin(t) * p, d) for t in [TAU * i / 8 for i in range(8)]] for p, d in ((0.36, -0.5), (0.36, -0.36), (0.26, -0.36), (0.26, -0.5))], True, 35)
        k.box(trim, (0.4, 0.7, 0.4), (s, y(16.85), 0.2), F)
        k.box(trim, (r * 2 + 1.1, 0.24, 0.42), (s, y(10.2), 0.14), F)
        # (The small ones, under a hood.)
        c = min(0.5, w * 0.6 / kind)
        for j in range(kind):
            m = s + (j - (kind - 1) / 2) * c * 2.5
            pierce(k, stone, F, a if j == 0 else m - c * 1.25, b if j == kind - 1 else m + c * 1.25, y(18.2), y(TOP), m, c, y(19.1), y(20.9), "round", 0.45, pane, 6, (trim, 0.13, 0.12))
            bars(F, m, c, 19.1, 21.3, -0.38, (20.2,))
        k.box(trim, (c * 2.5 * kind + 0.8, 0.26, 0.5), (s, y(18.7), 0.16), F)
        k.cornice(trim, F, s - c * 1.25 * kind - 0.45, s + c * 1.25 * kind + 0.45, [(0, y(21.95)), (0.18, y(22.0)), (0.42, y(22.2)), (0.42, y(22.42)), (0, y(22.6))])
        for e in (-1, 1):
            k.box(trim, (0.22, 0.62, 0.34), (s + e * (c * 1.25 * kind + 0.28), y(21.4), 0.16), F)

    def crown(F, a, b, size=0.5):
        """The great cornice, on brackets."""
        band(F, a, b, TOP - 0.55, 0.22, 0.35)
        k.cornice(trim, F, a - 0.0, b + 0.0, [(0, y(TOP)), (0.18, y(TOP + 0.1)), (0.24, y(TOP + 0.75)), (0.95, y(TOP + 0.95)), (1.15, y(TOP + 1.25)), (1.15, y(TOP + 1.5)), (0, y(TOP + 1.75))])
        n = max(2, round((b - a) / 1.3))
        for i in range(n + 1):
            k.box(trim, (0.28, 0.62, 0.68), (mix(a + 0.2, b - 0.2, i / n), y(TOP + 0.32), 0.42), F, 0.9)

    def attic(F, a, b, n, arched=True, gable=False):
        """What was built on top in the 1890s: arched windows between pilasters, on a row of little corbels."""
        v0, v1 = 24.6, 30.6
        w = (b - a) / n
        for i in range(n):
            s = a + w * (i + 0.5)
            r = min(0.62, w * 0.3)
            pierce(k, stone, F, s - w / 2, s + w / 2, y(v0), y(v1), s, r, y(26.3 if arched else 26.8), y(28.4 if arched else 28.6), "round" if arched else "flat", 0.4, pane, 10 if arched else 4, (trim, 0.2, 0.12))
            bars(F, s, r, 26.3 if arched else 26.8, 28.6, -0.34, (27.5,))
            if arched:
                k.box(trim, (0.3, 3.9, 0.16), (s - w / 2, y(25.9), 0.05), F)
        if arched:
            m = round((b - a) / 0.75)
            for i in range(m):
                k.box(trim, (0.3, 0.55, 0.24), (mix(a, b, (i + 0.5) / m), y(25.0), 0.1), F, 0.8)
            band(F, a, b, 25.6, 0.2, 0.24)
            band(F, a, b, v1 - 0.75, 0.45, 0.55)
        else:
            band(F, a, b, v1 - 0.3, 0.18, 0.25)

    # ---- The long side to Cooper Square.
    F, h = side(A, B)
    arcade(F, -h + 1.0, h - 1.0, 17)
    for e in (-1, 1):
        flat(k, stone, F, *sorted((e * h, e * (h - 1.0))), -1, 5.3)
    band(F, -h, h, 5.2, 0.4, 0.55)
    n = 11
    for i in range(n):
        a = -h + 0.9 + (2 * h - 1.8) * i / n
        bay(F, a, a + (2 * h - 1.8) / n, 3 if i in (0, n - 1) else 2)
        if i:
            k.box(trim, (0.5, TOP - 5.7, 0.14), (a, y(5.7), 0.05), F)
    for e in (-1, 1):
        flat(k, stone, F, *sorted((e * h, e * (h - 0.9))), 5.3, TOP)
        for j in range(24):                              # (Cut blocks up the corners.)
            k.box(trim, (0.95 if j % 2 else 0.7, 0.62, 0.12), (e * (h - (0.48 if j % 2 else 0.35)), y(5.9 + j * 0.72), 0.04), F)
    band(F, -h, h, 9.4, 0.22, 0.3)
    band(F, -h, h, 17.9, 0.22, 0.3)
    crown(F, -h, h)
    attic(F, -h, -h + 24, 10)
    attic(F, -h + 24, h, 11, False)

    # ---- The front down the Bowery, with its porch and its clock.
    F, h = side(H, A)
    w = (2 * h - 1.8) / 5
    for i in range(5):
        a = -h + 0.9 + w * i
        bay(F, a, a + w, 3 if i in (0, 4) else 2)
    arcade(F, -h + 0.9, -h + 0.9 + w, 2, False)
    arcade(F, h - 0.9 - w, h - 0.9, 2, False)
    flat(k, deep, F, -w * 1.5, w * 1.5, -1, 5.3)
    for e in (-1, 1):
        flat(k, stone, F, *sorted((e * h, e * (h - 0.9))), -1, TOP)
        for j in range(24):
            k.box(trim, (0.95 if j % 2 else 0.7, 0.62, 0.12), (e * (h - (0.48 if j % 2 else 0.35)), y(5.9 + j * 0.72), 0.04), F)
    band(F, -h, h, 5.2, 0.4, 0.55)
    band(F, -h, h, 9.4, 0.22, 0.3)
    band(F, -h, h, 17.9, 0.22, 0.3)
    crown(F, -h, h)
    # (The porch: three arches at the street, and over them an open room of columns.)
    P, half, out = lambda s, v, d=0.0: F(s, v, d + 2.6), w * 1.42, 2.6
    for j in range(3):
        s = (j - 1) * half * 2 / 3
        pierce(k, stone, P, s - half / 3, s + half / 3, y(-1), y(5.3), s, half * 0.235, y(0.15), y(3.3), "round", 0.8, None, 14, (trim, 0.3, 0.16))
    for e in (-1, 1):
        c = F(e * half, 0, out / 2)
        S = Frame((c[0], 0, c[2]), *(((F(0, 0, -1)[0] - F(0, 0, 0)[0]) * e, (F(0, 0, -1)[2] - F(0, 0, 0)[2]) * e), ((F(1, 0, 0)[0] - F(0, 0, 0)[0]) * e, (F(1, 0, 0)[2] - F(0, 0, 0)[2]) * e)))
        pierce(k, stone, S, -out / 2, out / 2, y(-1), y(5.3), 0, 0.95, y(0.15), y(3.3), "round", 0.8, None, 14, (trim, 0.3, 0.16))
        for v in (5.2, 9.9):
            band(S, -out / 2, out / 2, v, 0.32, 0.6)
        k.poly(trim, S(-out / 2, y(9.0), 0), S(out / 2, y(9.0), 0), S(out / 2, y(10.0), 0), S(-out / 2, y(10.0), 0))
    k.poly(deep, F(-half, y(5.3), 0), F(half, y(5.3), 0), F(half, y(5.3), out), F(-half, y(5.3), out))
    k.poly(deep, F(-half, y(5.75), 0), F(-half, y(5.75), out), F(half, y(5.75), out), F(half, y(5.75), 0))
    for v in (5.2, 9.9):
        band(P, -half, half, v, 0.32, 0.6)
    k.poly(trim, P(-half, y(9.0)), P(half, y(9.0)), P(half, y(10.0)), P(-half, y(10.0)))
    k.poly(deep, F(-half, y(9.0), 0), F(half, y(9.0), 0), F(half, y(9.0), out), F(-half, y(9.0), out))
    k.poly(roof, F(-half, y(10.5), 0), F(-half, y(10.5), out), F(half, y(10.5), out), F(half, y(10.5), 0))
    for j in range(4):
        s = (j - 1.5) * half * 2 / 3.25
        k.column(trim, P, s, -0.45, y(5.75), y(9.0), 0.36, 12)
    for j in range(3):                                    # (A low rail between them.)
        s = (j - 1) * half * 2 / 3.25
        k.box(trim, (half * 0.42, 0.16, 0.2), (s, y(6.6), -0.45), P)
        for i in range(6):
            k.box(trim, (0.12, 0.8, 0.12), (s + (i - 2.5) * half * 0.068, y(5.8), -0.45), P)
    # (On top: the clock, under a gable, a flag over it.)
    attic(F, -h, -3.1, 5)
    attic(F, 3.1, h, 5)
    k.poly(stone, *[F(s, y(v), 0.35) for s, v in ((-3.1, 24.6), (3.1, 24.6), (3.1, 31.4), (0, 33.2), (-3.1, 31.4))])
    for e in (-1, 1):
        k.poly(stone, *[F(e * 3.1, y(v), d) for v, d in ((24.6, 0.35), (24.6, -2.4), (31.4, -2.4), (31.4, 0.35))][:: e])
        a, b = (e * 3.5, 31.2), (0, 33.25)
        k.grid(trim, [[F(p[0], y(p[1] + u), d) for p in (a, b)] for u, d in ((-0.35, 0.35), (-0.2, 0.75), (0.2, 0.85), (0.32, 0.75), (0.32, -2.4))][:: -e], False, 30)
    k.poly(roof, F(-3.4, y(31.4), -2.4), F(0, y(33.4), -2.4), F(3.4, y(31.4), -2.4))
    for r0, r1, o in ((1.95, 1.62, 0.5),):
        k.grid(trim, [[F(math.cos(t) * r, y(29.0) + math.sin(t) * r, d) for t in [TAU * i / 32 for i in range(32)]] for r, d in ((r0, 0.35), (r0, o + 0.12), (r1, o + 0.12), (r1, 0.36))], True, 30)
    clock(k, lambda s, v, d=0.0: F(s, v, d + 0.3), 29.0, 1.55, trim, face, ink, (10, 9))
    for s in (-1.1, 1.1):
        pierce(k, stone, lambda p, v, d=0.0: F(p, v, d + 0.36), s - 1.0, s + 1.0, y(24.7), y(26.9), s, 0.42, y(25.1), y(26.0), "round", 0.3, pane, 8, (trim, 0.14, 0.1))
    q = F(0, 0, -1.2)
    k.pipe(pole, [(q[0], y(32.4), q[2]), (q[0], y(41.0), q[2])], 0.09, 6, 0.05)
    k.ball(pole, 0.16, (q[0], y(41.1), q[2]), (1, 1, 1), 6, 4)
    flag(k, (q[0], y(38.9), q[2]), white, blue, red)

    # ---- The side to Astor Place: tall windows, and in the middle a front that stands out, an open gallery of five arches with a hall over it.
    F, h = side(D, E)
    n = 5
    w = 2 * h / n * 0.94
    k.box(trim, (2 * h, 0.5, 0.2), (0, y(0), 0.05), F)
    for i in range(n):
        s = (i - 2) * w
        a, b = (-h if i == 0 else s - w / 2), (h if i == n - 1 else s + w / 2)
        pierce(k, stone, F, a, b, y(-1), y(5.3), s, 0.95, y(0.4), y(3.5), "square", 0.5, pane if i % 4 else shop, 4, (trim, 0.3, 0.16))
        k.cornice(trim, F, s - 1.5, s + 1.5, [(0, y(3.95)), (0.36, y(4.1)), (0.36, y(4.3)), (0, y(4.45))])
        # (The gallery: its back wall 3 m in, the arches on columns.)
        pierce(k, stone, F, a, b, y(5.3), y(13.4), s, w * 0.4, y(6.0), y(10.2), "round", 0.75, None, 18, (trim, 0.34, 0.22))
        back = lambda p, v, d=0.0: F(p, v, d - 3.0)  # noqa: E731
        pierce(k, stone, back, s - w / 2, s + w / 2, y(6.0), y(13.4), s, w * 0.25, y(6.6), y(9.8), "round", 0.3, shop, 12, (trim, 0.24, 0.12))
        bars(back, s, w * 0.25, 6.6, 10.6, -0.24, (8.2, 9.8))
        for e in (-1, 1):
            k.column(trim, F, s + e * (w * 0.4 + 0.02), -0.1, y(6.0), y(10.2), 0.27, 10)
            k.column(trim, F, s + e * (w * 0.4 + 0.02), -0.62, y(6.0), y(10.2), 0.24, 8)
        for j in range(5):
            k.box(trim, (0.14, 0.85, 0.14), (s + (j - 2) * w * 0.15, y(6.0), -0.3), F)
        k.box(trim, (w * 0.8, 0.16, 0.24), (s, y(6.85), -0.3), F)
        # (The hall: two floors in one great arch, pairs of columns between.)
        pierce(k, stone, F, a, b, y(13.4), y(TOP), s, w * 0.36, y(14.3), y(19.7), "round", 0.7, pane, 18, (trim, 0.3, 0.2))
        k.box(trim, (w * 0.72, 0.7, 0.4), (s, y(16.9), -0.42), F)
        for p in (-1, 0, 1):
            k.box(trim if p == 0 else bar, (0.22 if p == 0 else 0.09, 6.6 if p == 0 else 6.0, 0.16), (s + p * w * 0.18, y(14.3), -0.6), F)
        for v in (15.6, 18.6, 19.7):
            k.box(bar, (w * 0.72, 0.09, 0.08), (s, y(v), -0.62), F)
        for e in (-1, 1):
            k.column(trim, F, s + e * w * 0.44, 0.16, y(14.0), y(19.7), 0.22, 8)
    k.poly(deep, F(-h, y(6.0), -3), F(h, y(6.0), -3), F(h, y(6.0), -0.7), F(-h, y(6.0), -0.7))
    k.poly(deep, F(-h, y(12.6), -0.7), F(h, y(12.6), -0.7), F(h, y(12.6), -3), F(-h, y(12.6), -3))
    band(F, -h, h, 5.2, 0.4, 0.55)
    band(F, -h, h, 13.2, 0.5, 0.75)
    words(k, trim, F, "COOPER UNION", 0, 12.35, 0.62, 0.05, 0.22)
    crown(F, -h, h)
    for p, q, s0 in ((C, D, 1), (E, Fv, -1)):             # (Its ends.)
        F, h = side(p, q)
        flat(k, stone, F, -h, h, -1, TOP)
        for v in (5.2, 9.4, 13.2, 17.9):
            band(F, -h, h, v, 0.3, 0.45)
        crown(F, -h, h)
    for p, q, n in ((B, C, 2), (Fv, G, 2)):               # (The wall either side of that.)
        F, h = side(p, q)
        w = 2 * (h - 0.5) / n
        arcade(F, -h + 0.5, h - 0.5, 2 * n, False)
        for i in range(n):
            bay(F, -h + 0.5 + w * i, -h + 0.5 + w * (i + 1), 3)
        for e in (-1, 1):
            flat(k, stone, F, *sorted((e * h, e * (h - 0.5))), -1, TOP)
        for v, o in ((5.2, 0.4), (9.4, 0.22), (17.9, 0.22)):
            band(F, -h, h, v, o, 0.5 if v < 6 else 0.3)
        crown(F, -h, h)

    # ---- The side to Fourth Avenue, three gables with rooms of glass behind them at its north end.
    F, h = side(G, H)
    arcade(F, -h + 0.8, h - 0.8, 14)
    n = 9
    w = (2 * h - 1.6) / n
    for i in range(n):
        bay(F, -h + 0.8 + w * i, -h + 0.8 + w * (i + 1), 3 if i in (0, n - 1) else 2)
        if i:
            k.box(trim, (0.5, TOP - 5.7, 0.14), (-h + 0.8 + w * i, y(5.7), 0.05), F)
    for e in (-1, 1):
        flat(k, stone, F, *sorted((e * h, e * (h - 0.8))), -1, TOP)
    band(F, -h, h, 5.2, 0.4, 0.55)
    band(F, -h, h, 9.4, 0.22, 0.3)
    band(F, -h, h, 17.9, 0.22, 0.3)
    crown(F, -h, h)
    wide, back = 8.6, -11.0
    for j in range(3):
        a = -h + 0.4 + j * wide
        # (Its front: steep to the south, glass down to the north.)
        lo, tip, end = (a, 24.7), (a + wide * 0.66, 31.0), (a + wide, 24.7)
        m = a + wide * 0.62
        k.poly(stone, *[F(s, y(v), 0.05) for s, v in (lo, end, tip)])
        for p, q in ((lo, tip), (tip, end)):
            k.grid(trim, [[F(s, y(v + u), d) for s, v in (p, q)] for u, d in ((-0.3, 0.05), (-0.15, 0.4), (0.25, 0.45), (0.3, 0.3), (0.3, -0.4))][::-1], False, 30)
        for e in (-1, 1):
            pierce(k, stone, lambda s, v, d=0.0: F(s, v, d + 0.1), m + (e - 1) * 0.55, m + (e + 1) * 0.55, y(25.4), y(28.0), m + e * 0.55, 0.42, y(25.8), y(26.9), "round", 0.25, sky, 10, (trim, 0.12, 0.1))
        k.poly(sky, F(lo[0], y(lo[1]), back), F(lo[0], y(lo[1]), -0.4), F(tip[0], y(tip[1]), -0.4), F(tip[0], y(tip[1]), back))
        k.poly(roof, F(tip[0], y(tip[1]), back), F(tip[0], y(tip[1]), -0.4), F(end[0], y(end[1]), -0.4), F(end[0], y(end[1]), back))
        k.poly(stone, *[F(s, y(v), back) for s, v in (lo, tip, end)])
        for i in range(1, 9):
            d = mix(-0.4, back, i / 9)
            k.pipe(bar, [F(lo[0], y(lo[1] + 0.05), d), F(tip[0], y(tip[1] + 0.05), d)], 0.06, 3, None, False)
        for t in (0.33, 0.67):
            k.pipe(bar, [F(mix(lo[0], tip[0], t), y(mix(lo[1], tip[1], t) + 0.05), d) for d in (-0.4, back)], 0.06, 3, None, False)
    attic(F, h - 17.4, h, 7)
    # (The round brick house of its first lift, in the roof: there before anybody had made one to put in it.)
    c = F(h - 19.6, 0, -4.2)
    k.turned(stone, [(2.0, y(23)), (2.0, y(32.4)), (2.15, y(32.5)), (2.15, y(32.9)), (0, y(33.1))], 20, (c[0], 0, c[2]), angle=30)

    # ---- Its roofs, and the plain backs of what stands on them.
    k.poly(roof, *[(x, y(24.75), z) for x, z in (A, B, C, D, E, Fv, G, H)])
    a, b = (-29.89 + 0.1, 13.4), (28.5, 13.4)
    c, d, e_ = (20.0, 0.6), (-12.9, 0.6), (-12.9, -17.7)
    hh = (-30.0, -12.1)
    k.poly(roof, *[(x, y(30.6), z) for x, z in (a, b, c, d, e_, hh)])
    for p, q in ((b, c), (c, d), (d, e_)):
        F, h = side(p, q)
        flat(k, stone, F, -h, h, 24.6, 31.0)
        for i in range(max(1, round(h / 2.4))):
            s = (i + 0.5) * 4.8 - round(h / 2.4) * 2.4
            pierce(k, stone, lambda u, v, o=0.0: F(u, v, o + 0.08), s - 0.9, s + 0.9, y(26.3), y(29.2), s, 0.62, y(26.8), y(28.6), "square", 0.2, pane, 4, (trim, 0.12, 0.06))
    return k.node("cooper-union", 5.0, 0.42, 12)


def flag(k, at, white, blue, red):
    """The country's, in a light wind, downwind of its pole."""
    x, v, z = at
    long, high, n = 3.2, 1.9, 8

    def P(u, w):
        return (x - long * u, v + high * w - 0.12 * u * u + math.sin(u * 7) * 0.05, z + math.sin(u * 6.5) * 0.22 * u)
    for i in range(13):
        m = red if i % 2 == 0 else white
        k.grid(m, [[P(j / n, (13 - i - e) / 13) for j in range(n + 1)] for e in (0, 1)], False, 60)
        k.grid(m, [[P(j / n, (13 - i - e) / 13) for j in range(n + 1)] for e in (1, 0)], False, 60)
    for o in (0.012, -0.012):
        rows = [[(lambda p: (p[0], p[1], p[2] + o))(P(0.42 * j / 4, w)) for j in range(5)] for w in (1.0, 6 / 13)]
        k.grid(blue, rows if o > 0 else rows[::-1], False, 60)
