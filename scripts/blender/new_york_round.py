"""Buildings round New York that are known by their shape for City Drive (new-york.py makes them): the apartments with the
curling steel bands by the High Line, Ellis Island's great hall, the Cloisters.

Each is on its mapped outline, its heights and details from photos anyone may look at (metres, y up, +x along the heading it's
given in src/drive-app/city/icon-places.js, +z to the right of that).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from bronzes import GROUND  # noqa: E402
from lib import mat  # noqa: E402
from mason import TAU, Frame, Kit, clamp, ease, mix  # noqa: E402
from new_york_more import RECT, facing  # noqa: E402

g = GROUND


class Walk:
    """A wall's line with its corners rounded: [ ( x, z, radius ) ], walked by the metre, facing left out of ( x toward z )."""

    def __init__(self, corners):
        self.runs, self.long = [], 0.0
        at = corners[0][:2]
        for i in range(1, len(corners)):
            x, z, r = corners[i]
            u = self.way(at, (x, z))
            if i == len(corners) - 1 or not r:
                self.line(at, (x, z))
                at = (x, z)
                continue
            w = self.way((x, z), corners[i + 1][:2])
            turn = math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])
            cut = r * math.tan(abs(turn) / 2)
            a = (x - u[0] * cut, z - u[1] * cut)
            self.line(at, a)
            side = 1 if turn > 0 else -1
            self.runs.append(("bend", self.long, r * abs(turn), (a[0] - u[1] * r * side, a[1] + u[0] * r * side), r, side, math.atan2(-u[0] * side, u[1] * side)))
            self.long += r * abs(turn)
            at = (x + w[0] * cut, z + w[1] * cut)

    @staticmethod
    def way(p, q):
        d = math.dist(p, q) or 1
        return ((q[0] - p[0]) / d, (q[1] - p[1]) / d)

    def line(self, p, q):
        d = math.dist(p, q)
        if d > 1e-6:
            self.runs.append(("line", self.long, d, p, self.way(p, q)))
            self.long += d

    def bends(self):
        return [(r[1], r[1] + r[2]) for r in self.runs if r[0] == "bend"]

    def __call__(self, s, d=0.0):
        """The point s along, d out from the wall."""
        run = next((r for r in self.runs if s <= r[1] + r[2] + 1e-9), self.runs[-1])
        t = s - run[1]
        if run[0] == "line":
            (x, z), (ux, uz) = run[3], run[4]
            return (x + ux * t + uz * d, z + uz * t - ux * d)
        (cx, cz), r, side, a0 = run[3:]
        a = a0 + side * t / r
        q = r + d * side
        return (cx + math.cos(a) * q, cz + math.sin(a) * q)


def chevron_house():
    # The apartments with the curling steel bands beside the High Line at 28th Street: eleven floors, each of its five lengths
    # of wall half a floor off the next, so the bands between the windows split and cross where they meet.
    k = Kit()
    rnd = random.Random(28)
    steel, deep, pale = mat("ch_steel", 0x94887A, 0.4, 0.35), mat("ch_soffit", 0xD9D6CF, 0.8), mat("ch_wall", 0xB4AFA6, 0.9)
    panes = [mat("ch_glass", 0x54707E, 0.1, 0.35), mat("ch_curtain", 0x8FA6A4, 0.18, 0.2), mat("ch_dark", 0x33454E, 0.1, 0.35)]
    frame, rail, roof, green = mat("ch_frame", 0x2B2E30, 0.5, 0.4), mat("ch_rail", 0x86A2AA, 0.08, 0.3), mat("ch_roof", 0x9A958B, 0.95), mat("ch_green", 0x56733B, 0.95)
    W = Walk([(24.7, -23.9, 0), (24.7, 29.6, 4.2), (-5.6, 29.4, 5.2), (-5.8, -9.0, 9.0), (-36.0, -8.6, 3.4), (-35.8, -24.2, 0)])
    H, n, base = 3.55, 11, g + 0.35
    tall = 1.36  # (half a window's height)
    # Its lengths of wall: where each starts and ends, which floors it's level with, and how its windows close there: round, or
    # drawn out to a point.
    bends = W.bends()
    east = (bends[0][1] + bends[1][0]) / 2
    south = mix(bends[1][1], bends[2][0], 0.52)
    leg = bends[2][1] + 3.2
    ZONES = [(0.9, "round", 23.6, "point", 0), (23.9, "point", east - 0.35, "round", 1), (east + 0.35, "round", south - 0.15, "point", 0), (south + 0.15, "point", leg - 0.35, "round", 1), (leg + 0.35, "round", W.long - 0.9, "round", 0)]

    def close(t, how):
        """How far open a window is t metres in from its end."""
        if t <= 0:
            return 0.0
        if how == "round":
            q = min(1.0, t / tall)
            return math.sqrt(1 - (1 - q) ** 2)
        q = min(1.0, t / 11)
        return (1 - (1 - q) ** 2) ** 0.8

    def open_(s, phase):
        return max((min(close(s - a, how_a), close(b - s, how_b)) for a, how_a, b, how_b, p in ZONES if p == phase), default=0.0)

    # How far behind the steel the glass stands: deep where there's a terrace, at the corners and round the inside of the bend.
    terraces = [(bends[0][0] + 0.5, east - 1, 2.6), (bends[1][0] - 3, bends[1][1] + 1.5, 2.6), (south + 9, bends[2][1] - 1.5, 2.1), (bends[3][0] - 1.5, bends[3][1] + 4.5, 2.2)]

    def behind(s):
        out = 0.5
        for a, b, d in terraces:
            out = max(out, 0.5 + (d - 0.5) * min(ease((s - a) / 1.6 + 0.5), ease((b - s) / 1.6 + 0.5)))
        return out

    marks = set()
    step = 1.7
    m = math.ceil(W.long / step)
    marks.update(W.long * i / m for i in range(m + 1))
    for a, b in bends:
        c = max(5, round((b - a) / 0.95))
        marks.update(a + (b - a) * i / c for i in range(c + 1))
    for a, how_a, b, how_b, _ in ZONES:
        for at, how, way in ((a, how_a, 1), (b, how_b, -1)):
            marks.update(at + way * q for q in ((0, 0.05, 0.2, 0.45, 0.85, 1.36) if how == "round" else (0, 0.12, 0.45, 1.0, 1.9, 3.1, 4.7, 6.6, 8.6, 11)))
    for a, b, _ in terraces:
        marks.update(q + w for q in (a, b) for w in (-0.8, 0, 0.8))
    line = []
    for s in sorted(q for q in marks if 0 <= q <= W.long):
        if not line or s - line[-1] > 0.045:
            line.append(s)
    line[-1] = W.long
    ways = [(s, open_(s, 0), open_(s, 1), behind(s)) for s in line]

    # The windows from the ground up: this length's, then the next one's half a floor higher, and so on.
    gaps = sorted([(base + H * (i + 0.5), 0) for i in range(n)] + [(base + H * (i + 1), 1) for i in range(n - 1)])
    top = base + H * n

    def edge(j, way):
        """( height, how open ) of the window j's top ( way 1 ) or foot ( -1 ), at every step along."""
        if j < 0:
            return [(g - 1.2, 0.0)] * len(ways)
        if j >= len(gaps):
            return [(top + 0.45, 0.0)] * len(ways)
        y, phase = gaps[j]
        return [(y + way * tall * w[1 + phase], min(1.0, w[1 + phase] / 0.35)) for w in ways]

    spot = lambda s, y, d: (lambda p: (p[0], y, p[1]))(W(s, d))  # noqa: E731
    for j in range(len(gaps) + 1):
        low, high = edge(j - 1, 1), edge(j, -1)
        rows = [[] for _ in range(4)]
        floor_, ceiling = [[], []], [[], []]
        for (s, _, _, d), (a, oa), (b, ob) in zip(ways, low, high):
            w = max(0.0, b - a)
            rows[0].append(spot(s, a, mix(0.16, -0.06, oa)))
            rows[1].append(spot(s, a + min(0.2, w * 0.3), 0.16))
            rows[2].append(spot(s, b - min(0.16, w * 0.25), mix(0.16, 0.3, ob)))
            rows[3].append(spot(s, b, mix(0.16, 0.24, ob)))
            ceiling[0].append(spot(s, a, mix(0.1, -d - 0.05, oa)))
            ceiling[1].append(spot(s, a, mix(0.16, -0.06, oa)))
            floor_[0].append(spot(s, b, mix(0.16, 0.24, ob)))
            floor_[1].append(spot(s, b, mix(0.1, -d - 0.05, ob)))
        k.grid(steel, rows, angle=32)
        if j:
            k.grid(deep, ceiling, angle=32)
        if j < len(gaps):
            k.grid(steel, floor_, angle=32)
    # The glass, its curtains drawn here and there, thin frames, and a glass rail where there's a terrace.
    for y, phase in gaps:
        i = 0
        while i < len(ways) - 1:
            if ways[i][1 + phase] <= 0 and ways[i + 1][1 + phase] <= 0:
                i += 1
                continue
            j = i + 1
            while j < len(ways) - 1 and (ways[j][0] - ways[i][0] < 3.2 or j - i < 3) and ways[j][1 + phase] > 0:
                j += 1
            part = ways[i:j + 1]
            pane = rnd.choices(panes, (6, 3, 2))[0]
            k.grid(pane, [[spot(w[0], y + q * tall * w[1 + phase], -w[3]) for w in part] for q in (-1, 1)], angle=40)
            i = j
        s = 0.8
        while s < W.long:
            o = open_(s, phase)
            if o > 0.25:
                d = -behind(s) + 0.07
                k.grid(frame, [[spot(s - 0.045, y + q * tall * o, d), spot(s + 0.045, y + q * tall * o, d)] for q in (-1, 1)])
            s += 1.55
        for a, b, _ in terraces:
            part = [w for w in ways if a + 0.3 <= w[0] <= b - 0.3 and w[1 + phase] > 0.3]
            if len(part) > 2:
                k.grid(rail, [[spot(w[0], y - tall * w[1 + phase], 0.02) for w in part], [spot(w[0], max(y - tall * w[1 + phase], min(y - tall + 0.95, y + tall * w[1 + phase])), 0.02) for w in part]], angle=40)
    # The roof: a terrace behind a glass rail, planted, with two storeys set back on it.
    rim = [W(s, 0.16) for s in line]
    k.grid(steel, [[(x, top + 0.45, z) for x, z in rim], [spot(s, top + 0.45, -0.5) for s in line], [spot(s, top + 0.1, -0.5) for s in line]], angle=20)
    k.grid(rail, [[spot(s, top + 0.4, -0.35) for s in line], [spot(s, top + 1.45, -0.35) for s in line]], angle=40)
    k.poly(roof, *[spot(s, top + 0.1, -0.5) for s in line])
    for x0, x1, z0, z1, h in ((0, 19, -23.4, 6, 3.9), (3, 14, -22, -4, 6.6), (-32, -12, -23.6, -14, 3.4)):
        plan = [(x1, z0), (x1, z1), (x0, z1), (x0, z0)]
        k.grid(pale, [[(x, y, z) for x, z in plan] for y in (top, top + h)], True, 20)
        k.poly(roof, *[(x, top + h, z) for x, z in plan])
        for a, b in ((plan[0], plan[1]), (plan[2], plan[3])):
            side = 1 if a[0] == x1 else -1
            F = Frame((a[0], 0, (z0 + z1) / 2), (0, side), (side, 0))
            k.box(panes[2], ((z1 - z0) * 0.86, min(2.5, h - 1), 0.1), (0, top + 0.5, 0.03), F)
    for _ in range(46):
        s = rnd.uniform(1, W.long - 1)
        x, z = W(s, -rnd.uniform(1.3, 2.4))
        r = rnd.uniform(0.45, 1.0)
        k.ball(green, r, (x, top + r * 0.55, z), (1, rnd.uniform(0.8, 1.5), 1), 6, 4)
    # The plain wall against its neighbours.
    a, b = W(0), W(W.long)
    k.grid(pale, [[(p[0], y, p[1]) for p in ((b[0], b[1]), (mix(a[0], b[0], 0.5), a[1] - 0.15), (a[0], a[1]))] for y in (g - 1.2, top + 0.45)], angle=20)
    return k.node("chevron-house", 5.0, 0.55, 12)


def rustic(k, m, F, s0, s1, y0, y1, course=0.62, d=0.16, ends=True):
    """Stone in courses with a groove between each."""
    n = max(1, round((y1 - y0) / course))
    h = (y1 - y0) / n
    k.cornice(m, F, s0, s1, [(0, y0)] + [p for i in range(n) for p in ((d, y0 + h * i + 0.05), (d, y0 + h * (i + 1) - 0.05), (d * 0.35, y0 + h * (i + 1)))] + [(0, y1)], ends)


def voussoirs(k, m, F, mid, spring, half, wide, d=0.22, n=9, thick=0.5):
    """The stones round an arch's head, every other one longer, and its middle one longest."""
    for i in range(n):
        a, b = math.pi * (i + 0.05) / n, math.pi * (i + 0.95) / n
        r = half + wide * (1.35 if i == n // 2 else 1.0 if i % 2 == 0 else 0.72)
        out = d * (1.8 if i == n // 2 else 1)
        q = [(mid - math.cos(t) * e, spring + math.sin(t) * e) for t, e in ((a, half), (b, half), (b, r), (a, r))]
        k.add(m, [F(s, y, out) for s, y in q] + [F(s, y, -thick if j < 2 else 0) for j, (s, y) in enumerate(q)], [(0, 1, 2, 3)] + [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], 20)


def headed(k, m, F, s0, s1, y0, top, mid, half, spring, foot, thick=0.6, n=10):
    """A stretch of wall whose top is any line top( s ), with a round-headed opening in it."""
    ring = [(mid - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for a, b in ((s0, mid - half), (mid + half, s1)):
        cuts = [mix(a, b, i / 4) for i in range(5)]
        k.grid(m, [[F(s, y0, 0) for s in cuts], [F(s, mix(y0, top(s), 0.5), 0) for s in cuts], [F(s, top(s), 0) for s in cuts]])
    k.grid(m, [[F(s, y, 0) for s, y in ring], [F(s, top(s), 0) for s, y in ring]])
    if foot > y0:
        k.poly(m, F(mid - half, y0, 0), F(mid + half, y0, 0), F(mid + half, foot, 0), F(mid - half, foot, 0))
    k.grid(m, [[F(s, y, 0) for s, y in [(mid - half, foot)] + ring + [(mid + half, foot)]], [F(s, y, -thick) for s, y in [(mid - half, foot)] + ring + [(mid + half, foot)]]], angle=40)


def lattice(k, glass, frame, F, mid, half, spring, foot, d, ups, across, bar=0.1, n=12):
    """A round-headed window: its glass, and the bars across it."""
    k.poly(glass, F(mid - half, foot, d), F(mid + half, foot, d), *[F(mid + half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n), d) for i in range(n + 1)])
    for i in range(1, ups):
        s = mix(-half, half, i / ups)
        wide = bar * (1.9 if ups > 4 and i % 2 == 0 else 1)
        k.box(frame, (wide, spring + math.sqrt(half * half - s * s) - foot, 0.1), (mid + s, foot, d + 0.05), F)
    for y in across:
        w = half if y <= spring else math.sqrt(max(0.0, half * half - (y - spring) ** 2))
        k.box(frame, (w * 2, bar * 1.4, 0.12), (mid, y, d + 0.05), F)


def ellis_island():
    # Ellis Island's great hall: red brick banded with pale stone, a long high hall with a big round-headed window in each end
    # and three gables along either side, three great arches between two towers on both its fronts, green copper domes on all
    # four, and a lower wing either way. +x is the front by the ferry's slip, +z the wing toward New Jersey.
    k = Kit()
    brick, stone, band = mat("ei_brick", 0xA65A49, 0.92), mat("ei_stone", 0xCFC3AA, 0.88), mat("ei_band", 0xBBAE94, 0.9)
    copper, deep = mat("ei_copper", 0x7DB0A2, 0.75, 0.1), mat("ei_deep", 0x64897F, 0.8, 0.1)
    tile, flat, glass = mat("ei_tile", 0xB06C5A, 0.88), mat("ei_roof", 0x8D9A98, 0.9), mat("ei_glass", 0x38484D, 0.18, 0.25)
    frame, red, clear_ = mat("ei_frame", 0xC5C99A, 0.7), mat("ei_red", 0x7C2F28, 0.5, 0.3), mat("ei_clear", 0x9FB9BD, 0.1, 0.15, alpha=0.45)
    y = lambda h: g + h  # noqa: E731
    WX, TOP = 22.6, 17.3

    def corner(x, z, nx, nz, low, high, wide=1.5):
        """A wing's corner in cut stone, round both its faces."""
        for ax, az in ((nx, 0), (0, nz)):
            F = facing(x, z, ax, az)
            way = 1 if (F(1, 0)[0] - x) * nx + (F(1, 0)[2] - z) * nz < 0 else -1
            rustic(k, stone, F, min(0, way * wide), max(0, way * wide), low, high, 0.72, 0.2, False)

    def wing_wall(F, s0, s1, bays):
        """Three floors: round-headed windows in stone, square ones, and the short ones under the eaves between squares of brick."""
        w = (s1 - s0) / bays
        k.cornice(stone, F, s0, s1, [(0, -1.5), (0.45, -1.5), (0.45, y(1.7)), (0.2, y(2.0)), (0, y(2.0))])
        for i in range(bays):
            a, b = s0 + i * w, s0 + (i + 1) * w
            m = (a + b) / 2
            k.arch(brick, F, a, b, y(2.0), y(8.0), m, 1.25, y(5.7), y(2.7), 0.5, 8)
            voussoirs(k, stone, F, m, y(5.7), 1.25, 0.75, 0.16, 7, 0.2)
            for e in (-1, 1):
                for j in range(3):
                    k.box(stone, (0.75 if j % 2 else 0.5, 0.9, 0.3), (m + e * (1.25 + (0.375 if j % 2 else 0.25)), y(2.7 + j), 0.02), F)
            k.box(stone, (3.3, 0.35, 0.55), (m, y(2.35), 0.08), F)
            lattice(k, glass, frame, F, m, 1.25, y(5.7), y(2.7), -0.45, 3, (y(4.3), y(5.7)), 0.12, 8)
            if i % 2 == 0:
                k.box(glass, (1.3, 0.75, 0.1), (m, y(0.6), 0.44), F)
            for y0, y1, ww, hh, sill in ((8.7, 11.7, 1.15, 0.25, 0.14), (12.9, 16.3, 1.15, 0.2, 0.14)):
                half = 1.15
                for p, q in ((a, m - half), (m + half, b)):
                    k.poly(brick, F(p, y(y0), 0), F(q, y(y0), 0), F(q, y(y1), 0), F(p, y(y1), 0))
                k.facade(stone, glass, F, m - half, m + half, y(y0), y(y1), 1, 1, (0.27, 0.17), 0.45)
                k.box(frame, (0.1, (y1 - y0) * 0.66, 0.1), (m, y(y0 + (y1 - y0) * 0.17), -0.4), F)
                k.box(frame, (1.05, 0.1, 0.1), (m, y((y0 + y1) / 2 + 0.25), -0.4), F)
                k.box(stone, (2.7, 0.3, 0.4), (m, y(y0 + (y1 - y0) * 0.17 - 0.3), 0.08), F)
            for h in (13.7, 15.1):                      # (Pale courses through the brick, up under the eaves.)
                k.box(stone, (w - 2.3, 0.32, 0.1), (b if i < bays - 1 else b - (w - 2.3) / 4, y(h), 0.0), F) if i < bays - 1 else None
        k.cornice(stone, F, s0, s1, [(0, y(8.0)), (0.25, y(8.1)), (0.25, y(8.5)), (0, y(8.7))])
        k.cornice(stone, F, s0, s1, [(0, y(11.7)), (0.2, y(11.8)), (0.35, y(12.2)), (0.85, y(12.4)), (0.85, y(12.65)), (0.1, y(12.9)), (0, y(12.9))])
        k.cornice(stone, F, s0, s1, [(0, y(16.3)), (0.35, y(16.5)), (0.75, y(16.75)), (0.75, y(16.95)), (0, y(17.0))])
        k.cornice(copper, F, s0 - 0.9, s1 + 0.9, [(0.5, y(16.95)), (1.05, y(17.0)), (1.1, y(17.3)), (0.3, y(17.45)), (-0.6, y(17.5))])
        n = round((s1 - s0) / 1.9)
        for i in range(n + 1):
            k.box(copper, (0.34, 0.42, 0.4), (mix(s0, s1, i / n), y(17.3), 0.86), F, 0.6)

    for e in (1, -1):
        z0, z1 = 25.6, 58.8
        zm = e * (z0 + z1) / 2
        half = (z1 - z0) / 2
        for sx in (1, -1):
            wing_wall(facing(sx * WX, zm, sx, 0), -half + 1.4, half - 1.4, 6)
            corner(sx * WX, e * z1, sx, e, y(2.0), y(16.3))
            F = facing(sx * WX, zm, sx, 0)
            for a, b in ((-half, -half + 1.4), (half - 1.4, half)):
                k.poly(stone, F(a, -1.5), F(b, -1.5), F(b, y(17)), F(a, y(17)))
        F = facing(0, e * z1, 0, e)
        wing_wall(F, -WX + 1.4, WX - 1.4, 9)
        for a, b in ((-WX, -WX + 1.4), (WX - 1.4, WX)):
            k.poly(stone, F(a, -1.5), F(b, -1.5), F(b, y(17)), F(a, y(17)))
        # Its roof: a low hip of grey-green metal with standing seams, flat where it meets the hall.
        a, b = 32.0, z1 + 0.3
        q = [(-WX - 0.3, a), (WX + 0.3, a), (WX + 0.3, b), (-WX - 0.3, b), (-WX + 11, a + 0.1), (WX - 11, a + 0.1), (WX - 11, b - 11), (-WX + 11, b - 11)]
        k.add(flat, [(x, y(17.45 if i < 4 else 19.6), e * z) for i, (x, z) in enumerate(q)], [(1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 1, 5, 4)], 20)
        k.poly(flat, *[(x, y(17.45), e * z) for x, z in ((-WX, 18), (WX, 18), (WX, 32.2), (-WX, 32.2))])
        for sx in (1, -1):
            for i in range(9):
                z = mix(a + 1, b - 11, i / 8)
                k.pipe(copper, [(sx * (WX + 0.2), y(17.55), e * z), (sx * (WX - 11), y(19.68), e * z)], 0.06, 3, caps=False)
        for x, z in ((-7, 40), (6, 44)):
            k.box(brick, (1.6, 3.0, 1.1), (x, y(19.2), e * z))
            k.box(stone, (1.9, 0.35, 1.4), (x, y(22.2), e * z))

    # The fronts: three great arches in cut stone, eagles between their heads, a row of small windows under a deep cornice, and
    # a heavy parapet.
    AX, bay = 19.6, 12.4
    for sx in (1, -1):
        F = facing(sx * AX, 0, sx, 0)
        k.poly(stone, F(-19, -1.5), F(19, -1.5), F(19, y(1.0)), F(-19, y(1.0)))
        for i in range(3):
            m = (i - 1) * bay
            k.arch(brick, F, m - bay / 2, m + bay / 2, y(1.0), y(13.2), m, 3.9, y(7.2), y(1.0), 1.4, 14, None, None, False, stone)
            voussoirs(k, stone, F, m, y(7.2), 3.9, 1.7, 0.4, 19, 0.6)
            lattice(k, glass, frame, F, m, 3.9, y(7.2), y(1.0), -1.3, 10, (y(3.4), y(3.9), y(5.6), y(7.2), y(8.6), y(9.9)), 0.13, 14)
            k.box(frame, (7.8, 0.7, 0.35), (m, y(3.4), -1.2), F)
            # (The scroll over its head, a face on it.)
            k.box(stone, (1.25, 2.5, 1.0), (m, y(10.9), 0.45), F, 1.2)
            k.pipe(stone, [F(m - 0.95, y(13.0), 0.75), F(m + 0.95, y(13.0), 0.75)], 0.5, 9)
            k.ball(stone, 0.42, F(m, y(11.4), 1.0), (1, 1.25, 1), 8, 6)
        for i in range(4):
            m = (i - 1.5) * bay
            a, b = m - (bay / 2 - 3.9), m + (bay / 2 - 3.9)
            a, b = max(a, -18.6), min(b, 18.6)
            rustic(k, stone, F, a, b, y(0.2), y(7.2), 0.7, 0.4)
            if i in (1, 2):
                rustic(k, stone, F, m - 1.15, m + 1.15, y(7.2), y(10.0), 0.7, 0.4)
                # An eagle on a shield, its wings up.
                k.box(stone, (1.9, 2.0, 0.5), (m, y(9.7), 0.5), F, 0.85)
                k.ball(stone, 0.85, F(m, y(10.7), 0.8), (0.8, 1.15, 0.5), 10, 7)
                k.ball(stone, 0.55, F(m, y(12.0), 0.85), (0.9, 1.25, 0.9), 8, 6)
                k.ball(stone, 0.3, F(m, y(12.95), 1.05), (1, 1, 1.3), 7, 5)
                for e in (-1, 1):
                    k.add(stone, [F(m + e * s, y(h), d) for s, h, d in ((0.3, 11.5, 0.9), (0.9, 12.9, 0.95), (1.55, 13.3, 0.7), (1.6, 12.2, 0.6), (1.1, 11.2, 0.65), (0.5, 10.9, 0.8), (1.0, 12.1, 0.35))], [(0, 1, 2, 3, 4, 5), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6)], 30)
        k.cornice(stone, F, -18.8, 18.8, [(0, y(13.2)), (0.5, y(13.3)), (0.7, y(13.7)), (0.7, y(14.1)), (0.1, y(14.3))])
        k.facade(stone, glass, F, -18.6, 18.6, y(14.3), y(16.2), 21, 1, (0.2, 0.2), 0.5)
        for i in range(22):
            s = mix(-18.6, 18.6, i / 21)
            k.box(stone, (0.42, 1.0, 1.0), (s, y(15.4), 0.45), F, 1.0)
        k.cornice(stone, F, -18.8, 18.8, [(0, y(16.2)), (0.9, y(16.3)), (1.25, y(16.7)), (1.3, y(17.1)), (0.2, y(17.3)), (0.2, y(18.7)), (0.45, y(18.75)), (0.45, y(19.05)), (-0.6, y(19.05)), (-0.6, y(17.4))])
        for i in range(12):
            k.box(stone, (1.5 if i % 2 else 2.0, 0.9 if i % 2 else 1.75, 0.35), (mix(-17, 17, i / 11), y(17.55 if i % 2 else 17.3), 0.3), F)
    k.poly(flat, *[(x, y(17.45), z) for x, z in ((AX - 0.5, -26), (AX - 0.5, 26), (-AX + 0.5, 26), (-AX + 0.5, -26))])

    # The hall: its walls, three gables either side, its tiled roof, and the great window in each end.
    HX, HZ, EAVE, RIDGE, VALLEY = 10.8, 28.6, 23.2, 28.7, 23.7
    for sx in (1, -1):
        F = facing(sx * HX, 0, sx, 0)
        line = lambda s: y(VALLEY + max(0.0, 3.3 * (1 - abs(((s + bay * 1.5) % bay) - bay / 2) / (bay / 2))))  # noqa: E731
        for i in range(3):
            m = (i - 1) * bay
            top = lambda s, m=m: y(VALLEY + 3.3 * (1 - abs(s - m) / (bay / 2)))  # noqa: E731
            headed(k, brick, F, m - bay / 2, m + bay / 2, y(17.4), top, m, 2.9, y(20.0), y(19.2), 0.5)
            voussoirs(k, stone, F, m, y(20.0), 2.9, 0.85, 0.2, 9, 0.3)
            lattice(k, glass, frame, F, m, 2.9, y(20.0), y(19.2), -0.45, 7, (y(20.0), y(21.3)), 0.11, 12)
            for e in (-1, 1):                           # (The stone along its gable, under a copper edge.)
                P, Q = (m + e * bay / 2, VALLEY), (m, VALLEY + 3.3)
                k.add(stone, [F(P[0], y(P[1] - 0.75), 0.35), F(Q[0], y(Q[1] - 0.75), 0.35), F(Q[0], y(Q[1]), 0.35), F(P[0], y(P[1]), 0.35), F(P[0], y(P[1] - 0.75), 0), F(Q[0], y(Q[1] - 0.75), 0)], [(0, 1, 2, 3), (4, 5, 1, 0)], 20)
                k.add(deep, [F(P[0], y(P[1]), 0.8), F(Q[0], y(Q[1]), 0.8), F(Q[0], y(Q[1] + 0.35), 0.8), F(P[0], y(P[1] + 0.35), 0.8), F(P[0], y(P[1]), 0), F(Q[0], y(Q[1]), 0)], [(0, 1, 2, 3), (4, 5, 1, 0)], 20)
                back = HX - HX * (RIDGE - 27.35) / (RIDGE - EAVE)
                k.add(tile, [F(P[0], y(P[1] + 0.35), 0.8), F(Q[0], y(Q[1] + 0.35), 0.8), F(Q[0], y(Q[1] + 0.35), -back - 0.4), F(P[0], y(P[1] + 0.35), -0.2)], [(0, 1, 2, 3)], 20)
            k.ball(copper, 0.4, F(m, y(VALLEY + 3.8), 0.6), (1, 1.1, 1), 7, 5)
        for e in (-1, 1):
            a, b = sorted((e * bay * 1.5, e * HZ))
            k.poly(brick, F(a, y(17.4)), F(b, y(17.4)), F(b, y(EAVE)), F(a, y(EAVE)))
            k.cornice(stone, F, a, b, [(0, y(21.8)), (0.35, y(22.0)), (0.35, y(22.5)), (0, y(22.6))])
            k.cornice(deep, F, a, b, [(0, y(EAVE - 0.3)), (0.7, y(EAVE - 0.1)), (0.8, y(EAVE + 0.3)), (0, y(EAVE + 0.35))])
        rows = [[(sx * mix(HX + 0.5, 0, t), y(mix(EAVE + 0.1, RIDGE, t)), mix(-HZ, HZ, i / 12)) for i in range(13)] for t in (0, 0.5, 1)]
        k.grid(tile, rows, angle=20)
    k.box(deep, (0.7, 0.35, HZ * 2 - 1), (0, y(RIDGE - 0.1), 0))
    for e in (1, -1):
        F = facing(0, e * HZ, 0, e)
        top = lambda s: y(min(29.4, 24.6 + (10.8 - abs(s)) * 0.52))  # noqa: E731
        headed(k, brick, F, -HX, HX, y(17.4), top, 0, 4.2, y(20.4), y(19.4), 1.2, 16)
        for d in (-1.5,):
            k.poly(brick, *[F(s, h, d) for s, h in ((-HX, y(17.4)), (HX, y(17.4)), (HX, top(HX)), (1.5, y(29.4)), (-1.5, y(29.4)), (-HX, top(HX)))])
        voussoirs(k, stone, F, 0, y(20.4), 4.2, 1.35, 0.35, 17, 0.6)
        lattice(k, glass, frame, F, 0, 4.2, y(20.4), y(19.4), -1.0, 10, (y(20.4), y(21.7), y(23.0)), 0.13, 16)
        edge = [(-HX - 0.2, 24.5), (-1.6, 29.4), (1.6, 29.4), (HX + 0.2, 24.5)]
        for (a, ya), (b, yb) in zip(edge, edge[1:]):    # (The stone along its top, a block at the point.)
            for lo, hi, d in ((-0.85, 0.0, 0.3), (0.0, 0.45, 0.6)):
                k.add(stone, [F(a, y(ya + lo), d), F(b, y(yb + lo), d), F(b, y(yb + hi), d), F(a, y(ya + hi), d), F(a, y(ya + lo), -1.5), F(b, y(yb + lo), -1.5), F(b, y(yb + hi), -1.5), F(a, y(ya + hi), -1.5)], [(0, 1, 2, 3), (3, 2, 6, 7), (0, 1, 5, 4), (4, 5, 6, 7)], 20)
        k.box(stone, (3.4, 0.9, 1.9), (0, y(29.3), -0.6), F)
        for sx in (1, -1):                              # A pier at each corner, a copper ball on it.
            x, z = sx * (HX + 0.2), e * (HZ - 1.0)
            for h0, h1, w in ((17.4, 21.6, 3.0), (21.6, 22.3, 3.5), (22.3, 24.6, 2.7), (24.6, 25.2, 3.5), (25.2, 25.9, 2.2)):
                k.box(stone, (w, h1 - h0, w), (x, y(h0), z))
            k.turned(copper, [(1.15, y(25.9)), (0.9, y(26.1)), (0.55, y(26.35)), (0.75, y(26.6)), (1.05, y(27.2)), (1.0, y(27.75)), (0.6, y(28.2)), (0.12, y(28.4)), (0.02, y(28.75))], 12, (x, 0, z), angle=50)

    # The four towers.
    TX, TZ, R = 21.7, 22.3, 3.8
    for sx in (1, -1):
        for sz in (1, -1):
            x, z = sx * TX, sz * TZ
            for ax, az in ((sx, 0), (0, 1), (0, -1)):
                F = facing(x + ax * R, z + az * R, ax, az)
                out = [1 if (F(1, 0)[0] - F(0, 0)[0]) * sx > 0 else -1] if az else [-1, 1]    # (Only what stands clear of the walls beside it.)
                for e in out:
                    a, b = sorted((e * R, e * (R - 1.75)))
                    rustic(k, stone, F, a, b, y(-0.5), y(13.2), 0.7, 0.28)
                k.poly(brick, F(-R, -1.5), F(R, -1.5), F(R, y(13.4)), F(-R, y(13.4)))
                k.poly(stone, F(-R, y(13.4), 0.1), F(R, y(13.4), 0.1), F(R, y(17.6), 0.1), F(-R, y(17.6), 0.1))
                if az == sz:
                    continue
                k.box(stone, (4.4, 1.1, 0.4), (0, y(4.2), 0.05), F)
                for h in (5.9, 9.4):
                    k.box(stone, (1.7, 0.35, 0.4), (0, y(h - 0.35), 0.06), F)
                    k.box(stone, (1.7, 0.45, 0.4), (0, y(h + 1.9), 0.06), F)
                    k.box(glass, (1.1, 1.9, 0.12), (0, y(h), 0.02), F)
                if ax:                                  # (Its door, in a stone surround with a pediment.)
                    k.box(stone, (3.3, 3.6, 0.7), (0, y(-0.3), 0.15), F)
                    k.box(glass, (1.5, 2.7, 0.1), (0, y(0.1), 0.48), F)
                    k.add(stone, [F(s, y(h), d) for s, h, d in ((-2.0, 3.3, 0.8), (2.0, 3.3, 0.8), (0, 4.4, 0.8), (-2.0, 3.3, 0), (2.0, 3.3, 0), (0, 4.4, 0))], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (0, 1, 4, 3)], 20)
                k.box(glass, (1.5, 1.0, 0.1), (0, y(14.8), 0.1), F)
                for s in (-0.95, 0, 0.95):
                    k.box(stone, (0.3, 1.2, 0.3), (s, y(14.7), 0.15), F)
            sq = RECT(x - R, x + R, z - R, z + R)
            k.band(stone, sq, [(0, y(13.2)), (0.45, y(13.3)), (0.6, y(13.9)), (0.1, y(14.1))])
            k.band(stone, sq, [(0, y(16.2)), (0.6, y(16.35)), (0.95, y(16.8)), (1.0, y(17.2)), (0.1, y(17.45))])
            k.poly(stone, *[(px, y(17.45), pz) for px, pz in RECT(x - R - 0.2, x + R + 0.2, z - R - 0.2, z + R + 0.2)])
            # Its foot over the roofs: stripes, a round window under a curved hood on each side.
            for i in range(6):
                k.box(stone if i % 2 == 0 else brick, (7.5 - (0 if i % 2 == 0 else 0.25), 0.62, 7.5 - (0 if i % 2 == 0 else 0.25)), (x, y(17.4 + 0.62 * i), z))
            k.band(stone, RECT(x - 3.7, x + 3.7, z - 3.7, z + 3.7), [(0, y(21.0)), (0.2, y(21.1)), (0.55, y(21.6)), (0.55, y(21.85)), (-0.7, y(22.5))])
            for a in range(4):
                F = around_square(x, z, a, 3.74)
                k.box(brick, (3.6, 2.6, 0.2), (0, y(18.4), 0.0), F)
                k.turned_on(stone, F, 0, y(19.6), 0.95, 0.55, 0.3, 12)
                k.poly(glass, *[F(math.cos(TAU * j / 10) * 0.6, y(19.6) + math.sin(TAU * j / 10) * 0.6, 0.12) for j in range(10)])
                arc = [(-2.1 + 4.2 * j / 8, 21.1 + 0.95 * math.sin(math.pi * j / 8)) for j in range(9)]
                k.grid(stone, [[F(s, y(h - 0.35), 0.0) for s, h in arc], [F(s, y(h - 0.35), 0.75) for s, h in arc], [F(s, y(h), 0.8) for s, h in arc], [F(s, y(h + 0.25), -0.6) for s, h in arc]], angle=25)
            # The belfry: striped piers, a tall lattice window in each side, a low gable over it.
            for ex in (1, -1):
                for ez in (1, -1):
                    for i in range(10):
                        w = 1.75 if i % 2 == 0 else 1.6
                        k.box(stone if i % 2 == 0 else brick, (w, 0.62, w), (x + ex * 2.2, y(22.2 + 0.62 * i), z + ez * 2.2))
            for a in range(4):
                F = around_square(x, z, a, 2.8)
                k.arch(stone, F, -1.6, 1.6, y(22.2), y(28.4), 0, 0.9, y(26.4), y(23.0), 0.5, 8, (0.3, 0.12))
                lattice(k, deep, copper, F, 0, 0.9, y(26.4), y(23.0), -0.4, 4, [y(23.5 + 0.7 * j) for j in range(6)], 0.07, 8)
                k.box(stone, (0.7, 1.0, 0.45), (0, y(27.2), 0.12), F, 1.25)
                k.cornice(stone, F, -3.1, 3.1, [(0.2, y(28.3)), (0.45, y(28.5)), (0.75, y(28.75)), (0.75, y(28.95)), (0, y(29.0))])
                k.add(brick, [F(s, y(h), 0.45) for s, h in ((-3.0, 28.95), (3.0, 28.95), (0, 30.5))], [(0, 1, 2)], 20)
                for e in (-1, 1):
                    k.add(stone, [F(e * 3.6, y(28.8), 0.85), F(0, y(30.55), 0.85), F(0, y(31.0), 0.85), F(e * 3.6, y(29.2), 0.85), F(e * 3.6, y(28.8), 0.4), F(0, y(30.55), 0.4)], [(0, 1, 2, 3), (4, 5, 1, 0)], 20)
                    k.add(copper, [F(e * 3.6, y(29.2), 0.85), F(0, y(31.0), 0.85), F(0, y(31.0), -2.8), F(e * 2.8, y(29.6), -2.8)], [(0, 1, 2, 3)], 20)
            # The drum, eight-sided, a bird at each corner; the dome and its long finial.
            k.turned(deep, [(3.0, y(29.4)), (2.95, y(30.9)), (2.75, y(31.0)), (2.75, y(32.4)), (3.05, y(32.6)), (3.2, y(33.0)), (2.75, y(33.1))], 8, (x, 0, z), turn=TAU / 16, angle=20)
            for a in range(8):
                c, s = math.cos(TAU * a / 8), math.sin(TAU * a / 8)
                F = Frame((x + c * 2.56, 0, z + s * 2.56), (-s, c), (c, s))
                k.turned_on(copper, F, 0, y(31.75), 0.52, 0.32, 0.12, 8)
                if a % 2:
                    k.box(deep, (0.4, 0.4, 0.4), (0, y(33.0), 0.45), F)
                    k.add(copper, [F(q, y(h), d) for q, h, d in ((0, 33.4, 0.25), (0, 34.0, 0.95), (0, 34.25, 0.75), (-0.75, 34.2, 0.2), (0.75, 34.2, 0.2), (0, 33.5, -0.2))], [(0, 1, 2), (0, 2, 3), (0, 4, 2), (5, 0, 3), (5, 4, 0), (3, 2, 5), (4, 5, 2)], 40)
            k.turned(copper, [(2.62, y(33.05))] + [(2.55 * math.cos(math.pi / 2 * j / 7), y(33.4 + 2.75 * math.sin(math.pi / 2 * j / 7))) for j in range(7)] + [(0.45, y(36.2)), (0.7, y(36.45)), (0.4, y(36.7)), (0.6, y(37.1)), (0.62, y(37.5)), (0.3, y(37.8)), (0.22, y(38.4)), (0.16, y(39.9)), (0.24, y(40.0)), (0.1, y(40.2)), (0.06, y(41.6)), (0.01, y(41.7))], 20, (x, 0, z), angle=40)
            for a in range(8):
                t = TAU * (a + 0.5) / 8
                k.pipe(copper, [(x + math.cos(t) * 2.6 * math.cos(q), y(33.4 + 2.82 * math.sin(q)), z + math.sin(t) * 2.6 * math.cos(q)) for q in (0, 0.4, 0.8, 1.2, 1.45)], 0.09, 4, caps=False)

    # The glass roof on red steel out to the ferries, and the low glazed hall on the other side.
    F = facing(AX, 0, 1, 0)
    for d in (1.5, 7.5, 13.5, 19.0):
        for s in (-5.5, 5.5):
            k.box(red, (0.28, 4.6 - 0.2, 0.28), (s, y(0), d), F)
        k.pipe(red, [F(-6.6, y(4.6), d), F(0, y(8.0), d), F(6.6, y(4.6), d)], 0.13, 4)
        k.pipe(red, [F(-6.4, y(4.7), d), F(6.4, y(4.7), d)], 0.12, 4)
        for s in (-3.2, 0, 3.2):
            k.pipe(red, [F(s, y(4.7), d), F(s * 0.5, y(8.0 - abs(s) * 0.26), d)], 0.07, 3)
    for e in (-1, 1):
        k.poly(clear_, F(e * 6.8, y(4.65), 0.6), F(0, y(8.15), 0.6), F(0, y(8.15), 19.8), F(e * 6.8, y(4.65), 19.8))
        for i in range(12):
            d = mix(0.6, 19.8, i / 11)
            k.pipe(red, [F(e * 6.8, y(4.72), d), F(0, y(8.2), d)], 0.05, 3, caps=False)
        k.pipe(red, [F(e * 6.8, y(4.6), 0.6), F(e * 6.8, y(4.6), 19.8)], 0.13, 4)
    for x0, x1, h in ((-40.6, -AX - 0.2, 5.2),):
        for F, a in ((facing(x0, 0, -1, 0), 18.4), (facing((x0 + x1) / 2, 18.4, 0, 1), (x1 - x0) / 2), (facing((x0 + x1) / 2, -18.4, 0, -1), (x1 - x0) / 2)):
            k.box(stone, (a * 2, 2.1, 0.5), (0, -1.5 + 0.2, 0), F)
            k.facade(frame, glass, F, -a, a, y(0.4), y(h - 0.7), round(a * 2 / 2.3), 2, (0.07, 0.06), 0.2)
            k.cornice(stone, F, -a - 0.5, a + 0.5, [(0, y(h - 0.7)), (0.5, y(h - 0.6)), (0.6, y(h)), (-0.4, y(h + 0.05))])
        k.poly(flat, *[(x, y(h), z) for x, z in RECT(x0, x1, -18.4, 18.4)])
    return k.node("ellis-island", 5.0, 0.5, 12)


def heads(kind, mid, half, spring, w=0.0, n=10):
    """The head of an opening from its left springing to its right, w m outside it: round, pointed, low (a flat curve) or square."""
    if kind == "square":
        return [(mid - half - w, spring + w), (mid + half + w, spring + w)]
    if kind == "point":
        r = half * 1.75
        end = math.acos((r - half) / (r + w))
        left = [(mid - half + r - (r + w) * math.cos(end * i / (n // 2)), spring + (r + w) * math.sin(end * i / (n // 2))) for i in range(n // 2 + 1)]
        return left + [(2 * mid - s, y) for s, y in left[-2::-1]]
    rise = 0.3 if kind == "low" else 1.0
    return [(mid - (half + w) * math.cos(math.pi * i / n), spring + (half * rise + w) * math.sin(math.pi * i / n)) for i in range(n + 1)]


def pierce(k, m, F, s0, s1, y0, y1, mid, half, foot, spring, kind="round", thick=0.4, glass=None, n=8, trim=None, d=0.0):
    """A stretch of wall with one opening in it. trim: ( material, how wide, how proud ) of the stone round it."""
    top = heads(kind, mid, half, spring, 0, n)
    for a, b in ((s0, mid - half), (mid + half, s1)):
        if b - a > 1e-3:
            k.poly(m, F(a, y0, d), F(b, y0, d), F(b, spring, d), F(b, y1, d), F(a, y1, d))
    k.grid(m, [[F(s, y, d) for s, y in top], [F(s, y1, d) for s, y in top]])
    if foot > y0 + 1e-3:
        k.poly(m, F(mid - half, y0, d), F(mid + half, y0, d), F(mid + half, foot, d), F(mid - half, foot, d))
    ring = [(mid - half, foot)] + top + [(mid + half, foot)]
    k.grid(trim[0] if trim else m, [[F(s, y, d) for s, y in ring + ring[:1]], [F(s, y, d - thick) for s, y in ring + ring[:1]]], angle=40)
    if glass:
        k.poly(glass, *[F(s, y, d - thick + 0.02) for s, y in ring])
    if trim:
        stone, wide, out = trim
        far = heads(kind, mid, half, spring, wide, n)
        far = [(mid - half - wide, foot)] + far + [(mid + half + wide, foot)]
        k.grid(stone, [[F(s, y, d + q) for s, y in line] for line, q in ((ring, 0), (ring, out), (far, out), (far, 0))], angle=30)


def cloisters():
    # The Cloisters: rough grey-brown granite under red tiles on its hill, round a square tower in the Romanesque way (two
    # panels to a side, little arches along their tops, paired windows above and single ones below), a round chapel's end under
    # it to the west, a bigger one to the north, a pale Gothic chapel with a bell gable at the south-west corner, and arcaded
    # courts with gardens in them. +x is its east front and gatehouse, -x the side to the river, +z the gardens' end, 5 m lower.
    k = Kit()
    wall, dark, pale = mat("cloister", 0xB3A290, 0.95), mat("rampart", 0x93867A, 0.95), mat("cl_pale", 0xD8C8AC, 0.88)
    tile, glass, black = mat("pantile", 0x9C6652, 0.88), mat("cl_glass", 0x2F3B40, 0.2, 0.2), mat("cl_dark", 0x241F1B, 0.9)
    pink, brick, iron = mat("cl_marble", 0xD9AE9C, 0.7), mat("cl_brick", 0xA2644F, 0.92), mat("cl_iron", 0x2B2B2B, 0.6, 0.4)
    lawn, leaf, herb, wood = mat("cl_lawn", 0x6E8148, 1.0), mat("cl_leaf", 0x56703A, 1.0), mat("cl_herb", 0x7E8C5A, 1.0), mat("cl_wood", 0x9A6A3C, 0.85)
    stucco = mat("cl_floor", 0xB9A48C, 0.95)
    y = lambda h: g + h  # noqa: E731
    rnd = random.Random(7)

    def plain(F, s0, s1, low, high, m=None):
        k.poly(m or wall, F(s0, y(low), 0), F(s1, y(low), 0), F(s1, y(high), 0), F(s0, y(high), 0))

    def row(F, s0, s1, low, high, holes, m=None, thick=0.4, trim=None):
        """A run of wall with openings [ ( middle, half as wide, foot, springing, kind ) ] in it."""
        cuts = [s0] + [(a[0] + b[0]) / 2 for a, b in zip(holes, holes[1:])] + [s1]
        for (mid, half, foot, spring, kind), a, b in zip(holes, cuts, cuts[1:]):
            pierce(k, m or wall, F, a, b, y(low), y(high), mid, half, y(foot), y(spring), kind, thick, glass, 8, trim)

    def roof(a, b, c, d, drop=0.25):
        """A slope of tiles from its eave ( a to b ) up to ( c to d ), each ( x, h, z )."""
        P = [(p[0], y(p[1]), p[2]) for p in (a, b, d, c)]
        k.add(tile, P + [(p[0], p[1] - drop, p[2]) for p in P[:2]], [(0, 1, 2, 3), (4, 5, 1, 0)], 20)

    def ridged(x0, x1, z0, z1, eave, ridge, along="z", over=0.45, ends=(True, True), m=None):
        """A gabled roof over a block, and the wall's points in its ends."""
        up = (ridge - eave)
        if along == "z":
            c, half = (x0 + x1) / 2, (x1 - x0) / 2
            fall = up / half * over
            for e in (-1, 1):
                roof((c + e * (half + over), eave - fall + 0.12, z0 - 0.2), (c + e * (half + over), eave - fall + 0.12, z1 + 0.2), (c, ridge + 0.12, z0 - 0.2), (c, ridge + 0.12, z1 + 0.2))
            for z, on in ((z0, ends[0]), (z1, ends[1])):
                if on:
                    k.poly(m or wall, (x0, y(eave), z), (x1, y(eave), z), (c, y(ridge), z))
        else:
            c, half = (z0 + z1) / 2, (z1 - z0) / 2
            fall = up / half * over
            for e in (-1, 1):
                roof((x0 - 0.2, eave - fall + 0.12, c + e * (half + over)), (x1 + 0.2, eave - fall + 0.12, c + e * (half + over)), (x0 - 0.2, ridge + 0.12, c), (x1 + 0.2, ridge + 0.12, c))
            for x, on in ((x0, ends[0]), (x1, ends[1])):
                if on:
                    k.poly(m or wall, (x, y(eave), z0), (x, y(eave), z1), (x, y(ridge), c))

    def corbels(F, s0, s1, h, step=1.1, d=0.3):
        for i in range(max(1, round((s1 - s0) / step)) + 1):
            k.box(wall, (0.24, 0.32, d), (mix(s0 + 0.2, s1 - 0.2, i / max(1, round((s1 - s0) / step))), y(h - 0.32), d / 2), F)

    def teeth(F, s0, s1, h, step=0.46, size=0.22, d=0.16):
        n = round((s1 - s0) / step)
        for i in range(n):
            k.box(wall, (size, size, d), (mix(s0, s1, (i + 0.5) / n), y(h), d / 2), F)

    # The tower.
    X, Z, R, EAVE = 20.0, -14.2, 6.0, 30.0
    corner_, mid_, sunk = 1.55, 0.9, 0.24
    panel = (2 * R - 2 * corner_ - mid_) / 2
    for a in range(4):
        F = around_square(X, Z, a, R)
        plain(F, -R, R, -2, 10.4)
        plain(F, -R, R, 28.9, EAVE)
        for s0, s1 in ((-R, -R + corner_), (-mid_ / 2, mid_ / 2), (R - corner_, R)):
            plain(F, s0, s1, 10.4, 28.9)
        for y0, y1 in ((13.6, 14.6), (18.4, 19.6)):
            plain(F, -R + corner_, -mid_ / 2, y0, y1)
            plain(F, mid_ / 2, R - corner_, y0, y1)
        for e in (-1, 1):
            c = e * (mid_ / 2 + panel / 2)
            p0, p1 = c - panel / 2, c + panel / 2
            for low, high, arches, windows in ((10.4, 13.6, 0, [(11.2, 12.3)]), (14.6, 18.4, 4, [(15.2, 16.4)]), (19.6, 28.9, 3, [(20.3, 22.1), (24.8, 26.6)])):
                # (The sunk face, its windows, and the stone's edge round it.)
                pair = len(windows) > 1
                cuts = [low] + [(p[1] + q[0]) / 2 for p, q in zip(windows, windows[1:])] + [high]
                for (foot, spring), h0, h1 in zip(windows, cuts, cuts[1:]):
                    lights = [(c - 0.56, 0.44), (c + 0.56, 0.44)] if pair else [(c, 0.46)]
                    edges = [p0, c, p1] if pair else [p0, p1]
                    for (m, half), s0, s1 in zip(lights, edges, edges[1:]):
                        pierce(k, wall, F, s0, s1, y(h0), y(h1), m, half, y(foot), y(spring), "round", 0.75, black if pair else glass, 8, None, -sunk)
                    if pair:
                        k.pipe(pale, [F(c, y(foot), -sunk - 0.3), F(c, y(spring - 0.25), -sunk - 0.3)], 0.1, 6)
                        k.box(pale, (0.26, 0.3, 0.55), (c, y(spring - 0.27), -sunk - 0.28), F, 1.1)
                for s in (p0, p1):
                    k.poly(wall, F(s, y(low), 0), F(s, y(high), 0), F(s, y(high), -sunk), F(s, y(low), -sunk))
                k.poly(wall, F(p0, y(low), 0), F(p1, y(low), 0), F(p1, y(low), -sunk), F(p0, y(low), -sunk))
                if arches:
                    w = panel / arches
                    top = high - 0.12
                    for i in range(arches):
                        m = p0 + (i + 0.5) * w
                        r = w / 2 - 0.13
                        line = [(m - w / 2, top - w / 2)] + [(m - r * math.cos(math.pi * j / 6), top - w / 2 + r * math.sin(math.pi * j / 6)) for j in range(7)] + [(m + w / 2, top - w / 2)]
                        k.grid(wall, [[F(s, y(h), -sunk) for s, h in line], [F(s, y(h), 0.02) for s, h in line], [F(s, y(high), 0.02) for s, h in line]], angle=30)
                        if i:
                            k.box(wall, (0.3, 0.3, 0.3), (m - w / 2, y(top - w / 2 - 0.3), -sunk + 0.15), F, 1.0)
                else:                                       # (Steps, where the lowest panels end.)
                    for i in range(4):
                        k.box(wall, (panel / 4, 0.34 - 0.34 * abs(((i + 0.5) / 4) * 2 - 1) + 0.3, sunk), (p0 + (i + 0.5) * panel / 4, y(high - 0.5), -sunk / 2 + 0.01), F)
        for h in (13.75, 18.7):
            teeth(F, -R + 0.1, R - 0.1, h)
            k.box(wall, (2 * R + 0.1, 0.16, 0.22), (0, y(h + 0.24), 0.06), F)
        teeth(F, -R, R, 29.35, 0.42, 0.24, 0.26)
        k.box(wall, (2 * R + 0.5, 0.3, 0.4), (0, y(29.6), 0.1), F)
        k.box(black, (0.35, 1.5, 0.1), (0, y(7.2), 0.0), F)
    k.add(tile, [(X + a * (R + 0.65), y(EAVE + 0.05), Z + b * (R + 0.65)) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))] + [(X, y(33.7), Z)] + [(X + a * (R + 0.65), y(EAVE - 0.18), Z + b * (R + 0.65)) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))],
          [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)] + [(5 + i, 5 + (i + 1) % 4, (i + 1) % 4, i) for i in range(4)] + [(5, 6, 7, 8)], 20)
    k.pipe(iron, [(X, y(33.6), Z), (X, y(34.6), Z)], 0.06, 4)

    # The river side: the hall that ends in a gable over a round chapel's end, on a rampart.
    plain(facing(-19.6, -14.0, -1, 0), -5.6, 5.6, -8, 9.4)
    plain(facing(-3, -19.6, 0, -1), -17, 17, -3, 9.4)
    plain(facing(-3, -8.4, 0, 1), -17, 17, 0, 9.4)
    ridged(-19.6, 14.0, -19.6, -8.4, 9.4, 12.6, "x", 0.45, (True, False))
    cx, cz, r = -19.6, -14.4, 4.7
    a0, a1 = math.pi / 2, math.pi * 1.5
    k.turned(wall, [(r, y(-1)), (r, y(6.9)), (r + 0.25, y(7.0)), (r + 0.25, y(7.5)), (r + 0.35, y(7.55))], 14, (cx, 0, cz), (1, 0.92), a0, a1, angle=50)
    k.turned(tile, [(r + 0.35, y(7.5)), (r + 0.35, y(7.7)), (0.01, y(9.0))], 14, (cx, 0, cz), (1, 0.92), a0, a1, angle=30)
    for i in range(8):
        t = mix(a0 + 0.12, a1 - 0.12, i / 7)
        k.pipe(wall, [(cx + math.cos(t) * r, y(-0.2), cz + math.sin(t) * r * 0.92), (cx + math.cos(t) * r, y(6.6), cz + math.sin(t) * r * 0.92)], 0.16, 5)
        if i < 7:
            t += (a1 - a0 - 0.24) / 14
            F = Frame((cx + math.cos(t) * r * 0.985, 0, cz + math.sin(t) * r * 0.92 * 0.985), (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)))
            arc = heads("round", 0, 0.78, y(6.0), 0, 6)
            k.grid(wall, [[F(s, h, -0.1) for s, h in arc], [F(s, h, 0.2) for s, h in arc], [F(s, y(6.95), 0.2) for s, h in arc]], angle=30)
            if i % 2:
                k.poly(glass, *[F(s, h, 0.06) for s, h in [(-0.28, y(2.9))] + heads("round", 0, 0.28, y(4.9), 0, 5) + [(0.28, y(2.9))]])
    line = [(-19.5, -21.2), (-26.8, -21.2), (-27.6, -14.0), (-26.6, -5.8), (-19.5, -5.2)]
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        k.poly(dark, (ax, y(-9), az), (bx, y(-9), bz), (bx, y(0.9), bz), (ax, y(0.9), az))
        k.pipe(pale, [(ax, y(0.95), az), (bx, y(0.95), bz)], 0.24, 4, caps=True)
    k.poly(stucco, *[(x, y(0.0), z) for x, z in line])

    # The long range south of it: a low roof before a higher one, a small window, and three Gothic windows in pale stone.
    F = facing(-19.6, 6.3, -1, 0)                       # (s runs toward -z or +z: told apart below.)
    way = 1 if F(1, 0)[2] > 6.3 else -1
    at = lambda z: (z - 6.3) * way  # noqa: E731
    lo, hi = sorted((at(-8.4), at(6.2)))
    row(F, lo, hi, -8, 5.9, [(at(-6.2), 0.4, 2.0, 3.4, "round")] if way > 0 else [(at(-6.2), 0.4, 2.0, 3.4, "round")])
    holes = sorted((at(z), 1.05, 0.9, 3.4, "point") for z in (9.0, 13.9, 18.8))
    lo, hi = sorted((at(6.2), at(21.2)))
    row(F, lo, hi, 0.4, 5.9, holes, None, 0.55, (pale, 0.5, 0.06))
    plain(F, lo, hi, -9, 0.4)
    k.box(pale, (hi - lo, 0.25, 0.3), ((lo + hi) / 2, y(0.3), 0.06), F)
    for mid, half, foot, spring, _ in holes:
        for e in (-0.35, 0.35):
            k.box(pale, (0.12, spring - foot + 0.1, 0.14), (mid + e, y(foot), -0.42), F)
        for e in (-0.7, 0, 0.7):
            k.pipe(pale, [F(s, h, -0.42) for s, h in heads("point", mid + e, 0.33, y(spring - 0.1), 0, 4)], 0.06, 4)
        k.turned_on(pale, Frame(F(0, 0, -0.5), *_axes(F)), mid, y(spring + 0.95), 0.42, 0.28, 0.12, 8)
    roof((-20.1, 5.8, -8.4), (-20.1, 5.8, 21.2), (-14.4, 8.6, -8.4), (-14.4, 8.6, 21.2))
    plain(facing(-14.4, 6.4, -1, 0), -14.8, 14.8, 8.4, 9.1)
    roof((-14.8, 9.0, -8.4), (-14.8, 9.0, 21.2), (-11.8, 10.6, -8.4), (-11.8, 10.6, 21.2))
    roof((-8.8, 9.0, -8.4), (-8.8, 9.0, 21.2), (-11.8, 10.6, -8.4), (-11.8, 10.6, 21.2))
    plain(facing(-9.2, 4.2, 1, 0), -12.6, 12.6, 0, 9.0)
    k.poly(wall, *[(x, y(h), 21.2) for x, h in ((-19.6, -5), (-9.2, -5), (-9.2, 9.0), (-11.8, 10.6), (-14.4, 9.1), (-14.4, 8.5), (-19.6, 5.9))])

    # The Gothic chapel at the corner: pale stone, tall windows between stepped buttresses, five sides to its end; the bell
    # gable beside it, an iron cage and a vane on top.
    P = [(-18.6, 21.2), (-18.6, 31.2), (-15.8, 35.0), (-11.9, 35.0), (-9.2, 31.2), (-9.2, 21.2)]
    CE = 6.6
    for i, ((ax, az), (bx, bz)) in enumerate(zip(P, P[1:])):
        L = math.dist((ax, az), (bx, bz))
        u = ((bx - ax) / L, (bz - az) / L)
        n = (-u[1], u[0])
        if n[0] * (ax + 13.9) + n[1] * (az - 27) < 0:
            n = (-n[0], -n[1])
        F = Frame((ax, 0, az), u, n)
        if i in (0, 4):
            spots = [4.9, 8.4] if i == 0 else [L - 8.4]
            spots = [s for s in spots if s < L]
        else:
            spots = [L / 2]
        row(F, 0, L, -9, CE, [(s, 0.75, -0.9, 3.7, "point") for s in spots], pale, 0.5, (pale, 0.22, 0.08))
        for s in spots:
            k.box(pale, (0.12, 5.4, 0.14), (s, y(-0.9), -0.4), F)
            for e in (-0.38, 0.38):
                k.pipe(pale, [F(q, h, -0.4) for q, h in heads("point", s + e, 0.34, y(3.4), 0, 4)], 0.05, 4)
        k.cornice(pale, F, -0.1, L + 0.1, [(0, y(CE - 0.5)), (0.35, y(CE - 0.3)), (0.35, y(CE)), (0, y(CE))], False)
    c = (-13.9, 27.4)
    for (ax, az), (bx, bz) in zip(P[1:], P[2:5]):
        grow = lambda p: (c[0] + (p[0] - c[0]) * 1.09, CE - 0.05, c[1] + (p[1] - c[1]) * 1.09)  # noqa: E731
        a, b = grow((ax, az)), grow((bx, bz))
        k.add(tile, [(p[0], y(p[1]), p[2]) for p in (a, b, (c[0], 9.6, c[1]), (c[0], 9.6, c[1]))][:3], [(0, 1, 2)], 20)
    for e in (-1, 1):
        roof((c[0] + e * 5.15, CE - 0.05, 21.2), (c[0] + e * 5.15, CE - 0.05, 31.5), (c[0], 9.6, 21.2), (c[0], 9.6, c[1]))
    k.poly(wall, (-18.6, y(CE), 21.3), (-9.2, y(CE), 21.3), (c[0], y(9.6), 21.3))
    for x, z, nx, nz in ((-18.6, 24.6, -1, 0), (-18.6, 27.9, -1, 0), (-18.6, 31.3, -0.92, 0.39), (-15.8, 35.0, -0.39, 0.92), (-11.9, 35.0, 0.39, 0.92)):
        F = Frame((x, 0, z), (-nz, nx), (nx, nz))
        k.cornice(pale, F, -0.45, 0.45, [(1.5, y(-9)), (1.5, y(-1.2)), (1.05, y(-0.5)), (1.05, y(3.2)), (0.1, y(4.6))])
    for z, on in ((21.2, -1), (23.8, 1)):
        F = facing(-16.6, z, 0, on)
        k.poly(pale, F(-2.2, y(5)), F(2.2, y(5)), F(2.2, y(10.6)), F(-2.2, y(10.6)))
        for e in (-1, 1):
            pierce(k, pale, F, *sorted((0, e * 2.2)), y(10.6), y(12.9), e * 0.75, 0.36, y(10.9), y(12.1), "round", 0.5, black, 6)
        k.poly(pale, F(-2.2, y(12.9)), F(2.2, y(12.9)), F(0, y(14.4)))
    for x, on in ((-18.8, -1), (-14.4, 1)):
        plain(facing(x, 22.5, on, 0), -1.3, 1.3, -9 if on < 0 else 5, 12.9, pale)
    for e in (-1, 1):
        roof((-16.6 + e * 2.5, 12.75, 21.0), (-16.6 + e * 2.5, 12.75, 24.0), (-16.6, 14.5, 21.0), (-16.6, 14.5, 24.0))
    for i in range(6):
        t = TAU * i / 6
        k.pipe(iron, [(-16.6 + math.cos(t) * 0.6 * q, y(h), 22.5 + math.sin(t) * 0.6 * q) for q, h in ((1, 14.4), (1, 15.6), (0.75, 16.1), (0.1, 16.4))], 0.04, 3, caps=False)
    k.pipe(iron, [(-16.6, y(16.3), 22.5), (-16.6, y(17.6), 22.5)], 0.04, 4)
    k.box(iron, (0.9, 0.3, 0.05), (-16.4, y(17.3), 22.5))

    # The north end: the room with the glass roof, and the long chapel with its great round end.
    W_, N_ = facing(-11.4, -27.5, -1, 0), facing(-5.4, -35.8, 0, -1)
    plain(W_, -8.3, 8.3, -5, 8.1)
    plain(N_, -6, 6, -3, 8.1)
    for F, a in ((W_, 8.3), (N_, 6)):
        k.box(wall, (2 * a + 0.3, 0.35, 0.5), (0, y(7.95), 0), F)
        k.box(wall, (2 * a, 0.2, 0.3), (0, y(4.4), 0), F)
        for s in (-3.4, 3.4):
            k.add(black, [F(s + p, y(6.6 + q), 0.05) for p, q in ((-0.4, 0), (0, -0.4), (0.4, 0), (0, 0.4))], [(0, 1, 2, 3)], 20)
    k.poly(dark, *[(x, y(8.0), z) for x, z in RECT(-11.4, 0.5, -35.8, -19.4)])
    sky = mat("cl_sky", 0xA9C6CF, 0.12, 0.2)
    k.add(sky, [(x, y(8.15), z) for x, z in RECT(-9.4, -0.8, -32.6, -21.6)] + [(-5.1, y(9.3), -29), (-5.1, y(9.3), -25.2)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], 20)
    for x in (0.4, 11.1):
        F = facing(x, -28.2, -1 if x < 1 else 1, 0)
        if x < 1:
            plain(F, -8.8, 8.8, 0, 9.5)
        else:
            row(F, -8.8, 8.8, -3, 9.5, [(s, 0.4, 4.2, 6.6, "round") for s in (-6, -2, 2, 6)], None, 0.6)
        corbels(F, -8.8, 8.8, 9.3, 1.1)
    plain(facing(5.75, -37, 0, -1), -5.35, 5.35, -2, 9.5)
    ridged(0.4, 11.1, -37, -19.4, 9.5, 12.0, "z", 0.5, (True, False))
    a0, a1 = math.pi, TAU
    k.turned(wall, [(4.9, y(-3)), (4.9, y(1.6)), (4.7, y(1.8)), (4.7, y(7.7)), (5.0, y(7.8)), (5.0, y(8.3)), (5.1, y(8.35))], 18, (5.75, 0, -37), (0.98, 1.5), a0, a1, angle=50)
    k.turned(tile, [(5.15, y(8.3)), (5.15, y(8.5)), (0.01, y(10.6))], 18, (5.75, 0, -37), (0.98, 1.5), a0, a1, angle=30)
    for i in range(5):
        t = mix(a0, a1, (i + 0.5) / 5)
        px, pz = 5.75 + math.cos(t) * 4.72 * 0.98, -37 + math.sin(t) * 4.72 * 1.5
        nx, nz = math.cos(t) / 0.98, math.sin(t) / 1.5
        L = math.hypot(nx, nz)
        F = Frame((px, 0, pz), (-nz / L, nx / L), (nx / L, nz / L))
        if i % 2 == 0:
            ring = [(-0.34, y(3.6))] + heads("round", 0, 0.34, y(5.8), 0, 6) + [(0.34, y(3.6))]
            far = [(-0.75, y(3.3))] + heads("round", 0, 0.75, y(5.8), 0, 6) + [(0.75, y(3.3))]
            k.poly(black, *[F(s, h, 0.03) for s, h in ring])
            k.grid(pale, [[F(s, h, d) for s, h in l] for l, d in ((ring, 0.0), (ring, 0.16), (far, 0.16), (far, 0.0))], angle=30)
        for e in ((i + 1) / 5,) if i < 4 else ():
            t = mix(a0, a1, e)
            px, pz = 5.75 + math.cos(t) * 4.72 * 0.98, -37 + math.sin(t) * 4.72 * 1.5
            k.pipe(pale, [(px, y(1.8), pz), (px, y(7.7), pz)], 0.2, 6)

    # The north-east corner: a round stair turret, a small gabled room, and what joins them.
    k.turned(wall, [(2.5, y(-3)), (2.5, y(8.5)), (2.7, y(8.6))], 14, (26.0, 0, -21.4), angle=50)
    k.turned(tile, [(2.85, y(8.45)), (2.85, y(8.65)), (0.01, y(10.6))], 14, (26.0, 0, -21.4), angle=30)
    F = Frame((26.0 + 2.5 * 0.6, 0, -21.4 - 2.5 * 0.8), (0.8, 0.6), (0.6, -0.8))
    k.poly(glass, *[F(s, h, 0.05) for s, h in [(-0.45, y(1.2))] + heads("round", 0, 0.45, y(2.9), 0, 6) + [(0.45, y(1.2))]])
    for F, a, e in ((facing(25.6, -27.7, 1, 0), 3.1, 5.0), (facing(18.4, -30.8, 0, -1), 7.2, 5.0)):
        if a < 5:
            row(F, -a, a, -3, e, [(-0.62, 0.42, 1.8, 3.6, "round"), (0.62, 0.42, 1.8, 3.6, "round")])
        else:
            row(F, -a, a, -3, e, [(s, 0.4, 2.0, 3.6, "round") for s in (-4.5, 0, 4.5)])
    ridged(11.1, 25.6, -30.8, -24.6, 5.0, 7.0, "x", 0.4, (False, True))
    plain(facing(25.0, -22.6, 1, 0), -2.2, 2.2, -2, 4.2)
    roof((25.4, 4.2, -24.8), (25.4, 4.2, -20), (11.1, 5.4, -24.8), (11.1, 5.4, -20))

    # The gatehouse, east: a gabled hall with a round window high in its end, a lower end under one slope, a great barred arch.
    top = lambda x: 8.9 if x <= 36.5 else mix(8.9, 5.5, (x - 36.5) / 6.7)  # noqa: E731
    for z, out in ((-9.2, 1), (-20.1, -1)):
        F = facing(26, z, 0, out)
        w = 1 if F(1, 0)[0] > 26 else -1
        sp = lambda a, b, w=w: sorted((a * w, b * w))  # noqa: E731
        gate = 5.4
        pierce(k, wall, F, *sp(0, 10.5), y(-3), y(5.4), w * gate, 1.75, y(-0.2), y(2.3), "round", 0.9, black, 12, (wall, 0.55, 0.14))
        for i in range(-3, 4):
            q = i * 0.45
            k.box(iron, (0.07, 2.5 + math.sqrt(max(0, 1.75 ** 2 - q * q)) - 0.05, 0.07), (w * gate + q, y(-0.2), -0.6), F)
        for h in (0.4, 1.1, 1.8, 2.5, 3.2):
            q = 1.75 if h < 2.3 else math.sqrt(1.75 ** 2 - (h - 2.3) ** 2)
            k.box(iron, (2 * q, 0.07, 0.07), (w * gate, y(h), -0.6), F)
        groups = [(2.6 + e, 0.3, 6.2, 7.3, "round") for e in (-0.8, 0, 0.8)] + [(7.6 + e, 0.33, 6.3, 7.7, "round") for e in (-0.85, 0, 0.85)]
        row(F, *sp(0, 10.5), 5.4, 8.9, sorted((w * m, half, a, b, kind) for m, half, a, b, kind in groups), None, 0.35)
        k.poly(wall, *[F(w * s, y(h)) for s, h in ((10.5, -6), (17.2, -6), (17.2, 5.5), (10.5, 8.9))])
        for s in (12.6, 13.9):
            k.box(glass, (0.8, 1.7, 0.08), (w * s, y(3.6), 0.02), F)
            k.box(pale, (1.1, 0.25, 0.2), (w * s, y(3.35), 0.04), F)
        k.poly(glass, *[F(w * 15.6 + s, h, 0.04) for s, h in [(-0.4, y(-0.6))] + heads("round", 0, 0.4, y(0.9), 0, 6) + [(0.4, y(-0.6))]])
        corbels(F, *sp(0.2, 10.4), 8.8, 0.9, 0.35)
    ridged(26, 36.5, -20.1, -9.2, 8.9, 12.2, "x", 0.5, (False, False))
    F = facing(36.5, -14.65, 1, 0)
    k.poly(wall, F(-5.45, y(8.3)), F(5.45, y(8.3)), F(5.45, y(8.9)), F(0, y(12.2)), F(-5.45, y(8.9)))
    k.turned_on(pale, F, 0, y(10.0), 0.95, 0.62, 0.14, 14)
    k.poly(glass, *[F(math.cos(TAU * j / 14) * 0.65, y(10.0) + math.sin(TAU * j / 14) * 0.65, 0.05) for j in range(14)])
    roof((43.7, 5.3, -20.4), (43.7, 5.3, -8.9), (36.5, 8.95, -20.4), (36.5, 8.95, -8.9))
    F = facing(43.2, -14.65, 1, 0)
    row(F, -5.45, 5.45, 3.0, 5.5, [(-2.2, 0.4, 3.6, 4.7, "square"), (-1.1, 0.4, 3.6, 4.7, "square"), (2.6, 0.4, 3.6, 4.7, "square")])
    row(F, -5.45, 5.45, -8, 3.0, [(s, 0.34, -0.4, 1.4, "round") for s in (-3.0, -1.9, 1.9, 3.0)])
    for s in (-5.0, 0.0, 5.0):
        k.cornice(wall, F, s - 0.55, s + 0.55, [(1.5, y(-8)), (1.5, y(-0.6)), (0.9, y(0.2)), (0.9, y(1.7)), (0, y(2.7))])

    # The east side: the high hall with Gothic windows over an arcade.
    F = facing(26.0, 0.3, 1, 0)
    w = 1 if F(0, 0)[2] < F(1, 0)[2] else -1
    holes = [(s, 1.0, 5.3, 7.0, "point") for s in (-6.2, -2.1, 2.1, 6.2)]
    row(F, -8.5, 8.5, 4.4, 9.0, holes, None, 0.45, (pale, 0.35, 0.08))
    for mid, *_ in holes:
        for e in (-0.33, 0.33):
            k.box(pale, (0.1, 1.9, 0.12), (mid + e, y(5.3), -0.32), F)
        for e in (-0.66, 0, 0.66):
            k.pipe(pale, [F(s, h, -0.32) for s, h in heads("point", mid + e, 0.32, y(6.9), 0, 4)], 0.05, 4)
    plain(F, -8.5, 8.5, -2, 4.4, stucco)
    A = facing(28.5, 0.3, 1, 0)
    bays = 6
    for i in range(bays):
        a, b = mix(-8.5, 8.5, i / bays), mix(-8.5, 8.5, (i + 1) / bays)
        m = (a + b) / 2
        plain(A, a, b, -3, 0.7)
        for j in (-1, 0, 1):
            pierce(k, pale, A, m + j * 0.8 - 0.4, m + j * 0.8 + 0.4, y(0.7), y(2.7), m + j * 0.8, 0.31, y(0.7), y(1.7), "point", 0.3, None, 6)
        for q0, q1 in ((a, m - 1.2), (m + 1.2, b)):
            plain(A, q0, q1, 0.7, 2.7)
        k.cornice(wall, A, a - 0.3, a + 0.3, [(0.55, y(-3)), (0.55, y(1.6)), (0, y(2.2))])
    roof((28.95, 2.6, -8.9), (28.95, 2.6, 8.8), (26.0, 4.6, -8.9), (26.0, 4.6, 8.8))
    k.poly(wall, *[(x, y(h), 8.8) for x, h in ((26, -3), (28.5, -3), (28.5, 2.7), (26, 4.5))])
    plain(facing(13.0, 0.3, -1, 0), -8.5, 8.5, 0, 9.0)
    ridged(13.0, 26.0, -8.2, 8.8, 9.0, 12.0, "z", 0.5, (False, True))
    k.poly(wall, *[(x, y(h), 8.8) for x, h in ((13, 5), (26, 5), (26, 9.0), (13, 9.0))])

    # The south-east hall: tall narrow windows in its gable, over the gardens.
    H0, H1 = 12.4, 28.6
    F = facing((H0 + H1) / 2, 24.6, 0, 1)
    half = (H1 - H0) / 2
    plain(F, -half, half, -5, 1.0)
    row(F, -half, half, 1.0, 6.6, [(s, 0.3, 1.4, 4.9, "round") for s in (-5.2, -4.0, -2.8, -1.6, 1.6, 2.8, 4.0, 5.2)], None, 0.5, (pale, 0.12, 0.04))
    for s in (-0.6, 0, 0.6):
        k.box(black, (0.16, 0.9 if s else 1.2, 0.08), (s, y(8.0), 0.02), F)
    E_ = facing(H1, 16.7, 1, 0)
    row(E_, -7.9, 7.9, -9, 6.6, [(s, 0.55, 2.2, 4.2, "low") for s in (-5, 0, 5)], None, 0.4, (pale, 0.2, 0.05))
    plain(facing(H0, 16.7, -1, 0), -7.9, 7.9, -5, 6.6)
    ridged(H0, H1, 8.8, 24.6, 6.6, 10.2, "z", 0.5, (True, True))

    # The range between the two gardens' levels, its barred windows over the lower one's arcade.
    F = facing(1.6, 27.0, 0, 1)
    row(F, -10.8, 10.8, -0.4, 4.2, [(mix(-9.4, 9.4, i / 7), 0.62, 1.2, 2.7, "low") for i in range(8)], None, 0.35, (wall, 0.2, 0.08))
    for i in range(8):
        for e in (-0.31, 0, 0.31):
            k.box(iron, (0.06, 1.65, 0.05), (mix(-9.4, 9.4, i / 7) + e, y(1.2), -0.15), F)
        for h in (1.7, 2.2):
            k.box(iron, (1.24, 0.06, 0.05), (mix(-9.4, 9.4, i / 7), y(h), -0.15), F)
    plain(F, -10.8, 10.8, -5, -0.4, stucco)
    roof((-9.4, 4.1, 27.5), (12.4, 4.1, 27.5), (-9.4, 7.0, 21.2), (12.4, 7.0, 21.2))
    roof((-9.4, 5.2, 16.0), (12.4, 5.2, 16.0), (-9.4, 7.0, 21.2), (12.4, 7.0, 21.2))
    plain(facing(1.9, 16.4, 0, -1), -11.1, 11.1, 0, 5.3)

    def arcade(F, s0, s1, bays, floor, spring, kind, stone, shaft, twin=False, sill=0.75, high=None):
        """A cloister's side: a low wall, columns on it, arches between them."""
        w = (s1 - s0) / bays
        half = w / 2 - 0.13
        up = high if high is not None else spring + half * (1.35 if kind == "point" else 1) + 0.35
        for i in range(bays):
            pierce(k, stone, F, s0 + i * w, s0 + (i + 1) * w, y(spring), y(up), s0 + (i + 0.5) * w, half, y(spring), y(spring), kind, 0.45, None, 6)
        k.box(stone, (s1 - s0, sill, 0.5), ((s0 + s1) / 2, y(floor), -0.25), F)
        for i in range(bays + 1):
            s = s0 + i * w
            if i in (0, bays):
                k.box(stone, (0.55, spring - floor, 0.55), (s, y(floor), -0.25), F)
                continue
            k.pipe(shaft, [F(s, y(floor + sill), -0.25), F(s, y(spring - 0.35), -0.25)], 0.12, 5, caps=False)
            k.box(shaft, (0.26, 0.36, 0.36), (s, y(spring - 0.36), -0.25), F, 1.35)
        return up

    def court(x0, x1, z0, z1, out, floor, spring, kind, stone, shaft, bays, rise, sides="NESW"):
        """A cloister round ( x0..x1, z0..z1 ): its arcades, its tiled walks out to `out`, its floor."""
        ox0, ox1, oz0, oz1 = out
        for side, F, a, n in (("N", facing((x0 + x1) / 2, z0, 0, 1), (x1 - x0) / 2, bays[0]), ("S", facing((x0 + x1) / 2, z1, 0, -1), (x1 - x0) / 2, bays[0]), ("W", facing(x0, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2, bays[1]), ("E", facing(x1, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, bays[1])):
            if side in sides:
                up = arcade(F, -a, a, n, floor, spring, kind, stone, shaft)
        e = up - 0.1
        h = e + rise
        o = 0.45
        if "N" in sides:
            roof((x0 + o, e, z0 + o), (x1 - o, e, z0 + o), (ox0, h, oz0), (ox1, h, oz0), 0.15)
        if "S" in sides:
            roof((x0 + o, e, z1 - o), (x1 - o, e, z1 - o), (ox0, h, oz1), (ox1, h, oz1), 0.15)
        if "W" in sides:
            roof((x0 + o, e, z0 + o), (x0 + o, e, z1 - o), (ox0, h, oz0), (ox0, h, oz1), 0.15)
        if "E" in sides:
            roof((x1 - o, e, z0 + o), (x1 - o, e, z1 - o), (ox1, h, oz0), (ox1, h, oz1), 0.15)
        k.poly(brick, *[(x, y(floor), z) for x, z in RECT(ox0, ox1, oz0, oz1)])
        return h

    # The middle court, in pink marble: four lawns round a fountain, a crab apple in each.
    court(-4.9, 8.7, -4.0, 12.1, (-9.2, 13.0, -8.4, 16.4), 0.12, 2.9, "round", pink, pink, (7, 9), 1.5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = 1.9 + sx * 3.7, 4.05 + sz * 4.3
            k.box(lawn, (4.6, 0.12, 5.6), (x, y(0.1), z))
            for _ in range(9):
                r = rnd.uniform(0.35, 0.6)
                k.ball(herb if rnd.random() < 0.6 else leaf, r, (x + rnd.choice((-1, 1)) * rnd.uniform(1.4, 2.0), y(0.2 + r * 0.4), z + rnd.uniform(-2.4, 2.4)), (1, 0.8, 1), 6, 4)
            k.pipe(wood, [(x, y(0.1), z), (x + 0.1, y(1.9), z)], 0.13, 5)
            for q in range(4):
                k.ball(leaf, rnd.uniform(1.0, 1.4), (x + rnd.uniform(-0.8, 0.8), y(2.5 + rnd.uniform(0, 0.9)), z + rnd.uniform(-0.8, 0.8)), (1, 0.85, 1), 7, 5)
    k.turned(pink, [(0.9, y(0.12)), (0.9, y(0.4)), (0.35, y(0.5)), (0.35, y(0.95)), (0.95, y(1.15)), (0.95, y(1.35)), (0.8, y(1.3))], 8, (1.9, 0, 4.05))

    # The lower court with the herbs in it: arcades on two sides, a low wall over the drop on the others.
    LOW = -5.0
    k.poly(brick, *[(x, y(LOW), z) for x, z in RECT(-13.6, 9.0, 27.0, 47.3)])
    arcade(facing(-2.2, 31.0, 0, 1), -6.9, 6.9, 7, LOW, -2.4, "point", pale, pale)
    arcade(facing(4.7, 37.6, -1, 0), -6.6, 6.6, 7, LOW, -2.4, "point", pale, pale)
    e = -1.2
    roof((-9.2, e, 31.5), (4.2, e, 31.5), (-9.2, e + 1.3, 27.0), (9.0, e + 1.3, 27.0), 0.15)
    roof((4.2, e, 31.5), (4.2, e, 47.3), (6.9, e + 0.9, 27.9), (6.9, e + 0.9, 47.3), 0.15)
    roof((9.6, e, 27.0), (9.6, e, 47.3), (6.9, e + 0.9, 27.0), (6.9, e + 0.9, 47.3), 0.15)
    plain(facing(6.9, 47.3, 0, 1), -2.6, 2.4, -12, -1.0)
    k.poly(wall, (4.3, y(-1.2), 47.3), (9.3, y(-1.2), 47.3), (6.9, y(-0.35), 47.3))
    for F, a in ((facing(-13.6, 41.2, -1, 0), 6.2), (facing(-4.7, 47.3, 0, 1), 9.0)):
        plain(F, -a, a, -14, LOW + 0.9, dark)
        k.box(pale, (2 * a + 0.4, 0.22, 0.7), (0, y(LOW + 0.85), -0.3), F)
        k.poly(dark, F(-a, y(LOW), -0.6), F(a, y(LOW), -0.6), F(a, y(LOW + 0.9), -0.6), F(-a, y(LOW + 0.9), -0.6))
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = -2.6 + sx * 3.0, 38.0 + sz * 3.0
            k.box(herb, (4.6, 0.3, 4.6), (x, y(LOW), z))
            for _ in range(11):
                r = rnd.uniform(0.3, 0.75)
                k.ball(rnd.choice((herb, leaf, lawn)), r, (x + rnd.uniform(-2.0, 2.0), y(LOW + 0.25 + r * 0.3), z + rnd.uniform(-2.0, 2.0)), (1, 0.85, 1), 6, 4)
            k.pipe(wood, [(x - sx * 1.3, y(LOW), z - sz * 1.3), (x - sx * 1.3, y(LOW + 1.6), z - sz * 1.3)], 0.11, 5)
            for q in range(3):
                k.ball(leaf, rnd.uniform(0.9, 1.2), (x - sx * 1.3 + rnd.uniform(-0.7, 0.7), y(LOW + 2.2 + rnd.uniform(0, 0.5)), z - sz * 1.3 + rnd.uniform(-0.7, 0.7)), (1, 0.75, 1), 7, 5)
    k.turned(pale, [(0.8, y(LOW)), (0.8, y(LOW + 0.85)), (0.55, y(LOW + 0.85)), (0.55, y(LOW + 0.4))], 8, (-2.6, 0, 38.0))

    # The court beside it, its outer walls blank but for blind arches and pairs of windows with wooden shutters.
    court(13.9, 22.9, 29.9, 42.3, (9.6, 28.4, 25.4, 47.5), LOW, -2.7, "point", pale, pale, (6, 8), 1.0, "NESW")
    k.box(lawn, (7.6, 0.14, 11.0), (18.4, y(LOW), 36.1))
    for _ in range(26):
        r = rnd.uniform(0.3, 0.7)
        k.ball(rnd.choice((herb, leaf, lawn)), r, (18.4 + rnd.uniform(-3.4, 3.4), y(LOW + 0.2 + r * 0.3), 36.1 + rnd.uniform(-5, 5)), (1, 0.85, 1), 6, 4)
    k.box(pale, (1.1, 1.6, 1.1), (18.4, y(LOW), 36.1), None, 0.8)
    k.box(pale, (0.3, 2.0, 0.3), (18.4, y(LOW + 1.6), 36.1))
    k.box(pale, (1.1, 0.8, 0.4), (18.4, y(LOW + 3.4), 36.1))
    for F, a, n in ((facing(28.4, 36.1, 1, 0), 11.4, 4), (facing(18.7, 47.5, 0, 1), 9.7, 3)):
        w = 2 * a / n
        for i in range(n):
            s0, s1 = -a + i * w, -a + (i + 1) * w
            m = (s0 + s1) / 2
            plain(F, s0, s1, -14, -5.6)
            in0, in1 = s0 + 0.55, s1 - 0.55
            plain(F, s0, in0, -5.6, 0.4)
            plain(F, in1, s1, -5.6, 0.4)
            for h0, h1, holes in ((-5.6, -0.7, [(m - 0.62, 0.5, -4.4, -2.7, "round"), (m + 0.62, 0.5, -4.4, -2.7, "round")]),):
                for (q, half, foot, spring, kind), a_, b_ in zip(holes, (in0, m), (m, in1)):
                    pierce(k, wall, F, a_, b_, y(h0), y(h1 + 0.6), q, half, y(foot), y(spring), kind, 0.3, glass, 8, None, -0.18)
            k.pipe(pale, [F(m, y(-4.4), -0.25), F(m, y(-2.8), -0.25)], 0.1, 6)
            k.box(pale, (0.26, 0.35, 0.35), (m, y(-2.95), -0.3), F, 1.3)
            for e_ in (-1, 1):
                ring = [(m + e_ * 1.62 - 0.45, y(-4.5))] + heads("round", m + e_ * 1.62, 0.45, y(-2.75), 0, 6) + [(m + e_ * 1.62 + 0.45, y(-4.5))]
                k.poly(wood, *[F(s, h, -0.08) for s, h in ring])
                k.grid(wood, [[F(s, h, -0.18) for s, h in ring], [F(s, h, -0.08) for s, h in ring]])
                for h in (-4.1, -2.9):
                    k.box(iron, (0.8, 0.09, 0.05), (m + e_ * 1.62, y(h), -0.06), F)
            n_ = 5
            ww = (in1 - in0) / n_
            for j in range(n_):
                c_, r = in0 + (j + 0.5) * ww, ww / 2 - 0.12
                line = [(c_ - ww / 2, -0.95)] + [(c_ - r * math.cos(math.pi * q / 6), -0.95 + r * math.sin(math.pi * q / 6)) for q in range(7)] + [(c_ + ww / 2, -0.95)]
                k.grid(wall, [[F(s, y(h), -0.18) for s, h in line], [F(s, y(h), 0.01) for s, h in line], [F(s, y(0.4), 0.01) for s, h in line]], angle=30)
        k.box(wall, (2 * a + 0.4, 0.3, 0.6), (0, y(0.3), 0), F)
        k.poly(wall, F(-a, y(-2), -0.4), F(a, y(-2), -0.4), F(a, y(0.4), -0.4), F(-a, y(0.4), -0.4))
    return k.node("cloisters", 5.0, 0.5, 12)


def _axes(F):
    """The two ways a wall's frame runs."""
    o, a, b = F(0, 0, 0), F(1, 0, 0), F(0, 0, 1)
    return (a[0] - o[0], a[2] - o[2]), (b[0] - o[0], b[2] - o[2])


def around_square(x, z, a, r):
    """One side of a square tower, r m out from its middle."""
    c, s = ((1, 0), (0, 1), (-1, 0), (0, -1))[a]
    return Frame((x + c * r, 0, z + s * r), (-s, c), (c, s))


def _turned_on(self, m, F, s, y, r0, r1, d, n=12):
    """A ring standing out of a wall round ( s, y )."""
    self.grid(m, [[F(s + math.cos(TAU * j / n) * r, y + math.sin(TAU * j / n) * r, q) for j in range(n)] for r, q in ((r0, 0), (r0, d), (r1, d), (r1, 0))], True, 40)


Kit.turned_on = _turned_on
