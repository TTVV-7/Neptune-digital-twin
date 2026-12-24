"""Europe's best-known bridges for City Drive, as europe.py: Budapest's Chain Bridge, Elisabeth and Liberty bridges,
Florence's Ponte Vecchio, Berlin's Oberbaum, Amsterdam's Skinny Bridge. The road over each is the game's own and runs
as icon-places.js's `deck` says ( level() here is its deckLevel() ): a model is everything beside, under and over it.
  python europe_bridges.py OUT id...    ( x along the road, z to the right of it; y 0 is the water; metres )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from lib import export, mat, reset  # noqa: E402
from london import ledge, lion, slated  # noqa: E402
from mason import TAU, Kit, mix  # noqa: E402
from paris import SIDES, facing  # noqa: E402
from vancouver import glass  # noqa: E402


def level(reach, high, a, b, bow=2):
    """The road's height along the bridge."""
    def at(x):
        t = min(1, max(0, (x + reach) / (2 * reach)))
        return a + (b - a) * t + (high - (a + b) / 2) * (1 - abs(2 * t - 1) ** bow)
    return at


def ribbon(k, m, xs, z0, z1, top, thick, under=None):
    """A slab along the bridge that follows its road: z0 to z1 across, its top at top( x )."""
    for z in (z0, z1):
        k.grid(m, [[(x, top(x), z) for x in xs], [(x, top(x) - thick, z) for x in xs]], angle=20)
    k.grid(m, [[(x, top(x), z) for x in xs] for z in (z0, z1)], angle=20)
    k.grid(under or m, [[(x, top(x) - thick, z) for x in xs] for z in (z0, z1)], angle=20)
    for x in (xs[0], xs[-1]):
        k.poly(m, (x, top(x), z0), (x, top(x), z1), (x, top(x) - thick, z1), (x, top(x) - thick, z0))


def fence(k, m, xs, z, foot, h=1.1, step=0.6, bar=0.05, post=None):
    """An iron railing that follows the road: two rails and thin uprights."""
    for y, w in ((0.12, 0.09), (h, 0.12)):
        k.grid(m, [[(x, foot(x) + y + a, z + b) for x in xs] for a, b in ((-w / 2, -w / 2), (-w / 2, w / 2), (w / 2, w / 2), (w / 2, -w / 2), (-w / 2, -w / 2))], angle=20)
    n = max(1, round((xs[-1] - xs[0]) / step))
    for i in range(n + 1):
        x = mix(xs[0], xs[-1], i / n)
        for q in ((0, bar), (bar, 0)):
            k.poly(m, (x - q[0], foot(x), z - q[1]), (x + q[0], foot(x), z + q[1]), (x + q[0], foot(x) + h, z + q[1]), (x - q[0], foot(x) + h, z - q[1]))
        if post and i % post == 0:
            k.box(m, (0.16, h + 0.18, 0.16), (x, foot(x), z))


def run(a, b, step):
    n = max(1, round(abs(b - a) / step))
    return [mix(a, b, i / n) for i in range(n + 1)]


def pier(k, m, trim, x, half, long, y0, y1, point=0.9):
    """A pier in the stream, pointed at both ends, with a moulding round its top."""
    plan = [(half, -long), (half * 0.55, -long - half * point), (0, -long - half * point * 1.25), (-half * 0.55, -long - half * point), (-half, -long)]
    plan = plan + [(-px, -pz) for px, pz in plan]
    for mm, rows in ((m, ((1.1, y0), (1.04, y0 + (y1 - y0) * 0.55), (1.0, y1 - 0.9))), (trim, ((1.0, y1 - 0.9), (1.08, y1 - 0.65), (1.08, y1 - 0.12), (1.0, y1)))):
        k.grid(mm, [[(x + px * q, y, pz * (1 + (q - 1) * half / long)) for px, pz in plan] for q, y in rows], True, 25)
    k.poly(trim, *[(x + px, y1, pz) for px, pz in plan])


# --------------------------------------------------------------------------- Budapest: the Chain Bridge
def chain_bridge():
    # Two stone gates like triumphal arches, 202 m apart, the chains of flat iron links over them; four lions at its ends.
    k = Kit()
    stone, trim = mat("cb_stone", 0xC9BB9C, 0.93), mat("cb_trim", 0xD9CDB2, 0.9)
    base = mat("cb_base", 0xAA9F88, 0.95)
    iron, pale = mat("cb_iron", 0x54625C, 0.55, 0.2), mat("cb_pale", 0x8C9A92, 0.55, 0.15)
    walk, dark = mat("cb_walk", 0x9A9992, 0.95), mat("cb_dark", 0x2E3431, 0.8)
    R = 180.0
    at = level(R, 12.4, 11.8, 9.9)
    T, HX = 101.0, 4.3
    G, W = 5.5, 9.3                            # the gate's opening, half; its outer face
    zc = 7.3                                   # where the chains hang
    xs = run(-R, R, 9)

    # The deck: girders, cross-beams, the footways outside the chains.
    for sg in (-1, 1):
        ribbon(k, iron, xs, sg * 5.25, sg * 7.75, lambda x: at(x) - 0.16, 0.5, dark)
        ribbon(k, walk, xs, sg * 7.75, sg * 10.6, lambda x: at(x) + 0.22, 0.3, iron)
        k.grid(pale, [[(x, at(x) + 0.24 - d, sg * 10.66) for x in xs] for d in (0, 0.55)], angle=20)
        fence(k, iron, [x for x in xs], sg * 10.5, lambda x: at(x) + 0.22, 1.1, 0.8, 0.045, 6)
        # The stiffening truss, the height of a man: two booms and lozenges between.
        for y0, y1 in ((-0.9, -0.55), (1.35, 1.65)):
            k.grid(pale, [[(x, at(x) + a, sg * zc + b) for x in xs] for a, b in ((y0, -0.22), (y0, 0.22), (y1, 0.22), (y1, -0.22), (y0, -0.22))], angle=20)
        n = 150
        for i in range(n):
            a, b = mix(-R, R, i / n), mix(-R, R, (i + 1) / n)
            if abs(abs((a + b) / 2) - T) < HX:
                continue
            for u, v in ((-0.6, 1.4), (1.4, -0.6)):
                k.poly(iron, (a, at(a) + u - 0.06, sg * zc), (b, at(b) + v - 0.06, sg * zc), (b, at(b) + v + 0.06, sg * zc), (a, at(a) + u + 0.06, sg * zc))
            if i % 3 == 0:
                k.box(pale, (0.2, 2.2, 0.36), (a, at(a) - 0.7, sg * zc))
    ribbon(k, dark, xs, -5.3, 5.3, lambda x: at(x) - 0.2, 0.25)
    for i in range(61):
        x = mix(-R + 1, R - 1, i / 60)
        k.box(iron, (0.35, 0.85, 20.6), (x, at(x) - 1.35, 0))

    # The chains: a pair one over the other each side, of links as long as the hangers are apart, pinned.
    top = 36.6

    def curve(x, up):
        a = abs(x)
        if a <= T:
            low = at(0) + 2.6
            return low + (top - low) * (a / T) ** 2 + up
        t = (a - T) / (R - T)
        end = at(math.copysign(R, x)) + 0.6
        return mix(top, end, t) - 3.4 * 4 * t * (1 - t) * 0.62 + up * (1 - t * 0.5)
    for sg in (-1, 1):
        for up in (0.0, 1.35):
            for a, b in ((-R, -T), (-T, T), (T, R)):
                pts = [(x, curve(x, up)) for x in run(a, b, 5.2)]
                for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                    for d in (-0.2, 0.2):
                        k.poly(iron, (x0, y0 - 0.26, sg * zc + d), (x1, y1 - 0.26, sg * zc + d), (x1, y1 + 0.26, sg * zc + d), (x0, y0 + 0.26, sg * zc + d))
                    for e in (-0.26, 0.26):
                        k.poly(iron, (x0, y0 + e, sg * zc - 0.2), (x1, y1 + e, sg * zc - 0.2), (x1, y1 + e, sg * zc + 0.2), (x0, y0 + e, sg * zc + 0.2))
                for x, y in pts[1:-1]:
                    k.pipe(pale, [(x, y, sg * zc - 0.36), (x, y, sg * zc + 0.36)], 0.34, 8)
        for a, b in ((-R, -T), (-T, T), (T, R)):
            for x in run(a, b, 5.2)[1:-1]:
                foot = at(x) + 1.6
                if curve(x, 0) - foot > 0.6:
                    k.pipe(pale, [(x, foot, sg * zc), (x, curve(x, 1.35), sg * zc)], 0.075, 4, caps=False)

    # The two gates.
    y1 = 41.0
    for e in (-1, 1):
        x = e * T
        d = at(x)
        pier(k, base, trim, x, 6.6, 12.6, -3.0, d - 0.9)
        spring = d + 9.6
        head = [(-G * math.cos(math.pi * i / 16), spring + G * math.sin(math.pi * i / 16)) for i in range(17)]
        ring = [(-G, d - 0.9)] + head + [(G, d - 0.9)]
        k.grid(trim, [[(x + a, y, s) for s, y in ring] for a in (-HX, HX)], angle=40)
        for f in (-1, 1):
            F = facing(x + f * HX, 0, f, 0)
            k.arch(stone, F, -W, W, d - 0.9, y1 - 5.2, 0, G, spring, d - 0.9, 0.6, 16)
            # The arch's own stones, a step in and a step out, and its key.
            for w0, w1, out in ((0.0, 1.0, 0.35), (1.0, 1.55, 0.62)):
                k.grid(trim, [[F((G + w) * -math.cos(math.pi * i / 16), spring + (G + w) * math.sin(math.pi * i / 16), q) for i in range(17)] for w, q in ((w0, 0), (w0, out), (w1, out), (w1, 0))], angle=30)
            k.box(trim, (1.5, 2.5, 1.1), (0, spring + G - 0.5, 0.45), F, 1.2)
            for sg in (-1, 1):
                k.box(trim, (W - G + 0.7, 0.8, 1.0), (sg * (G + W) / 2, spring - 0.8, 0.2), F)
                k.box(trim, (W - G + 0.6, 1.5, 0.8), (sg * (G + W) / 2, d + 0.1, 0.2), F)
            # Its courses, cut deep.
            y = d + 2.4
            while y < y1 - 6:
                inner = G if y < spring else (math.sqrt(max(0, (G + 1.7) ** 2 - (y - spring) ** 2)) if y < spring + G + 1.7 else 0)
                for sg in (-1, 1):
                    if W - inner > 0.5:
                        k.box(base, (W - max(inner, 0.02), 0.13, 0.06), (sg * (max(inner, 0.02) + W) / 2, y, 0.0), F)
                y += 1.35
        for f in (-1, 1):
            F = facing(x, f * W, 0, f)
            k.poly(stone, F(-HX, d - 0.9), F(HX, d - 0.9), F(HX, y1 - 5.2), F(-HX, y1 - 5.2))
            y = d + 2.4
            while y < y1 - 6:
                k.box(base, (2 * HX, 0.13, 0.06), (0, y, 0), F)
                y += 1.35
            # The footway goes round outside, on brackets.
            k.box(walk, (2 * HX + 5, 0.34, 3.2), (x, d - 0.1, f * (W + 1.5)))
            for i in range(5):
                k.box(trim, (0.5, 1.5, 2.6), (x + (i - 2) * 2.4, d - 1.6, f * (W + 1.1)))
            fence(k, iron, run(x - HX - 2.4, x + HX + 2.4, 3), f * (W + 3.0), lambda q: d + 0.24, 1.1, 0.5, 0.045, 6)
        # The great cornice, the block over it where the chains go through, and its own crown.
        c = [(x + a, b) for a, b in ((HX, W), (-HX, W), (-HX, -W), (HX, -W))][::-1]
        k.band(trim, c, [(0, y1 - 5.4), (0.5, y1 - 5.1), (0.5, y1 - 4.4), (0.25, y1 - 4.2), (0.25, y1 - 3.1), (0.7, y1 - 2.9), (1.55, y1 - 2.2), (1.7, y1 - 1.5), (1.7, y1 - 1.1), (0.4, y1 - 0.9), (0.2, y1 - 0.8)])
        for f in (-1, 1):
            for n, F, half in ((15, facing(x + f * (HX + 0.25), 0, f, 0), W), (7, facing(x, f * (W + 0.25), 0, f), HX)):
                for i in range(n):
                    k.box(trim, (0.5, 0.6, 0.9), (mix(-half, half, (i + 0.5) / n), y1 - 2.95, 0.35), F)
        k.box(stone, (2 * HX - 0.4, 2.2, 2 * W - 0.4), (x, y1 - 1.0, 0))
        k.box(trim, (2 * HX + 0.3, 0.45, 2 * W + 0.3), (x, y1 + 1.2, 0))
        k.box(trim, (2 * HX - 2.6, 1.1, 2 * W - 5), (x, y1 + 1.6, 0), None, 0.86)
        for sg in (-1, 1):
            for f in (-1, 1):
                k.box(dark, (0.3, 3.0, 1.7), (x + f * HX, top - 1.0, sg * zc))
                k.box(trim, (0.55, 0.4, 2.5), (x + f * (HX + 0.15), top + 2.0, sg * zc))
    # The ends: a wall of stone each side, and a lion lying on it, looking back at who's coming.
    for e in (-1, 1):
        d = at(e * R)
        k.box(base, (9.0, d - 0.3 + 3, 25.5), (e * (R + 2.0), -3, 0))
        for sg in (-1, 1):
            k.box(stone, (9.6, 3.6, 3.4), (e * (R - 1.0), d - 0.3, sg * 9.0))
            k.box(trim, (10.2, 0.5, 4.0), (e * (R - 1.0), d + 3.3, sg * 9.0))
            k.box(trim, (10.0, 0.7, 3.8), (e * (R - 1.0), d - 0.3, sg * 9.0))
            lion(k, trim, (e * (R - 1.4), d + 3.8, sg * 9.0), 0 if e > 0 else math.pi, 6.4)
            k.box(walk, (12, 0.35, 3.4), (e * (R + 0.5), d - 0.12, sg * 12.2))
            fence(k, iron, run(e * R - 6, e * R + 6, 3), sg * 13.7, lambda x: d + 0.22, 1.1, 0.6, 0.045, 5)
    return k.node("chain-bridge", 6.0, 0.5, 8, broad=True)


# --------------------------------------------------------------------------- Budapest: the Liberty Bridge
def liberty_bridge():
    # A green iron cantilever 334 m long, its outline a chain's; four masts with a bronze bird on a ball each.
    k = Kit()
    green, pale = mat("lb_green", 0x3F7F5F, 0.5, 0.15), mat("lb_pale", 0x5E9C7B, 0.5, 0.12)
    gold, stone = mat("lb_gold", 0xC79A3A, 0.35, 0.7), mat("lb_stone", 0xB5AA95, 0.94)
    trim, walk = mat("lb_trim", 0xCDC3AE, 0.9), mat("lb_walk", 0x8E8D88, 0.95)
    dark = mat("lb_dark", 0x294C3B, 0.7)
    R = 150.0
    at = level(R, 14.0, 11.6, 11.3)
    T, Z = 87.5, 10.7
    xs = run(-R, R, 10)

    def boom(x):
        """The upper boom over the road."""
        a = abs(x)
        if a <= T:
            return at(x) + 3.4 + 15.6 * (max(0, a - 23.5) / (T - 23.5)) ** 1.75
        return at(x) + 2.6 + 16.4 * ((R - a) / (R - T)) ** 1.55
    for sg in (-1, 1):
        ribbon(k, dark, xs, sg * 9.95, sg * 11.35, lambda x: at(x) - 0.14, 0.4)
        ribbon(k, walk, xs, sg * 11.35, sg * 14.3, lambda x: at(x) + 0.22, 0.3, dark)
        k.grid(pale, [[(x, at(x) + 0.26 - d, sg * 14.36) for x in xs] for d in (0, 0.6)], angle=20)
        fence(k, green, xs, sg * 14.2, lambda x: at(x) + 0.22, 1.1, 0.8, 0.045, 6)
        # The boom below, deeper toward the piers.
        low = lambda x: at(x) - 1.5 - 2.6 * max(0, 1 - abs(abs(x) - T) / 46) ** 2  # noqa: E731
        nodes = run(-R, -T, 6.25) + run(-T, T, 6.25)[1:] + run(T, R, 6.25)[1:]
        z = sg * Z
        for fn, h, w in ((boom, 0.62, 0.62), (low, 0.7, 0.62)):
            k.grid(green, [[(x, fn(x) + a, z + b) for x in nodes] for a, b in ((-h / 2, -w / 2), (-h / 2, w / 2), (h / 2, w / 2), (h / 2, -w / 2), (-h / 2, -w / 2))], angle=25)
        for i, x in enumerate(nodes):
            if abs(abs(x) - T) < 1:
                continue
            k.box(green, (0.34, boom(x) - low(x), 0.4), (x, low(x), z))
            if i + 1 < len(nodes):
                b = nodes[i + 1]
                toward = (abs(x) < T) == (x < 0)
                p, q = ((x, low(x), z), (b, boom(b), z)) if toward else ((x, boom(x), z), (b, low(b), z))
                k.pipe(pale, [p, q], 0.17, 4, caps=False)
                if boom(x) - low(x) > 9:
                    p, q = ((x, boom(x), z), (b, low(b), z)) if toward else ((x, low(x), z), (b, boom(b), z))
                    k.pipe(pale, [p, q], 0.11, 4, caps=False)
    ribbon(k, dark, xs, -10.0, 10.0, lambda x: at(x) - 0.2, 0.25)
    for i in range(49):
        x = mix(-R + 0.6, R - 0.6, i / 48)
        k.box(green, (0.4, 1.1, 28.4), (x, at(x) - 1.55, 0))
    for e in (-1, 1):
        x = e * T
        d = at(x)
        pier(k, stone, trim, x, 3.6, 13.0, -3.0, d - 4.2)
        # A gate of four masts, tied across with an arch of ironwork.
        for sg in (-1, 1):
            z = sg * Z
            for a in (-0.75, 0.75):
                for b in (-0.55, 0.55):
                    k.pipe(green, [(x + a * 1.35, d - 4.2, z + b * 1.3), (x + a, d + 19.5, z + b)], 0.2, 4)
            for j in range(9):
                y0, y1 = d - 4 + j * 2.6, d - 4 + (j + 1) * 2.6
                for b in (-0.6, 0.6):
                    k.pipe(pale, [(x - 0.9, y0, z + b), (x + 0.9, y1, z + b)], 0.09, 4, caps=False)
                    k.pipe(pale, [(x + 0.9, y0, z + b), (x - 0.9, y1, z + b)], 0.09, 4, caps=False)
            k.turned(green, [(1.5, d + 19.2), (1.65, d + 19.6), (1.2, d + 20.3), (0.72, d + 21.4), (0.6, d + 23.2), (0.95, d + 23.5), (0.95, d + 23.8), (0.3, d + 24.4), (0.24, d + 26.0)], 8, (x, 0, z), angle=25)
            k.ball(gold, 0.85, (x, d + 26.6, z), segs=12, rings=8)
            # (The turul: a bird of prey, wings spread.)
            k.pipe(gold, [(x, d + 27.3, z), (x, d + 28.1, z), (x + 0.15 * e, d + 28.8, z), (x + 0.45 * e, d + 28.95, z)], [0.2, 0.36, 0.2, 0.05], 6)
            for w in (-1, 1):
                k.grid(gold, [[(x - 0.1 * e, d + 28.3 + 0.9 * math.sin(t * 1.7) - v * (0.95 - 0.5 * t), z + w * (0.2 + 2.1 * t)) for t in (0, 0.33, 0.66, 1)] for v in (0, 1)], angle=60)
        F = facing(x, 0, 1, 0)
        for y, h in ((d + 7.4, 0.0), (d + 17.6, 0.0)):
            for q in (-0.7, 0.7):
                k.box(green, (2 * Z, 0.4, 0.3), (0, y, q), F)
                k.box(green, (2 * Z, 0.34, 0.3), (0, y + 2.1, q), F)
                n = 14
                for i in range(n):
                    a, b = mix(-Z, Z, i / n), mix(-Z, Z, (i + 1) / n)
                    for u, v in ((0.2, 2.2), (2.2, 0.2)):
                        k.pipe(pale, [F(a, y + u, q), F(b, y + v, q)], 0.07, 4, caps=False)
        k.box(gold, (3.2, 3.4, 0.4), (0, d + 8.2, e * 0.95), F, 0.8)
        k.box(pale, (2.2, 2.4, 0.5), (0, d + 8.6, e * 1.0), F, 0.8)
        for sg in (-1, 1):
            k.pipe(green, [F(sg * Z, d + 3.0), F(sg * (Z - 0.8), d + 5.6), F(sg * (Z - 3.0), d + 7.4)], 0.22, 5)
    # Stays across the top, by the masts, and the ends in stone: a toll house at each corner.
    for x in [q for q in run(-R, R, 12.5) if boom(q) - at(q) > 8.4]:
        k.box(pale, (0.3, 0.4, 2 * Z), (x, boom(x) - 0.2, 0))
    for e in (-1, 1):
        d = at(e * R)
        k.box(stone, (6.0, d + 2.7, 30), (e * (R + 1.5), -3, 0))
        for sg in (-1, 1):
            x, z = e * (R + 2.0), sg * 17.4
            k.box(trim, (5.0, 5.4, 4.6), (x, d - 0.4, z))
            for ax, az in SIDES:
                G = facing(x + ax * 2.5, z + az * 2.3, ax, az)
                k.box(dark, (1.0, 2.2, 0.1), (0, d + 1.6, 0.03), G)
                ledge(k, trim, G, -2.6, 2.6, d + 4.7, 0.5, 0, 0.5)
            k.turned(green, [(3.6, d + 5.0), (3.2, d + 5.8), (2.2, d + 7.0), (0.8, d + 7.7), (0.25, d + 8.4), (0.1, d + 10.0)], 4, (x, 0, z), turn=TAU / 8, angle=30)
    return k.node("liberty-bridge", 6.0, 0.5, 8, broad=True)


# --------------------------------------------------------------------------- Budapest: the Elisabeth Bridge
def elisabeth_bridge():
    # Slim and white, 1964: one leap of 290 m from bank to bank, two gates of steel, two cables.
    k = Kit()
    white, shade = mat("eb_white", 0xE9EBE8, 0.45, 0.05), mat("eb_shade", 0xBFC4C2, 0.6, 0.05)
    stone, walk = mat("eb_stone", 0xB9B09E, 0.94), mat("eb_walk", 0x94938E, 0.95)
    R = 144.0
    at = level(R, 14.6, 12.0, 13.0)
    T, Z = 141.0, 13.6
    xs = run(-R, R, 9)
    for sg in (-1, 1):
        ribbon(k, walk, xs, sg * 8.6, sg * 13.0, lambda x: at(x) + 0.2, 0.32, shade)
        k.grid(white, [[(x, at(x) + a, sg * z) for x in xs] for a, z in ((0.3, 13.0), (0.3, 14.3), (-1.0, 14.5), (-2.4, 11.0))], angle=25)
        fence(k, white, xs, sg * 12.8, lambda x: at(x) + 0.2, 1.1, 0.9, 0.045, 5)
    k.grid(shade, [[(x, at(x) - 2.4, z) for x in xs] for z in (-11.0, 11.0)], angle=20)
    ribbon(k, shade, xs, -8.7, 8.7, lambda x: at(x) - 0.2, 0.2)
    top = 47.5
    for sg in (-1, 1):
        main = [(x, at(0) + 3.2 + (top - at(0) - 3.2) * (x / T) ** 2, sg * Z) for x in run(-T, T, 9.4)]
        k.pipe(white, main, 0.42, 8, caps=False)
        for x, y, z in main[1:-1]:
            k.pipe(shade, [(x, at(x) + 0.3, z), (x, y, z)], 0.07, 4, caps=False)
        for e in (-1, 1):
            # (Down to the ground behind, over the road that comes to it.)
            k.pipe(white, [(e * T, top, sg * Z), (e * (T + 46), 11.0, sg * Z)], 0.42, 8, caps=False)
            k.box(stone, (9, 14, 5), (e * (T + 47), -2, sg * (Z + 0.3)), None, 0.85)
    for e in (-1, 1):
        x = e * T
        for sg in (-1, 1):
            rows = []
            for y, a, b in ((-3, 3.2, 1.9), (10, 2.7, 1.55), (30, 2.0, 1.25), (top - 1, 1.75, 1.15), (top + 1.6, 1.6, 1.1)):
                rows.append([(x + p * a, y, sg * (Z + 0.2) + q * b) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            k.grid(white, rows, True, 20, True)
            k.box(shade, (3.0, 0.9, 2.0), (x, top + 1.5, sg * (Z + 0.2)))
            k.box(stone, (9.5, 5.6, 6.4), (x, -3, sg * Z))
        for y, h, w in ((top - 4.4, 3.4, 2.4), (at(x) - 3.6, 2.6, 3.2)):
            k.box(white, (w, h, 2 * Z), (x, y, 0))
        k.box(shade, (2.5, 0.3, 2 * Z - 2), (x, top - 3.0, 0))
        k.box(stone, (7, at(x) - 0.4 + 3, 24), (e * (R + 2.5), -3, 0))
    return k.node("elisabeth-bridge", 6.0, 0.5, 8, broad=True)


# --------------------------------------------------------------------------- Florence: the Ponte Vecchio
def ponte_vecchio():
    # Three flat arches of 1345, the goldsmiths' shops on both sides of the road, back rooms propped out over the
    # river, and the Medici's corridor along the top of those upstream; open at the middle, under three arches.
    k = Kit()
    rnd = random.Random(1345)
    stone, trim = mat("pv_stone", 0xA8926C, 0.95), mat("pv_trim", 0xC3AE86, 0.92)
    wash = [mat(f"pv_wash{i}", c, 0.94) for i, c in enumerate((0xD9A85A, 0xE4C383, 0xC98B4C, 0xE8D6A8, 0xCF9A66, 0xDDB777))]
    tile, tile2 = mat("pv_tile", 0xA9583A, 0.92), mat("pv_tile2", 0x8F4B34, 0.92)
    wood, shutter = mat("pv_wood", 0x4A3323, 0.8), mat("pv_shutter", 0x4F6B4C, 0.8)
    pane, lit = glass(0x3A444A), mat("pv_lit", 0xF2C878, 0.6, 0.0, 0xF2B860, 0.5)
    walk, gold = mat("pv_walk", 0x9C9282, 0.95), mat("pv_gold", 0xD8AE4A, 0.35, 0.7)
    R, OUT = 47.0, 9.6
    at = level(R, 8.9, 7.8, 7.3)
    xs = run(-R, R, 4.7)
    # The arches: 27, 30 and 27 m, on two piers.
    P = 18.2
    spans = [(-44.6, -P - 3.0), (-P + 3.0, P - 3.0), (P + 3.0, 44.6)]
    for a, b in spans:
        mid, half = (a + b) / 2, (b - a) / 2
        crown = at(mid) - 1.35
        foot = 2.0
        rise = crown - foot
        r = (half * half + rise * rise) / (2 * rise)
        t = math.asin(half / r)
        curve = [(mid + r * math.sin(mix(-t, t, i / 14)), crown - r + r * math.cos(mix(-t, t, i / 14))) for i in range(15)]
        k.grid(trim, [[(x, y, z) for x, y in curve] for z in (-OUT, OUT)], angle=40)
        for sg in (-1, 1):
            z = sg * OUT
            k.grid(stone, [[(x, y, z) for x, y in curve], [(x, at(x) - 0.1, z) for x, y in curve]])
            k.grid(trim, [[(x, y + a, z + sg * b) for x, y in curve] for a, b in ((0, 0), (0, 0.18), (0.8, 0.18), (0.8, 0))], angle=30)
    for x0, x1 in ((-R, -44.6), (-P - 3.0, -P + 3.0), (P - 3.0, P + 3.0), (44.6, R)):
        for sg in (-1, 1):
            k.poly(stone, (x0, -3, sg * OUT), (x1, -3, sg * OUT), (x1, at(x1) - 0.1, sg * OUT), (x0, at(x0) - 0.1, sg * OUT))
        for x in (x0, x1):
            k.poly(stone, (x, -3, -OUT), (x, -3, OUT), (x, 2.4, OUT), (x, 2.4, -OUT))
    for x in (-P, P):
        for sg in (-1, 1):
            tip = sg * (OUT + 4.2)
            for w, y0, y1 in ((3.0, -3, 4.6),):
                k.grid(stone, [[(x - w, y, sg * OUT), (x, y, tip), (x + w, y, sg * OUT)] for y in (y0, y1)], angle=20)
                k.add(trim, [(x - w, y1, sg * OUT), (x, y1, tip), (x + w, y1, sg * OUT), (x, y1 + 2.4, sg * OUT)], [(0, 1, 3), (1, 2, 3)], 20)
    for sg in (-1, 1):
        ribbon(k, walk, xs, sg * 3.5, sg * (OUT + 0.25), lambda x: at(x) + 0.12, 0.45, trim)
    ribbon(k, stone, xs, -3.6, 3.6, lambda x: at(x) - 0.2, 0.2)

    def roof(x0, x1, z0, z1, y0, y1, ridge=None):
        """A tiled roof, one slope from z0 ( y0 ) to z1 ( y1 ), or a ridge between, its eaves out a hand."""
        m = rnd.choice((tile, tile, tile2))
        rows = [(z0, y0), (z1, y1)] if ridge is None else [(z0, y0), ((z0 + z1) / 2, ridge), (z1, y1)]
        n = max(2, round((x1 - x0) / 0.55))
        for (za, ya), (zb, yb) in zip(rows, rows[1:]):
            k.grid(m, [[(mix(x0, x1, i / n), y + (0.09 if i % 2 else 0), z) for i in range(n + 1)] for z, y in ((za, ya), (zb, yb))], angle=15)
            k.grid(wood, [[(x, y - 0.14, z) for x in (x0, x1)] for z, y in ((za, ya), (zb, yb))])

    def house(x0, x1, sg, high, m, back, corridor):
        """A shop: its front on the road, its back room propped out over the river."""
        w, mid = x1 - x0, (x0 + x1) / 2
        y0 = at(mid) + 0.05
        zf, zb = sg * 4.3, sg * (OUT + back)
        # Its walls.
        F = facing(mid, zf, 0, -sg)
        B = facing(mid, zb, 0, sg)
        k.poly(m, F(-w / 2, y0 + 2.7), F(w / 2, y0 + 2.7), F(w / 2, y0 + high), F(-w / 2, y0 + high))
        k.poly(m, B(-w / 2, y0 - 0.3), B(w / 2, y0 - 0.3), B(w / 2, y0 + high), B(-w / 2, y0 + high))
        for x, e in ((x0, -1), (x1, 1)):
            k.poly(m, (x, y0 - 0.3, zf), (x, y0 - 0.3, zb), (x, y0 + high, zb), (x, y0 + high, zf))
        if back > 0.3:
            k.poly(wood, (x0, y0 - 0.3, sg * OUT), (x1, y0 - 0.3, sg * OUT), (x1, y0 - 0.3, zb), (x0, y0 - 0.3, zb))
            n = max(2, round(w / 1.5))
            for i in range(n + 1):
                x = mix(x0 + 0.15, x1 - 0.15, i / n)
                k.pipe(wood, [(x, y0 - 2.3, sg * OUT), (x, y0 - 0.4, zb - sg * 0.15)], 0.12, 4)
        # The front: a shop's case of dark wood, its window bright with gold, its shutters let down for an awning.
        k.poly(lit, F(-w / 2 + 0.25, y0 + 0.75, -0.35), F(w / 2 - 0.25, y0 + 0.75, -0.35), F(w / 2 - 0.25, y0 + 2.45, -0.35), F(-w / 2 + 0.25, y0 + 2.45, -0.35))
        k.box(wood, (w - 0.1, 0.8, 0.5), (0, y0, -0.15), F)
        k.box(wood, (w - 0.05, 0.42, 0.55), (0, y0 + 2.4, -0.1), F)
        n = max(2, round(w / 1.3))
        for i in range(n + 1):
            k.box(wood, (0.16, 2.6, 0.45), (mix(-w / 2 + 0.1, w / 2 - 0.1, i / n), y0, -0.15), F)
        for i in range(n):
            s = mix(-w / 2 + 0.1, w / 2 - 0.1, (i + 0.5) / n)
            for j in range(3):
                k.box(gold, (0.62, 0.07, 0.1), (s, y0 + 0.95 + j * 0.45, -0.28), F)
        k.poly(wood, F(-w / 2 + 0.1, y0 + 2.75, 0.05), F(w / 2 - 0.1, y0 + 2.75, 0.05), F(w / 2 - 0.1, y0 + 2.5, 1.15), F(-w / 2 + 0.1, y0 + 2.5, 1.15))
        # Windows over it, and on the river.
        for G, ys, dense in ((F, (3.35,) if high < 6.4 else (3.35, 5.7), 2.6), (B, (0.8, 3.5) if high < 6.4 else (0.7, 3.2, 5.6), 1.9)):
            c = max(1, round(w / dense))
            for y in ys:
                if y + 1.3 > high - 0.2:
                    continue
                for i in range(c):
                    if rnd.random() < 0.16:
                        continue
                    s, h, half = mix(-w / 2, w / 2, (i + 0.5) / c) + rnd.uniform(-0.15, 0.15), rnd.choice((1.1, 1.3, 1.3)), 0.36
                    k.box(pane, (2 * half, h, 0.06), (s, y0 + y, 0.0), G)
                    k.box(trim, (2 * half + 0.3, 0.12, 0.16), (s, y0 + y - 0.12, 0.05), G)
                    if rnd.random() < 0.6:
                        for e in (-1, 1):
                            k.box(shutter, (half * 0.95, h, 0.07), (s + e * half * 1.5, y0 + y, 0.06), G)
        # The roof.
        if corridor:
            roof(x0 - 0.12, x1 + 0.12, zb + sg * 0.45, sg * 8.0, y0 + high - 0.05, y0 + high + 0.75)
        else:
            e = 0.4
            if rnd.random() < 0.5:
                roof(x0 - 0.12, x1 + 0.12, zf - sg * e, zb + sg * e, y0 + high + 0.05, y0 + high + 0.05, y0 + high + 1.25)
                for x in (x0, x1):
                    k.poly(m, (x, y0 + high, zf), (x, y0 + high, zb), (x, y0 + high + 1.2, (zf + zb) / 2))
            else:
                roof(x0 - 0.12, x1 + 0.12, zf - sg * e, zb + sg * e, y0 + high + 1.1, y0 + high)
                for x in (x0, x1):
                    k.poly(m, (x, y0 + high, zf), (x, y0 + high, zb), (x, y0 + high + 1.05, zf))
        if rnd.random() < 0.5:
            x = rnd.uniform(x0 + 0.8, x1 - 0.8)
            k.box(m, (0.6, 1.7, 0.6), (x, y0 + high + 0.1, mix(zf, zb, 0.6)))
            k.box(tile, (0.8, 0.15, 0.8), (x, y0 + high + 1.8, mix(zf, zb, 0.6)))

    for sg in (-1, 1):
        for a, b in ((-43.5, -7.0), (7.0, 43.5)):
            x = a
            last = None
            while x < b - 0.1:
                w = min(rnd.choice((3.4, 4.0, 4.6, 5.2, 6.0)), b - x)
                if b - x - w < 2.6:
                    w = b - x
                m = rnd.choice([q for q in wash if q is not last])
                last = m
                house(x, x + w, sg, rnd.uniform(5.0, 6.2) if sg > 0 else rnd.uniform(4.6, 7.6), m, rnd.choice((0.6, 1.3, 1.8, 2.3)), sg > 0)
                x += w
    # The corridor: on the shops upstream, a straight wall of little windows under its own roof, from bank to bank.
    cor, y0, y1 = wash[3], at(0) + 5.2, at(0) + 8.9
    za, zb = 4.5, 8.3
    for z, f in ((za, -1), (zb, 1)):
        F = facing(0, z, 0, f)
        k.poly(cor, F(-R - 1, y0 if f > 0 else y0 + 0.2), F(R + 1, y0 if f > 0 else y0 + 0.2), F(R + 1, y1), F(-R - 1, y1))
        n = 19
        for i in range(n):
            s = mix(-R, R, (i + 0.5) / n)
            big = abs(s) < 6.2 and f < 0 or abs(s) < 5
            if big and f > 0:
                k.box(pane, (1.9, 1.7, 0.06), (s, y0 + 1.2, 0.02), F)
                k.box(trim, (2.3, 0.2, 0.2), (s, y0 + 0.95, 0.06), F)
                k.box(trim, (2.3, 0.2, 0.2), (s, y0 + 2.95, 0.06), F)
            else:
                k.box(pane, (0.7, 0.9, 0.06), (s, y0 + 1.7, 0.02), F)
                k.box(trim, (1.0, 0.13, 0.16), (s, y0 + 1.55, 0.05), F)
    for x in (-R - 1, R + 1):
        k.poly(cor, (x, y0, za), (x, y0, zb), (x, y1, zb), (x, y1 + 0.9, (za + zb) / 2), (x, y1, za))
    k.poly(trim, (-R - 1, y0 + 0.2, za), (R + 1, y0 + 0.2, za), (R + 1, y0, zb), (-R - 1, y0, zb))
    roof(-R - 1.3, R + 1.3, za - 0.4, zb + 0.4, y1, y1, y1 + 1.0)
    # Under it in the middle, three arches open to the river; across the road, a parapet and a bust in its railing.
    F = facing(0, za + 0.1, 0, -1)
    G = facing(0, zb, 0, 1)
    for i in (-1, 0, 1):
        for H, d in ((F, 0.5), (G, 0.5)):
            k.arch(trim, H, i * 4.66 - 2.33, i * 4.66 + 2.33, at(0) + 0.1, y0 + 0.2, i * 4.66, 1.85, at(0) + 3.0, at(0) + 0.1, d, 12, (0.3, 0.1))
    for sg in (-1, 1):
        k.box(stone, (14.4, 1.05, 0.4), (0, at(0) + 0.1, sg * (OUT + 0.05)))
        k.box(trim, (14.4, 0.16, 0.6), (0, at(0) + 1.1, sg * (OUT + 0.05)))
    k.box(trim, (1.5, 2.2, 1.5), (0, at(0) + 0.1, -OUT + 1.2))
    bronze = mat("pv_bronze", 0x3D3A30, 0.5, 0.5)
    k.ball(bronze, 0.3, (0, at(0) + 3.22, -OUT + 1.2), (0.85, 1.1, 0.95), 10, 7)
    k.turned(bronze, [(0.66, at(0) + 2.3), (0.72, at(0) + 2.65), (0.3, at(0) + 2.95), (0.2, at(0) + 3.1)], 10, (0, 0, -OUT + 1.2), (1.0, 0.7))
    return k.node("ponte-vecchio", 5.0, 0.5, 10, broad=True)


# --------------------------------------------------------------------------- Berlin: the Oberbaum Bridge
def oberbaum_bridge():
    # Red brick of 1896 made to look like a town's old water gate: seven arches, a railway over a cloister along one
    # side of the road, and two towers at the middle.
    k = Kit()
    brick, dark = mat("ob_brick", 0x9A4A35, 0.94), mat("ob_dark", 0x74382B, 0.95)
    stone, pale = mat("ob_stone", 0xBBAE98, 0.93), mat("ob_pale", 0xD8CFBC, 0.92)
    tile, steel = mat("ob_tile", 0x7E3B2C, 0.85), mat("ob_steel", 0x53615E, 0.5, 0.3)
    walk, shadow = mat("ob_walk", 0x94928C, 0.95), mat("ob_shadow", 0x2A2523, 0.95)
    R = 75.0
    at = level(R, 5.6, 3.6, 3.6)
    Z0, Z1 = -13.2, 19.4                       # its two faces: a footway on the left, the cloister on the right
    ZA, ZB = 11.4, 18.6                        # the railway's two walls
    # The arches below.
    n, p = 7, 3.0
    bay = (2 * R + p) / n - p
    for i in range(n):
        a = -R + i * (bay + p)
        mid, half = a + bay / 2, bay / 2
        crown = at(mid) - 0.95
        foot = max(0.4, crown - 3.0)
        curve = [(mid - half * math.cos(math.pi * j / 14), foot + (crown - foot) * math.sin(math.pi * j / 14)) for j in range(15)]
        k.grid(dark, [[(x, y, z) for x, y in curve] for z in (Z0, Z1)], angle=40)
        for z, sg in ((Z0, -1), (Z1, 1)):
            k.grid(brick, [[(x, y, z) for x, y in curve], [(x, at(x) + 0.2, z) for x, y in curve]])
            k.grid(pale, [[(x, y + q, z + sg * w) for x, y in curve] for q, w in ((0, 0), (0, 0.2), (0.55, 0.2), (0.55, 0))], angle=30)
        if i < n - 1:
            x = a + bay + p / 2
            pier(k, stone, pale, x, p / 2, (Z1 - Z0) / 2 + 0.2, -3.0, foot + 1.2, 1.1)
            for z in (Z0, Z1):
                k.box(brick, (p, at(x) + 0.2 - foot, 0.8), (x, foot, z))
    # (The pier's own middle is not the road's: the bridge is wider to the right.)
    xs = run(-R, R, 7.5)
    ribbon(k, walk, xs, Z0, -9.95, lambda x: at(x) + 0.22, 0.4, dark)
    ribbon(k, walk, xs, 9.95, Z1, lambda x: at(x) + 0.22, 0.4, dark)
    ribbon(k, stone, xs, -10, 10, lambda x: at(x) - 0.2, 0.2)
    k.grid(brick, [[(x, at(x) + 0.2 + h, z) for x in xs] for h, z in ((0, Z0 - 0.02), (1.1, Z0 - 0.02), (1.1, Z0 + 0.4), (0, Z0 + 0.4))], angle=20)
    k.grid(pale, [[(x, at(x) + 1.3 + h, z) for x in xs] for h, z in ((0, Z0 - 0.15), (0.2, Z0 - 0.15), (0.2, Z0 + 0.52), (0, Z0 + 0.52))], angle=20)
    # The cloister: pointed arches between piers on both sides, a railway on its roof.
    top = 12.2
    m = 26
    for i in range(m):
        a, b = mix(-R, R, i / m), mix(-R, R, (i + 1) / m)
        mid, w = (a + b) / 2, (b - a) / 2
        if abs(mid) < 14.5 and abs(mid) > 9.0:
            continue
        y0 = at(mid) + 0.2
        for z, sg in ((ZA, -1), (ZB, 1)):
            F = facing(mid, z, 0, sg)
            k.arch(brick, F, -w, w, y0, top - 1.5, 0, w - 0.75, y0 + 3.0, y0, 0.8, 10, (0.28, 0.12), rear=True)
            k.box(pale, (1.7, 0.3, 1.0), (-w, y0 + 2.8, -0.35), F)
            k.box(stone, (1.7, 0.7, 1.05), (-w, y0, -0.35), F)
            # A blind panel over each arch, and little teeth under the parapet.
            k.cornice(pale, F, -w, w, [(0, top - 1.5), (0.28, top - 1.3), (0.28, top - 1.05), (0, top - 0.95)], False)
            for j in range(5):
                k.box(dark, (0.3, 0.45, 0.24), (mix(-w, w, (j + 0.5) / 5), top - 1.95, 0.08), F)
            k.poly(brick, F(-w, top - 1.5), F(w, top - 1.5), F(w, top + 0.7), F(-w, top + 0.7))
            k.poly(brick, F(-w, top - 1.5, -0.5), F(w, top - 1.5, -0.5), F(w, top + 0.7, -0.5), F(-w, top + 0.7, -0.5))
            k.box(pale, (2 * w, 0.2, 0.75), (0, top + 0.7, -0.25), F)
        # The vault, and the bed of the line.
        k.grid(shadow, [[(x, y, z) for z, y in ((ZA + 0.8, y0 + 4.2), (ZA + 2, y0 + 5.0), ((ZA + ZB) / 2, y0 + 5.3), (ZB - 2, y0 + 5.0), (ZB - 0.8, y0 + 4.2))] for x in (a, b)], angle=50)
    k.poly(stone, (-R, top - 0.6, ZA), (R, top - 0.6, ZA), (R, top - 0.6, ZB), (-R, top - 0.6, ZB))
    c = (ZA + ZB) / 2
    for z in (c - 2.4, c - 0.95, c + 0.95, c + 2.4):
        k.box(steel, (2 * R, 0.16, 0.12), (0, top - 0.5, z))
    # The middle: a span of steel, 22 m, and a tower at each side of it.
    for z in (ZA, ZB):
        F = facing(0, z, 0, -1 if z == ZA else 1)
        k.box(steel, (19, 1.5, 0.5), (0, top - 1.4, 0), F)
        for i in range(13):
            k.box(steel, (0.2, 1.3, 0.7), (mix(-9, 9, i / 12), top - 1.3, 0), F)
    for e in (-1, 1):
        x, z, r = e * 11.8, ZB + 0.6, 3.1
        y0 = at(x)
        for (cx, cz) in ((x, z), (x, ZA - 0.4)):
            big = cz > c
            rr, h = (r, 25.0) if big else (1.5, 14.6)
            k.turned(stone, [(rr * 1.12, -3), (rr * 1.12, y0 + 0.6), (rr, y0 + 1.0)], 16, (cx, 0, cz), angle=25)
            k.turned(brick, [(rr, y0 + 1.0), (rr, h)], 16, (cx, 0, cz), angle=25)
            for y in ((9.4, 13.4, 18.6) if big else (9.4,)):
                k.turned(pale, [(rr, y), (rr * 1.08, y + 0.15), (rr * 1.08, y + 0.5), (rr, y + 0.65)], 16, (cx, 0, cz), angle=25)
            for y, hh in (((10.6, 1.9), (14.8, 2.6), (20.4, 2.8)) if big else ((10.8, 1.8),)):
                for i in range(8):
                    a = TAU * i / 8
                    H = facing(cx + math.cos(a) * rr * 0.985, cz + math.sin(a) * rr * 0.985, math.cos(a), math.sin(a))
                    k.poly(shadow, *[H(s * rr * 0.17, y + t * hh, 0.05) for s, t in ((-1, 0), (1, 0), (1, 0.72), (0, 1), (-1, 0.72))])
            # A gallery on corbels, battlements, a steep roof.
            k.turned(brick, [(rr, h - 1.2), (rr * 1.2, h - 0.2), (rr * 1.2, h + 0.9), (rr * 1.06, h + 0.9)], 16, (cx, 0, cz), angle=25)
            k.turned(pale, [(rr * 1.2, h - 0.2), (rr * 1.26, h - 0.1), (rr * 1.26, h + 0.12), (rr * 1.2, h + 0.2)], 16, (cx, 0, cz), angle=25)
            for i in range(10):
                a = TAU * i / 10
                H = facing(cx + math.cos(a) * rr * 1.13, cz + math.sin(a) * rr * 1.13, math.cos(a), math.sin(a))
                k.box(brick, (rr * 0.38, 0.95, rr * 0.16), (0, h + 0.85, 0), H)
            k.turned(tile, [(rr * 0.98, h + 0.8), (rr * 0.5, h + rr * 1.5), (0.08, h + rr * 2.7)], 16, (cx, 0, cz), angle=40)
            k.ball(steel, 0.2, (cx, h + rr * 2.72, cz), segs=8, rings=6)
            k.pipe(steel, [(cx, h + rr * 2.7, cz), (cx, h + rr * 2.7 + 2.2, cz)], [0.06, 0.03], 4)
            if big:
                k.poly(pale, (cx, h + rr * 2.7 + 1.1, cz), (cx, h + rr * 2.7 + 2.1, cz), (cx + 1.3, h + rr * 2.7 + 1.6, cz))
        # The ends of the cloister, by the banks: a little gabled house.
        gx = e * (R - 1.6)
        k.box(brick, (4.4, top + 2.4 - at(gx), ZB - ZA + 1.6), (gx, at(gx), c))
        slated(k, tile, gx - 2.5, gx + 2.5, ZA - 1.1, ZB + 1.1, top + 2.3, top + 5.2, 0.0, "z")
        for z, sg in ((ZA - 0.8, -1), (ZB + 0.8, 1)):
            H = facing(gx, z, 0, sg)
            k.add(brick, [H(-2.3, top + 2.3, 0.02), H(2.3, top + 2.3, 0.02), H(0, top + 5.6, 0.02)], [(0, 1, 2)], 20)
            k.poly(shadow, *[H(s * 1.1, at(gx) + 0.3 + t * 4.2, 0.06) for s, t in ((-1, 0), (1, 0), (1, 0.7), (0, 1), (-1, 0.7))])
            k.box(pale, (0.5, 1.6, 0.1), (0, top - 0.5, 0.05), H)
        # (Its end, which every drive over from that bank begins with: a stepped gable, white blind lancets, a tall gateway.)
        E, half, y0 = facing(gx + e * 2.2, c, e, 0), (ZB - ZA) / 2 + 0.8, at(gx)
        for i in range(5):
            w = half * (1 - i * 0.19)
            k.box(brick, (2 * w, 1.25, 0.7), (0, top + 1.2 + i * 1.2, -0.1), E)
            for q in (-1, 1):
                k.box(pale, (half * 0.24, 0.18, 0.9), (q * (w - half * 0.095), top + 2.42 + i * 1.2, -0.1), E)
        for s0, w, y, h in ((0, 1.7, y0 + 0.2, 5.4), (-2.95, 0.55, y0 + 2.4, 2.6), (2.95, 0.55, y0 + 2.4, 2.6), (0, 0.62, top + 1.4, 3.4), (-1.75, 0.5, top + 1.2, 2.2), (1.75, 0.5, top + 1.2, 2.2)):
            shape = [(-1, 0), (1, 0), (1, 0.62), (0.72, 0.82), (0, 1), (-0.72, 0.82), (-1, 0.62)]
            k.poly(pale, *[E(s0 + q * (w + 0.2), y + t * (h + 0.25) - (0.0 if t else 0.12), 0.3 if y > top else 0.07) for q, t in shape])
            k.poly(shadow if w > 1 else pale if y < top else shadow, *[E(s0 + q * w, y + t * h, 0.34 if y > top else 0.11) for q, t in shape])
        for y in (y0 + 6.3, top + 1.1):
            k.box(pale, (2 * half + 0.2, 0.28, 0.5), (0, y, 0), E)
        for i in range(11):
            k.box(dark, (0.36, 0.5, 0.3), (mix(-half, half, (i + 0.5) / 11), y0 + 5.7, 0.1), E)
        for q in (-1, 1):
            k.turned(brick, [(0.62, y0), (0.62, top + 3.0), (0.78, top + 3.4), (0.78, top + 4.0), (0.6, top + 4.0)], 10, E(q * half, 0, 0), angle=25)
            k.turned(tile, [(0.8, top + 4.0), (0.05, top + 6.6)], 10, E(q * half, 0, 0), angle=40)
        k.box(stone, (3.4, at(e * R) + 2.8, Z1 - Z0), (e * (R + 1.0), -3, (Z0 + Z1) / 2))
    return k.node("oberbaum-bridge", 5.0, 0.5, 10, broad=True)


# --------------------------------------------------------------------------- Amsterdam: the Magere Brug
def magere_brug():
    # White timber, 77 m over the Amstel, a footpath wide: two gates in its middle, and from the top of each a pair of
    # beams that lift half the opening span.
    k = Kit()
    white, shade = mat("mb_white", 0xF1F1EC, 0.6), mat("mb_shade", 0xC9CBC6, 0.75)
    brick, stone = mat("mb_brick", 0x7A5446, 0.94), mat("mb_stone", 0xCDBF9F, 0.92)
    plank, iron = mat("mb_plank", 0x6D655A, 0.9), mat("mb_iron", 0x23302B, 0.6, 0.2)
    lamp = mat("mb_lamp", 0xFFE9B8, 0.5)
    R, W = 38.0, 3.6
    at = level(R, 4.2, 1.8, 1.8)
    xs = run(-R, R, 2)
    for sg in (-1, 1):
        ribbon(k, plank, xs, sg * 2.4, sg * W, lambda x: at(x) + 0.1, 0.25, plank)
        k.grid(white, [[(x, at(x) + a, sg * z) for x in xs] for a, z in ((0.14, W), (0.14, W + 0.16), (-0.42, W + 0.16), (-0.42, W - 0.3))], angle=20)
        for a, b in ((-R, -6.6), (-6.2, 6.2), (6.6, R)):
            part = run(a, b, 2)
            for y, h in ((0.55, 0.09), (1.05, 0.13)):
                k.grid(white, [[(x, at(x) + y + p, sg * W + q) for x in part] for p, q in ((-h / 2, -0.05), (-h / 2, 0.05), (h / 2, 0.05), (h / 2, -0.05), (-h / 2, -0.05))], angle=20)
            for x in part:
                k.box(white, (0.12, 1.1, 0.12), (x, at(x), sg * W))
    ribbon(k, plank, xs, -2.45, 2.45, lambda x: at(x) - 0.12, 0.2)
    # Its piers: brick, with a cap of pale stone; the two by the opening are stouter.
    for x, half in ((-30, 0.6), (-21.5, 0.6), (-13, 0.6), (-6.4, 1.3), (6.4, 1.3), (13, 0.6), (21.5, 0.6), (30, 0.6)):
        y = at(x) - 0.95
        pier(k, brick, stone, x, half, W - 0.2, -3.0, y, 1.2)
        k.box(white, (2 * half + 0.5, 0.5, 2 * W - 0.4), (x, y, 0))
    for sg in (-1, 1):
        for z in (-1.2, 1.2):
            k.grid(shade, [[(x, at(x) - a, z) for x in xs] for a in (0.3, 0.66)], angle=20)
    for e in (-1, 1):
        x = e * 6.6
        d = at(x)
        h = 7.4
        for sg in (-1, 1):
            z = sg * (W - 0.25)
            k.box(white, (0.42, h, 0.42), (x, d - 0.2, z), None, 0.86)
            k.pipe(white, [(x + e * 3.4, d, z), (x + e * 0.15, d + 4.6, z)], 0.13, 4)
            # The balance: a long beam on top, its heavy end back over the fixed span, its light end over the opening one.
            tip = (x - e * 6.2, d + h - 0.2, z)
            tail = (x + e * 6.4, d + h - 0.75, z)
            k.pipe(white, [tail, (x, d + h - 0.1, z), tip], [0.24, 0.22, 0.13], 4, angle=20)
            k.pipe(iron, [tip, (x - e * 6.0, at(x - e * 6.0) + 0.1, z)], 0.045, 4, caps=False)
            k.pipe(white, [(x + e * 0.2, d + 5.0, z), (x + e * 2.6, d + h - 0.4, z)], 0.09, 4)
        k.box(white, (0.44, 0.55, 2 * W + 0.3), (x, d + h - 1.0, 0))
        k.box(white, (0.3, 0.3, 2 * W - 0.4), (x, d + 5.0, 0))
        for sg in (-1, 1):
            k.pipe(white, [(x, d + 4.2, sg * (W - 0.4)), (x, d + 5.1, sg * (W - 1.5))], 0.1, 4)
        k.box(shade, (1.3, 0.75, 2 * W - 0.4), (x + e * 6.1, d + h - 1.15, 0))
        for i in range(3):
            q = x + e * (1.6 + i * 1.6)
            k.box(white, (0.16, 0.2, 2 * W - 0.4), (q, d + h - 0.55, 0))
        for i in range(9):
            k.ball(lamp, 0.07, (x - e * 0.26, d + h - 0.72, mix(-W + 0.4, W - 0.4, i / 8)), segs=6, rings=4)
        k.box(brick, (3.0, at(e * R) + 2.7, 2 * W + 2.4), (e * (R + 1.0), -3, 0))
        for sg in (-1, 1):
            k.box(stone, (3.2, 0.95, 0.5), (e * (R + 0.6), at(e * R) - 0.1, sg * (W + 0.6)))
    return k.node("magere-brug", 4.0, 0.5, 14)


BUILD = {"chain-bridge": chain_bridge, "liberty-bridge": liberty_bridge, "elisabeth-bridge": elisabeth_bridge,
         "ponte-vecchio": ponte_vecchio, "oberbaum-bridge": oberbaum_bridge, "magere-brug": magere_brug}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
