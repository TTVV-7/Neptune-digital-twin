"""New York pieces for City Drive that the game's own code puts in place (src/drive-app/city/new-york-bridges.js), and the
city's best-known buildings and monuments (src/drive-app/city/icon-places.js says where those stand).

    ~/bl/bin/python scripts/blender/new-york.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Each is worked from its known measures, the city's records and photos anyone may look at (metres, y up, +x along the heading
it's given, +z to the right of that).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Frame, Kit, around, ease, mix  # noqa: E402
from ballparks import citi_field, yankee_stadium  # noqa: E402
from paris import SIDES, disc, facing, rail  # noqa: E402
from vancouver import block, glass, oblong, wall  # noqa: E402


def pointed(mid, half, spring, n=9):
    """The line of a pointed arch whose two sides are each struck from the other's foot."""
    left = [(mid + half - 2 * half * math.cos(math.radians(60) * i / n), spring + 2 * half * math.sin(math.radians(60) * i / n)) for i in range(n + 1)]
    return left + [(2 * mid - s, y) for s, y in reversed(left[:-1])]


def brooklyn_tower():
    """One of the Brooklyn Bridge's towers: 41.5 m across and 84.3 m over the water, two pointed arches 10.3 m wide through it.
    The bridge runs along x; its road is 38.8 m up here."""
    k = Kit()
    stone = mat("granite", 0xBBAB90, 0.95)
    dark = mat("granite_dark", 0x9A8B73, 0.95)
    top, low = 84.3, -5.0
    mids, half, spring = (-8.45, 8.45), 5.15, 63.6
    sill = 36.6
    deep = 7.4      # (half its thickness at the arches; its buttresses stand 1.6 m further out.)
    head = 76.6
    for e in (1, -1):
        F = Frame((e * deep, 0, 0), (0, 1), (e, 0))
        # The wall round the arches, from the road up; solid from there down.
        for m in mids:
            line = pointed(m, half, spring)
            a, b = m - 8.45, m + 8.45
            k.grid(stone, [[F(s, y) for s, y in line], [F(s, head) for s, y in line]])
            for p, q in ((a, m - half), (m + half, b)):
                k.poly(stone, F(p, sill), F(q, sill), F(q, spring), F(q, head), F(p, head), F(p, spring))
            # The arch's own ring of longer stones, standing out from the wall.
            out = pointed(m, half, spring)
            ring = [(m + (s - m) * 1.0 + (1.15 * (s - m) / half if abs(s - m) > 0.01 else 0), y + (1.15 if abs(s - m) < 0.01 else 1.15 * (y - spring) / (half * 1.732))) for s, y in out]
            k.grid(stone, [[F(s, y, 0) for s, y in out], [F(s, y, 0.32) for s, y in out], [F(s, y, 0.32) for s, y in ring], [F(s, y, 0) for s, y in ring]], angle=20)
        k.poly(stone, F(-16.9, 8), F(16.9, 8), F(16.9, sill), F(-16.9, sill))
        k.cornice(stone, F, -20.2, 20.2, [(0, sill - 1.4), (0.5, sill - 1.1), (0.5, sill - 0.3), (0, sill)], False)
    # The arches' sides and heads, right through.
    for m in mids:
        line = [(m - half, sill)] + pointed(m, half, spring) + [(m + half, sill)]
        k.grid(dark, [[(deep, y, s) for s, y in line], [(0, y, s) for s, y in line], [(-deep, y, s) for s, y in line]], angle=40)
        k.poly(dark, (deep, sill, m - half), (deep, sill, m + half), (-deep, sill, m + half), (-deep, sill, m - half))
    # Three buttressed piers, stepping in as they go up; the outer two run on round the ends.
    for z, w in ((0, 3.3), (-18.7, 2.05), (18.7, 2.05)):
        for y0, y1, d, g in ((8, sill - 1.2, 9.6, 0.55), (sill - 1.2, 54.5, 9.0, 0.25), (54.5, head, 8.5, 0.0)):
            k.box(stone, (d * 2, y1 - y0, (w + g) * 2), (0, y0, z))
            # (A sloped shoulder at each step in.)
            k.box(stone, ((d + 0.28) * 2, 0.55, (w + g + 0.28) * 2), (0, y1 - 0.55, z), None, 0.985)
    # The wall over the arches, a course under its cornice, the cornice in three steps, and the flat blocks the cables pass over.
    ends = [(9.0, -20.75), (9.0, 20.75), (-9.0, 20.75), (-9.0, -20.75)]
    k.band(stone, [(x * 0.95, z * 0.985) for x, z in ends][::-1] if False else [(8.5, 20.5), (8.5, -20.5), (-8.5, -20.5), (-8.5, 20.5)], [(0, head), (0.25, head + 0.2), (0.25, head + 1.4), (0.9, head + 2.0), (0.9, head + 2.9), (1.6, head + 3.5), (1.6, head + 4.5), (0.5, head + 4.9), (0.3, top)])
    k.poly(stone, (8.8, top, 20.8), (8.8, top, -20.8), (-8.8, top, -20.8), (-8.8, top, 20.8))
    for e in (1, -1):
        F = Frame((e * 8.5, 0, 0), (0, 1), (e, 0))
        for i in range(27):
            k.box(stone, (0.7, 1.3, 0.7), (mix(-19.8, 19.8, i / 26), head + 1.5, 0.45), F)
    for z in (-13, -3.25, 3.25, 13):
        k.box(stone, (9, 1.7, 2.6), (0, top - 0.1, z))
        k.box(dark, (11, 0.7, 1.4), (0, top - 5.2, z))
    # Its foot in the river, wider in two steps, then the block it stands on.
    k.box(stone, (20.6, 8 - 3.4, 43.6), (0, 3.4, 0), None, 0.985)
    k.box(stone, (22.6, 3.4 - low, 45.6), (0, low, 0), None, 0.99)
    # A flag on each.
    pole, red, white, blue = mat("flag_pole", 0xD8D8D4, 0.5), mat("flag_red", 0xB23A44, 0.8), mat("flag_white", 0xEDEBE4, 0.8), mat("flag_blue", 0x33426F, 0.8)
    k.pipe(pole, [(0, top + 0.3, 0), (0, top + 13.5, 0)], 0.14, 6, 0.07)
    wave = lambda u: 0.35 * math.sin(u * 5.2) * u  # noqa: E731
    for i in range(13):
        y0, y1 = top + 13.2 - 3.6 * i / 13, top + 13.2 - 3.6 * (i + 1) / 13
        n = 6
        k.grid(red if i % 2 == 0 else white, [[(wave(j / n), y, 0.1 + 6.4 * j / n) for j in range(n + 1)] for y in (y0, y1)], angle=60)
    for e in (0.05, -0.05):
        k.grid(blue, [[(wave(j / 6) + e, y, 0.1 + 6.4 * j / 6) for j in range(4)] for y in (top + 13.2, top + 13.2 - 3.6 * 7 / 13)], angle=60)
    return k.node("brooklyn-tower", 9.0, 0.45, 20)



# ------------------------------------------------------------------ water, and figures in the round

GROUND = 0.5        # (a landmark's own floor is sunk half a metre: landmarks.js.)


def ring(k, m, profile, a0=0.0, a1=TAU, n=48, at=(0, 0, 0), angle=30):
    """A wall round part of a circle: its closed section [ ( r, y ) ], its two ends shut."""
    whole = abs(a1 - a0 - TAU) < 1e-6
    k.turned(m, profile + profile[:1], n, at, a0=a0, a1=a1, angle=angle)
    if not whole:
        for a in (a0, a1):
            k.poly(m, *[(at[0] + math.cos(a) * r, at[1] + y, at[2] + math.sin(a) * r) for r, y in profile])


def pool(k, m, r0, r1, y, a0=0.0, a1=TAU, n=48, at=(0, 0, 0)):
    k.turned(m, [(max(r0, 0.01), y), (r1, y)], n, at, a0=a0, a1=a1)


def jet(k, m, a, b, rise, r=0.05, n=7):
    """Water thrown from one spot to another, `rise` over them at the top, breaking up as it goes."""
    pts = [(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + 4 * rise * (i / n) * (1 - i / n), mix(a[2], b[2], i / n)) for i in range(n + 1)]
    k.pipe(m, pts, [r * (0.7 + 1.6 * i / n) for i in range(n + 1)], 4, caps=False)


def plume(k, m, at, tall, r=0.16):
    """A jet straight up, falling back round itself."""
    x, y, z = at
    k.turned(m, [(r * 2.6, 0), (r * 1.5, tall * 0.3), (r * 0.8, tall * 0.75), (r * 1.1, tall * 0.92), (0.01, tall)], 7, at, angle=70)


def put(at, turn=0.0, size=1.0):
    """A figure's own measures ( x forward, y up, z right ) set down at a spot, turned and scaled."""
    c, s = math.cos(turn), math.sin(turn)
    return lambda x, y, z=0.0: (at[0] + (x * c - z * s) * size, at[1] + y * size, at[2] + (x * s + z * c) * size)


def limbs(k, m, P, size, *runs):
    """Rounded limbs: each a list of ( x, y, z, radius )."""
    for run in runs:
        fine = smoothed(run) if size > 0.9 or len(run) > 4 else run
        k.pipe(m, [P(x, y, z) for x, y, z, _ in fine], [max(0.004, r) * size for *_, r in fine], 9 if fine is not run else 7)


def smoothed(run, parts=3):
    """The same limb with its bends rounded (a curve through each of its points)."""
    out = []
    for i in range(len(run) - 1):
        a, b, c, d = run[max(0, i - 1)], run[i], run[i + 1], run[min(len(run) - 1, i + 2)]
        for j in range(parts):
            u = j / parts
            out.append(tuple(0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3) for p, q, r, s in zip(a, b, c, d)))
    return out + [run[-1]]


def horse(k, m, at, turn, size, step=1.0):
    P = put(at, turn, size)
    limbs(k, m, P, size,
          [(-1.12, 1.42, 0, 0.12), (-0.98, 1.4, 0, 0.3), (-0.5, 1.36, 0, 0.35), (0.1, 1.3, 0, 0.34), (0.6, 1.38, 0, 0.36), (0.92, 1.46, 0, 0.26), (1.02, 1.5, 0, 0.1)],
          [(0.7, 1.5, 0, 0.3), (1.0, 1.85, 0, 0.22), (1.22, 2.2, 0, 0.17), (1.32, 2.36, 0, 0.13)],
          [(1.22, 2.34, 0, 0.13), (1.45, 2.24, 0, 0.14), (1.7, 1.98, 0, 0.09), (1.8, 1.86, 0, 0.07)],
          [(-1.1, 1.55, 0, 0.08), (-1.36, 1.3, 0, 0.11), (-1.42, 0.8, 0.02, 0.09), (-1.36, 0.45, 0.02, 0.02)],
          [(0.72, 1.7, 0, 0.1), (0.92, 2.02, 0, 0.09), (1.08, 2.36, 0, 0.05)])
    for x, z, knee, foot, lift in ((0.72, 0.17, 0.34 * step, 0.16 * step, 0.42 * step), (0.72, -0.17, -0.02, -0.08, 0), (-0.84, 0.17, 0.1, -0.22 * step, 0), (-0.84, -0.17, 0.26, 0.2 * step, 0)):
        limbs(k, m, P, size, [(x, 1.3, z, 0.2), (x + knee * 0.6, 1.0, z, 0.13), (x + knee, 0.68 + lift * 0.6, z, 0.075), (x + foot, 0.2 + lift, z, 0.055), (x + foot + 0.04, 0.03 + lift, z, 0.09)])
    for z in (-0.06, 0.06):
        k.pipe(m, [P(1.3, 2.4, z), P(1.32, 2.56, z * 1.5)], [0.045 * size, 0.012 * size], 5)
    return P


def rider(k, m, at, turn, size, hat=False, arm=0.0):
    """On a horse of the same size: sat down at its back."""
    P = put(at, turn, size)
    limbs(k, m, P, size, [(-0.12, 1.66, 0, 0.17), (-0.12, 1.95, 0, 0.17), (-0.08, 2.25, 0, 0.22), (-0.06, 2.42, 0, 0.12), (-0.05, 2.5, 0, 0.07)],
          *[[(-0.1, 1.72, e * 0.12, 0.14), (0.22, 1.6, e * 0.36, 0.12), (0.14, 1.15, e * 0.44, 0.08), (0.12, 0.96, e * 0.44, 0.07), (0.3, 0.92, e * 0.44, 0.05)] for e in (-1, 1)],
          [(-0.06, 2.36, 0.22, 0.09), (0.02, 2.06, 0.32, 0.07), (0.32, 1.96, 0.16, 0.05)],
          [(-0.06, 2.36, -0.22, 0.09), (0.12 + arm * 0.2, mix(2.06, 2.34, arm), -0.34, 0.07), (mix(0.3, 0.75, arm), mix(1.96, 2.5, arm), -0.24, 0.05)])
    k.ball(m, 0.125 * size, P(-0.02, 2.64), (1, 1.2, 0.95), 9, 7)
    if hat:
        k.turned(m, [(0.24 * size, 0), (0.12 * size, 0.05 * size), (0.09 * size, 0.14 * size), (0.01, 0.15 * size)], 9, P(-0.02, 2.74), angle=60)
    return P


def person(k, m, at, turn, tall, arms=((0.25, 0.5, 0.35), (0.25, 0.5, -0.35)), stride=0.0, gown=False, wings=0.0, lean=0.0):
    """Someone in bronze: arms: where each hand is ( forward, up, right ), in shares of their height."""
    P = put(at, turn, tall)
    if gown:
        k.grid(m, [[P(math.cos(TAU * j / 10) * r * 0.8 - stride * (1 - y * 1.6) * 0.5 + lean * y, y, math.sin(TAU * j / 10) * r) for j in range(10)] for y, r in ((0, 0.17), (0.12, 0.15), (0.32, 0.115), (0.52, 0.1), (0.6, 0.075))], True, 60, True)
    else:
        limbs(k, m, P, tall, *[[(lean * 0.5, 0.5, e * 0.05, 0.062), (lean * 0.3 + e * stride * 0.6 + 0.02, 0.27, e * 0.06, 0.042), (e * stride - 0.02, 0.05, e * 0.065, 0.028), (e * stride + 0.07, 0.015, e * 0.07, 0.02)] for e in (-1, 1)])
    limbs(k, m, P, tall, [(lean * 0.5, 0.48, 0, 0.08), (lean * 0.62, 0.6, 0, 0.068), (lean * 0.75, 0.74, 0, 0.09), (lean * 0.82, 0.81, 0, 0.055), (lean * 0.88, 0.86, 0, 0.03)])
    k.ball(m, 0.058 * tall, P(lean * 0.95 + 0.01, 0.925), (1, 1.2, 0.95), 9, 7)
    for e, (x, y, z) in zip((1, -1), arms):
        limbs(k, m, P, tall, [(lean * 0.8, 0.79, e * 0.09, 0.036), (lean * 0.8 + x * 0.42 - 0.02, (0.79 + y) / 2 - 0.03, (e * 0.1 + z) / 2 + e * 0.03, 0.028), (x, y, z, 0.02)])
    if wings:
        for e in (-1, 1):
            tip = [P(-0.07, 0.78, e * 0.04), P(-0.22, 0.78 + wings * 0.42, e * 0.22), P(-0.3, 0.74 + wings * 0.36, e * 0.42), P(-0.3, 0.5 + wings * 0.14, e * 0.36), P(-0.2, 0.36, e * 0.2), P(-0.08, 0.5, e * 0.05)]
            k.add(m, tip, [tuple(range(6))], 50)
            k.add(m, [(x, y - 0.02 * tall, z) for x, y, z in tip][::-1], [tuple(range(6))], 50)
    return P


def bronze():
    return mat("ny_bronze", 0x5A6A58, 0.5, 0.35)


def gilt():
    return mat("ny_gold", 0xE2B64A, 0.3, 0.8)


def water():
    return mat("ny_water", 0x47717C, 0.12, 0.0)


def spray():
    return mat("ny_spray", 0xE9F2F4, 0.35)


# ------------------------------------------------------------------ squares and circles

def columbus_circle():
    # Fifty-ninth and Eighth, where the city's distances are measured from: Columbus in marble on a granite column with
    # bronze ships' prows, in three curved pools whose jets all lean in. +x is down Eighth Avenue, the way he faces.
    k = Kit()
    stone, pale, wet, foam = mat("granite", 0xBDB6A8, 0.85), mat("marble", 0xE4DFD3, 0.75), water(), spray()
    wood, metal = mat("ny_bench", 0x8A6A4A, 0.8), bronze()
    g = GROUND
    turn = lambda degrees: math.radians(90 - degrees - 209)  # noqa: E731
    for a, b in ((-19, 96), (116, 212), (232, 320)):
        a0, a1 = turn(b), turn(a)
        n = max(12, round((a1 - a0) / TAU * 64))
        ring(k, stone, [(22.0, -1.0), (22.9, -1.0), (22.9, g + 0.95), (22.0, g + 0.95)], a0, a1, n)
        ring(k, stone, [(14.1, -1.0), (15.0, -1.0), (15.0, g + 0.5), (14.1, g + 0.5)], a0, a1, n)
        pool(k, wet, 14.8, 22.2, g + 0.34, a0, a1, n)
        for q in (a0, a1):
            F = around(q, 0)
            k.box(stone, (0.7, 2.0, 8.6), (0, -1.0, 18.5), F)
        # A long bench round the inside of each, its back to the water.
        ring(k, wood, [(13.1, g + 0.36), (13.8, g + 0.36), (13.8, g + 0.46), (13.1, g + 0.46)], a0 + 0.04, a1 - 0.04, n)
        for i in range(round((a1 - a0) * 13.5 / 2.4)):
            k.box(stone, (0.3, 0.9, 0.6), (0, g - 0.5, 13.45), around(a0 + 0.08 + (a1 - a0 - 0.16) * i / max(1, round((a1 - a0) * 13.5 / 2.4) - 1), 0))
        jets = round((a1 - a0) * 21.6 / 1.15)
        for i in range(jets):
            q = a0 + (a1 - a0) * (i + 0.5) / jets
            c, s = math.cos(q), math.sin(q)
            jet(k, foam, (c * 21.7, g + 0.5, s * 21.7), (c * 17.2, g + 0.34, s * 17.2), 1.5, 0.045)
    # The steps, the pedestal with its carved panels, and Discovery's winged boy with his globe before it.
    for r, y in ((5.9, 0.2), (5.2, 0.42), (4.5, 0.64)):
        k.turned(stone, [(r, -1.0), (r, g + y), (0.01, g + y)], 8, turn=TAU / 16, angle=20)
    y = g + 0.64
    k.box(stone, (5.0, 0.8, 5.0), (0, y, 0))
    k.box(stone, (4.4, 0.5, 4.4), (0, y + 0.8, 0), taper=0.88)
    k.box(stone, (3.5, 3.9, 3.5), (0, y + 1.3, 0))
    k.box(stone, (4.1, 0.3, 4.1), (0, y + 5.2, 0))
    k.box(stone, (4.4, 0.35, 4.4), (0, y + 5.5, 0))
    for ax, az in SIDES:
        F = facing(ax * 1.75, az * 1.75, ax, az)
        k.relief(metal if ax else pale, F, -1.4, 1.4, y + 1.7, y + 4.7, 20, 16, lambda s, v: 0.12 * abs(math.sin(s * 3.4 + math.sin(v * 2.6)) * math.cos(v * 2.4 + s * 1.3)))
    k.box(stone, (1.5, 2.3, 1.9), (2.5, y, 0))
    person(k, pale, (2.6, y + 2.3, 0), 0, 2.7, ((0.3, 0.62, 0.12), (0.26, 0.5, -0.3)), 0.05, True, 1.0)
    k.ball(pale, 0.42, (3.35, y + 3.6, 0.4), segs=12, rings=9)
    # (An eagle behind.)
    k.pipe(pale, [(-2.3, y + 1.0, 0), (-2.5, y + 2.0, 0), (-2.4, y + 2.7, 0)], [0.3, 0.42, 0.18], 8)
    for e in (-1, 1):
        k.add(pale, [(-2.3, y + 2.3, e * 0.2), (-2.4, y + 3.0, e * 1.1), (-2.5, y + 2.2, e * 1.9), (-2.4, y + 1.3, e * 1.2)], [(0, 1, 2, 3)], 40)
    top = y + 5.85
    k.box(stone, (2.7, 0.5, 2.7), (0, top, 0))
    k.turned(stone, [(1.3, top + 0.5), (1.38, top + 0.7), (1.1, top + 0.95), (1.02, top + 1.1)], 24)
    k.turned(stone, [(1.0, top + 1.1), (0.94, top + 5.0), (0.82, top + 9.6), (0.95, top + 9.75), (0.95, top + 9.95)], 24)
    k.turned(stone, [(0.84, top + 9.95), (1.1, top + 10.5), (1.35, top + 10.8)], 24)
    k.box(stone, (2.9, 0.4, 2.9), (0, top + 10.8, 0))
    k.box(stone, (1.7, 0.9, 1.7), (0, top + 11.2, 0), taper=0.85)
    # Three ships' prows a side, an anchor between each pair at the front.
    for i, h in enumerate((2.5, 4.9, 7.3)):
        for e in (-1, 1):
            r = 0.95
            k.add(metal, [(0.45, top + h, e * r * 0.85), (-0.45, top + h, e * r * 0.85), (0, top + h - 0.2, e * (r + 0.75)), (0.42, top + h + 0.75, e * r * 0.85), (-0.42, top + h + 0.75, e * r * 0.85), (0, top + h + 1.05, e * (r + 1.15))], [(0, 2, 5, 3), (1, 2, 5, 4), (3, 5, 4), (0, 1, 2)], 30)
        for x in (-1, 1):
            k.pipe(metal, [(x * 1.06, top + h + 0.9, 0), (x * 1.08, top + h - 0.5, 0)], 0.06, 5)
            k.pipe(metal, [(x * 1.06, top + h - 0.1, -0.45), (x * 1.1, top + h - 0.5, 0), (x * 1.06, top + h - 0.1, 0.45)], 0.06, 5)
    person(k, pale, (0, top + 12.1, 0), 0, 4.2, ((0.16, 0.5, 0.17), (0.02, 0.5, -0.22)), 0.03, True)
    k.box(pale, (0.5, 1.6, 0.5), (-0.5, top + 12.1, 0.5), taper=0.7)
    return k.node("columbus-circle", 4.0, 0.5, 14)


def washington_square_fountain():
    # The round basin people sit round in Washington Square, its steps going down into it and one tall jet.
    k = Kit()
    stone, wet, foam = mat("granite", 0xB4AEA2, 0.88), water(), spray()
    g = GROUND
    ring(k, stone, [(11.0, -1.0), (12.4, -1.0), (12.4, g + 0.42), (12.2, g + 0.5), (11.0, g + 0.5)], n=56)
    for r0, r1, y in ((10.3, 11.1, 0.3), (9.6, 10.4, 0.16)):
        ring(k, stone, [(r0, -1.0), (r1, -1.0), (r1, g + y), (r0, g + y)], n=48)
    pool(k, wet, 0, 9.8, g + 0.1, n=48)
    for i in range(4):
        F = around(TAU / 8 + TAU * i / 4, 11.7)
        k.box(stone, (1.8, 0.95, 1.7), (0, g, 0), F)
        k.box(stone, (2.1, 0.18, 2.0), (0, g + 0.95, 0), F)
    k.turned(stone, [(1.9, -0.5), (1.9, g + 0.5), (1.4, g + 0.6), (1.4, g + 0.75), (0.01, g + 0.75)], 20)
    plume(k, foam, (0, g + 0.7, 0), 8.2, 0.24)
    for i in range(8):
        a = TAU * i / 8
        jet(k, foam, (math.cos(a) * 9.4, g + 0.2, math.sin(a) * 9.4), (math.cos(a) * 2.6, g + 0.15, math.sin(a) * 2.6), 3.2, 0.06)
    return k.node("washington-square-fountain", 3.0, 0.55, 12)


def bethesda_fountain():
    # Central Park's: the bronze Angel of the Waters over four cherubs and two basins, in a wide round pool.
    k = Kit()
    stone, wet, foam, metal = mat("soapstone", 0xA79C86, 0.88), water(), spray(), bronze()
    g = GROUND
    ring(k, stone, [(13.7, -1.0), (14.7, -1.0), (14.7, g + 0.3), (14.4, g + 0.36), (14.4, g + 0.72), (14.7, g + 0.8), (14.7, g + 0.95), (13.7, g + 0.95)], n=56)
    pool(k, wet, 0, 13.9, g + 0.5, n=48)
    k.turned(stone, [(3.0, -0.5), (3.0, g + 0.9), (2.2, g + 1.2), (1.9, g + 2.0), (2.6, g + 2.5), (3.6, g + 2.95), (3.75, g + 3.1), (3.4, g + 3.1), (1.2, g + 2.8)], 24)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        person(k, metal, (math.cos(a) * 0.95, g + 2.9, math.sin(a) * 0.95), a, 1.5, ((0.12, 0.7, 0.2), (0.12, 0.7, -0.2)), 0.02)
    k.turned(metal, [(0.55, g + 2.9), (0.45, g + 4.2), (0.9, g + 4.5), (1.75, g + 4.75), (1.85, g + 4.95), (0.5, g + 4.9), (0.7, g + 5.3), (0.45, g + 5.7)], 20)
    person(k, metal, (0, g + 5.6, 0), 0, 2.6, ((0.3, 0.62, 0.1), (0.05, 0.5, -0.2)), 0.05, True, 1.0)
    for i in range(20):
        a = TAU * i / 20
        jet(k, foam, (math.cos(a) * 1.8, g + 4.85, math.sin(a) * 1.8), (math.cos(a) * 2.5, g + 3.05, math.sin(a) * 2.5), 0.12, 0.04, 5)
        jet(k, foam, (math.cos(a) * 3.7, g + 3.05, math.sin(a) * 3.7), (math.cos(a) * 4.7, g + 0.5, math.sin(a) * 4.7), 0.2, 0.05, 5)
    return k.node("bethesda-fountain", 3.0, 0.5, 14)


def pulitzer_fountain():
    # Before the Plaza Hotel: five basins stepping up to Pomona with her basket of fruit.
    k = Kit()
    stone, wet, foam, metal = mat("stone", 0xC9C2B2, 0.85), water(), spray(), bronze()
    g = GROUND
    lobes = [(math.cos(TAU * i / 48) * (10.6 + 1.0 * abs(math.cos(TAU * i / 48 * 3))), math.sin(TAU * i / 48) * (9.6 + 1.0 * abs(math.sin(TAU * i / 48 * 3)))) for i in range(48)]
    k.grid(stone, [[(x * q, y, z * q) for x, z in lobes] for q, y in ((1.0, -1.0), (1.0, g + 0.55), (1.03, g + 0.6), (1.03, g + 0.75), (0.94, g + 0.75), (0.94, g + 0.4))], True, 30)
    k.poly(wet, *[(x * 0.95, g + 0.5, z * 0.95) for x, z in lobes])
    heights = ((5.2, 0.5, 1.3), (3.9, 1.3, 2.1), (2.8, 2.1, 2.9), (1.9, 2.9, 3.7))
    for r, y0, y1 in heights:
        k.turned(stone, [(r * 0.72, g + y0 - 0.4), (r * 0.8, g + y0 + 0.2), (r, g + y1 - 0.25), (r, g + y1), (r * 0.9, g + y1), (r * 0.9, g + y1 - 0.12)], 28)
        pool(k, wet, 0, r * 0.92, g + y1 - 0.1, n=28)
        n = round(r * 6)
        for i in range(n):
            a = TAU * i / n
            jet(k, foam, (math.cos(a) * r * 0.99, g + y1 + 0.02, math.sin(a) * r * 0.99), (math.cos(a) * (r + 0.55), g + y0 - 0.02, math.sin(a) * (r + 0.55)), 0.08, 0.05, 4)
    k.turned(stone, [(0.9, g + 3.4), (0.75, g + 4.3), (0.95, g + 4.5), (0.01, g + 4.5)], 16)
    person(k, metal, (0, g + 4.5, 0), 0, 2.3, ((0.22, 0.5, -0.12), (0.24, 0.5, 0.1)), 0.04, True, lean=0.06)
    k.turned(metal, [(0.2, 0), (0.32, 0.22), (0.26, 0.3), (0.01, 0.42)], 10, (0.6, g + 5.6, 0))
    return k.node("pulitzer-fountain", 3.0, 0.5, 14)


def sherman_monument():
    # At the park's corner, all in gold leaf: the general riding, Victory walking ahead with her hand up.
    k = Kit()
    stone, gold = mat("granite", 0xB58E7C, 0.8), gilt()
    g = GROUND
    for w, l, y in ((7.6, 10.2, 0.25), (6.6, 9.2, 0.5), (5.6, 8.2, 0.75)):
        k.box(stone, (l, y + 1.4, w), (0, g - 1.4, 0))
    y = g + 0.75
    k.box(stone, (6.8, 0.6, 3.6), (0, y, 0))
    k.box(stone, (6.2, 1.9, 3.0), (0, y + 0.6, 0), taper=0.96)
    k.box(stone, (6.7, 0.45, 3.4), (0, y + 2.5, 0))
    top = y + 2.95
    k.box(gold, (6.2, 0.16, 2.9), (0, top, 0))
    horse(k, gold, (-0.9, top + 0.16, 0), 0, 1.75, 1.0)
    rider(k, gold, (-0.9, top + 0.16, 0), 0, 1.75)
    k.add(gold, [(-1.2, top + 4.1, 0.35), (-1.2, top + 4.1, -0.35), (-2.7, top + 3.2, -0.6), (-2.9, top + 2.7, 0), (-2.7, top + 3.2, 0.6)], [(0, 1, 2, 3, 4)], 60)
    person(k, gold, (2.2, top + 0.16, -0.35), 0, 3.3, ((0.12, 0.62, 0.22), (0.26, 1.08, -0.16)), 0.09, True, 0.85, 0.05)
    return k.node("sherman-monument", 3.0, 0.5, 16)


def george_washington():
    # Union Square's: the city's oldest statue in bronze, his arm out over Fourteenth Street.
    k = Kit()
    stone, metal = mat("granite", 0xA9A397, 0.85), bronze()
    g = GROUND
    k.box(stone, (7.4, 1.8, 4.6), (0, g - 1.4, 0))
    k.box(stone, (6.2, 0.6, 3.4), (0, g + 0.4, 0))
    k.box(stone, (5.4, 3.0, 2.6), (0, g + 1.0, 0), taper=0.95)
    k.box(stone, (6.0, 0.5, 3.2), (0, g + 4.0, 0))
    k.box(metal, (5.0, 0.15, 2.2), (0, g + 4.5, 0))
    horse(k, metal, (-0.1, g + 4.65, 0), 0, 1.62, 1.0)
    rider(k, metal, (-0.1, g + 4.65, 0), 0, 1.62, False, 1.0)
    for i in range(20):
        F = around(TAU * i / 20, 1)
        k.box(mat("ny_iron", 0x25292B, 0.5, 0.5), (0.07, 1.1, 0.07), (0, g, 5.0), F)
    k.turned(mat("ny_iron", 0x25292B, 0.5, 0.5), [(5.97, g + 1.0), (6.05, g + 1.0), (6.05, g + 1.08), (5.97, g + 1.08), (5.97, g + 1.0)], 20)
    return k.node("george-washington", 3.0, 0.5, 14)


def charging_bull():
    # Bowling Green's bull: three tonnes of bronze, head down to one side and its tail lashing. +x is the way it charges.
    # (Under 5 m, so it stands on the pavement as it is: landmarks.js.)
    k = Kit()
    m, shine = mat("ny_bull", 0x7A5A36, 0.36, 0.6), mat("ny_bull_worn", 0xC79A55, 0.25, 0.75)
    P, z = put((0, 0, 0), 0, 1.0), 1.0
    limbs(k, m, P, 1.0,
          [(-1.62, 1.72, 0, 0.2), (-1.5, 1.7, 0, 0.5), (-1.05, 1.68, 0, 0.66), (-0.4, 1.6, 0, 0.66), (0.35, 1.72, 0, 0.78), (0.95, 1.9, 0.02, 0.76), (1.4, 1.78, 0.06, 0.6), (1.7, 1.6, 0.12, 0.34)],
          [(1.2, 1.95, 0.05, 0.55), (1.65, 1.62, 0.16, 0.44), (2.0, 1.32, 0.3, 0.33)],
          [(1.75, 1.52, 0.18, 0.36), (2.02, 1.32, 0.32, 0.4), (2.22, 1.04, 0.44, 0.31), (2.36, 0.84, 0.54, 0.25), (2.42, 0.76, 0.57, 0.16)],
          [(1.0, 1.2, 0.02, 0.36), (1.35, 0.98, 0.1, 0.2), (1.55, 1.0, 0.16, 0.05)],
          [(-1.62, 2.02, 0, 0.12), (-1.95, 2.4, 0.05, 0.08), (-1.85, 2.9, 0.2, 0.06), (-1.45, 3.05, 0.35, 0.06), (-1.3, 2.75, 0.45, 0.13), (-1.42, 2.55, 0.5, 0.02)])
    for run in (
            [(0.85, 1.5, 0.42, 0.4), (1.1, 1.0, 0.52, 0.24), (1.42, 0.62, 0.55, 0.15), (1.35, 0.22, 0.55, 0.11), (1.42, 0.04, 0.55, 0.16)],
            [(0.7, 1.45, -0.42, 0.4), (0.72, 0.95, -0.52, 0.24), (0.95, 0.58, -0.55, 0.15), (0.72, 0.24, -0.55, 0.11), (0.75, 0.04, -0.55, 0.16)],
            [(-1.2, 1.5, 0.36, 0.44), (-1.1, 0.98, 0.46, 0.28), (-1.5, 0.62, 0.5, 0.15), (-1.35, 0.22, 0.5, 0.11), (-1.25, 0.04, 0.5, 0.16)],
            [(-1.3, 1.5, -0.36, 0.44), (-1.45, 0.98, -0.46, 0.28), (-1.98, 0.66, -0.5, 0.15), (-2.0, 0.24, -0.5, 0.11), (-1.9, 0.04, -0.5, 0.16)]):
        limbs(k, m, P, 1.0, run)
    # Horns, ears and muzzle, rubbed bright by everyone who's had a picture with it.
    limbs(k, shine, P, 1.0, [(1.98, 1.52, 0.02, 0.1), (2.05, 1.62, -0.34, 0.09), (2.25, 1.82, -0.52, 0.06), (2.42, 2.0, -0.48, 0.01)],
          [(2.12, 1.46, 0.58, 0.1), (2.3, 1.5, 0.92, 0.09), (2.55, 1.68, 1.02, 0.06), (2.7, 1.84, 0.92, 0.01)])
    k.ball(shine, 0.2, (2.46, 0.8, 0.56), (1, 0.85, 1.1), 10, 7)
    for ear in ([(1.86, 1.5, -0.08, 0.09), (1.72, 1.46, -0.4, 0.02)], [(2.02, 1.42, 0.62, 0.09), (1.98, 1.36, 0.95, 0.02)]):
        limbs(k, m, P, 1.0, ear)
    return k.node("charging-bull", 2.0, 0.45, 16)


def atlas():
    # Across Fifth from the cathedral: Atlas striding with the heavens on his shoulders. +x is out toward the avenue.
    k = Kit()
    stone, metal = mat("granite", 0x9B958B, 0.85), mat("ny_atlas", 0x4C5A52, 0.42, 0.55)
    g = GROUND
    k.box(stone, (3.4, 3.4 + 1.0, 3.4), (0, g - 1.0, 0), turned(0.785), 0.8)
    y = g + 3.4
    person(k, metal, (-0.1, y, 0), 0, 5.0, ((0.12, 0.86, 0.42), (0.12, 0.86, -0.42)), 0.13, lean=0.05)
    limbs(k, metal, put((0, 0, 0)), 1.0, [(0.4, y + 4.35, -2.9, 0.12), (0.2, y + 4.15, -1.4, 0.22), (0.1, y + 4.1, 0, 0.26), (0.2, y + 4.15, 1.4, 0.22), (0.4, y + 4.35, 2.9, 0.12)])
    c, r = (0.35, y + 6.9, 0), 3.2
    for tilt, w, about in ((0.0, 0.34, 0), (0.41, 0.42, 0), (1.571, 0.26, 0.4), (1.571, 0.26, 1.97), (-0.5, 0.2, 0.9)):
        rows = []
        for i in range(41):
            a = TAU * i / 40
            row = []
            for q, h in ((r - 0.06, -w / 2), (r + 0.06, -w / 2), (r + 0.06, w / 2), (r - 0.06, w / 2)):
                x, u, z = math.cos(a) * q, h, math.sin(a) * q
                u, z = u * math.cos(tilt) + z * math.sin(tilt), z * math.cos(tilt) - u * math.sin(tilt)
                x, z = x * math.cos(about) - z * math.sin(about), x * math.sin(about) + z * math.cos(about)
                row.append((c[0] + x, c[1] + u, c[2] + z))
            rows.append(row)
        k.grid(metal, rows, True, 30)
    k.pipe(metal, [(c[0] - 1.3, c[1] + 3.0, 0), (c[0] + 1.3, c[1] - 3.0, 0)], 0.08, 6)
    return k.node("atlas", 3.0, 0.5, 16)


def turned(angle):
    c, s = math.cos(angle), math.sin(angle)
    return lambda x, y, z: (x * c - z * s, y, x * s + z * c)


FLAGS = ((0xB5313C, 0xF2EFE6, 0x2C4A8A), (0x1F7A4A, 0xF2EFE6, 0xC8372D), (0x20549C, 0xE8C23A, 0x20549C), (0xE8C23A, 0x1F7A4A, 0xC8372D), (0xC8372D, 0xF2EFE6, 0xC8372D), (0x5FA8D8, 0xF2EFE6, 0x5FA8D8), (0x23282B, 0xC8372D, 0xE8C23A), (0xF2EFE6, 0xC8372D, 0xF2EFE6))


def rockefeller_rink():
    # The rink at Rockefeller Center with gilded Prometheus over it, ringed with the flags of the world. +x is east, down the
    # Channel Gardens toward Fifth Avenue. (The real one lies a floor below the street: here it's level with it.)
    k = Kit()
    stone, ice, gold, wet, foam = mat("granite", 0xA99F92, 0.85), mat("ny_ice", 0xDDE9EE, 0.12), gilt(), water(), spray()
    glassy, pole, red = mat("ny_rail", 0x9FB9C0, 0.15, 0.2), mat("ny_pole", 0xD9D9D4, 0.35, 0.6), mat("granite_red", 0x8E5A4A, 0.7)
    g = GROUND
    w, l = 9.2, 18.4        # half its width east and west, half its length
    k.box(stone, (w * 2 + 3.4, 1.14, l * 2 + 3.4), (0, g - 1.1, 0))
    k.box(ice, (w * 2, 0.05, l * 2), (0, g + 0.04, 0))
    for ax, half, far in ((1, l, w), (0, w, l), (-1, l, w), (2, w, l)):
        nx, nz = ((1, 0), (0, 1), (-1, 0), (0, -1))[(1, 0, -1, 2).index(ax)]
        F = facing(nx * (far + 0.1), nz * (far + 0.1), nx, nz)
        gap = 5.2 if ax == -1 else 0
        for a, b in ((-half, -gap), (gap, half)) if gap else ((-half, half),):
            k.box(stone, (b - a, 0.3, 0.3), ((a + b) / 2, g + 0.04, 0), F)
            k.box(glassy, (b - a, 0.75, 0.07), ((a + b) / 2, g + 0.34, 0), F)
            k.box(pole, (b - a, 0.07, 0.14), ((a + b) / 2, g + 1.09, 0), F)
    # Prometheus on his mountain, the ring of the zodiac round him, before a wall of red granite with water down it.
    x = -w - 1.0
    k.box(red, (0.9, 1.75, 15), (x - 2.4, g - 0.2, 0))
    k.box(red, (1.3, 0.25, 15.6), (x - 2.4, g + 1.55, 0))
    k.box(stone, (4.2, 1.2, 10.4), (x + 0.4, g - 0.5, 0))
    k.box(wet, (3.6, 0.04, 9.8), (x + 0.4, g + 0.7, 0))
    for i in range(14):
        z = mix(-4.6, 4.6, i / 13)
        jet(k, foam, (x - 0.9, g + 0.8, z), (x + 1.6, g + 0.74, z * 1.02), 1.5 + 0.5 * math.cos(z * 0.6), 0.05)
    k.turned(red, [(1.5, g + 0.4), (1.1, g + 1.5), (0.5, g + 2.4)], 9, (x - 0.6, 0, 0), angle=20)
    P = put((x - 0.4, g + 2.7, 0), math.pi / 2, 1.0)
    limbs(k, gold, P, 1.0,
          [(-0.9, 0.25, 0, 0.34), (-0.2, 0.3, 0, 0.36), (0.55, 0.65, 0, 0.44), (1.0, 1.0, 0, 0.24), (1.1, 1.12, 0, 0.14)],
          [(-0.8, 0.25, -0.18, 0.28), (-1.6, 0.75, -0.3, 0.2), (-2.4, 0.2, -0.3, 0.13), (-2.75, 0.1, -0.3, 0.08)],
          [(-0.8, 0.2, 0.18, 0.28), (-1.8, 0.05, 0.3, 0.19), (-2.8, 0.35, 0.3, 0.12), (-3.15, 0.4, 0.3, 0.07)],
          [(0.75, 0.95, 0.3, 0.18), (1.3, 1.45, 0.5, 0.13), (1.85, 2.0, 0.5, 0.09)],
          [(0.75, 0.9, -0.3, 0.18), (0.5, 0.35, -0.8, 0.13), (1.2, 0.2, -0.95, 0.09)])
    k.ball(gold, 0.28, P(1.22, 1.38), (1, 1.2, 0.95), 10, 8)
    k.turned(gold, [(0.1, 0), (0.2, 0.25), (0.02, 0.6)], 7, P(1.9, 2.05, 0.5), angle=60)
    k.grid(gold, [[(x - 0.5 + d, g + 2.95 + math.sin(TAU * i / 32) * q, math.cos(TAU * i / 32) * q) for q, d in ((1.75, 0.2), (2.05, 0.2), (2.05, -0.2), (1.75, -0.2))] for i in range(33)], True, 30)
    # The flags, a pole every 2.4 m along three sides.
    at = [(-w - 5.6 + 0, z) for z in (-21.5, 21.5)] + [(x0, e * 22.6) for e in (-1, 1) for x0 in (-10, -7.2, -4.4, -1.6, 1.2, 4, 6.8, 9.6)] + [(12.9, z) for z in range(-20, 21, 4) if abs(z) > 5]
    for i, (px, pz) in enumerate(at):
        k.pipe(pole, [(px, g - 0.6, pz), (px, g + 9.2, pz)], 0.07, 6, 0.045)
        k.ball(gold, 0.11, (px, g + 9.25, pz), segs=7, rings=5)
        a, b, c = FLAGS[i % len(FLAGS)]
        upright = i % 3 == 1
        for j, hue in enumerate((a, b, c)):
            m = mat(f"ny_flag_{hue:06x}", hue, 0.8)
            wave = lambda u: 0.16 * math.sin(u * 5 + i) * u  # noqa: E731
            u0, u1, v0, v1 = (0, 1, j / 3, (j + 1) / 3) if not upright else (j / 3, (j + 1) / 3, 0, 1)
            n = 5 if not upright else 2
            for e in (0.012, -0.012):
                k.grid(m, [[(px + 0.06 + 2.2 * mix(u0, u1, t / n), g + 9.0 - 1.45 * v - 0.12 * mix(u0, u1, t / n), pz + e + wave(mix(u0, u1, t / n))) for t in range(n + 1)] for v in (v0, v1)], angle=60)
    return k.node("rockefeller-rink", 3.0, 0.55, 12)


# ------------------------------------------------------------------ the museum on Fifth Avenue

def the_met():
    # The Metropolitan Museum's front, 305 m of it down Fifth Avenue, standing before the mapped building: Hunt's great hall in
    # the middle (three arches between pairs of columns, their blocks of stone never carved, the famous steps), McKim's wings
    # either side set back a little, and their ends coming forward again. +x is out over the avenue; the middle of the front is at 0.
    k = Kit()
    stone, trim, dark = mat("stone", 0xCFC4AE, 0.85), mat("carved", 0xD6CCB7, 0.85), mat("ny_met_glass", 0x2E363A, 0.18, 0.2)
    step, wet, foam, roof = mat("granite", 0xB9B2A4, 0.88), water(), spray(), mat("ny_met_roof", 0x8D8B84, 0.9)
    door, red = mat("ny_met_door", 0x4A3A28, 0.4, 0.4), mat("ny_met_banner", 0xA32A2F, 0.85)
    g = GROUND
    low = -2.6
    F = Frame((1.0, 0, 0), (0, 1), (1, 0))
    H = 30.5
    sill = g + 4.0
    # The great hall's wall: a plain storey the steps climb, then three arches 8.8 m wide and a niche each side.
    k.poly(stone, F(-H, low), F(H, low), F(H, sill), F(-H, sill))
    k.cornice(trim, F, -H, H, [(0, sill - 0.7), (0.35, sill - 0.6), (0.35, sill - 0.1), (0, sill)], False)
    mids, half, spring, top = (-14.2, 0, 14.2), 4.4, 15.4, 23.0
    edges = (-21.3, -7.1, 7.1, 21.3)
    for i, m in enumerate(mids):
        k.arch(stone, F, edges[i], edges[i + 1], sill, top, m, half, spring, sill, 1.7, 14, (0.7, 0.35), dark)
        k.box(trim, (1.1, 1.7, 0.9), (m, spring + half - 0.3, 0.3), F, 1.15)
        G = Frame((-0.6, 0, 0), (0, 1), (1, 0))
        # Its bronze doors, the window over them, its bars.
        k.box(trim, (half * 2, 0.8, 0.5), (m, sill + 5.4, 0.1), G)
        for e in (-1, 0, 1):
            k.box(door, (2.1, 4.6, 0.2), (m + e * 2.7, sill, 0.05), G)
            for q in (-0.5, 0.5):
                k.box(dark, (0.8, 3.2, 0.06), (m + e * 2.7 + q, sill + 0.9, 0.14), G)
        for e in (-1.5, 1.5):
            k.box(trim, (0.35, 9.6, 0.3), (m + e, sill + 6.2, 0.05), G)
        for y in (sill + 8.6, spring - 0.2):
            k.box(trim, (half * 2, 0.28, 0.25), (m, y, 0.05), G)
    for e in (-1, 1):
        a, b = sorted((e * 21.3, e * H))
        k.poly(stone, F(a, sill), F(b, sill), F(b, top), F(a, top))
        s = e * 26.4
        k.box(trim, (4.4, 0.5, 0.7), (s, sill + 1.6, 0.35), F)
        k.box(dark, (2.9, 6.6, 0.14), (s, sill + 2.3, 0.03), F)
        for q in (-1.75, 1.75):
            k.box(trim, (0.5, 7.0, 0.5), (s + q, sill + 2.1, 0.2), F)
        k.box(trim, (4.8, 0.7, 0.9), (s, sill + 9.1, 0.3), F)
        k.add(trim, [F(s - 2.5, sill + 9.8, 0.75), F(s + 2.5, sill + 9.8, 0.75), F(s, sill + 11.3, 0.75), F(s - 2.5, sill + 9.8, 0), F(s + 2.5, sill + 9.8, 0), F(s, sill + 11.3, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
        # (A roundel with a head in it.)
        k.grid(trim, [disc(F, r, d, s, sill + 14.2, 20) for r, d in ((1.6, 0.0), (1.6, 0.35), (1.25, 0.35), (1.2, 0.1))], True, 30)
        k.ball(trim, 0.7, F(s, sill + 14.2, 0.1), (0.5, 1.2, 0.9), 9, 7)
    # Four pairs of columns standing free on their pedestals, the entablature coming out over each, and over that the blocks.
    for s in (-21.3, -7.1, 7.1, 21.3):
        k.box(stone, (5.5, 0.6, 4.3), (s, sill - 0.4, 1.7), F)
        k.box(stone, (5.0, 2.6, 3.8), (s, sill + 0.2, 1.7), F)
        k.box(trim, (5.4, 0.4, 4.2), (s, sill + 2.8, 1.7), F)
        for q in (-1.35, 1.35):
            y0, y1 = sill + 3.2, top - 2.6
            rows = []
            for y, r in ((y0 + 0.55, 0.86), (y0 + 4.5, 0.86), (y1 - 1.5, 0.74)):
                rows.append([F(s + q + math.cos(TAU * j / 28) * r * (1 if j % 2 else 0.93), y, 2.35 + math.sin(TAU * j / 28) * r * (1 if j % 2 else 0.93)) for j in range(28)])
            k.grid(stone, rows, True, 20)
            k.box(trim, (2.2, 0.3, 2.2), (s + q, y0, 2.35), F)
            at = F(s + q, 0, 2.35)
            k.turned(trim, [(1.08, y0 + 0.3), (1.1, y0 + 0.42), (0.88, y0 + 0.6)], 18, (at[0], 0, at[2]))
            # (A Corinthian capital: two rows of leaves turning out.)
            for y, r0, r1 in ((y1 - 1.55, 0.76, 1.0), (y1 - 0.95, 0.84, 1.2)):
                k.grid(trim, [[(at[0] + math.cos(TAU * j / 16) * (r1 if j % 2 and u else r0), y + 0.62 * u, at[2] + math.sin(TAU * j / 16) * (r1 if j % 2 and u else r0)) for j in range(16)] for u in (0, 0.7, 1)], True, 40)
            k.box(trim, (2.2, 0.32, 2.2), (s + q, y1 - 0.32, 2.35), F)
            k.box(stone, (1.5, y1 - y0, 0.3), (s + q, y0, 0.1), F)
        k.box(trim, (5.2, 1.0, 3.5), (s, top - 2.6, 1.7), F)
        k.box(stone, (5.0, 1.1, 3.4), (s, top - 1.6, 1.7), F)
        k.box(trim, (6.2, 0.5, 4.6), (s, top - 0.5, 1.8), F)
        k.box(trim, (6.8, 0.45, 5.0), (s, top, 1.9), F)
        # The rough blocks, piled up for sculptors who never came.
        for y, w, d in ((0.45, 4.6, 3.0), (1.85, 3.9, 2.7), (3.25, 3.0, 2.4), (4.55, 1.9, 2.0)):
            k.box(stone, (w, 1.32, d), (s, top + y, 1.75), F, 0.97)
    k.cornice(trim, F, -H, H, [(0, top - 2.6), (0.3, top - 2.5), (0.3, top - 1.6), (0.15, top - 1.5), (0.15, top - 0.6), (1.1, top - 0.1), (1.3, top + 0.45), (0, top + 0.6)])
    # The storey over it, its cornice and the row of heads along the edge; the hall behind.
    A = Frame((0.4, 0, 0), (0, 1), (1, 0))
    k.poly(stone, A(-H, top + 0.4), A(H, top + 0.4), A(H, 30.2), A(-H, 30.2))
    for m in mids:
        for q in (-4.6, 0, 4.6):
            k.box(trim, (3.4, 3.0, 0.2), (m + q * 0.86, top + 2.2, 0.0), A)
            k.box(dark, (2.6, 2.2, 0.12), (m + q * 0.86, top + 2.6, 0.08), A)
    k.cornice(trim, A, -H, H, [(0, 29.3), (0.3, 29.5), (0.35, 30.1), (1.3, 30.6), (1.45, 31.2), (0.2, 31.4), (0.2, 32.1), (-0.5, 32.1)])
    for i in range(29):
        s = mix(-H + 1, H - 1, i / 28)
        k.box(trim, (1.0, 1.15, 0.45), (s, 32.0, 0.0), A, 0.55)
    k.box(roof, (35, 0.4, H * 2), (-17.4, 31.4, 0))
    for e in (-1, 1):
        S = facing(-17, e * H, 0, e)
        k.poly(stone, S(-17.4, 24), S(17.4, 24), S(17.4, 31.9), S(-17.4, 31.9))
        # (Its corner, back to the wing.)
        C = facing(-1, e * H, 0, e)
        k.poly(stone, C(-2.4, low), C(2.4, low), C(2.4, 31.4), C(-2.4, 31.4))
        k.poly(stone, *[(x, y, e * H) for x, y in ((-34.4, 24), (1, 24), (1, 31.4), (-34.4, 31.4))])
    k.poly(stone, *[(-34.4, y, z) for y, z in ((24, -H), (24, H), (31.4, H), (31.4, -H))])

    # The wings: tall windows with pediments between flat pilasters over a banded storey, a small row above, a balustrade.
    def wing(o, a, b, bays, ends):
        W = Frame((o, 0, 0), (0, 1), (1, 0))
        base, sill2, head, ent = g + 5.4, g + 7.2, 14.2, 22.0
        for y in range(6):
            k.box(stone, (b - a, 0.86, 0.36), ((a + b) / 2, g + 0.2 + y * 0.9, 0.0), W)
        k.box(stone, (b - a, g + 0.4 - low, 0.8), ((a + b) / 2, low, 0.0), W)
        k.poly(stone, W(a, low), W(b, low), W(b, ent), W(a, ent))
        k.cornice(trim, W, a, b, [(0, base - 0.1), (0.5, base), (0.5, base + 0.5), (0, base + 0.7)], False)
        n = bays
        for i in range(n + 1):
            s = mix(a, b, i / n)
            wide = 1.5
            s = min(max(s, a + wide / 2), b - wide / 2)
            k.box(stone, (wide, ent - base - 0.6, 0.5), (s, base + 0.6, 0.15), W)
            k.box(trim, (wide + 0.4, 0.5, 0.75), (s, base + 0.6, 0.18), W)
            k.box(trim, (wide + 0.4, 0.95, 0.75), (s, ent - 1.0, 0.18), W, 1.06)
        for i in range(n):
            s = mix(a, b, (i + 0.5) / n)
            k.box(dark, (2.5, 1.7, 0.1), (s, g + 1.7, 0.18), W)
            k.box(trim, (3.4, 0.35, 0.6), (s, sill2 - 0.35, 0.25), W)
            k.box(dark, (2.6, head - sill2, 0.12), (s, sill2, 0.03), W)
            for q in (-1.5, 1.5):
                k.box(trim, (0.4, head - sill2 + 0.1, 0.35), (s + q, sill2, 0.12), W)
            k.box(trim, (0.16, head - sill2, 0.1), (s, sill2, 0.12), W)
            for y in (sill2 + 2.2, sill2 + 4.6):
                k.box(trim, (2.6, 0.14, 0.1), (s, y, 0.12), W)
            k.box(trim, (3.9, 0.45, 0.7), (s, head + 0.1, 0.25), W)
            if i % 2 == (n // 2) % 2:
                k.add(trim, [W(s - 2.0, head + 0.55, 0.6), W(s + 2.0, head + 0.55, 0.6), W(s, head + 1.75, 0.6), W(s - 2.0, head + 0.55, 0), W(s + 2.0, head + 0.55, 0), W(s, head + 1.75, 0)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], 20)
            else:
                k.box(trim, (4.2, 0.3, 0.85), (s, head + 0.55, 0.3), W)
            k.box(trim, (3.0, 2.3, 0.2), (s, 17.0, 0.05), W)
            k.box(dark, (2.4, 1.7, 0.12), (s, 17.3, 0.12), W)
        k.cornice(trim, W, a, b, [(0, ent), (0.45, ent + 0.1), (0.45, ent + 0.8), (0.3, ent + 0.9), (0.3, ent + 1.9), (0.7, ent + 2.2), (1.3, ent + 2.5), (1.45, ent + 3.1), (0.2, ent + 3.3), (0.2, ent + 3.9), (0, ent + 3.9)])
        k.poly(stone, W(a, ent + 3.9, 0), W(b, ent + 3.9, 0), W(b, ent + 3.9, -1.6), W(a, ent + 3.9, -1.6))
        rail(k, trim, W, a, b, ent + 3.9, 1.6, 0.0, 1.15)
        for i in range(n + 1):
            s = min(max(mix(a, b, i / n), a + 0.8), b - 0.8)
            k.box(trim, (1.6, 1.9, 0.7), (s, ent + 3.8, 0.0), W)
        # (Its two ends, back to the building's own wall.)
        for s, on in zip((a, b), ends):
            k.poly(stone, *[(o - d, y, s) for d, y in ((0, low), (on, low), (on, ent + 3.9), (0, ent + 3.9))])
    wing(-2.2, -88.4, -H, 7, (0, 0))
    wing(-2.2, H, 88.4, 7, (0, 0))
    wing(9.8, -152.6, -87.9, 7, (2.0, 12.4))
    wing(9.8, 87.9, 152.0, 7, (12.4, 2.0))

    # The steps: a flight on three sides up to the doors, everyone's favourite seat in the city, with rails down them.
    n, rise, run = 23, (sill - g) / 23, 0.4
    for i in range(n):
        out, wide = 7.4 + run * (n - i), 15.5 + run * (n - i)
        y0 = low if i == 0 else g + rise * i - 0.02
        k.box(step, (out, g + rise * (i + 1) - y0, wide * 2), (out / 2, y0, 0))
    for z in (-10.4, -3.6, 3.6, 10.4):
        k.pipe(mat("ny_brass", 0xB08D4F, 0.3, 0.7), [(7.6, sill + 0.95, z), (7.4 + run * n, g + 0.95, z)], 0.04, 5)
        for q in range(7):
            x = mix(7.8, 7.2 + run * n, q / 6)
            y = mix(sill, g, (x - 7.4) / (run * n))
            k.pipe(mat("ny_brass", 0xB08D4F, 0.3, 0.7), [(x, y - 0.2, z), (x, y + 0.95, z)], 0.035, 4)
    # The two square fountains either side, their jets in a ring.
    for e in (-1, 1):
        x, z = 12.2, e * 38.2
        for s in (-1, 1):
            k.box(step, (13.6, 1.45, 1.0), (x, g - 1.0, z + s * 6.3))
            k.box(step, (1.0, 1.45, 11.6), (x + s * 6.3, g - 1.0, z))
        k.box(wet, (11.8, 0.05, 11.8), (x, g + 0.26, z))
        for i in range(30):
            a = TAU * i / 30
            jet(k, foam, (x + math.cos(a) * 5.0, g + 0.3, z + math.sin(a) * 5.0), (x + math.cos(a) * 1.4, g + 0.3, z + math.sin(a) * 1.4), 2.0, 0.045)
    # Banners for what's on, between the outer columns.
    for s in (-14.2, 14.2):
        for q in (-3.3, 3.3):
            k.box(red, (1.7, 8.6, 0.06), (s + q, sill + 6.6, 0.75), F)
            k.box(trim, (1.0, 0.25, 0.08), (s + q, sill + 13.2, 0.76), F)
            k.box(trim, (1.0, 0.25, 0.08), (s + q, sill + 12.6, 0.76), F)
    return k.node("the-met", 9.0, 0.55, 12, True, True)


# ------------------------------------------------------------------ Queens

# The continents roughly drawn, ( longitude, latitude ).
LANDS = (
    ((-168, 66), (-156, 71), (-130, 70), (-110, 68), (-95, 69), (-82, 68), (-80, 62), (-92, 58), (-82, 53), (-78, 58), (-70, 61), (-60, 54), (-66, 48), (-61, 46), (-70, 42), (-76, 36), (-81, 31), (-80, 25), (-84, 30), (-97, 27), (-97, 20), (-91, 18), (-87, 21), (-88, 15), (-83, 10), (-78, 8), (-84, 9), (-95, 15), (-106, 21), (-113, 30), (-118, 34), (-124, 41), (-124, 48), (-134, 57), (-150, 60), (-162, 56), (-165, 61)),
    ((-73, 78), (-60, 76), (-54, 70), (-44, 60), (-38, 65), (-22, 71), (-18, 78), (-32, 83), (-60, 82)),
    ((-78, 8), (-72, 12), (-61, 10), (-50, 1), (-35, -6), (-39, -15), (-48, -26), (-57, -35), (-65, -42), (-68, -52), (-74, -50), (-73, -38), (-70, -20), (-81, -5)),
    ((-17, 15), (-16, 25), (-6, 35), (10, 37), (20, 32), (32, 31), (43, 12), (51, 11), (40, -4), (40, -15), (33, -27), (26, -34), (18, -34), (12, -18), (13, -5), (9, 4), (-7, 5)),
    ((-9, 37), (-9, 43), (-1, 46), (-4, 48), (8, 54), (12, 55), (20, 55), (24, 60), (18, 62), (13, 56), (6, 59), (14, 67), (26, 71), (42, 67), (60, 69), (75, 73), (105, 77), (130, 72), (160, 70), (178, 66), (163, 60), (157, 52), (150, 59), (138, 54), (140, 48), (128, 40), (122, 39), (121, 30), (110, 20), (107, 11), (100, 13), (103, 2), (98, 9), (94, 17), (87, 21), (80, 12), (73, 18), (67, 25), (56, 27), (59, 22), (45, 13), (36, 28), (36, 37), (27, 37), (22, 38), (13, 45), (18, 40), (8, 44), (0, 39)),
    ((114, -22), (122, -18), (130, -12), (137, -12), (142, -11), (146, -19), (153, -27), (150, -37), (141, -38), (131, -32), (116, -35)),
    ((-60, -64), (-10, -70), (50, -67), (110, -66), (160, -70), (-160, -77), (-100, -73)),
    ((-6, 50), (1, 51), (0, 54), (-3, 58), (-6, 56)), ((131, 32), (141, 36), (142, 43), (139, 38)), ((44, -25), (50, -16), (47, -25)), ((96, 5), (105, -6), (102, 0)), ((109, 1), (117, 7), (116, -4)), ((132, -1), (150, -10), (141, -8)), ((167, -46), (178, -38), (174, -37)),
)


def unisphere():
    # The 1964 World's Fair's globe in Flushing Meadows: 37 m of steel hoops with the continents on them, three satellites' rings,
    # on its three-legged foot in a round pool of jets.
    k = Kit()
    steel, plate, stone, wet, foam = mat("ny_steel", 0xB9BFC2, 0.32, 0.75), mat("ny_land", 0xC6CBCB, 0.38, 0.6), mat("granite", 0xAFAAA0, 0.88), water(), spray()
    g = GROUND
    R, cy = 18.3, g + 24.6
    tilt = math.radians(23.5)
    ct, st = math.cos(tilt), math.sin(tilt)

    def at(lon, lat, r=R):
        a, b = math.radians(lon), math.radians(lat)
        x, y, z = math.cos(b) * math.cos(a) * r, math.sin(b) * r, -math.cos(b) * math.sin(a) * r
        return (x * ct + y * st, cy + y * ct - x * st, z)

    for i in range(18):
        k.pipe(steel, [at(i * 20, -78 + 156 * j / 20) for j in range(21)], 0.13, 4, caps=False)
    for lat in range(-75, 76, 15):
        n = max(16, round(48 * math.cos(math.radians(lat))))
        k.pipe(steel, [at(360 * j / n, lat) for j in range(n + 1)], 0.17 if lat == 0 else 0.11, 4, caps=False)
    # Each land cut into pieces small enough to bend round the globe.
    for land in LANDS:
        plates(k, plate, land, at, R + 0.16)
    for turn, lean, r in ((0.3, 0.45, 21.0), (2.2, 0.75, 21.6), (4.0, 0.3, 20.4)):
        pts = []
        for j in range(49):
            a = TAU * j / 48
            x, y, z = math.cos(a) * r, 0, math.sin(a) * r
            x, y = x * math.cos(lean), x * math.sin(lean)
            pts.append((x * math.cos(turn) - z * math.sin(turn), cy + y, x * math.sin(turn) + z * math.cos(turn)))
        k.pipe(steel, pts, 0.09, 4, caps=False)
    # The foot.
    for i in range(3):
        a = TAU * i / 3 + 0.4
        k.pipe(steel, [(math.cos(a) * 5.4, g + 0.6, math.sin(a) * 5.4), (math.cos(a) * 1.6, g + 4.6, math.sin(a) * 1.6), (math.cos(a) * 3.4, cy - R * 0.86, math.sin(a) * 3.4), (math.cos(a) * 7.4, cy - R * 0.9 + 0.2, math.sin(a) * 7.4)], [0.75, 0.4, 0.34, 0.2], 6)
    k.turned(stone, [(6.8, -1), (6.8, g + 1.0), (6.2, g + 1.2), (0.01, g + 1.2)], 24)
    ring(k, stone, [(45.6, -1.2), (47.0, -1.2), (47.0, g + 0.6), (45.6, g + 0.6)], n=72)
    pool(k, wet, 0, 45.8, g + 0.3, n=72)
    for i in range(48):
        a = TAU * i / 48
        plume(k, foam, (math.cos(a) * 28, g + 0.3, math.sin(a) * 28), 4.6 + 1.2 * math.sin(i * 1.7), 0.16)
    return k.node("unisphere", 6.0, 0.6, 10)


def plates(k, m, land, at, r, cell=7.5):
    """A land's outline filled with a grid of plates, those half inside it cut to it."""
    def cut(poly, axis, v, keep):
        out = []
        for i, p in enumerate(poly):
            q = poly[(i + 1) % len(poly)]
            a, b = (p[axis] - v) * keep, (q[axis] - v) * keep
            if a >= 0:
                out.append(p)
            if a * b < 0:
                t = a / (a - b)
                out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        return out
    if max(p[0] for p in land) - min(p[0] for p in land) > 300:
        # (Round the pole.)
        k.add(m, [at(0, -90, r)] + [at(lon, lat, r) for lon, lat in land], [(0, i + 1, (i + 1) % len(land) + 1) for i in range(len(land))], 40)
        return
    x0, y0 = min(p[0] for p in land), min(p[1] for p in land)
    x1, y1 = max(p[0] for p in land), max(p[1] for p in land)
    for i in range(math.ceil((x1 - x0) / cell)):
        strip = cut(cut(list(land), 0, x0 + i * cell, 1), 0, x0 + (i + 1) * cell, -1)
        for j in range(math.ceil((y1 - y0) / cell)):
            if len(strip) < 3:
                continue
            piece = cut(cut(strip, 1, y0 + j * cell, 1), 1, y0 + (j + 1) * cell, -1)
            if len(piece) > 2:
                k.poly(m, *[at(lon, lat, r) for lon, lat in piece])


BUILD = {f.__name__.replace("_", "-"): f for f in (brooklyn_tower, columbus_circle, washington_square_fountain, bethesda_fountain, pulitzer_fountain, sherman_monument, george_washington, charging_bull, atlas, rockefeller_rink, the_met, unisphere, yankee_stadium, citi_field)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
        print("made", i, flush=True)
