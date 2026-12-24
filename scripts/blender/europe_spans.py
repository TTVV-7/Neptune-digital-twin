"""More of Europe's best-known bridges for City Drive, as europe_bridges.py: Porto's Dom Luis I, one road along the river and another
over the arch's top ( icon-places.js's `deck` and `upper` ).
  python europe_spans.py OUT id...    ( x along the road, z to the right of it; y 0 is the water; metres )"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import fence, level, ribbon, run  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import Kit, mix  # noqa: E402


def lattice(k, m, xs, z, low, high, chord=0.5, web=0.13, cross=True, upright=0.2):
    """A girder of ironwork on edge: two chords, an upright at each of xs, crossed bars between."""
    for fn in (low, high):
        k.grid(m, [[(x, fn(x) + a, z + b) for x in xs] for a, b in ((-chord / 2, -chord / 2), (-chord / 2, chord / 2), (chord / 2, chord / 2), (chord / 2, -chord / 2), (-chord / 2, -chord / 2))], angle=25)
    for i, x in enumerate(xs):
        k.pipe(m, [(x, low(x), z), (x, high(x), z)], upright, 4, caps=False)
        if i + 1 < len(xs):
            b = xs[i + 1]
            k.pipe(m, [(x, low(x), z), (b, high(b), z)], web, 4, caps=False)
            if cross:
                k.pipe(m, [(x, high(x), z), (b, low(b), z)], web, 4, caps=False)


def pylon(k, m, x, y0, y1, foot, head, steps, thick=0.42):
    """A tower of ironwork: four legs from foot ( half long, half wide ) to head, tied across and crossed at each step."""
    at = lambda t: (mix(foot[0], head[0], t), mix(foot[1], head[1], t))  # noqa: E731
    for a in (-1, 1):
        for b in (-1, 1):
            k.pipe(m, [(x + a * foot[0], y0, b * foot[1]), (x + a * head[0], y1, b * head[1])], [thick, thick * 0.8], 4, caps=False)
    for i in range(steps):
        t0, t1 = i / steps, (i + 1) / steps
        (p0, q0), (p1, q1), h0, h1 = at(t0), at(t1), mix(y0, y1, t0), mix(y0, y1, t1)
        for s in (-1, 1):
            k.pipe(m, [(x - p1, h1, s * q1), (x + p1, h1, s * q1)], 0.2, 4, caps=False)
            k.pipe(m, [(x + s * p1, h1, -q1), (x + s * p1, h1, q1)], 0.2, 4, caps=False)
            for u, v in ((-1, 1), (1, -1)):
                k.pipe(m, [(x + u * p0, h0, s * q0), (x + v * p1, h1, s * q1)], 0.12, 4, caps=False)
                k.pipe(m, [(x + s * p0, h0, u * q0), (x + s * p1, h1, v * q1)], 0.12, 4, caps=False)


# --------------------------------------------------------------------------- Porto: the Dom Luis I bridge
def dom_luis():
    # 1886: an iron arch of 172 m; cars go over the river just above the quays, trams and walkers over its top.
    k = Kit()
    iron, dark = mat("dl_iron", 0x8C949B, 0.6, 0.15), mat("dl_dark", 0x646C73, 0.7, 0.1)
    stone, trim, walk = mat("dl_stone", 0xA39A89, 0.95), mat("dl_trim", 0xB9B1A0, 0.92), mat("dl_walk", 0x8F8C84, 0.95)
    R, TOP = 89.4, 48.2
    N, S = -234.0, 178.0
    at = level(R, 10.0, 9.9, 6.0)
    # The road below: a girder each side that's its railing too, a footway outside it on brackets.
    xs = run(-R, R, 4.5)
    for sg in (-1, 1):
        lattice(k, iron, xs, sg * 6.1, lambda x: at(x) - 1.7, lambda x: at(x) + 1.15, 0.34, 0.09, True, 0.12)
        ribbon(k, dark, xs, sg * 5.3, sg * 6.1, lambda x: at(x) - 0.12, 0.35)
    ribbon(k, dark, xs, -5.6, 5.6, lambda x: at(x) - 0.2, 0.3)
    for x in xs:
        k.box(iron, (0.35, 0.9, 12.2), (x, at(x) - 1.5, 0))
    # The road above: two tracks and two pavements on girders 4 m deep.
    xs, Z, y = run(N, S, 5.6), 8.0, TOP
    for sg in (-1, 1):
        lattice(k, iron, xs, sg * 6.3, lambda x: y - 4.3, lambda x: y - 0.85, 0.5, 0.13)
        ribbon(k, dark, [N, S], sg * 7.45, sg * (Z + 0.5), lambda x: y + 0.02, 0.45, iron)
        fence(k, iron, xs, sg * (Z + 0.35), lambda x: y, 1.15, 0.95, 0.045, 5)
    ribbon(k, dark, [N, S], -7.6, 7.6, lambda x: y - 0.2, 0.4, iron)
    ribbon(k, walk, [N, S], -0.75, 0.75, lambda x: y + 0.06, 0.3)
    for i, x in enumerate(xs):
        k.box(iron, (0.4, 0.5, 2 * Z + 1), (x, y - 1.05, 0))
        k.box(iron, (0.3, 0.4, 12.6), (x, y - 4.45, 0))
        if i + 1 < len(xs) and i % 2 == 0:
            k.pipe(iron, [(x, y - 4.2, -6.3), (xs[i + 1], y - 4.2, 6.3)], 0.12, 4, caps=False)
    for x in run(N + 14, S - 14, 32):
        # (The trams' wires, a slim post between the tracks every 32 m.)
        k.pipe(dark, [(x, y, 0), (x, y + 6.6, 0)], [0.13, 0.08], 6)
        k.pipe(dark, [(x, y + 6.1, -4.3), (x, y + 6.1, 4.3)], 0.05, 4)
    for z in (-4.0, 4.0):
        k.pipe(dark, [(N, y + 5.9, z), (S, y + 5.9, z)], 0.025, 3, caps=False)

    # The arch: two ribs that lean together as they rise, deep at the feet and slim at the top.
    A = 86.0
    outer = lambda x: 43.0 - 27.0 * (abs(x) / A) ** 2.1  # noqa: E731
    inner = lambda x: 37.2 - 35.6 * (abs(x) / A) ** 2.1  # noqa: E731
    lean = lambda y: 9.8 - 3.6 * max(0, y) / 43  # noqa: E731
    xs = run(-A, A, 7.2)
    for sg in (-1, 1):
        for fn, w in ((outer, 0.95), (inner, 1.05)):
            k.grid(iron, [[(x, fn(x) + a, sg * lean(fn(x)) + b) for x in run(-A, A, 3.6)] for a, b in ((-w / 2, -w / 2), (-w / 2, w / 2), (w / 2, w / 2), (w / 2, -w / 2), (-w / 2, -w / 2))], angle=25)
        for i, x in enumerate(xs):
            p = lambda x, fn: (x, fn(x), sg * lean(fn(x)))  # noqa: E731,B023
            k.pipe(iron, [p(x, inner), p(x, outer)], 0.26, 4, caps=False)
            if i + 1 < len(xs):
                b = xs[i + 1]
                k.pipe(iron, [p(x, inner), p(b, outer)], 0.18, 4, caps=False)
                k.pipe(iron, [p(x, outer), p(b, inner)], 0.18, 4, caps=False)
    for i, x in enumerate(xs):
        for fn in (outer, inner):
            h = fn(x)
            # (Nothing across where the road goes through.)
            if at(x) - 2.2 < h < at(x) + 6.5:
                continue
            k.pipe(iron, [(x, h, -lean(h)), (x, h, lean(h))], 0.24, 4, caps=False)
            if i + 1 < len(xs):
                b, g = xs[i + 1], fn(xs[i + 1])
                if at(b) - 2.2 < g < at(b) + 6.5:
                    continue
                k.pipe(iron, [(x, h, -lean(h)), (b, g, lean(g))], 0.14, 4, caps=False)
                k.pipe(iron, [(x, h, lean(h)), (b, g, -lean(g))], 0.14, 4, caps=False)
    # What holds the road below up, hung from the arch; and the road above, standing on it.
    for x in (-54, -18, 18, 54):
        for sg in (-1, 1):
            h = inner(x)
            for a in (-0.7, 0.7):
                k.pipe(iron, [(x + a, at(x) + 1, sg * 6.3), (x + a, h, sg * lean(h))], 0.13, 4, caps=False)
            n = max(2, round((h - at(x)) / 3.4))
            for i in range(n):
                p = [(x + s * 0.7, mix(at(x) + 1, h, t), sg * mix(6.3, lean(h), t)) for s, t in ((-1, i / n), (1, (i + 1) / n), (1, i / n), (-1, (i + 1) / n))]
                k.pipe(iron, p[:2], 0.06, 3, caps=False)
                k.pipe(iron, p[2:], 0.06, 3, caps=False)
    for x in (-50, 50):
        pylon(k, iron, x, outer(x) - 0.4, y - 4.4, (1.6, 6.9), (1.4, 6.3), 2, 0.36)

    # Four towers of granite the arch springs from, two and two, the road between them; towers of iron on top.
    for e in (-1, 1):
        x = e * 93.0
        for sg in (-1, 1):
            z = sg * 10.6
            for (a, b, y0, y1), m in (((7.4, 4.2, -8, 1.2), stone), ((6.6, 3.5, 1.2, 15.6), stone), ((7.1, 4.0, 15.6, 16.6), trim), ((6.0, 3.0, 16.6, 18.0), stone), ((7.0, 3.9, 0.9, 1.5), trim)):
                k.box(m, (2 * a, y1 - y0, 2 * b), (x, y0, z))
            for a in (-1, 1):
                for h in (3.4, 7.4, 11.4):
                    k.box(trim, (0.5, 2.0, 2 * 3.7), (x + a * 6.5, h, z))
        k.box(stone, (5.0, 3.2, 14.5), (x, 14.6, 0))
        k.box(trim, (5.8, 0.5, 14.5), (x, 17.7, 0))
        pylon(k, iron, x, 18.0, y - 4.4, (4.6, 8.8), (2.2, 6.3), 4, 0.5)
    # More towers up the banks.
    for x, foot, n in ((-134, 8, 5), (-174, 17, 4), (-208, 30, 2), (134, 0, 5)):
        for sg in (-1, 1):
            for a in (-1, 1):
                k.box(stone, (3.4, 10.0, 3.4), (x + a * 3.7, foot - 6.0, sg * 7.8))
        pylon(k, iron, x, foot + 4.0, y - 4.4, (3.7, 7.8), (1.9, 6.3), n, 0.44)
    # Its ends in stone, by the cathedral's hill and the garden's.
    k.box(stone, (9, 16, 18), (N + 2.5, y - 16.3, 0))
    k.box(stone, (14, 24, 18), (S - 5, y - 24.3, 0))
    for x in (N + 1.5, S - 1.5):
        for sg in (-1, 1):
            k.box(trim, (3.0, 3.4, 2.2), (x, y - 0.4, sg * (Z + 1.5)))
            k.box(stone, (3.4, 0.4, 2.6), (x, y + 3.0, sg * (Z + 1.5)))
    return k.node("dom-luis-bridge", 6.0, 0.5, 8, broad=True)


BUILD = {"dom-luis-bridge": dom_luis}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
