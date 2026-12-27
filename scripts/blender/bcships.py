"""The big car ferries of the BC coast for City Drive: white, a navy line round them, a black foot.
  python bcships.py OUT ferry-spirit [preview]    ( +x to the bow, z to starboard, metres from midships; y 0 is the water )
Shapes measured off side-on photos, looked at only. No names, no line's marks. One model each, set down at every terminal ( icon-places.js, `as` )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from brickwork import edge, sheet  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

WHITE, NAVY, BLACK, PANE = 0xeef0f0, 0x1b2f63, 0x1b1d20, 0x25323d
FOOT, HIGH = 3.0, 13.0          # the painted side: from, how much of it
STRIPS = {"rooms": (0.334, 0.498), "bridge": (0.168, 0.331), "lounge": (0.002, 0.165)}


def paint(name, long, side):
    """The ship's side in the top half ( bow to stern, FOOT up ), three strips of glass below it, 24 m to the tile."""
    rnd = np.random.default_rng(12)
    W, H = 2048, 512
    c = np.ones((H, W, 3)) * rgb(WHITE)
    y, x = np.mgrid[0:256, 0:W]
    t = 1 + 0.012 * noise((256, W), 50, 90, rnd) - 0.05 * np.clip(noise((256, W), 200, 5, rnd) - 0.4, 0, 1) * (y > 120)
    t[(x % 98 < 1) | (y % 64 < 1)] *= 0.965
    c[:256] *= t[..., None]

    def put(x0, x1, y0, y1, colour, trim=None, round_=0):
        a, b = sorted(((long / 2 - x0) / long * W, (long / 2 - x1) / long * W))
        lo, hi = (1 - (y1 - FOOT) / HIGH) * 256, (1 - (y0 - FOOT) / HIGH) * 256
        g = (x + 0.5 > a) & (x + 0.5 < b) & (y + 0.5 > lo) & (y + 0.5 < hi)
        if round_:
            q = (hi - lo) / 2
            g &= np.hypot(np.clip(np.maximum(a + q - x - 0.5, x + 0.5 - b + q), 0, 99), y + 0.5 - (hi + lo) / 2) < q + 0.3
        c[:256][g] = rgb(colour) if trim is None else (rgb(colour) * trim)
    side(put, rnd)
    y, x = np.mgrid[0:85, 0:W]
    for row, n, hi, lo, frame in ((256, 8, 0x4c6272, 0x202c36, 7), (341, 14, 0x5d7c8c, 0x1b2831, 5), (426, 14, 0x9cc6e0, 0x5c8fb4, 5)):
        g = rgb(hi) + (rgb(lo) - rgb(hi)) * (y / 85)[..., None] ** 0.7
        g = g * rnd.uniform(0.8, 1.15, n)[x * n // W][..., None]
        q = x * n % W / n
        g[(q < frame) | (y < 4) | (y > 80)] = rgb(WHITE) * 0.97
        if row == 256:
            g[(q > 200) | (y < 14) | (y > 74)] = rgb(WHITE)
            for i in (70, 136):
                g[np.abs(q - i) < 2.5] = rgb(0xc8cdd0)
        c[row:row + 85] = g
    return picture(name, np.clip(c, 0, 1), 0.38, 0.03)


def ends(front, back, half, tip, run, tail=None, tip2=None, n=7):
    """A deck from above, its outside on the left going round: straight sides, each end drawn in over `run` to `tip` either side of the middle."""
    def one(at, r, w, s):
        return [(at - s * r * (1 - math.sin(math.pi / 2 * i / n)), -s * (w + (half - w) * math.cos(math.pi / 2 * i / n))) for i in range(n + 1)]
    a, b = one(front, run, tip, 1), one(back, tail or run, tip if tip2 is None else tip2, -1)
    return a + [(x, -z) for x, z in a[::-1]] + b + [(x, -z) for x, z in b[::-1]]


class Ship:
    def __init__(self, name, long, side):
        self.k, self.long, self.met = Painted(), long, {}
        self.skin = Skin(paint(name + "_side", long, side), 1.0)
        m = lambda n, *a: mat("fs_" + n, *a)  # noqa: E731
        self.white, self.navy, self.black = m("white", WHITE, 0.45, 0.03), m("navy", NAVY, 0.45, 0.05), m("black", BLACK, 0.6)
        self.deck, self.grey, self.dark = m("deck", 0x7f8d87, 0.9), m("grey", 0xb4babd, 0.5, 0.1), m("dark", 0x1c242b, 0.4)
        self.blue = m("blue", 0x2347a6, 0.45)
        self.orange, self.red = m("orange", 0xd9481f, 0.5), m("red", 0xb3261e, 0.5)

    def side(self, rg, y0, y1, other=None):
        """The painted side run round a plan; its ends too, which are plain plate there."""
        L, s = self.long, self.skin
        up = other or rg
        for i in range(len(rg)):
            j = (i + 1) % len(rg)
            (ax, az), (bx, bz), (cx, cz), (dx, dz) = rg[i], rg[j], up[j], up[i]
            q = []
            for p in ((ax, y0, az), (bx, y0, bz), (cx, y1, cz), (dx, y1, dz)):   # ( corners shared, so that the flare of the bow shades round smoothly )
                at = tuple(round(v, 3) for v in p)
                if at not in self.met:
                    self.met[at] = len(s.pts)
                    s.pts.append(p)
                    s.at.append(((L / 2 - p[0]) / L, 0.5 + 0.5 * min(0.995, max(0.005, (p[1] - FOOT) / HIGH))))
                if self.met[at] not in q:
                    q.append(self.met[at])
            if len(q) > 2:
                s.faces.append(tuple(q[::-1]))

    def wall(self, rg, y0, y1, m=None, up=None, closed=True):
        up = up or rg
        for i in range(len(rg) if closed else len(rg) - 1):
            j = (i + 1) % len(rg)
            self.k.poly(m or self.white, (rg[j][0], y0, rg[j][1]), (rg[i][0], y0, rg[i][1]), (up[i][0], y1, up[i][1]), (up[j][0], y1, up[j][1]))

    def lid(self, rg, y, m=None, up=True):
        self.k.poly(m or self.deck, *[(x, y, z) for x, z in (rg[::-1] if up else rg)])

    def slab(self, rg, y0, y1, m=None, top=None, up=None):
        self.wall(rg, y0, y1, m, up)
        self.lid(rg, y0, m or self.white, False)
        self.lid(up or rg, y1, top or self.deck)

    def glass(self, rg, y0, y1, strip, lean=0.0, metres=24.0, closed=True, d=0.04, short=1.2):
        """A band of windows round a plan; the top set out by `lean`."""
        v0, v1 = STRIPS[strip]
        run, s = 0.0, self.skin
        for a, b in list(zip(rg, rg[1:] + rg[:1]))[:None if closed else -1]:
            F = edge(a, b)
            if F.long > short:
                h = F.long / 2
                n = len(s.pts)
                s.pts += [F(-h, y0, d), F(h, y0, d), F(h, y1, d + lean), F(-h, y1, d + lean)]
                s.at += [(run / metres, v0), ((run + F.long) / metres, v0), ((run + F.long) / metres, v1), (run / metres, v1)]
                s.faces.append((n + 3, n + 2, n + 1, n))
            run += F.long

    def rail(self, rg, y, closed=True, high=1.1, every=3.2, m=None):
        for a, b in list(zip(rg, rg[1:] + rg[:1]))[:None if closed else -1]:
            F = edge(a, b)
            if F.long < 0.3:
                continue
            for h in (high, high * 0.55):
                self.k.box(m or self.white, (F.long, 0.07, 0.07), (0, y + h, -0.12), F)
            n = max(1, round(F.long / every))
            for i in range(n):
                self.k.box(m or self.white, (0.07, high, 0.07), (-F.long / 2 + F.long * i / n, y, -0.12), F)

    def house(self, rg, y0, y1, strip=None, top=None, windows=(0.35, 0.35), over=0.0):
        self.wall(rg, y0, y1)
        if strip:
            self.glass(rg, y0 + windows[0], y1 - windows[1], strip)
        self.lid(rg, y1, top or self.white)

    def raft(self, x, y, z):
        for q in (-0.8, 0.8):
            self.k.pipe(self.white, [(x + q - 0.65, y + 0.7, z), (x + q + 0.65, y + 0.7, z)], 0.42, 8)
        self.k.box(self.grey, (3.0, 0.3, 0.9), (x, y, z))

    def dinghy(self, x, y, z):
        """A rescue boat 7 m long under its two arms."""
        k = self.k
        k.pipe(self.orange, [(x - 3.4, y + 0.9, z), (x - 2.6, y + 0.75, z), (x + 1.6, y + 0.75, z), (x + 3.3, y + 1.25, z)], [0.75, 1.05, 1.0, 0.2], 10)
        k.box(self.red, (2.4, 0.9, 1.5), (x - 0.8, y + 1.5, z))
        k.box(self.dark, (1.7, 0.5, 1.54), (x - 0.8, y + 1.75, z))
        for q in (-2.4, 2.4):
            k.pipe(self.white, [(x + q, y - 0.6, z - math.copysign(1.9, z)), (x + q, y + 2.9, z - math.copysign(1.6, z)), (x + q, y + 3.1, z)], 0.16, 5)

    def done(self, name, reach=5.0):
        o = join([self.skin.solid("fs")] + [self.k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
        shade(o, reach, 0.55, 12, False)
        return o


def spirit(name):
    """167 m: a bridge forward, a long house, one raked funnel aft, a glazed lounge at the stern."""
    def side(put, rnd):
        put(61.5, -80, 11.9, 12.6, NAVY)
        for a, n in ((45.0, 28), (-41.8, 11)):                          # the lounge deck's windows
            for i in range(n):
                q = a - i * 2.95
                put(q, q - 2.25, 13.15, 14.5, PANE, rnd.uniform(0.8, 1.35))
                for f in (0.75, 1.5):
                    put(q - f + 0.06, q - f - 0.06, 13.15, 14.5, 0x9aa3a8)
        for a, n in ((51.2, 4), (21.2, 3), (0.0, 3), (-27.0, 3), (-53.6, 4)):
            for i in range(n):
                put(a - i * 2.95, a - i * 2.95 - 2.35, 10.3, 11.15, PANE, None, 1)
        for a in (71.5, 69.0, 66.6, 64.2, -70.0, -73.4):               # vents, doors, the odd port
            put(a, a - 1.9, 9.0, 10.5, 0xc6cac9)
        for a in (38, 25, 12, -15, -31, -45, -60):
            put(a, a - 0.55, 8.7, 9.2, 0x9aa3a8)
        put(63.6, 63.4, 3.4, 9.0, 0xb9bfc0)
        put(30.0, 16.0, 3.4, 3.7, 0xc9cdcc)
    s = Ship(name.replace("-", "_"), 169.0, side)
    k = s.k
    # The black foot, with its long flat ends; the white side above it, rounded in to the doors.
    deep, foot = ends(79.5, -80.5, 12.0, 2.0, 40, 32), ends(83.7, -83.8, 14.1, 4.5, 31, 25)
    s.wall(deep, -1.4, 1.2, s.black, [(x, z) for x, z in ends(82.4, -82.8, 13.7, 3.6, 34, 28)])
    s.wall(ends(82.4, -82.8, 13.7, 3.6, 34, 28), 1.2, 3.3, s.black, foot)
    s.lid(foot, 3.3, s.grey)
    hull = ends(77.8, -78.4, 13.95, 6.2, 26, 21)
    s.side(hull, 3.3, 9.0)
    s.rail([p for p in foot[:16] if p[0] > 77], 3.3, False)
    for sg, at in ((1, 77.86), (-1, -78.46)):                             # the doors
        for z in (-5.2, 0.0, 5.2):
            k.box(s.grey, (0.12, 5.3, 0.16), (at, 3.4, z))
        k.box(s.grey, (0.12, 0.16, 10.4), (at, 8.6, 0))
        for z in (-3, -1.5, 1.5, 3):
            k.pipe(s.dark, [(at + sg * 3.6, 3.3, z), (at + sg * 3.6, 4.1, z)], 0.24, 6)
    # The brow over each end, dark under its lip, and the side carried up between them.
    upper = ends(74.0, -79.0, 14.0, 9.3, 21, 20)
    s.side(hull, 9.0, 9.4, upper)
    s.side(upper, 9.4, 12.9)
    for at, back, w in ((81.4, 60, 6.6), (-82.0, -62, 6.6)):
        d = 1 if at > 0 else -1
        rg = [(back, -13.7), (at - d * 7.5, -10.2), (at, -w), (at, w), (at - d * 7.5, 10.2), (back, 13.7)]
        rg = rg if d > 0 else rg[::-1]
        s.slab(rg, 8.9, 10.7, s.white, s.deck)
        lip = [p for p in rg if abs(p[0]) > 63]
        out = [(x + d * 0.1, z * 1.008) for x, z in lip]
        s.wall(out, 8.7, 9.5, s.blue, None, False)
        s.rail([p for p in rg], 10.7)
    # The forward block over the brow: a deep dark mouth, the navy line's deck above it.
    mouth = [(64, -13.0), (76.6, -9.2), (76.6, 9.2), (64, 13.0)]
    s.wall([(64, -12.4), (74.6, -8.6), (74.6, 8.6), (64, 12.4)], 10.7, 12.0, s.dark, None, False)
    s.slab(mouth, 11.9, 13.3, s.white, s.deck)
    for z in (-8.7, 8.7):
        k.box(s.white, (2.2, 1.4, 1.0), (75.4, 10.7, z))
    s.lid(upper, 12.9, s.deck)
    # ---- The lounge deck: full width, its front leaning back to the bridge in two steps.
    lo, hi = ends(58.0, -79.0, 14.0, 11.4, 6, 20, 9.0), ends(54.6, -79.0, 14.0, 11.4, 6, 20, 9.0)
    s.side(lo, 12.9, 15.4, hi)
    front = [(x + 0.12, z) for x, z in lo[:16] if x > 55]
    F = edge((58.0 - 0.45, -13.2), (58.0 - 0.45, 13.2))
    s.k.box(s.white, (0.1, 0.1, 0.1), (0, 13, 0))
    v0, v1 = STRIPS["rooms"]
    n = len(s.skin.pts)
    s.skin.pts += [(57.7, 13.2, -10.8), (57.7, 13.2, 10.8), (56.2, 14.4, 10.8), (56.2, 14.4, -10.8)]
    s.skin.at += [(0, v0), (0.9, v0), (0.9, v1), (0, v1)]
    s.skin.faces.append((n + 3, n + 2, n + 1, n))
    s.lid(hi, 15.4, s.deck)
    s.slab(ends(55.0, -80.2, 14.3, 11.6, 6, 20, 9.2), 15.3, 15.62, s.white, s.deck)
    s.rail(ends(41.0, -79.8, 14.2, 11.4, 1, 20, 9.1), 15.62)
    # The front goes on up to the wing deck; over that a dark set-back row of windows, and the wide bridge with its glass leaning out.
    lo, hi = ends(54.6, 41.0, 14.0, 11.4, 6, 1, 14.0), ends(51.9, 43.0, 14.0, 11.2, 6, 1, 14.0)
    s.wall(lo, 15.5, 17.4, None, hi)
    s.lid(hi, 17.4, s.deck)
    for z in (-13.0, 13.0):
        for q in (-0.45, 0.45):
            k.pipe(s.grey, [(58.0, 13.4, z * 0.86 + q), (52.2, 17.5, z * 0.86 + q)], 0.06, 4)
    back = [(38.0, -11.4), (47.6, -11.4), (49.4, -7.0), (49.4, 7.0), (47.6, 11.4), (38.0, 11.4)]
    s.wall(back, 17.4, 18.9, s.grey)
    s.glass(back, 17.6, 18.6, "rooms", 0, 20.0)
    for z in (-13.0, -7, 0, 7, 13.0):
        k.pipe(s.white, [(49.0, 17.4, z), (52.2, 18.8, z)], 0.18, 4)
    low = [(43.0, -16.4), (50.4, -16.4), (54.2, -6.4), (55.2, -3.2), (55.2, 3.2), (54.2, 6.4), (50.4, 16.4), (43.0, 16.4)]
    grow = lambda rg, d: [(x + (d if x > 45 else -d * 0.4), z + math.copysign(min(d, abs(z) * d / 9), z)) for x, z in rg]  # noqa: E731
    s.slab(grow(low, 0.7), 18.7, 19.0, s.white)
    s.rail(grow(low, 0.7), 19.0, high=0.9)
    s.wall(low, 19.0, 19.9)
    s.wall(low, 19.9, 21.6, s.white, grow(low, 0.95))
    s.glass(low, 19.95, 21.55, "bridge", 0.95, 13.0, d=0.06)
    s.slab(grow(low, 1.5), 21.6, 22.15, s.white)
    s.rail(grow(low, 1.0), 22.15)
    # The mast, leaning, its table of scanners; the raked post behind.
    k.pipe(s.white, [(42.0, 22.1, 0), (40.9, 24.0, 0), (39.8, 25.2, 0)], [2.7, 1.8, 1.7], 10)
    k.box(s.white, (6.0, 0.35, 4.6), (40.2, 25.0, 0))
    s.rail([(37.2, -2.3), (43.2, -2.3), (43.2, 2.3), (37.2, 2.3)], 25.3, high=0.9)
    k.pipe(s.white, [(39.6, 25.2, 0), (36.4, 32.2, 0)], [0.75, 0.3], 6)
    for h, w in ((28.0, 3.4), (30.2, 2.2)):
        k.box(s.white, (0.3, 0.2, w * 2), (39.6 - (h - 25.2) * 0.45, h, 0))
    k.pipe(s.white, [(42.0, 25.3, 0), (42.0, 27.9, 0)], 0.25, 6)
    k.box(s.grey, (0.4, 0.35, 4.2), (42.0, 27.9, 0))
    k.box(s.grey, (0.4, 0.3, 2.8), (42.2, 26.7, 0))
    k.grid(s.white, [[(28.6 - (y - 21.6) * 0.72 + a * w, y, b * w * 0.8) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))] for y, w in ((21.6, 1.7), (30.8, 0.75))], True, 20, True)
    k.box(s.white, (4.2, 0.9, 1.2), (20.6, 30.7, 0))
    # ---- The sun deck's house, the machinery above it, boats and rafts along the open deck.
    s.house(ends(42.0, 24.0, 9.9, 9.4, 1, 1), 15.6, 19.0)
    s.house(ends(24.0, -60.0, 10.2, 9.8, 1, 1), 15.6, 18.7, "rooms", None, (0.5, 0.95))
    s.slab(ends(42.0, -60.6, 10.8, 10.4, 1, 1), 18.7, 18.95, s.white)
    s.rail(ends(37.0, -60.2, 10.6, 10.2, 1, 1), 18.95)
    for a, b, w, y in ((40.0, 2.5, 6.6, 21.8), (2.5, -14.0, 6.2, 19.4), (-14.0, -58.5, 6.9, 21.7)):
        s.house([(a, -w), (a, w), (b, w), (b, -w)], 18.9, y)
        for i in range(int((a - b) / 4)):
            q = a - 2.5 - i * 4
            for z in (-1, 1):
                if (i * 7 + int(a)) % 3:
                    k.box(s.grey, (1.7, 1.2 if y > 21 else 0.6, 0.12), (q, 19.2, z * (w + 0.03)))
    s.rail([(-14.2, -6.8), (-14.2, 6.8), (-58.3, 6.8), (-58.3, -6.8)], 21.7)
    s.rail([(37, -6.5), (37, 6.5), (2.7, 6.5), (2.7, -6.5)], 21.8)
    for x, z, r in ((9.0, 0, 0.85), (33.0, -4.0, 0.6)):
        k.pipe(s.white, [(x, 21.0, z), (x, 22.6, z)], 0.2, 6)
        k.ball(s.white, r, (x, 22.9, z), segs=12, rings=8)
    for x, y, z, w in ((-42, 21.7, -3, 3.4), (-52, 21.7, 3, 3), (16, 21.8, -3, 3), (24, 21.8, 4, 2.2), (-8, 19.4, 3, 3)):
        k.box(s.grey, (w * 1.4, 1.1, w), (x, y, z))
        k.box(s.white, (w * 0.7, 1.5, w * 0.7), (x + w * 1.3, y, z))
    for z in (-1, 1):
        for x in (37.2, 27.5):
            s.dinghy(x, 16.3, z * 12.7)
        for x in (19, 8.5, 4.5, -22.5, -26.5, -37, -52, -56):
            s.raft(x, 15.7, z * 13.3)
        k.box(s.red, (1.3, 1.3, 0.12), (33.6, 19.6, z * 6.75))
        k.box(s.red, (1.3, 1.3, 0.12), (-52.4, 19.8, z * 7.05))
    # The lounge of blue glass at the stern, its end leaning in.
    a, b, w = -60.0, -72.0, 9.2
    s.wall([(a, -w), (a, w), (b, w), (b, -w)], 15.6, 16.0)
    s.glass([(a, w), (b, w)], 16.0, 18.6, "lounge", 0, 21.0, False)
    s.glass([(b, -w), (a, -w)], 16.0, 18.6, "lounge", 0, 21.0, False)
    v0, v1 = STRIPS["lounge"]
    n = len(s.skin.pts)
    s.skin.pts += [(b - 3.4, 16.0, w), (b - 3.4, 16.0, -w), (b, 18.6, -w), (b, 18.6, w)]
    s.skin.at += [(0, v0), (0.85, v0), (0.85, v1), (0, v1)]
    s.skin.faces.append((n + 3, n + 2, n + 1, n))
    for z in (-1, 1):
        t = [(b, 15.8, z * w), (b - 3.4, 15.8, z * w), (b, 18.6, z * w)]
        k.poly(s.white, *(t if z < 0 else t[::-1]))
    k.box(s.white, (3.4, 0.4, 2 * w), (b - 1.7, 15.6, 0))
    k.box(s.white, (12.8, 0.3, 2 * w + 0.5), ((a + b) / 2, 18.6, 0))
    k.pipe(s.white, [(-78.5, 15.6, 0), (-81.5, 20.4, 0)], 0.16, 5)
    # ---- The funnel: navy, its fore side raked hard, a fin out behind, pipes standing in the top.
    secs = [(21.6, -34.9, -17.4, 3.6), (24.5, -34.3, -19.9, 3.4), (28.0, -33.5, -22.9, 3.1), (31.0, -32.9, -25.5, 2.8)]
    shape = lambda b, f, w: [(b + (f - b) * (0.5 + 0.5 * math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t))), w * math.copysign(abs(math.sin(t)) ** 0.5, math.sin(t))) for t in np.linspace(0, 2 * math.pi, 25)[:-1]]  # noqa: E731
    k.grid(s.navy, [[(x, y, z) for x, z in shape(b, f, w)] for y, b, f, w in secs], True, 50)
    k.poly(s.dark, *[(x, 30.9, z) for x, z in shape(-32.9, -25.5, 2.8)][::-1])
    k.poly(s.dark, *[(x, 30.9, z) for x, z in shape(-32.9, -25.5, 2.8)])
    f = [(-28.0, 29.3, 2.4), (-37.8, 30.0, 1.6), (-37.8, 30.0, -1.6), (-28.0, 29.3, -2.4)]
    k.poly(s.navy, *[(a, b + 0.5, c) for a, b, c in f][::-1])
    k.poly(s.navy, *f)
    for q, r in zip(f, f[1:] + f[:1]):
        t = [q, r, (r[0], r[1] + 0.5, r[2]), (q[0], q[1] + 0.5, q[2])]
        k.poly(s.navy, *t)
        k.poly(s.navy, *t[::-1])
    for x in (-27.0, -28.8, -30.6, -32.0):
        for z in (-1.2, 1.2):
            k.pipe(s.dark, [(x, 30.6, z), (x + 0.5, 32.3, z)], 0.42, 8)
    return s.done(name)


def quad(s, strip, pts, across):
    """One pane of a strip on four corners ( foot left, foot right, top right, top left as seen from outside )."""
    v0, v1 = STRIPS[strip]
    n = len(s.skin.pts)
    s.skin.pts += pts
    s.skin.at += [(0, v0), (across, v0), (across, v1), (0, v1)]
    s.skin.faces.append((n, n + 1, n + 2, n + 3))


def coastal(name):
    """160 m, the same at both ends: a bridge on a raked glass lounge fore and aft, an open walk round the passengers' deck, a navy arch of a funnel amidships."""
    def side(put, rnd):
        for q in (64.5, 60, 55.5, 47.5, 43, 38.8, 34.6, 30.4, 26.2, 20, 14.5, 3.5, 0.6, -2.3, -21, -26, -33.5, -36.4, -41.5, -44.6, -47.7, -50.8, -53.9, -57, -60.1, -63.2):
            put(q + 0.12, q - 2.12, 8.7, 11.35, 0xb9c0c4, None, 0)
            put(q, q - 2.0, 9.25, 11.25, PANE, rnd.uniform(0.7, 1.3))
            put(q, q - 2.0, 8.8, 9.2, 0xd5dadc)
        for lean, at in ((1, 21.0), (-1, -25.0)):                         # three slanting bands of colour toward each end
            for i, colour in enumerate((0x1f8f84, 0x5fb233, NAVY)):
                for j in range(38):
                    y = 3.0 + j * 0.25
                    q = at + lean * (i * 2.3 + (12.4 - y) * -0.62)
                    put(q + 1.05, q - 1.05, y, y + 0.27, colour)
        for q in (52, 8, -6, -14, -30):
            put(q, q - 1.4, 10.0, 11.0, 0xd9dcdb)
        for q in (70.3, 56.6, -56.6, -70.3):
            put(q, q - 0.14, 3.2, 8.4, 0xc4c9ca)
    s = Ship(name.replace("-", "_"), 164.0, side)
    k = s.k
    e = lambda x, w, tip, run: ends(x, -x, w, tip, run)  # noqa: E731
    s.wall(e(74, 11.6, 2.0, 30), -1.4, 1.0, s.black, e(78, 13.4, 3.4, 26))
    s.wall(e(78, 13.4, 3.4, 26), 1.0, 2.9, s.black, e(80, 13.9, 5.0, 22))
    s.lid(e(80, 13.9, 5.0, 22), 2.9, s.grey)
    hull, brow, top = e(74, 13.7, 7.6, 15), e(78, 13.7, 6.4, 19), e(65.5, 13.7, 10.6, 9)
    s.side(hull, 2.9, 7.9)
    s.side(hull, 7.9, 8.2, brow)
    s.side(brow, 8.2, 8.9)
    s.side(brow, 8.9, 12.35, top)
    s.lid(top, 12.35, s.deck)
    for d in (1, -1):
        for z in (-5.4, 0, 5.4):
            k.box(s.grey, (0.12, 4.7, 0.16), (d * 74.06, 3.0, z))
        for z in (-3, -1.5, 1.5, 3):
            k.pipe(s.dark, [(d * 78, 2.9, z), (d * 78, 3.7, z)], 0.24, 6)
        # ( The mooring deck's mouth, dark in the slope over each end. )
        t = lambda x, z, u: (d * (78.0 - 12.5 * u + x), 8.9 + 3.45 * u + 0.05, z)  # noqa: E731
        q = [t(0.12, -5.2 * d, 0.16), t(0.12, 5.2 * d, 0.16), t(0.12, 6.4 * d, 0.55), t(0.12, -6.4 * d, 0.55)]
        k.poly(s.dark, *q[::-1])
    # ---- The open walk, posts along it, the deck above carried out over it.
    s.slab(e(65.9, 13.9, 10.9, 9), 12.3, 12.5, s.white, s.deck)
    s.rail(e(65.6, 13.8, 10.7, 9), 12.5)
    inner = e(61.5, 10.4, 7.8, 5)
    s.wall(inner, 12.5, 15.1)
    s.glass(inner, 12.95, 14.45, "rooms", 0, 31.0)
    for d in (1, -1):
        quad(s, "bridge", [(d * 61.7, 13.1, 7.0 * d), (d * 61.7, 13.1, -7.0 * d), (d * 61.7, 14.7, -7.0 * d), (d * 61.7, 14.7, 7.0 * d)], 0.8)
    for x in range(-56, 57, 8):
        for z in (-13.55, 13.55):
            k.box(s.white, (0.28, 2.6, 0.28), (x, 12.5, z))
    s.slab(e(66.5, 13.9, 9.0, 11), 15.0, 15.4, s.white, s.white)
    # ---- The lounge deck: windows its whole length, raked black glass round each end.
    lo, hi = e(64.6, 13.6, 7.4, 11), e(60.2, 13.6, 6.6, 9)
    s.wall(lo, 15.4, 19.0, None, hi)
    s.lid(hi, 19.0, s.deck)
    for z in (1, -1):
        F = edge((-48.5, -13.62), (48.5, -13.62)) if z < 0 else edge((48.5, 13.62), (-48.5, 13.62))
        v0, v1 = STRIPS["rooms"]
        for a in (-44, -20, 4, 28):
            sheet(s.skin, F, a, a + 17.5, 16.25, 17.6, 0.02, 0, 0.72, v0, v1)
    m = len(lo) // 4                                                     # ( the front half-ring's own points )
    for d in (1, -1):
        for i in range(2 * m - 1):
            a, b, c, f = lo[i], lo[i + 1], hi[i + 1], hi[i]
            g = lambda p, q, u: (d * (p[0] + (q[0] - p[0]) * u + 0.1), 15.4 + 3.6 * u, d * (p[1] + (q[1] - p[1]) * u) * 1.004)  # noqa: E731
            if a[0] > 55 and math.dist(a, b) > 0.4:
                q = [g(a, f, 0.2), g(b, c, 0.2), g(b, c, 0.72), g(a, f, 0.72)]
                k.poly(s.dark, *q[::-1])
    s.rail(e(60.0, 13.4, 6.5, 9), 19.0)
    # ---- On top: a bridge at each end, its glass raked; houses between; the masts.
    for d in (1, -1):
        w = lambda pts: [(d * x, d * z) for x, z in pts]  # noqa: E731
        lo = w([(42.0, -8.6), (56.4, -8.6), (59.6, -5.4), (60.4, 0.0), (59.6, 5.4), (56.4, 8.6), (42.0, 8.6)])
        hi = w([(43.5, -8.4), (53.6, -8.4), (56.2, -5.0), (56.8, 0.0), (56.2, 5.0), (53.6, 8.4), (43.5, 8.4)])
        s.wall(lo, 19.0, 21.9, None, hi)
        s.lid(hi, 21.9, s.deck)
        run = 0.0
        for i in range(1, 5):
            a, b, c, f = lo[i], lo[i + 1], hi[i + 1], hi[i]
            g = lambda p, q, u: ((p[0] + (q[0] - p[0]) * u) * 1.002, 19.0 + 2.9 * u, (p[1] + (q[1] - p[1]) * u) * 1.01)  # noqa: E731
            quad(s, "bridge", [g(b, c, 0.32), g(a, f, 0.32), g(a, f, 0.86), g(b, c, 0.86)], math.dist(a, b) / 13)
        for i, j in ((0, 1), (6, 5)):
            g = lambda t, u: (lo[i][0] + (lo[j][0] - lo[i][0]) * t + (hi[j][0] - lo[j][0]) * u * t, 19.0 + 2.9 * u, (lo[i][1] + (hi[i][1] - lo[i][1]) * u) * 1.008)  # noqa: E731
            q = [g(0.5, 0.35), g(0.97, 0.35), g(0.97, 0.85), g(0.5, 0.85)]
            quad(s, "bridge", q if i else [q[1], q[0], q[3], q[2]], 0.55)
        s.rail(hi, 21.9)
        k.grid(s.white, [[(d * (47.6 + a * r), y, b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, r in ((21.9, 2.8), (24.6, 1.0))], True, 20)
        k.box(s.white, (4.6, 0.25, 4.0), (d * 47.4, 24.6, 0))
        s.rail([(d * 47.4 + a, b) for a, b in ((2.2, -1.9), (2.2, 1.9), (-2.2, 1.9), (-2.2, -1.9))], 24.8, high=0.9)
        for z in (-0.8, 0.8):
            k.pipe(s.white, [(d * 48.2, 24.8, z), (d * 45.8, 29.4, z * 0.7)], 0.3, 6)
            k.pipe(s.white, [(d * 46.4, 24.8, z), (d * 45.0, 29.4, z * 0.7)], 0.2, 6)
        for y in (26.0, 27.2, 28.4):
            k.box(s.white, (1.7, 0.12, 1.6), (d * (46.9 - (y - 25) * 0.4), y, 0))
        k.box(s.white, (3.4, 0.2, 3.0), (d * 46.0, 29.4, 0))
        k.box(s.grey, (0.4, 0.35, 3.6), (d * 46.8, 30.1, 0))
        k.box(s.grey, (0.4, 0.3, 2.6), (d * 49.2, 25.7, 0))
        k.pipe(s.white, [(d * 45.2, 29.5, 0), (d * 45.2, 35.0, 0)], [0.28, 0.1], 5)
        k.pipe(s.white, [(d * 55, 21.9, 5), (d * 55, 23.6, 5)], 0.16, 5)
        k.ball(s.white, 0.45, (d * 55, 23.9, 5), segs=10, rings=6)
    for a, b, h in ((40.5, -17.5, 21.9), (-23.5, -40.0, 21.7)):
        s.wall([(a, -7.0), (a, 7.0), (b, 7.0), (b, -7.0)], 19.0, h, None, [(a - 0.8, -6.6), (a - 0.8, 6.6), (b + 0.8, 6.6), (b + 0.8, -6.6)])
        r = [(a - 0.8, -6.6), (a - 0.8, 6.6), (b + 0.8, 6.6), (b + 0.8, -6.6)]
        s.lid(r, h, s.white)
        s.rail(r, h)
        for i in range(int((a - b) / 5)):
            for z in (-1, 1):
                k.box(s.grey, (1.8, 0.45, 0.1), (a - 3 - i * 5, 20.9, z * 6.78))
                if i % 3 == 1:
                    k.box(s.dark, (0.9, 1.9, 0.1), (a - 5 - i * 5, 19.05, z * 7.0))
    for x, z, r in ((22.0, 0, 0.95), (-26.0, 3, 0.95)):
        k.pipe(s.white, [(x, 21.7, z), (x, 23.6, z)], 0.24, 6)
        k.ball(s.white, r, (x, 24.2, z), segs=12, rings=8)
    for x in (13.5, 16, 18.5, 27, -12.5, -15, -30, -34):                   # ventilators
        for z in (-4.6, 4.6):
            k.pipe(s.white, [(x, 21.7, z), (x, 23.0, z), (x + 0.6, 23.4, z), (x + 1.1, 23.1, z)], 0.42, 7)
    k.box(s.grey, (6, 1.1, 5), (31, 21.9, 0))
    # The arch of the funnel: a navy rim round slats, both sides; bright pipes through the top.
    n = 16
    arc = [(0.5 + 10.4 * math.copysign(abs(math.cos(a)) ** 1.25, math.cos(a)), 21.8 + 6.5 * math.sin(a) ** 0.95) for a in np.linspace(math.pi, 0, n + 1)]
    ins = [(0.5 + (x - 0.5) * 0.83, 21.8 + (y - 21.8) * 0.83) for x, y in arc]
    for z in (-1, 1):
        for i in range(n):
            q = [arc[i], arc[i + 1], ins[i + 1], ins[i]]
            q = [(x, y, z * (4.1 - (y - 21.8) * 0.13)) for x, y in q]
            k.poly(s.navy, *(q[::-1] if z > 0 else q))
        q = [(x, y, z * (3.75 - (y - 21.8) * 0.13)) for x, y in ins]
        k.poly(s.dark, *(q[::-1] if z > 0 else q))
        for j in range(8):
            y = 22.1 + j * 0.66
            xs = [x for (x, h), (x2, h2) in zip(ins, ins[1:]) if min(h, h2) <= y <= max(h, h2)] or [0.5]
            lo_, hi_ = min(xs) + 0.4, max(xs) + 0.4
            k.box(s.navy, (max(0.5, hi_ - lo_), 0.3, 0.4), ((lo_ + hi_) / 2, y, z * (3.85 - (y - 21.8) * 0.13)))
    k.grid(s.navy, [[(x, y, z * (4.1 - (y - 21.8) * 0.13)) for x, y in arc] for z in (-1, 1)], False, 40)
    k.grid(s.navy, [[(x, y, z * (4.1 - (y - 21.8) * 0.13)) for x, y in arc][::-1] for z in (-1, 1)], False, 40)
    for x, r in ((-2.4, 0.5), (-0.7, 0.5), (1.0, 0.65), (2.7, 0.5)):
        k.pipe(s.grey, [(x, 27.4, 0), (x, 31.0, 0)], r, 10)
        k.poly(s.dark, *[(x + r * 0.8 * math.cos(t), 31.02, -r * 0.8 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)[:-1]])
    # Along the walk: a rescue boat each side, rafts in their drums.
    for z in (-1, 1):
        s.dinghy(-10.5 * z, 13.3, z * 12.9)
        for x in (32, 28.6, 8, 4.6, -24, -34, -37.4, -50):
            s.raft(x * z, 12.6, z * 13.0)
        for x in (12.0, -20.0):
            k.box(s.white, (3.0, 2.5, 2.4), (x * z, 12.5, z * 12.9))
    return s.done(name)


def queen(name):
    """139 m, older and plainer: a rounded bow with an open deck on it, one white bridge over a lounge well forward, a mast and two funnels far aft, a blue line down the hull."""
    def side(put, rnd):
        for i in range(60):                                                 # the blue line, sinking to the stern a little
            q = 62 - i * 2.15
            put(q, q - 2.2, 5.6 + 0.012 * (62 - q), 6.55 + 0.009 * (62 - q), NAVY)
        for q in (43, 34, 26, 4, -6, -30, -40):
            put(q, q - 5.0, 8.0, 9.2, PANE, None, 0)
        for y in (8.1, 8.45, 8.8, 9.15, 9.5):
            put(52.5, 48.5, y, y + 0.14, 0x8f9698)
    s = Ship(name.replace("-", "_"), 142.0, side)
    k = s.k
    bow, stern = 69.5, -69.5
    hull = lambda x0, x1, w: ends(x0, x1, w, 6.4, 26)  # noqa: E731
    s.wall(hull(63, -64, 10.4), -1.4, 1.2, s.black, hull(66.5, -66.5, 12.0))
    s.side(hull(66.5, -66.5, 12.0), 1.2, 6.4, hull(68.6, -68.6, 12.3))
    top = hull(bow, stern, 12.4)
    s.side(hull(68.6, -68.6, 12.3), 6.4, 11.4, top)
    s.lid(top, 11.4, s.deck)
    s.rail(top, 11.4)
    for d in (1, -1):                                                       # the car deck's mouth at either end
        q = [(d * 69.6, 4.6, 4.9 * d), (d * 69.6, 4.6, -4.9 * d), (d * 69.9, 9.6, -4.9 * d), (d * 69.9, 9.6, 4.9 * d)]
        k.poly(s.dark, *q)
    # ---- The passengers' deck: a rounded lounge forward, open walks down both sides behind it.
    house = ends(50, -56, 9.4, 5.6, 9)
    s.wall(house, 11.4, 14.4)
    s.glass(house, 12.2, 13.7, "rooms", 0, 31.0)
    s.slab(ends(38, -60, 12.3, 8.0, 5), 14.2, 14.5, s.white, s.deck)
    s.slab(ends(51, 34, 10.2, 6.0, 9), 14.4, 14.75, s.white, s.white)
    s.rail(ends(36, -59.8, 12.1, 8.0, 5), 14.5)
    for x in range(-56, 37, 6):
        for z in (-12.05, 12.05):
            k.box(s.white, (0.26, 2.9, 0.26), (x, 11.4, z))
    # ---- Above: the bridge, white and rounded, sloping down into a long low house.
    lo, hi = ends(49, 30, 9.2, 4.6, 9), ends(47.6, 31, 8.8, 4.4, 8)
    s.wall(lo, 14.75, 19.4, None, hi)
    s.glass(ends(48.2, 34, 9.05, 4.5, 8.6), 17.6, 18.9, "bridge", 0.04, 13.0)
    s.slab(ends(48.6, 30.6, 9.6, 5.2, 9), 19.4, 19.75, s.white, s.deck)
    for z in (-1, 1):                                                       # its wings
        k.box(s.white, (3.6, 1.2, 3.4), (41, 16.3, z * 10.8))
        k.box(s.white, (3.8, 0.2, 3.7), (41, 19.3, z * 10.8))
        k.box(s.dark, (3.2, 0.9, 3.0), (41, 18.0, z * 10.8))
    k.poly(s.white, (30.6, 19.75, -7), (30.6, 19.75, 7), (22, 14.6, 7), (22, 14.6, -7))
    for z in (-7, 7):
        q = [(30.6, 14.5, z), (30.6, 19.75, z), (22, 14.6, z)]
        k.poly(s.white, *(q if z < 0 else q[::-1]))
    mid = [(20, -6.4), (20, 6.4), (-46, 6.4), (-46, -6.4)]
    s.wall(mid, 14.5, 17.4)
    s.lid(mid, 17.4, s.deck)
    s.rail(mid, 17.4)
    for i in range(12):
        for z in (-1, 1):
            k.box(s.dark, (2.0, 0.9, 0.08), (15 - i * 5.2, 15.7, z * 6.42))
    # The masts, and the funnels one behind the other, blue with a pale band.
    k.pipe(s.white, [(40, 19.7, 0), (38.6, 27, 0)], [0.35, 0.12], 6)
    k.pipe(s.white, [(36, 19.7, 0), (38.9, 25.2, 0)], 0.14, 5)
    k.box(s.grey, (0.3, 0.3, 3.2), (39.4, 23, 0))
    k.grid(s.white, [[(-2 + a * r, y, b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, r in ((17.4, 1.5), (22.6, 0.6))], True, 20)
    k.box(s.white, (3.0, 0.2, 3.0), (-2, 22.6, 0))
    k.pipe(s.dark, [(-2, 22.8, 0), (-2, 28.6, 0)], [0.2, 0.08], 5)
    k.box(s.grey, (0.3, 0.3, 3.0), (-2, 25.0, 0))
    for x, h, r in ((-12.5, 23.0, 1.0), (-20, 20.6, 0.72)):
        plan = lambda y: [(x + (3.0 * math.cos(a)) * r - (y - 17.4) * 0.12, y, 2.1 * r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]  # noqa: E731,B023
        for y0, y1, m in ((17.4, h - 0.8, s.navy), (h - 0.8, h, s.dark)):
            k.grid(m, [plan(y0), plan(y1)], True, 40)
        k.poly(s.dark, *plan(h)[::-1])
        for dx in (-0.8, 0.8):
            k.pipe(s.dark, [(x - 0.7 + dx, h - 0.2, 0), (x - 0.9 + dx, h + 1.0, 0)], 0.32, 7)
    k.box(s.white, (10, 2.0, 7), (-34, 17.4, 0))
    k.ball(s.white, 0.8, (-40, 19.4, 3), segs=10, rings=7)
    for x in (12, 6, -26, -44):
        k.pipe(s.white, [(x, 17.4, 3.4), (x, 18.8, 3.4), (x + 0.9, 19.1, 3.4)], 0.42, 7)
        k.pipe(s.white, [(x, 17.4, -3.4), (x, 18.8, -3.4), (x + 0.9, 19.1, -3.4)], 0.42, 7)
    for z in (-1, 1):
        s.dinghy(29, 14.7, z * 11.2)
        k.pipe(s.white, [(26.6, 14.5, z * 10), (28.4, 18.0, z * 11.4)], 0.2, 5)
        for x in (18, 14.6, -4, -7.4, -28, -31.4, -48):
            s.raft(x, 14.6, z * 11.2)
    return s.done(name)


def cowichan(name):
    """139 m, alike at both ends: the car deck open along its sides, a lounge with big windows over it, a wheelhouse on a white step at each end, two navy funnels amidships."""
    def side(put, rnd):
        put(58, -58, 9.35, 9.75, NAVY)
        for a in range(-44, 45, 11):                                        # the upper car deck, seen through the hull's openings
            put(a + 4.8, a - 4.8, 6.4, 8.6, 0x20282e, None, 1)
            put(a + 4.8, a - 4.8, 6.4, 6.75, 0xc3c8c8)
        for i in range(39):
            q = 56.6 - i * 2.95
            put(q, q - 2.1, 10.9, 12.4, PANE, rnd.uniform(0.7, 1.3))
        for q in (62, 59.5, -58, -60.5):
            put(q, q - 1.2, 7.0, 8.2, 0xc6cac9)
    s = Ship(name.replace("-", "_"), 142.0, side)
    k = s.k
    e = lambda x, w, tip, run: ends(x, -x, w, tip, run)  # noqa: E731
    s.wall(e(58, 9.5, 2.0, 24), -1.4, 1.0, s.black, e(62, 11.6, 4.0, 22))
    s.side(e(62, 11.6, 4.0, 22), 1.0, 5.6, e(66.5, 12.5, 6.2, 18))
    s.side(e(66.5, 12.5, 6.2, 18), 5.6, 9.4, e(64.5, 12.7, 7.4, 14))
    s.side(e(64.5, 12.9, 7.4, 14), 9.4, 13.4, e(63.0, 12.9, 7.6, 13))
    s.lid(e(63.0, 12.9, 7.6, 13), 13.4, s.deck)
    s.rail(e(62.8, 12.7, 7.5, 13), 13.4)
    for d in (1, -1):
        for x0, y0, x1, y1 in ((64.75, 3.2, 66.62, 5.6), (66.62, 5.6, 65.25, 8.3)):
            k.poly(s.dark, (d * x0, y0, 4.6 * d), (d * x0, y0, -4.6 * d), (d * x1, y1, -4.6 * d), (d * x1, y1, 4.6 * d))
        for z in range(-6, 7, 2):                                           # the lounge's own windows forward
            quad(s, "rooms", [(d * 64.75, 10.9, z * d + 0.75 * d), (d * 64.75, 10.9, z * d - 0.75 * d), (d * 64.2, 12.4, z * d - 0.75 * d), (d * 64.2, 12.4, z * d + 0.75 * d)], 0.055)
        w = lambda pts: [(d * x, d * z) for x, z in pts]  # noqa: E731,B023
        base = w([(36, -7.6), (55, -7.6), (59, -4.0), (59, 4.0), (55, 7.6), (36, 7.6)])
        s.wall(base, 13.4, 16.6)
        s.lid(base, 16.6, s.deck)
        s.rail(base, 16.6)
        for x in (40, 44, 48, 52):
            for z in (-7.62, 7.62):
                k.box(s.dark, (1.3, 1.0, 0.08), (d * x, 14.8, z))
        lo = w([(43.0, -5.4), (52.0, -5.4), (56.0, -2.6), (56.0, 2.6), (52.0, 5.4), (43.0, 5.4)])
        up = w([(42.6, -5.8), (52.4, -5.8), (56.8, -2.8), (56.8, 2.8), (52.4, 5.8), (42.6, 5.8)])
        s.wall(lo, 16.6, 17.9)
        s.wall(lo, 17.9, 20.2, s.white, up)
        s.glass(up, 18.3, 19.8, "bridge", 0.03, 13.0)
        s.slab(w([(42.0, -6.4), (52.8, -6.4), (57.6, -3.2), (57.6, 3.2), (52.8, 6.4), (42.0, 6.4)]), 20.2, 20.55, s.white, s.deck)
        for z in (-1, 1):                                                   # wings out to the ship's side
            k.box(s.white, (3.2, 1.2, 6.8), (d * 49, 16.7, z * 9.0))
            k.box(s.white, (0.3, 3.3, 0.3), (d * 49, 13.4, z * 12.0))
            k.box(s.grey, (0.9, 1.1, 0.9), (d * 49, 17.9, z * 11.6))
        k.pipe(s.white, [(d * 47, 20.5, 0), (d * 46.4, 27.5, 0)], [0.4, 0.12], 6)
        k.pipe(s.white, [(d * 44, 20.5, 0), (d * 46.6, 25, 0)], 0.16, 5)
        k.box(s.white, (2.0, 0.18, 2.4), (d * 46.8, 23.2, 0))
        k.box(s.grey, (0.35, 0.3, 3.4), (d * 47.4, 23.7, 0))
        k.box(s.grey, (0.3, 0.25, 2.4), (d * 46.5, 26.0, 0))
        k.ball(s.white, 0.7, (d * 44.5, 21.6, 3.6), segs=10, rings=7)
        s.dinghy(d * 31, 13.6, d * 11.0)
        for x in (24, 20.6, 6, 2.6):
            for z in (-1, 1):
                s.raft(d * x, 13.5, z * 11.5)
    mid = [(27, -6.2), (27, 6.2), (-27, 6.2), (-27, -6.2)]
    s.wall(mid, 13.4, 16.4)
    s.lid(mid, 16.4, s.white)
    s.rail(mid, 16.4)
    for i in range(10):
        for z in (-1, 1):
            k.box(s.dark, (1.6, 1.0, 0.08), (22.5 - i * 5, 14.7, z * 6.22))
    for x, z in ((7.5, 3.0), (-7.5, -3.0)):
        plan = lambda y: [(x + 3.1 * math.cos(a) - (y - 16.4) * 0.1, y, z + 1.8 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 17)[:-1]]  # noqa: E731,B023
        k.grid(s.navy, [plan(16.4), plan(22.2)], True, 40)
        k.grid(s.dark, [plan(22.2), plan(23.0)], True, 40)
        k.poly(s.dark, *plan(23.0)[::-1])
        for dx in (-0.9, 0.7):
            k.pipe(s.dark, [(x - 0.7 + dx, 22.8, z), (x - 0.8 + dx, 24.2, z)], 0.36, 7)
    k.box(s.white, (6, 2.2, 6), (17, 16.4, 0))
    k.box(s.white, (6, 2.2, 6), (-18, 16.4, 0))
    for x in (23, 12.5, 1, -2, -12.8, -24):
        for z in (-4.2, 4.2):
            k.pipe(s.white, [(x, 16.4, z), (x, 17.7, z), (x + 0.9, 18.0, z)], 0.4, 7)
    return s.done(name)


def salish(name):
    """107 m, the small new ones for the Gulf Islands: a white hull swept up to a high bow at both ends, a tall wheelhouse amidships over two steps of cabins."""
    def side(put, rnd):
        put(33, -33, 8.6, 9.0, NAVY)
        for i in range(24):
            q = 33 - i * 2.8
            if i % 6 != 5:
                put(q, q - 2.0, 6.9, 8.1, PANE, rnd.uniform(0.7, 1.3))
                put(q - 0.4, q - 2.2, 10.0, 11.2, PANE, rnd.uniform(0.7, 1.3))
        for q in (40, 37.2, -35.2, -38):
            put(q, q - 2.0, 6.7, 8.3, 0x232c33, None, 1)
    s = Ship(name.replace("-", "_"), 112.0, side)
    k = s.k
    e = lambda x, w, tip, run: ends(x, -x, w, tip, run)  # noqa: E731
    s.wall(e(46, 9.0, 1.6, 20), -1.4, 0.9, s.black, e(50, 11.0, 3.0, 20))
    s.wall(e(50, 11.0, 3.0, 20), 0.9, 2.2, s.black, e(53.4, 12.0, 6.0, 14))
    s.side(e(53.4, 12.0, 6.0, 14), 2.2, 6.0, e(53.0, 12.0, 6.8, 13))
    s.lid(e(52.9, 11.9, 6.8, 13), 4.2, s.deck)
    mid = [(36, -12.0), (36, 12.0), (-36, 12.0), (-36, -12.0)]
    s.side(mid, 6.0, 9.0)
    s.lid(mid, 9.0, s.deck)
    for d in (1, -1):                                                       # bulwarks sloping from the cabins' height to the bow
        for z in (-12.0, 12.0):
            q = [(d * 36, 5.9, z), (d * 49.5, 5.9, z * 0.8), (d * 36, 9.0, z)]
            q2 = [(x, y, v * 0.995) for x, y, v in q]
            f = (z > 0) == (d > 0)
            k.poly(s.white, *(q if f else q[::-1]))
            k.poly(s.white, *(q2[::-1] if f else q2))
        k.poly(s.dark, (d * 36.05, 4.4, 8.5 * d), (d * 36.05, 4.4, -8.5 * d), (d * 36.05, 8.4, -8.5 * d), (d * 36.05, 8.4, 8.5 * d))
    top = e(35, 11.6, 9.4, 5)
    s.side(top, 9.0, 11.8, e(33.4, 11.0, 8.8, 5))
    s.lid(e(33.4, 11.0, 8.8, 5), 11.8, s.deck)
    s.rail(e(33.4, 11.0, 8.8, 5), 11.8)
    s.rail(mid, 9.0)
    t2 = e(17, 7.4, 6.0, 3)
    s.house(t2, 11.8, 14.6, "rooms", None, (0.9, 0.7))
    s.rail(t2, 14.6)
    t3, t4 = e(8.2, 6.2, 4.0, 3), e(9.6, 7.4, 4.8, 3.4)
    s.wall(t3, 14.6, 17.4)
    s.wall(t3, 17.4, 20.0, s.white, t4)
    s.glass(t4, 17.9, 19.5, "bridge", 0.05, 13.0)
    s.slab(e(10.4, 8.2, 5.2, 3.6), 20.0, 20.35, s.white, s.white)
    for d in (1, -1):
        k.box(s.white, (2.4, 1.1, 4.4), (0, 16.6, d * 9.2))
        k.pipe(s.white, [(d * 22, 11.8, 0), (d * 22, 21, 0)], 0.4, 8)
        k.box(s.white, (0.3, 0.5, 2.6), (d * 22, 21, 0))
        for z in (-1, 1):
            q = [(-3.4, 11.8), (3.4, 11.8), (1.6, 15.2), (-0.4, 15.2)]       # a funnel's casing each side, navy
            f = [(d * (13 + x), y, z * 9.2) for x, y in q]
            b = [(d * (13 + x), y, z * 7.6) for x, y in q]
            fl = (d * z) > 0
            k.poly(s.navy, *(f if fl else f[::-1]))
            k.poly(s.navy, *(b[::-1] if fl else b))
            for i in range(4):
                j = (i + 1) % 4
                r = [f[j], f[i], b[i], b[j]]
                k.poly(s.navy, *(r if fl else r[::-1]))
            s.raft(d * 27, 11.9, z * 9.8)
            s.raft(d * 30.4, 11.9, z * 9.8)
        s.dinghy(d * 21, 11.9, d * 9.6)
    k.grid(s.white, [[(a * r, y, b * r) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, r in ((20.3, 1.3), (27.5, 0.45))], True, 20)
    for y, w in ((22.5, 3.4), (24.6, 2.8), (26.6, 3.6)):
        k.box(s.white, (w * 0.7, 0.15, w), (0, y, 0))
        k.box(s.grey, (0.35, 0.3, w), (0.9, y + 0.4, 0))
    k.pipe(s.white, [(0, 27.5, 0), (0, 31, 0)], [0.2, 0.07], 5)
    return s.done(name)


def northern(name):
    """151 m, the long-haul one up the north coast ( Prince Rupert ): a high flared bow, a raked front under a wide bridge, cabins in rows behind it, a slatted navy funnel aft, a flat stern with its door."""
    DECK, AFT, ROOF = 12.4, 17.5, 23.6

    def side(put, rnd):
        for j in range(186):                                                # silver paint sweeping down from the bow
            y = 3.0 + j * 0.0508
            put(76, 42 - (12.4 - y) * 3.3, y, y + 0.06, 0xb0b5b7)
        put(76, -76, 10.9, 12.4, NAVY)
        for a, n in ((42, 11), (-37, 14)):
            for i in range(n):
                put(a - i * 2.4, a - i * 2.4 - 1.5, 11.3, 12.0, PANE)
        for i in range(9):                                                  # the lounge's big windows, each in three lights
            q = 43.2 - i * 2.95
            for f in (0, 0.75, 1.5):
                put(q - f, q - f - 0.62, 13.5, 15.6, PANE, rnd.uniform(0.7, 1.3))
        for i in range(10):
            put(-40.4 - i * 2.35, -41.4 - i * 2.35, 14.4, 15.5, PANE, rnd.uniform(0.7, 1.3))
        for q in (6, -8, -24, -40, -52):
            put(q, q - 0.6, 8.6, 9.1, 0xc2c7c8)
        put(3, -20, 3.4, 3.75, 0xc9cdcc)
        put(52.6, 51.8, 6.2, 8.0, 0x6a6f72)
    s = Ship(name.replace("-", "_"), 152.0, side)
    k = s.k
    red = mat("fs_boot", 0xa8452f, 0.6)
    ring = lambda bow, stern, half, tip, run, tip2, tail=5: ends(bow, stern, half, tip, run, tail, tip2, 14)  # noqa: E731
    keel, foot = ring(68.6, -74.6, 10.9, 0.4, 44, 9.6), ring(69.8, -75.3, 11.3, 0.7, 42, 10.4)
    up = lambda m, a, y0, b, y1: k.grid(m, [[(x, y0, z) for x, z in a], [(x, y1, z) for x, z in b]], True, 25)  # noqa: E731
    up(red, keel, -1.4, foot, 0.7)
    waist = ring(70.6, -75.4, 11.45, 0.9, 40, 10.6)
    up(s.black, foot, 0.7, waist, 3.4)
    k.pipe(red, [(66, -0.4, 0), (72.6, -0.2, 0), (73.4, -0.5, 0)], [1.0, 0.9, 0.2], 10)
    mid, top = ring(73.0, -75.0, 11.45, 2.0, 35, 10.6), ring(75.5, -74.2, 11.45, 3.8, 29, 10.6)
    s.side(waist, 3.4, 8.0, mid)
    s.side(mid, 8.0, DECK, top)
    s.lid(top, DECK, s.deck)
    fore = [(x, z) for x, z in top if x > 48]
    s.wall(fore, DECK, 13.4, None, None, False)                              # the bulwark round the bow
    s.wall([(x * 0.998, z * 0.985) for x, z in fore][::-1], DECK, 13.4, None, None, False)
    for z in (-1, 1):
        for x in (57.5, 63.0):                                              # fairleads, white-rimmed
            i = min(range(len(top)), key=lambda n: abs(top[n][0] - x) + (0 if top[n][1] * z > 0 else 99))
            k.ball(s.white, 0.5, (top[i][0], 11.7, top[i][1]), (1.9, 0.9, 0.7), 10, 6)
        k.pipe(s.grey, [(62, 13.0, z * 3), (60, 13.0, z * 3)], 0.6, 8)
    # ---- The front: a big raked face, three panes of lounge glass along its foot, a row of cabins over them.
    block = lambda d: [(14, -11.42), (49 - d, -11.42), (54 - d, -6.5), (54 - d, 6.5), (49 - d, 11.42), (14, 11.42)]  # noqa: E731
    H = 21.6
    at = lambda y: (y - DECK) * 0.8  # noqa: E731
    s.side(block(0), DECK, 16.0, block(at(16)))
    s.wall(block(at(16)), 16.0, H, None, block(at(H)))
    s.lid(block(at(H)), H, s.deck)

    def face(i, a, b, y0, y1, d=0.05):
        """A pane on one of the front's three faces ( a..b across it )."""
        out = []
        for t, y in ((a, y0), (b, y0), (b, y1), (a, y1)):
            r = block(at(y) - d)
            out.append((r[i][0] + (r[i + 1][0] - r[i][0]) * t, y, (r[i][1] + (r[i + 1][1] - r[i][1]) * t) * 1.003))
        return out
    for i, n in ((1, 1), (2, 1), (3, 1)):
        p = face(i, 0.05, 0.95, 13.4, 15.9)
        quad(s, "bridge", [p[1], p[0], p[3], p[2]], 0.5 if i != 2 else 0.95)
    for i, q in ((1, (0.25, 0.7)), (2, (0.08, 0.25, 0.42, 0.6, 0.77, 0.93)), (3, (0.3, 0.75))):
        for t in q:
            w = 0.055 if i != 2 else 0.032
            p = face(i, t - w, t + w, 18.3, 19.4)
            k.poly(s.dark, *p[::-1])
    for z in (-1, 1):
        for x in (37.5, 34.5, 31.5, 28.5, 25, 21.5, 18):
            k.box(s.dark, (0.9, 1.1, 0.08), (x, 18.3, z * 11.44))
        t = [(14, DECK, z * 11.42), (9.5, DECK, z * 11.42), (14, 17.2, z * 11.42)]   # ( its after edge sweeps down to the open deck )
        t2 = [(x, y, v - z * 0.25) for x, y, v in t]
        k.poly(s.white, *(t if z < 0 else t[::-1]))
        k.poly(s.white, *(t2[::-1] if z < 0 else t2))
    s.rail([(x - 0.3, z) for x, z in block(at(H))], H, True)
    # ---- The bridge, out over both sides, dark glass leaning.
    low = [(33.6, -12.6), (42.4, -12.6), (45.0, -7.0), (48.4, -4.6), (48.4, 4.6), (45.0, 7.0), (42.4, 12.6), (33.6, 12.6)]
    grow = lambda rg, d: [(x + (d if x > 40 else -d), z + math.copysign(d, z)) for x, z in rg]  # noqa: E731
    s.slab(grow(low, -1.2), H - 0.02, 22.4, s.white, s.white, low)
    s.wall(low, 22.4, 23.3)
    s.wall(low, 23.3, 25.0, s.white, grow(low, 0.6))
    s.glass(low, 23.32, 24.98, "bridge", 0.6, 13.0, d=0.05)
    s.slab(grow(low, 1.2), 25.0, 25.5, s.white, s.white)
    s.rail(grow(low, 0.7), 25.5)
    for x, z in ((46, 0), (43, -8), (43, 8), (36, -11), (36, 11)):
        k.pipe(s.grey, [(x, 25.5, z), (x, 27.4, z)], 0.1, 5)
        k.box(s.grey, (0.6, 0.6, 0.6), (x, 27.2, z))
    k.box(s.white, (6, 1.6, 6.4), (31.5, 23.55, 0))                           # the mast on its step, leaning back
    k.grid(s.white, [[(30.8 - (y - 25) * 0.45 + a * w, y, b * w * 0.8) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, w in ((25.1, 1.7), (31.4, 0.7))], True, 20)
    for y, w in ((27.4, 3.0), (31.4, 2.4)):
        k.box(s.white, (w, 0.2, w * 1.2), (32.6 - (y - 25) * 0.45, y, 0))
        k.box(s.grey, (0.4, 0.35, 4.0), (33.2 - (y - 25) * 0.45, y + 0.7, 0))
    k.pipe(s.white, [(28, 31.5, 0), (28, 34.6, 0)], [0.2, 0.07], 5)
    # ---- The long house of cabins, in from the side over an open deck; the lower tier comes out flush again aft.
    house = [(16, -9.7), (16, 9.7), (-49, 9.7), (-52, 7.4), (-52, -7.4), (-49, -9.7)]
    s.wall(house, DECK, ROOF)
    s.lid(house, ROOF, s.white)
    s.rail(house, ROOF)
    s.wall([(34.5, -9.7), (34.5, 9.7), (16, 9.7), (16, -9.7)], H, ROOF)
    s.lid([(34.5, -9.7), (34.5, 9.7), (16, 9.7), (16, -9.7)], ROOF, s.white)
    tier, tip = [(-38, -11.44), (-38, 11.44), (-69, 11.44), (-74.2, 10.6), (-74.2, -10.6), (-69, -11.44)], [(-38, -11.44), (-38, 11.44), (-68, 11.44), (-72.6, 10.6), (-72.6, -10.6), (-68, -11.44)]
    half = [(a[0] + (b[0] - a[0]) * 0.7, a[1]) for a, b in zip(tier, tip)]
    s.side(tier, DECK, 16.0, half)
    s.wall(half, 16.0, AFT, None, tip)
    s.lid(tip, AFT, s.deck)
    s.rail(tip, AFT)
    for z in (-1, 1):
        for i in range(13):
            k.box(s.dark, (0.8, 1.0, 0.08), (12 - i * 2.9, 18.4, z * 9.72))
        for i in range(8):
            k.box(s.dark, (0.8, 1.0, 0.08), (-29 - i * 2.6, 18.9, z * 9.72))
        for i in range(8):
            k.box(s.grey, (1.7, 0.7, 0.08), (13 - i * 7.6, 21.4, z * 9.72))
            k.box(s.dark, (1.7, 1.0, 0.08), (11 - i * 2.9, 13.7, z * 9.72))
        for x in (-10.5, -44):
            k.box(s.dark, (0.9, 1.9, 0.08), (x, 20.6 if x > -20 else 17.6, z * 9.73))
        s.rail([(9.5, -11.3), (-38, -11.3)] if z < 0 else [(-38, 11.3), (9.5, 11.3)], DECK, False)
        for x in (-66.6, -69.8):                                            # the two tall ovals in the stern's cheeks
            n = 14
            q = [(x + 1.0 * math.cos(a), 14.9 + 1.7 * math.sin(a), z * (11.47 if x > -68 else 11.32)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]]
            k.poly(s.dark, *(q if z > 0 else q[::-1]))
        # the lifeboat under its arms, white below and orange above; the rescue boat forward of it; stairs; rafts
        b = [(-15.6, 0.15), (-16.6, 0.75), (-18.6, 1.0), (-23.4, 1.0), (-25.2, 0.75), (-26.0, 0.15)]
        k.pipe(s.white, [(x, 18.9, z * 11.6) for x, _ in b], [1.45 * r for _, r in b], 12)
        k.pipe(s.orange, [(x, 19.6, z * 11.6) for x, _ in b], [1.5 * r for _, r in b], 12)
        for x in (-17.4, -24.2):
            k.pipe(s.white, [(x, 17.0, z * 9.7), (x, 20.6, z * 10.2), (x, 21.9, z * 11.6), (x, 21.0, z * 11.6)], 0.2, 5)
        s.dinghy(-10.4, 14.6, z * 11.4)
        k.pipe(s.white, [(-28.5, 17.3, z * 10.6), (-34.5, DECK + 0.2, z * 10.6)], 0.5, 4)
        k.box(s.white, (9, 0.25, 1.8), (-33, 17.25, z * 10.6))
        for x in (6.5, 3.1, -0.3):
            s.raft(x, DECK + 0.1, z * 10.8)
    s.wall([(-55, -8.6), (-55, 8.6), (-65, 8.6), (-65, -8.6)], AFT, 18.1)     # the glazed shelter aft
    s.glass([(-55, 8.6), (-65, 8.6), (-65, -8.6), (-55, -8.6)], 18.1, 20.2, "lounge", 0, 21.0, False)
    k.box(s.white, (11, 0.3, 18), (-60, 20.2, 0))
    k.box(s.white, (0.3, 2.7, 17.2), (-55, AFT, 0))
    # The stern: its door open on the car deck, framed in grey.
    for y0, y1, w, m, d in ((4.0, 9.9, 5.6, s.grey, 0.08), (4.7, 9.4, 4.7, s.dark, 0.16)):
        xx = lambda y: (-75.4 + (0.4 * (y - 3.4) / 4.6 if y < 8 else 0.4 + 0.8 * (y - 8) / 4.4)) - d  # noqa: E731,B023
        r = [(xx(y0), y0, -w), (xx(8.0), 8.0, -w), (xx(y1), y1, -w), (xx(y1), y1, w), (xx(8.0), 8.0, w), (xx(y0), y0, w)]
        k.poly(m, r[0], r[5], r[4], r[1])
        k.poly(m, r[1], r[4], r[3], r[2])
    # ---- The funnel: a navy sweep up and back, slats between its cheeks, steel pipes out of the top.
    n, X, Y = 12, -15.0, ROOF
    arc = [(-2.2 - 18.8 * t, Y + 8.4 * math.sin(math.pi / 2 * t) ** 0.9) for t in np.linspace(0, 1, n + 1)] + [(-23.6, Y + 4.4), (-26.2, Y)]
    ins = [(X + (x - X) * 0.84, Y + (y - Y) * 0.84) for x, y in arc]
    W = lambda y: 3.9 - (y - Y) * 0.14  # noqa: E731
    for z in (-1, 1):
        for i in range(n):
            q = [(x, y, z * W(y)) for x, y in (arc[i], arc[i + 1], ins[i + 1], ins[i])]
            k.poly(s.navy, *(q if z > 0 else q[::-1]))
        q = [(x, y, z * (W(y) - 0.4)) for x, y in ins]
        k.poly(s.dark, *(q if z > 0 else q[::-1]))
        for j in range(9):
            y = Y + 0.4 + j * 0.8
            xs = [a + (b - a) * (y - h) / (g - h) for (a, h), (b, g) in zip(ins, ins[1:]) if min(h, g) <= y < max(h, g)] or [X]
            a, b = min(xs) - 1.4, max(xs)
            k.box(s.navy, (max(0.5, b - a), 0.36, 0.5), ((a + b) / 2, y, z * (W(y) - 0.2)))
    k.grid(s.navy, [[(x, y, z * W(y)) for x, y in arc] for z in (1, -1)], False, 40)
    for x in (-17.0, -18.4, -19.8, -21.0):
        k.pipe(s.grey, [(x + 1.2, 30.4, 0.9 if int(x) % 2 else -0.9), (x - 1.0, 34.4, 0.9 if int(x) % 2 else -0.9)], 0.42, 9)
    for x, z, r in ((9.0, 0, 0.9), (-32, 3, 0.6), (22, 4, 0.6)):
        k.pipe(s.white, [(x, ROOF, z), (x, ROOF + 1.9, z)], 0.24, 6)
        k.ball(s.white, r, (x, ROOF + 2.4, z), segs=12, rings=8)
    for x, z, w in ((3, -4, 3.0), (-31, -3, 3.4), (-40, 2, 4), (17, -4, 2.4)):
        k.box(s.grey, (w * 1.4, 1.1, w), (x, ROOF, z))
    return s.done(name)


BUILD = {"ferry-northern": northern, "ferry-cowichan": cowichan, "ferry-salish": salish, "ferry-queen": queen, "ferry-spirit": spirit, "ferry-coastal": coastal}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out, name + ".glb"), [BUILD[name](name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 14, 0), 118, ((0, 8), (38, 7), (125, 25), (300, 20)), 900)
