"""What the landmark scripts of Dubai, Hong Kong, Singapore and Seoul (dubai.py, hong-kong.py, singapore.py, seoul.py) build
their towers from: walls of glass banded floor by floor on any plan, the same on a plan that changes with height, fins,
crossed braces. (mason.py's Kit is what draws them; metres, y up.)"""
import math

from lib import mat  # noqa: F401
from mason import TAU, Frame, mix


def turned_plan(pts, a, q=1.0, at=(0, 0)):
    """A plan turned by a ( from x toward z ), scaled and moved."""
    c, s = math.cos(a), math.sin(a)
    return [(at[0] + (x * c - z * s) * q, at[1] + (x * s + z * c) * q) for x, z in pts]


def cut(pts, step):
    """A plan's outline with a point at least every `step` metres."""
    out = []
    for i, p in enumerate(pts):
        r = pts[(i + 1) % len(pts)]
        n = max(1, round(math.dist(p, r) / step))
        out += [(mix(p[0], r[0], j / n), mix(p[1], r[1], j / n)) for j in range(n)]
    return out


def rounded(a, b, r, n=4):
    """An oblong of half sizes a ( x ) and b ( z ), its corners rounded."""
    out = []
    for cx, cz, t in ((a - r, b - r, 0), (-a + r, b - r, 1), (-a + r, -b + r, 2), (a - r, -b + r, 3)):
        out += [(cx + math.cos((t + j / n) * TAU / 4) * r, cz + math.sin((t + j / n) * TAU / 4) * r) for j in range(n + 1)]
    return out


def oval(a, b, n=24, p=2.0):
    """An oval ( p over 2: squarer )."""
    f = lambda v: math.copysign(abs(v) ** (2 / p), v)  # noqa: E731
    return [(a * f(math.cos(TAU * i / n)), b * f(math.sin(TAU * i / n))) for i in range(n)]


def out_of(pts, d):
    """The outline pushed out by d all round ( it runs from x toward z; in, for d under 0 )."""
    n = len(pts)
    out = []
    for i in range(n):
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % n]
        u, w = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1])
        lu, lw = math.hypot(*u) or 1, math.hypot(*w) or 1
        n0, n1 = (u[1] / lu, -u[0] / lu), (w[1] / lw, -w[0] / lw)
        k = max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1])
        out.append((b[0] + (n0[0] + n1[0]) / k * d, b[1] + (n0[1] + n1[1]) / k * d))
    return out


def ccw(pts):
    """The same outline, running from x toward z."""
    a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
    return pts if a > 0 else pts[::-1]


def prism(k, m, pts, y0, y1, top=None, angle=25):
    """A plain solid on a plan."""
    k.grid(m, [[(x, y0, z) for x, z in pts], [(x, y1, z) for x, z in pts]], True, angle)
    if top is not False:
        k.poly(top or m, *[(x, y1, z) for x, z in pts])


def banded(k, skin, pane, plan, y0, y1, floor=3.8, share=0.32, proud=0.18, top=None, angle=25, lip=0.0):
    """Floors of glass between bands: plan a list of points, or a function of the height giving one."""
    at = plan if callable(plan) else (lambda y: plan)
    n = max(1, round((y1 - y0) / floor))
    h = (y1 - y0) / n
    for i in range(n):
        a, b, c = y0 + i * h, y0 + i * h + h * share, y0 + (i + 1) * h
        P, Q, R = out_of(at(a), proud), out_of(at(b), proud), at(c)
        k.grid(skin, [[(x, y, z) for x, z in r] for r, y in ((at(a), a), (P, a), (Q, b), (at(b), b))], True, angle)
        k.grid(pane, [[(x, b, z) for x, z in at(b)], [(x, c, z) for x, z in R]], True, angle)
    if top is not False:
        e = at(y1)
        if lip:
            k.grid(skin, [[(x, y, z) for x, z in r] for r, y in ((e, y1), (out_of(e, proud), y1), (out_of(e, proud), y1 + lip), (out_of(e, -0.5), y1 + lip), (out_of(e, -0.5), y1))], True, angle)
        k.poly(top or skin, *[(x, y1, z) for x, z in e])


def fins(k, m, plan, y0, y1, step=3.0, wide=0.25, deep=0.6, levels=1):
    """Upright blades down a wall, one every `step` metres round it."""
    at = plan if callable(plan) else (lambda y: plan)
    ys = [mix(y0, y1, i / levels) for i in range(levels + 1)]
    rows = [(cut_same(at(y), at(y0), step), y) for y in ys]
    for i in range(len(rows[0][0])):
        for (A, a), (B, b) in zip(rows, rows[1:]):
            v = []
            for pts, y in ((A, a), (B, b)):
                (x, z), (tx, tz) = pts[i]
                ox, oz = tz, -tx
                v += [(x - tx * wide / 2, y, z - tz * wide / 2), (x - tx * wide / 2 + ox * deep, y, z - tz * wide / 2 + oz * deep), (x + tx * wide / 2 + ox * deep, y, z + tz * wide / 2 + oz * deep), (x + tx * wide / 2, y, z + tz * wide / 2)]
            k.add(m, v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], 20)


def cut_same(pts, like, step):
    """Spots every `step` along an outline ( as many as along `like`, which has the same corners ), each with the way the wall runs there."""
    out = []
    for i, p in enumerate(pts):
        r = pts[(i + 1) % len(pts)]
        n = max(1, round(math.dist(like[i], like[(i + 1) % len(like)]) / step))
        w = math.dist(p, r) or 1
        t = ((r[0] - p[0]) / w, (r[1] - p[1]) / w)
        out += [((mix(p[0], r[0], j / n), mix(p[1], r[1], j / n)), t) for j in range(n)]
    return out


def walls(pts, y=0.0):
    """Each side of a plan as ( frame facing out, half its length )."""
    out = []
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]
        w = math.dist(p, q)
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        out.append((Frame(((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2), t, (t[1], -t[0])), w / 2))
    return out


def dome(k, m, r, at, squash=1.0, n=20, onion=0.0, rows=8):
    """A dome sitting at `at`; onion: how far it swells past its foot before it closes to a point."""
    prof = []
    for i in range(rows + 1):
        t = i / rows
        a = t * math.pi / 2
        q = math.cos(a) * (1 + onion * math.sin(min(1, t * 2.4) * math.pi)) if onion else math.cos(a)
        prof.append((r * max(0.0, q), r * squash * (math.sin(a) + (onion * 0.9 * t ** 4 if onion else 0))))
    k.turned(m, prof, n, at, angle=60)


def cross(k, m, F, s0, s1, y0, y1, r, d=0.3):
    """An X of steel across a stretch of wall."""
    k.pipe(m, [F(s0, y0, d), F(s1, y1, d)], r, 4, caps=False)
    k.pipe(m, [F(s1, y0, d), F(s0, y1, d)], r, 4, caps=False)
