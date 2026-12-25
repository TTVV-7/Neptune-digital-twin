"""Landmarks by New York's water for City Drive (new-york.py makes them): Castle Clinton at the Battery, the ships at South
Street Seaport, Prospect Park's Boathouse, the Soldiers' and Sailors' Monument over the Hudson.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, around, mix  # noqa: E402
from new_york_round import pierce, rustic  # noqa: E402
from rome import letters  # noqa: E402

g = GROUND
FRONT = Frame((0, 0, 0), (0, 1), (1, 0))


def flown(k, at, tall, long=3.0, high=1.7, kind="stars", way=(1.0, 0.0), pole=None, r=0.07):
    """A flag on its pole, rippling: the Stars and Stripes, plain blue or red, or yellow and white halves."""
    x, y, z = at
    if tall:
        k.pipe(pole or mat("wf_pole", 0xDAD9D2, 0.45, 0.1), [(x, y, z), (x, y + tall, z)], [r, r * 0.55], 6)
        k.ball(mat("wf_gilt", 0xC9A24A, 0.35, 0.6), r * 1.7, (x, y + tall + r, z), (1, 1, 1), 6, 4)
    top, n = y + tall - 0.15, 7
    red, white, blue = mat("wf_red", 0xB3283A, 0.85), mat("wf_white", 0xF1F0EB, 0.85), mat("wf_blue", 0x28356B, 0.85)

    def P(u, v, d=0.0):
        s, wave = u * long, math.sin(u * 7.2) * long * 0.05 * u + d
        return (x + way[0] * s - way[1] * wave, top - v * high - s * 0.06, z + way[1] * s + way[0] * wave)

    if kind == "gold":
        for m, a in ((mat("wf_gold", 0xE8C33C, 0.85), 0), (white, 1)):
            k.grid(m, [[P((a + i / 4) / 2, v) for i in range(5)] for v in (0, 1)], angle=70)
        return
    if kind != "stars":
        k.grid(red if kind == "red" else blue, [[P(i / n, v) for i in range(n + 1)] for v in (0, 1)], angle=70)
        return
    for j in range(13):
        k.grid(white if j % 2 else red, [[P(i / n, (j + e) / 13) for i in range(n + 1)] for e in (0, 1)], angle=70)
    for d in (-0.02, 0.02):
        k.grid(blue, [[P(i / 7 * 0.4, v, d) for i in range(4)] + [P(0.4, v, d)] for v in (0, 7 / 13)], angle=70)


# ---------------------------------------------------------------- Castle Clinton

def castle_clinton():
    # The round brownstone fort of 1811 at the Battery: walls 2.4 m thick with a gun port every few metres, a flat side to the
    # city with its gate of banded pillars (wide enough here to drive in), a shingled gallery on brick posts round the yard inside.
    k = Kit()
    wall, trim, cap = mat("rampart", 0x9C7263, 0.94), mat("cc_trim", 0xA87B69, 0.92), mat("cc_shade", 0x6E5A50, 0.93)
    hole, iron, brick = mat("cc_hole", 0x1C1716, 0.95), mat("cc_iron", 0x2A2A2C, 0.6, 0.4), mat("cc_brick", 0x9A5A48, 0.92)
    wood, shingle, red = mat("cc_wood", 0x4A3529, 0.9), mat("cc_tile", 0x8A7F73, 0.95), mat("cc_red", 0x7C3A31, 0.85)
    floor, flag_, glass = mat("cc_floor", 0xA39A8C, 0.95), mat("cc_joint", 0xBDB5A7, 0.95), mat("cc_pane", 0x5C7480, 0.15, 0.3)
    y = lambda v: g + v
    R, H, T = 31.2, 5.4, 2.4
    at = lambda a, r, v: (r * math.cos(a), y(v), r * math.sin(a))
    a0, a1, n = math.radians(41), math.radians(319), 27
    step = (a1 - a0) / n
    for i in range(n):
        p, q = a0 + step * i, a0 + step * (i + 1)
        m, w = (p + q) / 2, 1.0 / R
        for u, v in ((p, m - w), (m + w, q)):
            k.grid(wall, [[at(mix(u, v, j / 2), R + 0.12, -1.0) for j in range(3)], [at(mix(u, v, j / 2), R, H) for j in range(3)]])
        lean = lambda v: R + 0.12 * (1 - (v + 1) / (H + 1))
        for lo, hi in ((-1.0, 1.45), (2.65, H)):
            k.grid(wall, [[at(m - w, lean(lo), lo), at(m + w, lean(lo), lo)], [at(m - w, lean(hi), hi), at(m + w, lean(hi), hi)]])
        # (The port: its sides drawing in to a barred window, a long stone over it and one under.)
        F = around(m, R)
        far = [(-0.52, y(1.65)), (0.52, y(1.65)), (0.52, y(2.5)), (-0.52, y(2.5))]
        near = [(-1.0, y(1.45)), (1.0, y(1.45)), (1.0, y(2.65)), (-1.0, y(2.65))]
        k.grid(trim, [[F(s, v, 0.05) for s, v in near], [F(s, v, -1.2) for s, v in far]], True, 20)
        k.poly(hole, *[F(s, v, -1.2) for s, v in far])
        for s in (-0.26, 0.0, 0.26):
            k.box(iron, (0.06, 0.85, 0.06), (s, y(1.65), -1.1), F)
        for v in (1.9, 2.2):
            k.box(iron, (1.04, 0.05, 0.05), (0, y(v), -1.08), F)
        k.box(trim, (2.7, 0.34, 0.5), (0, y(2.65), -0.1), F)
        k.box(trim, (2.7, 0.3, 0.56), (0, y(1.15), -0.08), F)
    # Its coping, and the wall's top.
    N = 72
    line = [a0 + (a1 - a0) * j / N for j in range(N + 1)]
    k.grid(cap, [[at(a, r, v) for a in line] for r, v in ((R, H - 0.22), (R + 0.24, H - 0.16), (R + 0.24, H + 0.08), (R - T, H + 0.2), (R - T, H - 0.4))], angle=30)
    # The flat side: the ends turned in towards it, the wall between them.
    c = [(23.55, 20.46), (24.1, 15.6), (22.0, 13.0), (22.0, 4.2)]
    for e in (-1, 1):
        run = [(x, e * z) for x, z in c]
        for (x0, z0), (x1, z1) in zip(run, run[1:]):
            long = math.hypot(x1 - x0, z1 - z0)
            t = ((x1 - x0) / long, (z1 - z0) / long)
            o = (t[1] * -e, t[0] * e)
            G = Frame(((x0 + x1) / 2, 0, (z0 + z1) / 2), t, o)
            k.poly(wall, *[G(s, y(v), d) for s, v, d in ((-long / 2, -1, 0.1), (long / 2, -1, 0.1), (long / 2, H, 0), (-long / 2, H, 0))])
            k.grid(cap, [[G(-long / 2, y(v), d), G(long / 2, y(v), d)] for d, v in ((0, H - 0.22), (0.24, H - 0.16), (0.24, H + 0.08), (-T, H + 0.2), (-T, H - 0.4))], angle=30)
            if z0 * e == 13.0:                    # (A bronze plaque by the gate, a stone course at its foot.)
                k.box(iron, (0.9, 1.2, 0.08), (long / 2 - 2.6 if t[1] * e < 0 else 2.6 - long / 2, y(1.5), 0.05), G)
                k.box(trim, (long, 0.35, 0.3), (0, y(0), 0.1), G)
    for z in (-10.6, 10.6):                       # (The two chimneys that show over it.)
        k.box(wall, (1.5, 1.9, 1.3), (20.4, y(H), z))
        k.box(trim, (1.7, 0.25, 1.5), (20.4, y(H + 1.9), z))
    # The gate: four banded pillars, an arch with a stone head over the way in, the fort's name, a cornice and a block over that.
    G = Frame((23.1, 0, 0), (0, 1), (1, 0))
    W, half, top = 4.2, 1.75, 7.0
    pierce(k, wall, G, -W, W, y(-1), y(5.3), 0, half, y(0), y(3.75), "round", 1.2, None, 10, (trim, 0.62, 0.1))
    k.poly(trim, *[G(s, v, -0.5) for s, v in [(-half, y(3.45)), (half, y(3.45))] + [(half * math.cos(math.pi * j / 10), y(3.75) + half * math.sin(math.pi * j / 10)) for j in range(11)]])
    k.box(trim, (half * 2, 0.34, 0.7), (0, y(3.4), -0.75), G)
    for e in (-1, 1):
        k.poly(wall, *[(x, y(v), e * W) for x, v in ((23.1, -1), (21.0, -1), (21.0, 5.3), (23.1, 5.3))])
        for s in (2.62, 3.62):
            for j in range(7):                    # (Every other stone of a pillar stands out.)
                v = 0.25 + j * 0.62
                fat = j % 2 == 0
                k.box(trim, (0.86 if fat else 0.7, 0.6, 0.62 if fat else 0.42), (e * s, y(v), 0), G)
            k.box(trim, (1.0, 0.28, 0.8), (e * s, y(0), 0), G)
            k.box(trim, (1.02, 0.4, 0.8), (e * s, y(4.6), 0), G)
    k.cornice(trim, G, -W - 0.1, W + 0.1, [(0, y(5.0)), (0.42, y(5.0)), (0.42, y(5.2)), (0.32, y(5.25)), (0.32, y(6.0)), (0.6, y(6.15)), (0.95, y(6.32)), (0.95, y(6.55)), (0, y(6.62))])
    k.box(trim, (2 * W + 0.2, 1.6, 2.4), (0, y(5.0), -1.2), G)
    k.box(trim, (5.4, 0.5, 1.9), (0, y(6.55), -0.7), G)
    letters(k, cap, G, "CASTLE CLINTON", 0, y(5.42), 0.42, 0.34, 4.6, 3)
    # The way in, under rafters, with plank walls.
    for e in (-1, 1):
        k.poly(wood, *[(x, y(v), e * half) for x, v in ((22.0, 0), (12.6, 0), (12.6, 3.4), (22.0, 3.4))])
        for i in range(5):
            k.box(brick, (0.5, 3.3, 0.3), (13.2 + i * 2.1, y(0), e * (half - 0.05)))
    k.poly(wood, *[(x, y(3.42), z) for x, z in ((22.0, -half), (12.4, -half), (12.4, half), (22.0, half))])
    for i in range(12):
        k.box(cap, (0.16, 0.24, half * 2), (12.8 + i * 0.8, y(3.18), 0))
    # The gallery round the yard: its shingled roof falling inward, a beam on brick posts, dark behind them.
    r0, r1 = 21.4, R - 0.5
    M = 48
    b0, b1 = math.radians(42), math.radians(318)
    ring = [b0 + (b1 - b0) * j / M for j in range(M + 1)]
    k.grid(shingle, [[at(a, r, v) for a in ring] for r, v in ((r0 - 0.7, 3.25), (r1, 5.25))], angle=40)
    k.grid(cap, [[at(a, r, v) for a in ring] for r, v in ((r0 - 0.7, 3.25), (r0 - 0.7, 3.0), (r0 + 0.4, 3.1))], angle=30)
    k.grid(wood, [[at(a, r, v) for a in ring] for r, v in ((r0 + 4.4, 0), (r0 + 4.4, 3.8))], angle=40)
    k.grid(brick, [[at(a, r, v) for a in ring] for r, v in ((r0 + 0.15, 2.7), (r0 - 0.15, 2.7), (r0 - 0.15, 3.1), (r0 + 0.15, 3.1))], angle=30)
    for j in range(0, M + 1, 2):
        F = around(ring[j], r0)
        k.box(brick, (0.62, 2.7, 0.62), (0, y(0), 0), F)
    k.grid(shingle, [[(x, y(v), z * q) for z in (-1, -0.6, -0.2, 0.2, 0.6, 1)] for x, v, q in ((11.9, 3.25, 17.8), (20.2, H, 22.2))], angle=30)
    for e in (-1, 1):                             # (And the straight stretch either side of the way in.)
        k.poly(cap, *[(x, y(H + 0.02), e * z) for x, z in ((20.0, 0), (22.0, 0), (22.0, 13.0), (24.0, 15.6), (23.4, 20.4), (20.0, 23.0))])
        k.box(brick, (0.3, 0.4, 15.4), (12.6, y(2.7), e * 9.5))
        k.poly(wood, *[(16.6, y(v), e * z) for v, z in ((0, half), (0, 19.5), (4.0, 19.5), (4.0, half))])
        for i in range(4):
            k.box(brick, (0.62, 2.7, 0.62), (12.6, y(0), e * (4.6 + i * 3.9)))
    # The yard: broad flags with pale joints, two eight-sided huts, the flag on its mast with a yard across it, three old guns.
    k.turned(floor, [(0.01, y(0.05)), (r0 + 0.4, y(0.05))], 48)
    k.grid(floor, [[at(a, r, 0.05) for a in ring] for r in (r0 + 0.4, r0 + 4.6)])
    k.poly(floor, *[(x, y(0.05), z) for x, z in ((25.5, -half), (12.0, -half), (12.0, half), (25.5, half))])
    for i in range(16):
        a = TAU * i / 16
        F = Frame((0, 0, 0), (math.cos(a), math.sin(a)), (0, 0))
        k.poly(flag_, *[(math.cos(a) * r - math.sin(a) * q, y(0.065), math.sin(a) * r + math.cos(a) * q) for r, q in ((3.0, -0.07), (r0, -0.07), (r0, 0.07), (3.0, 0.07))])
    for r in (3.0, 7.0, 11.4, 16.2):
        k.turned(flag_, [(r - 0.07, y(0.066)), (r + 0.07, y(0.066))], 40)
    for z, tone, open_ in ((-11.2, red, False), (10.8, mat("cc_green", 0x3E5A50, 0.8), True)):
        x = -8.7
        k.turned(tone, [(3.45, y(0)), (3.45, y(3.0))], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.turned(shingle, [(4.1, y(2.75)), (4.1, y(2.95)), (0.12, y(5.5))], 8, (x, 0, z), turn=math.pi / 8, angle=20)
        k.pipe(iron, [(x, y(5.4), z), (x, y(6.3), z)], [0.1, 0.03], 5)
        for i in range(8):
            F = around(TAU * i / 8, 3.45 * math.cos(math.pi / 8), x=x, z=z)
            if open_ or i % 2 == 0:
                k.box(cap, (1.9, 1.35, 0.1), (0, y(1.05), 0.02), F)
                k.box(glass, (1.7, 1.15, 0.08), (0, y(1.15), 0.06), F)
            else:
                k.box(cap, (1.3, 2.35, 0.1), (0, y(0.05), 0.02), F)
                k.box(glass, (0.9, 1.5, 0.08), (0, y(0.75), 0.06), F)
    flown(k, (0, y(0), 0), 14.5, 3.4, 1.9, way=(-0.5, 0.87))
    k.pipe(mat("wf_pole", 0xDAD9D2), [(-1.5, y(9.4), -0.9), (1.5, y(9.4), 0.9)], 0.05, 5)
    for a in (2.4, 3.14, 3.9):
        F = around(a, 17.0)
        P = lambda s, v, d: F(s, y(v), d)  # noqa: E731,B023
        k.pipe(iron, [P(0, 1.0, -1.4), P(0, 1.0, -1.2), P(0, 1.05, 0.2), P(0, 1.1, 1.4), P(0, 1.1, 1.5)], [0.14, 0.26, 0.24, 0.16, 0.2], 10)
        for s in (-0.42, 0.42):
            k.box(wood, (0.14, 0.62, 2.0), (s, y(0.35), -0.5), F)
            for d in (-1.1, 0.2):
                k.box(wood, (0.12, 0.6, 0.5), (s * 1.3, y(0.03), d), F)
    return k.node("castle-clinton", reach=4.0, floor=0.5)


# ---------------------------------------------------------------- South Street Seaport

class Hull:
    """A ship's side: at( u, v ), u from its stern ( -1 ) to its stem ( 1 ), v from the water ( 0 ) to its rail ( 1 )."""

    def __init__(self, low, high, wide, rail, at=(0, 0), stern=0.2):
        self.low, self.high, self.wide, self.rail, self.o, self.stern = low, high, wide, rail, at, stern

    def half(self, u, v):
        water = self.wide * max(0.0, 1 - abs(u) ** (2.4 if u > 0 else 2.0)) ** (0.8 if u > 0 else 0.9)
        if u >= 0:
            top = self.wide * (1 - u ** 3.4) ** 0.82
        else:
            e = max(0.0, (-u - (1 - self.stern)) / self.stern)
            top = self.wide * (1 - 0.16 * (-u) ** 2) * math.sqrt(max(0.0, 1 - e * e))
        t = max(0.0, min(1.0, v)) ** (0.75 if abs(u) < 0.8 else 1.1)
        return mix(water, top, t) * (1 if v >= 0 else 1 + v * 0.9)

    def long(self, u, v):
        i = 1 if u > 0 else 0
        return u * mix(self.low[i], self.high[i], max(0.0, v) ** (1.7 if i else 1.4))

    def at(self, u, v, side, out=0.0):
        x = self.long(u, v)
        return (self.o[0] + x, g + self.rail(u) * v, self.o[1] + side * (self.half(u, v) + out))

    def bands(self, k, tones, n=30):
        """Its sides, in bands [ ( material, from v, to v, rows ) ]."""
        us = [math.sin(math.pi / 2 * (-1 + 2 * i / n)) * 0.5 + (-1 + 2 * i / n) * 0.5 for i in range(n + 1)]
        self.us = us
        for m, v0, v1, rows in tones:
            for side in (-1, 1):
                k.grid(m, [[self.at(u, mix(v0, v1, j / rows), side) for u in us] for j in range(rows + 1)], angle=60)
            k.poly(m, self.at(1, v0, -1), self.at(1, v0, 1), self.at(1, v1, 1), self.at(1, v1, -1))
        return us

    def strip(self, k, m, v0, v1, side, u0=-1.0, u1=1.0, out=0.05, n=24):
        k.grid(m, [[self.at(mix(u0, u1, i / n), v, side, out) for i in range(n + 1)] for v in (v0, v1)], angle=60)

    def rail_on(self, k, m, wide=0.3, thick=0.16, n=40):
        us = [-1 + 2 * i / n for i in range(n + 1)]
        for side in (-1, 1):
            k.grid(m, [[(p[0], p[1] + dy, p[2] - side * q) for p in (self.at(u, 1, side) for u in us)] for q, dy in ((-0.06, 0), (-0.06, thick), (wide, thick), (wide, 0))], angle=30)

    def deck(self, k, m, v, u0=-1.0, u1=1.0, n=20):
        us = [mix(u0, u1, i / n) for i in range(n + 1)]
        k.grid(m, [[self.at(u, v, side, -0.05) for u in us] for side in (-1, 1)], angle=60)

    def word(self, k, m, text, u, v, tall, side, wide=None):
        """A name along its side, bent to it."""
        x0, y0 = self.long(u, v), g + self.rail(u) * v
        seen = k.mark()
        letters(k, m, Frame((0, 0, 0), (-side, 0), (0, side)), text, -side * x0, y0, tall, 0, wide, 4 if tall > 1 else 2)

        def laid(x, y, z):
            w = max(0.0, min(1.0, (y - g) / self.rail(u)))
            i = 1 if x > 0 else 0
            q = x / mix(self.low[i], self.high[i], w ** (1.7 if i else 1.4))
            w = max(0.0, min(1.0, (y - g) / self.rail(q)))
            return (self.o[0] + x, y, self.o[1] + side * (self.half(q, w) + 0.06))

        k.bent(seen, laid)


def seaport_ships():
    # The two old ships at South Street Seaport: the full-rigged Wavertree of 1885 (+x is her bow, to the city), grey, white and
    # black, her yards bare; and across the pier from her the red lightship Ambrose with a lantern on each mast.
    k = Kit()
    grey, white, black = mat("ss_grey", 0x8C9AA2, 0.7, 0.05), mat("ss_white", 0xE6E4DB, 0.75), mat("ss_black", 0x262A2F, 0.65, 0.05)
    deck, line, spar = mat("ss_deck", 0xA98F6C, 0.92), mat("ss_line", 0x3A3632, 0.9), mat("ss_spar", 0xE9E7DF, 0.7)
    tan, brown, glass = mat("ss_tan", 0xB99F7C, 0.92), mat("ss_brown", 0x6E4B33, 0.88), mat("ss_pane", 0x35454F, 0.2, 0.3)
    red, buff, rust = mat("ss_red", 0xB02E2B, 0.72, 0.03), mat("ss_buff", 0xD6AE62, 0.72), mat("ss_foot", 0x7A3A33, 0.85)
    steel, green = mat("ss_steel", 0xB9BDBD, 0.5, 0.3), mat("ss_green", 0x4C6B58, 0.8)
    y = lambda v: g + v
    ship = Hull((37.0, 38.0), (42.6, 42.9), 6.1, lambda u: 7.6 + (2.2 * u ** 2.4 if u > 0 else 1.5 * (-u) ** 2.2))
    ship.bands(k, [(rust, -0.14, 0.1, 1), (grey, 0.1, 0.6, 4), (white, 0.6, 0.8, 1), (black, 0.8, 1.0, 1)], 36)
    k.poly(black, *[ship.at(-1, v, s) for v, s in ((0.8, -1), (0.8, 1), (1, 1), (1, -1))])
    for side in (-1, 1):
        for i in range(17):                       # (The painted ports along her white band.)
            u = mix(-0.8, 0.82, i / 16)
            ship.strip(k, black, 0.62, 0.79, side, u, u + 0.028, 0.03, 1)
        ship.strip(k, white, 0.795, 0.815, side, -0.995, 0.99, 0.07, 40)
        ship.word(k, white, "WAVERTREE", 0.87, 0.875, 0.62, side)
        ship.word(k, white, "WAVERTREE", -0.86, 0.87, 0.55, side)
    ship.rail_on(k, white, 0.3, 0.14)
    ship.deck(k, deck, 0.86, -0.985, 0.985, 30)
    top = lambda x: g + ship.rail(x / 42.7) * 0.86
    box = lambda m, long, high, wide, x, z=0.0, lift=0.0, **q: k.box(m, (long, high, wide), (x, top(x) + lift, z), None, **q)
    # Her houses, hatches, boats on their skids, the awning over the poop, capstans and the wheel's box.
    for x, long, wide, high in ((13.5, 8.5, 4.6, 2.5), (-9.0, 5.0, 4.2, 2.4), (-29.5, 9.0, 5.2, 1.5)):
        box(white, long, high, wide, x)
        box(tan, long + 0.5, 0.14, wide + 0.5, x, 0, high)
        for side in (-1, 1):
            for i in range(int(long // 1.6)):
                box(glass, 0.6, 0.6, 0.06, x - long / 2 + 1.1 + i * 1.6, side * (wide / 2 + 0.02), high * 0.5)
    for x in (28.5, 5.6, -14.5):
        box(brown, 3.6, 0.9, 3.0, x)
        box(tan, 3.9, 0.16, 3.3, x, 0, 0.9)
    for x, z in ((13.5, -1.4), (13.5, 1.4)):
        k.grid(white, [[(x + s * 3.4, top(x) + 2.7 + h, z + w * d) for w, h in ((-0.95, 0.95), (-0.75, 0.3), (0, 0.05), (0.75, 0.3), (0.95, 0.95))] for s, d in ((-1, 0.12), (-0.7, 0.75), (0, 1), (0.7, 0.75), (1, 0.05))], angle=50)
        k.poly(tan, *[(x + s * 3.3, top(x) + 3.62, z + w * d) for s, w, d in ((-1, 1, 0.12), (-0.7, 1, 0.75), (0, 1, 1), (0.7, 1, 0.75), (1, 1, 0.05), (0.7, -1, 0.75), (0, -1, 1), (-0.7, -1, 0.75))])
    arch_ = [(-1, 0.0), (-0.8, 0.75), (-0.4, 1.25), (0, 1.4), (0.4, 1.25), (0.8, 0.75), (1, 0.0)]
    k.grid(tan, [[(x, top(x) + 2.3 + h * q, w * 4.7 * q) for w, h in arch_] for x, q in ((-40.5, 0.72), (-37, 0.95), (-31, 1), (-24.5, 1))], angle=50)
    for x in (-40, -37, -34, -31, -28, -25):
        for side in (-1, 1):
            z = side * 4.6 * (0.75 if x < -39 else 0.95 if x < -36 else 1)
            k.pipe(steel, [(x, top(x), z), (x, top(x) + 2.4, z)], 0.05, 4)
    for x in (35.5, -21.5):
        k.turned(green, [(0.5, 0), (0.55, 0.2), (0.3, 0.4), (0.28, 0.9), (0.5, 1.1), (0.5, 1.25), (0.01, 1.35)], 10, (x, top(x), 0))
    # Her masts: ( where, how high over the water, its yards [ ( how high, how long ) ] ).
    masts = [(23.0, 45.5, ((17.5, 25), (22.0, 22), (24.4, 21.5), (29.6, 17), (31.6, 16.4), (37.2, 12))),
             (1.5, 48.5, ((18.0, 26), (22.8, 23), (25.2, 22.4), (31.0, 17.6), (33.0, 17), (39.0, 12.6))),
             (-20.0, 41.0, ((16.6, 21), (20.6, 18), (22.8, 17.4), (27.6, 13.6), (32.6, 10)))]
    line_ = lambda a, b, r=0.035: k.pipe(line, [a, b], r, 3, caps=False)
    for i, (x, high, yards) in enumerate(masts):
        rake = lambda v, x=x: x - (v - 8) * 0.035
        a, b = 20.0 if i < 2 else 18.0, 33.0 if i < 2 else 29.0
        k.pipe(spar, [(rake(6), y(6), 0), (rake(a + 1.2), y(a + 1.2), 0)], [0.42, 0.36], 10)
        k.pipe(spar, [(rake(a - 1.6) + 0.55, y(a - 1.6), 0), (rake(b) + 0.4, y(b), 0)], [0.27, 0.2], 8)
        k.pipe(black, [(rake(b - 1.4) + 0.2, y(b - 1.4), 0), (rake(high) + 0.2, y(high), 0)], [0.17, 0.07], 6)
        k.box(spar, (2.4, 0.16, 4.2), (rake(a - 1.6) + 0.1, y(a - 1.7), 0), None, 0.9)   # (The top, a platform where the shrouds meet.)
        k.pipe(spar, [(rake(b - 1.4), y(b - 1.4), -1.3), (rake(b - 1.4), y(b - 1.4), 1.3)], 0.08, 4)
        turn = 0.12                                                                       # (The yards a little across the ship.)
        for v, long in yards:
            q = rake(v) + 0.75
            tip = lambda s, long=long, q=q: (q + math.sin(turn) * s * long / 2, math.cos(turn) * s * long / 2)  # noqa: E731
            pts = [(tip(s)[0], y(v), tip(s)[1]) for s in (-1, -0.5, 0, 0.5, 1)]
            k.pipe(spar, pts, [0.1, 0.19, 0.22, 0.19, 0.1], 6)
            for s in (-0.96, 0.96):
                line_((tip(s)[0], y(v), tip(s)[1]), (rake(v) + 0.2, y(v + long * 0.2), 0), 0.03)
        for side in (-1, 1):
            foot = lambda d, x=x: (x - d, g + ship.rail((x - d) / 42.7) * 0.98, side * (ship.half((x - d) / 42.7, 1) + 0.05))  # noqa: E731,B023
            run = [foot(0.3 + j * 0.95) for j in range(6)]
            head = (rake(a - 1.7), y(a - 1.7), side * 0.5)
            for p in run:
                line_(p, head, 0.04)
            for j in range(1, 13):                                                        # (Their rungs.)
                t = j / 14
                line_(tuple(mix(p, q, t) for p, q in zip(run[0], head)), tuple(mix(p, q, t) for p, q in zip(run[-1], head)), 0.025)
            for d in (0.9, 0.2, -0.5):
                line_((rake(a) + d, y(a - 1.6), side * 2.05), (rake(b - 1.4) + 0.2, y(b - 1.4), side * 0.2), 0.03)
            for j, v in enumerate((b - 1.6, b - 1.2, high - 4, high - 1.5)):
                line_(foot(6.4 + j * 1.1), (rake(v), y(v), 0), 0.03)
    # Her bowsprit, and the stays from mast to mast.
    tip, heel = (57.5, y(15.2), 0), (39.5, y(9.3), 0)
    k.pipe(spar, [heel, tuple(mix(p, q, 0.55) for p, q in zip(heel, tip)), tip], [0.42, 0.33, 0.12], 8)
    for t, v in ((0.42, 18.4), (0.6, 30.5), (0.78, 32.6), (0.98, 40.5)):
        line_(tuple(mix(p, q, t) for p, q in zip(heel, tip)), (22.6, y(v), 0), 0.04)
    line_(tuple(mix(p, q, 0.6) for p, q in zip(heel, tip)), (39.0, y(3.4), 0), 0.05)
    line_(tuple(mix(p, q, 0.97) for p, q in zip(heel, tip)), (39.6, y(4.6), 0), 0.04)
    for (x0, h0, _), (x1, h1, _) in zip(masts, masts[1:]):
        for f, v in ((0.3, 18.2), (0.47, 31.0), (0.72, h1 - 6)):
            line_((x0 - 0.8, y(h0 * f), 0), (x1, y(v), 0), 0.035)
    flown(k, (1.0, y(48.4), 0), 1.6, 2.2, 1.3, "blue", (-0.8, 0.6), black, 0.05)
    k.pipe(spar, [(-42.0, y(8.6), 0), (-44.6, y(13.6), 0)], [0.08, 0.05], 5)
    flown(k, (-44.6, y(13.7), 0), 0, 3.4, 1.9, "stars", (-0.9, 0.43))
    # A gangway down to the pier beside her.
    a, b = (14.0, y(1.0), 11.2), (-3.0, y(ship.rail(0) * 0.98), 6.4)
    for q in (-0.7, 0.7):
        k.pipe(steel, [(a[0], a[1] + 1.05, a[2] + q), (b[0], b[1] + 1.05, b[2] + q)], 0.05, 4)
        for i in range(10):
            p = [mix(u, v, i / 9) for u, v in zip(a, b)]
            k.pipe(steel, [(p[0], p[1], p[2] + q), (p[0], p[1] + 1.05, p[2] + q)], 0.035, 4)
    k.grid(steel, [[(p[0], p[1] + d, p[2] + q) for p in (a, b)] for d, q in ((0, -0.7), (0, 0.7), (-0.3, 0.7), (-0.3, -0.7))], True, 20)
    k.box(steel, (2.0, 1.0, 2.2), (15.0, y(0), 11.3))

    # The lightship, a pier's width to the right.
    X, Z = -27.0, 41.1
    boat = Hull((16.4, 16.9), (18.5, 18.9), 4.35, lambda u: 3.7 + (2.0 * u ** 2.2 if u > 0 else 0.9 * u * u), (X, Z), 0.3)
    boat.bands(k, [(black, -0.2, 0.12, 1), (red, 0.12, 1.0, 5)], 28)
    k.poly(red, *[boat.at(-1, v, s) for v, s in ((0.12, -1), (0.12, 1), (1, 1), (1, -1))])
    for side in (-1, 1):
        boat.word(k, white, "AMBROSE", -0.02, 0.32, 1.75, side)
    boat.rail_on(k, white, 0.24, 0.12)
    boat.deck(k, deck, 0.9, -0.98, 0.98, 24)
    lift = lambda x: g + boat.rail(x / 18.7) * 0.9
    B = lambda m, long, high, wide, x, z=0.0, up=0.0, taper=1.0: k.box(m, (long, high, wide), (X + x, lift(x) + up, Z + z), None, taper)  # noqa: E731
    for x, long, wide, high in ((3.6, 6.2, 4.4, 2.3), (-6.5, 6.8, 4.2, 2.2), (4.2, 3.6, 3.4, 4.5)):
        B(white, long, high, wide, x)
        B(buff if high > 3 else grey, long + 0.6, 0.12, wide + 0.6, x, 0, high)
        for side in (-1, 1):
            for i in range(int(long // 1.2)):
                B(glass, 0.42, 0.42, 0.06, x - long / 2 + 0.8 + i * 1.2, side * (wide / 2 + 0.02), high - 1.0)
    for i in range(3):
        B(glass, 0.06, 0.6, 0.8, 6.02, -1.1 + i * 1.1, 3.3)
    k.pipe(buff, [(X - 1.6, lift(0), Z), (X - 1.8, lift(0) + 5.4, Z)], [0.85, 0.8], 14)
    k.pipe(black, [(X - 1.8, lift(0) + 5.4, Z), (X - 1.84, lift(0) + 6.5, Z)], [0.84, 0.84], 14)
    for x, high in ((9.2, 20.5), (-9.6, 17.5)):
        k.pipe(buff, [(X + x, lift(x), Z), (X + x - 0.3, y(high), Z)], [0.3, 0.22], 10)
        k.pipe(buff, [(X + x - 0.3, y(high), Z), (X + x - 0.4, y(high + 5), Z)], [0.1, 0.05], 6)
        k.turned(buff, [(0.25, high - 3.2), (1.25, high - 2.5), (1.25, high - 2.35), (0.25, high - 2.35)], 12, (X + x - 0.28, g, Z))
        k.turned(glass, [(0.62, high - 2.3), (0.62, high - 1.2)], 10, (X + x - 0.28, g, Z))
        k.turned(buff, [(0.75, high - 1.2), (0.6, high - 0.9), (0.2, high - 0.6)], 10, (X + x - 0.28, g, Z))
        for j in range(10):
            a = TAU * j / 10
            k.pipe(buff, [(X + x - 0.28 + math.cos(a) * 1.2, y(high - 2.4), Z + math.sin(a) * 1.2), (X + x - 0.28 + math.cos(a) * 1.2, y(high - 1.5), Z + math.sin(a) * 1.2)], 0.035, 3)
        k.turned(buff, [(1.24, high - 1.5), (1.24, high - 1.42), (1.16, high - 1.42)], 12, (X + x - 0.28, g, Z))
        for side in (-1, 1):
            for d in (-1.6, 0.0, 1.6):
                p = boat.at((x + d - 1) / 18.7, 1, side)
                line_(p, (X + x - 0.3, y(high - 3.0), Z), 0.03)
    line_((X + 18.6, y(5.7), Z), (X + 8.9, y(20.2), Z), 0.035)
    line_((X + 8.9, y(20.4), Z), (X - 9.8, y(17.4), Z), 0.03)
    line_((X - 18.2, y(4.6), Z), (X - 9.9, y(17.2), Z), 0.03)
    for side in (-1, 1):                          # (Two boats in their davits.)
        for x in (-3.4,):
            z = side * 3.5
            k.grid(white, [[(X + x + s * 2.6, lift(x) + 2.4 + h, Z + z + w * d) for w, h in ((-0.8, 0.8), (-0.6, 0.25), (0, 0.05), (0.6, 0.25), (0.8, 0.8))] for s, d in ((-1, 0.12), (-0.7, 0.75), (0, 1), (0.7, 0.75), (1, 0.05))], angle=50)
            for s in (-2.0, 2.0):
                k.pipe(white, [(X + x + s, lift(x), Z + z * 0.8), (X + x + s, lift(x) + 3.6, Z + z * 0.85), (X + x + s, lift(x) + 4.2, Z + z * 1.05)], 0.07, 5)
    k.turned(black, [(0.12, 0), (0.62, 0.35), (0.7, 0.5), (0.12, 0.55)], 10, (X + 18.7, y(3.6), Z))
    return k.node("seaport-ships", reach=3.0, floor=0.6)


# ---------------------------------------------------------------- Prospect Park's Boathouse


def railing(k, m, F, s0, s1, foot, high=0.95, step=0.4, bay=3.1, d=0.0):
    """A stone balustrade along a wall's frame: its plinth and rail, a post at each bay's end, small turned balusters between."""
    n = max(1, round((s1 - s0) / bay))
    k.box(m, (s1 - s0, 0.16, 0.34), ((s0 + s1) / 2, foot, d), F)
    k.box(m, (s1 - s0, 0.14, 0.36), ((s0 + s1) / 2, foot + high - 0.14, d), F)
    for i in range(n + 1):
        k.box(m, (0.42, high + 0.05, 0.42), (s0 + (s1 - s0) * i / n, foot, d), F)
    for i in range(n):
        a, b = s0 + (s1 - s0) * i / n + 0.21, s0 + (s1 - s0) * (i + 1) / n - 0.21
        many = max(1, round((b - a) / step))
        for j in range(many):
            s = a + (b - a) * (j + 0.5) / many
            rows = [(0.16, 0.06), (0.16 + (high - 0.3) * 0.35, 0.115), (high - 0.14, 0.05)]
            k.grid(m, [[F(s + math.cos(TAU * q / 5) * r, foot + v, d + math.sin(TAU * q / 5) * r) for q in range(5)] for v, r in rows], True, 60)


def prospect_park_boathouse():
    # The Boathouse of 1905 on the Lullwater: white glazed terracotta in the Venetian way. Nine round arches to the water between
    # Doric half columns, a frieze of roundels, a balustrade round the deck over them, a storey set back on that with a red tiled
    # roof, and before it a brick terrace with a row of green lamps with white globes and steps down to the landing.
    # +x is the water side.
    k = Kit()
    stone, trim, shade_ = mat("bh_stone", 0xEDE7D8, 0.6), mat("bh_trim", 0xF3EEE1, 0.55), mat("bh_shade", 0xD9D1BE, 0.7)
    glass, bar, tile = mat("bh_glass", 0x35474C, 0.15, 0.3), mat("bh_bar", 0xE6E6DC, 0.6), mat("pantile", 0xA5492F, 0.85)
    green, globe, iron = mat("bh_green", 0x4C8F79, 0.55, 0.3), mat("bh_globe", 0xFBF7EA, 0.3), mat("bh_iron", 0x23262A, 0.5, 0.5)
    brick, step_, plank, pale = mat("bh_brick", 0xB98E6C, 0.93), mat("bh_step", 0xC9C4B8, 0.9), mat("bh_plank", 0x8E887C, 0.9), mat("bh_green_pane", 0x8FB4A6, 0.3, 0.1)
    y = lambda v: g + v  # noqa: E731
    X, Z, foot = 6.1, 15.7, 0.7                 # (Half its depth, half its length, its floor over the ground.)
    low, high = 4.75, 6.3                       # (The walls' top; the cornice's.)
    sides = {
        "water": (Frame((X, 0, 0), (0, 1), (1, 0)), Z, 9),
        "land": (Frame((-X, 0, 0), (0, -1), (-1, 0)), Z, 9),
        "north": (Frame((0, 0, -Z), (1, 0), (0, -1)), X, 1),
        "south": (Frame((0, 0, Z), (-1, 0), (0, 1)), X, 1),
    }

    def leaves(F, mid, half, sill, spring, d, parts=4):
        """A round-headed door or window's white bars, before its glass."""
        for i in range(parts + 1):
            s = mix(-half, half, i / parts)
            k.box(bar, (0.09, spring - sill, 0.07), (mid + s, y(sill), d), F)
        for v in (sill + 0.05, (sill + spring) / 2, spring):
            k.box(bar, (half * 2, 0.1, 0.07), (mid, y(v), d), F)
        k.box(bar, (half * 2, 0.75, 0.05), (mid, y(sill), d), F)
        for a in (0.25, 0.5, 0.75):
            c, s = math.cos(math.pi * a), math.sin(math.pi * a)
            k.pipe(bar, [F(mid, y(spring), d), F(mid + half * c, y(spring) + half * s, d)], 0.045, 4)
        k.grid(bar, [[F(mid + r * math.cos(math.pi * j / 8), y(spring) + r * math.sin(math.pi * j / 8), d + 0.03) for j in range(9)] for r in (half * 0.42, half * 0.5)])

    for name, (F, half, n) in sides.items():
        k.box(shade_, (half * 2 + 0.3, foot + 1.0, 0.3), (0, y(-1.0), 0.0), F)
        corner = 1.75 if n > 1 else 2.0
        for e in (-1, 1):                       # (Its corners: plain piers with a pilaster's cap on them.)
            a, b = sorted((e * half, e * (half - corner)))
            k.poly(stone, *[F(s, y(v), 0) for s, v in ((a, foot), (b, foot), (b, low), (a, low))])
            k.box(stone, (corner - 0.3, low - foot, 0.16), ((a + b) / 2, y(foot), 0.08), F)
            k.box(trim, (corner - 0.1, 0.34, 0.3), ((a + b) / 2, y(low - 0.36), 0.1), F)
            k.box(trim, (corner - 0.1, 0.3, 0.3), ((a + b) / 2, y(foot), 0.1), F)
            for v in range(1, 6):
                k.box(shade_, (corner - 0.28, 0.035, 0.02), ((a + b) / 2, y(foot + v * 0.62), 0.165), F)
        inner = half - corner
        bay = inner * 2 / n
        for i in range(n):
            a = -inner + bay * i
            mid = a + bay / 2
            if n > 1:
                r, spring, sill = 1.02, 3.05, foot
            else:
                r, spring, sill = 1.9, 2.35, 1.35
            pierce(k, stone, F, a, a + bay, y(foot), y(low), mid, r, y(sill), y(spring), "round", 0.4, glass, 10, (trim, 0.2, 0.07))
            leaves(F, mid, r, sill, spring, -0.3, 4 if n > 1 else 6)
            k.box(trim, (0.3, 0.5, 0.2), (mid, y(spring + r - 0.02), 0.06), F)
        if n > 1:
            for i in range(n + 1):
                k.column(trim, F, -inner + bay * i, 0.2, y(foot), y(low), 0.3, 12)
        # What it carries: two courses, a frieze of triglyphs and roundels, small blocks, and the cornice.
        k.cornice(trim, F, -half - 0.3, half + 0.3, [(0, y(low)), (0.42, y(low)), (0.42, y(low + 0.26)), (0.48, y(low + 0.3)), (0.48, y(low + 0.42)), (0.4, y(low + 0.44)), (0.4, y(low + 1.0)), (0.56, y(low + 1.06)), (0.56, y(low + 1.2)), (0.98, y(low + 1.26)), (1.06, y(low + 1.5)), (0, y(high + 0.02))])
        many = round(half * 2 / 1.02)
        for i in range(many + 1):
            s = -half + half * 2 * i / many
            if i % 2 == 0:
                for q in (-0.15, 0.0, 0.15):
                    k.box(trim, (0.1, 0.5, 0.06), (s + q, y(low + 0.46), 0.42), F)
            else:
                ring = [(s + 0.21 * math.cos(TAU * j / 10), low + 0.71 + 0.21 * math.sin(TAU * j / 10)) for j in range(10)]
                k.grid(trim, [[F(p, y(v), 0.4) for p, v in ring], [F(p, y(v), 0.47) for p, v in ring]], True, 30)
                k.poly(shade_, *[F(p, y(v), 0.455) for p, v in ring])
        for i in range(round(half * 2 / 0.34) + 1):
            k.box(trim, (0.18, 0.16, 0.2), (-half + 0.34 * i, y(low + 1.05), 0.62), F)
        railing(k, trim, F, -half + 0.1, half - 0.1, y(high), 0.95, 0.4, 3.1 if n > 1 else 3.0, -0.1)
    k.poly(shade_, *[(x, y(high), z) for x, z in ((-X, -Z), (X, -Z), (X, Z), (-X, Z))])
    # The storey set back on it, a band of windows right round, and its roof on brackets.
    x0, x1, zz, eave = -5.2, 2.6, 11.6, 9.35
    for F, half, n in ((Frame((x1, 0, 0), (0, 1), (1, 0)), zz, 10), (Frame((x0, 0, 0), (0, -1), (-1, 0)), zz, 10), (Frame(((x0 + x1) / 2, 0, -zz), (1, 0), (0, -1)), (x1 - x0) / 2, 3), (Frame(((x0 + x1) / 2, 0, zz), (-1, 0), (0, 1)), (x1 - x0) / 2, 3)):
        k.box(stone, (half * 2, 0.55, 0.3), (0, y(high), -0.15), F)
        k.box(trim, (half * 2 + 0.1, 0.55, 0.36), (0, y(eave - 0.55), -0.15), F)
        k.poly(glass, *[F(s, y(v), -0.24) for s, v in ((-half, high), (half, high), (half, eave), (-half, eave))])
        for i in range(n + 1):
            k.box(stone, (0.5, eave - high, 0.3), (-half + 0.25 + (half * 2 - 0.5) * i / n, y(high), -0.13), F)
        for i in range(n):
            mid, w = -half + 0.25 + (half * 2 - 0.5) * (i + 0.5) / n, (half * 2 - 0.5) / n - 0.5
            for s in (-w / 2 + 0.05, 0, w / 2 - 0.05):
                k.box(pale, (0.08, eave - high - 1.0, 0.08), (mid + s, y(high + 0.5), -0.18), F)
            k.box(pale, (w, 0.08, 0.08), (mid, y(high + 1.6), -0.18), F)
        for i in range(round(half * 2 / 0.75) + 1):
            k.box(trim, (0.16, 0.2, 0.85), (-half + 0.75 * i, y(eave - 0.02), 0.35), F)
    over, top = 1.0, 11.5
    e = [(x0 - over, -zz - over), (x1 + over, -zz - over), (x1 + over, zz + over), (x0 - over, zz + over)]
    k.band(trim, e, [(-1.4, y(eave + 0.14)), (0, y(eave + 0.14)), (0.08, y(eave + 0.32)), (-0.05, y(eave + 0.36))])
    ridge, mid = zz + over - 4.6, (x0 + x1) / 2
    A, B, P, Q = (mid, -ridge), (mid, ridge), y(eave + 0.3), y(top)
    k.poly(tile, (e[1][0], P, e[1][1]), (e[2][0], P, e[2][1]), (B[0], Q, B[1]), (A[0], Q, A[1]))
    k.poly(tile, (e[3][0], P, e[3][1]), (e[0][0], P, e[0][1]), (A[0], Q, A[1]), (B[0], Q, B[1]))
    k.poly(tile, (e[0][0], P, e[0][1]), (e[1][0], P, e[1][1]), (A[0], Q, A[1]))
    k.poly(tile, (e[2][0], P, e[2][1]), (e[3][0], P, e[3][1]), (B[0], Q, B[1]))
    for a, b in ((A, B), (A, e[0]), (A, e[1]), (B, e[2]), (B, e[3])):
        k.pipe(tile, [(a[0], Q + 0.05, a[1]), (b[0], (Q if b is B else P) + 0.05, b[1])], 0.13, 5)
    for x, z in ((-4.3, -8.6), (-4.3, 8.6), (1.7, -10.2), (1.7, 10.2)):
        k.box(stone, (1.0, 2.7, 1.3), (x, y(eave + 0.3), z))
        k.box(trim, (1.3, 0.24, 1.6), (x, y(eave + 3.0), z))
        k.box(shade_, (0.8, 0.5, 1.1), (x, y(eave + 3.24), z))
    # The terrace: brick with a stone edge, its steps to the water, the landing, and the curved balustrades at either end of it.
    ZT, edge = 20.0, 12.2
    k.poly(brick, *[(x, y(foot), z) for x, z in ((X, -ZT), (edge, -ZT), (edge, ZT), (X, ZT))])
    for z in (-1, 1):
        k.poly(brick, *[(x, y(foot), z * q) for x, q in ((-X, Z), (X, Z), (X, ZT), (-X, ZT))])
        k.box(step_, (edge + X + 0.4, foot + 1.0, 0.5), ((edge - X) / 2, y(-1.0), z * ZT))
        k.box(step_, (0.5, foot + 1.0, ZT - Z), (-X, y(-1.0), z * (Z + ZT) / 2))
    for i in range(4):                          # (Four broad steps.)
        x, v = edge + i * 0.42, foot - i * 0.15
        k.box(step_, (0.5, v + 1.0, 2 * ZT - 4), (x + 0.15, y(-1.0), 0))
    k.box(plank, (3.6, 1.0 + 0.12, 2 * ZT - 3), (16.0, y(-1.0), 0))
    for z in (-1, 1):
        k.box(step_, (2.6, foot + 1.0, 2.0), (edge + 1.05, y(-1.0), z * (ZT - 1.0)))
        c, r = (14.6, z * (ZT + 0.4)), 2.8
        for j in range(4):                      # (A quarter of a circle, posts and balusters.)
            a, b = (math.pi / 2 * z) * (j / 4), (math.pi / 2 * z) * ((j + 1) / 4)
            p, q = (c[0] + r * math.cos(a), c[1] + r * math.sin(a)), (c[0] + r * math.cos(b), c[1] + r * math.sin(b))
            long = math.dist(p, q)
            t = ((q[0] - p[0]) / long, (q[1] - p[1]) / long)
            R = Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), t, (t[1], -t[0]))
            k.box(step_, (long + 0.1, 1.15, 0.5), (0, y(-1.0), 0), R)
            railing(k, step_, R, -long / 2, long / 2, y(0.15), 0.95, 0.36, 3.0)
    # The iron rail round the terrace's ends, and along the landing's edge a line of posts with a chain.
    for z in (-1, 1):
        run = [(-X + 0.4, z * (ZT - 0.1)), (edge - 0.4, z * (ZT - 0.1))]
        for i in range(8):
            x = mix(run[0][0], run[1][0], i / 7)
            k.pipe(iron, [(x, y(foot), run[0][1]), (x, y(foot + 1.05), run[0][1])], 0.055, 5)
            k.ball(iron, 0.09, (x, y(foot + 1.12), run[0][1]), (1, 1, 1), 5, 4)
        for v in (0.45, 0.95):
            k.pipe(iron, [(run[0][0], y(foot + v), run[0][1]), (run[1][0], y(foot + v), run[1][1])], 0.03, 4)
    for i in range(13):
        z = mix(-17.0, 17.0, i / 12)
        k.pipe(iron, [(17.5, y(0.1), z), (17.5, y(0.95), z)], 0.05, 5)
        k.ball(iron, 0.08, (17.5, y(1.0), z), (1, 1, 1), 5, 4)
        if i < 12 and i not in (3, 8):
            k.pipe(iron, [(17.5, y(0.85), z), (17.5, y(0.66), z + 34 / 24), (17.5, y(0.85), z + 34 / 12)], 0.022, 4)
    # The lamps: fluted green posts on square bases, each with a white globe in a dish; two and two at the ends.
    def lamp(x, z):
        k.box(green, (0.44, 0.5, 0.44), (x, y(foot), z))
        k.turned(green, [(0.2, y(foot + 0.5)), (0.13, y(foot + 0.72)), (0.1, y(foot + 2.55)), (0.2, y(foot + 2.68)), (0.3, y(foot + 2.86)), (0.14, y(foot + 2.9))], 8, (x, 0, z), angle=30)
        k.ball(globe, 0.3, (x, y(foot + 3.14), z), (1, 1, 1), 12, 8)

    for i in range(10):
        lamp(11.7, -13.95 + 3.1 * i)
    for z in (-1, 1):
        for x, q in ((11.7, 18.2), (10.7, 18.2), (7.6, 18.2), (6.6, 18.2)):
            lamp(x, z * q)
    return k.node("prospect-park-boathouse", reach=4.0, floor=0.55)


# ---------------------------------------------------------------- the Soldiers' and Sailors' Monument


def corinthian(k, m, F, y0, y1, r, flutes=16):
    """A tall fluted column on a round foot, its head two rows of leaves under a hollow-sided slab. F: its middle, facing out."""
    h, b = r * 2.35, r * 1.0
    spot = lambda a, q, v: F(math.cos(a) * q, v, math.sin(a) * q)  # noqa: E731
    k.box(m, (r * 2.9, b * 0.4, r * 2.9), (0, y0, 0), F)
    k.grid(m, [[spot(TAU * j / 16, q, y0 + v) for j in range(16)] for q, v in ((r * 1.4, b * 0.4), (r * 1.42, b * 0.6), (r * 1.18, b * 0.74), (r * 1.25, b * 0.9), (r * 1.02, b))], True, 40)
    n = flutes * 2
    k.grid(m, [[spot(TAU * j / n, q * (1.0 if j % 2 else 0.9), v) for j in range(n)] for q, v in ((r, y0 + b), (r * 0.99, mix(y0, y1, 0.4)), (r * 0.86, y1 - h))], True, 25)
    n = 24
    rows = []
    for v, q, d in ((0, 0.86, 0), (0.06, 1.0, 0), (0.1, 0.88, 0.02), (0.36, 1.16, 0.2), (0.38, 0.92, 0.06), (0.66, 1.3, 0.24), (0.68, 0.98, 0.05), (0.88, 1.42, 0.16)):
        rows.append([spot(TAU * j / n, r * (q + d * math.cos(TAU * j / n * 8)), y1 - h + h * v) for j in range(n)])
    k.grid(m, rows, True, 30)
    slab = []
    for j in range(8):
        a = TAU * (j + 0.5) / 8 + TAU / 16
        slab.append((a, r * (1.95 if j % 2 else 1.42)))
    slab = [(TAU * j / 8 + TAU / 8, r * (1.95 if j % 2 == 0 else 1.36)) for j in range(8)]
    k.grid(m, [[spot(a, q, y1 - h * 0.12) for a, q in slab], [spot(a, q, y1) for a, q in slab]], True, 20)
    k.poly(m, *[spot(a, q, y1 - h * 0.12) for a, q in slab])


def eagle(k, m, F, foot, s=1.0):
    """A stone eagle with its wings half spread, facing out."""
    P = lambda a, v, d: F(a * s, foot + v * s, d * s)  # noqa: E731
    k.pipe(m, [P(0, 0, 0.0), P(0, 0.35, 0.08), P(0, 0.8, 0.12), P(0, 1.02, 0.1)], [0.16 * s, 0.27 * s, 0.2 * s, 0.13 * s], 7)
    k.pipe(m, [P(0, 1.08, 0.1), P(0, 1.1, 0.26), P(0, 1.02, 0.36)], [0.12 * s, 0.1 * s, 0.02 * s], 6)
    for e in (-1, 1):
        out = [(0.1, 0.72), (0.5, 1.05), (0.95, 1.0), (1.2, 0.72), (1.08, 0.42), (0.8, 0.22), (0.45, 0.12), (0.12, 0.2)]
        k.poly(m, *[P(e * a, v, 0.1 - a * 0.05) for a, v in out])
        k.grid(m, [[P(e * a, v, 0.1 - a * 0.05) for a, v in out + out[:1]], [P(e * a, v, -0.08 - a * 0.05) for a, v in out + out[:1]]], angle=20)


def soldiers_sailors_monument():
    # The Civil War memorial of 1902 over the Hudson at 89th Street: a round white marble temple, thirty metres tall. Terraces
    # of granite, a drum of deep-cut courses with one door, twelve fluted Corinthian columns round an inner tower, a cornice, a
    # ring of eagles and garlands and a low roof with a finial. Before it (+x, south-west along the Drive) broad steps, two
    # pedestals with the battles' names, old cannon and the flag.
    k = Kit()
    stone, cut, trim = mat("ss_stone", 0xDDD3C1, 0.85), mat("ss_white", 0xD9CEBB, 0.88), mat("ss_trim", 0xE6DDCC, 0.82)
    granite, joint, pave = mat("ss_base", 0xBDB7AB, 0.92), mat("ss_joint", 0x8F8676, 0.95), mat("ss_floor", 0xAFA596, 0.95)
    bronze, dark, iron, wood = mat("ss_bronze", 0x4B4A3B, 0.5, 0.5), mat("ss_dark", 0x26231F, 0.9), mat("ss_iron", 0x2B2F2E, 0.55, 0.5), mat("ss_wood", 0x5A5A50, 0.85)
    y = lambda v: g + v  # noqa: E731
    # The ground: the plaza's pavers, and round terraces cut by the steps up to the door.
    k.poly(pave, *[(x, y(0.06), z) for x, z in ((14, -10.5), (43, -10.0), (43, 9.4), (14, 10.5))])
    k.turned(granite, [(14.8, y(-1.0)), (14.8, y(0.95)), (15.0, y(0.98)), (15.0, y(1.15)), (11.4, y(1.15))], 48, angle=30)
    k.turned(granite, [(11.4, y(1.15)), (11.4, y(1.5)), (10.9, y(1.5)), (10.9, y(1.85)), (10.4, y(1.85)), (10.4, y(2.2)), (9.2, y(2.2))], 48, angle=30)
    G = Frame((0, 0, 0), (0, 1), (1, 0))
    n = 8
    for i in range(n):                           # (Broad steps from the plaza, between low walls with a block at each end.)
        d = 18.2 - i * 0.42
        k.box(granite, (11.0, 1.15 * (i + 1) / n + 1.0, 5.6 - i * 0.42 + 0.02), (0, y(-1.0), (d + 12.6) / 2), G)
    for e in (-1, 1):
        k.box(granite, (0.9, 2.1, 6.4), (e * 5.95, y(-1.0), 15.6), G)
        k.box(trim, (1.1, 0.2, 6.6), (e * 5.95, y(1.1), 15.6), G)
        k.box(granite, (1.8, 2.9, 1.8), (e * 5.95, y(-1.0), 18.6), G)
        k.box(trim, (2.0, 0.26, 2.0), (e * 5.95, y(1.9), 18.6), G)
    # A balustrade round the terrace, open at the steps and behind.
    for i in range(20):
        a = math.radians(26 + 308 * (i + 0.5) / 20)
        half = 14.4 * math.radians(308 / 20) / 2
        if abs(math.degrees(a) - 180) < 12:
            continue
        railing(k, trim, around(a, 14.4), -half, half, y(1.15), 0.95, 0.5, 9)
    # The drum: a plinth, seven courses with deep joints between them, and its cornice.
    k.turned(stone, [(8.3, y(2.2)), (8.3, y(2.75)), (8.05, y(2.85)), (7.75, y(3.2)), (7.35, y(3.3))], 48, angle=30)
    base, tall, m_ = 3.3, 5.6, 7
    door = math.asin(1.75 / 7.0)
    arc = lambda r, v, lo, hi, n: [(r * math.cos(mix(lo, hi, j / n)), y(v), r * math.sin(mix(lo, hi, j / n))) for j in range(n + 1)]  # noqa: E731
    for i in range(m_):
        v0, v1 = base + tall * i / m_, base + tall * (i + 1) / m_
        r = 7.2 - 0.06 * i
        prof = [(r - 0.16, v0), (r - 0.16, v0 + 0.1), (r - 0.03, v0 + 0.13), (r, v0 + 0.19), (r, v1 - 0.06), (r - 0.03, v1), (r - 0.16, v1)]
        lo, hi = (door, TAU - door) if v0 < 6.6 else (0, TAU)
        k.grid(cut, [arc(q, v, lo, hi, 48) for q, v in prof], angle=25)
    k.turned(trim, [(7.0, y(8.9)), (7.0, y(9.1)), (7.25, y(9.15)), (7.3, y(9.4)), (7.75, y(9.55)), (7.85, y(9.8)), (6.9, y(9.95)), (6.6, y(9.95)), (6.6, y(10.4)), (6.3, y(10.4)), (6.3, y(10.8)), (3.4, y(10.8))], 48, angle=30)
    for i in range(48):
        k.box(trim, (0.34, 0.22, 0.4), (0, y(9.33), 0.05), around(TAU * i / 48, 7.35))
    # The door: a deep stone frame, a cornice with an eagle on it, bronze leaves with a grille over them.
    D = Frame((6.75, 0, 0), (0, 1), (1, 0))
    k.box(stone, (3.6, 6.1, 1.0), (0, y(3.0), -0.6), D)
    for e in (-1, 1):
        k.box(trim, (0.55, 4.7, 0.75), (e * 1.35, y(2.2), 0.35), D)
        k.box(trim, (0.5, 0.8, 0.6), (e * 1.35, y(6.6), 0.5), D)
    k.box(trim, (3.25, 0.6, 0.75), (0, y(6.3), 0.35), D)
    k.cornice(trim, D, -1.9, 1.9, [(0, y(6.9)), (0.8, y(6.95)), (0.95, y(7.2)), (1.35, y(7.35)), (1.4, y(7.6)), (0, y(7.75))])
    k.box(dark, (2.2, 4.1, 0.1), (0, y(2.2), 0.1), D)
    for e in (-1, 1):
        k.box(bronze, (0.98, 3.1, 0.12), (e * 0.52, y(2.2), 0.16), D)
        for v in (0.25, 1.2, 2.15):
            k.box(dark, (0.66, 0.7, 0.03), (e * 0.52, y(2.2 + v), 0.225), D)
    for i in range(7):
        k.box(bronze, (0.06, 0.85, 0.06), (-0.9 + 0.3 * i, y(5.4), 0.17), D)
    for i in range(3):
        k.box(granite, (3.4, 0.36 * (i + 1) / 3 + 0.02, 1.6 - 0.4 * i), (0, y(1.85), 1.9 - 0.2 * i), D)
    eagle(k, trim, Frame((7.7, 0, 0), (0, 1), (1, 0)), y(7.7), 1.15)
    # The inner tower: smooth courses, narrow windows high up between the columns.
    foot, head_ = 10.8, 21.6
    k.turned(cut, [(3.75, y(foot)), (3.75, y(foot + 0.6)), (3.5, y(foot + 0.7))] + [(3.5, y(foot + 0.7)), (3.42, y(head_))], 36, angle=30)
    for i in range(1, 18):
        v = foot + 0.6 + i * 0.6
        k.turned(joint, [(3.515, y(v)), (3.515, y(v + 0.04))], 36)
    for i in range(12):
        a = TAU * (i + 0.5) / 12
        F = around(a, 3.5)
        if i % 2 == 0:
            k.box(trim, (0.95, 2.9, 0.12), (0, y(17.4), 0), F)
            k.box(dark, (0.6, 2.4, 0.14), (0, y(17.6), 0.02), F)
        corinthian(k, stone, around(TAU * i / 12 + TAU / 24, 5.15), y(foot), y(head_), 0.52)
    # What they carry: three courses, the frieze with its words, small blocks and a deep cornice.
    k.turned(trim, [(3.4, y(head_ + 0.02)), (4.65, y(head_)), (5.75, y(head_)), (5.75, y(head_ + 0.3)), (5.82, y(head_ + 0.32)), (5.82, y(head_ + 0.62)), (5.92, y(head_ + 0.68)), (5.8, y(head_ + 0.74)), (5.8, y(head_ + 1.55)), (5.98, y(head_ + 1.62)), (5.98, y(head_ + 1.86)), (6.75, y(head_ + 1.98)), (6.88, y(head_ + 2.4)), (5.9, y(head_ + 2.62))], 60, angle=28)
    for i in range(60):
        k.box(trim, (0.3, 0.24, 0.6), (0, y(head_ + 1.72), 0.2), around(TAU * i / 60, 6.0))
    words = "TO THE MEMORY OF THE BRAVE SOLDIERS AND SAILORS WHO SAVED THE UNION  "
    for i, c in enumerate(words):
        if c != " ":
            letters(k, joint, around(-TAU * (i - 31) / len(words), 5.8), c, 0, y(head_ + 0.9), 0.46, 0.05, None, 2)
    # The ring over it: eagles with garlands between them, then the low roof in overlapping courses and its finial.
    top = head_ + 2.62
    k.turned(stone, [(5.9, y(top)), (5.7, y(top + 0.1)), (5.55, y(top + 0.3)), (5.5, y(top + 1.75)), (5.75, y(top + 1.85)), (5.75, y(top + 2.05)), (5.4, y(top + 2.1))], 60, angle=28)
    for i in range(12):
        F = around(TAU * i / 12, 5.62)
        eagle(k, trim, F, y(top + 0.42), 1.02)
        a0, a1 = TAU * (i + 0.24) / 12, TAU * (i + 0.76) / 12
        k.pipe(trim, [(5.66 * math.cos(mix(a0, a1, j / 6)), y(top + 1.4 - 0.7 * math.sin(math.pi * j / 6)), 5.66 * math.sin(mix(a0, a1, j / 6))) for j in range(7)], 0.14, 6)
    roof = [(5.4, top + 2.1)]
    for i in range(7):
        a, b = 5.3 - i * 0.68, top + 2.15 + (1 - (1 - i / 7) ** 1.7) * 1.8
        roof += [(a, b), (a - 0.62, b + 0.2)]
    k.turned(cut, [(r, y(v)) for r, v in roof] + [(0.5, y(top + 4.0))], 48, angle=20)
    v = top + 4.0
    k.turned(trim, [(0.75, y(v - 0.1)), (0.75, y(v + 0.2)), (0.4, y(v + 0.35)), (0.34, y(v + 0.7)), (0.6, y(v + 0.95)), (0.62, y(v + 1.25)), (0.3, y(v + 1.5)), (0.12, y(v + 1.95)), (0.02, y(v + 2.0))], 12, angle=40)
    # The plaza: two pedestals with the battles' names cut in them, three old guns, benches and the flag.
    for e in (-1, 1):
        x, z = 24.5, e * 7.6
        k.box(granite, (2.7, 0.5, 2.7), (x, y(-0.1), z))
        lean = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        k.grid(stone, [[(x + a * h, y(v), z + b * h) for a, b in lean] for h, v in ((1.12, 0.4), (0.98, 3.5))], True, 20)
        k.band(trim, [(x + a * 0.98, z + b * 0.98) for a, b in lean], [(0, y(3.45)), (0.22, y(3.6)), (0.3, y(3.85)), (0.05, y(3.95))])
        k.box(stone, (1.9, 0.3, 1.9), (x, y(3.95), z))
        k.box(trim, (1.5, 0.3, 1.5), (x, y(4.25), z))
        for (dx, dz) in ((1, 0), (0, -e)):
            P = Frame((x + dx * 1.045, 0, z + dz * 1.045), (-dz, dx), (dx, dz))
            letters(k, joint, P, "ARMY" if e < 0 else "NAVY", 0, y(3.0), 0.3, 0.05, 1.0)
            for j in range(6):
                k.box(joint, (1.1 - 0.25 * (j % 3 == 1), 0.07, 0.03), (0, y(1.1 + j * 0.28), 0.0), P)
    for x, z, a in ((30.5, -7.4, 0.15), (30.5, 7.0, -0.15), (36.5, -7.2, 0.1)):
        c, s = math.cos(a), math.sin(a)
        F = Frame((x, 0, z), (-s, c), (c, s))
        P = lambda q, v, d: F(q, y(v), d)  # noqa: E731,B023
        k.pipe(iron, [P(0, 1.0, -1.5), P(0, 1.0, -1.3), P(0, 1.05, 0.1), P(0, 1.12, 1.35), P(0, 1.12, 1.48)], [0.13, 0.27, 0.24, 0.16, 0.2], 10)
        for q in (-0.36, 0.36):
            k.box(granite, (0.2, 0.75, 1.9), (q, y(0.05), -0.35), F)
    for x, z in ((27.5, -9.6), (34.0, 9.0), (39.5, 9.0), (39.5, -9.4)):
        k.box(wood, (2.4, 0.08, 0.5), (x, y(0.5), z))
        k.box(wood, (2.4, 0.4, 0.06), (x, y(0.62), z + (0.25 if z > 0 else -0.25)))
        for q in (-1.0, 1.0):
            k.box(iron, (0.08, 0.5, 0.5), (x + q, y(0.02), z))
    k.box(granite, (1.6, 0.8, 1.6), (35.0, y(0), 0))
    flown(k, (35.0, y(0.8), 0), 17.0, 3.6, 2.0, way=(0.4, 0.92), r=0.11)
    return k.node("soldiers-sailors-monument", reach=5.0, floor=0.5)
