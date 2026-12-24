"""Turin for City Drive, as europe.py: the Mole Antonelliana, Palazzo Madama, the Gran Madre over the Po and the basilica of Superga on its hill.
  python europe_turin.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import corbels, cube, ogive, wall  # noqa: E402
from europe_halls import clockface, pane  # noqa: E402
from europe_monaco import arched, hoop, off, rubble  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_vienna import brow, round_pane, urn  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, slated, upright  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import disc, facing, rail, statue  # noqa: E402


def order(k, m, F, s, d, y0, y1, r, sides=10):
    """A Corinthian column: base, shaft, a flared leafy capital in two rows, its square slab."""
    h = r * 2.3
    c = F(s, 0, d)
    k.turned(m, [(r * 1.35, y0 + r * 0.35), (r * 1.4, y0 + r * 0.6), (r, y0 + r * 0.95), (r * 0.98, mix(y0, y1, 0.4)), (r * 0.84, y1 - h), (r * 0.98, y1 - h * 0.95), (r * 1.12, y1 - h * 0.56), (r * 0.95, y1 - h * 0.52), (r * 1.45, y1 - h * 0.14)], sides, (c[0], 0, c[2]), angle=50)
    k.box(m, (r * 2.8, r * 0.36, r * 2.8), (s, y0, d), F)
    k.box(m, (r * 2.7, h * 0.15, r * 2.7), (s, y1 - h * 0.15, d), F)


def flatcol(k, m, F, s, y0, y1, w, d=0.22):
    """A flat column on a wall, with its foot and its leafy head."""
    upright(k, m, F, s, y0, y1, w, 0, d)
    k.box(m, (w * 1.3, w * 0.5, d * 2.6), (s, y0, 0.0), F)
    k.box(m, (w * 1.2, w * 0.95, d * 2.6), (s, y1 - w * 1.1, 0.02), F)
    k.box(m, (w * 1.45, w * 0.2, d * 3.4), (s, y1 - w * 0.2, 0.02), F)


def teeth_row(k, m, F, half, y, d, step=0.8, w=0.34, h=0.42, out=0.4):
    for s in spread(-half, half, step):
        k.box(m, (w, h, out), (s, y, d), F)


# ------------------------------------------------------------------------ the Mole Antonelliana
def mole():
    # heading 118. A square hall in two orders of columns, a dome of four curved sides, a temple on it, and a spire to 167 m.
    k = Kit()
    stone, trim, shade = mat("mo_stone", 0xCDBE9F, 0.93), mat("mo_trim", 0xDACDB1, 0.91), mat("mo_shade", 0xB3A488, 0.94)
    slab, slab2, rib = mat("mo_slab", 0x7E8686, 0.72, 0.08), mat("mo_slab2", 0x8C9492, 0.72, 0.08), mat("mo_rib", 0x9AA09C, 0.8)
    glass, lattice, iron = mat("mo_glass", 0x39444C, 0.3, 0.25), mat("mo_lattice", 0x7FA0AE, 0.4, 0.15), mat("mo_iron", 0x2C2F30, 0.6)
    base, grey, star = mat("mo_base", 0xA59C8C, 0.95), mat("mo_grey", 0xA9A79C, 0.85), mat("mo_star", 0xE2C56A, 0.35, 0.5)

    # ---- the lower order: tall columns on a base, two rows of windows between them, all the way round.
    A = 19.4
    for name, F, half in onto(-A, A, -A, A):
        wall(k, base, F, -half, half, -1.5, 3.2, 0.5, 4)
        k.poly(base, F(-half, 3.2, 0.5), F(half, 3.2, 0.5), F(half, 3.2, 0), F(-half, 3.2, 0))
        wall(k, stone, F, -half, half, 3.2, 21.0, 0, 3.6)
        n = 8
        w = 2 * half / n
        for i in range(n):
            s = -half + w * (i + 0.5)
            pane(k, trim, glass, F, s, 0.4, 0.8, 1.9, 0.2, 0.5, False, False)
            round_pane(k, trim, glass, F, s, 4.6, 10.0, 1.15, 0.3)
            brow(k, trim, F, s, 10.6, 1.7, 0, 1)
            pane(k, trim, glass, F, s, 13.0, 1.0, 4.4, 0.26)
            for y in (14.4, 15.9):
                k.poly(trim, F(s - 1.0, y, 0.09), F(s + 1.0, y, 0.09), F(s + 1.0, y + 0.1, 0.09), F(s - 1.0, y + 0.1, 0.09))
        for i in range(n + 1):
            s = -half + w * i
            s = max(-half + 0.8, min(half - 0.8, s))
            order(k, trim, F, s, 0.42, 3.2, 18.4, 0.62, 10)
        k.cornice(trim, F, -half - 1.0, half + 1.0, [(0, 18.4), (0.95, 18.4), (0.95, 19.1), (1.05, 19.2), (1.05, 20.0), (1.35, 20.2), (1.9, 20.7), (1.95, 21.2), (0, 21.4)], False)
        teeth_row(k, trim, F, half + 0.8, 20.05, 1.3, 0.9, 0.4, 0.4, 0.5)
        rail(k, trim, F, -half - 0.8, half + 0.8, 21.4, 1.2, 1.2, 0.8)
    k.poly(base, (-A - 1.2, 21.4, -A - 1.2), (A + 1.2, 21.4, -A - 1.2), (A + 1.2, 21.4, A + 1.2), (-A - 1.2, 21.4, A + 1.2))
    # The porch along the front and its two wings, with steps.
    for e in (-1, 1):
        cube(k, stone, 7.6, 20.4, e * 22.4 - 2.9, e * 22.4 + 2.9, -1.5, 13.0, 3.6)
        for name, F, half in onto(7.6, 20.4, e * 22.4 - 2.9, e * 22.4 + 2.9):
            if name == ("N" if e > 0 else "S"):
                continue
            for s in spread(-half, half, 3.9):
                round_pane(k, trim, glass, F, s, 3.6, 8.6, 0.95, 0.28)
            for s in (-half + 0.6, half - 0.6):
                flatcol(k, trim, F, s, 1.6, 11.4, 0.9)
            k.cornice(trim, F, -half - 0.6, half + 0.6, [(0, 11.4), (0.4, 11.6), (0.5, 12.2), (1.0, 12.7), (1.0, 13.1), (0, 13.2)], False)
            rail(k, trim, F, -half, half, 13.2, 1.0, 0.3, 0.8)
    F = facing(A, 0, 1, 0)
    for j in range(5):
        k.box(base, (12 + j * 0.8, 0.34, 0.7), (0, 1.2 - 0.34 * j, 0.9 + 0.5 * j), F)

    # ---- the upper order, set back, and the band of half-round windows in blue panes.
    B = 18.0
    for name, F, half in onto(-B, B, -B, B):
        wall(k, stone, F, -half, half, 21.4, 43.0, 0, 3.6)
        n = 9
        w = 2 * half / n
        for i in range(n):
            s = -half + w * (i + 0.5)
            round_pane(k, trim, glass, F, s, 23.4, 31.0, 1.05, 0.28)
            k.poly(trim, F(s - 1.05, 27.0, 0.16), F(s + 1.05, 27.0, 0.16), F(s + 1.05, 27.2, 0.16), F(s - 1.05, 27.2, 0.16))
            # The half moons.
            arched(k, trim, F, s, 36.2, 36.4 + 1.72, 1.72, 0.05)
            arched(k, lattice, F, s, 36.3, 36.3 + 1.42, 1.42, 0.1)
            for a in (0.25, 0.5, 0.75):
                q, t = math.cos(math.pi * a), math.sin(math.pi * a)
                k.pipe(trim, [F(s, 36.3, 0.13), F(s + q * 1.4, 36.3 + t * 1.4, 0.13)], 0.05, 4, caps=False)
        for i in range(n + 1):
            s = max(-half + 0.6, min(half - 0.6, -half + w * i))
            order(k, trim, F, s, 0.5, 22.4, 33.4, 0.5, 8)
            k.box(trim, (0.9, 3.6, 0.5), (s, 35.6, 0.1), F)
        k.box(trim, (2 * half, 1.0, 1.1), (0, 21.4, 0.45), F)
        k.cornice(trim, F, -half - 0.8, half + 0.8, [(0, 33.4), (0.95, 33.4), (0.95, 34.2), (1.4, 34.7), (1.45, 35.1), (0.4, 35.4), (0, 35.4)], False)
        teeth_row(k, trim, F, half + 0.6, 34.2, 1.0, 0.8, 0.34, 0.34, 0.5)
        k.cornice(trim, F, -half - 1.0, half + 1.0, [(0, 39.2), (0.5, 39.4), (0.5, 40.6), (0.9, 41.0), (1.7, 41.9), (1.75, 42.5), (0.5, 43.0), (0, 43.0)], False)
        teeth_row(k, shade, F, half + 0.9, 40.7, 1.0, 0.95, 0.42, 0.75, 0.8)
        for s in spread(-half, half, 1.35):
            k.poly(shade, F(s - 0.4, 39.65, 0.53), F(s + 0.4, 39.65, 0.53), F(s + 0.4, 40.4, 0.53), F(s - 0.4, 40.4, 0.53))

    # ---- the dome: four curved sides of stone slabs, their courses and upright ribs, small windows here and there.
    line = [(43.0, 18.4), (47.0, 18.25), (51.0, 17.75), (55.0, 17.0), (59.0, 16.0), (63.0, 14.75), (67.0, 13.35), (71.0, 11.8), (75.0, 10.2), (79.0, 8.55), (83.2, 6.9)]

    def wide(y):
        return next(mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])) for a, b in zip(line, line[1:]) if a[0] <= y <= b[0] + 1e-6)

    rnd = random.Random(8)
    for ax, az in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        G = facing(0, 0, ax, az)
        rows = 20
        ys = [mix(43.0, 83.2, i / rows) for i in range(rows + 1)]
        cols = 16
        for i in range(rows):
            y0, y1 = ys[i], ys[i + 1]
            w0, w1 = wide(y0), wide(y1)
            # Each course of slabs laps over the one below it.
            for m, parity in ((slab, 0), (slab2, 1)):
                for c in range(cols):
                    if (c + i) % 2 != parity:
                        continue
                    a, b = c / cols * 2 - 1, (c + 1) / cols * 2 - 1
                    k.poly(m, G(a * w0, y0, w0 + 0.12), G(b * w0, y0, w0 + 0.12), G(b * w1, y1, w1), G(a * w1, y1, w1))
            k.poly(rib, G(-w0, y0, w0 + 0.12), G(w0, y0, w0 + 0.12), G(w0, y0 - 0.1, w0), G(-w0, y0 - 0.1, w0))
        for c in range(1, 8):
            a = c / 8 * 2 - 1
            k.pipe(rib, [G(a * w, y, w + 0.12) for y, w in line], 0.13, 4, caps=False)
        for y, n in ((49, 4), (58, 3), (67, 2)):
            for i in range(n):
                s = ((i + 0.5) / n * 2 - 1) * wide(y) * 0.8
                k.box(trim, (0.9, 1.1, 0.9), (s, y - 0.4, wide(y) - 0.1), G)
                k.poly(glass, *[G(s + q * 0.28, y + t, wide(y) + 0.38) for q, t in ((-1, -0.2), (1, -0.2), (1, 0.5), (-1, 0.5))])
        k.pipe(rib, [G(w + 0.02, y, w + 0.02) for y, w in line], 0.36, 6, caps=False)

    # ---- the temple on the dome: a gallery, two floors of columns, a pediment on every side.
    k.turned(trim, [(6.9 * math.sqrt(2), 82.6), (7.6 * math.sqrt(2), 83.6), (8.3 * math.sqrt(2), 84.3), (8.3 * math.sqrt(2), 84.8), (0.1, 84.8)], 4, (0, 0, 0), turn=math.pi / 4, angle=20)
    T = 5.0
    cube(k, stone, -T, T, -T, T, 84.8, 101.4, 4, True)
    for name, F, half in onto(-8.0, 8.0, -8.0, 8.0):
        rail(k, iron, F, -half, half, 84.8, 1.2, -0.1, 0.7)
        corbels(k, trim, off(F, 0, 0, -0.9), half - 0.6, 84.2, 0.9, 1.2, 0.9, 0.35)
    for name, F, half in onto(-6.3, 6.3, -6.3, 6.3):
        for y0, y1 in ((84.8, 91.6), (92.8, 98.2)):
            for i in range(6):
                s = mix(-half + 0.45, half - 0.45, i / 5)
                if i < 5:
                    order(k, trim, F, s, -0.45, y0, y1, 0.36, 8)
                    q = mix(-T, T, (i + 0.5) / 5)
                    pane(k, trim, glass, off(F, 0, 0, T - 6.3), q, y0 + 0.5, 0.6, (y1 - y0) * 0.76, 0.14)
            k.cornice(trim, F, -half, half, [(-1.3, y1), (0.05, y1), (0.05, y1 + 0.5), (0.45, y1 + 0.75), (0.5, y1 + 1.15), (-1.3, y1 + 1.2)], False)
            teeth_row(k, shade, F, half, y1 + 0.45, 0.16, 0.6, 0.26, 0.26, 0.3)
        rail(k, iron, F, -half, half, 92.8, 1.0, -0.12, 0.6)
        # The pediment, a round window in it.
        top = 99.4
        k.poly(stone, F(-half, top, -0.1), F(half, top, -0.1), F(0, top + 4.0, -0.1))
        k.grid(trim, [[F(-half - 0.5, top, d), F(0, top + 4.4, d), F(half + 0.5, top, d)] for d in (-1.6, 0.5)], angle=20)
        k.grid(trim, [[F(-half - 0.5, top, 0.5), F(0, top + 4.4, 0.5), F(half + 0.5, top, 0.5)], [F(-half + 0.7, top + 0.05, 0.5), F(0, top + 3.7, 0.5), F(half - 0.7, top + 0.05, 0.5)]], angle=20)
        k.poly(trim, *disc(F, 1.05, 0.0, 0, top + 1.45, 14))
        k.poly(glass, *disc(F, 0.8, 0.05, 0, top + 1.45, 14))
        # The roof running back from it.
        k.poly(slab, F(-half - 0.5, top, 0.4), F(0, top + 4.4, 0.4), F(0, top + 4.4, -6.3))
        k.poly(slab, F(half + 0.5, top, 0.4), F(0, top + 4.4, 0.4), F(0, top + 4.4, -6.3))
    k.turned(slab, [(5.9, 100.6), (5.4, 103.0), (4.6, 105.4), (4.1, 107.4)], 20, (0, 0, 0), angle=40)
    for i in range(10):
        F = around(TAU * (i + 0.5) / 10, 5.35, 0)
        k.poly(glass, *disc(F, 0.3, 0.1, 0, 103.4, 8))

    # ---- the spire: ring over ring of little columns, each narrower than the last, a needle and a star.
    tiers = [(107.4, 115.6, 4.1, 10), (115.6, 122.4, 3.35, 10), (122.4, 128.4, 2.8, 8), (128.4, 134.0, 2.35, 8), (134.0, 139.2, 2.0, 8), (139.2, 144.0, 1.72, 8), (144.0, 148.4, 1.48, 6), (148.4, 152.4, 1.25, 6), (152.4, 156.0, 1.04, 6), (156.0, 159.2, 0.84, 6)]
    for j, (y0, y1, r, n) in enumerate(tiers):
        core = r * 0.7
        k.turned(grey, [(core, y0), (core * 0.95, y1)], n * 2, (0, 0, 0), angle=30)
        for i in range(n):
            a = TAU * i / n
            q = r * 0.92
            k.pipe(trim, [(math.cos(a) * q, y0 + 0.4, math.sin(a) * q), (math.cos(a) * q * 0.96, y1 - 0.7, math.sin(a) * q * 0.96)], r * 0.085, 6, caps=False)
            F = around(a + math.pi / n, core * math.cos(math.pi / (2 * n)), 0)
            w = core * math.pi / n * 0.55
            k.poly(glass, F(-w, y0 + 1.0, 0.06), F(w, y0 + 1.0, 0.06), F(w, y1 - 1.4, 0.04), F(-w, y1 - 1.4, 0.04))
        k.turned(trim, [(core, y1 - 0.9), (r, y1 - 0.8), (r * 1.02, y1 - 0.4), (r * 1.18, y1 - 0.1), (r * 1.18, y1 + 0.18), (core, y1 + 0.3)], n * 2, (0, 0, 0), angle=25)
        if j < 7:
            k.turned(iron, [(r * 1.14, y1 + 0.95), (r * 1.17, y1 + 1.0), (r * 1.14, y1 + 1.05)], n * 2, (0, 0, 0), angle=30)
            for i in range(n * 2):
                a = TAU * i / (n * 2)
                k.pipe(iron, [(math.cos(a) * r * 1.15, y1 + 0.15, math.sin(a) * r * 1.15), (math.cos(a) * r * 1.15, y1 + 1.0, math.sin(a) * r * 1.15)], 0.035, 3, caps=False)
    k.turned(grey, [(0.7, 159.2), (0.5, 161.0), (0.62, 161.2), (0.4, 161.5), (0.22, 164.4), (0.3, 164.6), (0.08, 165.0), (0.08, 165.6)], 8, (0, 0, 0), angle=40)
    for a in range(6):
        t = math.pi * a / 6
        for e in (-1, 1):
            k.add(star, [(0.16 * math.cos(t + math.pi / 2), 166.5 + 0.16 * math.sin(t + math.pi / 2), 0), (e * 1.15 * math.cos(t), 166.5 + e * 1.15 * math.sin(t), 0), (-0.16 * math.cos(t + math.pi / 2), 166.5 - 0.16 * math.sin(t + math.pi / 2), 0), (0, 166.5, 0.2), (0, 166.5, -0.2)], [(0, 1, 3), (1, 2, 3), (0, 1, 4), (1, 2, 4)], 20)
    return k.node("mole", 6.0, 0.5, 12, broad=True)


# ------------------------------------------------------------------------ Palazzo Madama
def madama():
    # heading 296: x to the square and the baroque front, the brick castle with its two great towers behind it.
    k = Kit()
    rnd = random.Random(12)
    stone, trim, shade = mat("pm_stone", 0xD2C9B7, 0.92), mat("pm_trim", 0xDED6C6, 0.9), mat("pm_shade", 0xBDB3A0, 0.94)
    glass, iron, door = mat("pm_glass", 0x46525A, 0.25, 0.25), mat("pm_iron", 0x2B2D2F, 0.6), mat("pm_door", 0x4B3A2C, 0.8)
    brick, old, dark = mat("pm_brick", 0x8C6A58, 0.94), (mat("pm_old1", 0x7C5A49, 0.95), mat("pm_old2", 0x9C7A66, 0.95), mat("pm_old3", 0x6F5142, 0.95)), mat("pm_dark", 0x241F1D, 0.6, 0.1)
    tile, pale = mat("pm_tile", 0x7D4F3C, 0.94), mat("pm_pale", 0xC7BEAC, 0.93)
    x0, x1, z0, z1, H = 1.6, 25.6, -31.0, 33.0, 24.6
    zc = (z0 + z1) / 2

    def front(F, half, n, mid=0, plain=False):
        """The great order over a banded ground floor: tall round-headed windows, a small one over each."""
        wall(k, stone, F, -half, half, -1.0, H, 0, 3.6)
        for y in [0.9 + 0.62 * j for j in range(10)]:
            ledge(k, shade, F, -half, half, y, 0.08, 0, 0.03)
        k.cornice(trim, F, -half, half, [(0, 7.2), (0.3, 7.4), (0.8, 7.7), (0.8, 8.0), (0, 8.1)], False)
        rail(k, trim, F, -half, half, 8.05, 1.0, 0.55, 0.62)
        w = 2 * half / n
        for i in range(n):
            s = -half + w * (i + 0.5)
            inner = abs(i - (n - 1) / 2) <= mid
            d = 1.1 if inner and mid else 0.0
            if inner and mid:
                k.box(stone, (w + 0.02, H + 0.6, d + 0.3), (s, -0.8, d / 2 - 0.15), F)
                for y in [0.9 + 0.62 * j for j in range(10)]:
                    ledge(k, shade, F, s - w / 2, s + w / 2, y, 0.08, d, d + 0.03)
                k.cornice(trim, F, s - w / 2, s + w / 2, [(d, 7.2), (d + 0.3, 7.4), (d + 0.9, 7.7), (d + 0.9, 8.0), (d, 8.1)], True)
                rail(k, trim, F, s - w / 2, s + w / 2, 8.05, 1.0, d + 0.62, 0.62)
                arched(k, trim, F, s, 0.0, 6.6, 1.75, d + 0.06)
                arched(k, door, F, s, 0.0, 6.2, 1.4, d + 0.12)
                pane(k, trim, glass, F, s, 9.2, 1.5, 11.0, 0.34, d)
                arched(k, trim, F, s, 9.2, 16.6, 1.5, d + 0.1)
                arched(k, glass, F, s, 9.2, 16.2, 1.25, d + 0.15)
                for e in (-0.42, 0.42):
                    k.poly(trim, F(s + e - 0.05, 9.2, d + 0.2), F(s + e + 0.05, 9.2, d + 0.2), F(s + e + 0.05, 20.0, d + 0.2), F(s + e - 0.05, 20.0, d + 0.2))
            else:
                pane(k, trim, glass, F, s, 2.0, 0.95, 3.0, 0.3)
                k.box(trim, (2.7, 0.26, 0.4), (s, 5.7, 0.15), F)
                for q in (-0.5, 0, 0.5):
                    k.poly(iron, F(s + q - 0.03, 2.0, 0.14), F(s + q + 0.03, 2.0, 0.14), F(s + q + 0.03, 5.0, 0.14), F(s + q - 0.03, 5.0, 0.14))
                round_pane(k, trim, glass, F, s, 9.2, 15.6, 1.25, 0.34)
                hoop(k, trim, F, s, 14.35, 1.3, 0.35, 0, 0.3)
                k.box(trim, (0.5, 0.8, 0.45), (s, 15.6, 0.15), F)
                for e in (-1, 1):
                    k.box(trim, (0.34, 5.0, 0.26), (s + e * 1.85, 9.2, 0.05), F)
                pane(k, trim, glass, F, s, 17.6, 0.95, 1.6, 0.26)
                for y in (11.2, 13.0):
                    k.poly(trim, F(s - 1.25, y, 0.17), F(s + 1.25, y, 0.17), F(s + 1.25, y + 0.1, 0.17), F(s - 1.25, y + 0.1, 0.17))
        for i in range(n + 1):
            s = -half + w * i
            inner = mid and abs(i - n / 2) <= mid + 0.6
            if inner:
                order(k, trim, F, s, 1.75, 8.1, 20.4, 0.62, 12)
                k.box(trim, (1.9, 7.8, 1.4), (s, -0.2, 1.3), F)
            else:
                s = max(-half + 0.65, min(half - 0.65, s))
                flatcol(k, trim, F, s, 8.1, 20.4, 1.1, 0.3)
        d = 1.9 if mid else 0.0
        m = (mid + 0.5) * w + 0.9
        for a, b, e in (((-half - 0.4, -m, 0.0), (-m, m, d), (m, half + 0.4, 0.0)) if mid else ((-half - 0.4, half + 0.4, 0.0),)):
            k.cornice(trim, F, a, b, [(e, 20.4), (e + 0.4, 20.5), (e + 0.4, 21.3), (e + 0.5, 21.4), (e + 0.5, 22.6), (e + 0.9, 22.9), (e + 1.5, 23.6), (e + 1.6, 24.1), (e, 24.4)], True)
            for s in spread(a, b, 0.95):
                k.box(trim, (0.4, 0.5, 0.6), (s, 22.6, e + 0.75), F)
            rail(k, trim, F, a, b, 24.3, 1.5, e + 0.4, 0.62)
            q = spread(a, b, w)
            for j, s in enumerate([a + 0.3] + [mix(a, b, t / max(1, len(q))) for t in range(1, len(q))] + [b - 0.3]):
                k.box(trim, (0.9, 1.9, 0.9), (s, 24.3, e + 0.4), F)
                if mid and e:
                    statue(k, trim, F(s, 26.2, e + 0.4), 3.4, j)
                else:
                    urn(k, trim, *F(s, 26.2, e + 0.4), 2.6)

    for name, F, half in onto(x0, x1, z0, z1):
        if name == "E":
            front(F, half, 9, 1)
        elif name in "NS":
            front(F, half, 3)
        else:
            wall(k, brick, F, -half, half, -1.0, H, 0, 4)
    k.poly(shade, (x0, H, z0), (x1, H, z0), (x1, H, z1), (x0, H, z1))

    # ---- the castle: a brick block with little windows under the eaves.
    a0, a1, b0, b1, C = -26.4, 1.6, -24.4, 21.4, 17.4
    for name, F, half in onto(a0, a1, b0, b1):
        if name == "E":
            continue
        wall(k, brick, F, -half, half, -2.0, C, 0, 3.6)
        rubble(k, old, F, -half, half, -1.0, C - 3.6, rnd, 0.13, 0.05, 0.9)
        for s in spread(-half + 1.0, half - 1.0, 2.9):
            arched(k, dark, F, s, C - 2.6, C - 0.8, 0.75, 0.06, 6)
        ledge(k, old[2], F, -half, half, C - 3.3, 0.4, 0, 0.2)
        for j, s in enumerate(spread(-half + 4, half - 4, 6.4)):
            if j % 3 == 1:
                k.poly(old[2], *ogive(F, s, 6.0, 9.4, 1.25, 0.05))
                for e in (-0.5, 0.5):
                    k.poly(dark, *ogive(F, s + e, 6.2, 8.8, 0.36, 0.1, 3))
            else:
                pane(k, trim, glass, F, s, 6.2, 0.8, 2.9, 0.14)
    k.grid(tile, [[(a0 - 0.8, C, b0 - 0.8), (a1, C, b0 - 0.8), (a1, C, b1 + 0.8), (a0 - 0.8, C, b1 + 0.8)], [(-18, C + 4.0, -14), (a1, C + 4.0, -14), (a1, C + 4.0, 12), (-18, C + 4.0, 12)]], True, 20)
    k.poly(tile, (-18, C + 4, -14), (a1, C + 4, -14), (a1, C + 4, 12), (-18, C + 4, 12))
    # ---- four towers of sixteen sides: two at the back corners, two older ones rising behind the front.
    for x, z, r, top in ((-29.2, 21.2, 5.7, 25.4), (-29.0, -22.8, 5.7, 25.4), (-1.6, 14.5, 4.6, 29.6), (-1.6, -16.5, 4.6, 29.6)):
        n = 16
        lean = 1.12
        k.turned(brick, [(r * lean, -2.0), (r * mix(lean, 1, 0.4), 6.0), (r, 14.0), (r, top - 4.6)], n, (x, 0, z), angle=15)
        k.turned(old[2], [(r, top - 4.9), (r + 0.25, top - 4.5), (r + 0.25, top - 4.2), (r + 0.1, top - 4.0)], n, (x, 0, z), angle=20)
        for i in range(n):
            F = around(TAU * (i + 0.5) / n, (r + 0.1) * math.cos(math.pi / n), 0, x, z)
            h = (r + 0.1) * math.sin(math.pi / n)
            if i % 2:
                wall(k, brick, F, -h, h, top - 4.1, top, 0, 3)
            else:
                # An open window in every other side of the guard-room.
                k.poly(brick, F(-h, top - 4.1, 0), F(h, top - 4.1, 0), F(h, top - 3.0, 0), F(-h, top - 3.0, 0))
                k.poly(brick, F(-h, top - 0.8, 0), F(h, top - 0.8, 0), F(h, top, 0), F(-h, top, 0))
                k.poly(dark, F(-h, top - 3.0, -0.45), F(h, top - 3.0, -0.45), F(h, top - 0.8, -0.45), F(-h, top - 0.8, -0.45))
            G = around(TAU * (i + 0.5) / n, r * math.cos(math.pi / n) * 1.0, 0, x, z)
            for _ in range(5):
                y, s, q = rnd.uniform(6.5, top - 6), rnd.uniform(-h * 0.6, h * 0.3), rnd.uniform(0.35, 0.8)
                if y > 14.2:
                    k.poly(rnd.choice(old), G(s, y, 0.03), G(s + q * 0.7, y, 0.03), G(s + q * 0.7, y + 0.35, 0.03), G(s, y + 0.35, 0.03))
            if i in (3, 8, 12):
                for y in (15.4, 8.0):
                    d = 0.12 if y > 14 else r * mix(lean, 1, 0.5) - r + 0.25
                    pane(k, trim, glass if y < 14 else dark, G, 0, y, 0.42, 1.7, 0.1, d, False)
        k.turned(tile, [(r + 0.2, top - 0.1), (r + 1.0, top - 0.25), (r + 1.0, top - 0.05), (0.15, top + 3.4)], n, (x, 0, z), angle=15)
        k.pipe(iron, [(x, top + 3.2, z), (x, top + 6.4, z)], 0.07, 4)
    return k.node("palazzo-madama", 5.0, 0.48, 14, broad=True)


# ------------------------------------------------------------------------ the Gran Madre di Dio
def gran_madre():
    # heading 310.3: x over the river to the square; the round church's middle 7 m behind the origin, its porch at the top of the steps.
    k = Kit()
    wall_, trim, stone = mat("gm_wall", 0xE0D3B8, 0.94), mat("gm_trim", 0xDCD5C6, 0.91), mat("gm_stone", 0x9C9890, 0.95)
    grey, step, cop = mat("gm_column", 0x9FA3A3, 0.75), mat("gm_step", 0x8F8A80, 0.96), mat("gm_copper", 0x8E9A97, 0.85)
    cop2, door, glass, marble = mat("gm_copper2", 0x9DA8A3, 0.85), mat("gm_door", 0x6A3527, 0.8), mat("gm_glass", 0x3B4348, 0.3, 0.2), mat("gm_marble", 0xE8E4DA, 0.8)
    relief = mat("gm_relief", 0xEDE7D9, 0.9)
    cx, cz, P = -7.2, 0.0, 6.0
    # ---- the drum on its base, a band of leaves, the upper drum set back, steps up to the dome.
    n = 48
    k.turned(stone, [(21.0, -1.5), (21.0, 1.2), (20.8, 1.3)], n, (cx, 0, cz), angle=25)
    k.turned(wall_, [(20.6, 1.2), (20.6, P - 0.3)], n, (cx, 0, cz), angle=25)
    k.turned(trim, [(20.6, P - 0.4), (21.0, P - 0.2), (21.0, P + 0.2), (20.2, P + 0.3)], n, (cx, 0, cz), angle=25)
    k.turned(wall_, [(20.2, P + 0.2), (20.2, 11.0), (20.2, 17.8)], n, (cx, 0, cz), angle=25)
    k.turned(trim, [(20.2, 17.6), (20.45, 17.7), (20.45, 18.3), (20.35, 18.4), (20.35, 19.5), (20.8, 19.8), (21.6, 20.4), (21.7, 20.9), (19.2, 21.3)], n, (cx, 0, cz), angle=25)
    for i in range(96):
        F = around(TAU * i / 96, 20.4, 0, cx, cz)
        k.box(trim, (0.55, 0.4, 0.7), (0, 19.75, 0.35), F)
        if i % 2:
            k.poly(relief, F(-1.0, 18.5, 0.0), F(1.0, 18.5, 0.0), F(1.0, 19.4, 0.0), F(-1.0, 19.4, 0.0))
    k.turned(wall_, [(19.2, 21.2), (19.2, 25.0), (19.2, 28.6)], n, (cx, 0, cz), angle=25)
    k.turned(trim, [(19.2, 28.4), (19.6, 28.7), (20.1, 29.2), (20.1, 29.7), (18.4, 29.9), (18.4, 30.6), (17.4, 30.7), (17.4, 31.4), (16.4, 31.5), (16.4, 32.1), (15.6, 32.2)], n, (cx, 0, cz), angle=25)
    dome = [(15.6, 32.1), (14.9, 33.6), (13.3, 35.3), (11.0, 36.9), (8.2, 38.1), (5.2, 38.9), (3.7, 39.1)]
    for i in range(24):
        a0, a1 = TAU * i / 24, TAU * (i + 1) / 24
        k.turned(cop if i % 2 else cop2, dome, 2, (cx, 0, cz), a0=a0, a1=a1, angle=50)
        k.pipe(stone, [(cx + math.cos(a0) * (r + 0.02), y + 0.05, cz + math.sin(a0) * (r + 0.02)) for r, y in dome], 0.09, 4, caps=False)
    for r, y in dome[1:-1]:
        k.turned(stone, [(r + 0.06, y - 0.06), (r + 0.14, y), (r + 0.04, y + 0.06)], n, (cx, 0, cz), angle=25)
    k.turned(trim, [(3.7, 38.9), (4.1, 39.1), (4.1, 39.6), (3.5, 39.7), (3.3, 39.2)], 24, (cx, 0, cz), angle=25)
    k.poly(glass, *[(cx + math.cos(TAU * i / 24) * 3.4, 39.4, cz + math.sin(TAU * i / 24) * 3.4) for i in range(24)])
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        if abs((a + math.pi) % TAU - math.pi) < 0.72:
            continue
        F = around(a, 20.2 * math.cos(math.pi / n), 0, cx, cz)
        round_pane(k, trim, glass, F, 0, P + 1.8, P + 6.4, 1.15, 0.26, 0.05)
        arched(k, trim, off(F, 0, 0, 0.42), 0, 1.8, 4.4, 0.95, 0.05)
        arched(k, glass, off(F, 0, 0, 0.42), 0, 1.8, 4.2, 0.75, 0.1)
    # ---- the block that joins them and the porch: six grey columns across, three deep, under a pediment full of figures.
    X, W = 24.0, 11.2
    cube(k, stone, 8, X, -W - 0.6, W + 0.6, -1.5, P, 3.6)
    cube(k, wall_, 6, 13.2, -W + 0.4, W - 0.4, P, 21.0, 3.6, False)
    F = facing(13.2, 0, 1, 0)
    pane(k, trim, door, F, 0, P, 1.6, 6.6, 0.6)
    k.box(trim, (5.2, 0.5, 0.8), (0, P + 7.6, 0.3), F)
    for s in (-7, 7):
        arched(k, trim, F, s, P + 1.4, P + 6.2, 1.3, 0.05)
        arched(k, mat("gm_niche", 0xB9AD94, 0.95), F, s, P + 1.6, P + 6.0, 1.1, 0.1)
        statue(k, marble, F(s, P + 1.7, 0.5), 3.2, 2)
    F = facing(X - 1.2, 0, 1, 0)
    ss = [mix(-W + 1.0, W - 1.0, i / 5) for i in range(6)]
    for i, s in enumerate(ss):
        for j, d in enumerate((0, -3.7, -7.2)):
            if j == 0 or i in (0, 5) or (j == 1 and i in (1, 4)):
                order(k, grey, F, s, d, P, 17.6, 0.72, 14)
                # (their heads are white marble)
                c = F(s, 0, d)
                k.turned(marble, [(0.66, 15.9), (0.86, 16.2), (0.74, 16.6), (1.0, 16.9), (0.9, 17.1), (1.12, 17.5)], 14, (c[0], 0, c[2]), angle=50)
    for name, F, half in onto(8.0, X - 0.2, -W, W):
        if name == "W":
            continue
        k.cornice(trim, F, -half - 0.1, half + 0.1, [(-1.7, 17.6), (0, 17.6), (0, 18.2), (0.1, 18.3), (0.1, 19.5), (0.4, 19.8), (1.1, 20.4), (1.15, 20.9), (0, 21.0)], False)
        for s in spread(-half, half, 0.95):
            k.box(trim, (0.42, 0.42, 0.7), (s, 19.75, 0.35), F)
    k.poly(trim, (8, 17.65, -W), (X - 0.3, 17.65, -W), (X - 0.3, 17.65, W), (8, 17.65, W))
    F = facing(X - 0.2, 0, 1, 0)
    k.poly(wall_, F(-W, 21.0, -0.3), F(W, 21.0, -0.3), F(0, 25.6, -0.3))
    k.grid(trim, [[F(-W - 1.1, 21.0, d), F(0, 26.4, d), F(W + 1.1, 21.0, d)] for d in (-15, 1.1)], angle=20)
    k.grid(trim, [[F(-W - 1.1, 21.0, 1.1), F(0, 26.4, 1.1), F(W + 1.1, 21.0, 1.1)], [F(-W + 1.0, 21.0, 0.8), F(0, 25.5, 0.8), F(W - 1.0, 21.0, 0.8)], [F(-W + 1.0, 21.0, -0.3), F(0, 25.5, -0.3), F(W - 1.0, 21.0, -0.3)]], angle=20)
    for s, h in ((0, 3.4), (-2.1, 2.7), (2.1, 2.7), (-3.9, 2.1), (3.9, 2.1), (-5.6, 1.5), (5.6, 1.5), (-7.2, 1.0), (7.2, 1.0)):
        statue(k, relief, F(s, 21.05, 0.15), h, int(s) + 9)
    # ---- the steps between two great blocks with seated figures, and the king on his pedestal below.
    G = facing(X, 0, 1, 0)
    m = 18
    for j in range(m):
        y1, d1 = P * (1 - j / m), 0.62 * (j + 1)
        k.poly(step, G(-W + 0.2, y1, d1 - 0.62), G(W - 0.2, y1, d1 - 0.62), G(W - 0.2, y1, d1), G(-W + 0.2, y1, d1))
        k.poly(step, G(-W + 0.2, y1, d1), G(W - 0.2, y1, d1), G(W - 0.2, y1 - P / m, d1), G(-W + 0.2, y1 - P / m, d1))
    for e in (-1, 1):
        z = e * (W + 2.0)
        cube(k, stone, 21.0, 36.0, z - 2.3, z + 2.3, -1.5, 5.2, 3.6)
        for name, F, half in onto(21.0, 36.0, z - 2.3, z + 2.3):
            k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, 4.7), (0.3, 4.9), (0.35, 5.3), (0, 5.4)], False)
            for y in (1.0, 2.2, 3.4):
                ledge(k, step, F, -half, half, y, 0.09, 0, 0.02)
        k.poly(trim, (21, 5.35, z - 2.3), (36, 5.35, z - 2.3), (36, 5.35, z + 2.3), (21, 5.35, z + 2.3))
        k.box(marble, (2.8, 1.5, 2.6), (33.2, 5.4, z))
        statue(k, marble, (33.4, 6.6, z), 4.6, 3 + e)
        k.box(marble, (1.4, 2.6, 1.9), (32.0, 5.4, z))
        statue(k, marble, (34.6, 5.4, z + 1.2 * e), 2.4, 5)
    for x, y, a in ((42.0, 0.0, 7.4), (42.0, 0.6, 6.0), (42.0, 1.2, 4.6)):
        k.box(trim, (a, 0.62, a), (x, y - 0.1, 0))
    k.turned(trim, [(2.4, 1.7), (2.4, 2.2), (2.0, 2.5), (1.9, 5.4), (2.25, 5.7), (2.25, 6.1), (1.8, 6.2)], 4, (42.0, 0, 0), turn=math.pi / 4, angle=20)
    k.poly(trim, *[(42 + 1.27 * a, 6.15, 1.27 * b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    statue(k, marble, (42.0, 6.1, 0), 4.8, 1)
    return k.node("gran-madre", 6.0, 0.5, 14, broad=True)


# ------------------------------------------------------------------------ the basilica of Superga
def superga():
    # heading 252: x to the porch and the terrace; the dome's middle is the origin, the monastery runs back along the ridge.
    k = Kit()
    ochre, ochre2, white = mat("su_ochre", 0xD9A556, 0.93), mat("su_ochre2", 0xC98F43, 0.94), mat("su_white", 0xDCD6C9, 0.91)
    trim, lead, lead2 = mat("su_trim", 0xE7E1D4, 0.9), mat("su_lead", 0x584A50, 0.65, 0.12), mat("su_lead2", 0x685960, 0.65, 0.12)
    glass, door, step = mat("su_glass", 0x4A5860, 0.25, 0.25), mat("su_door", 0x5B6247, 0.8), mat("su_step", 0x9A938A, 0.96)
    gold, tile, face = mat("su_gold", 0xCFA84E, 0.4, 0.5), mat("su_tile", 0xA56548, 0.94), mat("su_face", 0xF1ECDD, 0.8)
    P, n, R = 5.0, 48, 16.0

    def ring(m, prof, x=0.0, z=0.0, seg=n):
        k.turned(m, prof, seg, (x, 0, z), angle=25)

    # ---- the round church: flat white columns on ochre, a heavy cornice and a balustrade.
    ring(white, [(R + 0.6, -2.0), (R + 0.6, P - 0.4), (R + 0.9, P - 0.3), (R + 0.9, P)])
    ring(ochre, [(R, P), (R, P + 6), (R, P + 12), (R, 21.4)])
    ring(trim, [(R, 21.2), (R + 0.3, 21.3), (R + 0.3, 22.4), (R + 0.6, 22.7), (R + 1.5, 23.4), (R + 1.6, 23.9), (R - 0.4, 24.3)])
    for i in range(72):
        F = around(TAU * i / 72, R + 0.4, 0)
        k.box(trim, (0.5, 0.45, 0.8), (0, 22.55, 0.3), F)
    for i in range(16):
        a = TAU * (i + 0.5) / 16
        F = around(a, R * math.cos(math.pi / n), 0)
        off_ = abs((a + math.pi) % TAU - math.pi)
        if off_ > 0.6:
            pane(k, ochre2, glass, F, 0, 15.8, 0.95, 2.5, 0.5, 0.05)
            brow(k, ochre2, F, 0, 18.9, 1.7, 0.05, 2)
            arched(k, ochre2, F, 0, P + 1.2, P + 6.6, 1.5, 0.06)
            arched(k, mat("su_niche", 0xB87F38, 0.95), F, 0, P + 1.4, P + 6.3, 1.2, 0.12)
            ledge(k, trim, F, -2.4, 2.4, P + 8.0, 0.3, 0, 0.18)
        for e in (-0.05, 0.05):
            flatcol(k, trim, around(TAU * i / 16 + e, R * math.cos(math.pi / n) + 0.05, 0), 0, P, 21.2, 1.15, 0.26)
    ring(trim, [(R + 0.3, 24.2), (R + 0.3, 24.6), (R - 0.3, 24.6)])
    ring(trim, [(R + 0.3, 25.6), (R + 0.35, 25.9), (R - 0.2, 25.9), (R - 0.2, 25.6)])
    for i in range(96):
        k.box(trim, (0.24 if i % 8 else 1.2, 1.1, 0.3), (0, 24.5, 0), around(TAU * i / 96, R + 0.05, 0))
    # ---- the drum: eight pairs of columns standing out from it, a tall window between, a wavy attic with round windows.
    r = 11.6
    ring(white, [(R - 0.3, 24.3), (r + 1.2, 24.6), (r + 1.2, 26.2), (r + 0.9, 26.4)])
    ring(ochre, [(r, 26.2), (r, 32), (r, 39.4)])
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        F = around(a, r * math.cos(math.pi / n), 0)
        round_pane(k, trim, glass, F, 0, 27.6, 34.8, 1.45, 0.5, 0.1)
        hoop(k, ochre2, F, 0, 33.4, 1.95, 0.45, 0.1, 0.4)
        k.box(ochre2, (5.0, 0.4, 0.6), (0, 36.2, 0.2), F)
        b = TAU * i / 8
        G = around(b, r + 0.3, 0)
        k.box(ochre, (3.9, 13.6, 1.0), (0, 26.2, 0.2), G)
        k.box(white, (4.2, 1.6, 2.4), (0, 26.0, 0.6), G)
        for e in (-1.15, 1.15):
            order(k, trim, G, e, 1.25, 27.6, 38.2, 0.5, 10)
        k.box(trim, (4.5, 0.7, 2.6), (0, 38.2, 0.7), G)
        k.box(ochre2, (4.2, 0.9, 2.3), (0, 38.9, 0.6), G)
        k.box(trim, (5.0, 0.6, 3.2), (0, 39.8, 0.8), G)
        k.box(ochre, (2.6, 3.4, 1.0), (0, 40.4, -0.2), G)
        k.box(trim, (3.0, 0.4, 1.4), (0, 43.8, -0.2), G)
        # A round window in the attic over each tall one.
        k.poly(trim, *disc(F, 1.35, 0.08, 0, 41.9, 16))
        k.poly(glass, *disc(F, 1.0, 0.14, 0, 41.9, 16))
        k.pipe(trim, [F(-2.6, 40.6, 0.2), F(-1.6, 42.4, 0.25), F(-0.8, 43.6, 0.25), F(0, 43.9, 0.25), F(0.8, 43.6, 0.25), F(1.6, 42.4, 0.25), F(2.6, 40.6, 0.2)], 0.2, 5, caps=False)
    ring(trim, [(r, 39.2), (r + 0.5, 39.5), (r + 1.1, 40.1), (r + 1.1, 40.4), (r, 40.6)])
    ring(ochre, [(r, 40.4), (r, 44.2)])
    ring(trim, [(r, 44.0), (r + 0.5, 44.2), (r + 0.5, 44.7), (r - 0.2, 44.9)])
    dome = [(11.7, 44.8), (11.75, 46.4), (11.3, 48.9), (10.3, 51.4), (8.7, 53.9), (6.6, 56.0), (4.6, 57.3), (3.2, 57.8)]
    for i in range(16):
        k.turned(lead if i % 2 else lead2, dome, 4, (0, 0, 0), a0=TAU * i / 16, a1=TAU * (i + 1) / 16, angle=50)
    for i in range(8):
        for e in (-0.09, 0.09):
            a = TAU * i / 8 + e
            k.pipe(lead, [(math.cos(a) * (q + 0.05), y, math.sin(a) * (q + 0.05)) for q, y in dome], 0.22, 5, caps=False)
        F = around(TAU * (i + 0.5) / 8, 10.2, 0)
        k.box(trim, (1.9, 2.2, 1.4), (0, 50.4, 0.1), F)
        k.poly(glass, F(-0.55, 50.8, 0.83), F(0.55, 50.8, 0.83), F(0.55, 52.1, 0.83), F(-0.55, 52.1, 0.83))
        k.poly(trim, F(-1.2, 52.6, 0.85), F(1.2, 52.6, 0.85), F(0, 53.4, 0.85))
    ring(trim, [(3.5, 57.4), (3.6, 58.2), (2.6, 58.4), (2.5, 58.8)], seg=16)
    ring(ochre2, [(1.9, 58.6), (1.9, 63.6)], seg=16)
    for i in range(8):
        F = around(TAU * i / 8, 1.9, 0)
        round_pane(k, trim, glass, F, 0, 59.4, 62.6, 0.45, 0.12, 0.02)
        G = around(TAU * (i + 0.5) / 8, 2.45, 0)
        k.box(trim, (0.42, 4.6, 0.9), (0, 58.8, -0.25), G)
        k.box(trim, (0.5, 0.8, 0.5), (0, 64.2, -0.3), G)
    ring(trim, [(1.9, 63.4), (2.9, 63.8), (2.9, 64.3), (2.0, 64.5)], seg=16)
    ring(lead, [(2.3, 64.4), (2.0, 65.4), (1.1, 66.4), (0.7, 67.6), (0.5, 69.0)], seg=16)
    ring(gold, [(0.4, 68.9), (0.75, 69.5), (0.4, 70.1)], seg=10)
    k.box(lead, (0.16, 3.2, 0.16), (0, 70.0, 0))
    k.box(lead, (0.16, 0.16, 1.7), (0, 71.9, 0))

    # ---- the porch: four columns across and four deep, wide gaps, a pediment before a balustraded roof.
    X, W = 31.0, 8.4
    cube(k, white, 12, X + 0.6, -W - 0.8, W + 0.8, -2.0, P, 3.6)
    F = facing(R + 0.4, 0, 1, 0)
    k.box(ochre, (2 * W - 2, 16.4, 3.0), (0, P, -1.7), F)
    pane(k, trim, door, F, 0, P, 1.7, 6.6, 0.55, -0.15)
    brow(k, trim, F, 0, P + 7.4, 2.8, -0.1, 1)
    pane(k, ochre2, glass, F, 0, 15.0, 1.3, 3.0, 0.4, -0.15)
    for s in (-5.0, 5.0):
        arched(k, ochre2, F, s, P + 1.2, P + 5.6, 1.2, -0.12)
        arched(k, ochre2, F, s, P + 7.6, P + 12.0, 1.2, -0.12)
        flatcol(k, trim, off(F, 0, 0, -0.18), s * 0.56, P, 21.2, 1.1, 0.24)
    G = facing(X - 1.0, 0, 1, 0)
    for j, d in enumerate((0, -4.6, -9.0, -12.6)):
        for s in ((-W + 0.9, -W + 5.4, W - 5.4, W - 0.9) if j == 0 else (-W + 0.9, W - 0.9)):
            order(k, trim, G, s, d, P, 20.4, 0.86, 14)
    for name, F, half in onto(13.0, X, -W, W):
        if name == "W":
            continue
        k.cornice(trim, F, -half - 0.1, half + 0.1, [(-2.0, 20.4), (0, 20.4), (0, 21.2), (0.12, 21.3), (0.12, 22.6), (0.5, 22.9), (1.4, 23.6), (1.45, 24.1), (0, 24.3)], False)
        for s in spread(-half, half, 1.0):
            k.box(trim, (0.45, 0.45, 0.8), (s, 22.7, 0.5), F)
        if name in "NS":
            rail(k, trim, F, -half, half - 4 if name == "S" else half, 26.4, 1.4, -0.5, 0.7)
            k.box(white, (2 * half, 2.3, 0.6), (0, 24.2, -0.5), F)
    k.poly(trim, (13, 20.45, -W + 0.1), (X - 0.1, 20.45, -W + 0.1), (X - 0.1, 20.45, W - 0.1), (13, 20.45, W - 0.1))
    k.poly(white, (10, 26.4, -W + 0.5), (X - 1.5, 26.4, -W + 0.5), (X - 1.5, 26.4, W - 0.5), (10, 26.4, W - 0.5))
    F = facing(X, 0, 1, 0)
    k.poly(white, F(-W, 24.3, -0.4), F(W, 24.3, -0.4), F(0, 28.6, -0.4))
    k.grid(trim, [[F(-W - 1.4, 24.2, d), F(0, 29.4, d), F(W + 1.4, 24.2, d)] for d in (-2.4, 1.4)], angle=20)
    k.grid(trim, [[F(-W - 1.4, 24.2, 1.4), F(0, 29.4, 1.4), F(W + 1.4, 24.2, 1.4)], [F(-W + 1.0, 24.25, 1.0), F(0, 28.4, 1.0), F(W - 1.0, 24.25, 1.0)], [F(-W + 1.0, 24.25, -0.4), F(0, 28.4, -0.4), F(W - 1.0, 24.25, -0.4)]], angle=20)
    for e in (-1, 1):
        for t in [0.1 + 0.09 * j for j in range(10)]:
            k.box(trim, (0.4, 0.4, 0.7), (e * (W + 0.8) * (1 - t), mix(24.0, 28.4, t), 0.85), F)
        k.box(white, (3.0, 3.6, 2.0), (e * (W - 0.9), 25.2, -1.6), F)
        k.box(trim, (3.4, 0.4, 2.4), (e * (W - 0.9), 28.8, -1.6), F)
    k.turned(trim, [(0.2, 24.8), (1.1, 25.8), (1.2, 26.8), (0.9, 27.6), (0.2, 28.0)], 8, F(0, 0, 0.0), scale=(0.6, 1), angle=40)
    # The steps between balustrades, and the terrace on both sides.
    G = facing(X + 0.6, 0, 1, 0)
    m = 16
    for j in range(m):
        y1, d1 = P * (1 - j / m), 0.6 * (j + 1)
        for a, b, c, d, e in ((y1, y1, d1 - 0.6, d1, 0),):
            k.poly(step, G(-W, a, c), G(W, a, c), G(W, a, d), G(-W, a, d))
        k.poly(step, G(-W, y1, d1), G(W, y1, d1), G(W, y1 - P / m, d1), G(-W, y1 - P / m, d1))
    for e in (-1, 1):
        za, zb = sorted((e * (W + 0.2), e * (W + 2.6)))
        cube(k, white, X, X + 10.6, za, zb, -2.0, 4.4, 3.6)
        F = facing((2 * X + 10.6) / 2, (za + zb) / 2, 0, e)
        rail(k, trim, F, -5.2, 5.2, 4.4, 1.3, 0, 0.7)
        k.box(trim, (2.0, 1.9, 2.0), (X + 9.8, 4.4, (za + zb) / 2))
        za, zb = sorted((e * (W + 0.8), e * 30.0))
        cube(k, white, -2.0, 23.0, za, zb, -2.0, 2.6, 3.6)
        for name, F, half in onto(-2.0, 23.0, za, zb):
            if name == "W" or name == ("N" if e > 0 else "S"):
                continue
            rail(k, trim, F, -half, half, 2.6, 1.3, -0.3, 0.7)
            for s in (-half + 0.4, 0, half - 0.4):
                k.box(trim, (1.0, 1.6, 1.0), (s, 2.6, -0.3), F)

    # ---- the wings with a bell tower on each, three storeys of windows between flat columns.
    def wing(x0, x1, z0, z1, top, skip="", rows=(3.4, 9.6, 15.2), pil=True):
        for name, F, half in onto(x0, x1, z0, z1):
            wall(k, white, F, -half, half, -2.0, 1.6, 0.12, 4)
            wall(k, ochre, F, -half, half, 1.6, top, 0, 4)
            if name in skip:
                continue
            cols = spread(-half, half, 4.4)
            w = 2 * half / len(cols)
            for j, s in enumerate(cols):
                for i, y in enumerate(rows):
                    if i == 0 and pil:
                        k.poly(trim, *disc(F, 0.95, 0.06, s, y + 1.6, 14))
                        k.poly(glass, *disc(F, 0.72, 0.1, s, y + 1.6, 14))
                    else:
                        pane(k, ochre2 if pil else trim, glass, F, s, y, 0.72, 2.6, 0.26)
                        if i == 2 or not pil:
                            k.box(trim if not pil else ochre2, (2.2, 0.22, 0.36), (s, y + 3.0, 0.14), F)
                if pil and j:
                    flatcol(k, trim, F, s - w / 2, 1.6, top - 2.0, 1.0, 0.24)
            if pil:
                for s in (-half + 0.6, half - 0.6):
                    flatcol(k, trim, F, s, 1.6, top - 2.0, 1.1, 0.26)
            k.cornice(trim, F, -half - 0.8, half + 0.8, [(0, top - 2.0), (0.25, top - 1.9), (0.25, top - 0.9), (0.6, top - 0.6), (1.2, top - 0.1), (1.25, top + 0.3), (0, top + 0.4)], False)
            if pil:
                rail(k, trim, F, -half, half, top + 0.4, 1.4, 0.3, 0.7)
        k.poly(tile if not pil else white, (x0, top + 0.35, z0), (x1, top + 0.35, z0), (x1, top + 0.35, z1), (x0, top + 0.35, z1))

    for e in (-1, 1):
        wing(-17.6, -1.6, *sorted((e * 17.0, e * 33.0)), 21.4)
        z, x = e * 25.0, -9.6
        # The bell tower: a clock on its foot, an open storey with a bell, a waist, a cap of lead.
        for y0, y1, h in ((21.6, 29.4, 4.0),):
            cube(k, ochre, x - h, x + h, z - h, z + h, y0, y1, 3.6)
            for name, F, half in onto(x - h, x + h, z - h, z + h):
                k.poly(ochre2, *disc(F, 2.0, 0.06, 0, 26.0, 20))
                clockface(k, face, lead, gold, F, 26.0, 1.55, 0.1)
                k.cornice(trim, F, -half - 0.5, half + 0.5, [(0, 28.6), (0.4, 28.9), (0.7, 29.3), (0.7, 29.6), (0, 29.7)], False)
        for name, F, half in onto(x - 3.4, x + 3.4, z - 3.4, z + 3.4):
            k.arch(ochre, F, -half, half, 29.6, 40.6, 0, 1.35, 36.6, 30.8, 0.8, 10, (0.35, 0.2), inside=trim)
            for s in (-half + 0.1, half - 0.1):
                order(k, trim, F, s, 0.45, 30.4, 39.2, 0.42, 8)
            rail(k, trim, F, -1.35, 1.35, 30.7, 0.9, -0.3, 0.5)
            k.cornice(trim, F, -half - 0.9, half + 0.9, [(0, 39.2), (0.9, 39.3), (0.9, 40.2), (1.3, 40.7), (1.6, 41.2), (1.6, 41.6), (0, 41.8)], False)
            wall(k, ochre, off(F, 0, 0, -0.4), -half + 0.4, half - 0.4, 41.6, 45.6, 0, 3)
            G = off(F, 0, 0, -0.35)
            k.grid(trim, [[G(math.cos(TAU * i / 14) * q * 1.3, 43.6 + math.sin(TAU * i / 14) * q, d) for i in range(14)] for q, d in ((1.0, 0.02), (1.0, 0.2), (0.72, 0.2))], True, 25)
            k.poly(glass, *[G(math.cos(TAU * i / 14) * 0.94, 43.6 + math.sin(TAU * i / 14) * 0.72, 0.06) for i in range(14)])
            k.cornice(trim, G, -half + 0.2, half - 0.2, [(0, 45.2), (0.4, 45.5), (0.9, 46.0), (0.9, 46.3), (0, 46.5)], False)
            for s in (-half + 0.3, half - 0.3):
                urn(k, trim, *F(s, 46.3, -0.2), 1.6)
        k.poly(white, *[(x + a * 3.4, 40.8, z + b * 3.4) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        k.turned(lead2, [(0.9, 33.4), (0.8, 33.8), (0.6, 34.8), (0.45, 35.4), (0.1, 35.7)], 12, (x, 0, z), angle=40)
        k.turned(lead, [(3.9, 46.3), (3.3, 47.0), (2.9, 48.4), (2.3, 49.6), (1.3, 50.4), (1.0, 51.2), (1.35, 51.9), (1.2, 52.8), (0.7, 53.6), (0.45, 55.6), (0.2, 57.4)], 12, (x, 0, z), angle=40)
        k.turned(gold, [(0.1, 57.2), (0.42, 57.7), (0.1, 58.2)], 8, (x, 0, z), angle=40)
        k.box(lead, (0.12, 2.6, 0.12), (x, 58.0, z))
        k.box(lead, (0.12, 0.12, 1.4), (x, 59.5, z))
    # ---- the monastery behind, round its court, plainer.
    wing(-34.0, -15.0, -7.5, 7.5, 20.0, "EW", (3.0, 9.0, 14.6), False)
    wing(-96.0, -84.0, -33.0, 33.0, 17.4, "", (2.6, 7.6, 12.4), False)
    for e in (-1, 1):
        wing(-84.0, -17.6, *sorted((e * 20.6, e * 33.0)), 17.4, "EW", (2.6, 7.6, 12.4), False)
    wing(-46.0, -34.0, -20.6, 20.6, 17.4, "NS", (2.6, 7.6, 12.4), False)
    for x0, x1, z0, z1, way in ((-97, -83, -34, 34, "z"), (-84, -16.6, -34, -19.6, "x"), (-84, -16.6, 19.6, 34, "x"), (-47, -33, -20.6, 20.6, "z")):
        slated(k, tile, x0, x1, z0, z1, 17.8, 22.0, 4.0, way)
    return k.node("superga", 6.0, 0.5, 12, broad=True)


BUILD = {"mole": mole, "palazzo-madama": madama, "gran-madre": gran_madre, "superga": superga}

if __name__ == "__main__":
    import lib
    out, names = sys.argv[1], sys.argv[2:] or list(BUILD)
    for name in names:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
