"""What the landmarks of Chicago, Las Vegas and Los Angeles ( chicago.py, las_vegas.py, los_angeles.py ) share:
tall curtain walls that stay light to download, walls round any plan, seating bowls, letters, trees of light."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, mix  # noqa: E402
from miami import GLYPHS, WAY  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import block, glass, middle, oblong, scaled  # noqa: E402,F401

GLYPHS = {**GLYPHS, **{
    "D": [[(0, 0), (0, 1), (0.6, 0.95), (0.95, 0.6), (0.95, 0.4), (0.6, 0.05), (0, 0)]],
    "F": [[(1, 1), (0, 1), (0, 0)], [(0, 0.52), (0.8, 0.52)]],
    "G": [[(1, 0.85), (0.7, 1), (0.25, 0.95), (0, 0.5), (0.25, 0.05), (0.7, 0), (1, 0.15), (1, 0.48), (0.6, 0.48)]],
    "P": [[(0, 0), (0, 1), (0.8, 0.95), (0.95, 0.74), (0.8, 0.5), (0, 0.48)]],
    "U": [[(0, 1), (0, 0.3), (0.25, 0.02), (0.75, 0.02), (1, 0.3), (1, 1)]],
    "V": [[(0, 1), (0.5, 0), (1, 1)]],
    "X": [[(0, 0), (1, 1)], [(0, 1), (1, 0)]],
    "Z": [[(0, 1), (1, 1), (0, 0), (1, 0)]],
}}


def write(k, m, F, word, s, y, size, d=0.12, r=0.09, down=False, step=1.32, thin=0.72):
    """A word in tube on a wall ( facing()'s ), its middle at ( s, y ): across it, or one letter under another."""
    n = len(word)
    for i, ch in enumerate(word):
        if ch == " ":
            continue
        a, b = (0, ((n - 1) / 2 - i) * size * step) if down else ((i - (n - 1) / 2) * size * step * 0.82, 0)
        for line in GLYPHS[ch]:
            k.pipe(m, [F(s + WAY * (a + (x - 0.5) * size * thin), y + b + (v - 0.5) * size, d) for x, v in line], r, 5)


def board(k, m, F, word, s, y, size, d=0.12, w=0.2, down=False, step=1.32, thin=0.72):
    """A word in flat bars ( cheaper than tube, and it reads from further off )."""
    n = len(word)
    for i, ch in enumerate(word):
        if ch == " ":
            continue
        a, b = (0, ((n - 1) / 2 - i) * size * step) if down else ((i - (n - 1) / 2) * size * step * 0.82, 0)
        for line in GLYPHS[ch]:
            pts = [(s + WAY * (a + (x - 0.5) * size * thin), y + b + (v - 0.5) * size) for x, v in line]
            for (s0, y0), (s1, y1) in zip(pts, pts[1:]):
                q = math.dist((s0, y0), (s1, y1)) or 1
                u, v = (s1 - s0) / q, (y1 - y0) / q
                s0, y0, s1, y1 = s0 - u * w * 0.4, y0 - v * w * 0.4, s1 + u * w * 0.4, y1 + v * w * 0.4
                o = (-v * w / 2, u * w / 2)
                c = [(s0 + o[0], y0 + o[1]), (s1 + o[0], y1 + o[1]), (s1 - o[0], y1 - o[1]), (s0 - o[0], y0 - o[1])]
                k.poly(m, *[F(p, q2, d) for p, q2 in c])


def turned_right(pts):
    return sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) > 0


def sides(pts, closed=True):
    """A frame facing out, and half its length, for each side of any closed plan of ( x, z )."""
    out, way = [], 1 if turned_right(pts) else -1
    for i in range(len(pts) if closed else len(pts) - 1):
        p, q = pts[i], pts[(i + 1) % len(pts)]
        w = math.dist(p, q)
        if w < 0.05:
            continue
        t = ((q[0] - p[0]) / w, (q[1] - p[1]) / w)
        out.append((Frame(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), t, (t[1] * way, -t[0] * way)), w / 2))
    return out


def strip(k, m, F, s0, s1, y0, y1, d, back=0.0, ends=False):
    """A flat bar on a wall: its face, its top and its underside."""
    k.grid(m, [[F(s0, y, q), F(s1, y, q)] for y, q in ((y0, back), (y0, d), (y1, d), (y1, back))], angle=20)
    if ends:
        for s in (s0, s1):
            k.poly(m, F(s, y0, back), F(s, y0, d), F(s, y1, d), F(s, y1, back))


def upright(k, m, F, s, y0, y1, w, d, back=0.0, cap=True):
    k.grid(m, [[F(s + a, y0, q), F(s + a, y1, q)] for a, q in ((-w / 2, back), (-w / 2, d), (w / 2, d), (w / 2, back))], angle=20)
    if cap:
        k.poly(m, F(s - w / 2, y1, back), F(s - w / 2, y1, d), F(s + w / 2, y1, d), F(s + w / 2, y1, back))


def curtain(k, m, g, pts, y0, y1, floor=4.0, bay=3.0, band=0.3, proud=0.2, rib=0.3, out=0.35, roof=None, lip=1.2, bar=None, only=None):
    """A tall block on any plan: a sheet of glass, a band across it at every floor ( `band` of the floor's height )
    and an upright every `bay`. bar: what the uprights are made of. only: which of its sides to dress."""
    for i, (F, h) in enumerate(sides(pts)):
        rows = [y0, min(y1, y0 + 9), y1] if y1 - y0 > 14 else [y0, y1]
        k.grid(g, [[F(-h, y), F(h, y)] for y in rows], angle=20)
        if only is not None and i not in only:
            continue
        n = max(1, round((y1 - y0) / floor))
        if band:
            q = (y1 - y0) / n
            for j in range(n):
                strip(k, m, F, -h, h, y0 + j * q, y0 + (j + band) * q, proud)
        if rib and h > 0.8:
            c = max(1, round(2 * h / bay))
            for j in range(c + 1):
                upright(k, bar or m, F, mix(-h, h, j / c), y0, y1 + lip, rib, out)
        if lip:
            strip(k, m, F, -h - proud, h + proud, y1 - 0.4, y1 + lip, proud + 0.05, -0.4)
    k.poly(roof or m, *[(x, y1, z) for x, z in pts])


def plain(k, m, pts, y0, y1, top=None, lip=0.0, trim=None):
    """A blank-walled block."""
    for F, h in sides(pts):
        k.poly(m, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
        if lip:
            strip(k, trim or m, F, -h - 0.3, h + 0.3, y1 - 0.5, y1 + lip, 0.3, -0.4)
    k.poly(top or m, *[(x, y1, z) for x, z in pts])


def openings(k, m, F, spots, y0, y1, d=0.05):
    """Flat panes ( or doors ) on a wall: spots [ ( middle, width ) ]."""
    for s, w in spots:
        k.poly(m, F(s - w / 2, y0, d), F(s + w / 2, y0, d), F(s + w / 2, y1, d), F(s - w / 2, y1, d))


def round_head(k, m, F, s, half, y0, spring, d=0.06, n=8, trim=None, w=0.3, p=0.25):
    """A round-headed window or door on a wall, with a moulding round it."""
    arc = [(s - half * math.cos(math.pi * i / n), spring + half * math.sin(math.pi * i / n)) for i in range(n + 1)]
    k.poly(m, F(s - half, y0, d), *[F(a, y, d) for a, y in arc], F(s + half, y0, d))
    if trim:
        q = 1 + w / half
        far = [(s - half * q * math.cos(math.pi * i / n), spring + half * q * math.sin(math.pi * i / n)) for i in range(n + 1)]
        near = [(s - half, y0), *arc, (s + half, y0)]
        far = [(s - half - w, y0), *far, (s + half + w, y0)]
        k.grid(trim, [[F(a, y, d) for a, y in near], [F(a, y, p) for a, y in near], [F(a, y, p) for a, y in far], [F(a, y, 0) for a, y in far]], angle=30)


def swept(k, m, path, section, closed=False, angle=30, ends=False):
    """A section [ ( in, y ) ] run along a path of ( x, z ): `in` m to the inner side of it ( the left as it runs in x, z )."""
    n = len(path)
    rows = [[] for _ in section]
    for i, (x, z) in enumerate(path):
        a = path[i - 1] if closed or i else path[i]
        b = path[(i + 1) % n] if closed or i < n - 1 else path[i]
        tx, tz = b[0] - a[0], b[1] - a[1]
        q = math.hypot(tx, tz) or 1
        nx, nz = -tz / q, tx / q
        for row, (d, y) in zip(rows, section):
            row.append((x + nx * d, y(i / (n - 1)) if callable(y) else y, z + nz * d))
    k.grid(m, rows, closed, angle)
    if ends and not closed:
        k.poly(m, *[r[0] for r in rows])
        k.poly(m, *[r[-1] for r in rows])


def oval(a, b, n=48, at=(0, 0), power=2.0, t0=0.0, t1=TAU):
    """Points round an oval ( power over 2: squarer )."""
    whole = abs(t1 - t0 - TAU) < 1e-6
    out = []
    for i in range(n if whole else n + 1):
        t = mix(t0, t1, i / n)
        c, s = math.cos(t), math.sin(t)
        out.append((at[0] + a * math.copysign(abs(c) ** (2 / power), c), at[1] + b * math.copysign(abs(s) ** (2 / power), s)))
    return out


def loft(k, m, rings, angle=30):
    """A skin through closed rings [ ( points of ( x, z ), y ) ], each of as many points."""
    k.grid(m, [[(x, y, z) for x, z in pts] for pts, y in rings], True, angle)


def cover(k, m, pts, y):
    k.poly(m, *[(x, y, z) for x, z in pts])


def pyramid(k, m, pts, y0, y1, top=None, q=0.0):
    c = top or middle(pts)
    tip = [(mix(c[0], x, q), mix(c[1], z, q)) for x, z in pts]
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        a, b = pts[i], pts[j]
        if q:
            k.poly(m, (a[0], y0, a[1]), (b[0], y0, b[1]), (tip[j][0], y1, tip[j][1]), (tip[i][0], y1, tip[i][1]))
        else:
            k.poly(m, (a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y1, c[1]))
    if q:
        cover(k, m, tip, y1)


def mast(k, m, x, z, y0, y1, r, bands=None):
    """An aerial in steps; bands: a second paint for every other length of it."""
    n = 6
    for i in range(n):
        a, b = mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n)
        k.pipe(bands if bands and i % 2 else m, [(x, a, z), (x, b, z)], r * (1 - i / n * 0.75), 6)


def colonnade(k, m, F, s0, s1, n, y0, y1, r, d, sides_=8, over=2.2, back=None):
    """A row of n columns with what they carry; back: a dark wall behind them."""
    for i in range(n):
        k.column(m, F, mix(s0, s1, i / (n - 1)), d, y0, y1, r, sides_)
    if over:
        k.box(m, (s1 - s0 + r * 3, over, r * 3), ((s0 + s1) / 2, y1, d), F)
        k.box(m, (s1 - s0 + r * 4.4, over * 0.25, r * 4.4), ((s0 + s1) / 2, y1 + over, d), F)
    if back:
        k.poly(back, F(s0, y0, 0.05), F(s1, y0, 0.05), F(s1, y1, 0.05), F(s0, y1, 0.05))


def pediment(k, m, F, s0, s1, y, rise, d0, d1, inset=None):
    """A low gable, its slopes running back from d1 to d0."""
    mid = (s0 + s1) / 2
    k.poly(inset or m, F(s0, y, d1 - 0.5), F(s1, y, d1 - 0.5), F(mid, y + rise, d1 - 0.5))
    for a in (s0, s1):
        k.grid(m, [[F(a, y - 0.1, d), F(mid, y + rise, d)] for d in (d1, d0)], angle=10)
        k.grid(m, [[F(a, y - 0.1, d1), F(mid, y + rise, d1)], [F(a, y + 0.7, d1), F(mid, y + rise + 0.8, d1)], [F(a, y + 0.7, d0), F(mid, y + rise + 0.8, d0)]], angle=10)


def steps(k, m, F, half, n, d0, rise=0.18, run=0.4, grow=0.0):
    """Steps down from a wall, their tops at n risers."""
    for i in range(n):
        k.box(m, (2 * half + grow * (n - i), rise * (i + 1), run), (0, 0, d0 + (n - i - 0.5) * run), F)


def main(build):
    out, *ids = sys.argv[1:]
    for i in ids or build:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [build[i]()])
        print("made", i, flush=True)
