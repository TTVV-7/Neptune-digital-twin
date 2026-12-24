"""What rio.py, toronto.py, mexico.py and buenos-aires.py share: classical fronts storey by storey,
blocks of them, domes on drums, towers and trees of flags, on top of mason.py's Kit.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402,F401
from mason import TAU, Frame, Kit, mix  # noqa: E402,F401
from paris import disc, rail, statue, temple_front  # noqa: E402,F401
from tokyo import SIDES, facing  # noqa: E402,F401
from vancouver import block, glass, middle, oblong, scaled, wall  # noqa: E402,F401


def tone(name, colour, rough=0.9, metal=0.0):
    return mat("am_" + name, colour, rough, metal)


def ledge(k, m, F, s0, s1, y, h=0.5, out=0.6):
    """A string course or a cornice: a bar standing out of a wall."""
    k.box(m, (s1 - s0, h, out + 0.1), ((s0 + s1) / 2, y, out / 2 - 0.05), F)


def front(k, m, trim, pane, F, s0, s1, rows, bay=4.0, fill=0.5, deep=0.5, piers=None, ledges=True, lintels=True):
    """A masonry front, a row of windows to a storey: rows [ ( y0, y1, 'arch' | 'sq' | 'door' | 'blank' ) ].
    piers: ( from y, to y, half how wide ) flat columns between the bays."""
    n = max(1, round((s1 - s0) / bay))
    w = (s1 - s0) / n
    for y0, y1, kind in rows:
        h = y1 - y0
        if kind == "blank":
            k.poly(m, F(s0, y0), F(s1, y0), F(s1, y1), F(s0, y1))
        elif kind in ("arch", "door"):
            half = w * fill / 2
            for i in range(n):
                a = s0 + i * w
                foot = y0 + (0.02 if kind == "door" else h * 0.16)
                k.arch(m, F, a, a + w, y0, y1, a + w / 2, half, max(foot + 0.3, y1 - h * 0.12 - half), foot, deep, 6, (0.28, 0.14) if h > 4 else None, pane)
        else:
            side = (1 - fill) / 2
            k.panels(m, lambda u, v, d, y0=y0, y1=y1: F(mix(s0, s1, u), mix(y0, y1, v), d), n, 1, (side, 0.2), deep, pane)
            if ledges and lintels and h > 3.2:
                for i in range(n):
                    k.box(trim, (w * fill + 0.5, 0.22, 0.5), (s0 + (i + 0.5) * w, y1 - h * 0.17, 0.15), F)
        if ledges:
            ledge(k, trim, F, s0, s1, y1 - 0.18, 0.3, 0.3)
    if piers:
        p0, p1, q = piers
        for i in range(n + 1):
            k.box(trim, (2 * q, p1 - p0, 0.45), (s0 + i * w, p0, 0.12), F)


def mass(k, m, trim, pane, box, rows, bay=4.0, fill=0.5, deep=0.5, roof=None, crown=1.2, piers=None, sides=(0, 1, 2, 3), out=0.9, lintels=True):
    """A block of such fronts on an oblong ( x0, x1, z0, z1 ), its cornice and its flat roof."""
    x0, x1, z0, z1 = box
    top = rows[-1][1]
    for i, (ax, az) in enumerate(SIDES):
        F = facing((x0 + x1) / 2 + ax * (x1 - x0) / 2, (z0 + z1) / 2 + az * (z1 - z0) / 2, ax, az)
        h = (z1 - z0) / 2 if ax else (x1 - x0) / 2
        if i in sides:
            front(k, m, trim, pane, F, -h, h, rows, bay, fill, deep, piers, lintels=lintels)
        else:
            k.poly(m, F(-h, rows[0][0]), F(h, rows[0][0]), F(h, top), F(-h, top))
        if crown:
            k.cornice(trim, F, -h - out, h + out, [(0, top - 0.7), (out * 0.4, top - 0.5), (out, top), (out, top + 0.35), (0.1, top + 0.45), (0.1, top + crown), (-0.4, top + crown), (-0.4, top)], False)
    k.poly(roof or m, (x0, top + 0.05, z0), (x1, top + 0.05, z0), (x1, top + 0.05, z1), (x0, top + 0.05, z1))
    return top


def drum(k, m, trim, pane, at, r, y0, y1, n=12, columns=True):
    """A round storey with tall windows between columns."""
    x, z = at
    k.turned(m, [(r, y0), (r, y1)], 32, (x, 0, z))
    for i in range(n):
        t = TAU * i / n
        F = facing(x + math.cos(t) * r, z + math.sin(t) * r, math.cos(t), math.sin(t))
        w = TAU * r / n * 0.2
        h = y1 - y0
        k.poly(pane, *[F(a, b, 0.06) for a, b in [(-w, y0 + h * 0.16), (w, y0 + h * 0.16), (w, y0 + h * 0.68)] + [(w * math.cos(math.pi * j / 6), y0 + h * 0.68 + w * math.sin(math.pi * j / 6)) for j in range(1, 6)] + [(-w, y0 + h * 0.68)]])
        if columns:
            t += TAU / n / 2
            k.pipe(trim, [(x + math.cos(t) * (r + 0.35), y, z + math.sin(t) * (r + 0.35)) for y in (y0, y1)], max(0.25, r * 0.05), 6)
    k.turned(trim, [(r, y1 - 0.5), (r * 1.1 + 0.2, y1 - 0.1), (r * 1.1 + 0.2, y1 + 0.5), (r * 0.98, y1 + 0.6)], 32, (x, 0, z), angle=25)


def cupola(k, m, at, r, y, high, ribs=0, rib=None, lantern=None, cap=None, n=32, oval=1.0, power=0.5):
    """A dome from ( r, y ) up, its ribs, a lantern and a ball on it."""
    x, z = at
    q = 0.12 if lantern else 0.01
    prof = [(max(q * r, r * math.cos(a) ** (power * 2)), y + high * math.sin(a)) for a in (math.pi / 2 * i / 10 for i in range(11))]
    k.turned(m, prof, n, (x, 0, z), (1, oval), angle=50)
    for i in range(ribs):
        t = TAU * i / ribs
        k.pipe(rib or m, [(x + math.cos(t) * (a + 0.05), b + 0.05, z + math.sin(t) * (a + 0.05) * oval) for a, b in prof], max(0.12, r * 0.025), 4)
    top = y + high
    if lantern:
        w = max(0.5, r * 0.15)
        h = lantern
        k.turned(rib or m, [(w * 1.5, top - 0.3), (w * 1.5, top + h * 0.06), (w, top + h * 0.08), (w, top + h * 0.5), (w * 1.35, top + h * 0.53), (w * 1.3, top + h * 0.58)], 10, (x, 0, z), angle=25)
        k.turned(cap or m, [(w * 1.2, top + h * 0.57), (w * 0.95, top + h * 0.7), (w * 0.35, top + h * 0.8), (0.12, top + h * 0.84), (0.06, top + h)], 10, (x, 0, z), angle=50)
        top += h
    return top


def hipped(k, m, box, y0, y1, inset=None, flat=None):
    """A hipped (or, cut off short, a mansard) roof on an oblong."""
    x0, x1, z0, z1 = box
    w = min(x1 - x0, z1 - z0) / 2
    i = w * 0.98 if inset is None else inset
    a, b = ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), ((x0 + i, y1, z0 + i), (x1 - i, y1, z0 + i), (x1 - i, y1, z1 - i), (x0 + i, y1, z1 - i))
    k.grid(m, [list(a), list(b)], True, 20)
    k.poly(flat or m, *b)


def portico(k, m, F, half, deep, y0, y1, n, r, roof=1.6, steps=0, rise=0.0, trim=None):
    """n columns before a wall, their entablature, the steps up to them, and a pediment if `rise`."""
    trim = trim or m
    if y0 > 0:
        k.box(m, (2 * half, y0, deep), (0, 0, deep / 2), F)
        for i in range(steps):
            k.box(trim, (2 * half - 0.4, y0 * (steps - i) / (steps + 1), 0.42), (0, 0, deep + 0.2 + i * 0.42), F)
    for i in range(n):
        k.column(m, F, mix(-half + r * 1.4, half - r * 1.4, i / (n - 1)), deep - r * 1.5, y0, y1, r, 10)
    k.box(trim, (2 * half + 0.4, roof, deep + 0.3), (0, y1, deep / 2), F)
    k.box(trim, (2 * half + 1.4, 0.35, deep + 0.9), (0, y1 + roof, deep / 2), F)
    if rise:
        y = y1 + roof + 0.35
        G = lambda s, y_, d=0.0: F(s, y_, d + deep)  # noqa: E731
        k.poly(m, G(-half, y), G(half, y), G(0, y + rise))
        for e in (-1, 1):
            k.add(trim, [G(e * (half + 0.7), y, 0.7), G(e * (half + 0.7), y + 0.55, 0.7), G(0, y + rise + 0.6, 0.7), G(0, y + rise, 0.7), G(e * (half + 0.7), y + 0.55, -deep), G(0, y + rise + 0.6, -deep), G(e * (half + 0.7), y, 0), G(0, y + rise, 0)], [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6)], 20)
        k.relief(trim, G, -half * 0.6, half * 0.6, y + 0.2, y + rise * 0.62, 24, 5, lambda s, q: 0.05 + 0.45 * max(0, 1 - abs(s) / (half * 0.6) - (q - y) / rise * 0.5) ** 0.4 * abs(math.sin(s * 1.9 + math.sin(s * 0.8))))


def words(k, m, F, text, s, y, size, d=0.14, r=None, step=0.86):
    """A sign in letters of bar, its middle at ( s, y ), read from the street."""
    from miami import GLYPHS, WAY
    more = {"D": [[(0, 0), (0, 1), (0.6, 0.95), (1, 0.6), (1, 0.4), (0.6, 0.05), (0, 0)]], "G": [[(1, 0.85), (0.7, 1), (0.25, 0.95), (0, 0.5), (0.25, 0.05), (0.7, 0), (1, 0.15), (1, 0.48), (0.6, 0.48)]], "P": [[(0, 0), (0, 1), (0.8, 0.95), (0.95, 0.74), (0.8, 0.5), (0, 0.48)]],
            "U": [[(0, 1), (0, 0.2), (0.3, 0), (0.7, 0), (1, 0.2), (1, 1)]], "V": [[(0, 1), (0.5, 0), (1, 1)]], "X": [[(0, 1), (1, 0)], [(0, 0), (1, 1)]], "F": [[(1, 1), (0, 1), (0, 0)], [(0, 0.52), (0.8, 0.52)]], "J": [[(0.9, 1), (0.9, 0.2), (0.6, 0), (0.2, 0.05), (0, 0.25)]], "Z": [[(0, 1), (1, 1), (0, 0), (1, 0)]], "Q": [[(0.5, 1), (0.1, 0.8), (0, 0.5), (0.1, 0.2), (0.5, 0), (0.9, 0.2), (1, 0.5), (0.9, 0.8), (0.5, 1)], [(0.6, 0.3), (1, 0)]]}
    glyphs = {**GLYPHS, **more}
    n = len(text)
    for i, ch in enumerate(text):
        for line in glyphs.get(ch, []):
            k.pipe(m, [F(s + WAY * ((i - (n - 1) / 2) * size * step + (x - 0.5) * size * 0.62), y + v * size, d) for x, v in line], r or size * 0.07, 4)


def flagpole(k, at, h, bands, upright=False, w=3.6, t=2.2):
    """A flag on its pole: bands of colour across it, or side by side."""
    x, y, z = at
    k.pipe(tone("pole", 0xD5D5D0, 0.4), [(x, y, z), (x, y + h, z)], 0.09, 5)
    n = len(bands)
    for i, c in enumerate(bands):
        m = tone("flag_%06x" % c, c, 0.85)
        if upright:
            k.box(m, (w / n, t, 0.05), (x + w * (i + 0.5) / n, y + h - t - 0.2, z))
        else:
            k.box(m, (w, t / n, 0.05), (x + w / 2, y + h - 0.2 - t * (i + 1) / n, z))


def make(build, args):
    out, *ids = args
    import lib
    for i in ids or build:
        reset()
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [build[i]()])
        print("made", i, flush=True)
