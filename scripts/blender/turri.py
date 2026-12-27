"""Valparaiso's old clock building at the meeting of its bank streets ( 1920s ), for City Drive: a thin wedge of banded stone, a clock stage on its narrow end, a glass lantern on that.
  python turri.py OUT valparaiso-clock [preview]
x along compass 129.3, out of its narrow end; z to the right; y 0 the pavement there. Metres.
Its plan is the open map's, its heights and its narrow end are measured off photos, looked at only. Its west end is a guess."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import bar, edge  # noqa: E402
from courthouse import dial  # noqa: E402
from glasstower import lid, out, right  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import Block  # noqa: E402
from mason import shade  # noqa: E402
from painted import blur, look, noise, picture, rgb  # noqa: E402

TAU = math.tau
RING = right([(0, -3.55), (-12.95, -2.65), (-49.5, 0.79), (-47.7, 14.1), (0, 3.55)])
BASE, BELT, EAVE = 8.3, 26.4, 29.7
FLOORS = ((9.2, 12.1), (14.2, 16.8), (18.9, 21.3), (23.4, 25.4))


def banded(name, tone, dark, seed):
    """Stone in level bands with a groove between each, eight to the picture."""
    H, W = 512, 512
    rnd = np.random.default_rng(seed)
    c = np.ones((H, W, 3)) * rgb(tone)
    band = H // 8
    for i in range(8):
        c[i * band:(i + 1) * band] *= 1 + rnd.uniform(-0.035, 0.035)
        off = rnd.integers(0, 90)
        for x in range(off, W, 96):                                                          # the upright joints, hardly seen
            c[i * band:(i + 1) * band, x:x + 2] *= 0.965
    c *= (1 + 0.09 * noise((H, W), 60, 14, rnd) + 0.05 * noise((H, W), 6, 6, rnd))[..., None]
    y = np.arange(H) % band
    c[y < 6] = rgb(dark)
    c[(y >= 6) & (y < 9)] *= 1.12
    c[y >= band - 3] *= 0.8
    return picture(name, np.clip(c, 0, 1), 0.93)


class Turri(Block):
    def __init__(self):
        super().__init__()
        m = self.m
        self.stone = self.skin(banded("tu_bands", 0x857a6c, 0x4a433c, 4), 4.0, "bands")
        self.smooth = self.even("tu_smooth", 0x9a8d79, 0.92)
        self.cut, self.pale = m("tucut", 0x958975, 0.92), m("tupale", 0xb3a58a, 0.92)
        self.sash, self.metal, self.void = m("tusash", 0x39424a, 0.6), m("tumetal", 0x55524e, 0.65), m("tuvoid", 0x24252a, 0.9)
        self.panel = m("tupanel", 0x766c60, 0.93)
        self.glow = m("tuglow", 0xf1ead2, 0.3)

    def window(self, F, s, y0, y1, w, skin=None, bars=3, deep=0.3):
        q = (s - w / 2, s + w / 2, y0, y1)
        self.light(skin or self.stone, F, q, self.sash, deep, bars=bars, up=2, t=0.07)
        return q

    def ledge(self, m, F, y, high, reach, end=0.0, s=0.0, wide=None):
        self.k.box(m, ((wide or F.long) + 2 * end, high, reach + 0.1), (s, y, reach / 2 - 0.05), F)

    def lozenge(self, F, s, y):
        """The panel under a window, a cut stone in its middle."""
        k = self.k
        k.box(self.panel, (2.5, 0.95, 0.12), (s, y, 0.02), F)
        k.box(self.cut, (2.7, 0.16, 0.3), (s, y + 0.95, 0.05), F)
        p = [F(s + u * 0.34, y + 0.47 + v * 0.3, 0.09) for u, v in ((1, -1), (-1, -1), (-1, 1), (1, 1))]
        for a, c in zip(p, p[1:] + p[:1]):
            k.poly(self.cut, a, c, F(s, y + 0.47, 0.3))


def nose(b, F):
    """The narrow end: one window to a floor, the tall door under them, a balcony at the top between two wreaths."""
    k = b.k
    door = (-1.35, 1.35, 0.35, 6.9)
    b.wall(b.stone, F, -4.0, BASE, [door])
    b.light(b.stone, F, door, b.sash, 0.55, bars=2, up=1, glass=True, t=0.12)
    k.box(b.cut, (3.5, 0.45, 0.24), (0, 6.95, 0.05), F)
    holes = [b.window(F, 0, *y, 1.95) for y in FLOORS]
    b.wall(b.stone, F, BASE, BELT, holes)
    for y0, y1 in FLOORS:
        k.box(b.cut, (2.5, 0.18, 0.24), (0, y0 - 0.18, 0.04), F)
        if y0 > 10:
            b.lozenge(F, 0, y0 - 1.35)
    top = b.window(F, 0, 27.0, 29.0, 1.9, b.smooth)
    b.wall(b.smooth, F, BELT, EAVE, [top])
    # The balcony on its two brackets.
    k.box(b.pale, (3.3, 0.24, 1.0), (0, 26.5, 0.48), F)
    k.box(b.pale, (3.3, 0.16, 0.2), (0, 27.6, 0.86), F)
    for s in (-1.52, -0.5, 0.5, 1.52):
        k.box(b.pale, (0.26, 0.88, 0.2), (s, 26.72, 0.86), F)
    for s in (-1.01, 0.0, 1.01):                                                            # pierced panels: a ring in each
        p = [F(s + 0.24 * math.cos(TAU * i / 10), 27.17 + 0.24 * math.sin(TAU * i / 10), 0.86) for i in range(11)]
        k.pipe(b.pale, p, 0.07, 5)
        for e in (-0.33, 0.33):
            k.box(b.pale, (0.08, 0.88, 0.1), (s + e, 26.72, 0.86), F)
    for e in (-1, 1):
        for i in range(3):
            k.box(b.pale, (0.42, 0.26, 0.85 - 0.25 * i), (e * 1.25, 26.24 - 0.26 * i, (0.85 - 0.25 * i) / 2), F)
        for i in range(12):                                                                  # a wreath, a ribbon off it
            t = TAU * i / 12
            k.ball(b.pale, 0.19, F(e * 2.2 + 0.44 * math.cos(t), 28.2 + 0.44 * math.sin(t), 0.08), (1, 1, 1), 6, 4)
        for i in range(4):
            k.ball(b.pale, 0.17 - 0.02 * i, F(e * (1.55 - 0.02 * i), 28.3 - 0.24 * i, 0.06), (1, 1, 1), 6, 4)
            k.ball(b.pale, 0.17 - 0.02 * i, F(e * (2.85 + 0.03 * i), 28.1 - 0.24 * i, 0.06), (1, 1, 1), 6, 4)


def flank(b, F, near, far):
    """A long side: a pier and a lone window by the narrow end ( `near` ), then tall windows between pilasters. `far` finishes the other end the same way."""
    k = b.k
    h = F.long / 2
    way = 1 if F(h, 0)[0] > F(-h, 0)[0] else -1                                              # the narrow end's side of the frame
    at = lambda v: way * (h - v)  # noqa: E731                                               ( v metres back from that end )
    a, z = (4.6 if near else 0.35), F.long - (4.2 if far else 0.35)
    n = max(1, round((z - a) / 3.05))
    step = (z - a) / n
    holes, tops, low = [], [], []
    lone = ([2.55] if near else []) + ([F.long - 2.3] if far else [])
    for v in lone:
        for y0, y1 in FLOORS:
            holes.append(b.window(F, at(v), y0, y1, 1.35, bars=2))
            k.box(b.cut, (1.95, 0.2, 0.34), (at(v), y1 + 0.12, 0.08), F)
            k.poly(b.cut, F(at(v) + 1.05, y1 + 0.32, 0.22), F(at(v) - 1.05, y1 + 0.32, 0.22), F(at(v), y1 + 0.8, 0.22))
            for e in (-1, 1):
                k.pipe(b.cut, [F(at(v) + e * 1.1, y1 + 0.34, 0.14), F(at(v), y1 + 0.85, 0.14)], 0.13, 4)
            k.box(b.cut, (1.8, 0.16, 0.26), (at(v), y0 - 0.16, 0.05), F)
        tops.append(b.window(F, at(v), 27.2, 28.9, 1.2, b.smooth, bars=2))
        low.append(b.window(F, at(v), 1.6, 6.3, 1.5, bars=2, deep=0.4))
    for i in range(n):
        s = at(a + (i + 0.5) * step)
        w = step - 1.05
        q = (s - w / 2, s + w / 2, 8.9, 25.7)
        holes.append(q)
        e = -0.34                                                                            # one tall slot, four windows and three dark panels in it
        b.stone.poly(F(q[0], q[2], 0), F(q[0], q[2], e), F(q[0], q[3], e), F(q[0], q[3], 0))
        b.stone.poly(F(q[1], q[2], e), F(q[1], q[2], 0), F(q[1], q[3], 0), F(q[1], q[3], e))
        b.stone.poly(F(q[1], q[3], 0), F(q[0], q[3], 0), F(q[0], q[3], e), F(q[1], q[3], e))
        b.stone.poly(F(q[0], q[2], 0), F(q[1], q[2], 0), F(q[1], q[2], e), F(q[0], q[2], e))
        G = lambda s, y, d=0.0: F(s, y, d - 0.3)  # noqa: E731
        G.long = F.long
        for j, (y0, y1) in enumerate(FLOORS):
            y0, y1 = (8.9 if j == 0 else y0 - 0.35), (25.7 if j == 3 else y1 + 0.25)
            b.light(b.stone, G, (q[0], q[1], y0, y1), b.sash, 0.1, bars=2, up=2, t=0.07)
            if j:
                p0 = FLOORS[j - 1][1] + 0.25
                k.box(b.panel, (w, y0 - p0, 0.16), (s, p0, -0.26), F)
                k.box(b.cut, (w * 0.62, (y0 - p0) * 0.5, 0.06), (s, p0 + (y0 - p0) * 0.25, -0.17), F)
        tops.append(b.window(F, s, 27.2, 28.9, w - 0.25, b.smooth, bars=3))
        low.append(b.window(F, s, 1.6, 6.3, w, bars=2, deep=0.45))
    for i in range(n + 1):                                                                   # the pilasters
        s = at(a + i * step)
        if abs(s) > h - 0.3:
            continue
        k.box(b.cut, (0.62, 16.3, 0.24), (s, 8.9, 0.08), F)
        k.box(b.cut, (0.86, 0.42, 0.38), (s, 25.2, 0.1), F)
        k.box(b.cut, (0.8, 0.35, 0.34), (s, 8.75, 0.1), F)
        k.box(b.pale, (0.5, 0.75, 0.32), (s, 28.9, 0.12), F)
    b.wall(b.stone, F, -4.0, BASE, low)
    b.wall(b.stone, F, BASE, BELT, holes)
    b.wall(b.smooth, F, BELT, EAVE, tops)


def stage(b):
    """The clock stage: louvres at its foot, a dial on every side between pilasters, a low gable over each; a roof of lead, stone rings, a caged lantern."""
    k = b.k
    X, H = -3.35, 2.95
    square = lambda h: right([(X - h, -h), (X + h, -h), (X + h, h), (X - h, h)])  # noqa: E731
    lid(b.smooth, square(H + 0.35), 33.0)
    for p, q in zip(square(H + 0.3), square(H + 0.3)[1:] + square(H + 0.3)[:1]):
        F = edge(p, q)
        b.wall(b.smooth, F, 31.0, 33.0, [(-1.3, 1.3, 31.65, 32.45)])
        k.box(b.void, (2.6, 0.8, 0.05), (0, 31.65, -0.35), F)
        for i in range(5):
            k.box(b.metal, (2.6, 0.06, 0.3), (0, 31.7 + i * 0.16, -0.14), F)
    b.band(b.pale, square(H + 0.3), (0, 1, 2, 3, 0), [(0, 32.65), (0.18, 32.7), (0.22, 32.95), (0, 33.05)])
    TOP = 37.6
    for p, q in zip(square(H), square(H)[1:] + square(H)[:1]):
        F = edge(p, q)
        b.wall(b.smooth, F, 33.0, TOP)
        for e in (-1, 1):
            for s, w, d in ((2.55, 0.8, 0.2), (1.78, 0.34, 0.12)):
                k.box(b.pale, (w, TOP - 33.9, d + 0.1), (e * s, 33.6, d / 2 - 0.05), F)
                k.box(b.pale, (w + 0.14, 0.3, d + 0.22), (e * s, 33.35, d / 2), F)
                k.box(b.pale, (w + 0.12, 0.22, d + 0.2), (e * s, TOP - 0.5, d / 2), F)
        ring = [(1.62, 0.0), (1.62, 0.16), (1.36, 0.16), (1.3, 0.05)]
        k.grid(b.pale, [[F(r * math.cos(TAU * i / 28), 35.75 + r * math.sin(TAU * i / 28), d) for i in range(28)] for r, d in ring], True, 30)
        dial(b, F, 0, 35.75, 1.26, 0.06)
        for i in range(9):                                                                   # the fringe under it
            s = (i - 4) * 0.27
            k.box(b.pale, (0.13, 0.62 - 0.05 * abs(i - 4), 0.12), (s, 33.75 + 0.1 * abs(i - 4), 0.03), F)
        # Its low gable, a scrolled shell on the point of it.
        y = TOP + 0.75
        k.poly(b.pale, F(2.5, y, 0.32), F(-2.5, y, 0.32), F(0, y + 0.85, 0.32))
        for e in (-1, 1):
            q0 = [F(e * 2.75, y - 0.02, 0.45), F(0, y + 0.95, 0.45), F(0, y + 0.95, -1.7), F(e * 2.75, y - 0.02, -1.7)]
            k.poly(b.pale, *(q0 if e > 0 else q0[::-1]))
            k.pipe(b.pale, [F(e * 2.75, y + 0.02, 0.38), F(0, y + 0.95, 0.38)], 0.12, 5)
        k.ball(b.pale, 0.42, F(0, y + 1.25, 0.1), (0.85, 1.25, 0.6), 10, 7)
        for e in (-1, 1):
            k.ball(b.pale, 0.2, F(e * 0.45, y + 0.85, 0.15), (1, 1, 1), 7, 5)
    b.band(b.pale, square(H), (0, 1, 2, 3, 0), [(0.0, TOP - 0.05), (0.22, TOP), (0.24, TOP + 0.3), (0.55, TOP + 0.45), (0.6, TOP + 0.7), (0.0, TOP + 0.78)])
    lid(b.smooth, square(H), TOP + 0.76)
    foot = TOP + 0.76
    b.band(b.pale, square(H - 0.15), (0, 1, 2, 3, 0), [(0, foot), (0, foot + 0.6), (-0.35, foot + 0.62), (-0.35, foot + 0.2)])
    # The roof, hollowed a little as it rises.
    rows = []
    for r, y in ((H - 0.45, foot + 0.3), (2.0, foot + 1.05), (1.45, foot + 1.8), (1.05, foot + 2.7)):
        rows.append([(p[0], y, p[1]) for p in square(r)])
    k.grid(b.metal, rows, True, 20)
    y = foot + 2.65
    k.box(b.pale, (2.3, 0.5, 2.3), (X, y, 0))
    k.turned(b.pale, [(1.02, y + 0.5), (1.02, y + 0.75), (0.72, y + 0.85), (0.7, y + 1.15), (0.92, y + 1.22), (0.92, y + 1.45), (0.6, y + 1.55), (0.58, y + 1.8), (0.76, y + 1.86), (0.76, y + 2.05), (0.5, y + 2.12), (0.42, y + 2.25), (0, y + 2.25)], 14, at=(X, 0, 0))
    y += 2.2
    egg = [(0.42, 0.0), (0.62, 0.35), (0.72, 0.8), (0.68, 1.25), (0.48, 1.65), (0.2, 1.88), (0, 1.93)]
    k.turned(b.glow, [(r, y + u) for r, u in egg], 12, at=(X, 0, 0))
    for i in range(8):
        t = TAU * i / 8
        k.pipe(b.metal, [(X + (r + 0.02) * math.cos(t), y + u, (r + 0.02) * math.sin(t)) for r, u in egg[:-1]], 0.03, 4)
    for r, u in egg[1:-2]:
        k.pipe(b.metal, [(X + (r + 0.02) * math.cos(TAU * i / 12), y + u, (r + 0.02) * math.sin(TAU * i / 12)) for i in range(13)], 0.028, 4)
    k.turned(b.metal, [(0.16, y + 1.88), (0.1, y + 2.02), (0.0, y + 2.2)], 6, at=(X, 0, 0))


def turri():
    b = Turri()
    for p, q in zip(RING, RING[1:] + RING[:1]):
        F = edge(p, q)
        n = F(0, 0, 1)[0] - F(0, 0, 0)[0]
        if n > 0.9:
            nose(b, F)
        elif n < -0.9:
            rows = [y for y, _ in FLOORS]
            b.back(b.stone, F, -4.0, BELT, rows, b.sash, 3.2, 1.3, 1.9, 0.0)
            b.wall(b.smooth, F, BELT, EAVE)
        else:
            near = max(p[0], q[0]) > -1
            flank(b, F, near, F.long > 40 or not near)
    all_ = (0, 1, 2, 3, 4, 0)
    b.band(b.cut, RING, all_, [(0.0, -4.0), (0.16, -4.0), (0.16, 0.9), (0.0, 1.05)])
    b.band(b.cut, RING, all_, [(0.0, BASE - 1.0), (0.14, BASE - 0.95), (0.16, BASE - 0.5), (0.42, BASE - 0.32), (0.46, BASE), (0.0, BASE + 0.12)])
    b.band(b.cut, RING, all_, [(0.0, BELT - 0.3), (0.12, BELT - 0.28), (0.3, BELT - 0.08), (0.32, BELT + 0.08), (0.0, BELT + 0.14)])
    b.band(b.pale, RING, all_, [(0.0, EAVE - 0.35), (0.18, EAVE - 0.3), (0.2, EAVE), (0.85, EAVE + 0.35), (0.95, EAVE + 0.42), (0.98, EAVE + 0.8), (0.35, EAVE + 0.95), (0.3, EAVE + 1.3), (-0.1, EAVE + 1.32), (-0.12, EAVE + 0.6)])
    b.flat(out(RING, -0.05), EAVE + 0.75)
    stage(b)
    # What stands on the long roof: the lift's house, a stair's, two tanks.
    for x, z, w, d, h in ((-33, 5.2, 5.2, 4.0, 3.0), (-20, 3.0, 3.2, 3.0, 2.4)):
        b.k.box(b.cut, (w, h, d), (x, EAVE + 0.7, z))
        b.k.box(b.metal, (w + 0.3, 0.16, d + 0.3), (x, EAVE + 0.7 + h, z))
    return b


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    b = turri()
    o = join([s.solid(t) for s, t in b.skins if s.faces] + [b.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 5.0, 0.55, 12, True)
    export(os.path.join(out_, name + ".glb"), [o])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "-10,21,1,50").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((90, 2), (125, 12), (45, 12), (-70, 25)), 900)
