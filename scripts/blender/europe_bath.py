"""Bath for City Drive, as europe.py: the Royal Crescent, the Circus, the Abbey, Pulteney Bridge with its weir, the Pump Room and the Roman Baths.
  python europe_bath.py OUT id...    ( x along the map's heading, z to the right of it; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import level, run  # noqa: E402
from europe_flanders import crocket, cube, lancet, wall  # noqa: E402
from europe_halls import clockface  # noqa: E402
from europe_neva import onto, spread  # noqa: E402
from europe_turin import order  # noqa: E402
from europe_york import buttress, crested, great, moulded  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from london import ledge, spike, upright  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import disc, facing, statue  # noqa: E402


# ------------------------------------------------------------------------ a Georgian terrace, along a line

class Terrace:
    """A row of houses along a line of points, each with which way its front looks; ( d, y ) = m out of the front, m up."""

    def __init__(self, pts, ways):
        self.pts, self.ways, self.n = pts, ways, len(pts) - 1

    def at(self, i, d, y):
        (x, z), (a, b) = self.pts[i], self.ways[i]
        return (x + a * d, y, z + b * d)

    def strip(self, k, m, profile, i0=0, i1=None, angle=20):
        k.grid(m, [[self.at(i, d, y) for d, y in profile] for i in range(i0, (self.n if i1 is None else i1) + 1)], angle=angle)

    def frame(self, i, j=None):
        """The flat front between two of the points, and half its width."""
        j = i + 1 if j is None else j
        (a, b), (c, d) = self.pts[i], self.pts[j]
        w = math.hypot(c - a, d - b)
        nx, nz = -(d - b) / w, (c - a) / w
        if nx * self.ways[i][0] + nz * self.ways[i][1] < 0:
            nx, nz = -nx, -nz
        return facing((a + c) / 2, (b + d) / 2, nx, nz), w / 2


def sash(k, white, pane, F, s, y, w, h, across=2, up=3, d=0.03, sill=None, f=0.09):
    """A Georgian window: its panes, its white frame and bars; ( s, y ) the middle of its foot, w half its width."""
    k.poly(pane, F(s - w, y, d), F(s + w, y, d), F(s + w, y + h, d), F(s - w, y + h, d))
    o = [(s - w, y), (s + w, y), (s + w, y + h), (s - w, y + h)]
    n = [(s - w + f, y + f), (s + w - f, y + f), (s + w - f, y + h - f), (s - w + f, y + h - f)]
    k.grid(white, [[F(*p, d + 0.03) for p in o], [F(*p, d + 0.03) for p in n]], True, 20)
    t = 0.028
    for i in range(1, across + 1):
        q = mix(s - w, s + w, i / (across + 1))
        k.poly(white, F(q - t, y, d + 0.02), F(q + t, y, d + 0.02), F(q + t, y + h, d + 0.02), F(q - t, y + h, d + 0.02))
    for i in range(1, up + 1):
        q, b = y + h * i / (up + 1), t * (1.9 if i * 2 == up + 1 else 1)
        k.poly(white, F(s - w, q - b, d + 0.02), F(s + w, q - b, d + 0.02), F(s + w, q + b, d + 0.02), F(s - w, q + b, d + 0.02))
    if sill:
        ledge(k, sill, F, s - w - 0.12, s + w + 0.12, y - 0.16, 0.16, 0, 0.18)


def door(k, leaf, white, pane, F, s, w=0.62, h=2.35, y=0.15, light=0.5):
    k.poly(leaf, F(s - w, y, 0.05), F(s + w, y, 0.05), F(s + w, y + h, 0.05), F(s - w, y + h, 0.05))
    for a, b, c, e in ((-0.72, -0.12, 0.08, 0.42), (0.12, 0.72, 0.08, 0.42), (-0.72, -0.12, 0.5, 0.92), (0.12, 0.72, 0.5, 0.92)):
        k.poly(white, F(s + a * w, y + c * h, 0.065), F(s + b * w, y + c * h, 0.065), F(s + b * w, y + e * h, 0.065), F(s + a * w, y + e * h, 0.065))
    if light:
        k.poly(pane, F(s - w, y + h + 0.08, 0.05), F(s + w, y + h + 0.08, 0.05), F(s + w, y + h + light, 0.05), F(s - w, y + h + light, 0.05))
    ledge(k, white, F, s - w - 0.05, s + w + 0.05, y + h, 0.09, 0, 0.1)


def half_column(k, m, F, s, y0, y1, r, d=0.0, kind="ionic", sides=4, fine=True):
    """A column half sunk in a wall: foot, shaft, and a Doric, Ionic or Corinthian head."""
    q = lambda w, y: [F(s - math.cos(math.pi * i / sides) * w, y, d + math.sin(math.pi * i / sides) * w) for i in range(sides + 1)]  # noqa: E731
    top = r * {"doric": 0.8, "ionic": 0.85, "corinth": 2.1}[kind]
    rows = [q(r * 1.3, y0), q(r * 1.3, y0 + r * 0.45), q(r, y0 + r * 0.7), q(r * 0.97, mix(y0, y1, 0.4)), q(r * 0.86, y1 - top)]
    if kind == "corinth":
        rows += [q(r * 1.08, y1 - top * 0.62), q(r * 0.98, y1 - top * 0.56), q(r * 1.3, y1 - top * 0.14)]
    elif kind == "doric":
        rows += [q(r * 1.2, y1 - top * 0.45)]
    if not fine:
        rows = [rows[0]] + rows[2:3] + rows[4:]
    k.grid(m, rows, angle=50)
    if kind == "ionic" and not fine:
        ledge(k, m, F, s - r * 1.45, s + r * 1.45, y1 - r * 0.85, r * 0.5, d, d + r * 1.12)
    elif kind == "ionic":
        for e in (-1, 1):
            k.poly(m, *[F(s + e * r * 1.02 + math.cos(TAU * i / 7) * r * 0.42, y1 - r * 0.68 + math.sin(TAU * i / 7) * r * 0.42, d + r * 1.12) for i in range(7)])
        k.box(m, (r * 2.6, r * 0.34, r * 1.2), (s, y1 - r * 0.72, d + r * 0.52), F)
    ledge(k, m, F, s - r * 1.3, s + r * 1.3, y1 - r * 0.34, r * 0.34, d, d + r * 1.28)


def stack(k, stone, cap, pot, F, y0, y1, d0, d1, w=1.0, pots=5, s=0.0):
    """A chimney stack on a party wall, its long side running back from the front."""
    c = (d0 + d1) / 2
    k.box(stone, (w, y1 - y0, d1 - d0), (s, y0, c), F)
    k.box(cap, (w * 1.28, 0.26, d1 - d0 + 0.3), (s, y1 - 0.5, c), F)
    k.box(cap, (w * 1.2, 0.2, d1 - d0 + 0.2), (s, y1, c), F)
    for i in range(pots):
        k.box(pot, (0.34, 0.8 + 0.16 * (i % 2), 0.34), (s, y1 + 0.2, mix(d0, d1, (i + 0.5) / pots)), F, 0.78)


def railing(k, iron, F, a, b, d, y=0.0, h=1.15, step=0.42):
    """Black spear railings: each bar two triangles."""
    n = max(1, round((b - a) / step))
    for q in (0.16, h - 0.16):
        k.poly(iron, F(a, y + q, d), F(b, y + q, d), F(b, y + q + 0.05, d), F(a, y + q + 0.05, d))
    for i in range(n + 1):
        s = mix(a, b, i / n)
        k.poly(iron, F(s - 0.022, y, d), F(s + 0.022, y, d), F(s + 0.022, y + h * 0.93, d), F(s, y + h, d), F(s - 0.022, y + h * 0.93, d))


def bath_stone():
    return mat("ba_stone", 0xD2B47F, 0.92), mat("ba_trim", 0xDFC695, 0.9), mat("ba_old", 0xB59B70, 0.95)


# The Royal Crescent's front as the map has it, house by house from the west: m east and north of 51.3867755, -2.3680749.
CRESCENT = [(-100.8, 25.5), (-97.5, 35.6), (-94.5, 43.0), (-90.8, 49.4), (-85.5, 54.9), (-80.0, 60.1), (-74.0, 64.2), (-67.3, 67.2), (-59.9, 69.8), (-52.0, 71.3), (-44.6, 72.4), (-37.1, 73.2), (-30.1, 73.6),
            (-22.3, 72.8), (-12.2, 71.7), (0.1, 68.7), (9.0, 65.4), (17.6, 61.3), (24.3, 57.5), (31.4, 53.4), (36.9, 49.0), (42.9, 43.8), (48.8, 38.6), (52.9, 32.2), (56.3, 25.5), (59.3, 18.8), (60.8, 11.4), (61.9, 3.9), (61.9, -4.2), (60.8, -11.3), (58.2, -19.9)]


def crescent():
    # heading 195.94: x out over the lawn, along the crescent's own middle line. Thirty houses of 1767-75 in one great curve.
    k = Kit()
    rnd = random.Random(1767)
    stone, trim, old = bath_stone()
    white, pane = mat("ba_white", 0xF1EEE4, 0.6), mat("ba_pane", 0x3B4750, 0.15, 0.2)
    slate = [mat("ba_slate", 0x5D6168, 0.7), mat("ba_slate2", 0x6B6A70, 0.72)]
    lead, pot, iron = mat("ba_lead", 0x84878A, 0.6), mat("ba_pot", 0xC08A5C, 0.9), mat("ba_iron", 0x1B1D1F, 0.6)
    leaf = [white, white, mat("ba_door", 0x2F3B36, 0.5)]
    h = math.radians(195.94)
    e0, n0 = (CRESCENT[0][0] + CRESCENT[-1][0]) / 2, (CRESCENT[0][1] + CRESCENT[-1][1]) / 2
    pts = [((e - e0) * math.sin(h) + (n - n0) * math.cos(h), (e - e0) * math.cos(h) - (n - n0) * math.sin(h)) for e, n in CRESCENT]
    ways = []
    for i in range(len(pts)):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        w = math.dist(a, b)
        nx, nz = -(b[1] - a[1]) / w, (b[0] - a[0]) / w
        if nx * -pts[i][0] + nz * -pts[i][1] < 0:
            nx, nz = -nx, -nz
        ways.append((nx, nz))
    ways[0], ways[-1] = (0.0, -1.0), (0.0, 1.0)
    T = Terrace(pts, ways)
    G, U, E, B = 4.5, 4.95, 13.3, 14.9  # the ground floor's top, the columns' foot and head, the cornice's top
    D = 15.0
    # What runs from end to end.
    T.strip(k, trim, [(0, G - 0.1), (0.2, G), (0.62, G + 0.05), (0.62, U - 0.12), (0.5, U), (0, U)])
    T.strip(k, trim, [(0.0, E), (0.36, E), (0.4, E + 0.42), (0.36, E + 0.46), (0.36, E + 0.86), (0.6, E + 1.0), (1.05, E + 1.12), (1.1, B - 0.14), (1.16, B), (0, B)])
    T.strip(k, trim, [(0.55, B + 0.96), (0.62, B + 1.0), (0.62, B + 1.18), (0.1, B + 1.18), (0.1, B + 0.96)])
    T.strip(k, trim, [(0.58, B), (0.58, B + 0.2), (0.14, B + 0.2)])
    T.strip(k, lead, [(0.14, B + 0.05), (-1.2, B + 0.05)])
    for i in range(T.n):
        T.strip(k, slate[rnd.random() < 0.35], [(-1.2, B), (-2.6, B + 1.5), (-4.6, B + 3.1), (-7.4, B + 3.6), (-10.4, B + 3.1), (-D - 0.2, B - 0.5)], i, i + 1, 40)
    for y0, y1 in ((-1.4, 2.0), (2.0, 5.0), (5.0, 8.0), (8.0, 11.0), (11.0, B - 0.6)):
        T.strip(k, old, [(-D, y0), (-D, y1)])
    for i in range(T.n):
        F, half = T.frame(i)
        wall(k, stone, F, -half, half, -1.4, B, 0, 2.6)
        many = max(3, round(half * 2 / 2.75))
        bay = half * 2 / many
        at = rnd.choice((0, 1, 1, 2))
        for j in range(many):
            s = -half + bay * (j + 0.5)
            half_column(k, trim, F, -half + bay * j, U, E, 0.44, 0.1)
            if j == at:
                door(k, rnd.choice(leaf), white, pane, F, s)
                k.box(old, (1.5, 0.16, 2.6), (s, 0, 1.3), F)
            else:
                sash(k, white, pane, F, s, 1.0, 0.56, 2.45, 2, 3, sill=trim)
            sash(k, white, pane, F, s, U + 0.35, 0.6, 3.3, 2, 5, sill=trim)
            sash(k, white, pane, F, s, U + 5.2, 0.58, 2.0, 2, 3, sill=trim)
            k.box(trim, (0.55, 0.98, 0.5), (-half + bay * j, B + 0.18, 0.36), F)
            for q in spread(s - bay / 2 + 0.42, s + bay / 2 - 0.42, 0.33):
                upright(k, trim, F, q, B + 0.18, B + 0.98, 0.15, 0.28, 0.44)
        for s in ((-half * 0.45, half * 0.45) if i % 3 else (0,)):
            k.box(lead, (1.35, 1.75, 2.4), (s, B + 0.55, -2.9), F)
            sash(k, white, pane, F, s, B + 0.75, 0.52, 1.3, 1, 1, -1.67)
        lo, hi = -half + bay * at + bay / 2 - 0.75, -half + bay * at + bay / 2 + 0.75
        for a, b in ((-half, lo), (hi, half)):
            railing(k, iron, F, a, b, 3.1)
        for s in (lo, hi):
            Q = facing(*[F(s, 0, 1.55)[q] for q in (0, 2)], *[F(1, 0, 0)[q] - F(0, 0, 0)[q] for q in (0, 2)])
            railing(k, iron, Q, -1.55, 1.55, 0.0, 0.1, 1.0)
        for j in range(many):
            for y, t in ((1.0, 2.0), (5.2, 2.4), (9.6, 1.8)):
                q = -half + bay * (j + 0.5)
                k.poly(pane, F(q - 0.55, y, -D - 0.05), F(q + 0.55, y, -D - 0.05), F(q + 0.55, y + t, -D - 0.05), F(q - 0.55, y + t, -D - 0.05))
    for i in range(1, T.n):
        F = facing(*pts[i], *ways[i])
        stack(k, old, trim, pot, F, B, B + 5.2, -7.2, -3.0, 1.05, 6)
        stack(k, old, trim, pot, F, B - 0.6, B + 4.6, -13.4, -10.2, 0.95, 4)
    # Its two ends, each a front of its own looking over the lawn.
    for i, inner in ((0, 1), (T.n, T.n - 1)):
        a, b = T.at(i, 0, 0), T.at(i, -D, 0)
        F = facing((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 1, 0)
        half = D / 2
        wall(k, stone, F, -half, half, -1.4, B, 0, 2.6)
        k.poly(slate[0], *[F(s, y, 0) for s, y in ((-half, B), (half, B), (half * 0.4, B + 3.1), (0, B + 3.6), (-half * 0.4, B + 3.1))])
        for pro in ([(0, G - 0.1), (0.2, G), (0.62, G + 0.05), (0.62, U - 0.12), (0.5, U), (0, U)], [(0.0, E), (0.36, E), (0.4, E + 0.42), (0.36, E + 0.46), (0.36, E + 0.86), (0.6, E + 1.0), (1.05, E + 1.12), (1.1, B - 0.14), (1.16, B), (0, B)],
                    [(0.55, B + 0.96), (0.62, B + 1.0), (0.62, B + 1.18), (0.1, B + 1.18), (0.1, B + 0.96)], [(0.58, B), (0.58, B + 0.2), (0.14, B + 0.2)]):
            k.cornice(trim, F, -half - 0.6, half + 0.6, pro)
        for s in (-half + 0.45, -half + 1.75, -3.75, -1.25, 1.25, 3.75, half - 1.75, half - 0.45):
            half_column(k, trim, F, s, U, E, 0.44, 0.1)
            k.box(trim, (0.55, 0.98, 0.5), (s, B + 0.18, 0.36), F)
        for s in spread(-half + 0.8, half - 0.8, 0.34):
            upright(k, trim, F, s, B + 0.18, B + 0.98, 0.15, 0.28, 0.44)
        for s in (-5.0, -2.5, 0, 2.5, 5.0):
            if s:
                sash(k, white, pane, F, s, 1.0, 0.56, 2.45, 2, 3, sill=trim)
            sash(k, white, pane, F, s, U + 0.35, 0.6, 3.3, 2, 5, sill=trim)
            sash(k, white, pane, F, s, U + 5.2, 0.58, 2.0, 2, 3, sill=trim)
        door(k, leaf[2], white, pane, F, 0, 0.8, 2.7)
        for e in (-1, 1):
            half_column(k, trim, F, e * 1.15, 0.1, 3.4, 0.2, 0.05, "doric")
        ledge(k, trim, F, -1.5, 1.5, 3.4, 0.35, 0, 0.7)
        stack(k, old, trim, pot, facing(*[F(0, 0, -1.0)[q] for q in (0, 2)], 0, 1), B, B + 5.0, -2.2, 2.2, 1.05, 6)
    return k.node("royal-crescent", 5.0, 0.45, 12, broad=True)


def circus():
    # heading 0: x north, z east. Three curved terraces of 1754-68 round a green, three orders of twin columns one over the other, acorns along the top.
    k = Kit()
    rnd = random.Random(1754)
    stone, trim, old = bath_stone()
    white, pane = mat("ba_white", 0xF1EEE4, 0.6), mat("ba_pane", 0x3B4750, 0.15, 0.2)
    slate = [mat("ba_slate", 0x5D6168, 0.7), mat("ba_slate2", 0x6B6A70, 0.72)]
    lead, pot, iron = mat("ba_lead", 0x84878A, 0.6), mat("ba_pot", 0xC08A5C, 0.9), mat("ba_iron", 0x1B1D1F, 0.6)
    leaf = [white, white, mat("ba_door", 0x2F3B36, 0.5), mat("ba_door2", 0x5B2A2A, 0.5)]
    R, D, B = 48.0, 13.8, 13.0
    floors = ((0.0, 4.35, "doric"), (4.35, 8.8, "ionic"), (8.8, B, "corinth"))
    for a0, a1, houses in ((186.4, 280.0, 12), (320.0, 399.4, 10), (50.6, 141.0, 11)):
        n = houses * 3
        turn = [math.radians(mix(a0, a1, i / n)) for i in range(n + 1)]
        T = Terrace([(R * math.cos(t), R * math.sin(t)) for t in turn], [(-math.cos(t), -math.sin(t)) for t in turn])
        for y0, y1 in ((-1.6, 1.4), (1.4, 4.3), (4.3, 6.6), (6.6, 8.8), (8.8, 11), (11, B)):
            T.strip(k, stone, [(0, y0), (0, y1)])
        for j, (y0, y1, kind) in enumerate(floors):
            T.strip(k, trim, [(0, y1 - 0.86), (0.34, y1 - 0.86), (0.34, y1 - 0.34), (0.5, y1 - 0.28), (0.8, y1 - 0.2), (0.86, y1), (0.3, y1 + 0.06), (0.3, y1 + 0.26), (0, y1 + 0.26)] if j < 2 else
                    [(0, y1 - 0.86), (0.34, y1 - 0.86), (0.34, y1 - 0.4), (0.5, y1 - 0.32), (0.9, y1 - 0.18), (0.98, y1), (0.4, y1 + 0.04), (0.4, y1 + 1.15), (0.5, y1 + 1.2), (0.5, y1 + 1.36), (-0.1, y1 + 1.36), (-0.1, y1 + 0.1), (-1.1, y1 + 0.1)])
        for y0, y1 in ((-1.6, 2), (2, 5), (5, 8), (8, 11), (11, B)):
            T.strip(k, old, [(-D, y0), (-D, y1)])
        for q in range(houses):
            T.strip(k, slate[rnd.random() < 0.35], [(-1.1, B), (-2.6, B + 1.6), (-4.8, B + 3.2), (-7.0, B + 3.6), (-9.6, B + 3.1), (-D - 0.2, B - 0.4)], q * 3, q * 3 + 3, 40)
        for i in range(n):
            F, half = T.frame(i)
            for j, (y0, y1, kind) in enumerate(floors):
                foot = y0 + (0.26 if j else 0.12)
                for e in (0.27, 0.77):
                    half_column(k, trim, F, -half + e, foot, y1 - 0.86, 0.215, 0.08, kind, 3, False)
            if i == n - 1:
                for j, (y0, y1, kind) in enumerate(floors):
                    half_column(k, trim, F, half - 0.27, y0 + (0.26 if j else 0.12), y1 - 0.86, 0.215, 0.08, kind, 3, False)
            s = 0.5
            if i % 3 == 1 or (i % 3 == 0 and i % 2):
                if i % 3 == 1:
                    door(k, rnd.choice(leaf), white, pane, F, s, 0.55, 2.2)
                    k.box(old, (1.3, 0.14, 2.6), (s, 0, 1.3), F)
                else:
                    sash(k, white, pane, F, s, 0.9, 0.5, 2.1, 2, 3)
            else:
                sash(k, white, pane, F, s, 0.9, 0.5, 2.1, 2, 3)
            sash(k, white, pane, F, s, 4.85, 0.52, 2.55, 2, 3)
            sash(k, white, pane, F, s, 9.5, 0.5, 1.75, 2, 3)
            # The little white iron balconies under the first floor's windows.
            if rnd.random() < 0.8:
                for a, b, c, d in ((-0.62, 4.75, 0.62, 4.8), (-0.62, 5.5, 0.62, 5.55)):
                    k.poly(white, F(s + a, b, 0.3), F(s + c, b, 0.3), F(s + c, d, 0.3), F(s + a, d, 0.3))
                for p in range(4):
                    c = s - 0.62 + 0.31 * (p + 0.5)
                    for e in (-1, 1):
                        k.poly(white, F(c - e * 0.155 - 0.018, 4.78, 0.3), F(c - e * 0.155 + 0.018, 4.78, 0.3), F(c + e * 0.155 + 0.018, 5.52, 0.3), F(c + e * 0.155 - 0.018, 5.52, 0.3))
            # The parapet's ovals, an acorn over each pair of columns.
            k.poly(pane, *[F(s + math.cos(TAU * p / 8) * 0.42, B + 0.62 + math.sin(TAU * p / 8) * 0.24, 0.43) for p in range(8)])
            x, _, z = F(-half + 0.5, 0, 0.2)
            k.box(trim, (0.5, 0.18, 0.5), (-half + 0.5, B + 1.36, 0.2), F)
            k.turned(old, [(0.13, B + 1.54), (0.27, B + 1.72), (0.3, B + 1.95), (0.3, B + 2.02), (0.24, B + 2.06), (0.2, B + 2.3), (0.02, B + 2.52)], 6, (x, 0, z), angle=50)
            if i % 3 != 1:
                railing(k, iron, F, -half, half, 3.0, step=0.55)
            else:
                for a, b in ((-half, s - 0.68), (s + 0.68, half)):
                    railing(k, iron, F, a, b, 3.0, step=0.55)
            if i % 3 != 2:
                sash(k, white, pane, F, s, B + 0.85, 0.42, 1.1, 1, 1, -1.35)
                k.box(lead, (1.1, 1.5, 2.2), (s, B + 0.7, -2.5), F)
            for y, t in ((1.0, 1.8), (5.0, 2.1), (9.4, 1.6)):
                k.poly(pane, F(-0.6, y, -D - 0.12), F(0.6, y, -D - 0.12), F(0.6, y + t, -D - 0.12), F(-0.6, y + t, -D - 0.12))
        for q in range(houses + 1):
            i = q * 3
            F = facing(*T.pts[i], *T.ways[i])
            e = 0.6 if q == 0 else -0.6 if q == houses else 0.0
            side = 1 if F(1, 0, 0)[0] * T.pts[min(n, i + 1)][0] + F(1, 0, 0)[2] * T.pts[min(n, i + 1)][1] >= 0 else -1
            nxt = T.pts[1] if q == 0 else T.pts[n - 1]
            if e:
                p1, p0 = F(1, 0, 0), F(-1, 0, 0)
                side = 1 if math.dist((p1[0], p1[2]), nxt) < math.dist((p0[0], p0[2]), nxt) else -1
                e = side * 0.55
            stack(k, old, trim, pot, F, B + 0.2, B + 5.2, -7.4, -3.0, 1.0, 6, e)
            stack(k, old, trim, pot, F, B - 0.4, B + 4.6, -12.4, -9.6, 0.9, 4, e)
        # The two end walls, on the streets that come in.
        for i, nxt in ((0, 1), (n, n - 1)):
            a, b = T.at(i, 0, 0), T.at(i, -D, 0)
            w = math.dist((a[0], a[2]), (b[0], b[2]))
            nx, nz = -(b[2] - a[2]) / w, (b[0] - a[0]) / w
            if nx * (T.pts[nxt][0] - a[0]) + nz * (T.pts[nxt][1] - a[2]) > 0:
                nx, nz = -nx, -nz
            F = facing((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, nx, nz)
            half = D / 2
            wall(k, stone, F, -half, half, -1.6, B, 0, 2.4)
            k.poly(stone, *[F(s, y, 0) for s, y in ((-half, B), (half, B), (half - 2.6, B + 1.6), (1.6, B + 3.4), (-1.6, B + 3.4), (-half + 2.6, B + 1.6))])
            for y in (4.35, 8.8, B):
                k.cornice(trim, F, -half, half, [(0, y - 0.4), (0.3, y - 0.3), (0.5, y - 0.12), (0.5, y), (0, y + 0.1)])
            for s in (-4.6, -1.6, 1.6, 4.6):
                for y, t in ((1.0, 2.1), (5.2, 2.3), (9.7, 1.6)):
                    sash(k, white, pane, F, s, y, 0.5, t, 2, 3, sill=trim)
    return k.node("bath-circus", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Abbey

def cluster(k, m, x, y, z, w, tall, turn=0.0):
    """The Abbey's corners: one tall pinnacle among four."""
    crocket(k, m, x, y, z, w * 0.42, tall, 4)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        k.box(m, (w * 0.3, tall * 0.36, w * 0.3), (x + a * w * 0.42, y, z + b * w * 0.42))
        k.box(m, (w * 0.34, tall * 0.4, w * 0.34), (x + a * w * 0.42, y + tall * 0.34, z + b * w * 0.42), None, 0.05)


def abbey():
    # heading 261.5: x out of the west front, z to the north. Of 1499, the last of the great Perpendicular churches: the ladders of angels up its front.
    k = Kit()
    rnd = random.Random(1499)
    stone, trim = mat("ab_stone", 0xCDB184, 0.93), mat("ab_trim", 0xDCC59A, 0.9)
    dark, lead, wood = mat("ab_glass", 0x35404A, 0.2, 0.2), mat("ab_lead", 0x7D8184, 0.65), mat("ab_wood", 0x4A3322, 0.75)
    louvre, face, gold = mat("ab_louvre", 0x5E574B, 0.9), mat("ab_face", 0xEDE8DA, 0.6), mat("ab_gold", 0xC9A24A, 0.4, 0.6)
    V, A, X0, X1 = 5.7, 14.2, -35.0, 32.6
    HA, HV = 10.6, 22.6
    nave, choir = spread(-1.6, 30.0, 6.3), spread(-34.4, -13.0, 7.1)
    for sg in (1, -1):
        FA, FV = facing(0, sg * A, 0, sg), facing(0, sg * V, 0, sg)
        S = lambda x: -sg * x  # noqa: E731,B023
        for bays, x0, x1 in ((nave, -1.6, X1), (choir, X0, -13.0)):
            s0, s1 = sorted((S(x0), S(x1)))
            wall(k, stone, FA, s0, s1, -1, HA, 0, 2.7)
            wall(k, stone, FV, s0, s1, HA - 0.5, HV, 0, 3)
            k.poly(lead, (x0, HA + 0.4, sg * A), (x1, HA + 0.4, sg * A), (x1, HA + 1.5, sg * V), (x0, HA + 1.5, sg * V))
            k.cornice(trim, FA, s0, s1, [(0, 0.0), (0.5, 0.0), (0.5, 0.9), (0.2, 1.3), (0, 1.3)])
            crested(k, trim, FA, s0, s1, HA, 1.5, 1.5)
            crested(k, trim, FV, s0, s1, HV, 1.7, 1.5)
            step = (bays[1] - bays[0]) / 2
            for x in bays:
                low = 5.2 if sg < 0 and bays is nave else 3.0
                moulded(k, trim, FA, S(x), low, 9.6, 2.05, w=0.3, proud=0.3)
                lancet(k, trim, dark, FA, S(x), low, 9.6, 2.05, 0.06, 0.12, 4, (6.6,) if low < 4 else ())
                moulded(k, trim, FV, S(x), 12.7, 21.7, 2.0, w=0.35, proud=0.35)
                great(k, trim, dark, FV, S(x), 12.7, 21.7, 2.0, 5, cross=(16.4,))
            for x in [bays[0] - step] + [b + step for b in bays]:
                if x > X1 - 1 or x < X0 - 1:
                    continue
                s = S(x)
                buttress(k, stone, FA, s, 1.0, [(-1, 6.2, 1.9), (5.4, HA + 1.2, 1.1)])
                k.box(stone, (1.0, 3.2, 1.0), (s, HA + 0.6, 0.35), FA)
                spike(k, trim, FA, s, HA + 3.6, 0.35, 0.72, 4.2)
                # The flying buttress: a straight prop with a bow beneath.
                top = [(A + 0.2, HA + 2.6), (V, HV - 1.7)]
                under = [(V, HV - 4.6), (mix(V, A, 0.35), HV - 6.9), (mix(V, A, 0.7), HV - 9.6), (A - 0.6, HA + 0.4)]
                k.grid(stone, [[(x + e, y, sg * z) for z, y in top + under] for e in (-0.34, 0.34)], True, 25)
                for e in (-0.34, 0.34):
                    q = [(x + e, y, sg * z) for z, y in top + under]
                    k.poly(stone, q[0], q[1], q[2], q[3])
                    k.poly(stone, q[0], q[3], q[4], q[5])
                upright(k, trim, FV, s, HA, HV + 0.4, 0.8, 0, 0.5)
                spike(k, trim, FV, s, HV + 1.0, 0.1, 0.66, 4.4)
    # The low row of vaults along the nave's south side.
    F = facing(14.4, -A - 3.4, 0, -1)
    wall(k, stone, F, -15.4, 15.4, -1, 4.0, 0, 2.6)
    crested(k, trim, F, -15.4, 15.4, 4.0, 1.1, 1.3)
    k.poly(lead, (-1.0, 4.1, -A), (29.8, 4.1, -A), (29.8, 4.1, -A - 3.4), (-1.0, 4.1, -A - 3.4))
    for x in (-1.0, 29.8):
        k.poly(stone, (x, -1, -A), (x, -1, -A - 3.4), (x, 4.1, -A - 3.4), (x, 4.1, -A))
    for s in spread(-15.2, 15.2, 3.1):
        lancet(k, trim, dark, F, s, 1.0, 3.6, 1.05, 0.05, 0.14, 2)
    # The roofs of the nave and choir.
    for x0, x1 in ((X0, -12.0), (-2.6, X1)):
        k.grid(lead, [[(mix(x0, x1, i / 5), y, z) for i in range(6)] for z, y in ((-V, HV + 0.3), (0, HV + 2.0), (V, HV + 0.3))], angle=20)
    # The transepts: a tall window at each end, a clock over the northern one.
    C, W = -7.3, 5.2
    for sg in (1, -1):
        F = facing(C, sg * 21.6, 0, sg)
        wall(k, stone, F, -W, W, -1, HV + 0.4, 0, 2.7)
        k.poly(stone, F(-W, HV + 0.4, 0), F(W, HV + 0.4, 0), F(0, HV + 3.0, 0))
        moulded(k, trim, F, 0, 3.2, 19.4, 2.5, w=0.45, proud=0.4)
        great(k, trim, dark, F, 0, 3.2, 19.4, 2.5, 5, cross=(6.6, 10.2, 13.8))
        for e in (-1, 1):
            a, b = (e * W, HV + 0.4), (0, HV + 3.0)
            k.grid(trim, [[F(*a, 0.35), F(*b, 0.35)], [F(a[0], a[1] + 0.9, 0.35), F(b[0], b[1] + 0.9, 0.35)], [F(a[0], a[1] + 0.9, -0.3), F(b[0], b[1] + 0.9, -0.3)]], angle=20)
            for t in (0.2, 0.4, 0.6, 0.8):
                k.box(trim, (0.5, 0.7, 0.5), (mix(a[0], 0, t), mix(a[1], b[1], t) + 0.85, 0.03), F)
            buttress(k, stone, F, e * (W - 0.7), 1.5, [(-1, 9.5, 2.0), (8.5, 18.0, 1.4), (17.0, HV + 0.6, 0.8)])
            x, _, z = F(e * (W - 0.7), 0, -0.2)
            cluster(k, trim, x, HV + 0.4, z, 1.9, 7.4)
        crocket(k, trim, C, HV + 3.4, sg * 21.6, 0.4, 2.6, 2)
        if sg > 0:
            clockface(k, face, trim, wood, F, 21.4, 1.0, 0.2)
        for ax in (-1, 1):
            Q = facing(C + ax * W, sg * (V + 21.6) / 2, ax, 0)
            half = (21.6 - V) / 2
            wall(k, stone, Q, -half, half, -1, HV + 0.4, 0, 2.7)
            crested(k, trim, Q, -half, half, HV + 0.4, 1.6, 1.5)
            out = sg * ax * (half - 3.9)
            for y0, y1 in ((3.0, 9.4), (12.2, 21.2)):
                moulded(k, trim, Q, out, y0, y1, 1.9, w=0.35, proud=0.3)
                great(k, trim, dark, Q, out, y0, y1, 1.9, 4, cross=(16.4,) if y0 > 9 else ())
            ledge(k, trim, Q, -half, half, 10.6, 0.4, 0, 0.4)
        k.grid(lead, [[(x, y, sg * z) for x, y in ((C - W, HV + 0.6), (C, HV + 2.8), (C + W, HV + 0.6))] for z in (V - 1, 13.5, 21.4)], angle=20)
    # The tower over the crossing, narrower one way than the other, a many-sided turret at each corner.
    TX, TZ, T0, T1 = 4.5, 5.5, HV - 0.5, 37.6
    for _, F, half in onto(C - TX, C + TX, -TZ, TZ):
        wall(k, stone, F, -half, half, T0, T1, 0, 2.6)
        for y in (24.8, 31.0, 37.2):
            ledge(k, trim, F, -half, half, y, 0.35, 0, 0.35)
        for y0, y1 in ((25.6, 30.5), (31.8, 36.7)):
            for s in (-1.65, 1.65):
                lancet(k, trim, louvre if y0 > 30 else stone, F, s, y0, y1, 1.02, 0.06, 0.2, 1, ((y0 + y1) / 2,))
            for s in (0, -half * 0.72, half * 0.72):
                upright(k, trim, F, s, y0 - 0.3, y1 + 0.3, 0.24, 0, 0.18)
        crested(k, trim, F, -half, half, T1, 1.9, 1.25)
        spike(k, trim, F, 0, T1 + 1.0, -0.1, 0.55, 3.6)
    for a in (-1, 1):
        for b in (-1, 1):
            x, z = C + a * TX, b * TZ
            k.turned(stone, [(1.15, y) for y in (T0, 25, 28, 31, 34, 37)] + [(1.15, 39.2)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            for y in (24.8, 31.0, 37.2, 40.8):
                k.turned(trim, [(1.12, y), (1.38, y + 0.08), (1.38, y + 0.3), (1.12, y + 0.42)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            k.turned(trim, [(1.12, 39.2), (1.12, 41.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
            crocket(k, trim, x, 41.0, z, 1.05, 6.8, 6)
    k.poly(lead, (C - TX, T1 + 0.2, -TZ), (C + TX, T1 + 0.2, -TZ), (C + TX, T1 + 0.2, TZ), (C - TX, T1 + 0.2, TZ))
    k.pipe(lead, [(C, T1, 0), (C, T1 + 13, 0)], 0.07, 4)
    # The east end: one great square window between two turrets.
    F = facing(X0, 0, -1, 0)
    wall(k, stone, F, -V, V, -1, HV + 0.4, 0, 2.7)
    k.poly(stone, F(-V, HV + 0.4, 0), F(V, HV + 0.4, 0), F(0, HV + 2.6, 0))
    k.poly(dark, F(-4, 4.2, 0.06), F(4, 4.2, 0.06), F(4, 20.4, 0.06), F(-4, 20.4, 0.06))
    for s in spread(-4.6, 4.6, 1.15):
        upright(k, trim, F, s, 4.2, 20.4, 0.16, 0, 0.2)
    for y in (4.0, 9.4, 14.8, 20.2):
        ledge(k, trim, F, -4.2, 4.2, y, 0.3, 0, 0.3)
    for e in (-1, 1):
        k.grid(trim, [[F(e * V, HV + 0.4, 0.3), F(0, HV + 2.6, 0.3)], [F(e * V, HV + 1.4, 0.3), F(0, HV + 3.6, 0.3)], [F(e * V, HV + 1.4, -0.3), F(0, HV + 3.6, -0.3)]], angle=20)
        x, _, z = F(e * V, 0, 0)
        k.turned(stone, [(1.3, y) for y in (-1, 3, 6, 9, 12, 15, 18, 21, 24, 26.4)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        k.turned(trim, [(1.28, 26.0), (1.55, 26.1), (1.55, 26.4), (1.0, 26.6)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        crocket(k, trim, x, 26.6, z, 1.0, 6.4, 6)
        Q = facing(X0, e * (V + A) / 2, -1, 0)
        w = (A - V) / 2
        wall(k, stone, Q, -w, w, -1, HA, 0, 2.7)
        crested(k, trim, Q, -w, w, HA, 1.5, 1.4)
        lancet(k, trim, dark, Q, 0, 3.0, 9.2, 1.9, 0.06, 0.2, 3, (6.4,))
        cluster(k, trim, X0 + 0.5, HA + 0.4, e * (A - 0.4), 1.4, 5.0)
    # The west front.
    F = facing(X1, 0, 1, 0)
    H = 24.6
    wall(k, stone, F, -5.4, 5.4, -1, H, 0, 2.7)
    k.poly(stone, F(-5.4, H, 0), F(5.4, H, 0), F(1.2, H + 2.0, 0), F(-1.2, H + 2.0, 0))
    moulded(k, trim, F, 0, 7.4, 22.4, 3.55, w=0.75, proud=0.75, n=8)
    great(k, trim, dark, F, 0, 7.4, 22.4, 3.55, 6, 0.1, (11.4, 15.2), 8)
    for e in (-1, 1):
        upright(k, trim, F, e * 1.18, 7.4, 17.4, 0.26, 0.1, 0.4)
        for i in range(4):
            a, b = mix(5.2, 1.1, i / 4), mix(5.2, 1.1, (i + 1) / 4)
            y = H + 0.1 + 0.5 * i
            lo, hi = sorted((e * a, e * b))
            crested(k, trim, F, lo, hi, y, 1.5, 0.95)
    k.box(trim, (1.5, 3.4, 0.9), (0, H + 0.4, 0.25), F)
    statue(k, trim, F(0, H + 0.6, 0.85), 2.5, 0, triangles=260)
    crocket(k, trim, *F(0, H + 3.8, 0.3), 0.5, 2.6, 3)
    # (The choir of angels over the window.)
    for y in (22.0, 23.2, 24.2):
        for s in spread(-4.9, 4.9, 0.95):
            if y < 22.4 + 0.8 * (1 - abs(s) / 3.6) * 2:
                continue
            k.box(trim, (0.3, 0.72, 0.24), (s, y, 0.12), F, 0.6)
            k.box(trim, (0.66, 0.34, 0.1), (s, y + 0.32, 0.08), F, 0.5)
    # The ladders, with their angels going up and down.
    for e in (-1, 1):
        s = e * 6.75
        k.box(stone, (2.7, H + 0.8, 2.3), (s, -1, 0.15), F)
        for q in range(8):
            wall(k, stone, F, s - 1.36, s + 1.36, q * 3 - 0.6, q * 3 + 2.4, 1.31, 1.4)
        for y in (6.4, 21.8, H - 0.6):
            k.box(trim, (3.1, 0.4, 2.8), (s, y, 0.2), F)
        x, _, z = F(s, 0, 0.1)
        k.turned(stone, [(1.42, y) for y in (H - 0.3, H + 1.6, H + 3.4, H + 5.0)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        for y in (H + 0.4, H + 2.6, H + 4.8):
            k.turned(trim, [(1.4, y), (1.7, y + 0.08), (1.7, y + 0.34), (1.4, y + 0.5)], 8, (x, 0, z), turn=TAU / 16, angle=20)
        crocket(k, trim, x, H + 5.2, z, 1.2, 5.0, 5)
        for a in (-0.42, 0.42):
            upright(k, trim, F, s + a, 7.6, 21.4, 0.14, 1.3, 1.5)
        for y in spread(7.8, 21.4, 0.62):
            ledge(k, trim, F, s - 0.4, s + 0.4, y, 0.12, 1.3, 1.44)
        for i, y in enumerate((8.6, 12.2, 15.4, 18.6)):
            statue(k, trim, F(s + 0.12 * (-1) ** i, y, 1.62), 2.0, math.pi if i % 2 else 0, True, triangles=240)
        k.box(trim, (1.2, 0.35, 0.9), (e * 3.55, 1.0, 0.35), F)
        statue(k, trim, F(e * 3.55, 1.35, 0.5), 2.3, 0, triangles=260)
        k.box(trim, (1.2, 0.9, 0.9), (e * 3.55, 4.1, 0.35), F, 0.5)
        # Its aisle: a window, a small door, a slope up to the turret, a cluster of pinnacles at the corner.
        w = (A - 8.0) / 2
        Q = facing(X1, e * (A + 8.0) / 2, 1, 0)
        wall(k, stone, Q, -w - 0.2, w, -1, HA, 0, 2.6)
        moulded(k, trim, Q, 0, 4.0, 9.0, 1.45, w=0.35, proud=0.35)
        lancet(k, trim, dark, Q, 0, 4.0, 9.0, 1.45, 0.06, 0.12, 3, (6.4,))
        lancet(k, trim, wood, Q, 0, 0.0, 2.5, 0.7, 0.06, 0.2, 0)
        ledge(k, trim, Q, -w, w, 3.1, 0.3, 0, 0.35)
        crested(k, trim, Q, -w, w, HA, 1.6, 1.1)
        k.box(stone, (2.2, HA + 2.4, 2.4), (e * (A + 0.3), -1, 0.0), F)
        for y in (3.1, HA):
            k.box(trim, (2.5, 0.35, 2.7), (e * (A + 0.3), y, 0.0), F)
        x, _, z = F(e * (A + 0.3), 0, 0)
        cluster(k, trim, x, HA + 1.4, z, 1.9, 6.4)
        k.grid(stone, [[(X1 + q, y, e * z) for z, y in ((A - 0.6, HA + 1.8), (8.0, HV - 2.2), (8.0, HV - 4.4), (A - 0.6, HA + 0.2))] for q in (-0.8, -0.1)], True, 20)
        for q in (-0.8, -0.1):
            k.poly(stone, *[(X1 + q, y, e * z) for z, y in ((A - 0.6, HA + 1.8), (8.0, HV - 2.2), (8.0, HV - 4.4), (A - 0.6, HA + 0.2))])
    # The door, in its square carved frame, and the balcony over it.
    k.poly(trim, F(-2.6, 0, 0.12), F(2.6, 0, 0.12), F(2.6, 6.0, 0.12), F(-2.6, 6.0, 0.12))
    moulded(k, stone, F, 0, 0, 4.7, 1.35, 0.14, 0.7, 0.5)
    lancet(k, trim, wood, F, 0, 0, 4.7, 1.35, 0.2, 0.1, 1)
    crested(k, trim, F, -5.2, 5.2, 6.1, 1.2, 0.8, 0.3)
    for i in range(3):
        k.box(stone, (6.4 - i * 0.8, 0.17, 2.6 - i * 0.7), (0, i * 0.17, 0.5), F)
    return k.node("bath-abbey", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ Pulteney Bridge

def pulteney():
    # heading 58.3: x along the bridge to Great Pulteney Street, z downstream. Robert Adam's of 1773, shops along both its sides; y from the water.
    k = Kit()
    rnd = random.Random(1773)
    stone, trim, old = mat("pu_stone", 0xC4AA7C, 0.94), mat("pu_trim", 0xD6BE90, 0.9), mat("pu_old", 0xA08A66, 0.96)
    white, pane = mat("ba_white", 0xF1EEE4, 0.6), mat("ba_pane", 0x3B4750, 0.15, 0.2)
    slate, lead, walk = mat("pu_slate", 0x62666B, 0.75), mat("pu_lead", 0x7C8285, 0.6), mat("pu_walk", 0x9B9284, 0.95)
    lit = mat("pu_lit", 0xF2D49A, 0.6, 0.0, 0xF2B860, 0.35)
    fronts = [mat(f"pu_front{i}", c, 0.6) for i, c in enumerate((0x2F4A63, 0xE9E4D6, 0x3C4F3A, 0x6A2F2B, 0x23282B, 0x7F8F86, 0xD8CDB4))]
    plaster = [mat(f"pu_plaster{i}", c, 0.95) for i, c in enumerate((0xC9C7BE, 0xB2ADA2, 0xDCD9CF, 0x9F9688))]
    foam, wet = mat("pu_foam", 0xEEF3F2, 0.5), mat("pu_wet", 0x5D6A62, 0.35, 0.1)
    R, OUT, IN = 23.0, 9.2, 4.9
    at = level(R, 7.5, 6.3, 6.3)
    xs = run(-R, R, 2.9)
    P = 7.35
    spans = [(-20.6, -P - 1.15), (-P + 1.15, P - 1.15), (P + 1.15, 20.6)]
    TOP = 12.9
    # Three round arches; the walls over them go up into the shops'.
    for a, b in spans:
        mid, half = (a + b) / 2, (b - a) / 2
        curve = [(mid - half * math.cos(math.pi * i / 16), 0.6 + 4.9 * math.sin(math.pi * i / 16)) for i in range(17)]
        for z0, z1 in ((-OUT, -3), (-3, 3), (3, OUT)):
            k.grid(old, [[(x, y, z) for x, y in curve] for z in (z0, z1)], angle=40)
        for sg in (-1, 1):
            z = sg * OUT
            k.grid(stone, [[(x, y, z) for x, y in curve], [(x, mix(y, 6.6, 0.5), z) for x, y in curve], [(x, 6.6, z) for x, y in curve]])
            ring = [(mid - (half + w) * math.cos(math.pi * i / 16), 0.6 + (4.9 + w) * math.sin(math.pi * i / 16)) for w in (0.55,) for i in range(17)]
            k.grid(trim, [[(x, y, z + sg * 0.02) for x, y in curve], [(x, y, z + sg * 0.16) for x, y in curve], [(x, y, z + sg * 0.16) for x, y in ring], [(x, y, z + sg * 0.0) for x, y in ring]], angle=30)
    for x0, x1 in ((-R, -20.6), (-P - 1.15, -P + 1.15), (P - 1.15, P + 1.15), (20.6, R)):
        for sg in (-1, 1):
            k.grid(stone, [[(x, y, sg * OUT) for y in (-3, 0.6, 3.6, 6.6)] for x in (x0, x1)])
        for x in (x0, x1):
            k.poly(old, (x, -3, -OUT), (x, -3, OUT), (x, 0.7, OUT), (x, 0.7, -OUT))
    for x in (-P, P):
        for sg in (-1, 1):
            # The piers' blunt noses, and the round panel over each.
            k.box(stone, (2.7, 5.2, 1.5), (x, -3, sg * (OUT + 0.6)))
            k.box(trim, (3.0, 0.3, 1.8), (x, 2.2, sg * (OUT + 0.6)))
            k.box(stone, (2.7, 1.2, 1.5), (x, 2.5, sg * (OUT + 0.6)), None, 0.3)
        F = facing(x, OUT, 0, 1)
        k.grid(trim, [disc(F, 0.62, 0.02, 0, 5.2, 12), disc(F, 0.62, 0.16, 0, 5.2, 12), disc(F, 0.44, 0.12, 0, 5.2, 12)], True, 30)
        k.poly(old, *disc(F, 0.45, 0.05, 0, 5.2, 12))
    # The pavements in front of the shops; the road between them is the game's.
    for sg in (-1, 1):
        k.grid(walk, [[(x, at(x) + 0.12, sg * 3.3) for x in xs], [(x, at(x) + 0.12, sg * (IN + 0.05)) for x in xs]])
        k.grid(trim, [[(x, at(x) - 0.3, sg * 3.3) for x in xs], [(x, at(x) + 0.12, sg * 3.3) for x in xs]])
    # The downstream front: one long low palace.
    F = facing(0, OUT, 0, 1)
    S = lambda x: -x  # noqa: E731
    wall(k, stone, F, -R, R, 6.6, TOP, 0, 2.4)
    k.cornice(trim, F, -R, R, [(0, 6.5), (0.22, 6.55), (0.3, 6.95), (0, 7.0)])
    k.cornice(trim, F, -R, R, [(0, 7.9), (0.14, 7.92), (0.14, 8.12), (0, 8.15)])
    k.cornice(trim, F, -R, R, [(0, 11.2), (0.12, 11.25), (0.16, 11.5), (0, 11.55)])
    k.cornice(trim, F, -R, R, [(0, TOP - 0.55), (0.2, TOP - 0.45), (0.5, TOP - 0.2), (0.56, TOP), (0, TOP + 0.05)])
    for e in (-1, 1):
        for i, x in enumerate((4.7, 7.0, 9.3, 11.9, 15.6)):
            if i == 4:
                k.poly(old, F(e * x - 0.5, 8.7, 0.03), F(e * x + 0.5, 8.7, 0.03), F(e * x + 0.5, 10.6, 0.03), F(e * x - 0.5, 10.6, 0.03))
            else:
                sash(k, white, pane, F, e * x, 8.7, 0.5, 1.8, 2, 3, sill=trim)
        for x in (4.7, 9.3, 15.6):
            k.poly(pane, F(e * x - 0.55, 11.75, 0.03), F(e * x + 0.55, 11.75, 0.03), F(e * x + 0.55, 12.15, 0.03), F(e * x - 0.55, 12.15, 0.03))
        # The end pavilions, a wide round-headed window under a small lead dome.
        Q = facing(e * -20.3, OUT + 0.3, 0, 1)
        k.box(stone, (4.6, TOP - 6.6, 0.6), (0, 6.6, -0.3), Q)
        wall(k, stone, Q, -2.3, 2.3, 6.6, TOP + 0.3, 0, 1.6)
        k.poly(pane, Q(-1.35, 8.5, 0.04), Q(1.35, 8.5, 0.04), *[Q(1.35 * math.cos(math.pi * i / 8), 10.1 + 1.15 * math.sin(math.pi * i / 8), 0.04) for i in range(9)])
        k.poly(white, Q(-1.35, 9.95, 0.07), Q(1.35, 9.95, 0.07), Q(1.35, 10.15, 0.07), Q(-1.35, 10.15, 0.07))
        for s in (-0.45, 0.45):
            k.poly(white, Q(s - 0.07, 8.5, 0.07), Q(s + 0.07, 8.5, 0.07), Q(s + 0.07, 11.1, 0.07), Q(s - 0.07, 11.1, 0.07))
        k.grid(trim, [[Q(q * math.cos(math.pi * i / 8), 10.1 + (q - 0.2) * math.sin(math.pi * i / 8), d) for i in range(9)] for q, d in ((1.35, 0.04), (1.35, 0.2), (1.75, 0.2), (1.75, 0))], angle=30)
        for y in (6.95, TOP):
            k.cornice(trim, Q, -2.45, 2.45, [(0, y - 0.4), (0.2, y - 0.35), (0.45, y - 0.1), (0.45, y + 0.05), (0, y + 0.1)])
        cx, cz = e * -20.3, (OUT + IN) / 2 + 0.15
        cube(k, stone, cx - 2.3, cx + 2.3, IN - 0.1, OUT + 0.3, 6.6, TOP + 0.2, 2.2)
        k.box(trim, (4.0, 0.7, 4.0), (cx, TOP + 0.1, cz))
        k.turned(lead, [(1.85, TOP + 0.8), (1.8, TOP + 1.2), (1.5, TOP + 1.9), (0.95, TOP + 2.45), (0.3, TOP + 2.7), (0.2, TOP + 2.75), (0.26, TOP + 3.0), (0.02, TOP + 3.3)], 16, (cx, 0, cz))
    # The middle: a Venetian window under an arch and a pediment.
    Q = facing(0, OUT + 0.35, 0, 1)
    k.box(stone, (6.0, TOP - 6.6, 0.7), (0, 6.6, -0.35), Q)
    wall(k, stone, Q, -3, 3, 6.6, TOP, 0, 1.6)
    k.poly(pane, Q(-0.75, 8.4, 0.05), Q(0.75, 8.4, 0.05), *[Q(0.75 * math.cos(math.pi * i / 8), 11.0 + 0.75 * math.sin(math.pi * i / 8), 0.05) for i in range(9)])
    for s in (-1.5, 1.5):
        sash(k, white, pane, Q, s, 8.4, 0.42, 2.4, 1, 3, 0.04)
    for s in (-0.25, 0.25):
        k.poly(white, Q(s - 0.03, 8.4, 0.08), Q(s + 0.03, 8.4, 0.08), Q(s + 0.03, 11.6, 0.08), Q(s - 0.03, 11.6, 0.08))
    for y in (9.05, 9.7, 10.35, 11.0):
        k.poly(white, Q(-0.75, y - 0.04, 0.08), Q(0.75, y - 0.04, 0.08), Q(0.75, y + 0.04, 0.08), Q(-0.75, y + 0.04, 0.08))
    for s in (-2.1, -0.95, 0.95, 2.1):
        half_column(k, trim, Q, s, 8.2, 11.0, 0.13, 0.05, "doric")
    ledge(k, trim, Q, -2.4, 2.4, 11.0, 0.22, 0, 0.3)
    k.grid(trim, [[Q(q * math.cos(math.pi * i / 10), 11.2 + (q - 0.55) * 0.8 * math.sin(math.pi * i / 10), d) for i in range(11)] for q, d in ((2.1, 0.02), (2.1, 0.22), (2.45, 0.22), (2.45, 0))], angle=30)
    k.poly(stone, Q(-3.2, TOP, 0), Q(3.2, TOP, 0), Q(0, TOP + 1.75, 0))
    for e in (-1, 1):
        k.grid(trim, [[Q(e * 3.4, TOP - 0.1, d), Q(0, TOP + 1.7, d)] for d in (0.0,)] + [[Q(e * 3.4, TOP - 0.1, 0.5), Q(0, TOP + 1.7, 0.5)], [Q(e * 3.4, TOP + 0.3, 0.5), Q(0, TOP + 2.1, 0.5)], [Q(e * 3.4, TOP + 0.3, -4.0), Q(0, TOP + 2.1, -4.0)]], angle=20)
    k.poly(old, *disc(Q, 0.5, 0.06, 0, TOP + 0.75, 10))
    # The roofs, and the upstream side: rendered back rooms hung out over the water, each its own height.
    for sg in (-1, 1):
        a, b = sg * (IN - 0.3), sg * (OUT + 0.35)
        ends = 18.0 if sg > 0 else R
        k.grid(slate, [[(x, y, z) for x in (-ends, -6, 6, ends)] for z, y in ((a, TOP - 0.3 if sg > 0 else 12.4), (mix(a, b, 0.5), TOP + 1.05), (b, TOP - 0.05 if sg > 0 else 11.8))], angle=20)
        for x in (-R, R):
            k.poly(stone, (x, 6.4, sg * IN), (x, 6.4, sg * OUT), (x, 12.4, sg * OUT), (x, TOP + 0.9, sg * (IN + OUT) / 2), (x, 12.4, sg * IN))
    F = facing(0, -OUT, 0, -1)
    wall(k, plaster[1], F, -R, R, 6.6, 11.8, 0, 2.6)
    s = -R + 0.4
    while s < R - 3:
        w = min(rnd.uniform(4.2, 8.0), R - 0.4 - s)
        out, y0, y1, m = rnd.uniform(1.0, 2.0), rnd.uniform(6.7, 7.2), rnd.uniform(9.8, 11.6), rnd.choice(plaster)
        Q = facing(F(s + w / 2, 0, out)[0], F(0, 0, out)[2], 0, -1)
        k.box(m, (w, y1 - y0, out), (0, y0, -out / 2), Q)
        wall(k, m, Q, -w / 2, w / 2, y0, y1, 0.01, 2)
        k.grid(slate, [[Q(q, y1 - 0.05, 0.25), Q(q, y1 + 0.95, -out)] for q in (-w / 2 - 0.15, w / 2 + 0.15)])
        for q in spread(-w / 2 + 0.2, w / 2 - 0.2, 1.7):
            sash(k, white, pane, Q, q, y0 + 1.0, 0.45, min(1.5, y1 - y0 - 1.3), 1, 3, 0.04)
        for q in spread(-w / 2 + 0.2, w / 2 - 0.2, 2.2):
            k.pipe(old, [Q(q, y0 - 1.5, -out), Q(q, y0, -0.15)], 0.11, 4)
        s += w + 0.02
    for x, z in ((-14, -7), (3, -7.2), (13, -7)):
        k.box(old, (1.6, 3.2, 0.9), (x, 12.0, z))
        for q in (-0.45, 0, 0.45):
            k.box(plaster[0], (0.28, 0.6, 0.28), (x + q, 15.2, z), None, 0.8)
    # The shops, on both sides of the road.
    for sg in (-1, 1):
        F = facing(0, sg * IN, 0, -sg)
        S = lambda x: sg * x  # noqa: E731,B023
        wall(k, stone, F, -R, R, 6.0, 12.4, 0, 2.6)
        k.cornice(trim, F, -R, R, [(0, 11.9), (0.2, 12.0), (0.45, 12.2), (0.5, 12.42), (0, 12.5)])
        n = 11
        w = 2 * R / n
        for i in range(n):
            s = -R + w * (i + 0.5)
            y = at(S(s)) + 0.12
            m = rnd.choice(fronts)
            k.box(m, (w * 0.92, 0.55, 0.32), (s, y + 2.55, 0.16), F)
            ledge(k, m, F, s - w * 0.46, s + w * 0.46, y + 3.1, 0.12, 0, 0.45)
            for q in (-0.46, 0.46):
                k.box(m, (0.24, 2.6, 0.26), (s + q * w * 0.95, y - 0.1, 0.13), F)
            k.box(m, (w * 0.86, 0.6, 0.18), (s, y - 0.1, 0.09), F)
            gate = rnd.choice((-1, 0, 1)) * w * 0.28
            k.poly(lit, F(s - w * 0.43, y + 0.5, 0.05), F(s + w * 0.43, y + 0.5, 0.05), F(s + w * 0.43, y + 2.55, 0.05), F(s - w * 0.43, y + 2.55, 0.05))
            k.poly(pane, F(s + gate - 0.5, y, 0.2), F(s + gate + 0.5, y, 0.2), F(s + gate + 0.5, y + 2.4, 0.2), F(s + gate - 0.5, y + 2.4, 0.2))
            for q in spread(s - w * 0.43, s + w * 0.43, 0.62):
                upright(k, m, F, q, y + 0.5, y + 2.55, 0.06, 0.05, 0.12)
            ledge(k, m, F, s - w * 0.43, s + w * 0.43, y + 1.95, 0.06, 0.05, 0.12)
            for q in (-0.24, 0.24):
                sash(k, white, pane, F, s + q * w, max(y + 3.45, 9.9), 0.42, 1.35, 1, 3, sill=trim)
        k.poly(trim, F(-3.4, 12.45, 0.1), F(3.4, 12.45, 0.1), F(0, 14.3, 0.1))
        for e in (-1, 1):
            k.grid(trim, [[F(e * 3.6, 12.4, 0.5), F(0, 14.4, 0.5)], [F(e * 3.6, 12.7, 0.5), F(0, 14.7, 0.5)], [F(e * 3.6, 12.7, -2.4), F(0, 14.7, -2.4)]], angle=20)
    # The weir below it: three curved steps, their open end downstream.
    cx = 12.0
    curve = lambda g: [(cx + (22.5 - g) * math.sin(t) * (1 + 0.04 * math.cos(t)), 74 - (28 - g) * math.cos(t)) for t in [mix(-1.35, 1.35, i / 26) for i in range(27)]]  # noqa: E731
    lines = [curve(g) for g in (0, 1.0, 1.9, 4.6, 5.5, 8.2, 9.1, 12.0)]
    tops = (-0.6, 0.42, 0.62, 0.56, 0.32, 0.3, 0.14, -0.5)
    for j in range(7):
        m = foam if j in (3, 5, 6) else wet
        k.grid(m, [[(x, y, z) for x, z in q] for q, y in ((lines[j], tops[j]), (lines[j + 1], tops[j + 1]))], angle=30)
    for g in (2.6, 3.6, 6.6, 7.6, 10.2, 13.4, 14.8):
        q, r = curve(g), curve(g + 0.42)
        y = 0.62 if g < 4.6 else 0.36 if g < 8.2 else 0.2 if g < 12 else 0.1
        k.grid(foam, [[(x, y, z) for x, z in q], [(x, y - 0.01, z) for x, z in r]])
    return k.node("pulteney-bridge", 5.0, 0.45, 12, broad=True)


# ------------------------------------------------------------------------ the Pump Room and the Roman Baths

def tall_round(k, white, pane, trim, F, s, y0, y1, half, d=0.05, n=8):
    """A tall round-headed window with its bars and a plain stone frame."""
    c = y1 - half
    k.poly(pane, F(s - half, y0, d), F(s + half, y0, d), *[F(s + half * math.cos(math.pi * i / n), c + half * math.sin(math.pi * i / n), d) for i in range(n + 1)])
    k.grid(trim, [[F(s - q, y0, e)] + [F(s - q * math.cos(math.pi * i / n), c + q * math.sin(math.pi * i / n), e) for i in range(n + 1)] + [F(s + q, y0, e)] for q, e in ((half, d), (half, 0.2), (half + 0.26, 0.2), (half + 0.26, 0))], angle=30)
    for q in (-0.33, 0.33):
        k.poly(white, F(s + q * half - 0.03, y0, d + 0.03), F(s + q * half + 0.03, y0, d + 0.03), F(s + q * half + 0.03, y1 - half * 0.06, d + 0.03), F(s + q * half - 0.03, y1 - half * 0.06, d + 0.03))
    for y in spread(y0, c + 0.3, 0.62)[1:]:
        k.poly(white, F(s - half, y - 0.03, d + 0.03), F(s + half, y - 0.03, d + 0.03), F(s + half, y + 0.03, d + 0.03), F(s - half, y + 0.03, d + 0.03))
    ledge(k, trim, F, s - half - 0.3, s + half + 0.3, y0 - 0.2, 0.2, 0, 0.28)


def gablet(k, stone, trim, roof, F, half, y, rise, d, back, s=0.0):
    """A pediment with its mouldings and the short roof behind."""
    k.poly(stone, F(s - half, y, d - 0.35), F(s + half, y, d - 0.35), F(s, y + rise, d - 0.35))
    for e in (-1, 1):
        a, b = (s + e * (half + 0.4), y - 0.05), (s, y + rise + 0.15)
        k.grid(trim, [[F(p[0], p[1] + h, q) for p in (a, b)] for h, q in ((0, d - 0.35), (0, d), (0.25, d + 0.25), (0.5, d + 0.3), (0.55, d - 0.35))], angle=20)
        k.poly(roof, F(a[0], a[1] + 0.5, d), F(b[0], b[1] + 0.5, d), F(b[0], b[1] + 0.5, d - back), F(a[0], a[1] + 0.5, d - back))


def baths():
    # heading 343.5: x north to the Abbey's churchyard, z east. The Pump Room of 1795, the concert hall of 1897, and behind them the open Great Bath.
    k = Kit()
    stone, trim, old = bath_stone()
    white, pane = mat("ba_white", 0xF1EEE4, 0.6), mat("ba_pane", 0x3B4750, 0.15, 0.2)
    lead, slate, pave = mat("ba_lead", 0x84878A, 0.6), mat("ba_slate", 0x5D6168, 0.7), mat("rb_pave", 0xA79C86, 0.95)
    water, wood, joint = mat("rb_water", 0x5F7A3A, 0.12, 0.1), mat("ba_door", 0x2F3B36, 0.5), mat("rb_joint", 0x9A8159, 0.96)
    # The Pump Room.
    PX, H = 23.2, 10.6
    cube(k, stone, 7.0, PX, -31.0, 5.0, -1, H, 2.6, False)
    k.poly(lead, (7.0, H - 0.2, -31.0), (PX, H - 0.2, -31.0), (PX, H - 0.2, 5.0), (7.0, H - 0.2, 5.0))
    k.band(trim, [(7.0, -31.0), (PX, -31.0), (PX, 5.0), (7.0, 5.0)], [(0, H - 1.3), (0.2, H - 1.25), (0.2, H - 0.75), (0.55, H - 0.45), (0.7, H - 0.2), (0.7, H), (0.1, H + 0.05), (0.1, H + 1.0), (0.2, H + 1.05), (0.2, H + 1.25), (-0.25, H + 1.25), (-0.25, H - 0.2)])
    k.band(trim, [(7.0, -31.0), (PX, -31.0), (PX, 5.0), (7.0, 5.0)], [(0, -1), (0.3, -1), (0.3, 1.0), (0.1, 1.15), (0, 1.15)])
    F = facing(PX, -13.0, 1, 0)
    for s in (-3.3, 3.3, -8.4, -12.0, -15.6, 8.4, 12.0, 15.6):
        tall_round(k, white, pane, trim, F, s, 1.7, 5.9, 0.85)
        k.grid(trim, [[F(s + math.cos(TAU * i / 12) * a, 7.4 + math.sin(TAU * i / 12) * b, d) for i in range(12)] for a, b, d in ((0.72, 0.46, 0.05), (0.72, 0.46, 0.16), (0.95, 0.66, 0.16), (0.98, 0.7, 0))], True, 30)
        k.poly(pane, *[F(s + math.cos(TAU * i / 12) * 0.72, 7.4 + math.sin(TAU * i / 12) * 0.46, 0.06) for i in range(12)])
    tall_round(k, white, wood, trim, F, 0, 0.3, 5.9, 1.05)
    k.box(stone, (12.4, H - 1.0, 0.7), (0, -0.2, 0.0), F)
    wall(k, stone, F, -6.2, 6.2, 0, H - 1.2, 0.36, 2.2)
    for s in (-5.4, -1.85, 1.85, 5.4):
        order(k, trim, F, s, 0.75, 1.1, H - 1.3, 0.47)
        k.box(trim, (1.5, 1.2, 1.5), (s, -0.1, 0.7), F)
    G = facing(PX + 0.36, -13.0, 1, 0)
    for s in (-3.62, 3.62):
        tall_round(k, white, pane, trim, G, s, 1.7, 5.9, 0.85)
    tall_round(k, white, wood, trim, G, 0, 0.3, 5.9, 1.0)
    for s in (-3.62, 0, 3.62):
        k.grid(trim, [[G(s + math.cos(TAU * i / 12) * a, 7.4 + math.sin(TAU * i / 12) * b, d) for i in range(12)] for a, b, d in ((0.72, 0.46, 0.05), (0.72, 0.46, 0.16), (0.95, 0.66, 0.16), (0.98, 0.7, 0))], True, 30)
        k.poly(pane, *[G(s + math.cos(TAU * i / 12) * 0.72, 7.4 + math.sin(TAU * i / 12) * 0.46, 0.06) for i in range(12)])
    k.cornice(trim, F, -6.4, 6.4, [(0, H - 1.3), (1.2, H - 1.3), (1.2, H - 0.75), (1.5, H - 0.45), (1.75, H - 0.2), (1.75, H), (0, H)])
    gablet(k, stone, trim, slate, F, 6.4, H, 2.5, 1.3, 9.0)
    k.poly(trim, *disc(F, 0.8, 1.02, 0, H + 1.0, 14))
    W = facing(15.1, -31.0, 0, -1)
    for s in (-5, 0, 5):
        tall_round(k, white, pane, trim, W, s, 1.7, 5.9, 0.85)
    # The concert hall: a rusticated ground floor, four pairs of giant columns, a flat dome.
    x0, x1, z0, z1, B, T = 1.5, 21.0, 6.5, 25.0, 4.8, 13.6
    cube(k, stone, x0, x1, z0, z1, -1, T, 2.6, False)
    k.poly(lead, (x0, T - 0.1, z0), (x1, T - 0.1, z0), (x1, T - 0.1, z1), (x0, T - 0.1, z1))
    ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    k.band(trim, ring, [(0, T - 1.4), (0.2, T - 1.35), (0.2, T - 0.8), (0.6, T - 0.45), (0.75, T - 0.2), (0.75, T), (0.05, T + 0.05), (0.05, T + 0.8), (0.15, T + 0.85), (0.15, T + 1.05), (-0.3, T + 1.05), (-0.3, T)])
    k.band(trim, ring, [(0, B - 0.4), (0.25, B - 0.35), (0.35, B), (0, B + 0.1)])
    F = facing(x1, (z0 + z1) / 2, 1, 0)
    k.box(stone, (13.0, T - 1.0, 0.9), (0, 0, 0.0), F)
    wall(k, stone, F, -6.5, 6.5, B, T - 1.2, 0.46, 2.2)
    k.box(stone, (13.6, B + 0.1, 2.0), (0, 0, 0.6), F)
    wall(k, stone, F, -6.8, 6.8, 0, B, 1.61, 2.2)
    for y in (0.75, 1.5, 2.25, 3.0, 3.75):
        k.poly(joint, F(-6.8, y, 1.625), F(6.8, y, 1.625), F(6.8, y + 0.07, 1.625), F(-6.8, y + 0.07, 1.625))
    ledge(k, trim, F, -7.0, 7.0, B - 0.1, 0.4, 0, 1.85)
    for s in (-5.8, -4.4, 4.4, 5.8):
        order(k, trim, F, s, 0.95, B + 0.3, T - 1.4, 0.45)
    k.cornice(trim, F, -6.7, 6.7, [(0, T - 1.4), (1.45, T - 1.4), (1.45, T - 0.8), (1.8, T - 0.45), (2.0, T - 0.2), (2.0, T), (0, T)])
    gablet(k, stone, trim, slate, F, 6.7, T, 2.8, 1.55, 8.0)
    k.grid(trim, [disc(F, q, d, 0, T + 1.15, 14) for q, d in ((0.95, 1.2), (0.95, 1.45), (0.65, 1.4))], True, 30)
    G = facing(x1 + 0.46, (z0 + z1) / 2, 1, 0)
    tall_round(k, white, pane, trim, G, 0, B + 1.5, T - 2.4, 1.05)
    for s in (-2.6, 2.6):
        k.grid(trim, [[G(s + a, y, d) for a, y in ((-0.7, B + 1.9), (0.7, B + 1.9), (0.7, T - 3.2), (-0.7, T - 3.2))] for d in (0.0, 0.18)] + [[G(s + a * 0.72, mix(B + 1.9, T - 3.2, 0.5) + b, 0.18) for a, b in ((-0.7, -1.4), (0.7, -1.4), (0.7, 1.4), (-0.7, 1.4))]], True, 20)
    G = facing(x1 + 1.61, (z0 + z1) / 2, 1, 0)
    k.poly(wood, G(-1.1, 0, 0.05), G(1.1, 0, 0.05), G(1.1, 3.3, 0.05), G(-1.1, 3.3, 0.05))
    ledge(k, trim, G, -1.5, 1.5, 3.4, 0.35, 0, 0.5)
    for s in (-4.6, 4.6):
        sash(k, white, pane, G, s, 1.2, 0.6, 2.1, 2, 3, sill=trim)
    E = facing((x0 + x1) / 2, z1, 0, 1)
    for s in (-6.5, -2.2, 2.2, 6.5):
        tall_round(k, white, pane, trim, E, s, B + 1.4, T - 2.6, 0.8)
    k.turned(lead, [(7.6, T + 0.3), (7.6, T + 1.0), (7.2, T + 1.2), (5.6, T + 2.3), (3.2, T + 3.0), (1.3, T + 3.2), (1.3, T + 3.9), (0.8, T + 4.3), (0.02, T + 4.5)], 24, ((x0 + x1) / 2, 0, (z0 + z1) / 2))
    # The low range round it, its corner towards the Abbey rounded.
    L = 5.0
    out = [(23.6, 6.0)] + [(23.6 - 6 + 6 * math.cos(math.pi / 2 * i / 6), 24.6 + 6 * math.sin(math.pi / 2 * i / 6)) for i in range(7)] + [(-24.0, 30.6)]
    for (ax, az), (bx, bz) in zip(out, out[1:]):
        w = math.dist((ax, az), (bx, bz))
        nx, nz = (bz - az) / w, -(bx - ax) / w
        F = facing((ax + bx) / 2, (az + bz) / 2, nx, nz)
        wall(k, stone, F, -w / 2, w / 2, -1, L, 0, 2.4)
        for y in (0.75, 1.5, 2.25, 3.0, 3.75):
            k.poly(joint, F(-w / 2, y, 0.015), F(w / 2, y, 0.015), F(w / 2, y + 0.06, 0.015), F(-w / 2, y + 0.06, 0.015))
        k.cornice(trim, F, -w / 2, w / 2, [(0, L - 0.6), (0.25, L - 0.5), (0.45, L - 0.2), (0.45, L), (0, L + 0.05)], False)
        ledge(k, trim, F, -w / 2, w / 2, L + 0.9, 0.18, -0.3, 0.05)
        for s in spread(-w / 2, w / 2, 0.5):
            upright(k, trim, F, s, L, L + 0.92, 0.18, -0.24, -0.02)
        if w > 4:
            for s in spread(-w / 2, w / 2, 3.6):
                sash(k, white, pane, F, s, 1.3, 0.62, 2.2, 2, 3, sill=trim)
    # Round the Great Bath: the west and south ranges, then the court's own colonnade, a terrace over it with its statues.
    cx0, cx1, cz0, cz1 = -21.5, -2.5, -11.0, 24.0
    for a, b, c, d in ((-24.0, 7.0, -31.0, cz0 - 0.2), (-24.0, cx0 - 0.2, cz0 - 0.2, 30.6)):
        cube(k, stone, a, b, c, d, -1, 7.6, 2.8, False)
        k.poly(lead, (a, 7.5, c), (b, 7.5, c), (b, 7.5, d), (a, 7.5, d))
        k.band(trim, [(a, c), (b, c), (b, d), (a, d)], [(0, 6.6), (0.3, 6.8), (0.5, 7.2), (0.5, 7.5), (0.05, 7.55), (0.05, 8.3), (-0.3, 8.3), (-0.3, 7.6)])
    F = facing(-24.0, 0, -1, 0)
    for s in spread(-28, 28, 4.2):
        tall_round(k, white, pane, trim, F, s, 1.6, 5.4, 0.85)
    F = facing(-8.5, -31.0, 0, -1)
    for s in spread(-14, 14, 4.2):
        tall_round(k, white, pane, trim, F, s, 1.6, 5.4, 0.85)
    k.poly(pave, (cx0, L, cz1), (23.0, L, cz1), (23.0, L, 30.4), (cx0, L, 30.4))
    k.poly(pave, (cx1, L, cz0), (7.0, L, cz0), (7.0, L, 7.0), (cx1, L, 7.0))
    k.poly(pave, (cx1, L, 6.5), (1.6, L, 6.5), (1.6, L, cz1), (cx1, L, cz1))
    k.poly(pave, (21.0, L, 6.0), (23.5, L, 6.0), (23.5, L, 30.0), (21.0, L, 30.0))
    k.poly(pave, (cx0, 0.4, cz0), (cx1, 0.4, cz0), (cx1, 0.4, cz1), (cx0, 0.4, cz1))
    px0, px1, pz0, pz1 = cx0 + 3.6, cx1 - 3.6, cz0 + 3.6, cz1 - 3.6
    k.poly(water, (px0, 0.48, pz0), (px1, 0.48, pz0), (px1, 0.48, pz1), (px0, 0.48, pz1))
    for ax, az, nx, nz, half, deep in ((cx0, (cz0 + cz1) / 2, 1, 0, (cz1 - cz0) / 2, 3.0), (cx1, (cz0 + cz1) / 2, -1, 0, (cz1 - cz0) / 2, 3.0), ((cx0 + cx1) / 2, cz0, 0, 1, (cx1 - cx0) / 2, 3.0), ((cx0 + cx1) / 2, cz1, 0, -1, (cx1 - cx0) / 2, 3.0)):
        F = facing(ax, az, nx, nz)
        wall(k, old, F, -half, half, 0, 5.0, 0, 2.6)
        k.poly(pave, F(-half, L, 0), F(half, L, 0), F(half - deep, L, deep), F(-half + deep, L, deep))
        k.cornice(trim, F, -half + deep, half - deep, [(deep - 0.5, L - 0.7), (deep, L - 0.7), (deep, L - 0.2), (deep + 0.25, L - 0.1), (deep + 0.25, L + 0.1), (deep - 0.3, L + 0.1)], False)
        ledge(k, trim, F, -half + deep, half - deep, L + 0.95, 0.16, deep - 0.25, deep + 0.05)
        for s in spread(-half + deep, half - deep, 0.55):
            k.box(trim, (0.12, 0.9, 0.12), (s, L + 0.08, deep - 0.1), F)
        cols = spread(-half + deep - 1.2, half - deep + 1.2, 4.4)
        for i, s in enumerate(cols):
            k.box(old, (1.1, 0.9, 1.1), (s, 0.4, deep - 0.3), F)
            order(k, trim, F, s, deep - 0.3, 1.25, L - 0.7, 0.32, 8)
            if half > 12 and i % 2 == 0:
                k.box(trim, (0.8, 1.2, 0.8), (s, L, deep - 0.1), F)
                statue(k, old, F(s, L + 1.2, deep - 0.1), 2.1, 0, triangles=240)
    return k.node("roman-baths", 5.0, 0.45, 12, broad=True)


BUILD = {"royal-crescent": crescent, "bath-circus": circus, "bath-abbey": abbey, "pulteney-bridge": pulteney, "roman-baths": baths}

if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        node = BUILD[name]()
        path = os.path.join(out, name + ".glb")
        export(path, [node])
