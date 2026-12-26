"""Curtain walls for the glass towers ( paradox.py, wallcentre.py, electra.py, telusgarden.py, parq.py, butterfly.py, shangrila.py, woodwards.py, macblo.py ): a picture of glass a few floors tall, rings
of wall between two plans, lids, and little things on roofs. Plans are lists of ( x, z ) with their outside on the left, as brickwork.py has them."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import mathutils.geometry  # noqa: E402
import numpy as np  # noqa: E402
from brickwork import bar, edge, rect, sheet  # noqa: E402,F401
from hatley import Skin  # noqa: E402
from mathutils import Vector  # noqa: E402
from painted import noise, picture, rgb  # noqa: E402


def curtain(name, high, low, mullion, floors=4, bays=6, band=None, deep=0.12, bar_=0.05, blinds=0.12, blind=0xb9bcb8, lamps=0.0, vary=0.10, thin=None, rough=0.12, seed=1, px=128, wide=64, half=None, gleam=0.25):
    """`floors` storeys of `bays` panes: `high` the glass at a pane's top, `low` at its foot, `band` the strip at each floor ( `deep` of a storey ).
    `half` a second colour for the lower part of each pane ( up to `half[1]` of a storey )."""
    H, W = floors * px, bays * wide
    rnd = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W]
    row, col, fy, fx = y // px, x // wide, (y % px) / px, (x % wide) / wide
    c = rgb(high) + (rgb(low) - rgb(high)) * (np.clip(fy, 0, 1) ** 0.8)[..., None]
    own = rnd.uniform(1 - vary, 1 + vary, (floors, bays))[row, col]
    # ( What a pane mirrors is a little bent, and no two are bent alike. )
    c = c * (own * (1 + 0.10 * noise((H, W), px * 0.6, wide * 1.6, rnd)))[..., None]
    c += gleam * 0.18 * np.clip(noise((H, W), px * 1.4, wide * 0.9, rnd), 0, 1)[..., None]
    for i in range(floors):
        for j in range(bays):
            q, here = rnd.random(), (row == i) & (col == j)
            if q < blinds:
                c[here & (fy < rnd.uniform(0.3, 0.95))] = rgb(blind) * rnd.uniform(0.6, 0.85)
            elif q < blinds + lamps:
                lit = here & (fy > 0.06)
                c[lit] = c[lit] * 0.7 + rgb(0xe2c08c) * (0.42 * (1 - fy[lit]) ** 1.5)[..., None]
    if half:
        c[fy > 1 - half[1]] = (rgb(half[0]) * (0.96 + 0.06 * noise((H, W), 20, 20, rnd))[..., None])[fy > 1 - half[1]]
        c[np.abs(fy - (1 - half[1])) < 0.018] = rgb(mullion)
    c[(fx < bar_) | (fx > 1 - bar_)] = rgb(mullion)
    if thin:
        c[np.abs(fy - thin) < 0.012] = rgb(mullion)
    if band is not None:
        c[fy > 1 - deep] = rgb(band)
        c[(fy > 1 - deep) & (fy < 1 - deep + 0.02)] *= 0.6
    return picture(name, np.clip(c, 0, 1), rough)


def plain(name, tone, rough=0.5, rag=0.04, seed=2):
    rnd = np.random.default_rng(seed)
    return picture(name, np.clip(rgb(tone) * (1 + rag * noise((128, 128), 20, 20, rnd) + rag * 0.5 * noise((128, 128), 2, 2, rnd))[..., None], 0, 1), rough)


class Even(Skin):
    """Faces of one tone: they all wear the same spot of their picture, which packs far smaller."""

    def poly(self, *pts):
        super().poly(*pts)
        self.at[-len(pts):] = [(0.5, 0.5)] * len(pts)


def gravel(name, tone=0x94928c):
    return plain(name, tone, 0.95, 0.08, 3)


def right(ring):
    """The same plan, running with its outside on the left."""
    return list(ring) if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) > 0 else list(ring)[::-1]


def wrap(skin, low, high, y0, y1, bay, tall, closed=True, u=0.0, v=None):
    """Walls between two plans of as many corners. `bay` metres to the picture's width, `tall` to its height; its rows begin at y0 unless `v` is given."""
    v0 = 0.0 if v is None else v
    v1 = v0 + (y1 - y0) / tall
    n = len(low)
    for i in range(n if closed else n - 1):
        a, b, c, d = low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]
        w = math.dist(a, b) / bay
        k = len(skin.pts)
        skin.pts += [(a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y1, c[1]), (d[0], y1, d[1])]
        skin.at += [(u, v0), (u + w, v0), (u + w, v1), (u, v1)]
        skin.faces.append((k + 3, k + 2, k + 1, k))
        u += w


def lid(skin, ring, y, up=True, tilt=None):
    """A flat top ( or underside ) over any plan; `tilt( x, z )` gives heights in place of y."""
    ring = right(ring)
    for tri in mathutils.geometry.tessellate_polygon([[Vector((x, z, 0)) for x, z in ring]]):
        pts = [ring[i] for i in tri]
        turn = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1])
        if abs(turn) < 1e-9:
            continue
        pts = pts[::-1] if (turn > 0) == up else pts
        skin.poly(*[(x, tilt(x, z) if tilt else y, z) for x, z in pts])


def out(ring, d):
    """A plan let out ( or drawn in, d below 0 ) by d on every side."""
    ring = right(ring)
    n, got = len(ring), []
    for i in range(n):
        a, b, c = (np.array(ring[(i + j) % n], float) for j in (-1, 0, 1))
        p, q = (b - a) / np.linalg.norm(b - a), (c - b) / np.linalg.norm(c - b)
        m, o = np.array((p[1], -p[0])), np.array((q[1], -q[0]))
        s = (m + o) / max(0.35, 1 + m @ o)
        got.append(tuple(b + s * d))
    return got


def slab(skin, ring, y0, y1, under=True, over=True):
    """A plate over a plan: its rim, top and underside."""
    ring = right(ring)
    for a, b in zip(ring, ring[1:] + ring[:1]):
        skin.poly((b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]))
    if over:
        lid(skin, ring, y1)
    if under:
        lid(skin, ring, y0, False)


def parapet(skin, top, ring, y, high, wide=0.4):
    """A low wall round a roof at y, seen from both sides, and the roof."""
    ring, small = right(ring), out(ring, -wide)
    for (a, b), (c, d) in zip(zip(ring, ring[1:] + ring[:1]), zip(small, small[1:] + small[:1])):
        skin.poly((b[0], y, b[1]), (a[0], y, a[1]), (a[0], y + high, a[1]), (b[0], y + high, b[1]))
        skin.poly((c[0], y, c[1]), (d[0], y, d[1]), (d[0], y + high, d[1]), (c[0], y + high, c[1]))
        skin.poly((a[0], y + high, a[1]), (c[0], y + high, c[1]), (d[0], y + high, d[1]), (b[0], y + high, b[1]))
    lid(top, small, y + 0.02)


def leaves(name, tone, seed=6):
    """Leaves, light over dark. 2 m of them."""
    rnd = np.random.default_rng(seed)
    t = 0.75 + 0.42 * noise((256, 256), 5, 5, rnd) + 0.18 * noise((256, 256), 24, 24, rnd)
    return picture(name, np.clip(rgb(tone) * np.clip(t, 0.35, 1.4)[..., None], 0, 1), 0.95)


def clump(skin, rnd, x, y, z, r, tall=0.8, n=7, m=4):
    """A ragged ball of leaves."""
    turn, g = rnd.uniform(0, 1), []
    for j in range(m + 1):
        t, row = math.pi * j / m, []
        for i in range(n):
            q, a = r * (rnd.uniform(0.72, 1.25) if 0 < j < m else 1), math.tau * (i + turn + 0.5 * (j % 2)) / n
            row.append((x + q * math.sin(t) * math.cos(a), y - q * tall * math.cos(t), z + q * math.sin(t) * math.sin(a)))
        g.append(row)
    for j in range(m):
        for i in range(n):
            a, b, c, d = g[j][i], g[j + 1][i], g[j + 1][(i + 1) % n], g[j][(i + 1) % n]
            if j < m - 1:
                skin.poly(a, b, c)
            if j:
                skin.poly(a, c, d)


def beam(skin, p, q, w=0.3, h=None):
    """A square bar between two points."""
    p, q, h = Vector(p), Vector(q), h or w
    t = (q - p).normalized()
    s = t.cross(Vector((0, 1, 0)))
    s = s.normalized() if s.length > 0.02 else Vector((1, 0, 0))
    u = s.cross(t).normalized()
    c = [(s * a * w + u * b * h) / 2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        skin.poly(tuple(p + a), tuple(q + a), tuple(q + b), tuple(p + b))
    skin.poly(*[tuple(p + e) for e in c])
    skin.poly(*[tuple(q + e) for e in reversed(c)])
