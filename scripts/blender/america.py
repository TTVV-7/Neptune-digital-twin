"""What Washington's, Boston's, Seattle's and New Orleans's landmarks are built from besides mason.py's Kit: blocks of stone with
rows of windows, porticoes, flights of steps, domes and round colonnades. Metres, y up; x and z are the model's own axes.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import mat  # noqa: E402
from mason import TAU, Frame, around, mix  # noqa: E402
from paris import temple_front  # noqa: E402
from tokyo import SIDES, facing  # noqa: E402
from vancouver import glass, middle, oblong, wall  # noqa: E402


def paint(name, stone, trim=None, pane=0x2F3A42, roof=0x8B8880, rough=0.88):
    """A stone, its mouldings, its windows and its roof."""
    return mat(name + "_stone", stone, rough), mat(name + "_trim", trim or stone, rough - 0.04), glass(pane), mat(name + "_roof", roof, 0.92)


def openings(k, m, pane, F, s0, s1, y0, y1, nu, nv, frame, deep=0.4):
    """Kit.facade, its frame the whole of a bay that's wall, not each side's."""
    k.facade(m, pane, F, s0, s1, y0, y1, nu, nv, (frame[0] / 2, frame[1] / 2), deep)


def storeys(k, M, F, s0, s1, y0, rows, bay, deep=0.4, order=None):
    """A wall's storeys from y0 up: rows [ ( how high, ( how much of a bay is wall, and of the height ) or None for plain, a ledge's height over it ) ].
    order: ( first row, last row, a pilaster's width, how proud ) between the windows of those."""
    stone, trim, pane = M[:3]
    n = max(1, round((s1 - s0) / bay))
    y, at = y0, [y0]
    for high, frame, ledge in rows:
        if frame:
            openings(k, stone, pane, F, s0, s1, y, y + high, n, 1, frame, deep)
        else:
            k.poly(stone, F(s0, y), F(s1, y), F(s1, y + high), F(s0, y + high))
        y += high
        at.append(y)
        if ledge:
            k.cornice(trim, F, s0, s1, [(0, y - ledge * 0.6), (ledge * 0.6, y - ledge * 0.3), (ledge * 0.6, y + ledge * 0.25), (0, y + ledge * 0.4)], False)
    if order:
        a, b, w, d = order
        for i in range(n + 1):
            k.box(trim, (w, at[b + 1] - at[a] - 0.2, d * 2), (s0 + (s1 - s0) * i / n, at[a] + 0.1, 0), F)
    return y


def hall(k, M, pts, y0, rows, bay=4.5, cornice=1.0, parapet=1.2, flat=True, deep=0.4, order=None, skip=(), foot=0.0):
    """A whole block of them on a plan of ( x, z ) corners, a cornice and a parapet round its top; foot: how far its wall runs down under y0."""
    c = middle(pts)
    top = y0
    for i, p in enumerate(pts):
        if i in skip:
            continue
        F, h = wall(p, pts[(i + 1) % len(pts)], c)
        top = storeys(k, M, F, -h, h, y0, rows, bay, deep, order)
        if foot:
            k.poly(M[0], F(-h, y0 - foot), F(h, y0 - foot), F(h, y0), F(-h, y0))
        if cornice:
            q = cornice
            k.cornice(M[1], F, -h - q * 0.9, h + q * 0.9, [(0, top - q * 0.8), (q * 0.35, top - q * 0.5), (q * 0.9, top - q * 0.1), (q * 0.9, top + q * 0.25), (0, top + q * 0.25)], False)
        if parapet:
            k.cornice(M[1], F, -h, h, [(0.05, top), (0.05, top + parapet), (-0.5, top + parapet), (-0.5, top)], False)
    top = y0 + sum(r[0] for r in rows)
    if flat:
        k.poly(M[3], *[(x, top + 0.05, z) for x, z in pts])
    return top


def block(k, m, x0, x1, z0, z1, y0, y1, top=None):
    """A plain box by its corners."""
    k.box(m, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, y0, (z0 + z1) / 2))
    if top:
        k.poly(top, (x0, y1 + 0.04, z0), (x1, y1 + 0.04, z0), (x1, y1 + 0.04, z1), (x0, y1 + 0.04, z1))


def steps(k, m, F, half, y0, y1, d0, d1, n=10, s=0.0, cheeks=None):
    """A flight against a wall: from y1 at d0 out to y0 at d1. cheeks: how wide the walls at its ends are."""
    rows = []
    for i in range(n):
        y, d = mix(y1, y0, i / n), mix(d0, d1, i / n)
        rows += [(y, d), (y, mix(d0, d1, (i + 1) / n))]
    rows.append((y0, d1))
    k.grid(m, [[F(s + e * half, y, d) for y, d in rows] for e in (-1, 1)], angle=20)
    for e in (-1, 1):
        k.poly(m, F(s + e * half, y0, d0), F(s + e * half, y1, d0), F(s + e * half, y0, d1))
        if cheeks:
            k.box(m, (cheeks, y1 - y0, d1 - d0), (s + e * (half + cheeks / 2), y0, (d0 + d1) / 2), F)


def portico(k, M, F, half, y0, y1, n, deep, rise=None, r=0.7, high=2.6, sides=1, s=0.0, back=True, carving=True, sided=8, frame=None):
    """Columns across a front, `deep` out from the wall, what they carry and a pediment over it. sides: columns down each side behind the first."""
    stone, trim, pane, roof = M
    G = lambda a, y, d=0.0: F(a + s, y, d)  # noqa: E731
    cap = y1 - high
    for i in range(n):
        q = -half + r * 1.4 + (2 * half - r * 2.8) * i / (n - 1)
        k.column(trim, G, q, deep - r * 1.5, y0, cap, r, sided)
    for j in range(1, sides + 1):
        for e in (-1, 1):
            k.column(trim, G, e * (half - r * 1.4), mix(deep - r * 1.5, 0, j / (sides + 1)), y0, cap, r, sided)
    k.box(stone, (2 * half, high, deep), (0, cap, deep / 2), G)
    k.cornice(trim, lambda a, y, d=0.0: G(a, y, deep + d), -half - 0.6, half + 0.6, [(0, y1 - 0.9), (0.3, y1 - 0.6), (0.8, y1 - 0.2), (0.8, y1 + 0.15), (0, y1 + 0.15)])
    if back:
        for i in range(n - 1):
            q = -half + 2 * half * (i + 0.5) / (n - 1)
            if frame is None or i in frame:
                k.box(pane, (half / n * 0.9, (cap - y0) * 0.62, 0.2), (q, y0 + 0.2, 0.06), G)
    if rise:
        temple_front(k, stone, trim, lambda a, y, d=0.0: G(a, y, deep + d), half, y1 + 0.1, rise, 1.0, 0.8, carving)
        for e in (-1, 1):
            k.poly(roof, G(e * half, y1 + 0.2, deep), G(e * half, y1 + 0.2, -2), G(0, y1 + rise + 0.2, -2), G(0, y1 + rise + 0.2, deep))
    return y1


def dome(k, m, x, z, r, y, high, n=32, ribs=0, rib=None, wide=0.4, top=0.0, rows=8, bulge=1.0):
    """A dome: r across at y, `high` to its crown (or to where it is `top` across)."""
    prof = []
    for i in range(rows + 1):
        a = math.pi / 2 * i / rows
        prof.append((max(top, r * math.cos(a) ** bulge) if i < rows else max(top, 0.05), y + high * math.sin(a)))
    k.turned(m, prof, n, (x, 0, z), angle=60)
    for i in range(ribs):
        a = TAU * (i + 0.5) / ribs
        k.pipe(rib or m, [(x + math.cos(a) * q, h, z + math.sin(a) * q) for q, h in prof[:-1]], wide, 4)


def ringed(k, m, x, z, r, n, y0, y1, c, sides=6, a0=0.0, a1=TAU, cap=True):
    """Columns in a ring."""
    for i in range(n):
        a = a0 + (a1 - a0) * (i + 0.5) / n
        k.column(m, around(a, r, 0, x, z), 0, 0, y0, y1, c, sides, cap)


def drum(k, m, x, z, rows, n=32, angle=30, a0=0.0, a1=TAU):
    """Something turned about an upright axis: rows [ ( r, y ) ]."""
    k.turned(m, rows, n, (x, 0, z), a0=a0, a1=a1, angle=angle)


def slits(k, pane, x, z, r, n, y0, y1, w, a0=0.0):
    """Tall windows round a drum."""
    for i in range(n):
        F = around(a0 + TAU * i / n, r, 0, x, z)
        k.box(pane, (w, y1 - y0, 0.16), (0, y0, 0.0), F)


def pitched(k, m, x0, x1, z0, z1, y0, y1, along="x", hip=0.0, ends=None, over=0.0):
    """A pitched roof, its ridge along x or z; ends: what its gables are of."""
    P = (lambda u, y, v: (u, y, v)) if along == "x" else (lambda u, y, v: (v, y, u))
    a0, a1, b0, b1 = (x0, x1, z0, z1) if along == "x" else (z0, z1, x0, x1)
    c = (b0 + b1) / 2
    drop = over * (y1 - y0) / max(0.1, c - b0)
    for b in (b0 - over, b1 + over):
        k.poly(m, P(a0 - over * 0.5, y0 - drop, b), P(a1 + over * 0.5, y0 - drop, b), P(a1 - hip, y1, c), P(a0 + hip, y1, c))
    for a, h in ((a0, hip), (a1, -hip)):
        k.poly(m if hip else (ends or m), P(a, y0, b0), P(a, y0, b1), P(a + h, y1, c))


def arched(k, M, F, s0, s1, y0, y1, n, spring, half, foot=None, deep=0.8, hood=None, pane=True, rise=1.0, steps_=8):
    """A stretch of wall with n round-headed openings."""
    w = (s1 - s0) / n
    for i in range(n):
        k.arch(M[0], F, s0 + i * w, s0 + (i + 1) * w, y0, y1, s0 + (i + 0.5) * w, half, spring, foot, deep, steps_, hood, M[2] if pane else None, rise=rise)


def tiers(k, m, F, s0, s1, ys, h=0.3, d=0.2):
    """Ledges along a wall at each of ys."""
    for y in ys:
        k.box(m, (s1 - s0, h, d * 2), ((s0 + s1) / 2, y, 0), F)


__all__ = ["TAU", "SIDES", "Frame", "around", "facing", "glass", "mat", "mix", "middle", "oblong", "wall", "paint", "openings", "storeys", "hall", "block", "steps", "portico", "dome", "ringed", "drum", "slits", "pitched", "arched", "tiers", "glazed", "words", "lattice"]


def glazed(k, m, bars, pts, y0, y1, floors, bay, w=0.09, d=0.05, every=1, uprights=True):
    """A curtain wall: panes on a plan, a line at each floor and each mullion."""
    c = middle(pts)
    for i, p in enumerate(pts):
        F, h = wall(p, pts[(i + 1) % len(pts)], c)
        k.poly(m, F(-h, y0), F(h, y0), F(h, y1), F(-h, y1))
        for j in range(0, floors + 1, every):
            y = mix(y0, y1, j / floors)
            k.poly(bars, F(-h, y, d), F(h, y, d), F(h, y + w * 3, d), F(-h, y + w * 3, d))
        n = max(1, round(2 * h / bay))
        for j in range(n + 1 if uprights else 0):
            s = -h + 2 * h * j / n
            k.poly(bars, F(s - w / 2, y0, d), F(s + w / 2, y0, d), F(s + w / 2, y1, d), F(s - w / 2, y1, d))


# Letters as strokes, for signs of our own: each a list of lines on a square one wide and one high.
LETTERS = {
    "A": [[(0, 0), (0.5, 1), (1, 0)], [(0.2, 0.4), (0.8, 0.4)]], "B": [[(0, 0), (0, 1), (0.7, 1), (0.9, 0.77), (0.7, 0.53), (0, 0.53)], [(0.7, 0.53), (1, 0.27), (0.75, 0), (0, 0)]],
    "C": [[(1, 0.82), (0.7, 1), (0.3, 1), (0, 0.7), (0, 0.3), (0.3, 0), (0.7, 0), (1, 0.18)]], "D": [[(0, 0), (0, 1), (0.6, 1), (1, 0.7), (1, 0.3), (0.6, 0), (0, 0)]],
    "E": [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, 0.52), (0.75, 0.52)]], "F": [[(1, 1), (0, 1), (0, 0)], [(0, 0.52), (0.75, 0.52)]], "G": [[(1, 0.82), (0.7, 1), (0.3, 1), (0, 0.7), (0, 0.3), (0.3, 0), (0.75, 0), (1, 0.2), (1, 0.45), (0.6, 0.45)]],
    "H": [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, 0.52), (1, 0.52)]], "I": [[(0.5, 0), (0.5, 1)]], "K": [[(0, 0), (0, 1)], [(1, 1), (0, 0.42)], [(0.3, 0.6), (1, 0)]], "L": [[(0, 1), (0, 0), (0.9, 0)]],
    "M": [[(0, 0), (0, 1), (0.5, 0.35), (1, 1), (1, 0)]], "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]], "O": [[(0.3, 0), (0, 0.3), (0, 0.7), (0.3, 1), (0.7, 1), (1, 0.7), (1, 0.3), (0.7, 0), (0.3, 0)]],
    "P": [[(0, 0), (0, 1), (0.7, 1), (1, 0.76), (0.7, 0.5), (0, 0.5)]], "R": [[(0, 0), (0, 1), (0.7, 1), (1, 0.76), (0.7, 0.5), (0, 0.5)], [(0.5, 0.5), (1, 0)]], "S": [[(1, 0.85), (0.7, 1), (0.25, 1), (0, 0.76), (0.25, 0.54), (0.75, 0.46), (1, 0.24), (0.75, 0), (0.25, 0), (0, 0.15)]],
    "T": [[(0, 1), (1, 1)], [(0.5, 1), (0.5, 0)]], "U": [[(0, 1), (0, 0.3), (0.3, 0), (0.7, 0), (1, 0.3), (1, 1)]], "Z": [[(0, 1), (1, 1), (0, 0), (1, 0)]],
}


def words(k, m, F, text, s, y, high, wide=None, r=0.12, d=0.0, sides=4):
    """A line of letters in tube, its middle at s."""
    w = wide or high * 0.62
    step = w * 1.42
    at = s - step * (len(text) - 1) / 2 - w / 2
    for c in text:
        for line in LETTERS.get(c, ()):
            # (Read from outside the wall, whose own measure runs the other way.)
            k.pipe(m, [F(2 * s - at - x * w, y + v * high, d) for x, v in line], r, sides)
        at += step


def lattice(k, m, rows, r=0.2, both=True, sides=4):
    """A net of bars over a skin given as rows of points: a diagonal one way, and the other."""
    n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i + 1) % n
            k.pipe(m, [a[i], b[j]], r, sides, caps=False)
            if both:
                k.pipe(m, [a[j], b[i]], r, sides, caps=False)

